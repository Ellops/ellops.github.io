/* ==========================================================================
   Rust Binary Wire Dissector & Multi-Node Loco.rs Fleet Workbench
   Grounded in Ellops/telemetry-node-esp32 (#![no_std] ESP32-C3 Embassy)
   & Ellops/telemetry-gateway (Loco.rs 1.4 + Tokio FrameCodec + SeaORM)
   Zero-dependency vanilla JS module — mounts via:
     window.PortfolioDemos.mountRustTgw1(container)
   ========================================================================== */
(function () {
  'use strict';

  window.PortfolioDemos = window.PortfolioDemos || {};

  var STYLE_ID = 'tgw1-sim-styles';

  var TGW = {
    MAGIC_0: 0x54,
    MAGIC_1: 0x47,
    VERSION: 0x01,
    HEADER_LEN: 23,
    CRC_LEN: 2,
    MAX_PAYLOAD_LEN: 1024,
    MSG_TELEMETRY: 0x01,
    MSG_HEARTBEAT: 0x02,
    MSG_ACK: 0x03,
    MSG_NACK: 0x04,
    FLAG_LOW_BATTERY: 0x01,
    FLAG_FAULT: 0x02,
    FLAG_CALIBRATED: 0x04,
    ACK_OK: 0,
    ACK_BAD_CRC: 1,
    ACK_UNKNOWN_DEVICE: 2,
    ACK_MALFORMED: 3,
    THRESH_VIB_G: 2.5,
    THRESH_BATT_MV: 3300,
    NODE_REPO: 'https://github.com/Ellops/telemetry-node-esp32',
    GW_REPO: 'https://github.com/Ellops/telemetry-gateway'
  };

  var INITIAL_FLEET = [
    {
      uid: 0x32000001,
      pid: 'dev_32000001',
      name: 'ESP32-Motor-01',
      chip: 'ESP32-C3 #![no_std]',
      fw: '1.2.0',
      registered: true,
      tempC: 42.5,
      currentA: 3.25,
      vibG: 0.35,
      batteryMv: 3720,
      rssiDbm: -58
    },
    {
      uid: 0x20400002,
      pid: 'dev_20400002',
      name: 'RP2040-Oven-02',
      chip: 'RP2040 / Pico W',
      fw: '1.1.4',
      registered: true,
      tempC: 58.0,
      currentA: 6.40,
      vibG: 0.22,
      batteryMv: 3880,
      rssiDbm: -61
    },
    {
      uid: 0x32000003,
      pid: 'dev_32000003',
      name: 'STM32-Pump-03',
      chip: 'STM32 Industrial',
      fw: '1.0.9',
      registered: true,
      tempC: 37.8,
      currentA: 8.90,
      vibG: 0.78,
      batteryMv: 3650,
      rssiDbm: -65
    },
    {
      uid: 0xdeadbeef,
      pid: 'unregistered',
      name: 'Unregistered Node',
      chip: 'Unknown UID',
      fw: '0.0.0',
      registered: false,
      tempC: 45.0,
      currentA: 4.10,
      vibG: 0.40,
      batteryMv: 3500,
      rssiDbm: -74
    }
  ];

  var CRC16_TABLE = (function () {
    var table = new Uint16Array(256);
    for (var i = 0; i < 256; i++) {
      var crc = (i << 8) & 0xffff;
      for (var bit = 0; bit < 8; bit++) {
        crc = (crc & 0x8000) !== 0 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
      }
      table[i] = crc;
    }
    return table;
  })();

  function crc16Ccitt(bytes, start, end) {
    var from = start || 0;
    var to = end === undefined ? bytes.length : end;
    var crc = 0xffff;
    for (var i = from; i < to; i++) {
      var idx = ((crc >> 8) ^ bytes[i]) & 0xff;
      crc = ((crc << 8) ^ CRC16_TABLE[idx]) & 0xffff;
    }
    return crc;
  }

  function toHexByte(b) {
    return (b < 16 ? '0' : '') + (b & 0xff).toString(16);
  }

  function toHex16(v) {
    return '0x' + (v & 0xffff).toString(16).toUpperCase().padStart(4, '0');
  }

  function toHex32(v) {
    return '0x' + (v >>> 0).toString(16).toUpperCase().padStart(8, '0');
  }

  function bytesToHex(arr, spaced) {
    var out = [];
    for (var i = 0; i < arr.length; i++) {
      out.push(toHexByte(arr[i]));
    }
    return out.join(spaced ? ' ' : '');
  }

  function writeUint64Be(view, offset, value) {
    var big = BigInt(Math.max(0, Math.floor(value)));
    view.setUint32(offset, Number((big >> 32n) & 0xffffffffn), false);
    view.setUint32(offset + 4, Number(big & 0xffffffffn), false);
  }

  function readUint64Be(view, offset) {
    var hi = BigInt(view.getUint32(offset, false));
    var lo = BigInt(view.getUint32(offset + 4, false));
    return Number((hi << 32n) | lo);
  }

  function encodeTelemetryFrame(opts) {
    var totalLen = TGW.HEADER_LEN + 16 + TGW.CRC_LEN;
    var buf = new Uint8Array(totalLen);
    var view = new DataView(buf.buffer);

    buf[0] = TGW.MAGIC_0;
    buf[1] = TGW.MAGIC_1;
    buf[2] = TGW.VERSION;
    buf[3] = TGW.MSG_TELEMETRY;
    view.setUint32(4, opts.deviceUid >>> 0, false);
    view.setUint32(8, opts.sequence >>> 0, false);
    writeUint64Be(view, 12, opts.timestampMs);
    buf[20] = opts.flags & 0xff;
    view.setUint16(21, 16, false);

    view.setFloat32(23, opts.temperatureC, false);
    view.setFloat32(27, opts.currentA, false);
    view.setFloat32(31, opts.vibrationG, false);
    view.setUint16(35, opts.batteryMv & 0xffff, false);
    view.setInt16(37, opts.rssiDbm, false);

    var crc = crc16Ccitt(buf, 2, TGW.HEADER_LEN + 16);
    view.setUint16(TGW.HEADER_LEN + 16, crc, false);
    return buf;
  }

  function encodeHeartbeatFrame(opts) {
    var totalLen = TGW.HEADER_LEN + 4 + TGW.CRC_LEN;
    var buf = new Uint8Array(totalLen);
    var view = new DataView(buf.buffer);

    buf[0] = TGW.MAGIC_0;
    buf[1] = TGW.MAGIC_1;
    buf[2] = TGW.VERSION;
    buf[3] = TGW.MSG_HEARTBEAT;
    view.setUint32(4, opts.deviceUid >>> 0, false);
    view.setUint32(8, opts.sequence >>> 0, false);
    writeUint64Be(view, 12, opts.timestampMs);
    buf[20] = 0;
    view.setUint16(21, 4, false);
    view.setUint32(23, opts.uptimeSecs >>> 0, false);

    var crc = crc16Ccitt(buf, 2, TGW.HEADER_LEN + 4);
    view.setUint16(TGW.HEADER_LEN + 4, crc, false);
    return buf;
  }

  function encodeAckNackFrame(opts) {
    var totalLen = TGW.HEADER_LEN + 5 + TGW.CRC_LEN;
    var buf = new Uint8Array(totalLen);
    var view = new DataView(buf.buffer);

    buf[0] = TGW.MAGIC_0;
    buf[1] = TGW.MAGIC_1;
    buf[2] = TGW.VERSION;
    buf[3] = opts.isAck ? TGW.MSG_ACK : TGW.MSG_NACK;
    view.setUint32(4, opts.deviceUid >>> 0, false);
    view.setUint32(8, opts.ackedSeq >>> 0, false);
    writeUint64Be(view, 12, 0);
    buf[20] = 0;
    view.setUint16(21, 5, false);
    view.setUint32(23, opts.ackedSeq >>> 0, false);
    buf[27] = opts.status & 0xff;

    var crc = crc16Ccitt(buf, 2, TGW.HEADER_LEN + 5);
    view.setUint16(TGW.HEADER_LEN + 5, crc, false);
    return buf;
  }

  function decodeStreamFrame(streamBytes) {
    var magicPos = -1;
    for (var i = 0; i < streamBytes.length - 1; i++) {
      if (streamBytes[i] === TGW.MAGIC_0 && streamBytes[i + 1] === TGW.MAGIC_1) {
        magicPos = i;
        break;
      }
    }
    if (magicPos < 0) {
      return { ok: false, error: 'MissingMagic', noiseDropped: streamBytes.length };
    }

    var frame = streamBytes.subarray(magicPos);
    if (frame.length < TGW.HEADER_LEN + TGW.CRC_LEN) {
      return { ok: false, error: 'IncompleteFrame', noiseDropped: magicPos };
    }

    var view = new DataView(frame.buffer, frame.byteOffset, frame.byteLength);
    var version = frame[2];
    var msgType = frame[3];
    var deviceUid = view.getUint32(4, false);
    var sequence = view.getUint32(8, false);
    var timestampMs = readUint64Be(view, 12);
    var flags = frame[20];
    var payloadLen = view.getUint16(21, false);

    if (version !== TGW.VERSION) {
      return { ok: false, error: 'UnsupportedVersion', version: version, deviceUid: deviceUid, sequence: sequence, noiseDropped: magicPos };
    }

    if (payloadLen > TGW.MAX_PAYLOAD_LEN || frame.length < TGW.HEADER_LEN + payloadLen + TGW.CRC_LEN) {
      return { ok: false, error: 'Malformed', deviceUid: deviceUid, sequence: sequence, noiseDropped: magicPos };
    }

    var crcOffset = TGW.HEADER_LEN + payloadLen;
    var expectedCrc = crc16Ccitt(frame, 2, crcOffset);
    var actualCrc = view.getUint16(crcOffset, false);

    if (expectedCrc !== actualCrc) {
      return {
        ok: false,
        error: 'BadCrc',
        deviceUid: deviceUid,
        sequence: sequence,
        expectedCrc: expectedCrc,
        actualCrc: actualCrc,
        noiseDropped: magicPos,
        frameBytes: frame.subarray(0, crcOffset + TGW.CRC_LEN)
      };
    }

    var payload = null;
    if (msgType === TGW.MSG_TELEMETRY && payloadLen === 16) {
      payload = {
        kind: 'Telemetry',
        temperatureC: view.getFloat32(23, false),
        currentA: view.getFloat32(27, false),
        vibrationG: view.getFloat32(31, false),
        batteryMv: view.getUint16(35, false),
        rssiDbm: view.getInt16(37, false)
      };
    } else if (msgType === TGW.MSG_HEARTBEAT && payloadLen === 4) {
      payload = {
        kind: 'Heartbeat',
        uptimeSecs: view.getUint32(23, false)
      };
    } else {
      return { ok: false, error: 'Malformed', deviceUid: deviceUid, sequence: sequence, noiseDropped: magicPos };
    }

    return {
      ok: true,
      noiseDropped: magicPos,
      version: version,
      msgType: msgType,
      deviceUid: deviceUid,
      sequence: sequence,
      timestampMs: timestampMs,
      flags: flags,
      payloadLen: payloadLen,
      crc: actualCrc,
      payload: payload,
      frameBytes: frame.subarray(0, crcOffset + TGW.CRC_LEN)
    };
  }

  function ackStatusName(code) {
    if (code === TGW.ACK_OK) return 'Ok';
    if (code === TGW.ACK_BAD_CRC) return 'BadCrc';
    if (code === TGW.ACK_UNKNOWN_DEVICE) return 'UnknownDevice';
    return 'Malformed';
  }

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = [
      '.tgw-root{--tgw-danger:#f43f5e;--tgw-danger-soft:rgba(244,63,94,.14);--tgw-danger-border:rgba(244,63,94,.38);display:flex;flex-direction:column;gap:14px;color:var(--text-primary,#f1f5f9);font-family:var(--font-body,Inter,system-ui,sans-serif);}',
      '[data-theme="light"] .tgw-root{--tgw-danger:#b91c1c;--tgw-danger-soft:rgba(220,38,38,.10);--tgw-danger-border:rgba(220,38,38,.36);}',
      '.tgw-root *,.tgw-root *::before,.tgw-root *::after{box-sizing:border-box;}',

      '.tgw-topbar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px 14px;padding:13px 15px;border-radius:12px;background:var(--bg-alt,#0d131b);border:1px solid var(--border,rgba(148,163,184,.16));}',
      '.tgw-kicker{display:inline-flex;align-items:center;gap:7px;font-family:var(--font-mono,monospace);font-size:.7rem;letter-spacing:.06em;text-transform:uppercase;color:var(--accent,#2dd4bf);}',
      '.tgw-dot{width:7px;height:7px;border-radius:50%;background:var(--accent,#2dd4bf);box-shadow:0 0 0 4px var(--accent-soft,rgba(45,212,191,.15));}',
      '.tgw-title{font-family:var(--font-display,sans-serif);font-size:1.06rem;font-weight:700;margin-top:2px;}',
      '.tgw-top-actions{display:flex;flex-wrap:wrap;align-items:center;gap:7px;}',
      '.tgw-transport{display:inline-flex;border-radius:8px;padding:2px;background:var(--bg-surface,#121a24);border:1px solid var(--border,rgba(148,163,184,.18));}',
      '.tgw-tr-btn{font-family:var(--font-mono,monospace);font-size:.7rem;padding:4px 9px;border-radius:6px;color:var(--text-muted,#94a3b8);cursor:pointer;border:none;background:transparent;}',
      '.tgw-tr-btn.is-active{background:var(--accent-soft,rgba(45,212,191,.16));color:var(--accent,#2dd4bf);font-weight:600;}',
      '.tgw-repo-link{font-family:var(--font-mono,monospace);font-size:.71rem;color:var(--accent,#2dd4bf);text-decoration:none;padding:5px 9px;border-radius:999px;border:1px solid var(--accent-border,rgba(45,212,191,.32));}',
      '.tgw-repo-link:hover{background:var(--accent-soft,rgba(45,212,191,.12));}',

      '.tgw-roster{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;}',
      '.tgw-node-card{text-align:left;padding:10px 12px;border-radius:11px;background:var(--bg-alt,#0d131b);border:1px solid var(--border,rgba(148,163,184,.16));display:flex;flex-direction:column;gap:5px;cursor:pointer;transition:border-color .15s,transform .15s,background-color .15s;}',
      '.tgw-node-card:hover{border-color:var(--accent-border,rgba(45,212,191,.42));transform:translateY(-1px);}',
      '.tgw-node-card.is-selected{background:var(--bg-surface,#121a24);border-color:var(--accent,#2dd4bf);box-shadow:inset 0 0 0 1px var(--accent-soft,rgba(45,212,191,.22));}',
      '.tgw-node-top{display:flex;align-items:center;justify-content:space-between;gap:6px;}',
      '.tgw-node-name{font-family:var(--font-display,sans-serif);font-size:.86rem;font-weight:700;color:var(--text-primary,#f1f5f9);display:inline-flex;align-items:center;gap:6px;min-width:0;}',
      '.tgw-led{width:8px;height:8px;border-radius:50%;background:var(--accent,#2dd4bf);box-shadow:0 0 8px var(--accent,#2dd4bf);flex-shrink:0;}',
      '.tgw-led.is-off{background:var(--text-muted,#64748b);box-shadow:none;}',
      '.tgw-led.is-err{background:var(--tgw-danger);box-shadow:0 0 8px var(--tgw-danger);}',
      '.tgw-node-status{font-family:var(--font-mono,monospace);font-size:.64rem;padding:2px 6px;border-radius:999px;border:1px solid var(--accent-border,rgba(45,212,191,.35));color:var(--accent,#2dd4bf);background:var(--accent-soft,rgba(45,212,191,.12));}',
      '.tgw-node-status.is-warn{color:var(--gold,#f59e0b);border-color:var(--gold-border,rgba(245,158,11,.38));background:var(--gold-soft,rgba(245,158,11,.13));}',
      '.tgw-node-status.is-err{color:var(--tgw-danger);border-color:var(--tgw-danger-border);background:var(--tgw-danger-soft);}',
      '.tgw-node-meta{font-family:var(--font-mono,monospace);font-size:.69rem;color:var(--text-muted,#94a3b8);}',
      '.tgw-node-vals{font-family:var(--font-mono,monospace);font-size:.73rem;color:var(--text-secondary,#cbd5e1);}',

      '.tgw-card{display:flex;flex-direction:column;gap:11px;padding:14px;border-radius:12px;background:var(--bg-alt,#0d131b);border:1px solid var(--border,rgba(148,163,184,.16));}',
      '.tgw-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;}',
      '.tgw-head h4{margin:0;font-family:var(--font-display,sans-serif);font-size:.95rem;font-weight:700;}',
      '.tgw-sub{font-family:var(--font-mono,monospace);font-size:.7rem;color:var(--text-muted,#94a3b8);}',

      '.tgw-dissector-grid{display:grid;grid-template-columns:minmax(0,1.28fr) minmax(0,.72fr);gap:12px;}',
      '.tgw-hex-segments{display:flex;flex-wrap:wrap;gap:5px;}',
      '.tgw-seg{padding:5px 7px;border-radius:6px;border:1px solid var(--border,rgba(148,163,184,.2));background:var(--bg-surface,#121a24);font-family:var(--font-mono,monospace);font-size:.71rem;color:var(--text-primary,#f1f5f9);cursor:pointer;text-align:left;transition:border-color .15s,transform .15s;}',
      '.tgw-seg:hover,.tgw-seg.is-selected{border-color:var(--accent,#2dd4bf);transform:translateY(-1px);box-shadow:0 0 0 1px var(--accent-soft,rgba(45,212,191,.2));}',
      '.tgw-seg.is-noise{border-color:var(--gold-border,rgba(245,158,11,.4));color:var(--gold,#f59e0b);}',
      '.tgw-seg.is-bad{border-color:var(--tgw-danger-border);color:var(--tgw-danger);}',
      '.tgw-seg__tag{display:block;font-size:.62rem;color:var(--text-muted,#94a3b8);}',
      '.tgw-inspector-bar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;padding:9px 11px;border-radius:8px;background:var(--bg-surface,#121a24);border:1px solid var(--border,rgba(148,163,184,.16));font-family:var(--font-mono,monospace);font-size:.72rem;color:var(--text-secondary,#cbd5e1);line-height:1.45;}',

      '.tgw-reply-box{padding:10px 11px;border-radius:9px;background:var(--bg-surface,#121a24);border:1px solid var(--border,rgba(148,163,184,.16));display:flex;flex-direction:column;gap:6px;font-family:var(--font-mono,monospace);font-size:.71rem;}',
      '.tgw-reply-hex{color:var(--accent,#2dd4bf);word-break:break-all;line-height:1.45;}',
      '.tgw-reply-hex.is-err{color:var(--tgw-danger);}',

      '.tgw-meter{display:grid;grid-template-columns:1fr auto;gap:6px 12px;align-items:center;padding:9px 11px;border-radius:9px;background:var(--bg-surface,#121a24);border:1px solid var(--border,rgba(148,163,184,.14));font-family:var(--font-mono,monospace);font-size:.71rem;}',
      '.tgw-meter-bars{display:flex;flex-direction:column;gap:4px;}',
      '.tgw-meter-row{display:grid;grid-template-columns:108px 1fr 56px;gap:8px;align-items:center;}',
      '.tgw-meter-track{height:7px;border-radius:999px;background:var(--bg-alt,#0d131b);overflow:hidden;}',
      '.tgw-meter-fill{height:100%;border-radius:999px;background:var(--accent,#2dd4bf);}',
      '.tgw-meter-fill--json{background:var(--gold,#f59e0b);opacity:.72;}',

      '.tgw-ctrl-row{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,.9fr);gap:12px;align-items:start;}',
      '.tgw-sliders{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 12px;}',
      '.tgw-field-row{display:flex;flex-direction:column;gap:4px;padding:7px 9px;border-radius:8px;background:var(--bg-surface,#121a24);border:1px solid var(--border,rgba(148,163,184,.14));}',
      '.tgw-field-row label{display:flex;justify-content:space-between;font-family:var(--font-mono,monospace);font-size:.71rem;color:var(--text-secondary,#cbd5e1);}',
      '.tgw-field-row label strong{color:var(--accent,#2dd4bf);}',
      '.tgw-range{width:100%;accent-color:var(--accent,#2dd4bf);cursor:pointer;}',

      '.tgw-btn-grid{display:flex;flex-wrap:wrap;gap:7px;}',
      '.tgw-btn{display:inline-flex;align-items:center;gap:5px;padding:6px 10px;border-radius:7px;font-family:var(--font-mono,monospace);font-size:.72rem;font-weight:500;border:1px solid var(--border,rgba(148,163,184,.22));background:var(--bg-surface,#121a24);color:var(--text-primary,#f1f5f9);cursor:pointer;transition:border-color .15s,background-color .15s,color .15s;}',
      '.tgw-btn:hover{border-color:var(--accent-border,rgba(45,212,191,.45));color:var(--accent,#2dd4bf);}',
      '.tgw-btn--primary{background:var(--accent-soft,rgba(45,212,191,.15));border-color:var(--accent-border,rgba(45,212,191,.42));color:var(--accent,#2dd4bf);}',
      '.tgw-btn--warn{background:var(--gold-soft,rgba(245,158,11,.14));border-color:var(--gold-border,rgba(245,158,11,.36));color:var(--gold,#f59e0b);}',
      '.tgw-btn--danger{background:var(--tgw-danger-soft);border-color:var(--tgw-danger-border);color:var(--tgw-danger);}',

      '.tgw-bottom{display:grid;grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr);gap:14px;}',
      '.tgw-list{display:flex;flex-direction:column;gap:6px;max-height:150px;overflow-y:auto;}',
      '.tgw-alert-row{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 9px;border-radius:7px;background:var(--tgw-danger-soft);border:1px solid var(--tgw-danger-border);font-size:.73rem;}',
      '.tgw-alert-row.is-acked{background:var(--bg-surface,#121a24);border-color:var(--border,rgba(148,163,184,.16));color:var(--text-muted,#94a3b8);}',
      '.tgw-ack-btn{padding:3px 8px;border-radius:5px;font-family:var(--font-mono,monospace);font-size:.68rem;border:1px solid var(--accent-border,rgba(45,212,191,.4));background:var(--accent-soft,rgba(45,212,191,.12));color:var(--accent,#2dd4bf);cursor:pointer;}',

      '.tgw-ep-tabs{display:flex;flex-wrap:wrap;gap:6px;}',
      '.tgw-ep-btn{font-family:var(--font-mono,monospace);font-size:.69rem;padding:4px 8px;border-radius:6px;border:1px solid var(--border,rgba(148,163,184,.18));background:var(--bg-surface,#121a24);color:var(--text-secondary,#cbd5e1);cursor:pointer;}',
      '.tgw-ep-btn.is-active{border-color:var(--accent-border,rgba(45,212,191,.45));background:var(--accent-soft,rgba(45,212,191,.14));color:var(--accent,#2dd4bf);}',
      '.tgw-json{margin:0;padding:10px 11px;border-radius:8px;background:var(--bg-surface,#121a24);border:1px solid var(--border,rgba(148,163,184,.15));font-family:var(--font-mono,monospace);font-size:.7rem;line-height:1.45;color:var(--text-secondary,#cbd5e1);max-height:185px;overflow:auto;white-space:pre;}',

      '.tgw-log-line{font-family:var(--font-mono,monospace);font-size:.7rem;line-height:1.42;color:var(--text-secondary,#9fb0c4);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
      '.tgw-log-line strong{color:var(--accent,#2dd4bf);}',
      '.tgw-log-line.is-warn strong{color:var(--gold,#f59e0b);}',
      '.tgw-log-line.is-err strong{color:var(--tgw-danger);}',
      '.tgw-empty{font-family:var(--font-mono,monospace);font-size:.72rem;color:var(--text-muted,#94a3b8);}',

      '@media (max-width:960px){.tgw-roster{grid-template-columns:repeat(2,minmax(0,1fr));}.tgw-dissector-grid,.tgw-ctrl-row,.tgw-bottom{grid-template-columns:1fr;}}',
      '@media (max-width:560px){.tgw-roster,.tgw-sliders{grid-template-columns:1fr;}.tgw-meter{grid-template-columns:1fr;}.tgw-meter-row{grid-template-columns:86px 1fr 48px;}}'
    ].join('\n');
    document.head.appendChild(style);
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function cloneFleet() {
    return INITIAL_FLEET.map(function (d) {
      return {
        uid: d.uid,
        pid: d.pid,
        name: d.name,
        chip: d.chip,
        fw: d.fw,
        registered: d.registered,
        tempC: d.tempC,
        currentA: d.currentA,
        vibG: d.vibG,
        batteryMv: d.batteryMv,
        rssiDbm: d.rssiDbm,
        maxTempC: 75.0,
        maxCurrentA: 15.0,
        seq: 0,
        acks: 0,
        nacks: 0,
        ledOn: d.registered,
        ledError: false,
        readings: [],
        lastSeenIso: 'boot'
      };
    });
  }

  function mountRustTgw1(container) {
    if (!container) return;
    if (typeof container._tgwCleanup === 'function') {
      container._tgwCleanup();
    }

    injectStyles();
    container.innerHTML = '';

    var fleet = cloneFleet();
    var state = {
      selectedIdx: 0,
      transport: 'tcp', // 'tcp' | 'http'
      autoStream: true,
      endpoint: 'devices', // 'devices' | 'stats' | 'alerts' | 'ingest'
      acksTotal: 0,
      nacksTotal: 0,
      bytesSaved: 0,
      lastFrameBytes: null,
      lastNoiseLen: 0,
      lastBitFlipOffset: -1,
      lastReplyFrame: null,
      lastReplyLabel: 'ACK(Ok) · 30 B',
      lastReplyErr: false,
      lastIngestJson: null,
      selectedSeg: 0,
      segments: [],
      alerts: [],
      nextAlertId: 1,
      logs: [],
      bootMs: Date.now()
    };

    function activeNode() {
      return fleet[state.selectedIdx];
    }

    function openAlertsFor(uid) {
      var n = 0;
      for (var i = 0; i < state.alerts.length; i++) {
        if (!state.alerts[i].acked && (uid === undefined || state.alerts[i].uid === uid)) n++;
      }
      return n;
    }

    var root = el('div', 'tgw-root');

    /* 1. Header + Transport Switch */
    var topbar = el('div', 'tgw-topbar');
    var titleCol = el('div');
    var kicker = el('div', 'tgw-kicker');
    kicker.appendChild(el('span', 'tgw-dot'));
    kicker.appendChild(document.createTextNode('TGW1 BINARY WIRE DISSECTOR · LOCO.RS 1.4 + TOKIO FRAMECODEC'));
    titleCol.appendChild(kicker);
    titleCol.appendChild(el('div', 'tgw-title', '41B Big-Endian Telemetry Framing, SeaORM SQLite Fleet & Axum REST API'));

    var topActions = el('div', 'tgw-top-actions');
    var trBox = el('div', 'tgw-transport');
    var btnTcp = el('button', 'tgw-tr-btn is-active', 'TCP :9000 FrameCodec');
    var btnHttp = el('button', 'tgw-tr-btn', 'HTTP :5150 /api/ingest/frame');
    btnTcp.type = 'button';
    btnHttp.type = 'button';
    trBox.appendChild(btnTcp);
    trBox.appendChild(btnHttp);

    var btnSimFleet = el('button', 'tgw-btn tgw-btn--primary', 'cargo loco task fleet:simulate');
    btnSimFleet.type = 'button';

    var nodeLink = el('a', 'tgw-repo-link', 'telemetry-node-esp32 ↗');
    nodeLink.href = TGW.NODE_REPO;
    nodeLink.target = '_blank';
    nodeLink.rel = 'noopener noreferrer';

    var gwLink = el('a', 'tgw-repo-link', 'telemetry-gateway ↗');
    gwLink.href = TGW.GW_REPO;
    gwLink.target = '_blank';
    gwLink.rel = 'noopener noreferrer';

    topActions.appendChild(trBox);
    topActions.appendChild(btnSimFleet);
    topActions.appendChild(nodeLink);
    topActions.appendChild(gwLink);
    topbar.appendChild(titleCol);
    topbar.appendChild(topActions);
    root.appendChild(topbar);

    /* 2. Multi-Node Fleet Roster */
    var rosterGrid = el('div', 'tgw-roster');
    root.appendChild(rosterGrid);

    /* 3. Centerpiece: Wire Dissector + Reply Frame + Binary-vs-JSON Meter + Controls */
    var dissectorCard = el('section', 'tgw-card');
    var dissHead = el('div', 'tgw-head');
    dissHead.appendChild(el('h4', null, '1. TGW1 Big-Endian Binary Wire Dissector & Reply Codec'));
    var dissMeta = el('span', 'tgw-sub', '41 bytes · CRC-16/CCITT-FALSE (poly 0x1021)');
    dissHead.appendChild(dissMeta);
    dissectorCard.appendChild(dissHead);

    var dissGrid = el('div', 'tgw-dissector-grid');
    var dissLeft = el('div', null);
    dissLeft.style.display = 'flex';
    dissLeft.style.flexDirection = 'column';
    dissLeft.style.gap = '9px';

    var segWrap = el('div', 'tgw-hex-segments');
    var inspBar = el('div', 'tgw-inspector-bar');
    var inspText = el('span', null, 'Click any byte segment above to inspect offsets and encoding.');
    var btnFlipSeg = el('button', 'tgw-btn tgw-btn--danger', 'Flip Bit in Selected Field');
    btnFlipSeg.type = 'button';
    inspBar.appendChild(inspText);
    inspBar.appendChild(btnFlipSeg);

    dissLeft.appendChild(segWrap);
    dissLeft.appendChild(inspBar);

    var dissRight = el('div', 'tgw-reply-box');
    var replyHead = el('div', 'tgw-head');
    replyHead.appendChild(el('strong', null, 'Gateway Reply Frame (30B)'));
    var replyBadge = el('span', 'tgw-node-status', 'ACK(Ok)');
    replyHead.appendChild(replyBadge);
    var replyHex = el('div', 'tgw-reply-hex', '');
    var replyDecode = el('div', 'tgw-sub', '');
    dissRight.appendChild(replyHead);
    dissRight.appendChild(replyHex);
    dissRight.appendChild(replyDecode);

    dissGrid.appendChild(dissLeft);
    dissGrid.appendChild(dissRight);
    dissectorCard.appendChild(dissGrid);

    /* Wire Footprint Bar */
    var meter = el('div', 'tgw-meter');
    var meterBars = el('div', 'tgw-meter-bars');
    var rowBin = el('div', 'tgw-meter-row');
    rowBin.appendChild(el('span', null, 'TGW1 Binary'));
    var trackBin = el('div', 'tgw-meter-track');
    var fillBin = el('div', 'tgw-meter-fill');
    fillBin.style.width = '25%';
    trackBin.appendChild(fillBin);
    var lblBin = el('span', null, '41 B');
    rowBin.appendChild(trackBin);
    rowBin.appendChild(lblBin);

    var rowJson = el('div', 'tgw-meter-row');
    rowJson.appendChild(el('span', null, 'JSON Equiv'));
    var trackJson = el('div', 'tgw-meter-track');
    var fillJson = el('div', 'tgw-meter-fill tgw-meter-fill--json');
    fillJson.style.width = '100%';
    trackJson.appendChild(fillJson);
    var lblJson = el('span', null, '~162 B');
    rowJson.appendChild(trackJson);
    rowJson.appendChild(lblJson);

    meterBars.appendChild(rowBin);
    meterBars.appendChild(rowJson);
    var meterSaved = el('div', null, '0 B saved · 0 B heap alloc');
    meter.appendChild(meterBars);
    meter.appendChild(meterSaved);
    dissectorCard.appendChild(meter);

    /* Active Node Controls & Actions */
    var ctrlRow = el('div', 'tgw-ctrl-row');
    var sliders = el('div', 'tgw-sliders');

    function makeSlider(title, min, max, step, val, fmt, onChange) {
      var wrap = el('div', 'tgw-field-row');
      var lbl = el('label');
      lbl.appendChild(el('span', null, title));
      var out = el('strong', null, fmt(val));
      lbl.appendChild(out);
      var inp = el('input', 'tgw-range');
      inp.type = 'range';
      inp.min = String(min);
      inp.max = String(max);
      inp.step = String(step);
      inp.value = String(val);
      inp.addEventListener('input', function () {
        var v = parseFloat(inp.value);
        out.textContent = fmt(v);
        onChange(v);
      });
      wrap.appendChild(lbl);
      wrap.appendChild(inp);
      sliders.appendChild(wrap);
      return { input: inp, out: out, fmt: fmt };
    }

    var slTemp = makeSlider('Temperature', 20, 105, 0.5, 42.5, function (v) { return v.toFixed(1) + ' °C'; }, function (v) {
      activeNode().tempC = v;
      renderRoster();
    });
    var slCurr = makeSlider('Current', 0.5, 22, 0.25, 3.25, function (v) { return v.toFixed(2) + ' A'; }, function (v) {
      activeNode().currentA = v;
      renderRoster();
    });
    var slVib = makeSlider('Vibration', 0.05, 3.5, 0.05, 0.35, function (v) { return v.toFixed(2) + ' g'; }, function (v) {
      activeNode().vibG = v;
      renderRoster();
    });
    var slBatt = makeSlider('Battery', 3000, 4200, 20, 3720, function (v) { return Math.round(v) + ' mV'; }, function (v) {
      activeNode().batteryMv = Math.round(v);
    });

    var btnGrid = el('div', 'tgw-btn-grid');
    var btnSendTel = el('button', 'tgw-btn tgw-btn--primary', 'Send Telemetry (41B)');
    var btnSendHb = el('button', 'tgw-btn', 'Send Heartbeat (29B)');
    var btnNoise = el('button', 'tgw-btn tgw-btn--warn', 'Prepend 7B Noise');
    var btnBitFlip = el('button', 'tgw-btn tgw-btn--danger', 'Flip 1 Bit (CRC Test)');
    var btnFault = el('button', 'tgw-btn tgw-btn--danger', 'Inject 92.5°C Fault');
    var btnAuto = el('button', 'tgw-btn', 'Auto-Stream: ON');
    [btnSendTel, btnSendHb, btnNoise, btnBitFlip, btnFault, btnAuto].forEach(function (b) {
      b.type = 'button';
      btnGrid.appendChild(b);
    });

    ctrlRow.appendChild(sliders);
    ctrlRow.appendChild(btnGrid);
    dissectorCard.appendChild(ctrlRow);
    root.appendChild(dissectorCard);

    /* 4. Bottom Split: Thresholds & AlertEvaluator + Live Axum REST API Explorer */
    var bottom = el('div', 'tgw-bottom');

    var alertCard = el('section', 'tgw-card');
    var alertHead = el('div', 'tgw-head');
    alertHead.appendChild(el('h4', null, '2. AlertEvaluator & Per-Device Thresholds'));
    var alertSummary = el('span', 'tgw-sub', 'PATCH /api/devices/{pid}/thresholds');
    alertHead.appendChild(alertSummary);
    alertCard.appendChild(alertHead);

    var threshSliders = el('div', 'tgw-sliders');
    var slMaxTemp = makeSlider('max_temp_c', 50, 100, 1, 75, function (v) { return v.toFixed(0) + ' °C'; }, function (v) {
      activeNode().maxTempC = v;
      addLog('PATCH REST', '/api/devices/' + activeNode().pid + '/thresholds max_temp_c=' + v, 'info');
      renderRestExplorer();
    });
    var slMaxCurr = makeSlider('max_current_a', 5, 25, 0.5, 15, function (v) { return v.toFixed(1) + ' A'; }, function (v) {
      activeNode().maxCurrentA = v;
      addLog('PATCH REST', '/api/devices/' + activeNode().pid + '/thresholds max_current_a=' + v.toFixed(1), 'info');
      renderRestExplorer();
    });
    alertCard.appendChild(threshSliders);

    var alertList = el('div', 'tgw-list');
    alertCard.appendChild(alertList);

    var restCard = el('section', 'tgw-card');
    var restHead = el('div', 'tgw-head');
    restHead.appendChild(el('h4', null, '3. Live Loco.rs Axum REST API (:5150) & FrameCodec'));
    restHead.appendChild(el('span', 'tgw-sub', 'Bearer JWT · SeaORM SQLite'));
    restCard.appendChild(restHead);

    var epTabs = el('div', 'tgw-ep-tabs');
    var ENDPOINTS = [
      ['devices', 'GET /api/devices'],
      ['stats', 'GET /api/devices/{pid}/stats'],
      ['alerts', 'GET /api/alerts?open=true'],
      ['ingest', 'POST /api/ingest/frame']
    ];
    var epButtons = {};
    ENDPOINTS.forEach(function (ep) {
      var b = el('button', 'tgw-ep-btn' + (ep[0] === state.endpoint ? ' is-active' : ''), ep[1]);
      b.type = 'button';
      b.addEventListener('click', function () {
        state.endpoint = ep[0];
        Object.keys(epButtons).forEach(function (k) {
          epButtons[k].classList.toggle('is-active', k === state.endpoint);
        });
        renderRestExplorer();
      });
      epButtons[ep[0]] = b;
      epTabs.appendChild(b);
    });
    restCard.appendChild(epTabs);

    var restJson = el('pre', 'tgw-json');
    restCard.appendChild(restJson);

    var logList = el('div', 'tgw-list');
    restCard.appendChild(logList);

    bottom.appendChild(alertCard);
    bottom.appendChild(restCard);
    root.appendChild(bottom);
    container.appendChild(root);

    function syncSlidersToActive() {
      var d = activeNode();
      slTemp.input.value = String(d.tempC);
      slTemp.out.textContent = slTemp.fmt(d.tempC);
      slCurr.input.value = String(d.currentA);
      slCurr.out.textContent = slCurr.fmt(d.currentA);
      slVib.input.value = String(d.vibG);
      slVib.out.textContent = slVib.fmt(d.vibG);
      slBatt.input.value = String(d.batteryMv);
      slBatt.out.textContent = slBatt.fmt(d.batteryMv);
      slMaxTemp.input.value = String(d.maxTempC);
      slMaxTemp.out.textContent = slMaxTemp.fmt(d.maxTempC);
      slMaxCurr.input.value = String(d.maxCurrentA);
      slMaxCurr.out.textContent = slMaxCurr.fmt(d.maxCurrentA);
    }

    function addLog(tag, msg, level) {
      state.logs.unshift({ tag: tag, msg: msg, level: level || 'info' });
      if (state.logs.length > 14) state.logs.pop();
      renderLogs();
    }

    function renderLogs() {
      logList.innerHTML = '';
      state.logs.forEach(function (entry) {
        var line = el('div', 'tgw-log-line' + (entry.level === 'warn' ? ' is-warn' : entry.level === 'err' ? ' is-err' : ''));
        line.appendChild(el('strong', null, '[' + entry.tag + '] '));
        line.appendChild(document.createTextNode(entry.msg));
        logList.appendChild(line);
      });
    }

    function renderRoster() {
      rosterGrid.innerHTML = '';
      fleet.forEach(function (d, idx) {
        var openCount = openAlertsFor(d.uid);
        var card = el('button', 'tgw-node-card' + (idx === state.selectedIdx ? ' is-selected' : ''));
        card.type = 'button';

        var top = el('div', 'tgw-node-top');
        var nameSpan = el('span', 'tgw-node-name');
        var led = el('span', 'tgw-led' + (d.ledError ? ' is-err' : !d.ledOn ? ' is-off' : ''));
        nameSpan.appendChild(led);
        nameSpan.appendChild(document.createTextNode(d.name));

        var statusCls = !d.registered ? 'is-err' : openCount > 0 ? 'is-warn' : '';
        var statusTxt = !d.registered ? 'UNREG' : openCount > 0 ? openCount + ' ALERT' : 'ONLINE';
        var stBadge = el('span', 'tgw-node-status' + (statusCls ? ' ' + statusCls : ''), statusTxt);
        top.appendChild(nameSpan);
        top.appendChild(stBadge);

        var meta = el('div', 'tgw-node-meta', toHex32(d.uid) + ' · ' + d.chip + ' · seq #' + d.seq);
        var vals = el('div', 'tgw-node-vals', d.tempC.toFixed(1) + '°C · ' + d.currentA.toFixed(2) + 'A · ' + d.vibG.toFixed(2) + 'g');

        card.appendChild(top);
        card.appendChild(meta);
        card.appendChild(vals);
        card.addEventListener('click', function () {
          state.selectedIdx = idx;
          syncSlidersToActive();
          renderRoster();
          renderAlerts();
          renderRestExplorer();
        });
        rosterGrid.appendChild(card);
      });
    }

    function renderAlerts() {
      alertList.innerHTML = '';
      if (!state.alerts.length) {
        alertList.appendChild(el('div', 'tgw-empty', 'No alerts yet. Lower max_temp_c or inject 92.5°C fault.'));
        return;
      }
      state.alerts.slice(0, 8).forEach(function (a) {
        var row = el('div', 'tgw-alert-row' + (a.acked ? ' is-acked' : ''));
        row.appendChild(el('span', null, '#' + a.id + ' ' + a.device + ': ' + a.message));
        if (!a.acked) {
          var ackBtn = el('button', 'tgw-ack-btn', 'Ack');
          ackBtn.type = 'button';
          ackBtn.addEventListener('click', function () {
            a.acked = true;
            addLog('POST REST', '/api/alerts/' + a.id + '/ack -> 200 OK', 'info');
            renderRoster();
            renderAlerts();
            renderRestExplorer();
          });
          row.appendChild(ackBtn);
        } else {
          row.appendChild(el('span', null, 'acked'));
        }
        alertList.appendChild(row);
      });
    }

    function buildSegments(streamBytes, decoded, noiseLen, flipOff) {
      var segs = [];
      if (noiseLen > 0) {
        segs.push({
          tag: 'noise(' + noiseLen + 'B)',
          startByte: 0,
          hex: bytesToHex(streamBytes.subarray(0, noiseLen)),
          cls: 'is-noise',
          detail: 'Offsets [0..' + noiseLen + ']: leading line noise discarded by StreamFramer/FrameCodec scanning for 0x54 0x47.'
        });
      }
      var f = streamBytes.subarray(noiseLen);
      if (f.length < 25) return segs;

      var view = new DataView(f.buffer, f.byteOffset, f.byteLength);
      var payloadLen = view.getUint16(21, false);
      var msgType = f[3];
      var crcOff = 23 + payloadLen;
      var badCrc = decoded && !decoded.ok && decoded.error === 'BadCrc';

      function segHit(s, e) {
        return flipOff >= noiseLen + s && flipOff < noiseLen + e;
      }

      segs.push({ tag: 'magic[0..2]', startByte: noiseLen + 0, hex: bytesToHex(f.subarray(0, 2)), cls: segHit(0, 2) ? 'is-bad' : '', detail: 'Offsets [0..2]: ASCII "TG" (0x54 0x47) frame sync header (excluded from CRC-16).' });
      segs.push({ tag: 'ver[2]', startByte: noiseLen + 2, hex: toHexByte(f[2]), cls: f[2] !== 1 || segHit(2, 3) ? 'is-bad' : '', detail: 'Offset [2]: Protocol version = 0x' + toHexByte(f[2]) + (f[2] === 1 ? ' (TGW1).' : ' (UnsupportedVersion!).') });
      segs.push({ tag: 'type[3]', startByte: noiseLen + 3, hex: toHexByte(msgType), cls: segHit(3, 4) ? 'is-bad' : '', detail: 'Offset [3]: msg_type = 0x' + toHexByte(msgType) + ' (' + (msgType === 1 ? 'Telemetry' : msgType === 2 ? 'Heartbeat' : 'Other') + ').' });
      segs.push({ tag: 'uid[4..8]', startByte: noiseLen + 4, hex: bytesToHex(f.subarray(4, 8)), cls: segHit(4, 8) ? 'is-bad' : '', detail: 'Offsets [4..8]: device_uid = ' + toHex32(view.getUint32(4, false)) + ' (u32 big-endian).' });
      segs.push({ tag: 'seq[8..12]', startByte: noiseLen + 8, hex: bytesToHex(f.subarray(8, 12)), cls: segHit(8, 12) ? 'is-bad' : '', detail: 'Offsets [8..12]: sequence = ' + view.getUint32(8, false) + ' (u32 big-endian).' });
      segs.push({ tag: 'ts[12..20]', startByte: noiseLen + 12, hex: bytesToHex(f.subarray(12, 20)), cls: segHit(12, 20) ? 'is-bad' : '', detail: 'Offsets [12..20]: timestamp_ms = ' + readUint64Be(view, 12) + ' (u64 big-endian).' });
      segs.push({ tag: 'flags[20]', startByte: noiseLen + 20, hex: toHexByte(f[20]), cls: segHit(20, 21) ? 'is-bad' : '', detail: 'Offset [20]: flags = 0x' + toHexByte(f[20]) + ' (0x01 LowBatt | 0x02 Fault | 0x04 Calibrated).' });
      segs.push({ tag: 'len[21..23]', startByte: noiseLen + 21, hex: bytesToHex(f.subarray(21, 23)), cls: segHit(21, 23) ? 'is-bad' : '', detail: 'Offsets [21..23]: payload_len = ' + payloadLen + ' bytes (u16 big-endian).' });

      if (msgType === TGW.MSG_TELEMETRY && payloadLen === 16 && f.length >= 41) {
        segs.push({
          tag: 'payload[23..39]',
          startByte: noiseLen + 23,
          hex: bytesToHex(f.subarray(23, 39)),
          cls: segHit(23, 39) ? 'is-bad' : '',
          detail: 'Offsets [23..39] (16B Telemetry BE): temp=' + view.getFloat32(23, false).toFixed(2) + '°C, curr=' + view.getFloat32(27, false).toFixed(2) + 'A, vib=' + view.getFloat32(31, false).toFixed(2) + 'g, batt=' + view.getUint16(35, false) + 'mV, rssi=' + view.getInt16(37, false) + 'dBm.'
        });
      } else if (f.length >= crcOff) {
        segs.push({
          tag: 'payload[23..' + crcOff + ']',
          startByte: noiseLen + 23,
          hex: bytesToHex(f.subarray(23, crcOff)),
          cls: segHit(23, crcOff) ? 'is-bad' : '',
          detail: msgType === TGW.MSG_HEARTBEAT && payloadLen === 4
            ? 'Offsets [23..27] (4B Heartbeat BE): uptime_secs = ' + view.getUint32(23, false) + 's.'
            : 'Offsets [23..' + crcOff + ']: ' + payloadLen + 'B payload.'
        });
      }

      if (f.length >= crcOff + 2) {
        segs.push({
          tag: 'crc16[' + crcOff + '..' + (crcOff + 2) + ']',
          startByte: noiseLen + crcOff,
          hex: bytesToHex(f.subarray(crcOff, crcOff + 2)),
          cls: badCrc || segHit(crcOff, crcOff + 2) ? 'is-bad' : '',
          detail: badCrc
            ? 'Offsets [' + crcOff + '..' + (crcOff + 2) + ']: wire CRC=' + toHex16(decoded.actualCrc) + ' != computed=' + toHex16(decoded.expectedCrc) + ' -> Gateway replies NACK(BadCrc)!'
            : 'Offsets [' + crcOff + '..' + (crcOff + 2) + ']: CRC-16/CCITT-FALSE = ' + toHex16(view.getUint16(crcOff, false)) + ' over bytes [2..' + crcOff + '].'
        });
      }

      return segs;
    }

    function renderDissector(streamBytes, decoded, noiseLen, flipOff) {
      var segs = buildSegments(streamBytes, decoded, noiseLen, flipOff);
      state.segments = segs;
      if (state.selectedSeg >= segs.length) state.selectedSeg = 0;

      segWrap.innerHTML = '';
      segs.forEach(function (seg, idx) {
        var btn = el('button', 'tgw-seg' + (seg.cls ? ' ' + seg.cls : '') + (idx === state.selectedSeg ? ' is-selected' : ''));
        btn.type = 'button';
        btn.appendChild(el('span', 'tgw-seg__tag', seg.tag));
        btn.appendChild(el('span', null, seg.hex));
        btn.addEventListener('click', function () {
          state.selectedSeg = idx;
          renderDissector(streamBytes, decoded, noiseLen, flipOff);
        });
        segWrap.appendChild(btn);
      });

      if (segs[state.selectedSeg]) {
        inspText.textContent = segs[state.selectedSeg].detail;
      }

      var frameSize = streamBytes.length - noiseLen;
      var jsonSize = frameSize === 29 ? 94 : 162;
      var pct = Math.max(12, Math.min(100, Math.round((frameSize / jsonSize) * 100)));
      fillBin.style.width = pct + '%';
      lblBin.textContent = frameSize + ' B';
      lblJson.textContent = '~' + jsonSize + ' B';
      meterSaved.textContent = state.bytesSaved + ' B saved vs JSON · ' + state.acksTotal + ' ACK / ' + state.nacksTotal + ' NACK';

      dissMeta.textContent = (noiseLen > 0 ? noiseLen + 'B noise + ' : '') + frameSize + 'B frame · ' + (state.transport === 'tcp' ? 'TCP :9000 FrameCodec' : 'HTTP :5150 POST /api/ingest/frame');
    }

    function renderReplyBox() {
      if (!state.lastReplyFrame) return;
      replyBadge.textContent = state.lastReplyLabel;
      replyBadge.className = 'tgw-node-status' + (state.lastReplyErr ? ' is-err' : '');
      replyHex.textContent = bytesToHex(state.lastReplyFrame, true);
      replyHex.className = 'tgw-reply-hex' + (state.lastReplyErr ? ' is-err' : '');
      var view = new DataView(state.lastReplyFrame.buffer);
      var ackedSeq = view.getUint32(23, false);
      var stCode = state.lastReplyFrame[27];
      var crc = view.getUint16(28, false);
      replyDecode.textContent = 'acked_seq=' + ackedSeq + ' · status=' + stCode + ' (' + ackStatusName(stCode) + ') · crc16=' + toHex16(crc);
    }

    function renderRestExplorer() {
      var d = activeNode();
      var payload = null;
      if (state.endpoint === 'devices') {
        payload = {
          page: 1,
          page_size: 20,
          devices: fleet.filter(function (x) { return x.registered; }).map(function (x) {
            return {
              pid: x.pid,
              hardware_uid: toHex32(x.uid),
              name: x.name,
              firmware_version: x.fw,
              max_temp_c: x.maxTempC,
              max_current_a: x.maxCurrentA,
              open_alerts: openAlertsFor(x.uid),
              status: openAlertsFor(x.uid) > 0 ? 'degraded' : 'online'
            };
          })
        };
      } else if (state.endpoint === 'stats') {
        var r = d.readings;
        var avgT = r.length ? r.reduce(function (s, x) { return s + x.tempC; }, 0) / r.length : d.tempC;
        var maxT = r.length ? r.reduce(function (m, x) { return Math.max(m, x.tempC); }, -999) : d.tempC;
        var avgI = r.length ? r.reduce(function (s, x) { return s + x.currentA; }, 0) / r.length : d.currentA;
        payload = {
          pid: d.pid,
          hardware_uid: toHex32(d.uid),
          samples_stored: r.length,
          avg_temp_c: Number(avgT.toFixed(2)),
          max_temp_c: Number(maxT.toFixed(2)),
          avg_current_a: Number(avgI.toFixed(2)),
          thresholds: { max_temp_c: d.maxTempC, max_current_a: d.maxCurrentA }
        };
      } else if (state.endpoint === 'alerts') {
        var open = state.alerts.filter(function (a) { return !a.acked; }).map(function (a) {
          return { id: a.id, device: a.device, message: a.message, acked: a.acked };
        });
        payload = { open_count: open.length, alerts: open.slice(0, 8) };
      } else {
        payload = state.lastIngestJson || {
          endpoint: 'POST /api/ingest/frame',
          status: '202 Accepted',
          transport: state.transport,
          reply_hex: state.lastReplyFrame ? bytesToHex(state.lastReplyFrame, false) : ''
        };
      }
      restJson.textContent = JSON.stringify(payload, null, 2);
    }

    function processStreamBytes(node, streamBytes, noiseLen, flipOff, opts) {
      var decoded = decodeStreamFrame(streamBytes);
      state.lastFrameBytes = streamBytes;
      state.lastNoiseLen = noiseLen;
      state.lastBitFlipOffset = flipOff;

      if (decoded.noiseDropped > 0) {
        addLog('FrameCodec', 'Resynced past ' + decoded.noiseDropped + 'B noise onto 0x5447 ("TG")', 'warn');
      }

      var isAck = true;
      var replyStatus = TGW.ACK_OK;
      var seq = decoded.sequence !== undefined ? decoded.sequence : node.seq;

      if (!decoded.ok) {
        isAck = false;
        replyStatus = decoded.error === 'BadCrc' ? TGW.ACK_BAD_CRC : TGW.ACK_MALFORMED;
        addLog('FrameCodec', 'Rejected seq=' + seq + ': ' + decoded.error + ' -> NACK(' + ackStatusName(replyStatus) + ')', 'err');
      } else {
        var target = fleet.find(function (x) { return (x.uid >>> 0) === (decoded.deviceUid >>> 0); });
        if (!target || !target.registered) {
          isAck = false;
          replyStatus = TGW.ACK_UNKNOWN_DEVICE;
          addLog('Gateway', 'Unknown UID ' + toHex32(decoded.deviceUid) + ' -> NACK(UnknownDevice)', 'err');
        } else if (decoded.payload.kind === 'Telemetry') {
          var p = decoded.payload;
          target.readings.push({ tempC: p.temperatureC, currentA: p.currentA, vibG: p.vibrationG });
          if (target.readings.length > 64) target.readings.shift();

          var triggered = [];
          if (p.temperatureC > target.maxTempC) triggered.push('temp ' + p.temperatureC.toFixed(1) + '°C > ' + target.maxTempC + '°C');
          if (p.currentA > target.maxCurrentA) triggered.push('current ' + p.currentA.toFixed(2) + 'A > ' + target.maxCurrentA + 'A');
          if (p.vibrationG > TGW.THRESH_VIB_G) triggered.push('vib ' + p.vibrationG.toFixed(2) + 'g > ' + TGW.THRESH_VIB_G + 'g');
          if (p.batteryMv < TGW.THRESH_BATT_MV) triggered.push('batt ' + p.batteryMv + 'mV < ' + TGW.THRESH_BATT_MV + 'mV');
          if ((decoded.flags & TGW.FLAG_FAULT) !== 0) triggered.push('FLAG_FAULT (0x02)');

          if (triggered.length) {
            var alertObj = { id: state.nextAlertId++, uid: target.uid, device: target.name, message: triggered.join(', '), acked: false };
            state.alerts.unshift(alertObj);
            if (state.alerts.length > 24) state.alerts.pop();
            addLog('AlertEvaluator', 'Alert #' + alertObj.id + ' (' + target.name + '): ' + alertObj.message, 'err');
          } else {
            addLog(state.transport === 'http' ? 'HTTP 202' : 'SQLite', target.name + ' seq=' + seq + ' temp=' + p.temperatureC.toFixed(1) + 'C curr=' + p.currentA.toFixed(2) + 'A', 'info');
          }
        } else {
          addLog('Gateway', target.name + ' Heartbeat uptime=' + decoded.payload.uptimeSecs + 's', 'info');
        }
      }

      var replyFrame = encodeAckNackFrame({
        isAck: isAck,
        deviceUid: node.uid,
        ackedSeq: seq,
        status: replyStatus
      });

      if (isAck && replyStatus === TGW.ACK_OK) {
        state.acksTotal += 1;
        node.acks += 1;
        node.ledOn = !node.ledOn;
        node.ledError = false;
        var frameBytesLen = streamBytes.length - noiseLen;
        state.bytesSaved += (frameBytesLen === 29 ? 65 : 121);
      } else {
        state.nacksTotal += 1;
        node.nacks += 1;
        node.ledError = true;
      }

      state.lastReplyFrame = replyFrame;
      state.lastReplyLabel = (isAck ? 'ACK' : 'NACK') + '(' + ackStatusName(replyStatus) + ') · 30B';
      state.lastReplyErr = !isAck;
      state.lastIngestJson = {
        endpoint: state.transport === 'http' ? 'POST /api/ingest/frame' : 'TCP :9000 FrameCodec',
        http_status: isAck ? '202 Accepted' : '400 Bad Request',
        device_uid: toHex32(node.uid),
        seq: seq,
        result: (isAck ? 'ACK' : 'NACK') + '(' + ackStatusName(replyStatus) + ')',
        reply_hex: bytesToHex(replyFrame, false)
      };

      renderDissector(streamBytes, decoded, noiseLen, flipOff);
      renderReplyBox();
      renderRoster();
      renderAlerts();
      renderRestExplorer();
    }

    function sendFromNode(node, opts) {
      node.seq = (node.seq + 1) >>> 0;
      var ts = Date.now();
      var flags = TGW.FLAG_CALIBRATED;
      if (node.batteryMv < TGW.THRESH_BATT_MV) flags |= TGW.FLAG_LOW_BATTERY;
      if (opts && opts.fault) flags |= TGW.FLAG_FAULT;

      var raw = opts && opts.kind === 'heartbeat'
        ? encodeHeartbeatFrame({
            deviceUid: node.uid,
            sequence: node.seq,
            timestampMs: ts,
            uptimeSecs: Math.floor((ts - state.bootMs) / 1000)
          })
        : encodeTelemetryFrame({
            deviceUid: node.uid,
            sequence: node.seq,
            timestampMs: ts,
            flags: flags,
            temperatureC: node.tempC,
            currentA: node.currentA,
            vibrationG: node.vibG,
            batteryMv: node.batteryMv,
            rssiDbm: node.rssiDbm
          });

      var flipOff = -1;
      if (opts && opts.bitFlip && raw.length > 25) {
        raw[25] ^= 0x01;
        flipOff = 25;
      }

      var streamBytes = raw;
      var noiseLen = 0;
      if (opts && opts.prependNoise) {
        var noise = new Uint8Array([0x00, 0xff, 0x54, 0x12, 0x6e, 0x6f, 0x69]);
        noiseLen = noise.length;
        streamBytes = new Uint8Array(noise.length + raw.length);
        streamBytes.set(noise, 0);
        streamBytes.set(raw, noise.length);
        if (flipOff >= 0) flipOff += noiseLen;
      }

      processStreamBytes(node, streamBytes, noiseLen, flipOff, opts);
    }

    btnTcp.addEventListener('click', function () {
      state.transport = 'tcp';
      btnTcp.classList.add('is-active');
      btnHttp.classList.remove('is-active');
      addLog('Transport', 'Switched ingest path to TCP :9000 Tokio FrameCodec', 'info');
      if (state.lastFrameBytes) {
        var dec = decodeStreamFrame(state.lastFrameBytes);
        renderDissector(state.lastFrameBytes, dec, state.lastNoiseLen, state.lastBitFlipOffset);
      }
    });

    btnHttp.addEventListener('click', function () {
      state.transport = 'http';
      btnHttp.classList.add('is-active');
      btnTcp.classList.remove('is-active');
      addLog('Transport', 'Switched ingest path to HTTP :5150 POST /api/ingest/frame -> 202', 'info');
      if (state.lastFrameBytes) {
        var dec = decodeStreamFrame(state.lastFrameBytes);
        renderDissector(state.lastFrameBytes, dec, state.lastNoiseLen, state.lastBitFlipOffset);
      }
    });

    btnSimFleet.addEventListener('click', function () {
      addLog('Task', 'Running cargo loco task fleet:simulate across 3 registered nodes...', 'info');
      sendFromNode(fleet[0], { kind: 'telemetry' });
      sendFromNode(fleet[1], { kind: 'telemetry' });
      var savedTemp = fleet[2].tempC;
      fleet[2].tempC = 89.5;
      sendFromNode(fleet[2], { kind: 'telemetry', fault: true });
      fleet[2].tempC = savedTemp;
      syncSlidersToActive();
    });

    btnFlipSeg.addEventListener('click', function () {
      if (!state.lastFrameBytes || !state.segments[state.selectedSeg]) return;
      var mutated = new Uint8Array(state.lastFrameBytes);
      var off = state.segments[state.selectedSeg].startByte;
      if (off >= 0 && off < mutated.length) {
        mutated[off] ^= 0x01;
        processStreamBytes(activeNode(), mutated, state.lastNoiseLen, off, { bitFlip: true });
      }
    });

    btnSendTel.addEventListener('click', function () { sendFromNode(activeNode(), { kind: 'telemetry' }); });
    btnSendHb.addEventListener('click', function () { sendFromNode(activeNode(), { kind: 'heartbeat' }); });
    btnNoise.addEventListener('click', function () { sendFromNode(activeNode(), { kind: 'telemetry', prependNoise: true }); });
    btnBitFlip.addEventListener('click', function () { sendFromNode(activeNode(), { kind: 'telemetry', bitFlip: true }); });
    btnFault.addEventListener('click', function () {
      var node = activeNode();
      node.tempC = 92.5;
      syncSlidersToActive();
      sendFromNode(node, { kind: 'telemetry', fault: true });
    });
    btnAuto.addEventListener('click', function () {
      state.autoStream = !state.autoStream;
      btnAuto.textContent = 'Auto-Stream: ' + (state.autoStream ? 'ON' : 'OFF');
    });

    var autoTick = 0;
    var autoTimer = window.setInterval(function () {
      if (container.offsetParent === null || !state.autoStream) return;
      autoTick += 1;
      var node = activeNode();
      sendFromNode(node, { kind: autoTick % 4 === 0 ? 'heartbeat' : 'telemetry' });
    }, 2400);

    container._tgwCleanup = function () {
      window.clearInterval(autoTimer);
    };

    syncSlidersToActive();
    addLog('System', 'Initialized TGW1 wire dissector + 3-node SeaORM fleet', 'info');
    sendFromNode(fleet[0], { kind: 'telemetry' });
  }

  window.PortfolioDemos.mountRustTgw1 = mountRustTgw1;
})();
