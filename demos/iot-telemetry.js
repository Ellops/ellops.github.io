/* ==========================================================================
   Resilient Edge-to-Cloud IoT Current Telemetry Simulator
   Grounded in Ellops/iotcurrent (ESP8266 RTOS SDK, SCT-013, SPIFFS, MQTT)
   Zero-dependency vanilla JS module — mounts via:
     window.PortfolioDemos.mountIotTelemetry(container)
   ========================================================================== */
(function () {
  'use strict';

  window.PortfolioDemos = window.PortfolioDemos || {};

  var STYLE_ID = 'iot-sim-styles';

  /* Firmware constants extracted directly from Ellops/iotcurrent */
  var FW = {
    DEVICE_ID: 'esp8266_000',
    HOSTNAME: 'esp8266_000.local',
    MQTT_BROKER: 'mqtt://192.168.1.112:1883',
    MQTT_TOPIC: 'energy/esp8266_000/metrics',
    GRID_VOLTAGE_RMS: 220.0,
    POWER_FACTOR: 0.95,
    BATTERY_V: 3.82,
    DEADBAND_AMPS: 0.5,
    HEARTBEAT_SEC: 300,
    MAX_BATCH_RECORDS: 5,
    RECORD_BYTES: 8, /* struct { uint32_t timestamp; float current_rms; } */
    SPIFFS_RING_SLOTS: 24,
    SPIFFS_MAX_RECORDS: 64,
    BURDEN_OHMS: 56,
    REPO_URL: 'https://github.com/Ellops/iotcurrent'
  };

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = [
      '.iot-root {',
      '  --iot-danger: #f43f5e;',
      '  --iot-danger-soft: rgba(244, 63, 94, 0.14);',
      '  --iot-danger-border: rgba(244, 63, 94, 0.38);',
      '  font-family: var(--font-body, Inter, system-ui, sans-serif);',
      '  color: var(--text-primary, #f1f5f9);',
      '  background: var(--bg-surface, #121a24);',
      '  border: 1px solid var(--border, rgba(148, 163, 184, 0.16));',
      '  border-radius: var(--radius-md, 14px);',
      '  overflow: hidden;',
      '  box-shadow: var(--shadow-md, 0 12px 32px rgba(0,0,0,0.32));',
      '}',
      '[data-theme="light"] .iot-root {',
      '  --iot-danger: #e11d48;',
      '  --iot-danger-soft: rgba(225, 29, 72, 0.10);',
      '  --iot-danger-border: rgba(225, 29, 72, 0.32);',
      '}',
      '.iot-root *, .iot-root *::before, .iot-root *::after { box-sizing: border-box; }',

      /* Top Header Bar */
      '.iot-header {',
      '  display: flex;',
      '  flex-wrap: wrap;',
      '  align-items: center;',
      '  justify-content: space-between;',
      '  gap: 10px 14px;',
      '  padding: 13px 16px;',
      '  background: var(--bg-alt, #0d131b);',
      '  border-bottom: 1px solid var(--border, rgba(148, 163, 184, 0.16));',
      '}',
      '.iot-header__title-group {',
      '  display: flex;',
      '  flex-wrap: wrap;',
      '  align-items: center;',
      '  gap: 8px 10px;',
      '  min-width: 0;',
      '}',
      '.iot-node-pill {',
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
      '.iot-node-dot {',
      '  width: 7px;',
      '  height: 7px;',
      '  border-radius: 50%;',
      '  background: var(--accent, #2dd4bf);',
      '  box-shadow: 0 0 8px var(--accent, #2dd4bf);',
      '  transition: background-color 0.25s ease, box-shadow 0.25s ease;',
      '}',
      '.iot-root.is-offline .iot-node-pill {',
      '  color: var(--gold, #f59e0b);',
      '  background: var(--gold-soft, rgba(245, 158, 11, 0.14));',
      '  border-color: var(--gold-border, rgba(245, 158, 11, 0.36));',
      '}',
      '.iot-root.is-offline .iot-node-dot {',
      '  background: var(--iot-danger);',
      '  box-shadow: 0 0 8px var(--iot-danger);',
      '}',
      '.iot-header__meta {',
      '  font-family: var(--font-mono, monospace);',
      '  font-size: 0.72rem;',
      '  color: var(--text-muted, #6f8298);',
      '  letter-spacing: 0.01em;',
      '}',
      '.iot-header__actions {',
      '  display: flex;',
      '  align-items: center;',
      '  gap: 8px;',
      '}',
      '.iot-repo-link {',
      '  display: inline-flex;',
      '  align-items: center;',
      '  gap: 6px;',
      '  padding: 5px 10px;',
      '  border-radius: 7px;',
      '  font-family: var(--font-mono, monospace);',
      '  font-size: 0.73rem;',
      '  color: var(--text-secondary, #9fb0c4);',
      '  background: var(--bg-surface, #121a24);',
      '  border: 1px solid var(--border, rgba(148, 163, 184, 0.16));',
      '  text-decoration: none;',
      '  transition: border-color 0.2s ease, color 0.2s ease, transform 0.2s ease;',
      '}',
      '.iot-repo-link:hover {',
      '  color: var(--accent, #2dd4bf);',
      '  border-color: var(--accent-border, rgba(45, 212, 191, 0.36));',
      '  transform: translateY(-1px);',
      '}',
      '.iot-icon-btn {',
      '  display: inline-flex;',
      '  align-items: center;',
      '  justify-content: center;',
      '  width: 30px;',
      '  height: 30px;',
      '  border-radius: 7px;',
      '  color: var(--text-muted, #6f8298);',
      '  background: var(--bg-surface, #121a24);',
      '  border: 1px solid var(--border, rgba(148, 163, 184, 0.16));',
      '  cursor: pointer;',
      '  transition: color 0.2s ease, border-color 0.2s ease;',
      '}',
      '.iot-icon-btn:hover {',
      '  color: var(--text-primary, #f1f5f9);',
      '  border-color: var(--border-strong, rgba(148, 163, 184, 0.3));',
      '}',

      /* Control Strip */
      '.iot-controls {',
      '  display: grid;',
      '  grid-template-columns: auto minmax(180px, 1fr) auto;',
      '  align-items: center;',
      '  gap: 12px 16px;',
      '  padding: 14px 16px;',
      '  border-bottom: 1px solid var(--border, rgba(148, 163, 184, 0.16));',
      '  background: var(--bg-surface, #121a24);',
      '}',
      '@media (max-width: 780px) {',
      '  .iot-controls {',
      '    grid-template-columns: 1fr;',
      '    gap: 12px;',
      '  }',
      '}',
      '.iot-wifi-btn {',
      '  display: inline-flex;',
      '  align-items: center;',
      '  justify-content: center;',
      '  gap: 9px;',
      '  padding: 10px 16px;',
      '  border-radius: 10px;',
      '  font-family: var(--font-display, system-ui, sans-serif);',
      '  font-size: 0.86rem;',
      '  font-weight: 600;',
      '  letter-spacing: -0.01em;',
      '  cursor: pointer;',
      '  border: 1px solid var(--accent-border, rgba(45, 212, 191, 0.36));',
      '  background: var(--accent-soft, rgba(45, 212, 191, 0.14));',
      '  color: var(--accent, #2dd4bf);',
      '  transition: transform 0.18s ease, background-color 0.2s ease, border-color 0.2s ease, color 0.2s ease, box-shadow 0.2s ease;',
      '  white-space: nowrap;',
      '}',
      '.iot-wifi-btn:hover {',
      '  transform: translateY(-1px);',
      '  box-shadow: 0 4px 16px rgba(45, 212, 191, 0.18);',
      '}',
      '.iot-wifi-btn:active { transform: translateY(0); }',
      '.iot-wifi-btn.is-offline {',
      '  background: var(--iot-danger-soft);',
      '  border-color: var(--iot-danger-border);',
      '  color: var(--iot-danger);',
      '  box-shadow: 0 0 0 1px var(--iot-danger-soft), 0 4px 16px rgba(244, 63, 94, 0.18);',
      '}',
      '.iot-wifi-btn.is-draining {',
      '  background: var(--gold-soft, rgba(245, 158, 11, 0.15));',
      '  border-color: var(--gold-border, rgba(245, 158, 11, 0.4));',
      '  color: var(--gold, #f59e0b);',
      '}',
      '.iot-wifi-btn__sub {',
      '  font-family: var(--font-mono, monospace);',
      '  font-size: 0.69rem;',
      '  opacity: 0.84;',
      '  padding: 2px 6px;',
      '  border-radius: 5px;',
      '  background: rgba(128, 128, 128, 0.14);',
      '}',

      /* Load Slider */
      '.iot-slider-box {',
      '  display: flex;',
      '  flex-direction: column;',
      '  gap: 6px;',
      '  min-width: 0;',
      '}',
      '.iot-slider-head {',
      '  display: flex;',
      '  align-items: baseline;',
      '  justify-content: space-between;',
      '  gap: 8px;',
      '  font-size: 0.78rem;',
      '}',
      '.iot-slider-label {',
      '  color: var(--text-secondary, #9fb0c4);',
      '  font-weight: 500;',
      '}',
      '.iot-slider-val {',
      '  font-family: var(--font-mono, monospace);',
      '  font-size: 0.8rem;',
      '  font-weight: 600;',
      '  color: var(--text-primary, #f1f5f9);',
      '}',
      '.iot-slider-val span {',
      '  color: var(--text-muted, #6f8298);',
      '  font-weight: 400;',
      '  font-size: 0.72rem;',
      '}',
      '.iot-range {',
      '  -webkit-appearance: none;',
      '  appearance: none;',
      '  width: 100%;',
      '  height: 6px;',
      '  border-radius: 999px;',
      '  background: var(--bg-alt, #0d131b);',
      '  border: 1px solid var(--border, rgba(148, 163, 184, 0.2));',
      '  outline: none;',
      '  cursor: pointer;',
      '}',
      '.iot-range::-webkit-slider-thumb {',
      '  -webkit-appearance: none;',
      '  appearance: none;',
      '  width: 17px;',
      '  height: 17px;',
      '  border-radius: 50%;',
      '  background: var(--accent, #2dd4bf);',
      '  border: 2px solid var(--bg-surface, #121a24);',
      '  box-shadow: 0 0 0 2px var(--accent-border, rgba(45, 212, 191, 0.35));',
      '  cursor: pointer;',
      '  transition: transform 0.15s ease;',
      '}',
      '.iot-range::-webkit-slider-thumb:hover { transform: scale(1.12); }',
      '.iot-range::-moz-range-thumb {',
      '  width: 17px;',
      '  height: 17px;',
      '  border-radius: 50%;',
      '  background: var(--accent, #2dd4bf);',
      '  border: 2px solid var(--bg-surface, #121a24);',
      '  box-shadow: 0 0 0 2px var(--accent-border, rgba(45, 212, 191, 0.35));',
      '  cursor: pointer;',
      '}',
      '.iot-slider-ticks {',
      '  display: flex;',
      '  justify-content: space-between;',
      '  font-family: var(--font-mono, monospace);',
      '  font-size: 0.67rem;',
      '  color: var(--text-muted, #6f8298);',
      '}',

      /* Surge Button */
      '.iot-surge-btn {',
      '  display: inline-flex;',
      '  align-items: center;',
      '  justify-content: center;',
      '  gap: 7px;',
      '  padding: 10px 14px;',
      '  border-radius: 10px;',
      '  font-family: var(--font-display, system-ui, sans-serif);',
      '  font-size: 0.84rem;',
      '  font-weight: 600;',
      '  color: var(--gold, #f59e0b);',
      '  background: var(--gold-soft, rgba(245, 158, 11, 0.13));',
      '  border: 1px solid var(--gold-border, rgba(245, 158, 11, 0.36));',
      '  cursor: pointer;',
      '  white-space: nowrap;',
      '  transition: transform 0.16s ease, box-shadow 0.2s ease, background-color 0.2s ease;',
      '}',
      '.iot-surge-btn:hover {',
      '  transform: translateY(-1px);',
      '  box-shadow: 0 4px 16px rgba(245, 158, 11, 0.22);',
      '}',
      '.iot-surge-btn:active { transform: scale(0.98); }',
      '.iot-surge-btn.is-surging {',
      '  background: var(--gold, #f59e0b);',
      '  color: #090d12;',
      '}',

      /* Live Telemetry Badges */
      '.iot-badges {',
      '  display: grid;',
      '  grid-template-columns: repeat(6, minmax(0, 1fr));',
      '  gap: 10px;',
      '  padding: 12px 16px;',
      '  background: var(--bg-alt, #0d131b);',
      '  border-bottom: 1px solid var(--border, rgba(148, 163, 184, 0.16));',
      '}',
      '@media (max-width: 900px) {',
      '  .iot-badges { grid-template-columns: repeat(3, minmax(0, 1fr)); }',
      '}',
      '@media (max-width: 520px) {',
      '  .iot-badges { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; padding: 10px 12px; }',
      '}',
      '.iot-badge {',
      '  display: flex;',
      '  flex-direction: column;',
      '  gap: 2px;',
      '  padding: 9px 11px;',
      '  border-radius: 10px;',
      '  background: var(--bg-surface, #121a24);',
      '  border: 1px solid var(--border, rgba(148, 163, 184, 0.14));',
      '  min-width: 0;',
      '  transition: border-color 0.25s ease, background-color 0.25s ease;',
      '}',
      '.iot-badge--warn {',
      '  border-color: var(--gold-border, rgba(245, 158, 11, 0.42));',
      '  background: var(--gold-soft, rgba(245, 158, 11, 0.08));',
      '}',
      '.iot-badge--danger {',
      '  border-color: var(--iot-danger-border);',
      '  background: var(--iot-danger-soft);',
      '}',
      '.iot-badge--ok {',
      '  border-color: var(--accent-border, rgba(45, 212, 191, 0.34));',
      '}',
      '.iot-badge__label {',
      '  font-family: var(--font-mono, monospace);',
      '  font-size: 0.65rem;',
      '  text-transform: uppercase;',
      '  letter-spacing: 0.05em;',
      '  color: var(--text-muted, #6f8298);',
      '  white-space: nowrap;',
      '  overflow: hidden;',
      '  text-overflow: ellipsis;',
      '}',
      '.iot-badge__val {',
      '  font-family: var(--font-display, system-ui, sans-serif);',
      '  font-size: 1.08rem;',
      '  font-weight: 700;',
      '  letter-spacing: -0.02em;',
      '  color: var(--text-primary, #f1f5f9);',
      '  white-space: nowrap;',
      '  overflow: hidden;',
      '  text-overflow: ellipsis;',
      '}',
      '.iot-badge__val--accent { color: var(--accent, #2dd4bf); }',
      '.iot-badge__val--gold { color: var(--gold, #f59e0b); }',
      '.iot-badge__val--danger { color: var(--iot-danger); }',
      '.iot-badge__sub {',
      '  font-family: var(--font-mono, monospace);',
      '  font-size: 0.66rem;',
      '  color: var(--text-muted, #6f8298);',
      '  white-space: nowrap;',
      '  overflow: hidden;',
      '  text-overflow: ellipsis;',
      '}',

      /* Canvas Stage */
      '.iot-canvas-wrap {',
      '  position: relative;',
      '  width: 100%;',
      '  height: 332px;',
      '  background: var(--bg-base, #090d12);',
      '  border-bottom: 1px solid var(--border, rgba(148, 163, 184, 0.16));',
      '  overflow: hidden;',
      '}',
      '@media (max-width: 520px) {',
      '  .iot-canvas-wrap { height: 300px; }',
      '}',
      '.iot-canvas {',
      '  display: block;',
      '  width: 100%;',
      '  height: 100%;',
      '}',

      /* Bottom Split: JSON Payload & Event Console */
      '.iot-inspector {',
      '  display: grid;',
      '  grid-template-columns: minmax(0, 1.02fr) minmax(0, 1fr);',
      '  background: var(--bg-alt, #0d131b);',
      '}',
      '@media (max-width: 820px) {',
      '  .iot-inspector { grid-template-columns: 1fr; }',
      '}',
      '.iot-pane {',
      '  display: flex;',
      '  flex-direction: column;',
      '  min-width: 0;',
      '}',
      '.iot-pane + .iot-pane {',
      '  border-left: 1px solid var(--border, rgba(148, 163, 184, 0.16));',
      '}',
      '@media (max-width: 820px) {',
      '  .iot-pane + .iot-pane {',
      '    border-left: none;',
      '    border-top: 1px solid var(--border, rgba(148, 163, 184, 0.16));',
      '  }',
      '}',
      '.iot-pane__head {',
      '  display: flex;',
      '  flex-wrap: wrap;',
      '  align-items: center;',
      '  justify-content: space-between;',
      '  gap: 6px 10px;',
      '  padding: 9px 14px;',
      '  background: var(--bg-surface, #121a24);',
      '  border-bottom: 1px solid var(--border, rgba(148, 163, 184, 0.14));',
      '}',
      '.iot-pane__title {',
      '  font-family: var(--font-mono, monospace);',
      '  font-size: 0.72rem;',
      '  font-weight: 600;',
      '  color: var(--text-primary, #f1f5f9);',
      '  letter-spacing: 0.01em;',
      '}',
      '.iot-pane__tag {',
      '  font-family: var(--font-mono, monospace);',
      '  font-size: 0.66rem;',
      '  padding: 2px 7px;',
      '  border-radius: 5px;',
      '  color: var(--accent, #2dd4bf);',
      '  background: var(--accent-soft, rgba(45, 212, 191, 0.12));',
      '  border: 1px solid var(--accent-border, rgba(45, 212, 191, 0.28));',
      '}',
      '.iot-pane__tag--gold {',
      '  color: var(--gold, #f59e0b);',
      '  background: var(--gold-soft, rgba(245, 158, 11, 0.12));',
      '  border-color: var(--gold-border, rgba(245, 158, 11, 0.3));',
      '}',
      '.iot-json {',
      '  margin: 0;',
      '  padding: 12px 14px;',
      '  font-family: var(--font-mono, monospace);',
      '  font-size: 0.73rem;',
      '  line-height: 1.52;',
      '  color: var(--text-secondary, #9fb0c4);',
      '  overflow: auto;',
      '  max-height: 210px;',
      '  min-height: 170px;',
      '  white-space: pre;',
      '}',
      '.iot-jk { color: var(--accent, #2dd4bf); }',
      '.iot-js { color: var(--gold, #f59e0b); }',
      '.iot-jn { color: var(--text-primary, #f1f5f9); font-weight: 600; }',
      '.iot-jp { color: var(--text-muted, #6f8298); }',
      '.iot-pane__foot {',
      '  margin-top: auto;',
      '  padding: 7px 14px;',
      '  font-family: var(--font-mono, monospace);',
      '  font-size: 0.66rem;',
      '  color: var(--text-muted, #6f8298);',
      '  border-top: 1px solid var(--border, rgba(148, 163, 184, 0.12));',
      '  background: var(--bg-surface, #121a24);',
      '  display: flex;',
      '  flex-wrap: wrap;',
      '  justify-content: space-between;',
      '  gap: 6px;',
      '}',

      /* Serial Log Console */
      '.iot-console {',
      '  padding: 10px 12px;',
      '  font-family: var(--font-mono, monospace);',
      '  font-size: 0.7rem;',
      '  line-height: 1.54;',
      '  overflow-y: auto;',
      '  max-height: 210px;',
      '  min-height: 170px;',
      '  display: flex;',
      '  flex-direction: column;',
      '  gap: 3px;',
      '}',
      '.iot-log-line {',
      '  word-break: break-word;',
      '  color: var(--text-secondary, #9fb0c4);',
      '}',
      '.iot-log--I .iot-log-lvl { color: var(--accent, #2dd4bf); font-weight: 600; }',
      '.iot-log--W .iot-log-lvl { color: var(--gold, #f59e0b); font-weight: 600; }',
      '.iot-log--E .iot-log-lvl { color: var(--iot-danger); font-weight: 600; }',
      '.iot-log-ts { color: var(--text-muted, #6f8298); }',
      '.iot-log-tag { color: var(--text-primary, #f1f5f9); font-weight: 500; }'
    ].join('\n');
    document.head.appendChild(style);
  }

  function escHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function formatFixed2(val) {
    var safe = (!isFinite(val) || val < 0) ? 0 : val;
    var iPart = Math.floor(safe);
    var dPart = Math.round((safe - iPart) * 100);
    if (dPart >= 100) {
      iPart += 1;
      dPart = 0;
    }
    return iPart + '.' + (dPart < 10 ? '0' + dPart : '' + dPart);
  }

  function renderHighlightedJson(payloadObj) {
    var lines = [];
    lines.push('<span class="iot-jp">{</span>');
    lines.push(
      '  <span class="iot-jk">"device_id"</span><span class="iot-jp">:</span> ' +
      '<span class="iot-js">"' + escHtml(payloadObj.device_id) + '"</span><span class="iot-jp">,</span>'
    );
    lines.push(
      '  <span class="iot-jk">"battery_v"</span><span class="iot-jp">:</span> ' +
      '<span class="iot-jn">' + formatFixed2(payloadObj.battery_v) + '</span><span class="iot-jp">,</span>'
    );
    lines.push(
      '  <span class="iot-jk">"count"</span><span class="iot-jp">:</span> ' +
      '<span class="iot-jn">' + payloadObj.count + '</span><span class="iot-jp">,</span>'
    );
    lines.push('  <span class="iot-jk">"data"</span><span class="iot-jp">: [</span>');
    for (var i = 0; i < payloadObj.data.length; i++) {
      var rec = payloadObj.data[i];
      var comma = i < payloadObj.data.length - 1 ? ',' : '';
      lines.push(
        '    <span class="iot-jp">{</span>' +
        '<span class="iot-jk">"ts"</span><span class="iot-jp">:</span> ' +
        '<span class="iot-jn">' + rec.ts + '</span><span class="iot-jp">, </span>' +
        '<span class="iot-jk">"current"</span><span class="iot-jp">:</span> ' +
        '<span class="iot-jn">' + formatFixed2(rec.current) + '</span>' +
        '<span class="iot-jp">}' + comma + '</span>'
      );
    }
    lines.push('  <span class="iot-jp">]</span>');
    lines.push('<span class="iot-jp">}</span>');
    return lines.join('\n');
  }

  function readThemePalette() {
    var cs = getComputedStyle(document.documentElement);
    var isLight = document.documentElement.getAttribute('data-theme') === 'light';
    var get = function (prop, fallback) {
      var v = cs.getPropertyValue(prop);
      return v && v.trim() ? v.trim() : fallback;
    };
    return {
      isLight: isLight,
      bgBase: get('--bg-base', isLight ? '#f8fafc' : '#090d12'),
      bgAlt: get('--bg-alt', isLight ? '#f1f5f9' : '#0d131b'),
      bgSurface: get('--bg-surface', isLight ? '#ffffff' : '#121a24'),
      textPrimary: get('--text-primary', isLight ? '#0f172a' : '#f1f5f9'),
      textSecondary: get('--text-secondary', isLight ? '#475569' : '#9fb0c4'),
      textMuted: get('--text-muted', isLight ? '#64748b' : '#6f8298'),
      accent: get('--accent', isLight ? '#0f766e' : '#2dd4bf'),
      accentSoft: get('--accent-soft', isLight ? 'rgba(13,148,136,0.12)' : 'rgba(45,212,191,0.14)'),
      accentBorder: get('--accent-border', isLight ? 'rgba(13,148,136,0.38)' : 'rgba(45,212,191,0.36)'),
      gold: get('--gold', isLight ? '#b45309' : '#f59e0b'),
      goldSoft: get('--gold-soft', isLight ? 'rgba(217,119,6,0.12)' : 'rgba(245,158,11,0.14)'),
      goldBorder: get('--gold-border', isLight ? 'rgba(217,119,6,0.38)' : 'rgba(245,158,11,0.38)'),
      danger: isLight ? '#e11d48' : '#f43f5e',
      dangerSoft: isLight ? 'rgba(225,29,72,0.12)' : 'rgba(244,63,94,0.16)',
      border: get('--border', isLight ? 'rgba(15,23,42,0.12)' : 'rgba(148,163,184,0.18)'),
      borderStrong: get('--border-strong', isLight ? 'rgba(15,23,42,0.22)' : 'rgba(148,163,184,0.30)'),
      gridLine: isLight ? 'rgba(15,23,42,0.065)' : 'rgba(148,163,184,0.08)',
      fontMono: get('--font-mono', 'JetBrains Mono, ui-monospace, monospace'),
      fontDisplay: get('--font-display', 'Space Grotesk, system-ui, sans-serif')
    };
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    var rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function quadBezierPoint(p0, p1, p2, t) {
    var inv = 1 - t;
    return {
      x: inv * inv * p0.x + 2 * inv * t * p1.x + t * t * p2.x,
      y: inv * inv * p0.y + 2 * inv * t * p1.y + t * t * p2.y
    };
  }

  function mountIotTelemetry(container) {
    if (!container) return;

    /* Clean up any previous mount on this container */
    if (typeof container._iotCleanup === 'function') {
      container._iotCleanup();
    }

    injectStyles();

    var sliderId = 'iot-load-range-' + Math.random().toString(36).slice(2, 7);

    /* Build clean, semantic markup */
    container.innerHTML = [
      '<div class="iot-root">',
      '  <div class="iot-header">',
      '    <div class="iot-header__title-group">',
      '      <span class="iot-node-pill">',
      '        <span class="iot-node-dot" aria-hidden="true"></span>',
      '        <span>esp8266_000.local</span>',
      '      </span>',
      '      <span class="iot-header__meta">SCT-013 (56&#937;) &middot; ESP8266 RTOS SDK &middot; WIFI_PS_MODEM</span>',
      '    </div>',
      '    <div class="iot-header__actions">',
      '      <a class="iot-repo-link" href="' + FW.REPO_URL + '" target="_blank" rel="noopener" title="Inspect Ellops/iotcurrent source on GitHub">',
      '        <span>Ellops/iotcurrent</span>',
      '        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>',
      '      </a>',
      '      <button type="button" class="iot-icon-btn" data-iot="reset" title="Reset counters &amp; console" aria-label="Reset simulation">',
      '        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>',
      '      </button>',
      '    </div>',
      '  </div>',

      '  <div class="iot-controls">',
      '    <button type="button" class="iot-wifi-btn" data-iot="wifi-toggle" aria-pressed="false">',
      '      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-iot="wifi-icon"><path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><circle cx="12" cy="20" r="1"/></svg>',
      '      <span data-iot="wifi-label">Wi-Fi ONLINE</span>',
      '      <span class="iot-wifi-btn__sub" data-iot="wifi-cta">Simulate Outage</span>',
      '    </button>',

      '    <div class="iot-slider-box">',
      '      <div class="iot-slider-head">',
      '        <label class="iot-slider-label" for="' + sliderId + '">Simulated AC Load (SCT-013)</label>',
      '        <span class="iot-slider-val" data-iot="slider-val">3.20 A <span>&middot; Nominal</span></span>',
      '      </div>',
      '      <input id="' + sliderId + '" class="iot-range" type="range" min="0.5" max="18.0" step="0.1" value="3.2" data-iot="load-slider" />',
      '      <div class="iot-slider-ticks">',
      '        <span>0.5A Idle</span>',
      '        <span>6.0A HVAC</span>',
      '        <span>12.0A Shop</span>',
      '        <span>18.0A Heavy Motor</span>',
      '      </div>',
      '    </div>',

      '    <button type="button" class="iot-surge-btn" data-iot="surge-btn" title="Inject transient motor inrush current spike">',
      '      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
      '      <span>Inject Surge</span>',
      '    </button>',
      '  </div>',

      '  <div class="iot-badges" aria-live="polite">',
      '    <div class="iot-badge">',
      '      <span class="iot-badge__label">RMS Current</span>',
      '      <span class="iot-badge__val iot-badge__val--accent" data-iot="kpi-rms">3.20 A</span>',
      '      <span class="iot-badge__sub" data-iot="kpi-trigger">Deadband &#916;I &#8805; 0.50A</span>',
      '    </div>',
      '    <div class="iot-badge">',
      '      <span class="iot-badge__label">Apparent Power</span>',
      '      <span class="iot-badge__val" data-iot="kpi-power">704 VA</span>',
      '      <span class="iot-badge__sub" data-iot="kpi-real-w">220V &middot; PF 0.95 (669 W)</span>',
      '    </div>',
      '    <div class="iot-badge iot-badge--ok" data-iot="kpi-wifi-card">',
      '      <span class="iot-badge__label">Wi-Fi / MQTT</span>',
      '      <span class="iot-badge__val iot-badge__val--accent" data-iot="kpi-wifi">ONLINE</span>',
      '      <span class="iot-badge__sub" data-iot="kpi-wifi-sub">Mosquitto :1883 &middot; QoS 1</span>',
      '    </div>',
      '    <div class="iot-badge" data-iot="kpi-spiffs-card">',
      '      <span class="iot-badge__label">SPIFFS Queue</span>',
      '      <span class="iot-badge__val" data-iot="kpi-spiffs">0 records</span>',
      '      <span class="iot-badge__sub" data-iot="kpi-spiffs-sub">0 B &middot; offline_records.bin</span>',
      '    </div>',
      '    <div class="iot-badge">',
      '      <span class="iot-badge__label">Cloud Delivered</span>',
      '      <span class="iot-badge__val iot-badge__val--accent" data-iot="kpi-cloud">0</span>',
      '      <span class="iot-badge__sub" data-iot="kpi-loss">0 lost &middot; InfluxDB v2</span>',
      '    </div>',
      '    <div class="iot-badge" data-iot="kpi-power-card">',
      '      <span class="iot-badge__label">MCU Power / Duty</span>',
      '      <span class="iot-badge__val iot-badge__val--accent" data-iot="kpi-mcu-ma">1.5 mA</span>',
      '      <span class="iot-badge__sub" data-iot="kpi-saved">Light Sleep &middot; 0 skipped</span>',
      '    </div>',
      '  </div>',

      '  <div class="iot-canvas-wrap">',
      '    <canvas class="iot-canvas" data-iot="canvas" aria-label="Animated SCT-013 AC current waveform and ESP8266 to SPIFFS to MQTT telemetry pipeline"></canvas>',
      '  </div>',

      '  <div class="iot-inspector">',
      '    <div class="iot-pane">',
      '      <div class="iot-pane__head">',
      '        <span class="iot-pane__title">MQTT Payload &middot; ' + FW.MQTT_TOPIC + '</span>',
      '        <span class="iot-pane__tag" data-iot="payload-badge">snprintf[1024] &middot; Zero-Heap</span>',
      '      </div>',
      '      <pre class="iot-json" data-iot="json-view"></pre>',
      '      <div class="iot-pane__foot">',
      '        <span>Backend: Mosquitto 2.0 &rarr; Telegraf json_v2 &rarr; InfluxDB 2.7 &rarr; Grafana</span>',
      '        <span data-iot="batch-meta">MAX_BATCH_RECORDS = 5</span>',
      '      </div>',
      '    </div>',
      '    <div class="iot-pane">',
      '      <div class="iot-pane__head">',
      '        <span class="iot-pane__title">ESP-IDF Serial Monitor (115200 baud)</span>',
      '        <span class="iot-pane__tag" data-iot="console-state">LIVE</span>',
      '      </div>',
      '      <div class="iot-console" data-iot="console" role="log" aria-live="off"></div>',
      '      <div class="iot-pane__foot">',
      '        <span>SPIFFS FIFO + atomic rollback on MQTT fail</span>',
      '        <span>LiPo ' + FW.BATTERY_V.toFixed(2) + 'V (~1.5mA sleep)</span>',
      '      </div>',
      '    </div>',
      '  </div>',
      '</div>'
    ].join('');

    /* Query scoped DOM references */
    var rootEl = container.querySelector('.iot-root');
    var canvas = container.querySelector('[data-iot="canvas"]');
    var ctx = canvas.getContext('2d');
    var wifiBtn = container.querySelector('[data-iot="wifi-toggle"]');
    var wifiIcon = container.querySelector('[data-iot="wifi-icon"]');
    var wifiLabel = container.querySelector('[data-iot="wifi-label"]');
    var wifiCta = container.querySelector('[data-iot="wifi-cta"]');
    var loadSlider = container.querySelector('[data-iot="load-slider"]');
    var sliderValEl = container.querySelector('[data-iot="slider-val"]');
    var surgeBtn = container.querySelector('[data-iot="surge-btn"]');
    var resetBtn = container.querySelector('[data-iot="reset"]');

    var kpiRms = container.querySelector('[data-iot="kpi-rms"]');
    var kpiTrigger = container.querySelector('[data-iot="kpi-trigger"]');
    var kpiPower = container.querySelector('[data-iot="kpi-power"]');
    var kpiRealW = container.querySelector('[data-iot="kpi-real-w"]');
    var kpiWifiCard = container.querySelector('[data-iot="kpi-wifi-card"]');
    var kpiWifi = container.querySelector('[data-iot="kpi-wifi"]');
    var kpiWifiSub = container.querySelector('[data-iot="kpi-wifi-sub"]');
    var kpiSpiffsCard = container.querySelector('[data-iot="kpi-spiffs-card"]');
    var kpiSpiffs = container.querySelector('[data-iot="kpi-spiffs"]');
    var kpiSpiffsSub = container.querySelector('[data-iot="kpi-spiffs-sub"]');
    var kpiCloud = container.querySelector('[data-iot="kpi-cloud"]');
    var kpiLoss = container.querySelector('[data-iot="kpi-loss"]');
    var kpiPowerCard = container.querySelector('[data-iot="kpi-power-card"]');
    var kpiMcuMa = container.querySelector('[data-iot="kpi-mcu-ma"]');
    var kpiSaved = container.querySelector('[data-iot="kpi-saved"]');

    var payloadBadge = container.querySelector('[data-iot="payload-badge"]');
    var jsonView = container.querySelector('[data-iot="json-view"]');
    var batchMeta = container.querySelector('[data-iot="batch-meta"]');
    var consoleEl = container.querySelector('[data-iot="console"]');
    var consoleState = container.querySelector('[data-iot="console-state"]');

    /* Simulation State */
    var palette = readThemePalette();
    var simStartMs = performance.now();
    var epochBase = Math.floor(Date.now() / 1000);

    var state = {
      wifiOnline: true,
      isDraining: false,
      baseLoadAmps: 3.2,
      surgeAmps: 0.0,
      liveRmsAmps: 3.2,
      lastRecordedAmps: -1.0,
      lastSampleElapsed: 0,
      samplePeriodSec: 1.55,
      drainTimerSec: 0,
      spiffsQueue: [],        /* FIFO of { ts, current, seq } */
      inFlightPackets: [],    /* Animated packets along bezier paths */
      deliveredCount: 0,
      deadbandSkipped: 0,
      adcPollElapsed: 0,
      txBurstSec: 0,
      flashBurstSec: 0,
      mqttMsgId: 100,
      recordSeq: 0,
      wavePhase: 0,
      triggerFlash: 0,
      lastTriggerReason: 'BOOT',
      spiffsPulse: 0,
      cloudPulse: 0,
      espPulse: 0,
      inVisibleViewport: true,
      rafId: null,
      lastFrameTime: performance.now(),
      lastPayload: null
    };

    var logs = [];
    var MAX_LOGS = 42;

    function uptimeMs() {
      return Math.floor(performance.now() - simStartMs) + 1140;
    }

    function simEpochSec() {
      return epochBase + Math.floor((performance.now() - simStartMs) / 1000);
    }

    function pushLog(level, tag, message) {
      logs.push({
        level: level,
        ts: uptimeMs(),
        tag: tag,
        msg: message
      });
      if (logs.length > MAX_LOGS) {
        logs.shift();
      }
      var line = document.createElement('div');
      line.className = 'iot-log-line iot-log--' + level;
      line.innerHTML =
        '<span class="iot-log-lvl">' + level + '</span> ' +
        '<span class="iot-log-ts">(' + logs[logs.length - 1].ts + ')</span> ' +
        '<span class="iot-log-tag">' + escHtml(tag) + ':</span> ' +
        escHtml(message);
      consoleEl.appendChild(line);
      while (consoleEl.childNodes.length > MAX_LOGS) {
        consoleEl.removeChild(consoleEl.firstChild);
      }
      consoleEl.scrollTop = consoleEl.scrollHeight;
    }

    function loadLabelFor(amps) {
      if (amps < 1.8) return 'Idle';
      if (amps < 6.5) return 'Nominal';
      if (amps < 12.5) return 'Inductive';
      return 'Heavy Motor';
    }

    function updatePayloadView(payload, modeTag, isGold) {
      state.lastPayload = payload;
      jsonView.innerHTML = renderHighlightedJson(payload);
      payloadBadge.textContent = modeTag;
      if (isGold) {
        payloadBadge.classList.add('iot-pane__tag--gold');
      } else {
        payloadBadge.classList.remove('iot-pane__tag--gold');
      }
    }

    function updateControlsAndBadges() {
      var rms = state.liveRmsAmps;
      var apparentVA = rms * FW.GRID_VOLTAGE_RMS;
      var realW = apparentVA * FW.POWER_FACTOR;

      kpiRms.textContent = formatFixed2(rms) + ' A';
      kpiTrigger.textContent = state.lastTriggerReason === 'DEADBAND'
        ? 'Triggered: Deadband \u0394I \u2265 0.50A'
        : state.lastTriggerReason === 'HEARTBEAT'
          ? 'Triggered: Heartbeat (300s sim)'
          : 'Deadband \u0394I \u2265 0.50A';

      kpiPower.textContent = apparentVA >= 1000
        ? (apparentVA / 1000).toFixed(2) + ' kVA'
        : Math.round(apparentVA) + ' VA';
      kpiRealW.textContent = '220V \u00B7 PF 0.95 (' + Math.round(realW) + ' W)';

      var qLen = state.spiffsQueue.length;
      kpiSpiffs.textContent = qLen + (qLen === 1 ? ' record' : ' records');
      kpiSpiffsSub.textContent = (qLen * FW.RECORD_BYTES) + ' B \u00B7 offline_records.bin';

      kpiSpiffsCard.classList.remove('iot-badge--warn', 'iot-badge--ok');
      kpiSpiffs.classList.remove('iot-badge__val--gold', 'iot-badge__val--accent');
      if (qLen > 0) {
        kpiSpiffsCard.classList.add('iot-badge--warn');
        kpiSpiffs.classList.add('iot-badge__val--gold');
      }

      kpiCloud.textContent = String(state.deliveredCount);
      kpiLoss.textContent = '0 lost \u00B7 msg_id #' + state.mqttMsgId;

      kpiPowerCard.classList.remove('iot-badge--warn', 'iot-badge--ok');
      kpiMcuMa.classList.remove('iot-badge__val--gold', 'iot-badge__val--accent');
      if (state.txBurstSec > 0) {
        kpiPowerCard.classList.add('iot-badge--warn');
        kpiMcuMa.classList.add('iot-badge__val--gold');
        kpiMcuMa.textContent = '72.0 mA';
        kpiSaved.textContent = 'Wi-Fi TX \u00B7 ' + state.deadbandSkipped + ' skipped';
      } else if (state.flashBurstSec > 0) {
        kpiPowerCard.classList.add('iot-badge--warn');
        kpiMcuMa.classList.add('iot-badge__val--gold');
        kpiMcuMa.textContent = '18.0 mA';
        kpiSaved.textContent = 'SPIFFS Write \u00B7 ' + state.deadbandSkipped + ' skipped';
      } else {
        kpiPowerCard.classList.add('iot-badge--ok');
        kpiMcuMa.classList.add('iot-badge__val--accent');
        kpiMcuMa.textContent = '1.5 mA';
        kpiSaved.textContent = 'Light Sleep \u00B7 ' + state.deadbandSkipped + ' skipped';
      }

      /* Wi-Fi state styling */
      rootEl.classList.toggle('is-offline', !state.wifiOnline);
      wifiBtn.classList.remove('is-offline', 'is-draining');
      kpiWifiCard.classList.remove('iot-badge--ok', 'iot-badge--warn', 'iot-badge--danger');
      kpiWifi.classList.remove('iot-badge__val--accent', 'iot-badge__val--gold', 'iot-badge__val--danger');

      if (!state.wifiOnline) {
        wifiBtn.classList.add('is-offline');
        wifiBtn.setAttribute('aria-pressed', 'true');
        wifiIcon.innerHTML = '<line x1="1" y1="1" x2="23" y2="23"/><path d="M16.72 11.06A10.94 10.94 0 0 1 19 12.55"/><path d="M5 12.55a10.94 10.94 0 0 1 5.17-2.39"/><path d="M10.71 5.05A16 16 0 0 1 22.58 9"/><path d="M1.42 9a15.91 15.91 0 0 1 4.7-2.88"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" y1="20" x2="12.01" y2="20"/>';
        wifiLabel.textContent = 'Wi-Fi OFFLINE';
        wifiCta.textContent = 'Reconnect & Drain';
        kpiWifiCard.classList.add('iot-badge--danger');
        kpiWifi.classList.add('iot-badge__val--danger');
        kpiWifi.textContent = 'OFFLINE';
        kpiWifiSub.textContent = 'Buffering to /spiffs';
        consoleState.textContent = 'OFFLINE \u00B7 SPIFFS';
        consoleState.classList.add('iot-pane__tag--gold');
      } else if (state.isDraining || qLen > 0) {
        wifiBtn.classList.add('is-draining');
        wifiBtn.setAttribute('aria-pressed', 'false');
        wifiIcon.innerHTML = '<path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><circle cx="12" cy="20" r="1"/>';
        wifiLabel.textContent = 'DRAINING SPIFFS';
        wifiCta.textContent = 'Cut Link';
        kpiWifiCard.classList.add('iot-badge--warn');
        kpiWifi.classList.add('iot-badge__val--gold');
        kpiWifi.textContent = 'DRAINING';
        kpiWifiSub.textContent = 'mqtt_drain FIFO burst';
        consoleState.textContent = 'DRAINING';
        consoleState.classList.add('iot-pane__tag--gold');
      } else {
        wifiBtn.setAttribute('aria-pressed', 'false');
        wifiIcon.innerHTML = '<path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><circle cx="12" cy="20" r="1"/>';
        wifiLabel.textContent = 'Wi-Fi ONLINE';
        wifiCta.textContent = 'Simulate Outage';
        kpiWifiCard.classList.add('iot-badge--ok');
        kpiWifi.classList.add('iot-badge__val--accent');
        kpiWifi.textContent = 'ONLINE';
        kpiWifiSub.textContent = 'Mosquitto :1883 \u00B7 QoS 1';
        consoleState.textContent = 'LIVE';
        consoleState.classList.remove('iot-pane__tag--gold');
      }

      sliderValEl.innerHTML =
        formatFixed2(state.baseLoadAmps) + ' A <span>&middot; ' + loadLabelFor(state.baseLoadAmps) + '</span>';

      surgeBtn.classList.toggle('is-surging', state.surgeAmps > 1.0);
    }

    function spawnPacket(route, records, meta) {
      state.inFlightPackets.push({
        route: route,      /* 'direct' | 'to-spiffs' | 'drain' */
        t: 0,
        speed: route === 'drain' ? 1.55 : 1.18,
        records: records,
        meta: meta || {}
      });
    }

    /* Record evaluation grounded in should_record_measurement() in main_current.c */
    function captureMeasurement(reason) {
      var rms = Math.max(0.15, Math.min(24.0, state.liveRmsAmps));
      var ts = simEpochSec();
      state.recordSeq += 1;
      var rec = {
        ts: ts,
        current: parseFloat(formatFixed2(rms)),
        seq: state.recordSeq
      };

      var prev = state.lastRecordedAmps;
      state.lastRecordedAmps = rms;
      state.lastTriggerReason = reason;
      state.triggerFlash = 1.0;
      state.espPulse = 1.0;

      if (reason === 'DEADBAND' && prev >= 0) {
        var delta = Math.abs(rms - prev);
        pushLog(
          'I',
          'TRIGGER',
          'Deadband fired! \u0394I=' + formatFixed2(delta) + 'A (prev ' + formatFixed2(prev) + 'A \u2192 ' + formatFixed2(rms) + 'A)'
        );
      } else if (reason === 'HEARTBEAT') {
        pushLog('I', 'TRIGGER', 'Heartbeat elapsed (300s sim) \u2014 sampling I_rms=' + formatFixed2(rms) + 'A');
      }

      if (state.wifiOnline && !state.isDraining && state.spiffsQueue.length === 0) {
        /* Online direct delivery path */
        state.txBurstSec = 0.42;
        spawnPacket('direct', [rec], { reason: reason });
      } else {
        /* Offline or draining: persist chronologically to SPIFFS FIFO first */
        state.flashBurstSec = 0.32;
        spawnPacket('to-spiffs', [rec], { reason: reason });
      }
    }

    function commitToSpiffs(rec) {
      if (state.spiffsQueue.length >= FW.SPIFFS_MAX_RECORDS) {
        state.spiffsQueue.shift();
        pushLog('W', 'DATA_STORE', 'Ring buffer wrap (64 max): rotated oldest slot in /spiffs/offline_records.bin');
      }
      state.spiffsQueue.push(rec);
      state.spiffsPulse = 1.0;
      pushLog(
        'I',
        'DATA_STORE',
        'Saved to /spiffs/offline_records.bin (I=' + formatFixed2(rec.current) + 'A, pending=' + state.spiffsQueue.length + ')'
      );

      /* Preview the pending offline SPIFFS queue as the upcoming MQTT batch */
      var previewSlice = state.spiffsQueue.slice(-FW.MAX_BATCH_RECORDS);
      updatePayloadView(
        {
          device_id: FW.DEVICE_ID,
          battery_v: FW.BATTERY_V,
          count: previewSlice.length,
          data: previewSlice
        },
        'BUFFERED IN SPIFFS (' + state.spiffsQueue.length + ')',
        true
      );
      batchMeta.textContent = 'Queued: ' + (state.spiffsQueue.length * FW.RECORD_BYTES) + ' bytes (8B/rec)';
      updateControlsAndBadges();
    }

    function publishBatchToCloud(records, wasDrained) {
      if (!state.wifiOnline) {
        /* Atomic SPIFFS rollback matching goto rollback in mqtt_telemetry.c */
        for (var r = records.length - 1; r >= 0; r--) {
          state.spiffsQueue.unshift(records[r]);
        }
        state.spiffsPulse = 1.0;
        pushLog(
          'W',
          'MQTT_TELEMETRY',
          'Publish aborted (link lost): rolled back ' + records.length + ' record(s) to SPIFFS.'
        );
        updateControlsAndBadges();
        return;
      }

      state.mqttMsgId += 1;
      state.deliveredCount += records.length;
      state.cloudPulse = 1.0;

      var payload = {
        device_id: FW.DEVICE_ID,
        battery_v: FW.BATTERY_V,
        count: records.length,
        data: records
      };

      updatePayloadView(
        payload,
        (wasDrained ? 'DRAINED BATCH · msg_id #' : 'PUBLISHED · msg_id #') + state.mqttMsgId,
        false
      );
      batchMeta.textContent = 'Zero-heap snprintf[1024] \u00B7 QoS 1';

      if (wasDrained) {
        pushLog(
          'I',
          'MQTT_TELEMETRY',
          'Drained batch (' + records.length + ' buffered recs, msg_id=' + state.mqttMsgId + '). Pending: ' + state.spiffsQueue.length
        );
        if (state.spiffsQueue.length === 0) {
          var stillDraining = false;
          for (var p = 0; p < state.inFlightPackets.length; p++) {
            var route = state.inFlightPackets[p].route;
            if (route === 'drain' || route === 'to-spiffs') {
              stillDraining = true;
              break;
            }
          }
          if (!stillDraining) {
            state.isDraining = false;
            pushLog('I', 'DATA_STORE', 'SPIFFS buffer fully drained (0 pending). Zero records lost.');
          }
        }
      } else {
        pushLog(
          'I',
          'MQTT_TELEMETRY',
          'Published live frame (I=' + formatFixed2(records[0].current) + 'A, msg_id=' + state.mqttMsgId + ')'
        );
      }
      updateControlsAndBadges();
    }

    function drainNextSpiffsBatch() {
      if (!state.wifiOnline || state.spiffsQueue.length === 0) return;

      var batchSize = Math.min(FW.MAX_BATCH_RECORDS, state.spiffsQueue.length);
      var popped = state.spiffsQueue.splice(0, batchSize);
      state.spiffsPulse = 0.85;
      pushLog(
        'I',
        'MQTT_TELEMETRY',
        'Popped ' + popped.length + ' oldest FIFO record(s) via data_store_pop_oldest_record()...'
      );
      spawnPacket('drain', popped, { wasDrained: true });
      updateControlsAndBadges();
    }

    function toggleWifi() {
      state.wifiOnline = !state.wifiOnline;
      if (!state.wifiOnline) {
        state.isDraining = false;
        pushLog('W', 'NET_MGR', 'SYSTEM_EVENT_STA_DISCONNECTED \u2014 Wi-Fi link lost, retrying AP...');
        pushLog('W', 'MQTT_TELEMETRY', 'MQTT_EVENT_DISCONNECTED \u2014 routing telemetry to /spiffs/offline_records.bin');

        /* Any in-flight direct/drain packets roll back into SPIFFS — zero packet loss! */
        var rolledBack = 0;
        var survivors = [];
        for (var i = 0; i < state.inFlightPackets.length; i++) {
          var pkt = state.inFlightPackets[i];
          if (pkt.route === 'direct' || pkt.route === 'drain') {
            for (var j = pkt.records.length - 1; j >= 0; j--) {
              state.spiffsQueue.unshift(pkt.records[j]);
              rolledBack += 1;
            }
          } else {
            survivors.push(pkt);
          }
        }
        state.inFlightPackets = survivors;
        if (rolledBack > 0) {
          state.spiffsPulse = 1.0;
          pushLog(
            'W',
            'MQTT_TELEMETRY',
            'Atomic rollback: restored ' + rolledBack + ' in-flight record(s) into SPIFFS!'
          );
        }
      } else {
        pushLog('I', 'NET_MGR', 'Wi-Fi STA reconnected (IP: 192.168.1.118, mDNS esp8266_000.local)');
        pushLog('I', 'MQTT_TELEMETRY', 'MQTT_EVENT_CONNECTED to ' + FW.MQTT_BROKER);
        if (state.spiffsQueue.length > 0) {
          state.isDraining = true;
          state.drainTimerSec = 0.15; /* Start first burst almost immediately */
          pushLog(
            'I',
            'MAIN_APP',
            'Initiating mqtt_telemetry_flush_data_store() (' + state.spiffsQueue.length + ' pending)...'
          );
        }
      }
      updateControlsAndBadges();
    }

    function injectSurge() {
      var targetPeak = Math.min(18.0, Math.max(14.5, state.baseLoadAmps + 9.5));
      state.surgeAmps = Math.max(state.surgeAmps, targetPeak - state.baseLoadAmps);
      state.liveRmsAmps = state.baseLoadAmps + state.surgeAmps;
      pushLog(
        'W',
        'MAIN_APP',
        'Inductive motor inrush surge detected: I_rms=' + formatFixed2(state.liveRmsAmps) + 'A'
      );
      captureMeasurement('DEADBAND');
      updateControlsAndBadges();
    }

    function resetSimulation() {
      state.wifiOnline = true;
      state.isDraining = false;
      state.baseLoadAmps = 3.2;
      state.surgeAmps = 0;
      state.liveRmsAmps = 3.2;
      state.lastRecordedAmps = -1.0;
      state.lastSampleElapsed = 0;
      state.spiffsQueue = [];
      state.inFlightPackets = [];
      state.deliveredCount = 0;
      state.deadbandSkipped = 0;
      state.adcPollElapsed = 0;
      state.txBurstSec = 0;
      state.flashBurstSec = 0;
      state.mqttMsgId = 100;
      state.recordSeq = 0;
      loadSlider.value = '3.2';
      consoleEl.innerHTML = '';
      logs.length = 0;
      bootSequence();
    }

    function bootSequence() {
      pushLog('I', 'DATA_STORE', 'SPIFFS mounted at /spiffs ("storage"). Pending: 0 records.');
      pushLog('I', 'NET_MGR', 'Wi-Fi STA connected. mDNS active: http://' + FW.HOSTNAME);
      pushLog('I', 'POWER', 'WIFI_PS_MODEM Light Sleep enabled (~1.5mA avg)');
      pushLog('I', 'MQTT_TELEMETRY', 'Connected to ' + FW.MQTT_BROKER + ' (topic: ' + FW.MQTT_TOPIC + ')');

      var initTs = simEpochSec();
      updatePayloadView(
        {
          device_id: FW.DEVICE_ID,
          battery_v: FW.BATTERY_V,
          count: 1,
          data: [{ ts: initTs, current: 3.20 }]
        },
        'snprintf[1024] · Zero-Heap',
        false
      );
      updateControlsAndBadges();
      captureMeasurement('BOOT');
    }

    /* Event Listeners */
    wifiBtn.addEventListener('click', toggleWifi);
    surgeBtn.addEventListener('click', injectSurge);
    resetBtn.addEventListener('click', resetSimulation);

    loadSlider.addEventListener('input', function () {
      var nextVal = parseFloat(loadSlider.value);
      state.baseLoadAmps = nextVal;
      state.liveRmsAmps = nextVal + state.surgeAmps;
      /* Check real Deadband immediately when user moves slider */
      if (state.lastRecordedAmps >= 0 && Math.abs(state.liveRmsAmps - state.lastRecordedAmps) >= FW.DEADBAND_AMPS) {
        if (state.lastSampleElapsed > 0.28) {
          state.lastSampleElapsed = 0;
          captureMeasurement('DEADBAND');
        }
      }
      updateControlsAndBadges();
    });

    /* HiDPI Canvas Sizing via ResizeObserver */
    var cssW = 700;
    var cssH = 332;
    function resizeCanvas() {
      var rect = canvas.parentElement.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      cssW = rect.width;
      cssH = rect.height;
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    var resizeObs = new ResizeObserver(function () {
      resizeCanvas();
      drawScene();
    });
    resizeObs.observe(canvas.parentElement);

    /* Theme Observer for Dark / Light Mode */
    var themeObs = new MutationObserver(function () {
      palette = readThemePalette();
      drawScene();
    });
    themeObs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme']
    });

    /* Viewport Visibility Observer — pause RAF when offscreen */
    var ioObs = new IntersectionObserver(
      function (entries) {
        var visible = entries[0] && entries[0].isIntersecting;
        state.inVisibleViewport = visible;
        if (visible && !state.rafId) {
          state.lastFrameTime = performance.now();
          state.rafId = requestAnimationFrame(tick);
        }
      },
      { threshold: 0.05 }
    );
    ioObs.observe(rootEl);

    /* ---------- Canvas Drawing Helpers ---------- */
    function computePipelineGeometry(w, h) {
      var compact = w < 560;
      var scopeTop = 10;
      var scopeH = Math.round(h * 0.33);
      var pipeTop = scopeTop + scopeH + 14;
      var pipeH = h - pipeTop - 10;

      var padX = compact ? 12 : 24;
      var nodeW = compact
        ? Math.min(136, Math.max(106, Math.floor((w - padX * 2 - 42) / 2)))
        : Math.min(184, Math.max(146, Math.floor((w - padX * 2 - 140) / 2)));
      var nodeH = compact ? 66 : 84;

      var espX = padX;
      var espY = pipeTop + (compact ? 4 : 8);

      var cloudX = w - padX - nodeW;
      var cloudY = espY;

      var spiffsW = compact
        ? Math.min(220, w - padX * 2)
        : Math.min(242, Math.max(206, Math.floor(w * 0.34)));
      var spiffsH = compact ? 76 : 92;
      var spiffsX = Math.round((w - spiffsW) / 2);
      var spiffsY = pipeTop + pipeH - spiffsH - 2;

      return {
        compact: compact,
        scope: { x: padX, y: scopeTop, w: w - padX * 2, h: scopeH },
        esp: { x: espX, y: espY, w: nodeW, h: nodeH, cx: espX + nodeW / 2, cy: espY + nodeH / 2 },
        spiffs: { x: spiffsX, y: spiffsY, w: spiffsW, h: spiffsH, cx: spiffsX + spiffsW / 2, cy: spiffsY + spiffsH / 2 },
        cloud: { x: cloudX, y: cloudY, w: nodeW, h: nodeH, cx: cloudX + nodeW / 2, cy: cloudY + nodeH / 2 },
        paths: {
          direct: [
            { x: espX + nodeW, y: espY + nodeH * 0.46 },
            { x: w / 2, y: espY + (compact ? 2 : -8) },
            { x: cloudX, y: cloudY + nodeH * 0.46 }
          ],
          toSpiffs: [
            { x: espX + nodeW * 0.42, y: espY + nodeH },
            { x: espX + nodeW * 0.42, y: spiffsY + spiffsH * 0.54 },
            { x: spiffsX, y: spiffsY + spiffsH * 0.54 }
          ],
          drain: [
            { x: spiffsX + spiffsW, y: spiffsY + spiffsH * 0.54 },
            { x: cloudX + nodeW * 0.58, y: spiffsY + spiffsH * 0.54 },
            { x: cloudX + nodeW * 0.58, y: cloudY + nodeH }
          ]
        }
      };
    }

    function drawWaveformScope(g) {
      var s = g.scope;
      ctx.save();

      /* Scope frame */
      roundRectPath(ctx, s.x, s.y, s.w, s.h, 10);
      ctx.fillStyle = palette.isLight ? 'rgba(241, 245, 249, 0.85)' : 'rgba(13, 19, 27, 0.92)';
      ctx.fill();
      ctx.strokeStyle = state.triggerFlash > 0.15
        ? palette.accentBorder
        : palette.border;
      ctx.lineWidth = 1;
      ctx.stroke();

      /* Clip inside scope */
      ctx.clip();

      /* Graticule grid */
      ctx.strokeStyle = palette.gridLine;
      ctx.lineWidth = 1;
      var vStep = Math.max(36, Math.round(s.w / 14));
      for (var gx = s.x + vStep; gx < s.x + s.w; gx += vStep) {
        ctx.beginPath();
        ctx.moveTo(gx, s.y);
        ctx.lineTo(gx, s.y + s.h);
        ctx.stroke();
      }
      var midY = s.y + s.h / 2;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y + s.h * 0.25);
      ctx.lineTo(s.x + s.w, s.y + s.h * 0.25);
      ctx.moveTo(s.x, s.y + s.h * 0.75);
      ctx.lineTo(s.x + s.w, s.y + s.h * 0.75);
      ctx.stroke();

      /* Center 1.65V DC bias line (2x 10kOhm divider) */
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = palette.borderStrong;
      ctx.beginPath();
      ctx.moveTo(s.x, midY);
      ctx.lineTo(s.x + s.w, midY);
      ctx.stroke();
      ctx.restore();

      /* AC Current 60Hz Sine Wave (scales with liveRmsAmps) */
      var normAmp = Math.min(1.0, state.liveRmsAmps / 18.0);
      var waveMaxPx = s.h * 0.37;
      var ampPx = Math.max(4.5, normAmp * waveMaxPx);
      var cycles = g.compact ? 4.5 : 7.5;
      var harmonic = state.liveRmsAmps > 10 ? 0.08 : 0.025;
      var isHighLoad = state.liveRmsAmps >= 12.0 || state.surgeAmps > 1.5;

      /* Subtle filled area under wave */
      ctx.beginPath();
      var samples = Math.min(220, Math.max(100, Math.round(s.w / 3)));
      for (var i = 0; i <= samples; i++) {
        var frac = i / samples;
        var px = s.x + frac * s.w;
        var theta = frac * cycles * Math.PI * 2 - state.wavePhase;
        /* Subtle deterministic ADC jitter */
        var jitter = Math.sin(theta * 9.3 + state.wavePhase * 3.1) * (0.45 + normAmp * 0.7);
        var val = Math.sin(theta) + harmonic * Math.sin(3 * theta);
        var py = midY - val * ampPx + jitter;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }

      ctx.strokeStyle = isHighLoad ? palette.gold : palette.accent;
      ctx.lineWidth = 2.1;
      ctx.shadowColor = isHighLoad ? palette.gold : palette.accent;
      ctx.shadowBlur = palette.isLight ? 4 : 9;
      ctx.stroke();
      ctx.shadowBlur = 0;

      /* Trigger pulse flash overlay */
      if (state.triggerFlash > 0.02) {
        ctx.fillStyle = isHighLoad
          ? 'rgba(245, 158, 11, ' + (state.triggerFlash * 0.14).toFixed(3) + ')'
          : 'rgba(45, 212, 191, ' + (state.triggerFlash * 0.12).toFixed(3) + ')';
        ctx.fillRect(s.x, s.y, s.w, s.h);
      }

      /* Scope Labels */
      ctx.font = '600 10px ' + palette.fontMono;
      ctx.fillStyle = palette.textMuted;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(
        g.compact ? 'SCT-013 AC (60Hz)' : 'SCT-013 ADC WAVEFORM \u00B7 60Hz MAINS \u00B7 1.65V DC BIAS',
        s.x + 10,
        s.y + 7
      );

      ctx.textAlign = 'right';
      ctx.fillStyle = isHighLoad ? palette.gold : palette.accent;
      var iPeak = state.liveRmsAmps * Math.SQRT2;
      ctx.fillText(
        'I_rms ' + formatFixed2(state.liveRmsAmps) + 'A  |  I_pk ' + formatFixed2(iPeak) + 'A',
        s.x + s.w - 10,
        s.y + 7
      );

      /* Trigger badge bottom-right of scope */
      if (state.triggerFlash > 0.15) {
        ctx.textAlign = 'right';
        ctx.textBaseline = 'bottom';
        ctx.fillStyle = isHighLoad ? palette.gold : palette.accent;
        ctx.fillText(
          state.lastTriggerReason === 'DEADBAND' ? '\u25CF DEADBAND SAMPLE' : '\u25CF SAMPLE RECORDED',
          s.x + s.w - 10,
          s.y + s.h - 6
        );
      }

      ctx.restore();
    }

    function drawArrowHead(fromPt, toPt, color, size) {
      var angle = Math.atan2(toPt.y - fromPt.y, toPt.x - fromPt.x);
      ctx.save();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(toPt.x, toPt.y);
      ctx.lineTo(toPt.x - size * Math.cos(angle - 0.42), toPt.y - size * Math.sin(angle - 0.42));
      ctx.lineTo(toPt.x - size * Math.cos(angle + 0.42), toPt.y - size * Math.sin(angle + 0.42));
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    function drawPipelineLinks(g) {
      var p = g.paths;

      /* 1. Direct Link: ESP8266 -> MQTT Cloud */
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(p.direct[0].x, p.direct[0].y);
      ctx.quadraticCurveTo(p.direct[1].x, p.direct[1].y, p.direct[2].x, p.direct[2].y);
      if (state.wifiOnline) {
        ctx.strokeStyle = state.isDraining ? palette.borderStrong : palette.accentBorder;
        ctx.lineWidth = 2.2;
        ctx.setLineDash([6, 6]);
        ctx.lineDashOffset = -state.wavePhase * 8;
        ctx.stroke();
        ctx.setLineDash([]);
        drawArrowHead(p.direct[1], p.direct[2], state.isDraining ? palette.textMuted : palette.accent, 7);
      } else {
        ctx.strokeStyle = palette.danger;
        ctx.lineWidth = 2.1;
        ctx.setLineDash([6, 6]);
        ctx.stroke();
        ctx.setLineDash([]);

        /* Link Broken Badge at midpoint */
        var mid = quadBezierPoint(p.direct[0], p.direct[1], p.direct[2], 0.5);
        var tagW = g.compact ? 74 : 96;
        var tagH = 20;
        roundRectPath(ctx, mid.x - tagW / 2, mid.y - tagH / 2, tagW, tagH, 999);
        ctx.fillStyle = palette.bgSurface;
        ctx.fill();
        ctx.strokeStyle = palette.danger;
        ctx.lineWidth = 1.2;
        ctx.stroke();

        ctx.font = '600 9.5px ' + palette.fontMono;
        ctx.fillStyle = palette.danger;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(g.compact ? '\u2715 OFFLINE' : '\u2715 WIFI OUTAGE', mid.x, mid.y + 0.5);
      }
      ctx.restore();

      /* 2. Offline Route: ESP8266 -> SPIFFS */
      var spiffsRouteActive = !state.wifiOnline || state.spiffsQueue.length > 0;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(p.toSpiffs[0].x, p.toSpiffs[0].y);
      ctx.quadraticCurveTo(p.toSpiffs[1].x, p.toSpiffs[1].y, p.toSpiffs[2].x, p.toSpiffs[2].y);
      ctx.strokeStyle = !state.wifiOnline ? palette.gold : palette.border;
      ctx.lineWidth = !state.wifiOnline ? 2.2 : 1.4;
      if (!state.wifiOnline) {
        ctx.setLineDash([5, 5]);
        ctx.lineDashOffset = -state.wavePhase * 8;
      }
      ctx.stroke();
      ctx.setLineDash([]);
      drawArrowHead(p.toSpiffs[1], p.toSpiffs[2], !state.wifiOnline ? palette.gold : palette.textMuted, 6.5);
      ctx.restore();

      /* 3. Drain Route: SPIFFS -> MQTT Cloud */
      var drainingActive = state.wifiOnline && (state.isDraining || state.spiffsQueue.length > 0);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(p.drain[0].x, p.drain[0].y);
      ctx.quadraticCurveTo(p.drain[1].x, p.drain[1].y, p.drain[2].x, p.drain[2].y);
      ctx.strokeStyle = drainingActive ? palette.accent : (spiffsRouteActive ? palette.borderStrong : palette.border);
      ctx.lineWidth = drainingActive ? 2.4 : 1.4;
      if (drainingActive) {
        ctx.setLineDash([5, 5]);
        ctx.lineDashOffset = -state.wavePhase * 12;
      }
      ctx.stroke();
      ctx.setLineDash([]);
      drawArrowHead(p.drain[1], p.drain[2], drainingActive ? palette.accent : palette.textMuted, 6.5);
      ctx.restore();
    }

    function drawNodeCard(box, title, sub1, sub2, accentColor, pulseVal, statusDotColor) {
      ctx.save();
      roundRectPath(ctx, box.x, box.y, box.w, box.h, 11);
      ctx.fillStyle = palette.bgSurface;
      ctx.fill();

      ctx.strokeStyle = pulseVal > 0.08 ? accentColor : palette.borderStrong;
      ctx.lineWidth = pulseVal > 0.08 ? 1.8 : 1.1;
      if (pulseVal > 0.08 && !palette.isLight) {
        ctx.shadowColor = accentColor;
        ctx.shadowBlur = 12 * pulseVal;
      }
      ctx.stroke();
      ctx.shadowBlur = 0;

      /* Top accent strip */
      ctx.fillStyle = accentColor;
      ctx.beginPath();
      ctx.arc(box.x + 13, box.y + 16, 3.6, 0, Math.PI * 2);
      ctx.fillStyle = statusDotColor || accentColor;
      ctx.fill();

      /* Title */
      ctx.font = '700 ' + (box.w < 120 ? '10.5px ' : '12px ') + palette.fontDisplay;
      ctx.fillStyle = palette.textPrimary;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(title, box.x + 22, box.y + 16);

      /* Sublines */
      ctx.font = '500 ' + (box.w < 120 ? '9px ' : '10px ') + palette.fontMono;
      ctx.fillStyle = palette.textSecondary;
      ctx.fillText(sub1, box.x + 10, box.y + box.h * 0.54);

      ctx.font = '400 ' + (box.w < 120 ? '8.5px ' : '9.5px ') + palette.fontMono;
      ctx.fillStyle = palette.textMuted;
      ctx.fillText(sub2, box.x + 10, box.y + box.h * 0.78);
      ctx.restore();
    }

    function drawSpiffsNode(g) {
      var box = g.spiffs;
      var qLen = state.spiffsQueue.length;
      var activeColor = qLen > 0 ? palette.gold : palette.accent;

      ctx.save();
      roundRectPath(ctx, box.x, box.y, box.w, box.h, 11);
      ctx.fillStyle = palette.bgSurface;
      ctx.fill();
      ctx.strokeStyle = qLen > 0 ? palette.goldBorder : (state.spiffsPulse > 0.1 ? palette.accent : palette.borderStrong);
      ctx.lineWidth = qLen > 0 ? 1.6 : 1.1;
      if (state.spiffsPulse > 0.1 && !palette.isLight) {
        ctx.shadowColor = activeColor;
        ctx.shadowBlur = 12 * state.spiffsPulse;
      }
      ctx.stroke();
      ctx.shadowBlur = 0;

      /* Ring-Buffer Circular Gauge on left half of SPIFFS card */
      var rOuter = g.compact ? 22 : 28;
      var rInner = g.compact ? 14 : 18;
      var ringCx = box.x + (g.compact ? 36 : 42);
      var ringCy = box.y + box.h * 0.52;
      var slots = FW.SPIFFS_RING_SLOTS;
      var filledSlots = Math.min(slots, qLen);

      for (var i = 0; i < slots; i++) {
        var a0 = -Math.PI / 2 + (i / slots) * Math.PI * 2 + 0.04;
        var a1 = -Math.PI / 2 + ((i + 1) / slots) * Math.PI * 2 - 0.04;
        ctx.beginPath();
        ctx.arc(ringCx, ringCy, (rOuter + rInner) / 2, a0, a1);
        ctx.lineWidth = rOuter - rInner;
        ctx.strokeStyle = i < filledSlots
          ? (state.isDraining ? palette.accent : palette.gold)
          : palette.gridLine;
        ctx.stroke();
      }

      /* Count inside ring */
      ctx.font = '700 ' + (g.compact ? '11px ' : '13px ') + palette.fontMono;
      ctx.fillStyle = qLen > 0 ? (state.isDraining ? palette.accent : palette.gold) : palette.textMuted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(qLen), ringCx, ringCy + 0.5);

      /* Right text block inside SPIFFS card */
      var textX = ringCx + rOuter + (g.compact ? 8 : 12);
      ctx.textAlign = 'left';
      ctx.font = '700 ' + (g.compact ? '10px ' : '11.5px ') + palette.fontDisplay;
      ctx.fillStyle = palette.textPrimary;
      ctx.fillText(g.compact ? 'SPIFFS Ring' : 'SPIFFS Ring Buffer', textX, box.y + 22);

      ctx.font = '500 ' + (g.compact ? '8.5px ' : '9.5px ') + palette.fontMono;
      ctx.fillStyle = palette.textSecondary;
      ctx.fillText('data_store.c', textX, box.y + box.h * 0.50);

      ctx.font = '500 ' + (g.compact ? '8.5px ' : '9.5px ') + palette.fontMono;
      ctx.fillStyle = qLen > 0 ? (state.isDraining ? palette.accent : palette.gold) : palette.textMuted;
      var statusLabel = state.isDraining
        ? 'DRAINING FIFO...'
        : qLen > 0
          ? 'HOLDING ' + (qLen * FW.RECORD_BYTES) + 'B'
          : 'STANDBY (0B)';
      ctx.fillText(statusLabel, textX, box.y + box.h * 0.74);

      ctx.restore();
    }

    function drawPackets(g) {
      for (var i = 0; i < state.inFlightPackets.length; i++) {
        var pkt = state.inFlightPackets[i];
        var pts = pkt.route === 'direct'
          ? g.paths.direct
          : pkt.route === 'to-spiffs'
            ? g.paths.toSpiffs
            : g.paths.drain;

        var pos = quadBezierPoint(pts[0], pts[1], pts[2], pkt.t);
        var color = pkt.route === 'to-spiffs' ? palette.gold : palette.accent;
        var count = pkt.records.length;

        ctx.save();
        /* Soft trailing tail */
        var tailT = Math.max(0, pkt.t - 0.11);
        var tailPos = quadBezierPoint(pts[0], pts[1], pts[2], tailT);
        var grad = ctx.createLinearGradient(tailPos.x, tailPos.y, pos.x, pos.y);
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(1, color);
        ctx.strokeStyle = grad;
        ctx.lineWidth = count > 1 ? 4 : 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(tailPos.x, tailPos.y);
        ctx.lineTo(pos.x, pos.y);
        ctx.stroke();

        /* Packet core pill/dot */
        ctx.fillStyle = color;
        if (!palette.isLight) {
          ctx.shadowColor = color;
          ctx.shadowBlur = 10;
        }
        if (count > 1) {
          roundRectPath(ctx, pos.x - 13, pos.y - 8, 26, 16, 8);
          ctx.fill();
          ctx.shadowBlur = 0;
          ctx.font = '700 9px ' + palette.fontMono;
          ctx.fillStyle = palette.isLight ? '#ffffff' : '#042f2e';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('×' + count, pos.x, pos.y + 0.5);
        } else {
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, 5.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    function drawScene() {
      if (cssW < 10 || cssH < 10) return;
      ctx.clearRect(0, 0, cssW, cssH);

      /* Subtle base background */
      ctx.fillStyle = palette.bgBase;
      ctx.fillRect(0, 0, cssW, cssH);

      var g = computePipelineGeometry(cssW, cssH);

      /* Top: AC Current Waveform Oscilloscope */
      drawWaveformScope(g);

      /* Bottom: 3-Stage Animated Pipeline */
      drawPipelineLinks(g);

      drawNodeCard(
        g.esp,
        g.compact ? 'ESP8266 ADC' : 'ESP8266 ADC Node',
        g.compact ? 'sct013.c' : 'sct013.c \u00B7 ' + formatFixed2(state.liveRmsAmps) + 'A',
        g.compact ? '\u0394I\u22650.5A' : 'Deadband 0.5A \u00B7 3.82V',
        palette.accent,
        state.espPulse,
        palette.accent
      );

      drawSpiffsNode(g);

      drawNodeCard(
        g.cloud,
        g.compact ? 'MQTT Cloud' : 'MQTT Broker / Cloud',
        g.compact ? 'Mosquitto' : 'mqtt_telemetry.c',
        g.compact ? 'InfluxDB v2' : 'Mosquitto \u2192 InfluxDB',
        state.wifiOnline ? palette.accent : palette.danger,
        state.cloudPulse,
        state.wifiOnline ? palette.accent : palette.danger
      );

      /* Animated Data Packets */
      drawPackets(g);
    }

    /* Main Animation & Simulation Loop */
    function tick(now) {
      if (!state.inVisibleViewport) {
        state.rafId = null;
        return;
      }

      var dt = Math.min(0.06, Math.max(0.001, (now - state.lastFrameTime) / 1000));
      state.lastFrameTime = now;

      /* Advance AC waveform phase & gentle ambient jitter */
      state.wavePhase += dt * 7.2;

      if (state.surgeAmps > 0.01) {
        state.surgeAmps *= Math.exp(-dt * 1.15);
        if (state.surgeAmps < 0.05) state.surgeAmps = 0;
      }

      var ambientRipple = Math.sin(now * 0.0021) * 0.09 + Math.cos(now * 0.0053) * 0.05;
      state.liveRmsAmps = Math.max(0.2, state.baseLoadAmps + state.surgeAmps + ambientRipple);

      /* Decay visual pulses & MCU radio/flash duty timers */
      state.triggerFlash = Math.max(0, state.triggerFlash - dt * 2.2);
      state.espPulse = Math.max(0, state.espPulse - dt * 2.4);
      state.spiffsPulse = Math.max(0, state.spiffsPulse - dt * 2.0);
      state.cloudPulse = Math.max(0, state.cloudPulse - dt * 2.0);
      var hadBurst = state.txBurstSec > 0 || state.flashBurstSec > 0;
      state.txBurstSec = Math.max(0, state.txBurstSec - dt);
      state.flashBurstSec = Math.max(0, state.flashBurstSec - dt);
      if (hadBurst && state.txBurstSec === 0 && state.flashBurstSec === 0) {
        updateControlsAndBadges();
      }

      /* Fast ADC deadband poll (tracks saved wakeups when delta < 0.50A) */
      state.adcPollElapsed += dt;
      if (state.adcPollElapsed >= 0.45) {
        state.adcPollElapsed = 0;
        if (state.lastRecordedAmps >= 0 && Math.abs(state.liveRmsAmps - state.lastRecordedAmps) < FW.DEADBAND_AMPS) {
          state.deadbandSkipped += 1;
          updateControlsAndBadges();
        }
      }

      /* Periodic sampling (simulating Heartbeat / Deadband check) */
      state.lastSampleElapsed += dt;
      var period = state.wifiOnline ? state.samplePeriodSec : 1.15;
      if (state.lastSampleElapsed >= period) {
        state.lastSampleElapsed = 0;
        var delta = Math.abs(state.liveRmsAmps - state.lastRecordedAmps);
        var reason = delta >= FW.DEADBAND_AMPS ? 'DEADBAND' : 'HEARTBEAT';
        captureMeasurement(reason);
      }

      /* Drain timer when reconnected with queued SPIFFS records (500ms batch cadence) */
      if (state.wifiOnline && state.spiffsQueue.length > 0) {
        state.isDraining = true;
        state.drainTimerSec -= dt;
        if (state.drainTimerSec <= 0) {
          state.drainTimerSec = 0.55; /* Matches vTaskDelay(pdMS_TO_TICKS(500)) */
          drainNextSpiffsBatch();
        }
      }

      /* Advance in-flight packets (update array before dispatching arrivals) */
      var remaining = [];
      var arrived = [];
      for (var i = 0; i < state.inFlightPackets.length; i++) {
        var pkt = state.inFlightPackets[i];
        pkt.t += dt * pkt.speed;
        if (pkt.t >= 1.0) {
          arrived.push(pkt);
        } else {
          remaining.push(pkt);
        }
      }
      state.inFlightPackets = remaining;

      for (var a = 0; a < arrived.length; a++) {
        var done = arrived[a];
        if (done.route === 'to-spiffs') {
          for (var r = 0; r < done.records.length; r++) {
            commitToSpiffs(done.records[r]);
          }
        } else if (done.route === 'direct') {
          publishBatchToCloud(done.records, false);
        } else if (done.route === 'drain') {
          publishBatchToCloud(done.records, true);
        }
      }

      /* Keep RMS / Power KPIs smoothly live */
      kpiRms.textContent = formatFixed2(state.liveRmsAmps) + ' A';
      var va = state.liveRmsAmps * FW.GRID_VOLTAGE_RMS;
      kpiPower.textContent = va >= 1000 ? (va / 1000).toFixed(2) + ' kVA' : Math.round(va) + ' VA';
      kpiRealW.textContent = '220V \u00B7 PF 0.95 (' + Math.round(va * FW.POWER_FACTOR) + ' W)';

      drawScene();
      state.rafId = requestAnimationFrame(tick);
    }

    /* Cleanup hook if remounted */
    container._iotCleanup = function () {
      if (state.rafId) cancelAnimationFrame(state.rafId);
      resizeObs.disconnect();
      themeObs.disconnect();
      ioObs.disconnect();
    };

    /* Initialize */
    resizeCanvas();
    bootSequence();
    state.lastFrameTime = performance.now();
    state.rafId = requestAnimationFrame(tick);
  }

  window.PortfolioDemos.mountIotTelemetry = mountIotTelemetry;
})();
