/* ==========================================================================
   Rust Embedded-to-Cloud TGW1 Binary Telemetry Lab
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
    THRESH_TEMP_C: 75.0,
    THRESH_CURRENT_A: 15.0,
    THRESH_VIB_G: 2.5,
    THRESH_BATT_MV: 3300,
    NODE_REPO: 'https://github.com/Ellops/telemetry-node-esp32',
    GW_REPO: 'https://github.com/Ellops/telemetry-gateway'
  };

  var REGISTERED_DEVICES = {
    0x32000001: { name: 'ESP32-Motor-01', chip: 'ESP32-C3 (no_std Embassy)', registered: true },
    0x20400002: { name: 'RP2040-Oven-02', chip: 'RP2040 / Pico W', registered: true },
    0x32000003: { name: 'STM32-Pump-03', chip: 'STM32 Industrial Node', registered: true },
    0xdeadbeef: { name: 'Unregistered Node', chip: 'Unknown Hardware UID', registered: false }
  };

  /* Compile-time CRC-16/CCITT-FALSE table (poly = 0x1021, init = 0xFFFF) */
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
    return (b < 16 ? '0' : '') + b.toString(16);
  }

  function toHex16(v) {
    var s = (v & 0xffff).toString(16).toUpperCase();
    while (s.length < 4) s = '0' + s;
    return '0x' + s;
  }

  function toHex32(v) {
    var s = (v >>> 0).toString(16).toUpperCase();
    while (s.length < 8) s = '0' + s;
    return '0x' + s;
  }

  function bytesToHex(arr) {
    var out = '';
    for (var i = 0; i < arr.length; i++) {
      out += toHexByte(arr[i]);
    }
    return out;
  }

  function writeUint64Be(view, offset, value) {
    var big = BigInt(Math.max(0, Math.floor(value)));
    var hi = Number((big >> 32n) & 0xffffffffn);
    var lo = Number(big & 0xffffffffn);
    view.setUint32(offset, hi, false);
    view.setUint32(offset + 4, lo, false);
  }

  function readUint64Be(view, offset) {
    var hi = BigInt(view.getUint32(offset, false));
    var lo = BigInt(view.getUint32(offset + 4, false));
    return Number((hi << 32n) | lo);
  }

  function encodeTelemetryFrame(opts) {
    var totalLen = TGW.HEADER_LEN + 16 + TGW.CRC_LEN; // 41 bytes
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
    var totalLen = TGW.HEADER_LEN + 4 + TGW.CRC_LEN; // 29 bytes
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
    var totalLen = TGW.HEADER_LEN + 5 + TGW.CRC_LEN; // 30 bytes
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

  /* Mirrors tokio_util::codec::Decoder FrameCodec in telemetry_gateway */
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
    if (version !== TGW.VERSION) {
      return { ok: false, error: 'UnsupportedVersion', version: version, noiseDropped: magicPos };
    }

    var msgType = frame[3];
    var deviceUid = view.getUint32(4, false);
    var sequence = view.getUint32(8, false);
    var timestampMs = readUint64Be(view, 12);
    var flags = frame[20];
    var payloadLen = view.getUint16(21, false);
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
      '.tgw-root {',
      '  --tgw-danger: #f43f5e;',
      '  --tgw-danger-soft: rgba(244, 63, 94, 0.14);',
      '  --tgw-danger-border: rgba(244, 63, 94, 0.38);',
      '  font-family: var(--font-body, Inter, system-ui, sans-serif);',
      '  color: var(--text-primary, #f1f5f9);',
      '  background: var(--bg-surface, #121a24);',
      '  border: 1px solid var(--border, rgba(148, 163, 184, 0.16));',
      '  border-radius: var(--radius-md, 14px);',
      '  overflow: hidden;',
      '  box-shadow: var(--shadow-md, 0 12px 32px rgba(0,0,0,0.32));',
      '}',
      '[data-theme="light"] .tgw-root {',
      '  --tgw-danger: #e11d48;',
      '  --tgw-danger-soft: rgba(225, 29, 72, 0.10);',
      '  --tgw-danger-border: rgba(225, 29, 72, 0.32);',
      '}',
      '.tgw-root *, .tgw-root *::before, .tgw-root *::after { box-sizing: border-box; }',

      '.tgw-header {',
      '  display: flex;',
      '  flex-wrap: wrap;',
      '  align-items: center;',
      '  justify-content: space-between;',
      '  gap: 10px 14px;',
      '  padding: 13px 16px;',
      '  background: var(--bg-alt, #0d131b);',
      '  border-bottom: 1px solid var(--border, rgba(148, 163, 184, 0.16));',
      '}',
      '.tgw-header__title-group {',
      '  display: flex;',
      '  flex-wrap: wrap;',
      '  align-items: center;',
      '  gap: 8px 10px;',
      '}',
      '.tgw-node-pill {',
      '  display: inline-flex;',
      '  align-items: center;',
      '  gap: 7px;',
      '  padding: 4px 10px;',
      '  border-radius: 999px;',
      '  font-family: var(--font-mono, monospace);',
      '  font-size: 0.74rem;',
      '  font-weight: 500;',
      '  color: var(--accent, #2dd4bf);',
      '  background: var(--accent-soft, rgba(45, 212, 191, 0.12));',
      '  border: 1px solid var(--accent-border, rgba(45, 212, 191, 0.32));',
      '}',
      '.tgw-led {',
      '  width: 8px;',
      '  height: 8px;',
      '  border-radius: 50%;',
      '  background: var(--accent, #2dd4bf);',
      '  box-shadow: 0 0 8px var(--accent, #2dd4bf);',
      '  transition: background-color 0.2s ease, box-shadow 0.2s ease, transform 0.2s ease;',
      '}',
      '.tgw-led.is-error {',
      '  background: var(--tgw-danger);',
      '  box-shadow: 0 0 10px var(--tgw-danger);',
      '}',
      '.tgw-header__meta {',
      '  font-family: var(--font-mono, monospace);',
      '  font-size: 0.72rem;',
      '  color: var(--text-muted, #6f8298);',
      '}',
      '.tgw-header__actions {',
      '  display: flex;',
      '  flex-wrap: wrap;',
      '  align-items: center;',
      '  gap: 8px;',
      '}',
      '.tgw-repo-link {',
      '  display: inline-flex;',
      '  align-items: center;',
      '  gap: 5px;',
      '  padding: 5px 10px;',
      '  border-radius: 7px;',
      '  font-family: var(--font-mono, monospace);',
      '  font-size: 0.72rem;',
      '  color: var(--text-secondary, #9fb0c4);',
      '  background: var(--bg-surface, #121a24);',
      '  border: 1px solid var(--border, rgba(148, 163, 184, 0.16));',
      '  text-decoration: none;',
      '  transition: border-color 0.2s ease, color 0.2s ease;',
      '}',
      '.tgw-repo-link:hover {',
      '  color: var(--accent, #2dd4bf);',
      '  border-color: var(--accent-border, rgba(45, 212, 191, 0.35));',
      '}',

      '.tgw-canvas-wrap {',
      '  position: relative;',
      '  width: 100%;',
      '  height: 230px;',
      '  background: var(--bg-alt, #0d131b);',
      '  border-bottom: 1px solid var(--border, rgba(148, 163, 184, 0.16));',
      '}',
      '.tgw-canvas {',
      '  display: block;',
      '  width: 100%;',
      '  height: 100%;',
      '}',

      '.tgw-kpis {',
      '  display: grid;',
      '  grid-template-columns: repeat(4, minmax(0, 1fr));',
      '  border-bottom: 1px solid var(--border, rgba(148, 163, 184, 0.16));',
      '}',
      '.tgw-kpi {',
      '  padding: 11px 14px;',
      '  border-right: 1px solid var(--border, rgba(148, 163, 184, 0.16));',
      '  display: flex;',
      '  flex-direction: column;',
      '  gap: 3px;',
      '}',
      '.tgw-kpi:last-child { border-right: none; }',
      '.tgw-kpi__label {',
      '  font-family: var(--font-mono, monospace);',
      '  font-size: 0.68rem;',
      '  text-transform: uppercase;',
      '  letter-spacing: 0.06em;',
      '  color: var(--text-muted, #6f8298);',
      '}',
      '.tgw-kpi__val {',
      '  font-family: var(--font-display, sans-serif);',
      '  font-size: 1.08rem;',
      '  font-weight: 700;',
      '  color: var(--text-primary, #f1f5f9);',
      '}',
      '.tgw-kpi__sub {',
      '  font-family: var(--font-mono, monospace);',
      '  font-size: 0.7rem;',
      '  color: var(--text-secondary, #9fb0c4);',
      '}',

      '.tgw-body {',
      '  display: grid;',
      '  grid-template-columns: minmax(0, 1.05fr) minmax(0, 1.15fr);',
      '  gap: 14px;',
      '  padding: 14px 16px;',
      '}',
      '.tgw-panel {',
      '  background: var(--bg-alt, #0d131b);',
      '  border: 1px solid var(--border, rgba(148, 163, 184, 0.16));',
      '  border-radius: 10px;',
      '  padding: 12px 14px;',
      '  display: flex;',
      '  flex-direction: column;',
      '  gap: 10px;',
      '}',
      '.tgw-panel__title {',
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: space-between;',
      '  gap: 8px;',
      '  font-family: var(--font-mono, monospace);',
      '  font-size: 0.72rem;',
      '  text-transform: uppercase;',
      '  letter-spacing: 0.06em;',
      '  color: var(--text-muted, #6f8298);',
      '}',

      '.tgw-field-row {',
      '  display: flex;',
      '  flex-direction: column;',
      '  gap: 5px;',
      '}',
      '.tgw-field-row label {',
      '  display: flex;',
      '  justify-content: space-between;',
      '  font-size: 0.78rem;',
      '  color: var(--text-secondary, #9fb0c4);',
      '}',
      '.tgw-field-row label strong {',
      '  font-family: var(--font-mono, monospace);',
      '  color: var(--text-primary, #f1f5f9);',
      '}',
      '.tgw-select {',
      '  width: 100%;',
      '  padding: 6px 10px;',
      '  border-radius: 7px;',
      '  border: 1px solid var(--border, rgba(148, 163, 184, 0.22));',
      '  background: var(--bg-surface, #121a24);',
      '  color: var(--text-primary, #f1f5f9);',
      '  font-family: var(--font-mono, monospace);',
      '  font-size: 0.76rem;',
      '}',
      '.tgw-sliders {',
      '  display: grid;',
      '  grid-template-columns: repeat(2, minmax(0, 1fr));',
      '  gap: 10px 12px;',
      '}',
      '.tgw-range {',
      '  width: 100%;',
      '  accent-color: var(--accent, #2dd4bf);',
      '  cursor: pointer;',
      '}',

      '.tgw-btn-grid {',
      '  display: flex;',
      '  flex-wrap: wrap;',
      '  gap: 7px;',
      '}',
      '.tgw-btn {',
      '  display: inline-flex;',
      '  align-items: center;',
      '  gap: 5px;',
      '  padding: 6px 11px;',
      '  border-radius: 7px;',
      '  font-family: var(--font-mono, monospace);',
      '  font-size: 0.73rem;',
      '  font-weight: 500;',
      '  border: 1px solid var(--border, rgba(148, 163, 184, 0.22));',
      '  background: var(--bg-surface, #121a24);',
      '  color: var(--text-primary, #f1f5f9);',
      '  cursor: pointer;',
      '  transition: border-color 0.18s ease, background-color 0.18s ease, color 0.18s ease;',
      '}',
      '.tgw-btn:hover {',
      '  border-color: var(--accent-border, rgba(45, 212, 191, 0.45));',
      '  color: var(--accent, #2dd4bf);',
      '}',
      '.tgw-btn--primary {',
      '  background: var(--accent-soft, rgba(45, 212, 191, 0.15));',
      '  border-color: var(--accent-border, rgba(45, 212, 191, 0.42));',
      '  color: var(--accent, #2dd4bf);',
      '}',
      '.tgw-btn--warn {',
      '  background: var(--gold-soft, rgba(245, 158, 11, 0.14));',
      '  border-color: var(--gold-border, rgba(245, 158, 11, 0.36));',
      '  color: var(--gold, #f59e0b);',
      '}',
      '.tgw-btn--danger {',
      '  background: var(--tgw-danger-soft);',
      '  border-color: var(--tgw-danger-border);',
      '  color: var(--tgw-danger);',
      '}',

      /* Hex Frame Inspector */
      '.tgw-hex-segments {',
      '  display: flex;',
      '  flex-wrap: wrap;',
      '  gap: 5px;',
      '}',
      '.tgw-seg {',
      '  padding: 4px 7px;',
      '  border-radius: 6px;',
      '  border: 1px solid var(--border, rgba(148, 163, 184, 0.2));',
      '  background: var(--bg-surface, #121a24);',
      '  font-family: var(--font-mono, monospace);',
      '  font-size: 0.71rem;',
      '  color: var(--text-primary, #f1f5f9);',
      '  cursor: pointer;',
      '  text-align: left;',
      '  transition: border-color 0.15s ease, transform 0.15s ease;',
      '}',
      '.tgw-seg:hover, .tgw-seg.is-selected {',
      '  border-color: var(--accent, #2dd4bf);',
      '  transform: translateY(-1px);',
      '}',
      '.tgw-seg.is-noise {',
      '  border-color: var(--gold-border, rgba(245, 158, 11, 0.4));',
      '  color: var(--gold, #f59e0b);',
      '}',
      '.tgw-seg.is-bad {',
      '  border-color: var(--tgw-danger-border);',
      '  color: var(--tgw-danger);',
      '}',
      '.tgw-seg__tag {',
      '  display: block;',
      '  font-size: 0.62rem;',
      '  color: var(--text-muted, #6f8298);',
      '}',
      '.tgw-inspector-detail {',
      '  padding: 8px 10px;',
      '  border-radius: 7px;',
      '  background: var(--bg-surface, #121a24);',
      '  border: 1px solid var(--border, rgba(148, 163, 184, 0.16));',
      '  font-family: var(--font-mono, monospace);',
      '  font-size: 0.73rem;',
      '  color: var(--text-secondary, #9fb0c4);',
      '  line-height: 1.45;',
      '}',

      /* Alerts & Wire Log */
      '.tgw-bottom {',
      '  display: grid;',
      '  grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);',
      '  gap: 14px;',
      '  padding: 0 16px 16px;',
      '}',
      '.tgw-list {',
      '  display: flex;',
      '  flex-direction: column;',
      '  gap: 6px;',
      '  max-height: 155px;',
      '  overflow-y: auto;',
      '}',
      '.tgw-alert-row {',
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: space-between;',
      '  gap: 8px;',
      '  padding: 6px 9px;',
      '  border-radius: 7px;',
      '  background: var(--tgw-danger-soft);',
      '  border: 1px solid var(--tgw-danger-border);',
      '  font-size: 0.74rem;',
      '}',
      '.tgw-alert-row.is-acked {',
      '  background: var(--bg-surface, #121a24);',
      '  border-color: var(--border, rgba(148, 163, 184, 0.16));',
      '  color: var(--text-muted, #6f8298);',
      '}',
      '.tgw-ack-btn {',
      '  padding: 3px 8px;',
      '  border-radius: 5px;',
      '  font-family: var(--font-mono, monospace);',
      '  font-size: 0.68rem;',
      '  border: 1px solid var(--accent-border, rgba(45, 212, 191, 0.4));',
      '  background: var(--accent-soft, rgba(45, 212, 191, 0.12));',
      '  color: var(--accent, #2dd4bf);',
      '  cursor: pointer;',
      '}',
      '.tgw-log-line {',
      '  font-family: var(--font-mono, monospace);',
      '  font-size: 0.71rem;',
      '  line-height: 1.4;',
      '  color: var(--text-secondary, #9fb0c4);',
      '  white-space: nowrap;',
      '  overflow: hidden;',
      '  text-overflow: ellipsis;',
      '}',
      '.tgw-log-line strong { color: var(--accent, #2dd4bf); }',
      '.tgw-log-line.is-warn strong { color: var(--gold, #f59e0b); }',
      '.tgw-log-line.is-err strong { color: var(--tgw-danger); }',
      '.tgw-empty {',
      '  font-family: var(--font-mono, monospace);',
      '  font-size: 0.73rem;',
      '  color: var(--text-muted, #6f8298);',
      '}',

      '@media (max-width: 960px) {',
      '  .tgw-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); }',
      '  .tgw-kpi:nth-child(2) { border-right: none; }',
      '  .tgw-kpi:nth-child(1), .tgw-kpi:nth-child(2) { border-bottom: 1px solid var(--border, rgba(148, 163, 184, 0.16)); }',
      '  .tgw-body, .tgw-bottom { grid-template-columns: 1fr; }',
      '}',
      '@media (max-width: 560px) {',
      '  .tgw-sliders { grid-template-columns: 1fr; }',
      '}'
    ].join('\n');
    document.head.appendChild(style);
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function readThemePalette() {
    var styles = getComputedStyle(document.documentElement);
    var isLight = document.documentElement.getAttribute('data-theme') === 'light';
    return {
      bg: styles.getPropertyValue('--bg-alt').trim() || (isLight ? '#eef3f9' : '#0d131b'),
      surface: styles.getPropertyValue('--bg-surface').trim() || (isLight ? '#ffffff' : '#121a24'),
      border: styles.getPropertyValue('--border').trim() || 'rgba(148,163,184,0.22)',
      accent: styles.getPropertyValue('--accent').trim() || (isLight ? '#0f766e' : '#2dd4bf'),
      gold: styles.getPropertyValue('--gold').trim() || '#f59e0b',
      danger: isLight ? '#e11d48' : '#f43f5e',
      text: styles.getPropertyValue('--text-primary').trim() || (isLight ? '#0f172a' : '#f1f5f9'),
      muted: styles.getPropertyValue('--text-muted').trim() || '#6f8298'
    };
  }

  function mountRustTgw1(container) {
    if (!container) return;
    if (typeof container._tgwCleanup === 'function') {
      container._tgwCleanup();
    }

    injectStyles();
    container.innerHTML = '';

    var state = {
      deviceUid: 0x32000001,
      sequence: 1,
      temperatureC: 42.5,
      currentA: 3.25,
      vibrationG: 0.35,
      batteryMv: 3720,
      rssiDbm: -58,
      autoStream: true,
      autoElapsed: 1.8,
      acksOk: 0,
      nacks: 0,
      lastCrcHex: '0x1CB2',
      lastRttMs: 2.4,
      lastNoiseBytes: 0,
      ledOn: true,
      ledError: false,
      nodePulse: 0,
      gwPulse: 0,
      packets: [],
      alerts: [],
      nextAlertId: 1,
      logs: [],
      selectedSeg: 0,
      segments: [],
      inspectorDetail: 'Click any field segment above to inspect offsets, big-endian encoding, and CRC-16 coverage.',
      bootMs: Date.now(),
      lastFrameTime: performance.now(),
      rafId: null,
      inViewport: true
    };

    var root = el('div', 'tgw-root');

    /* Header */
    var header = el('div', 'tgw-header');
    var titleGroup = el('div', 'tgw-header__title-group');
    var nodePill = el('span', 'tgw-node-pill');
    var ledDot = el('span', 'tgw-led');
    var nodePillText = el('span', 'tgw-node-pill__text', 'ESP32-C3 #![no_std] · GPIO8 ACK LED');
    nodePill.appendChild(ledDot);
    nodePill.appendChild(nodePillText);
    var headerMeta = el('span', 'tgw-header__meta', 'TGW1 v1 · TCP :9000 · CRC-16/CCITT-FALSE');
    titleGroup.appendChild(nodePill);
    titleGroup.appendChild(headerMeta);

    var headerActions = el('div', 'tgw-header__actions');
    var nodeLink = el('a', 'tgw-repo-link', 'Node: telemetry-node-esp32');
    nodeLink.href = TGW.NODE_REPO;
    nodeLink.target = '_blank';
    nodeLink.rel = 'noopener';
    var gwLink = el('a', 'tgw-repo-link', 'Gateway: telemetry-gateway');
    gwLink.href = TGW.GW_REPO;
    gwLink.target = '_blank';
    gwLink.rel = 'noopener';
    headerActions.appendChild(nodeLink);
    headerActions.appendChild(gwLink);

    header.appendChild(titleGroup);
    header.appendChild(headerActions);
    root.appendChild(header);

    /* Canvas Pipeline */
    var canvasWrap = el('div', 'tgw-canvas-wrap');
    var canvas = el('canvas', 'tgw-canvas');
    canvasWrap.appendChild(canvas);
    root.appendChild(canvasWrap);

    /* KPI Strip */
    var kpis = el('div', 'tgw-kpis');
    function makeKpi(label, val, sub) {
      var box = el('div', 'tgw-kpi');
      var l = el('span', 'tgw-kpi__label', label);
      var v = el('span', 'tgw-kpi__val', val);
      var s = el('span', 'tgw-kpi__sub', sub);
      box.appendChild(l);
      box.appendChild(v);
      box.appendChild(s);
      kpis.appendChild(box);
      return { val: v, sub: s };
    }
    var kpiFrames = makeKpi('Frames ACK / NACK', '0 / 0', 'TCP :9000 binary stream');
    var kpiWire = makeKpi('Wire Efficiency', '41 B', '~75% smaller than JSON (~162 B)');
    var kpiCrc = makeKpi('Last CRC-16 / RTT', '0x1CB2', 'CRC-16/CCITT-FALSE (poly 0x1021)');
    var kpiAlerts = makeKpi('Open Alerts', '0', 'Status: online');
    root.appendChild(kpis);

    /* Controls + Hex Inspector */
    var body = el('div', 'tgw-body');

    var ctrlPanel = el('div', 'tgw-panel');
    var ctrlHead = el('div', 'tgw-panel__title');
    ctrlHead.appendChild(el('span', null, 'Node Sensors & Fault Injection'));
    var autoBadge = el('span', null, 'AUTO: ON');
    ctrlHead.appendChild(autoBadge);
    ctrlPanel.appendChild(ctrlHead);

    var uidRow = el('div', 'tgw-field-row');
    var uidLabel = el('label');
    uidLabel.appendChild(el('span', null, 'Hardware UID'));
    var uidVal = el('strong', null, '0x32000001');
    uidLabel.appendChild(uidVal);
    var uidSelect = el('select', 'tgw-select');
    [
      ['0x32000001', '0x32000001 — ESP32-Motor-01 (ESP32-C3)'],
      ['0x20400002', '0x20400002 — RP2040-Oven-02 (RP2040)'],
      ['0x32000003', '0x32000003 — STM32-Pump-03 (STM32)'],
      ['0xdeadbeef', '0xDEADBEEF — Unregistered Node (NACK test)']
    ].forEach(function (opt) {
      var o = document.createElement('option');
      o.value = opt[0];
      o.textContent = opt[1];
      uidSelect.appendChild(o);
    });
    uidRow.appendChild(uidLabel);
    uidRow.appendChild(uidSelect);
    ctrlPanel.appendChild(uidRow);

    var sliders = el('div', 'tgw-sliders');
    function makeSlider(title, min, max, step, initial, fmt, onChange) {
      var wrap = el('div', 'tgw-field-row');
      var lbl = el('label');
      lbl.appendChild(el('span', null, title));
      var out = el('strong', null, fmt(initial));
      lbl.appendChild(out);
      var input = el('input', 'tgw-range');
      input.type = 'range';
      input.min = String(min);
      input.max = String(max);
      input.step = String(step);
      input.value = String(initial);
      input.addEventListener('input', function () {
        var v = parseFloat(input.value);
        out.textContent = fmt(v);
        onChange(v);
      });
      wrap.appendChild(lbl);
      wrap.appendChild(input);
      sliders.appendChild(wrap);
      return { input: input, out: out, fmt: fmt };
    }

    var slTemp = makeSlider('Temp (max 75°C)', 20, 105, 0.5, state.temperatureC, function (v) {
      return v.toFixed(1) + ' °C';
    }, function (v) { state.temperatureC = v; });

    var slCurr = makeSlider('Current (max 15A)', 0.5, 20, 0.25, state.currentA, function (v) {
      return v.toFixed(2) + ' A';
    }, function (v) { state.currentA = v; });

    var slVib = makeSlider('Vibration (max 2.5g)', 0.05, 3.5, 0.05, state.vibrationG, function (v) {
      return v.toFixed(2) + ' g';
    }, function (v) { state.vibrationG = v; });

    var slBatt = makeSlider('Battery (min 3300mV)', 3000, 4200, 20, state.batteryMv, function (v) {
      return Math.round(v) + ' mV';
    }, function (v) { state.batteryMv = Math.round(v); });

    ctrlPanel.appendChild(sliders);

    var btnGrid = el('div', 'tgw-btn-grid');
    var btnSendTel = el('button', 'tgw-btn tgw-btn--primary', 'Send Telemetry (41B)');
    var btnSendHb = el('button', 'tgw-btn', 'Send Heartbeat (29B)');
    var btnAuto = el('button', 'tgw-btn', 'Pause Auto-Stream');
    var btnBitFlip = el('button', 'tgw-btn tgw-btn--danger', 'Flip 1 Bit (CRC Test)');
    var btnNoise = el('button', 'tgw-btn tgw-btn--warn', 'Prepend Line Noise (Resync)');
    var btnFault = el('button', 'tgw-btn tgw-btn--danger', 'Inject 92.5°C Fault');
    [btnSendTel, btnSendHb, btnAuto, btnBitFlip, btnNoise, btnFault].forEach(function (b) {
      b.type = 'button';
      btnGrid.appendChild(b);
    });
    ctrlPanel.appendChild(btnGrid);

    /* Hex Wire Inspector Panel */
    var hexPanel = el('div', 'tgw-panel');
    var hexHead = el('div', 'tgw-panel__title');
    hexHead.appendChild(el('span', null, 'TGW1 Big-Endian Wire Frame Inspector'));
    var hexSummary = el('span', null, '41 bytes');
    hexHead.appendChild(hexSummary);
    hexPanel.appendChild(hexHead);

    var segWrap = el('div', 'tgw-hex-segments');
    var inspectorBox = el('div', 'tgw-inspector-detail', state.inspectorDetail);
    hexPanel.appendChild(segWrap);
    hexPanel.appendChild(inspectorBox);

    body.appendChild(ctrlPanel);
    body.appendChild(hexPanel);
    root.appendChild(body);

    /* Bottom: AlertEvaluator Feed + Gateway Wire Log */
    var bottom = el('div', 'tgw-bottom');

    var alertPanel = el('div', 'tgw-panel');
    var alertHead = el('div', 'tgw-panel__title');
    alertHead.appendChild(el('span', null, 'AlertEvaluator Background Worker'));
    var alertSub = el('span', null, 'SQLite /alerts');
    alertHead.appendChild(alertSub);
    var alertList = el('div', 'tgw-list');
    alertPanel.appendChild(alertHead);
    alertPanel.appendChild(alertList);

    var logPanel = el('div', 'tgw-panel');
    var logHead = el('div', 'tgw-panel__title');
    logHead.appendChild(el('span', null, 'Live FrameCodec & Gateway Stream'));
    var logClear = el('button', 'tgw-ack-btn', 'Clear');
    logClear.type = 'button';
    logHead.appendChild(logClear);
    var logList = el('div', 'tgw-list');
    logPanel.appendChild(logHead);
    logPanel.appendChild(logList);

    bottom.appendChild(alertPanel);
    bottom.appendChild(logPanel);
    root.appendChild(bottom);

    container.appendChild(root);

    /* State & Rendering Helpers */
    function addLog(tag, msg, level) {
      state.logs.unshift({ tag: tag, msg: msg, level: level || 'info' });
      if (state.logs.length > 22) state.logs.pop();
      renderLogs();
    }

    function renderLogs() {
      logList.innerHTML = '';
      if (!state.logs.length) {
        logList.appendChild(el('div', 'tgw-empty', 'Waiting for TGW1 frames...'));
        return;
      }
      state.logs.forEach(function (entry) {
        var line = el('div', 'tgw-log-line' + (entry.level === 'warn' ? ' is-warn' : entry.level === 'err' ? ' is-err' : ''));
        var strong = el('strong', null, '[' + entry.tag + '] ');
        line.appendChild(strong);
        line.appendChild(document.createTextNode(entry.msg));
        logList.appendChild(line);
      });
    }

    function openAlertCount() {
      var open = 0;
      for (var i = 0; i < state.alerts.length; i++) {
        if (!state.alerts[i].acked) open++;
      }
      return open;
    }

    function renderAlerts() {
      alertList.innerHTML = '';
      if (!state.alerts.length) {
        alertList.appendChild(el('div', 'tgw-empty', 'No threshold violations. Inject >75°C or Fault flag to trigger AlertEvaluator.'));
      } else {
        state.alerts.slice(0, 8).forEach(function (a) {
          var row = el('div', 'tgw-alert-row' + (a.acked ? ' is-acked' : ''));
          var text = el('span', null, '#' + a.id + ' ' + a.device + ': ' + a.message);
          row.appendChild(text);
          if (!a.acked) {
            var ackBtn = el('button', 'tgw-ack-btn', 'Ack');
            ackBtn.type = 'button';
            ackBtn.addEventListener('click', function () {
              a.acked = true;
              addLog('REST POST', '/api/alerts/' + a.id + '/ack -> 200 OK', 'info');
              renderAlerts();
              updateKpis();
            });
            row.appendChild(ackBtn);
          } else {
            row.appendChild(el('span', null, 'acked'));
          }
          alertList.appendChild(row);
        });
      }
    }

    function updateKpis() {
      kpiFrames.val.textContent = state.acksOk + ' / ' + state.nacks;
      kpiCrc.val.textContent = state.lastCrcHex + ' · ' + state.lastRttMs.toFixed(1) + 'ms';
      var open = openAlertCount();
      kpiAlerts.val.textContent = String(open);
      var dev = REGISTERED_DEVICES[state.deviceUid >>> 0];
      var statusText = !dev || !dev.registered ? 'unregistered' : open > 0 ? 'degraded' : 'online';
      kpiAlerts.sub.textContent = 'Device status: ' + statusText;
      ledDot.classList.toggle('is-error', state.ledError);
    }

    function buildSegments(streamBytes, decoded, opts) {
      var offset = opts.noiseLen || 0;
      var segs = [];
      if (offset > 0) {
        segs.push({
          tag: 'noise(' + offset + 'B)',
          hex: bytesToHex(streamBytes.subarray(0, offset)),
          cls: 'is-noise',
          detail: 'Leading line noise [' + offset + 'B]: discarded by StreamFramer/FrameCodec while scanning for 0x54 0x47 ("TG").'
        });
      }
      var f = streamBytes.subarray(offset);
      if (f.length < 25) return segs;

      var view = new DataView(f.buffer, f.byteOffset, f.byteLength);
      var payloadLen = view.getUint16(21, false);
      var msgType = f[3];

      segs.push({
        tag: 'magic[0..2]',
        hex: bytesToHex(f.subarray(0, 2)),
        detail: 'Offsets [0..2]: ASCII "TG" (0x54 0x47) sync preamble. Excluded from CRC-16.'
      });
      segs.push({
        tag: 'ver[2]',
        hex: toHexByte(f[2]),
        detail: 'Offset [2]: Protocol version = 0x01 (TGW1).'
      });
      segs.push({
        tag: 'type[3]',
        hex: toHexByte(msgType),
        detail: 'Offset [3]: msg_type = ' + (msgType === 1 ? '0x01 (Telemetry)' : '0x02 (Heartbeat)') + '.'
      });
      segs.push({
        tag: 'uid[4..8]',
        hex: bytesToHex(f.subarray(4, 8)),
        detail: 'Offsets [4..8]: device_uid = ' + toHex32(view.getUint32(4, false)) + ' (u32 big-endian).'
      });
      segs.push({
        tag: 'seq[8..12]',
        hex: bytesToHex(f.subarray(8, 12)),
        detail: 'Offsets [8..12]: sequence = ' + view.getUint32(8, false) + ' (u32 big-endian).'
      });
      segs.push({
        tag: 'ts[12..20]',
        hex: bytesToHex(f.subarray(12, 20)),
        detail: 'Offsets [12..20]: timestamp_ms = ' + readUint64Be(view, 12) + ' (u64 big-endian).'
      });
      segs.push({
        tag: 'flags[20]',
        hex: toHexByte(f[20]),
        detail: 'Offset [20]: flags bitmask = 0x' + toHexByte(f[20]) + ' (0x01 LowBatt | 0x02 Fault | 0x04 Calibrated).'
      });
      segs.push({
        tag: 'len[21..23]',
        hex: bytesToHex(f.subarray(21, 23)),
        detail: 'Offsets [21..23]: payload_len = ' + payloadLen + ' bytes (u16 big-endian, max 1024).'
      });

      if (msgType === TGW.MSG_TELEMETRY && payloadLen === 16) {
        segs.push({
          tag: 'payload[23..39]',
          hex: bytesToHex(f.subarray(23, 39)),
          cls: opts.bitFlip ? 'is-bad' : '',
          detail:
            'Offsets [23..39] (16B TelemetrySample BE): temp=' +
            view.getFloat32(23, false).toFixed(2) + '°C, current=' +
            view.getFloat32(27, false).toFixed(2) + 'A, vib=' +
            view.getFloat32(31, false).toFixed(2) + 'g, batt=' +
            view.getUint16(35, false) + 'mV, rssi=' +
            view.getInt16(37, false) + 'dBm' +
            (opts.bitFlip ? ' [BIT 0x01 FLIPPED AT BYTE 25!]' : '')
        });
      } else {
        segs.push({
          tag: 'payload[23..' + (23 + payloadLen) + ']',
          hex: bytesToHex(f.subarray(23, 23 + payloadLen)),
          detail: 'Offsets [23..27] (4B Heartbeat BE): uptime_secs = ' + view.getUint32(23, false) + 's.'
        });
      }

      var crcOff = 23 + payloadLen;
      var badCrc = decoded && !decoded.ok && decoded.error === 'BadCrc';
      segs.push({
        tag: 'crc16[' + crcOff + '..' + (crcOff + 2) + ']',
        hex: bytesToHex(f.subarray(crcOff, crcOff + 2)),
        cls: badCrc ? 'is-bad' : '',
        detail: badCrc
          ? 'Offsets [' + crcOff + '..' + (crcOff + 2) + ']: wire CRC=' + toHex16(decoded.actualCrc) +
            ' != computed CRC=' + toHex16(decoded.expectedCrc) + ' -> Gateway replies NACK(BadCrc)!'
          : 'Offsets [' + crcOff + '..' + (crcOff + 2) + ']: CRC-16/CCITT-FALSE = ' +
            toHex16(view.getUint16(crcOff, false)) + ' over bytes [2..' + crcOff + '].'
      });

      return segs;
    }

    function renderHexInspector(segs, totalBytes, noiseBytes) {
      state.segments = segs;
      hexSummary.textContent = noiseBytes > 0
        ? totalBytes + 'B (' + noiseBytes + 'B noise + ' + (totalBytes - noiseBytes) + 'B frame)'
        : totalBytes + ' bytes';
      segWrap.innerHTML = '';

      if (state.selectedSeg >= segs.length) state.selectedSeg = 0;

      segs.forEach(function (seg, idx) {
        var btn = el('button', 'tgw-seg' + (seg.cls ? ' ' + seg.cls : '') + (idx === state.selectedSeg ? ' is-selected' : ''));
        btn.type = 'button';
        btn.appendChild(el('span', 'tgw-seg__tag', seg.tag));
        btn.appendChild(el('span', null, seg.hex));
        btn.addEventListener('click', function () {
          state.selectedSeg = idx;
          renderHexInspector(state.segments, totalBytes, noiseBytes);
        });
        segWrap.appendChild(btn);
      });

      if (segs[state.selectedSeg]) {
        inspectorBox.textContent = segs[state.selectedSeg].detail;
      }
    }

    function dispatchFrame(opts) {
      var seq = state.sequence;
      state.sequence = (seq + 1) >>> 0;
      var ts = Date.now();

      var flags = TGW.FLAG_CALIBRATED;
      if (state.batteryMv < TGW.THRESH_BATT_MV) flags |= TGW.FLAG_LOW_BATTERY;
      if (opts.fault) flags |= TGW.FLAG_FAULT;

      var rawFrame = opts.kind === 'heartbeat'
        ? encodeHeartbeatFrame({
            deviceUid: state.deviceUid,
            sequence: seq,
            timestampMs: ts,
            uptimeSecs: Math.floor((ts - state.bootMs) / 1000)
          })
        : encodeTelemetryFrame({
            deviceUid: state.deviceUid,
            sequence: seq,
            timestampMs: ts,
            flags: flags,
            temperatureC: state.temperatureC,
            currentA: state.currentA,
            vibrationG: state.vibrationG,
            batteryMv: state.batteryMv,
            rssiDbm: state.rssiDbm
          });

      if (opts.bitFlip && rawFrame.length > 25) {
        rawFrame[25] ^= 0x01;
      }

      var streamBytes = rawFrame;
      var noiseLen = 0;
      if (opts.prependNoise) {
        var noise = new Uint8Array([0x00, 0xff, 0x54, 0x12, 0x6e, 0x6f, 0x69]);
        noiseLen = noise.length;
        streamBytes = new Uint8Array(noise.length + rawFrame.length);
        streamBytes.set(noise, 0);
        streamBytes.set(rawFrame, noise.length);
      }

      var decoded = decodeStreamFrame(streamBytes);
      state.nodePulse = 1.0;
      state.lastNoiseBytes = noiseLen;

      if (decoded.ok) {
        state.lastCrcHex = toHex16(decoded.crc);
      } else if (decoded.actualCrc !== undefined) {
        state.lastCrcHex = toHex16(decoded.actualCrc) + ' != ' + toHex16(decoded.expectedCrc);
      }

      var segs = buildSegments(streamBytes, decoded, { noiseLen: noiseLen, bitFlip: !!opts.bitFlip });
      renderHexInspector(segs, streamBytes.length, noiseLen);

      var txLabel = (opts.kind === 'heartbeat' ? '29B HB' : '41B TEL') + ' #' + seq;
      if (opts.prependNoise) txLabel = '+' + noiseLen + 'B noise + ' + txLabel;
      if (opts.bitFlip) txLabel += ' (BAD CRC)';

      addLog(
        'ESP32-C3 TX',
        'seq=' + seq + ' uid=' + toHex32(state.deviceUid) + ' (' + streamBytes.length + 'B)' +
        (opts.bitFlip ? ' [bit-flip injected]' : opts.prependNoise ? ' [leading noise]' : ''),
        opts.bitFlip ? 'err' : opts.prependNoise ? 'warn' : 'info'
      );

      state.packets.push({
        dir: 'right',
        t: 0,
        speed: 1.55,
        label: txLabel,
        isErr: !!opts.bitFlip,
        isWarn: !!opts.prependNoise,
        onArrive: function () {
          handleGatewayReceive(decoded, seq, opts);
        }
      });
    }

    function handleGatewayReceive(decoded, seq, opts) {
      state.gwPulse = 1.0;
      var replyStatus = TGW.ACK_OK;
      var isAck = true;

      if (decoded.noiseDropped > 0) {
        addLog('FrameCodec', 'Resynced past ' + decoded.noiseDropped + 'B noise onto 0x5447 ("TG")', 'warn');
      }

      if (!decoded.ok) {
        isAck = false;
        replyStatus = decoded.error === 'BadCrc' ? TGW.ACK_BAD_CRC : TGW.ACK_MALFORMED;
        addLog(
          'FrameCodec',
          'Rejected seq=' + seq + ': ' + decoded.error + ' -> NACK(' + ackStatusName(replyStatus) + ')',
          'err'
        );
      } else {
        var dev = REGISTERED_DEVICES[decoded.deviceUid >>> 0];
        if (!dev || !dev.registered) {
          isAck = false;
          replyStatus = TGW.ACK_UNKNOWN_DEVICE;
          addLog('Gateway', 'Unknown device ' + toHex32(decoded.deviceUid) + ' -> NACK(UnknownDevice)', 'err');
        } else {
          if (decoded.payload.kind === 'Telemetry') {
            var p = decoded.payload;
            addLog(
              'SQLite',
              dev.name + ' seq=' + seq + ' temp=' + p.temperatureC.toFixed(1) + 'C curr=' + p.currentA.toFixed(2) + 'A',
              'info'
            );
            var triggered = [];
            if (p.temperatureC > TGW.THRESH_TEMP_C) {
              triggered.push('temp ' + p.temperatureC.toFixed(1) + '°C > ' + TGW.THRESH_TEMP_C + '°C');
            }
            if (p.currentA > TGW.THRESH_CURRENT_A) {
              triggered.push('current ' + p.currentA.toFixed(2) + 'A > ' + TGW.THRESH_CURRENT_A + 'A');
            }
            if (p.vibrationG > TGW.THRESH_VIB_G) {
              triggered.push('vibration ' + p.vibrationG.toFixed(2) + 'g > ' + TGW.THRESH_VIB_G + 'g');
            }
            if (p.batteryMv < TGW.THRESH_BATT_MV) {
              triggered.push('battery ' + p.batteryMv + 'mV < ' + TGW.THRESH_BATT_MV + 'mV');
            }
            if ((decoded.flags & TGW.FLAG_FAULT) !== 0) {
              triggered.push('FLAG_FAULT (0x02)');
            }
            if (triggered.length) {
              var alertObj = {
                id: state.nextAlertId++,
                device: dev.name,
                message: triggered.join(', '),
                acked: false
              };
              state.alerts.unshift(alertObj);
              if (state.alerts.length > 20) state.alerts.pop();
              addLog('AlertEvaluator', 'Opened alert #' + alertObj.id + ': ' + alertObj.message, 'err');
              renderAlerts();
            }
          } else {
            addLog('Gateway', dev.name + ' heartbeat uptime=' + decoded.payload.uptimeSecs + 's', 'info');
          }
        }
      }

      var replyFrame = encodeAckNackFrame({
        isAck: isAck,
        deviceUid: state.deviceUid,
        ackedSeq: seq,
        status: replyStatus
      });
      var replyLabel = (isAck ? 'ACK' : 'NACK') + '(' + ackStatusName(replyStatus) + ') ' + replyFrame.length + 'B';

      state.packets.push({
        dir: 'left',
        t: 0,
        speed: 1.75,
        label: replyLabel,
        isErr: !isAck,
        isWarn: false,
        onArrive: function () {
          state.nodePulse = 0.7;
          state.lastRttMs = 1.6 + Math.random() * 2.1;
          if (isAck && replyStatus === TGW.ACK_OK) {
            state.acksOk++;
            state.ledOn = !state.ledOn;
            state.ledError = false;
          } else {
            state.nacks++;
            state.ledError = true;
          }
          addLog(
            'TCP REPLY',
            'Node decoded ' + replyLabel + ' for seq=' + seq + (opts.fault ? ' [fault]' : ''),
            isAck ? 'info' : 'err'
          );
          updateKpis();
        }
      });
    }

    /* Wire Up Event Listeners */
    uidSelect.addEventListener('change', function () {
      state.deviceUid = parseInt(uidSelect.value, 16) >>> 0;
      uidVal.textContent = toHex32(state.deviceUid);
      updateKpis();
    });

    btnSendTel.addEventListener('click', function () {
      dispatchFrame({ kind: 'telemetry' });
    });

    btnSendHb.addEventListener('click', function () {
      dispatchFrame({ kind: 'heartbeat' });
    });

    btnAuto.addEventListener('click', function () {
      state.autoStream = !state.autoStream;
      btnAuto.textContent = state.autoStream ? 'Pause Auto-Stream' : 'Resume Auto-Stream';
      autoBadge.textContent = state.autoStream ? 'AUTO: ON' : 'AUTO: PAUSED';
    });

    btnBitFlip.addEventListener('click', function () {
      dispatchFrame({ kind: 'telemetry', bitFlip: true });
    });

    btnNoise.addEventListener('click', function () {
      dispatchFrame({ kind: 'telemetry', prependNoise: true });
    });

    btnFault.addEventListener('click', function () {
      state.temperatureC = 92.5;
      slTemp.input.value = '92.5';
      slTemp.out.textContent = slTemp.fmt(92.5);
      dispatchFrame({ kind: 'telemetry', fault: true });
    });

    logClear.addEventListener('click', function () {
      state.logs = [];
      renderLogs();
    });

    /* Canvas Sizing & Drawing */
    var cssW = 0;
    var cssH = 0;
    var ctx = canvas.getContext('2d');
    var palette = readThemePalette();

    function resizeCanvas() {
      var rect = canvasWrap.getBoundingClientRect();
      cssW = Math.max(200, Math.floor(rect.width));
      cssH = Math.max(160, Math.floor(rect.height));
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.floor(cssW * dpr);
      canvas.height = Math.floor(cssH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function drawBox(x, y, w, h, title, sub1, sub2, stroke, pulse) {
      ctx.save();
      ctx.fillStyle = palette.surface;
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.5 + pulse * 1.4;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = palette.text;
      ctx.font = '700 12px "Space Grotesk", Inter, sans-serif';
      ctx.fillText(title, x + 12, y + 24);

      ctx.fillStyle = palette.muted;
      ctx.font = '500 10.5px "JetBrains Mono", monospace';
      ctx.fillText(sub1, x + 12, y + 43);
      ctx.fillText(sub2, x + 12, y + 60);
      ctx.restore();
    }

    function drawScene() {
      if (cssW < 10 || cssH < 10) return;
      ctx.clearRect(0, 0, cssW, cssH);
      ctx.fillStyle = palette.bg;
      ctx.fillRect(0, 0, cssW, cssH);

      var compact = cssW < 620;
      var boxW = compact ? Math.min(150, cssW * 0.36) : Math.min(235, cssW * 0.30);
      var boxH = 88;
      var leftX = compact ? 14 : 26;
      var rightX = cssW - boxW - (compact ? 14 : 26);
      var boxY = (cssH - boxH) * 0.5;

      var wireY1 = boxY + boxH * 0.35;
      var wireY2 = boxY + boxH * 0.68;
      var wireStart = leftX + boxW + 6;
      var wireEnd = rightX - 6;

      /* TCP Wire Lanes */
      ctx.save();
      ctx.strokeStyle = palette.border;
      ctx.setLineDash([5, 5]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(wireStart, wireY1);
      ctx.lineTo(wireEnd, wireY1);
      ctx.moveTo(wireStart, wireY2);
      ctx.lineTo(wireEnd, wireY2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = palette.muted;
      ctx.font = '500 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('TX: TGW1 Binary Frames -> TCP :9000', (wireStart + wireEnd) * 0.5, wireY1 - 14);
      ctx.fillText('RX: 30B ACK / NACK <- FrameCodec', (wireStart + wireEnd) * 0.5, wireY2 + 20);
      ctx.restore();

      var dev = REGISTERED_DEVICES[state.deviceUid >>> 0] || { name: 'Custom Node', chip: 'ESP32-C3' };
      drawBox(
        leftX,
        boxY,
        boxW,
        boxH,
        compact ? 'ESP32-C3 Node' : 'ESP32-C3 (#![no_std])',
        compact ? toHex32(state.deviceUid) : dev.name + ' · ' + toHex32(state.deviceUid),
        compact ? 'Embassy TCP' : 'esp-hal + embassy-net + tgw1-wire',
        state.ledError ? palette.danger : palette.accent,
        state.nodePulse
      );

      /* GPIO8 LED dot inside left node card */
      ctx.save();
      var ledX = leftX + boxW - 18;
      var ledY = boxY + 20;
      ctx.beginPath();
      ctx.arc(ledX, ledY, 5, 0, Math.PI * 2);
      ctx.fillStyle = state.ledError ? palette.danger : state.ledOn ? palette.accent : palette.muted;
      ctx.fill();
      ctx.restore();

      drawBox(
        rightX,
        boxY,
        boxW,
        boxH,
        compact ? 'Loco.rs Gateway' : 'Loco.rs Gateway (:9000)',
        compact ? 'FrameCodec + SQLite' : 'Tokio FrameCodec + SeaORM 2.0',
        compact ? 'AlertEvaluator' : 'CRC-16 Check + AlertEvaluator',
        openAlertCount() > 0 ? palette.gold : palette.accent,
        state.gwPulse
      );

      /* In-flight animated frames */
      for (var i = 0; i < state.packets.length; i++) {
        var pkt = state.packets[i];
        var y = pkt.dir === 'right' ? wireY1 : wireY2;
        var x = pkt.dir === 'right'
          ? wireStart + (wireEnd - wireStart) * pkt.t
          : wireEnd - (wireEnd - wireStart) * pkt.t;

        var color = pkt.isErr ? palette.danger : pkt.isWarn ? palette.gold : palette.accent;
        ctx.save();
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x, y, 5.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.font = '600 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = color;
        ctx.fillText(pkt.label, x, pkt.dir === 'right' ? y - 9 : y + 16);
        ctx.restore();
      }
    }

    function tick(now) {
      if (!state.inViewport) {
        state.rafId = null;
        return;
      }

      var dt = Math.min(0.06, Math.max(0.001, (now - state.lastFrameTime) / 1000));
      state.lastFrameTime = now;

      state.nodePulse = Math.max(0, state.nodePulse - dt * 2.2);
      state.gwPulse = Math.max(0, state.gwPulse - dt * 2.2);

      if (state.autoStream) {
        state.autoElapsed += dt;
        if (state.autoElapsed >= 2.6) {
          state.autoElapsed = 0;
          var isHb = state.sequence % 4 === 0;
          dispatchFrame({ kind: isHb ? 'heartbeat' : 'telemetry' });
        }
      }

      var remaining = [];
      var arrived = [];
      for (var i = 0; i < state.packets.length; i++) {
        var p = state.packets[i];
        p.t += dt * p.speed;
        if (p.t >= 1) {
          arrived.push(p);
        } else {
          remaining.push(p);
        }
      }
      state.packets = remaining;
      for (var j = 0; j < arrived.length; j++) {
        arrived[j].onArrive();
      }

      drawScene();
      state.rafId = requestAnimationFrame(tick);
    }

    var resizeObs = new ResizeObserver(resizeCanvas);
    resizeObs.observe(canvasWrap);

    var themeObs = new MutationObserver(function () {
      palette = readThemePalette();
      drawScene();
    });
    themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    var ioObs = new IntersectionObserver(function (entries) {
      var visible = entries[0] && entries[0].isIntersecting;
      state.inViewport = !!visible;
      if (visible && !state.rafId) {
        state.lastFrameTime = performance.now();
        state.rafId = requestAnimationFrame(tick);
      }
    }, { threshold: 0.05 });
    ioObs.observe(root);

    container._tgwCleanup = function () {
      if (state.rafId) cancelAnimationFrame(state.rafId);
      resizeObs.disconnect();
      themeObs.disconnect();
      ioObs.disconnect();
    };

    resizeCanvas();
    renderAlerts();
    updateKpis();
    addLog('System', 'Initialized TGW1 v1 codec (CRC-16/CCITT-FALSE poly=0x1021)', 'info');
    state.rafId = requestAnimationFrame(tick);
  }

  window.PortfolioDemos.mountRustTgw1 = mountRustTgw1;
})();
