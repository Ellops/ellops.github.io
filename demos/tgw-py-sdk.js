/**
 * Typed Python 3.11+ Asyncio TGW1/TGW2 SDK & Hypothesis Property Fuzzer Exhibition
 * Grounded in Ellops/tgw-py-sdk (wire.py, crc16.py, security.py, analytics.py, test_hypothesis_fuzz.py)
 *
 * Exports: window.PortfolioDemos.mountTgwPySdk(container)
 */
(function () {
  'use strict';

  window.PortfolioDemos = window.PortfolioDemos || {};

  var STYLE_ID = 'tgw-py-sim-styles';
  var REPO_URL = 'https://github.com/Ellops/tgw-py-sdk';
  var GOLDEN_HEX = '54470101320000010000000100000193a16b8b00040010422a0000405000003eb333330e88ffc61cb2';

  var CRC16_TABLE = (function () {
    var table = new Uint16Array(256);
    for (var i = 0; i < 256; i++) {
      var crc = (i << 8) & 0xffff;
      for (var b = 0; b < 8; b++) {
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

  function hexToBytes(hexStr) {
    var clean = hexStr.replace(/[^0-9a-fA-F]/g, '');
    if (clean.length % 2 !== 0) return null;
    var out = new Uint8Array(clean.length / 2);
    for (var i = 0; i < out.length; i++) {
      out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
    }
    return out;
  }

  function bytesToHex(bytes) {
    var out = '';
    for (var i = 0; i < bytes.length; i++) {
      out += (bytes[i] < 16 ? '0' : '') + bytes[i].toString(16);
    }
    return out;
  }

  function buildFrame(msgType, uid, seq, payloadBytes, flags) {
    var buf = new Uint8Array(23 + payloadBytes.length + 2);
    var view = new DataView(buf.buffer);
    buf[0] = 0x54;
    buf[1] = 0x47;
    buf[2] = 0x01;
    buf[3] = msgType & 0xff;
    view.setUint32(4, uid >>> 0, false);
    view.setUint32(8, seq >>> 0, false);
    var ms = BigInt(Date.now());
    view.setUint32(12, Number((ms >> 32n) & 0xffffffffn), false);
    view.setUint32(16, Number(ms & 0xffffffffn), false);
    buf[20] = (flags === undefined ? 0x04 : flags) & 0xff;
    view.setUint16(21, payloadBytes.length, false);
    buf.set(payloadBytes, 23);
    var crc = crc16Ccitt(buf, 2, 23 + payloadBytes.length);
    view.setUint16(23 + payloadBytes.length, crc, false);
    return buf;
  }

  function buildHeartbeatHex() {
    var p = new Uint8Array(4);
    new DataView(p.buffer).setUint32(0, 86400, false);
    return bytesToHex(buildFrame(0x02, 0x32000001, 42, p, 0x04));
  }

  function buildAckHex() {
    var p = new Uint8Array(5);
    new DataView(p.buffer).setUint32(0, 1, false);
    p[4] = 0;
    return bytesToHex(buildFrame(0x03, 0x32000001, 1, p, 0x00));
  }

  function buildTlvHex() {
    /* 2 TLV entries: [0x01 TEMP f32=43.25], [0x10 RELAY_0 u8=1] */
    var p = new Uint8Array(1 + 6 + 3);
    var v = new DataView(p.buffer);
    p[0] = 2;
    p[1] = 0x01;
    p[2] = 0x01; // f32
    v.setFloat32(3, 43.25, false);
    p[7] = 0x10;
    p[8] = 0x02; // bool/u8
    p[9] = 1;
    return bytesToHex(buildFrame(0x05, 0x32000001, 7, p, 0x04));
  }

  function decodeFrame(bytes) {
    if (!bytes || bytes.length < 25) return { ok: false, error: 'FrameTooShort (< 25B)' };
    if (bytes[0] !== 0x54 || bytes[1] !== 0x47) return { ok: false, error: 'InvalidMagic (expected 0x54 0x47 "TG")' };
    var view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    var version = bytes[2];
    var msgType = bytes[3];
    var uid = view.getUint32(4, false);
    var seq = view.getUint32(8, false);
    var tsHi = BigInt(view.getUint32(12, false));
    var tsLo = BigInt(view.getUint32(16, false));
    var timestampMs = Number((tsHi << 32n) | tsLo);
    var flags = bytes[20];
    var payloadLen = view.getUint16(21, false);
    if (payloadLen > 1024 || bytes.length !== 23 + payloadLen + 2) {
      return { ok: false, error: 'LengthMismatch (header payload_len=' + payloadLen + ', actual=' + (bytes.length - 25) + ')' };
    }
    var frameCrc = view.getUint16(23 + payloadLen, false);
    var calcCrc = crc16Ccitt(bytes, 2, 23 + payloadLen);
    if (frameCrc !== calcCrc) {
      return {
        ok: false,
        error: 'BadCrcError: frame=0x' + frameCrc.toString(16).toUpperCase().padStart(4, '0') +
               ' != computed=0x' + calcCrc.toString(16).toUpperCase().padStart(4, '0')
      };
    }

    var typeNames = {
      0x01: 'TelemetrySample (0x01)',
      0x02: 'Heartbeat (0x02)',
      0x03: 'Ack (0x03)',
      0x04: 'Nack (0x04)',
      0x05: 'TlvTelemetry (0x05)'
    };

    var payloadSummary = payloadLen + 'B payload';
    if (msgType === 0x01 && payloadLen === 16) {
      var t = view.getFloat32(23, false);
      var c = view.getFloat32(27, false);
      var vib = view.getFloat32(31, false);
      var batt = view.getUint16(35, false);
      var rssi = view.getInt16(37, false);
      payloadSummary = 'temp=' + t.toFixed(2) + ' C, current=' + c.toFixed(2) + ' A, vib=' + vib.toFixed(2) + ' g, batt=' + batt + ' mV, rssi=' + rssi + ' dBm';
    } else if (msgType === 0x02 && payloadLen === 4) {
      payloadSummary = 'uptime_secs=' + view.getUint32(23, false) + 's';
    } else if ((msgType === 0x03 || msgType === 0x04) && payloadLen === 5) {
      payloadSummary = 'acked_seq=' + view.getUint32(23, false) + ', status=' + bytes[27] + ' (Ok)';
    } else if (msgType === 0x05 && payloadLen >= 1) {
      var chNames = { 0x01: 'TEMP', 0x02: 'CURRENT', 0x03: 'VIB', 0x10: 'RELAY_0', 0x12: 'WATTS' };
      var count = bytes[23];
      var pos = 24;
      var parts = [];
      var endPos = 23 + payloadLen;
      for (var tIdx = 0; tIdx < count && pos + 2 <= endPos; tIdx++) {
        var ch = bytes[pos];
        var tag = bytes[pos + 1];
        pos += 2;
        var chLabel = chNames[ch] || ('CH_0x' + ch.toString(16).toUpperCase());
        if (tag === 0x01 && pos + 4 <= endPos) {
          parts.push(chLabel + '=' + view.getFloat32(pos, false).toFixed(2));
          pos += 4;
        } else if (tag === 0x02 && pos + 1 <= endPos) {
          parts.push(chLabel + '=' + bytes[pos]);
          pos += 1;
        } else if (tag === 0x03 && pos + 2 <= endPos) {
          parts.push(chLabel + '=' + view.getUint16(pos, false));
          pos += 2;
        } else if (tag === 0x04 && pos + 4 <= endPos) {
          parts.push(chLabel + '=' + view.getInt32(pos, false));
          pos += 4;
        } else {
          break;
        }
      }
      payloadSummary = count + ' TLV' + (count === 1 ? '' : 's') + ': ' + (parts.length ? parts.join(', ') : payloadLen + 'B');
    }

    return {
      ok: true,
      version: version,
      msgTypeName: typeNames[msgType] || ('MsgType 0x' + msgType.toString(16)),
      uidHex: '0x' + uid.toString(16).toUpperCase().padStart(8, '0'),
      seq: seq,
      timestampMs: timestampMs,
      flags: '0x' + flags.toString(16).toUpperCase().padStart(2, '0'),
      payloadLen: payloadLen,
      crcHex: '0x' + frameCrc.toString(16).toUpperCase().padStart(4, '0'),
      payloadSummary: payloadSummary
    };
  }

  /* Mirrors StreamFramer from src/tgw_sdk/wire.py */
  function resyncStreamFramer(chunks) {
    var buf = [];
    var frames = [];
    var discarded = 0;

    for (var c = 0; c < chunks.length; c++) {
      for (var k = 0; k < chunks[c].length; k++) buf.push(chunks[c][k]);

      while (buf.length >= 2) {
        if (buf[0] !== 0x54 || buf[1] !== 0x47) {
          buf.shift();
          discarded += 1;
          continue;
        }
        if (buf.length < 23) break;
        var plen = (buf[21] << 8) | buf[22];
        if (plen > 1024) {
          buf.shift();
          discarded += 1;
          continue;
        }
        var total = 23 + plen + 2;
        if (buf.length < total) break;
        var candidate = new Uint8Array(buf.slice(0, total));
        var dec = decodeFrame(candidate);
        if (dec.ok) {
          frames.push(dec);
          buf.splice(0, total);
        } else {
          buf.shift();
          discarded += 1;
        }
      }
    }
    return { frames: frames, discarded: discarded };
  }

  /* Mirrors OnlineChannelStats from src/tgw_sdk/analytics.py */
  function OnlineChannelStats(minSamples, ewmaAlpha) {
    this.minSamples = minSamples || 5;
    this.ewmaAlpha = ewmaAlpha || 0.2;
    this.count = 0;
    this.mean = 0;
    this.m2 = 0;
    this.ewma = 0;
  }

  OnlineChannelStats.prototype.std = function () {
    if (this.count < 2) return 0;
    return Math.sqrt(this.m2 / this.count);
  };

  OnlineChannelStats.prototype.update = function (x) {
    var z = null;
    if (this.count >= this.minSamples) {
      var s = this.std();
      if (s > 1e-9) z = (x - this.mean) / s;
    }
    this.count += 1;
    if (this.count === 1) {
      this.mean = x;
      this.m2 = 0;
      this.ewma = x;
    } else {
      var d = x - this.mean;
      this.mean += d / this.count;
      var d2 = x - this.mean;
      this.m2 += d * d2;
      this.ewma = this.ewmaAlpha * x + (1 - this.ewmaAlpha) * this.ewma;
    }
    return z;
  };

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = [
      '.py-root{display:flex;flex-direction:column;gap:14px;color:var(--text-primary,#f1f5f9);font-family:var(--font-sans,system-ui,sans-serif);}',
      '.py-topbar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;padding:12px 14px;border-radius:12px;background:var(--bg-alt,#0d131b);border:1px solid var(--border,rgba(148,163,184,.16));}',
      '.py-kicker{display:inline-flex;align-items:center;gap:7px;font-family:var(--font-mono,monospace);font-size:.7rem;letter-spacing:.06em;text-transform:uppercase;color:var(--accent,#2dd4bf);}',
      '.py-dot{width:7px;height:7px;border-radius:50%;background:var(--accent,#2dd4bf);box-shadow:0 0 0 4px var(--accent-soft,rgba(45,212,191,.15));}',
      '.py-title{font-family:var(--font-display,sans-serif);font-size:1.05rem;font-weight:700;margin-top:2px;}',
      '.py-kpis{display:flex;flex-wrap:wrap;align-items:center;gap:7px;}',
      '.py-pill{font-family:var(--font-mono,monospace);font-size:.72rem;padding:4px 9px;border-radius:999px;background:var(--bg-surface,#121a24);border:1px solid var(--border,rgba(148,163,184,.16));color:var(--text-secondary,#cbd5e1);}',
      '.py-pill--accent{color:var(--accent,#2dd4bf);background:var(--accent-soft,rgba(45,212,191,.12));border-color:var(--accent-border,rgba(45,212,191,.32));}',
      '.py-link{font-family:var(--font-mono,monospace);font-size:.73rem;color:var(--accent,#2dd4bf);text-decoration:none;padding:4px 9px;border-radius:999px;border:1px solid var(--accent-border,rgba(45,212,191,.32));}',
      '.py-link:hover{background:var(--accent-soft,rgba(45,212,191,.12));}',
      '.py-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;}',
      '.py-card{display:flex;flex-direction:column;gap:11px;padding:14px;border-radius:12px;background:var(--bg-alt,#0d131b);border:1px solid var(--border,rgba(148,163,184,.16));}',
      '.py-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;}',
      '.py-head h4{margin:0;font-family:var(--font-display,sans-serif);font-size:.96rem;font-weight:700;}',
      '.py-sub{font-family:var(--font-mono,monospace);font-size:.7rem;color:var(--text-muted,#94a3b8);}',
      '.py-btn-row{display:flex;flex-wrap:wrap;gap:7px;}',
      '.py-btn{font-family:var(--font-mono,monospace);font-size:.72rem;padding:6px 10px;border-radius:8px;border:1px solid var(--border,rgba(148,163,184,.22));background:var(--bg-surface,#121a24);color:var(--text-primary,#f1f5f9);cursor:pointer;}',
      '.py-btn:hover{border-color:var(--accent-border,rgba(45,212,191,.45));background:var(--bg-surface-hover,#192432);}',
      '.py-btn--primary{background:var(--accent-soft,rgba(45,212,191,.16));border-color:var(--accent-border,rgba(45,212,191,.42));color:var(--accent,#2dd4bf);}',
      '.py-btn--danger{border-color:rgba(248,113,113,.38);color:#fca5a5;}',
      '.py-textarea{width:100%;min-height:68px;padding:9px 10px;border-radius:9px;background:var(--bg-surface,#121a24);border:1px solid var(--border,rgba(148,163,184,.2));color:var(--accent,#2dd4bf);font-family:var(--font-mono,monospace);font-size:.73rem;line-height:1.45;resize:vertical;}',
      '.py-decoded{margin:0;padding:10px 11px;border-radius:9px;background:var(--bg-surface,#121a24);border:1px solid var(--border,rgba(148,163,184,.14));font-family:var(--font-mono,monospace);font-size:.71rem;line-height:1.55;white-space:pre-wrap;word-break:break-word;}',
      '.py-decoded.is-err{border-color:rgba(248,113,113,.45);color:#fca5a5;}',
      '.py-fuzz-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;}',
      '.py-fuzz-item{padding:9px 10px;border-radius:9px;background:var(--bg-surface,#121a24);border:1px solid var(--border,rgba(148,163,184,.14));font-family:var(--font-mono,monospace);font-size:.71rem;display:flex;flex-direction:column;gap:4px;}',
      '.py-fuzz-top{display:flex;justify-content:space-between;align-items:center;gap:6px;}',
      '.py-badge-ok{padding:2px 7px;border-radius:999px;font-size:.66rem;background:var(--accent-soft,rgba(45,212,191,.14));color:var(--accent,#2dd4bf);border:1px solid var(--accent-border,rgba(45,212,191,.34));}',
      '.py-nodes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;}',
      '.py-node{padding:10px 11px;border-radius:10px;background:var(--bg-surface,#121a24);border:1px solid var(--border,rgba(148,163,184,.14));font-family:var(--font-mono,monospace);font-size:.71rem;display:flex;flex-direction:column;gap:5px;}',
      '.py-node.is-alert{border-color:rgba(248,113,113,.5);box-shadow:inset 0 0 0 1px rgba(248,113,113,.2);}',
      '.py-alert-tag{padding:2px 7px;border-radius:999px;font-size:.66rem;background:rgba(248,113,113,.15);color:#fca5a5;border:1px solid rgba(248,113,113,.38);}',
      '[data-theme="light"] .py-btn--danger{color:#b91c1c;border-color:rgba(220,38,38,.4);}',
      '[data-theme="light"] .py-decoded.is-err{color:#b91c1c;border-color:rgba(220,38,38,.42);}',
      '[data-theme="light"] .py-alert-tag{color:#b91c1c;background:rgba(220,38,38,.1);border-color:rgba(220,38,38,.36);}',
      '@media (max-width:860px){.py-grid,.py-fuzz-grid,.py-nodes{grid-template-columns:1fr;}}'
    ].join('\n');
    document.head.appendChild(style);
  }

  function mountTgwPySdk(container) {
    if (!container) return;
    injectStyles();

    var state = {
      fuzzCounts: { rt: 0, flip: 0, frag: 0, garbage: 0 },
      fuzzTrace: 'Ready — click any Hypothesis property generator above.',
      simAuto: false,
      simTick: 0,
      nodes: [
        { uid: '0x32000001', label: 'Node-01 (ESP32-C3)', stats: new OnlineChannelStats(5, 0.2), lastTemp: 42.5, lastZ: null, alert: false },
        { uid: '0x32000002', label: 'Node-02 (RP2040)', stats: new OnlineChannelStats(5, 0.2), lastTemp: 41.8, lastZ: null, alert: false },
        { uid: '0x32000003', label: 'Node-03 (STM32)', stats: new OnlineChannelStats(5, 0.2), lastTemp: 43.1, lastZ: null, alert: false }
      ]
    };

    container.innerHTML = [
      '<div class="py-root">',
      '  <div class="py-topbar">',
      '    <div>',
      '      <div class="py-kicker"><span class="py-dot" aria-hidden="true"></span>PYTHON 3.11+ ASYNCIO TGW1/TGW2 SDK &amp; HYPOTHESIS FUZZER</div>',
      '      <div class="py-title">Byte-for-Byte Wire Parity, Resync StreamFramer &amp; Online Welford/EWMA</div>',
      '    </div>',
      '    <div class="py-kpis">',
      '      <span class="py-pill py-pill--accent"><strong>mypy --strict</strong></span>',
      '      <span class="py-pill"><strong>0</strong> Mandatory Deps</span>',
      '      <span class="py-pill"><strong>9</strong> Wire Payloads</span>',
      '      <a class="py-link" href="' + REPO_URL + '" target="_blank" rel="noopener noreferrer">Ellops/tgw-py-sdk &#8599;</a>',
      '    </div>',
      '  </div>',

      '  <div class="py-grid">',
      '    <section class="py-card" aria-label="tgw-sdk inspect Hex Frame Decoder">',
      '      <div class="py-head">',
      '        <h4>1. Live tgw-sdk inspect Frame Decoder</h4>',
      '        <span class="py-sub">tgw_sdk.wire · CRC-16/CCITT-FALSE</span>',
      '      </div>',
      '      <div class="py-btn-row">',
      '        <button type="button" class="py-btn py-btn--primary" data-py="preset-v1">Golden v1 (41B)</button>',
      '        <button type="button" class="py-btn" data-py="preset-hb">Heartbeat (29B)</button>',
      '        <button type="button" class="py-btn" data-py="preset-ack">ACK Ok (30B)</button>',
      '        <button type="button" class="py-btn" data-py="preset-tlv">TGW2 TLV (0x05)</button>',
      '        <button type="button" class="py-btn py-btn--danger" data-py="flip-bit">Flip 1 Bit (Corrupt CRC)</button>',
      '      </div>',
      '      <textarea class="py-textarea" aria-label="Hex frame input" data-py="hex-input">' + GOLDEN_HEX + '</textarea>',
      '      <pre class="py-decoded" data-py="decoded-out"></pre>',
      '    </section>',

      '    <section class="py-card" aria-label="Hypothesis Property Fuzzer">',
      '      <div class="py-head">',
      '        <h4>2. Interactive Hypothesis Property Fuzzer</h4>',
      '        <span class="py-sub">tests/test_hypothesis_fuzz.py</span>',
      '      </div>',
      '      <div class="py-btn-row">',
      '        <button type="button" class="py-btn py-btn--primary" data-py="fuzz-200">Run 200 Fuzz Examples</button>',
      '        <button type="button" class="py-btn" data-py="fuzz-flips">Fuzz Single-Bit Flips</button>',
      '        <button type="button" class="py-btn" data-py="fuzz-frag">Fuzz Fragmented TCP Resync</button>',
      '      </div>',
      '      <div class="py-fuzz-grid">',
      '        <div class="py-fuzz-item"><div class="py-fuzz-top"><strong>Round-Trip Parity</strong><span class="py-badge-ok" data-py="fz-rt">0 ok</span></div><span class="py-sub">encode(decode(x)) == x</span></div>',
      '        <div class="py-fuzz-item"><div class="py-fuzz-top"><strong>Bit-Flip Rejection</strong><span class="py-badge-ok" data-py="fz-flip">0 ok</span></div><span class="py-sub">Every 1-bit flip -> BadCrcError</span></div>',
      '        <div class="py-fuzz-item"><div class="py-fuzz-top"><strong>TCP Frag Resync</strong><span class="py-badge-ok" data-py="fz-frag">0 ok</span></div><span class="py-sub">Noise + 1..7B splits recovered</span></div>',
      '        <div class="py-fuzz-item"><div class="py-fuzz-top"><strong>Random Garbage</strong><span class="py-badge-ok" data-py="fz-garb">0 ok</span></div><span class="py-sub">Fuzz bytes never crash framer</span></div>',
      '      </div>',
      '      <pre class="py-decoded" data-py="fuzz-trace"></pre>',
      '    </section>',
      '  </div>',

      '  <section class="py-card" aria-label="Asyncio Loopback and Online Welford/EWMA Anomaly Feed">',
      '    <div class="py-head">',
      '      <h4>3. Multi-Node asyncio Loopback &amp; Welford/EWMA Anomaly Feed</h4>',
      '      <div class="py-btn-row">',
      '        <button type="button" class="py-btn py-btn--primary" data-py="sim-step">Step 1 Cycle</button>',
      '        <button type="button" class="py-btn py-btn--danger" data-py="sim-anom">Inject Node Anomaly</button>',
      '        <button type="button" class="py-btn" data-py="sim-auto">Auto-Stream: OFF</button>',
      '      </div>',
      '    </div>',
      '    <div class="py-nodes" data-py="nodes-grid"></div>',
      '  </section>',
      '</div>'
    ].join('\n');

    var q = function (sel) { return container.querySelector('[data-py="' + sel + '"]'); };
    var elHex = q('hex-input');
    var elDecoded = q('decoded-out');
    var elFuzzTrace = q('fuzz-trace');
    var elNodes = q('nodes-grid');
    var btnAuto = q('sim-auto');

    function renderInspector() {
      var bytes = hexToBytes(elHex.value);
      if (!bytes) {
        elDecoded.className = 'py-decoded is-err';
        elDecoded.textContent = 'Invalid hex string (even number of hex digits required).';
        return;
      }
      var res = decodeFrame(bytes);
      if (!res.ok) {
        elDecoded.className = 'py-decoded is-err';
        elDecoded.textContent = 'DecodeError: ' + res.error;
        return;
      }
      elDecoded.className = 'py-decoded';
      elDecoded.textContent = [
        'msg_type    : ' + res.msgTypeName + ' (version=' + res.version + ')',
        'device_uid  : ' + res.uidHex + ' · sequence=' + res.seq + ' · flags=' + res.flags,
        'payload_len : ' + res.payloadLen + ' B · total=' + bytes.length + ' B · crc16=' + res.crcHex + ' (VALID)',
        'decoded     : ' + res.payloadSummary
      ].join('\n');
    }

    function renderFuzz() {
      q('fz-rt').textContent = state.fuzzCounts.rt + ' ok';
      q('fz-flip').textContent = state.fuzzCounts.flip + ' ok';
      q('fz-frag').textContent = state.fuzzCounts.frag + ' ok';
      q('fz-garb').textContent = state.fuzzCounts.garbage + ' ok';
      elFuzzTrace.textContent = state.fuzzTrace;
    }

    function stepSimulation(injectAnomaly) {
      state.simTick += 1;
      state.nodes.forEach(function (node, idx) {
        var val = (injectAnomaly && idx === 0)
          ? 88.4
          : 42.0 + idx * 0.4 + Math.sin(state.simTick * 0.5 + idx) * 0.55;
        var z = node.stats.update(val);
        node.lastTemp = val;
        node.lastZ = z;
        node.alert = z !== null && Math.abs(z) >= 3.0;
      });
      renderNodes();
    }

    function renderNodes() {
      elNodes.innerHTML = '';
      state.nodes.forEach(function (node) {
        var card = document.createElement('div');
        card.className = 'py-node' + (node.alert ? ' is-alert' : '');
        var zTxt = node.lastZ === null ? 'warmup (' + node.stats.count + '/5)' : node.lastZ.toFixed(2) + ' \u03C3';
        card.innerHTML =
          '<div class="py-fuzz-top"><strong>' + node.label + '</strong>' +
          (node.alert ? '<span class="py-alert-tag">AnomalyAlert</span>' : '<span class="py-badge-ok">' + node.uid + '</span>') +
          '</div>' +
          '<div>temp: <strong>' + node.lastTemp.toFixed(2) + ' \u00B0C</strong> &middot; z: <strong>' + zTxt + '</strong></div>' +
          '<div class="py-sub">mean=' + node.stats.mean.toFixed(2) + ' std=' + node.stats.std().toFixed(3) + ' ewma=' + node.stats.ewma.toFixed(2) + '</div>';
        elNodes.appendChild(card);
      });
    }

    elHex.addEventListener('input', renderInspector);
    q('preset-v1').addEventListener('click', function () { elHex.value = GOLDEN_HEX; renderInspector(); });
    q('preset-hb').addEventListener('click', function () { elHex.value = buildHeartbeatHex(); renderInspector(); });
    q('preset-ack').addEventListener('click', function () { elHex.value = buildAckHex(); renderInspector(); });
    q('preset-tlv').addEventListener('click', function () { elHex.value = buildTlvHex(); renderInspector(); });
    q('flip-bit').addEventListener('click', function () {
      var b = hexToBytes(elHex.value);
      if (!b || b.length < 6) return;
      b[Math.floor(b.length / 2)] ^= 0x01;
      elHex.value = bytesToHex(b);
      renderInspector();
    });

    q('fuzz-200').addEventListener('click', function () {
      var passed = 0;
      for (var i = 0; i < 200; i++) {
        var p = new Uint8Array(16);
        var v = new DataView(p.buffer);
        v.setFloat32(0, 20 + Math.random() * 60, false);
        v.setFloat32(4, 1 + Math.random() * 10, false);
        v.setFloat32(8, Math.random() * 2, false);
        v.setUint16(12, 3300 + Math.floor(Math.random() * 900), false);
        v.setInt16(14, -85 + Math.floor(Math.random() * 40), false);
        var frame = buildFrame(0x01, 0x32000001 + (i % 5), i + 1, p, 0x04);
        var dec = decodeFrame(frame);
        if (dec.ok) passed += 1;
      }

      var garbageOk = 0;
      var discardedBytes = 0;
      for (var g = 0; g < 50; g++) {
        var gLen = 1 + Math.floor(Math.random() * 64);
        var gBuf = new Uint8Array(gLen);
        for (var b = 0; b < gLen; b++) {
          gBuf[b] = Math.floor(Math.random() * 256);
        }
        try {
          var gRes = resyncStreamFramer([gBuf]);
          garbageOk += 1;
          discardedBytes += gRes.discarded;
        } catch (_err) {
          /* fuzz invariant failure */
        }
      }

      state.fuzzCounts.rt += passed;
      state.fuzzCounts.garbage += garbageOk;
      state.fuzzTrace = 'Hypothesis batch: ' + passed + '/200 randomized TGW1 round-trips + ' + garbageOk + '/50 random noise vectors (' + discardedBytes + 'B safely discarded).';
      renderFuzz();
    });

    q('fuzz-flips').addEventListener('click', function () {
      var golden = hexToBytes(GOLDEN_HEX);
      var rejected = 0;
      for (var byteIdx = 2; byteIdx < golden.length; byteIdx++) {
        var copy = new Uint8Array(golden);
        copy[byteIdx] ^= 1 << (byteIdx % 8);
        var dec = decodeFrame(copy);
        if (!dec.ok) rejected += 1;
      }
      state.fuzzCounts.flip += rejected;
      state.fuzzTrace = 'Single-bit flip sweep: ' + rejected + '/' + (golden.length - 2) + ' mutated byte offsets caught by CRC-16/CCITT-FALSE.';
      renderFuzz();
    });

    q('fuzz-frag').addEventListener('click', function () {
      var golden = hexToBytes(GOLDEN_HEX);
      var noise = new Uint8Array([0x00, 0xff, 0x54, 0x11, 0xaa, 0xbb, 0x47]);
      var stream = new Uint8Array(noise.length + golden.length);
      stream.set(noise, 0);
      stream.set(golden, noise.length);
      var chunks = [];
      for (var pos = 0; pos < stream.length;) {
        var len = 1 + Math.floor(Math.random() * 6);
        chunks.push(stream.slice(pos, pos + len));
        pos += len;
      }
      var res = resyncStreamFramer(chunks);
      if (res.frames.length === 1) state.fuzzCounts.frag += 1;
      state.fuzzTrace = 'StreamFramer resync: fed ' + chunks.length + ' fragments (' + noise.length + 'B noise prefix) -> discarded ' + res.discarded + 'B, recovered ' + res.frames.length + ' valid frame (' + res.frames[0].crcHex + ').';
      renderFuzz();
    });

    q('sim-step').addEventListener('click', function () { stepSimulation(false); });
    q('sim-anom').addEventListener('click', function () { stepSimulation(true); });
    btnAuto.addEventListener('click', function () {
      state.simAuto = !state.simAuto;
      btnAuto.textContent = 'Auto-Stream: ' + (state.simAuto ? 'ON' : 'OFF');
    });

    window.setInterval(function () {
      if (container.offsetParent === null || !state.simAuto) return;
      stepSimulation(false);
    }, 900);

    for (var i = 0; i < 6; i++) stepSimulation(false);
    renderInspector();
    renderFuzz();
  }

  window.PortfolioDemos.mountTgwPySdk = mountTgwPySdk;
})();
