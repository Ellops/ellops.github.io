/**
 * TGW2 Bidirectional Control Plane & Ed25519 Signed A/B OTA Exhibition
 * Grounded in Ellops/tgw-control-ota (tgw2-proto, tgw-ota-core, tgw-hub, tgw-ota-cli)
 *
 * Exports: window.PortfolioDemos.mountTgwControlOta(container)
 */
(function () {
  'use strict';

  window.PortfolioDemos = window.PortfolioDemos || {};

  var STYLE_ID = 'tgw-ota-sim-styles';
  var REPO_URL = 'https://github.com/Ellops/tgw-control-ota';

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = [
      '.ota-root{display:flex;flex-direction:column;gap:14px;color:var(--text-primary,#f1f5f9);font-family:var(--font-sans,system-ui,sans-serif);}',
      '.ota-topbar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;padding:12px 14px;border-radius:12px;background:var(--bg-alt,#0d131b);border:1px solid var(--border,rgba(148,163,184,.16));}',
      '.ota-kicker{display:inline-flex;align-items:center;gap:7px;font-family:var(--font-mono,monospace);font-size:.7rem;letter-spacing:.06em;text-transform:uppercase;color:var(--accent,#2dd4bf);}',
      '.ota-dot{width:7px;height:7px;border-radius:50%;background:var(--accent,#2dd4bf);box-shadow:0 0 0 4px var(--accent-soft,rgba(45,212,191,.15));}',
      '.ota-title{font-family:var(--font-display,sans-serif);font-size:1.05rem;font-weight:700;margin-top:2px;}',
      '.ota-kpis{display:flex;flex-wrap:wrap;align-items:center;gap:7px;}',
      '.ota-pill{font-family:var(--font-mono,monospace);font-size:.72rem;padding:4px 9px;border-radius:999px;background:var(--bg-surface,#121a24);border:1px solid var(--border,rgba(148,163,184,.16));color:var(--text-secondary,#cbd5e1);}',
      '.ota-pill strong{color:var(--text-primary,#f1f5f9);}',
      '.ota-pill--accent{color:var(--accent,#2dd4bf);background:var(--accent-soft,rgba(45,212,191,.12));border-color:var(--accent-border,rgba(45,212,191,.32));}',
      '.ota-pill--gold{color:var(--gold,#f59e0b);background:var(--gold-soft,rgba(245,158,11,.12));border-color:var(--gold-border,rgba(245,158,11,.35));}',
      '.ota-link{font-family:var(--font-mono,monospace);font-size:.73rem;color:var(--accent,#2dd4bf);text-decoration:none;padding:4px 9px;border-radius:999px;border:1px solid var(--accent-border,rgba(45,212,191,.32));}',
      '.ota-link:hover{background:var(--accent-soft,rgba(45,212,191,.12));}',
      '.ota-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;}',
      '.ota-card{display:flex;flex-direction:column;gap:12px;padding:14px;border-radius:12px;background:var(--bg-alt,#0d131b);border:1px solid var(--border,rgba(148,163,184,.16));}',
      '.ota-card-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;}',
      '.ota-card-head h4{margin:0;font-family:var(--font-display,sans-serif);font-size:.96rem;font-weight:700;}',
      '.ota-sub{font-family:var(--font-mono,monospace);font-size:.7rem;color:var(--text-muted,#94a3b8);}',
      '.ota-sliders{display:grid;gap:10px;padding:10px 12px;border-radius:10px;background:var(--bg-surface,#121a24);border:1px solid var(--border,rgba(148,163,184,.14));}',
      '.ota-slider-row{display:grid;grid-template-columns:1fr auto;gap:6px 10px;align-items:center;}',
      '.ota-slider-row label{font-family:var(--font-mono,monospace);font-size:.74rem;color:var(--text-secondary,#cbd5e1);}',
      '.ota-slider-row span{font-family:var(--font-mono,monospace);font-size:.76rem;font-weight:600;color:var(--accent,#2dd4bf);}',
      '.ota-slider-row input[type=range]{grid-column:1 / -1;width:100%;accent-color:var(--accent,#2dd4bf);cursor:pointer;}',
      '.ota-relay-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 11px;border-radius:9px;background:var(--bg-surface,#121a24);border:1px solid var(--border,rgba(148,163,184,.14));font-family:var(--font-mono,monospace);font-size:.74rem;}',
      '.ota-state{padding:2px 8px;border-radius:999px;font-weight:600;font-size:.7rem;}',
      '.ota-state--on{background:var(--accent-soft,rgba(45,212,191,.14));color:var(--accent,#2dd4bf);border:1px solid var(--accent-border,rgba(45,212,191,.35));}',
      '.ota-state--off{background:rgba(248,113,113,.12);color:#f87171;border:1px solid rgba(248,113,113,.32);}',
      '.ota-state--warn{background:var(--gold-soft,rgba(245,158,11,.14));color:var(--gold,#f59e0b);border:1px solid var(--gold-border,rgba(245,158,11,.35));}',
      '.ota-btn-row{display:flex;flex-wrap:wrap;gap:7px;}',
      '.ota-btn{font-family:var(--font-mono,monospace);font-size:.72rem;padding:6px 10px;border-radius:8px;border:1px solid var(--border,rgba(148,163,184,.22));background:var(--bg-surface,#121a24);color:var(--text-primary,#f1f5f9);cursor:pointer;transition:border-color .15s,background .15s,opacity .15s;}',
      '.ota-btn:hover:not(:disabled){border-color:var(--accent-border,rgba(45,212,191,.45));background:var(--bg-surface-hover,#192432);}',
      '.ota-btn:disabled{opacity:.42;cursor:not-allowed;}',
      '.ota-btn--primary{background:var(--accent-soft,rgba(45,212,191,.16));border-color:var(--accent-border,rgba(45,212,191,.42));color:var(--accent,#2dd4bf);}',
      '.ota-btn--danger{border-color:rgba(248,113,113,.35);color:#fca5a5;}',
      '.ota-btn--gold{border-color:var(--gold-border,rgba(245,158,11,.38));color:var(--gold,#f59e0b);}',
      '.ota-hmac-box,.ota-ha-box{margin:0;padding:9px 11px;border-radius:9px;background:var(--bg-surface,#121a24);border:1px solid var(--border,rgba(148,163,184,.14));font-family:var(--font-mono,monospace);font-size:.7rem;line-height:1.5;color:var(--text-secondary,#cbd5e1);overflow-x:auto;white-space:pre-wrap;word-break:break-all;}',
      '.ota-slots{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;}',
      '.ota-slot{padding:11px;border-radius:10px;background:var(--bg-surface,#121a24);border:1px solid var(--border,rgba(148,163,184,.16));display:flex;flex-direction:column;gap:6px;transition:border-color .2s;}',
      '.ota-slot.is-active{border-color:var(--accent-border,rgba(45,212,191,.5));box-shadow:inset 0 0 0 1px var(--accent-soft,rgba(45,212,191,.2));}',
      '.ota-slot.is-trial{border-color:var(--gold-border,rgba(245,158,11,.55));}',
      '.ota-slot-top{display:flex;align-items:center;justify-content:space-between;gap:6px;}',
      '.ota-slot-name{font-family:var(--font-display,sans-serif);font-weight:700;font-size:.86rem;}',
      '.ota-slot-ver{font-family:var(--font-mono,monospace);font-size:.76rem;color:var(--text-primary,#f1f5f9);}',
      '.ota-slot-hash{font-family:var(--font-mono,monospace);font-size:.68rem;color:var(--text-muted,#94a3b8);}',
      '.ota-progress-wrap{display:flex;flex-direction:column;gap:4px;}',
      '.ota-progress-track{height:8px;border-radius:999px;background:var(--bg-surface,#121a24);border:1px solid var(--border,rgba(148,163,184,.15));overflow:hidden;}',
      '.ota-progress-bar{height:100%;width:0%;background:linear-gradient(90deg,var(--accent,#2dd4bf),#38bdf8);transition:width .15s linear;}',
      '.ota-domain{font-family:var(--font-mono,monospace);font-size:.69rem;color:var(--text-muted,#94a3b8);}',
      '.ota-log-card{padding:12px 14px;border-radius:12px;background:var(--bg-alt,#0d131b);border:1px solid var(--border,rgba(148,163,184,.16));display:flex;flex-direction:column;gap:8px;}',
      '.ota-log{max-height:170px;overflow-y:auto;display:flex;flex-direction:column;gap:5px;font-family:var(--font-mono,monospace);font-size:.72rem;}',
      '.ota-log-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:5px 8px;border-radius:7px;background:var(--bg-surface,#121a24);border:1px solid var(--border,rgba(148,163,184,.1));}',
      '.ota-log-time{color:var(--text-muted,#94a3b8);}',
      '.ota-log-op{color:var(--accent,#2dd4bf);font-weight:600;}',
      '.ota-log-msg{color:var(--text-secondary,#cbd5e1);flex:1;min-width:180px;}',
      '[data-theme="light"] .ota-btn--danger{color:#b91c1c;border-color:rgba(220,38,38,.4);}',
      '[data-theme="light"] .ota-state--off{color:#b91c1c;border-color:rgba(220,38,38,.36);background:rgba(220,38,38,.09);}',
      '@media (max-width:860px){.ota-grid,.ota-slots{grid-template-columns:1fr;}}'
    ].join('\n');
    document.head.appendChild(style);
  }

  function formatVersion(code) {
    var maj = Math.floor(code / 100);
    var min = Math.floor((code % 100) / 10);
    var pat = code % 10;
    return 'v' + maj + '.' + min + '.' + pat + ' (' + code + ')';
  }

  function deterministicTag(seedText) {
    var h1 = 0x811c9dc5;
    var h2 = 0x9e3779b9;
    for (var i = 0; i < seedText.length; i++) {
      var c = seedText.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
      h2 = Math.imul(h2 ^ (c + i), 0x85ebca6b) >>> 0;
    }
    var a = h1.toString(16).padStart(8, '0');
    var b = h2.toString(16).padStart(8, '0');
    var c2 = ((h1 ^ h2) >>> 0).toString(16).padStart(8, '0');
    var d = ((h1 + h2) >>> 0).toString(16).padStart(8, '0');
    return a + b + c2 + d;
  }

  function mountTgwControlOta(container) {
    if (!container) return;
    injectStyles();

    var state = {
      tempC: 44.5,
      watts: 860,
      relay0: true,
      lastNonce: 1,
      activeSlot: 'A',
      minVersion: 200,
      pendingTrial: false,
      priorSlot: 'A',
      otaBusy: false,
      otaProgress: 0,
      showHa: false,
      slots: {
        A: { version: 200, status: 'ACTIVE · CONFIRMED', sha: 'e3b0c44298fc1c14' },
        B: { version: 190, status: 'STANDBY', sha: '9f86d081884c7d65' }
      },
      logs: []
    };

    var timerId = null;

    container.innerHTML = [
      '<div class="ota-root">',
      '  <div class="ota-topbar">',
      '    <div>',
      '      <div class="ota-kicker"><span class="ota-dot" aria-hidden="true"></span>TGW2 CONTROL PLANE &amp; #![NO_STD] ED25519 A/B OTA</div>',
      '      <div class="ota-title">Bidirectional HMAC-SHA256 Actuation &amp; Brick-Proof Slot Rollback</div>',
      '    </div>',
      '    <div class="ota-kpis">',
      '      <span class="ota-pill ota-pill--accent">Active: <strong data-ota="kpi-slot">Slot A</strong></span>',
      '      <span class="ota-pill">FW: <strong data-ota="kpi-ver">v2.0.0 (200)</strong></span>',
      '      <span class="ota-pill ota-pill--gold">Anti-Rollback Min: <strong data-ota="kpi-min">200</strong></span>',
      '      <span class="ota-pill">Last Nonce: <strong data-ota="kpi-nonce">1</strong></span>',
      '      <a class="ota-link" href="' + REPO_URL + '" target="_blank" rel="noopener noreferrer">Ellops/tgw-control-ota &#8599;</a>',
      '    </div>',
      '  </div>',

      '  <div class="ota-grid">',
      '    <section class="ota-card" aria-label="TGW2 TLV Telemetry and CommandGuard Bench">',
      '      <div class="ota-card-head">',
      '        <h4>1. TGW2 TLV Telemetry &amp; CommandGuard</h4>',
      '        <span class="ota-sub">tgw2-proto · RFC 2104 HMAC-SHA256</span>',
      '      </div>',
      '      <div class="ota-sliders">',
      '        <div class="ota-slider-row">',
      '          <label for="ota-temp-slider">CH_TEMPERATURE_C (0x01) &mdash; RulesEngine trips &gt; 75.0 &deg;C</label>',
      '          <span data-ota="temp-val">44.5 &deg;C</span>',
      '          <input id="ota-temp-slider" type="range" min="20" max="95" step="0.5" value="44.5" data-ota="temp-input" />',
      '        </div>',
      '        <div class="ota-slider-row">',
      '          <label for="ota-watts-slider">CH_POWER_WATTS (0x12)</label>',
      '          <span data-ota="watts-val">860 W</span>',
      '          <input id="ota-watts-slider" type="range" min="0" max="3200" step="20" value="860" data-ota="watts-input" />',
      '        </div>',
      '      </div>',
      '      <div class="ota-relay-bar">',
      '        <span>CH_RELAY_0 (0x10) Actuator State</span>',
      '        <span class="ota-state ota-state--on" data-ota="relay-badge">ENERGIZED (ON)</span>',
      '      </div>',
      '      <div class="ota-btn-row">',
      '        <button type="button" class="ota-btn ota-btn--primary" data-ota="send-tlv">Send TLV Frame (0x05)</button>',
      '        <button type="button" class="ota-btn" data-ota="cmd-valid">Valid Signed Cmd (Toggle Relay)</button>',
      '        <button type="button" class="ota-btn ota-btn--danger" data-ota="cmd-replay">Replay Attack (Old Nonce)</button>',
      '        <button type="button" class="ota-btn ota-btn--danger" data-ota="cmd-tamper">Tamper 1 Bit (Bad MAC)</button>',
      '        <button type="button" class="ota-btn" data-ota="toggle-ha">HA Discovery JSON</button>',
      '      </div>',
      '      <pre class="ota-hmac-box" data-ota="hmac-box"></pre>',
      '      <pre class="ota-ha-box" data-ota="ha-box" hidden></pre>',
      '    </section>',

      '    <section class="ota-card" aria-label="Ed25519 Signed A/B Flash OTA Engine">',
      '      <div class="ota-card-head">',
      '        <h4>2. #![no_std] Ed25519 A/B Flash OTA</h4>',
      '        <span class="ota-sub">tgw-ota-core · Slot A &lt;-&gt; Slot B</span>',
      '      </div>',
      '      <div class="ota-slots">',
      '        <div class="ota-slot is-active" data-ota="slot-a">',
      '          <div class="ota-slot-top"><span class="ota-slot-name">FLASH SLOT A</span><span class="ota-state ota-state--on" data-ota="slot-a-state">ACTIVE · CONFIRMED</span></div>',
      '          <div class="ota-slot-ver" data-ota="slot-a-ver">v2.0.0 (200)</div>',
      '          <div class="ota-slot-hash" data-ota="slot-a-sha">sha256: e3b0c44298fc1c14...</div>',
      '        </div>',
      '        <div class="ota-slot" data-ota="slot-b">',
      '          <div class="ota-slot-top"><span class="ota-slot-name">FLASH SLOT B</span><span class="ota-state ota-state--off" data-ota="slot-b-state">STANDBY</span></div>',
      '          <div class="ota-slot-ver" data-ota="slot-b-ver">v1.9.0 (190)</div>',
      '          <div class="ota-slot-hash" data-ota="slot-b-sha">sha256: 9f86d081884c7d65...</div>',
      '        </div>',
      '      </div>',
      '      <div class="ota-progress-wrap">',
      '        <div class="ota-card-head"><span class="ota-sub" data-ota="ota-status-label">Idle &mdash; Ready for 0x07 OtaOffer</span><span class="ota-sub" data-ota="ota-pct">0 / 8 chunks</span></div>',
      '        <div class="ota-progress-track"><div class="ota-progress-bar" data-ota="ota-bar"></div></div>',
      '        <div class="ota-domain">Domain: b"TGW-OTA-V1" || manifest &middot; hw_rev=0x0001 &middot; forbid(unsafe_code)</div>',
      '      </div>',
      '      <div class="ota-btn-row">',
      '        <button type="button" class="ota-btn ota-btn--primary" data-ota="ota-deploy">Deploy Signed OTA</button>',
      '        <button type="button" class="ota-btn ota-btn--gold" data-ota="ota-confirm" disabled>Confirm Healthy Boot</button>',
      '        <button type="button" class="ota-btn ota-btn--danger" data-ota="ota-crash" disabled>Simulate Watchdog Crash</button>',
      '        <button type="button" class="ota-btn ota-btn--danger" data-ota="ota-forged">Forged Ed25519 Sig</button>',
      '        <button type="button" class="ota-btn ota-btn--danger" data-ota="ota-downgrade">Downgrade Attack (v1.0.0)</button>',
      '      </div>',
      '    </section>',
      '  </div>',

      '  <section class="ota-log-card" aria-label="TGW2 Protocol Trace Log">',
      '    <div class="ota-card-head">',
      '      <h4>TGW2 Wire &amp; Security Event Trace</h4>',
      '      <span class="ota-sub">0x05 TlvTelemetry &middot; 0x06 Command &middot; 0x07 OtaOffer &middot; 0x08 OtaChunk &middot; 0x09 OtaStatus</span>',
      '    </div>',
      '    <div class="ota-log" data-ota="log"></div>',
      '  </section>',
      '</div>'
    ].join('\n');

    var q = function (sel) { return container.querySelector('[data-ota="' + sel + '"]'); };
    var elKpiSlot = q('kpi-slot');
    var elKpiVer = q('kpi-ver');
    var elKpiMin = q('kpi-min');
    var elKpiNonce = q('kpi-nonce');
    var elTempInput = q('temp-input');
    var elWattsInput = q('watts-input');
    var elTempVal = q('temp-val');
    var elWattsVal = q('watts-val');
    var elRelayBadge = q('relay-badge');
    var elHmacBox = q('hmac-box');
    var elHaBox = q('ha-box');
    var elSlotA = q('slot-a');
    var elSlotB = q('slot-b');
    var elSlotAState = q('slot-a-state');
    var elSlotBState = q('slot-b-state');
    var elSlotAVer = q('slot-a-ver');
    var elSlotBVer = q('slot-b-ver');
    var elSlotASha = q('slot-a-sha');
    var elSlotBSha = q('slot-b-sha');
    var elOtaLabel = q('ota-status-label');
    var elOtaPct = q('ota-pct');
    var elOtaBar = q('ota-bar');
    var elLog = q('log');

    var btnDeploy = q('ota-deploy');
    var btnConfirm = q('ota-confirm');
    var btnCrash = q('ota-crash');
    var btnForged = q('ota-forged');
    var btnDowngrade = q('ota-downgrade');

    function addLog(opcode, statusText, kind, detail) {
      var now = new Date();
      var ts = now.toTimeString().slice(0, 8);
      state.logs.unshift({ ts: ts, opcode: opcode, statusText: statusText, kind: kind, detail: detail });
      if (state.logs.length > 18) state.logs.length = 18;
      renderLogs();
    }

    function renderLogs() {
      elLog.innerHTML = '';
      state.logs.forEach(function (entry) {
        var row = document.createElement('div');
        row.className = 'ota-log-row';
        var badgeCls = entry.kind === 'ok' ? 'ota-state--on' : entry.kind === 'warn' ? 'ota-state--warn' : 'ota-state--off';
        row.innerHTML =
          '<span class="ota-log-time">' + entry.ts + '</span>' +
          '<span class="ota-log-op">' + entry.opcode + '</span>' +
          '<span class="ota-state ' + badgeCls + '">' + entry.statusText + '</span>' +
          '<span class="ota-log-msg">' + entry.detail + '</span>';
        elLog.appendChild(row);
      });
    }

    function updateHaDiscovery() {
      var activeVer = state.slots[state.activeSlot].version;
      elHaBox.textContent = JSON.stringify({
        name: 'TGW2 Relay 0 (0x32000001)',
        unique_id: 'tgw2_32000001_relay0',
        command_topic: 'tgw2/32000001/cmd/relay0',
        state_topic: 'tgw2/32000001/tlv',
        value_template: '{{ value_json.relay_0 }}',
        device: {
          identifiers: ['0x32000001'],
          model: 'ESP32-C3 TGW2 Node',
          sw_version: formatVersion(activeVer)
        }
      }, null, 2);
    }

    function renderSlot(elCard, elState, elVer, elSha, slotKey) {
      var s = state.slots[slotKey];
      var isActive = state.activeSlot === slotKey;
      elCard.classList.toggle('is-active', isActive && !state.pendingTrial);
      elCard.classList.toggle('is-trial', isActive && state.pendingTrial);
      elState.textContent = s.status;
      elState.className = 'ota-state ' + (
        s.status.indexOf('TRIAL') !== -1 || s.status.indexOf('FLASHING') !== -1 || s.status.indexOf('ERASING') !== -1
          ? 'ota-state--warn'
          : isActive ? 'ota-state--on' : 'ota-state--off'
      );
      elVer.textContent = formatVersion(s.version);
      elSha.textContent = 'sha256: ' + s.sha + '...';
    }

    function render() {
      var activeVer = state.slots[state.activeSlot].version;
      elKpiSlot.textContent = 'Slot ' + state.activeSlot;
      elKpiVer.textContent = formatVersion(activeVer);
      elKpiMin.textContent = String(state.minVersion);
      elKpiNonce.textContent = String(state.lastNonce);

      elTempVal.textContent = state.tempC.toFixed(1) + ' \u00B0C' + (state.tempC > 75.0 ? ' \u00B7 TRIP >75\u00B0C' : '');
      elWattsVal.textContent = state.watts + ' W';

      elRelayBadge.textContent = state.relay0 ? 'ENERGIZED (ON)' : 'TRIPPED (OFF)';
      elRelayBadge.className = 'ota-state ' + (state.relay0 ? 'ota-state--on' : 'ota-state--off');

      renderSlot(elSlotA, elSlotAState, elSlotAVer, elSlotASha, 'A');
      renderSlot(elSlotB, elSlotBState, elSlotBVer, elSlotBSha, 'B');

      btnDeploy.disabled = state.otaBusy || state.pendingTrial;
      btnForged.disabled = state.otaBusy || state.pendingTrial;
      btnDowngrade.disabled = state.otaBusy || state.pendingTrial;
      btnConfirm.disabled = !state.pendingTrial || state.otaBusy;
      btnCrash.disabled = !state.pendingTrial || state.otaBusy;

      elHaBox.hidden = !state.showHa;
      if (state.showHa) updateHaDiscovery();
    }

    function setHmacPreview(nonce, actionText, tagHex, verdict) {
      elHmacBox.textContent =
        'CommandPayload { uid: 0x32000001, nonce: ' + nonce + ', ch: 0x10 (RELAY_0), val: ' + actionText + ' }\n' +
        'HMAC-SHA256 tag: ' + tagHex + '\n' +
        'CommandGuard::verify() -> ' + verdict;
    }

    elTempInput.addEventListener('input', function () {
      state.tempC = parseFloat(elTempInput.value);
      render();
    });

    elWattsInput.addEventListener('input', function () {
      state.watts = parseInt(elWattsInput.value, 10);
      render();
    });

    q('send-tlv').addEventListener('click', function () {
      addLog('0x05 TlvTelemetry', 'INGESTED', 'ok', 'temp=' + state.tempC.toFixed(1) + 'C, watts=' + state.watts + 'W, relay_0=' + (state.relay0 ? 1 : 0));
      if (state.tempC > 75.0 && state.relay0) {
        state.lastNonce += 1;
        state.relay0 = false;
        var tag = deterministicTag('rules-off-' + state.lastNonce);
        setHmacPreview(state.lastNonce, '0 (OFF)', tag, 'OK (ct_eq_32 == true)');
        addLog('0x06 Command', 'RULES TRIP', 'warn', 'RulesEngine (temp > 75C) dispatched signed RELAY_0=OFF, nonce=' + state.lastNonce);
        render();
      }
    });

    q('cmd-valid').addEventListener('click', function () {
      state.lastNonce += 1;
      state.relay0 = !state.relay0;
      var valStr = state.relay0 ? '1 (ON)' : '0 (OFF)';
      var tag = deterministicTag('valid-' + state.lastNonce + '-' + valStr);
      setHmacPreview(state.lastNonce, valStr, tag, 'OK (ct_eq_32 == true, nonce > ' + (state.lastNonce - 1) + ')');
      addLog('0x06 Command', 'EXECUTED', 'ok', 'CommandGuard verified nonce=' + state.lastNonce + ', RELAY_0 -> ' + valStr);
      render();
    });

    q('cmd-replay').addEventListener('click', function () {
      var staleNonce = state.lastNonce;
      var tag = deterministicTag('valid-' + staleNonce);
      setHmacPreview(staleNonce, '1 (ON)', tag, 'REJECTED (ReplayNonce: ' + staleNonce + ' <= last_seen ' + state.lastNonce + ')');
      addLog('0x06 Command', 'REJECTED', 'err', 'CommandGuard blocked ReplayNonce(' + staleNonce + ') — relay state unchanged');
    });

    q('cmd-tamper').addEventListener('click', function () {
      var nextNonce = state.lastNonce + 1;
      var good = deterministicTag('valid-' + nextNonce);
      var badChar = good[0] === 'a' ? 'b' : 'a';
      var tampered = badChar + good.slice(1);
      setHmacPreview(nextNonce, '0 (OFF)', tampered, 'REJECTED (BadMac: constant-time ct_eq_32 mismatch)');
      addLog('0x06 Command', 'REJECTED', 'err', 'CommandGuard blocked BadMac on tampered frame (nonce ' + nextNonce + ' not consumed)');
    });

    q('toggle-ha').addEventListener('click', function () {
      state.showHa = !state.showHa;
      render();
    });

    q('ota-deploy').addEventListener('click', function () {
      if (state.otaBusy || state.pendingTrial) return;
      if (timerId) {
        window.clearInterval(timerId);
        timerId = null;
      }
      state.otaBusy = true;
      var targetSlot = state.activeSlot === 'A' ? 'B' : 'A';
      var currentVer = state.slots[state.activeSlot].version;
      var nextVer = currentVer + 10;
      var nextSha = deterministicTag('fw-' + nextVer).slice(0, 16);

      state.slots[targetSlot].status = 'ERASING...';
      elOtaLabel.textContent = '0x07 OtaOffer verified (Ed25519 + anti-rollback) -> Erasing Slot ' + targetSlot;
      elOtaPct.textContent = '0 / 8 chunks';
      elOtaBar.style.width = '0%';
      addLog('0x07 OtaOffer', 'SIG OK', 'ok', 'Ed25519 verified TGW-OTA-V1 ' + formatVersion(nextVer) + ' targeting Slot ' + targetSlot);
      render();

      var chunk = 0;
      timerId = window.setInterval(function () {
        chunk += 1;
        state.slots[targetSlot].status = 'FLASHING';
        elOtaBar.style.width = Math.round((chunk / 8) * 100) + '%';
        elOtaPct.textContent = chunk + ' / 8 chunks';
        elOtaLabel.textContent = 'Streaming 0x08 OtaChunk #' + chunk + ' into Slot ' + targetSlot + '...';
        if (chunk === 1) render();
        if (chunk >= 8) {
          window.clearInterval(timerId);
          timerId = null;
          state.otaBusy = false;
          state.priorSlot = state.activeSlot;
          state.slots[state.priorSlot].status = 'STANDBY (FALLBACK)';
          state.activeSlot = targetSlot;
          state.pendingTrial = true;
          state.slots[targetSlot] = { version: nextVer, status: 'TRIAL BOOT', sha: nextSha };
          elOtaLabel.textContent = '0x09 OtaStatus(PendingTrial) — Confirm healthy boot or simulate crash';
          addLog('0x09 OtaStatus', 'TRIAL BOOT', 'warn', 'SHA-256 matched; booted Slot ' + targetSlot + ' (' + formatVersion(nextVer) + ') in PendingTrial');
          render();
        }
      }, 150);
    });

    q('ota-confirm').addEventListener('click', function () {
      if (!state.pendingTrial) return;
      state.pendingTrial = false;
      var ver = state.slots[state.activeSlot].version;
      state.slots[state.activeSlot].status = 'ACTIVE · CONFIRMED';
      state.minVersion = ver;
      elOtaLabel.textContent = '0x09 OtaStatus(Confirmed) — Anti-rollback bumped to ' + ver;
      addLog('0x09 OtaStatus', 'CONFIRMED', 'ok', 'Slot ' + state.activeSlot + ' committed; monotonic min_version=' + ver);
      render();
    });

    q('ota-crash').addEventListener('click', function () {
      if (!state.pendingTrial) return;
      var failedSlot = state.activeSlot;
      var failedVer = state.slots[failedSlot].version;
      state.pendingTrial = false;
      state.slots[failedSlot].status = 'ROLLED BACK';
      state.activeSlot = state.priorSlot;
      state.slots[state.activeSlot].status = 'ACTIVE · CONFIRMED';
      elOtaLabel.textContent = 'Watchdog expired! Rolled back Slot ' + failedSlot + ' -> Slot ' + state.activeSlot;
      elOtaBar.style.width = '0%';
      elOtaPct.textContent = 'Rollback complete';
      addLog('0x09 OtaStatus', 'ROLLBACK', 'err', 'WatchdogRollback triggered on Slot ' + failedSlot + ' (' + formatVersion(failedVer) + '); restored Slot ' + state.activeSlot);
      render();
    });

    q('ota-forged').addEventListener('click', function () {
      addLog('0x07 OtaOffer', 'REJECTED', 'err', 'OtaErrorCode::InvalidSignature — ed25519_dalek strict verify failed; flash untouched');
    });

    q('ota-downgrade').addEventListener('click', function () {
      addLog('0x07 OtaOffer', 'REJECTED', 'err', 'OtaErrorCode::RollbackRejected — offer v1.0.0 (100) <= active min_version (' + state.minVersion + ')');
    });

    setHmacPreview(1, '1 (ON)', deterministicTag('init-1'), 'IDLE (ready)');
    addLog('0x05 TlvTelemetry', 'ONLINE', 'ok', 'tgw-hub registered node 0x32000001 on Slot A (' + formatVersion(200) + ')');
    render();
  }

  window.PortfolioDemos.mountTgwControlOta = mountTgwControlOta;
})();
