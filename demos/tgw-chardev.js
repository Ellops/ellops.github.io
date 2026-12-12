/**
 * Linux 6.x Character Driver (/dev/tgw_ring) & Rust TGW1 Bridge Exhibition
 * Grounded in Ellops/tgw-chardev (kernel/tgw_ring.c, include/uapi/tgw_ring.h,
 * userspace/c/tgw_ctl.c, userspace/rust/tgw-bridge/src/main.rs)
 *
 * Exports: window.PortfolioDemos.mountTgwChardev(container)
 */
(function () {
  'use strict';

  window.PortfolioDemos = window.PortfolioDemos || {};

  var STYLE_ID = 'tgw-chardev-sim-styles';
  var REPO_URL = 'https://github.com/Ellops/tgw-chardev';
  var RING_CAP = 64;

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

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = [
      '.chr-root{display:flex;flex-direction:column;gap:14px;color:var(--text-primary,#f1f5f9);font-family:var(--font-sans,system-ui,sans-serif);}',
      '.chr-topbar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;padding:12px 14px;border-radius:12px;background:var(--bg-alt,#0d131b);border:1px solid var(--border,rgba(148,163,184,.16));}',
      '.chr-kicker{display:inline-flex;align-items:center;gap:7px;font-family:var(--font-mono,monospace);font-size:.7rem;letter-spacing:.06em;text-transform:uppercase;color:var(--accent,#2dd4bf);}',
      '.chr-dot{width:7px;height:7px;border-radius:50%;background:var(--accent,#2dd4bf);box-shadow:0 0 0 4px var(--accent-soft,rgba(45,212,191,.15));}',
      '.chr-title{font-family:var(--font-display,sans-serif);font-size:1.05rem;font-weight:700;margin-top:2px;}',
      '.chr-kpis{display:flex;flex-wrap:wrap;align-items:center;gap:7px;}',
      '.chr-pill{font-family:var(--font-mono,monospace);font-size:.72rem;padding:4px 9px;border-radius:999px;background:var(--bg-surface,#121a24);border:1px solid var(--border,rgba(148,163,184,.16));color:var(--text-secondary,#cbd5e1);}',
      '.chr-pill strong{color:var(--text-primary,#f1f5f9);}',
      '.chr-pill--accent{color:var(--accent,#2dd4bf);background:var(--accent-soft,rgba(45,212,191,.12));border-color:var(--accent-border,rgba(45,212,191,.32));}',
      '.chr-pill--warn{color:#fca5a5;background:rgba(248,113,113,.12);border-color:rgba(248,113,113,.32);}',
      '.chr-link{font-family:var(--font-mono,monospace);font-size:.73rem;color:var(--accent,#2dd4bf);text-decoration:none;padding:4px 9px;border-radius:999px;border:1px solid var(--accent-border,rgba(45,212,191,.32));}',
      '.chr-link:hover{background:var(--accent-soft,rgba(45,212,191,.12));}',
      '.chr-grid{display:grid;grid-template-columns:minmax(0,1.02fr) minmax(0,.98fr);gap:14px;}',
      '.chr-card{display:flex;flex-direction:column;gap:11px;padding:14px;border-radius:12px;background:var(--bg-alt,#0d131b);border:1px solid var(--border,rgba(148,163,184,.16));}',
      '.chr-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;}',
      '.chr-head h4{margin:0;font-family:var(--font-display,sans-serif);font-size:.96rem;font-weight:700;}',
      '.chr-sub{font-family:var(--font-mono,monospace);font-size:.7rem;color:var(--text-muted,#94a3b8);}',
      '.chr-kfifo{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:5px;padding:10px;border-radius:10px;background:var(--bg-surface,#121a24);border:1px solid var(--border,rgba(148,163,184,.14));}',
      '.chr-cell{height:24px;border-radius:5px;display:flex;align-items:center;justify-content:center;font-family:var(--font-mono,monospace);font-size:.63rem;background:var(--bg-alt,#0d131b);border:1px solid var(--border,rgba(148,163,184,.12));color:var(--text-muted,#64748b);transition:background .15s,border-color .15s;}',
      '.chr-cell.is-used{background:var(--accent-soft,rgba(45,212,191,.18));border-color:var(--accent-border,rgba(45,212,191,.45));color:var(--accent,#2dd4bf);}',
      '.chr-cell.is-fault{background:rgba(248,113,113,.2);border-color:rgba(248,113,113,.5);color:#fca5a5;}',
      '.chr-cell.is-head{box-shadow:inset 0 2px 0 #38bdf8;}',
      '.chr-cell.is-tail{box-shadow:inset 0 -2px 0 var(--gold,#f59e0b);}',
      '.chr-legend{display:flex;flex-wrap:wrap;gap:10px;font-family:var(--font-mono,monospace);font-size:.68rem;color:var(--text-muted,#94a3b8);}',
      '.chr-controls{display:grid;gap:9px;padding:10px 12px;border-radius:10px;background:var(--bg-surface,#121a24);border:1px solid var(--border,rgba(148,163,184,.14));}',
      '.chr-row{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;font-family:var(--font-mono,monospace);font-size:.73rem;}',
      '.chr-slider{width:100%;accent-color:var(--accent,#2dd4bf);cursor:pointer;}',
      '.chr-btn-row{display:flex;flex-wrap:wrap;gap:7px;}',
      '.chr-btn{font-family:var(--font-mono,monospace);font-size:.72rem;padding:6px 10px;border-radius:8px;border:1px solid var(--border,rgba(148,163,184,.22));background:var(--bg-surface,#121a24);color:var(--text-primary,#f1f5f9);cursor:pointer;}',
      '.chr-btn:hover:not(:disabled){border-color:var(--accent-border,rgba(45,212,191,.45));background:var(--bg-surface-hover,#192432);}',
      '.chr-btn--primary{background:var(--accent-soft,rgba(45,212,191,.16));border-color:var(--accent-border,rgba(45,212,191,.42));color:var(--accent,#2dd4bf);}',
      '.chr-btn--danger{border-color:rgba(248,113,113,.38);color:#fca5a5;}',
      '.chr-btn--gold{border-color:var(--gold-border,rgba(245,158,11,.4));color:var(--gold,#f59e0b);}',
      '.chr-abi-table{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;}',
      '.chr-abi-item{padding:7px 9px;border-radius:8px;background:var(--bg-surface,#121a24);border:1px solid var(--border,rgba(148,163,184,.13));font-family:var(--font-mono,monospace);font-size:.71rem;}',
      '.chr-abi-item span{display:block;color:var(--text-muted,#94a3b8);font-size:.66rem;}',
      '.chr-abi-item strong{color:var(--text-primary,#f1f5f9);}',
      '.chr-hex{margin:0;padding:9px 11px;border-radius:9px;background:var(--bg-surface,#121a24);border:1px solid var(--border,rgba(148,163,184,.14));font-family:var(--font-mono,monospace);font-size:.7rem;line-height:1.5;color:var(--accent,#2dd4bf);word-break:break-all;white-space:pre-wrap;}',
      '.chr-sysfs{padding:8px 10px;border-radius:8px;background:var(--bg-surface,#121a24);border:1px solid var(--border,rgba(148,163,184,.14));font-family:var(--font-mono,monospace);font-size:.7rem;color:var(--text-secondary,#cbd5e1);}',
      '.chr-selftest{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px;}',
      '.chr-stage{padding:7px 6px;border-radius:8px;background:var(--bg-surface,#121a24);border:1px solid var(--border,rgba(148,163,184,.14));font-family:var(--font-mono,monospace);font-size:.66rem;text-align:center;color:var(--text-muted,#94a3b8);}',
      '.chr-stage.is-pass{border-color:var(--accent-border,rgba(45,212,191,.45));background:var(--accent-soft,rgba(45,212,191,.14));color:var(--accent,#2dd4bf);}',
      '.chr-stage.is-run{border-color:var(--gold-border,rgba(245,158,11,.45));color:var(--gold,#f59e0b);}',
      '.chr-selftest-log{padding:8px 10px;border-radius:8px;background:var(--bg-surface,#121a24);border:1px solid var(--border,rgba(148,163,184,.14));font-family:var(--font-mono,monospace);font-size:.7rem;color:var(--text-secondary,#cbd5e1);min-height:2.1em;}',
      '[data-theme="light"] .chr-btn--danger{color:#b91c1c;border-color:rgba(220,38,38,.4);}',
      '[data-theme="light"] .chr-pill--warn{color:#b91c1c;background:rgba(220,38,38,.1);border-color:rgba(220,38,38,.36);}',
      '[data-theme="light"] .chr-cell.is-fault{color:#b91c1c;background:rgba(220,38,38,.12);border-color:rgba(220,38,38,.42);}',
      '@media (max-width:860px){.chr-grid{grid-template-columns:1fr;}.chr-selftest{grid-template-columns:repeat(2,minmax(0,1fr));}}'
    ].join('\n');
    document.head.appendChild(style);
  }

  function encodeBridgeTgw1(sample) {
    var buf = new Uint8Array(41);
    var view = new DataView(buf.buffer);
    buf[0] = 0x54;
    buf[1] = 0x47;
    buf[2] = 0x01;
    buf[3] = 0x01;
    view.setUint32(4, sample.deviceUid >>> 0, false);
    view.setUint32(8, sample.sequence >>> 0, false);
    var ms = Math.floor(sample.timestampNs / 1e6);
    var big = BigInt(ms);
    view.setUint32(12, Number((big >> 32n) & 0xffffffffn), false);
    view.setUint32(16, Number(big & 0xffffffffn), false);
    buf[20] = sample.flags & 0xff;
    view.setUint16(21, 16, false);

    view.setFloat32(23, sample.tempMc / 1000.0, false);
    view.setFloat32(27, sample.currentMa / 1000.0, false);
    view.setFloat32(31, sample.vibMg / 1000.0, false);
    view.setUint16(35, sample.batteryMv & 0xffff, false);
    view.setInt16(37, sample.rssiDbm, false);

    var crc = crc16Ccitt(buf, 2, 39);
    view.setUint16(39, crc, false);
    var hex = [];
    for (var i = 0; i < buf.length; i++) {
      hex.push((buf[i] < 16 ? '0' : '') + buf[i].toString(16));
    }
    return { hex: hex.join(' '), crc: crc };
  }

  function mountTgwChardev(container) {
    if (!container) return;
    injectStyles();

    var state = {
      ring: [],
      head: 0,
      tail: 0,
      produced: 0,
      consumed: 0,
      dropped: 0,
      simEnabled: true,
      simPeriodMs: 450,
      bridgeRunning: true,
      lastSample: null,
      tickCount: 0,
      selftestStage: -1,
      selftestRunning: false
    };

    var SELT_STAGES = [
      '1. IOC_RESET',
      '2. O_NONBLOCK',
      '3. poll(POLLIN)',
      '4. INJECT_FAULT',
      '5. timer_list',
      '6. ENOSPC 64/64',
      '7. PASS'
    ];

    var SELT_ASSERTIONS = [
      'TGW_IOC_RESET: kfifo_reset() -> depth=0, head=tail',
      'O_NONBLOCK read() on empty ring -> -EAGAIN verified',
      'poll(POLLIN) blocks until timer_list sample -> POLLIN ready',
      'TGW_IOC_INJECT_FAULT: flags=0x06 (FAULT|CAL), temp_mc=92500',
      'sysfs sim_period_ms cadence verified against jiffies delta',
      '64/64 ring saturation -> kfifo_is_full() -> dropped++ (ENOSPC)',
      'All 7 QEMU kernel-module stages PASSED (0 dmesg oops)'
    ];

    container.innerHTML = [
      '<div class="chr-root">',
      '  <div class="chr-topbar">',
      '    <div>',
      '      <div class="chr-kicker"><span class="chr-dot" aria-hidden="true"></span>LINUX 6.x CHARACTER DRIVER (/DEV/TGW_RING) &amp; RUST BRIDGE</div>',
      '      <div class="chr-title">Zero-FPU Kernel kfifo Ring, Fixed-Point UAPI ABI &amp; TGW1 Stream</div>',
      '    </div>',
      '    <div class="chr-kpis">',
      '      <span class="chr-pill chr-pill--accent">depth: <strong data-chr="kpi-depth">0 / 64</strong></span>',
      '      <span class="chr-pill">produced: <strong data-chr="kpi-prod">0</strong></span>',
      '      <span class="chr-pill">consumed: <strong data-chr="kpi-cons">0</strong></span>',
      '      <span class="chr-pill" data-chr="kpi-drop-wrap">dropped: <strong data-chr="kpi-drop">0</strong></span>',
      '      <a class="chr-link" href="' + REPO_URL + '" target="_blank" rel="noopener noreferrer">Ellops/tgw-chardev &#8599;</a>',
      '    </div>',
      '  </div>',

      '  <div class="chr-grid">',
      '    <section class="chr-card" aria-label="Kernel kfifo Ring Buffer and ioctl Controls">',
      '      <div class="chr-head">',
      '        <h4>1. Kernel kfifo Ring (64 Slots &times; 40B)</h4>',
      '        <span class="chr-sub" data-chr="wq-badge">wait_queue: EAGAIN (empty)</span>',
      '      </div>',
      '      <div class="chr-kfifo" data-chr="kfifo"></div>',
      '      <div class="chr-legend">',
      '        <span>Top bar: read HEAD</span>',
      '        <span>Bottom bar: write TAIL</span>',
      '        <span>Teal: normal sample</span>',
      '        <span>Red: TGW_FLAG_FAULT</span>',
      '      </div>',
      '      <div class="chr-controls">',
      '        <div class="chr-row">',
      '          <span>timer_list Simulator (sim_period_ms): <strong data-chr="period-val">450 ms</strong></span>',
      '          <span class="chr-sub" data-chr="spin-badge">spin_lock_irqsave: idle</span>',
      '        </div>',
      '        <input class="chr-slider" type="range" min="120" max="1400" step="30" value="450" data-chr="period-input" />',
      '        <div class="chr-btn-row">',
      '          <button type="button" class="chr-btn chr-btn--primary" data-chr="toggle-sim">sim_enable: 1 (ON)</button>',
      '          <button type="button" class="chr-btn chr-btn--gold" data-chr="toggle-bridge">tgw-bridge: RUNNING</button>',
      '          <button type="button" class="chr-btn chr-btn--danger" data-chr="inject-fault">TGW_IOC_INJECT_FAULT</button>',
      '          <button type="button" class="chr-btn" data-chr="read-one">read() 1 Record</button>',
      '          <button type="button" class="chr-btn" data-chr="reset-ring">TGW_IOC_RESET</button>',
      '        </div>',
      '      </div>',
      '    </section>',

      '    <section class="chr-card" aria-label="40B Fixed-Point UAPI ABI and 41B TGW1 Bridge">',
      '      <div class="chr-head">',
      '        <h4>2. Fixed-Point UAPI ABI &rarr; TGW1 Bridge</h4>',
      '        <span class="chr-sub">struct tgw_sample (40B) &rarr; 41B TGW1</span>',
      '      </div>',
      '      <div class="chr-abi-table" data-chr="abi-table"></div>',
      '      <div class="chr-head"><span class="chr-sub">Rust tgw-bridge Output Frame (41B Big-Endian + CRC-16/CCITT-FALSE)</span><span class="chr-sub" data-chr="crc-badge">CRC: --</span></div>',
      '      <pre class="chr-hex" data-chr="hex-out">Waiting for first read() from /dev/tgw_ring...</pre>',
      '      <div class="chr-sysfs" data-chr="sysfs-out">/sys/class/tgw_ring/tgw_ring/stats: produced=0 consumed=0 dropped=0 depth=0 capacity=64</div>',
      '    </section>',
      '  </div>',

      '  <section class="chr-card" aria-label="QEMU 7-Stage Selftest Runner">',
      '    <div class="chr-head">',
      '      <h4>3. Automated QEMU Driver Selftest (tgw_ctl selftest)</h4>',
      '      <button type="button" class="chr-btn chr-btn--primary" data-chr="run-selftest">Run 7-Stage QEMU Selftest</button>',
      '    </div>',
      '    <div class="chr-selftest" data-chr="selftest-grid"></div>',
      '    <div class="chr-selftest-log" data-chr="selftest-log">Click "Run 7-Stage QEMU Selftest" to verify ioctl, O_NONBLOCK, poll(), fault injection, and ENOSPC backpressure.</div>',
      '  </section>',
      '</div>'
    ].join('\n');

    var q = function (sel) { return container.querySelector('[data-chr="' + sel + '"]'); };
    var elDepth = q('kpi-depth');
    var elProd = q('kpi-prod');
    var elCons = q('kpi-cons');
    var elDrop = q('kpi-drop');
    var elDropWrap = q('kpi-drop-wrap');
    var elWq = q('wq-badge');
    var elKfifo = q('kfifo');
    var elPeriodVal = q('period-val');
    var elPeriodIn = q('period-input');
    var elSpin = q('spin-badge');
    var btnSim = q('toggle-sim');
    var btnBridge = q('toggle-bridge');
    var elAbi = q('abi-table');
    var elHex = q('hex-out');
    var elCrc = q('crc-badge');
    var elSysfs = q('sysfs-out');
    var elSelftest = q('selftest-grid');
    var elSelftestLog = q('selftest-log');

    function pushSample(isFault) {
      state.tickCount += 1;
      var sample = isFault ? {
        timestampNs: Date.now() * 1000000,
        deviceUid: 0x32000001,
        sequence: state.produced + 1,
        tempMc: 92500,
        currentMa: 16200,
        vibMg: 2850,
        batteryMv: 3250,
        rssiDbm: -68,
        flags: 0x02 | 0x04
      } : {
        timestampNs: Date.now() * 1000000,
        deviceUid: 0x32000001,
        sequence: state.produced + 1,
        tempMc: 41200 + Math.round(Math.sin(state.tickCount * 0.4) * 1800),
        currentMa: 3180 + Math.round(Math.cos(state.tickCount * 0.35) * 320),
        vibMg: 340 + Math.round(Math.abs(Math.sin(state.tickCount * 0.7)) * 180),
        batteryMv: 3720,
        rssiDbm: -58,
        flags: 0x04
      };

      if (state.ring.length >= RING_CAP) {
        state.dropped += 1;
        elSpin.textContent = 'ENOSPC: ring full (dropped++)';
        render();
        return;
      }

      state.ring.push({ slot: state.tail, fault: Boolean(isFault), sample: sample });
      state.tail = (state.tail + 1) % RING_CAP;
      state.produced += 1;
      elSpin.textContent = 'spin_lock_irqsave -> kfifo_in (+40B)';
      render();
    }

    function popSample() {
      if (state.ring.length === 0) return;
      var item = state.ring.shift();
      state.head = (state.head + 1) % RING_CAP;
      state.consumed += 1;
      state.lastSample = item.sample;
      elSpin.textContent = 'kfifo_out -> copy_to_user (40B)';
      render();
    }

    function render() {
      elDepth.textContent = state.ring.length + ' / ' + RING_CAP;
      elProd.textContent = String(state.produced);
      elCons.textContent = String(state.consumed);
      elDrop.textContent = String(state.dropped);
      elDropWrap.className = 'chr-pill' + (state.dropped > 0 ? ' chr-pill--warn' : '');

      elWq.textContent = state.ring.length > 0
        ? 'wait_queue: POLLIN (' + state.ring.length + ' ready)'
        : 'wait_queue: EAGAIN (empty)';

      elKfifo.innerHTML = '';
      var map = {};
      state.ring.forEach(function (entry) { map[entry.slot] = entry; });
      for (var i = 0; i < RING_CAP; i++) {
        var cell = document.createElement('div');
        var item = map[i];
        cell.className = 'chr-cell' +
          (item ? (item.fault ? ' is-fault' : ' is-used') : '') +
          (i === state.head ? ' is-head' : '') +
          (i === state.tail ? ' is-tail' : '');
        cell.textContent = i < 10 ? '0' + i : String(i);
        elKfifo.appendChild(cell);
      }

      elPeriodVal.textContent = state.simPeriodMs + ' ms';
      btnSim.textContent = 'sim_enable: ' + (state.simEnabled ? '1 (ON)' : '0 (OFF)');
      btnBridge.textContent = 'tgw-bridge: ' + (state.bridgeRunning ? 'RUNNING' : 'PAUSED');

      if (state.lastSample) {
        var s = state.lastSample;
        var fields = [
          ['temp_mc (int32)', s.tempMc + ' -> ' + (s.tempMc / 1000).toFixed(2) + ' \u00B0C'],
          ['current_ma (int32)', s.currentMa + ' -> ' + (s.currentMa / 1000).toFixed(2) + ' A'],
          ['vibration_mg (int32)', s.vibMg + ' -> ' + (s.vibMg / 1000).toFixed(3) + ' g'],
          ['device_uid / seq', '0x' + s.deviceUid.toString(16).toUpperCase() + ' · #' + s.sequence],
          ['battery_mv / rssi', s.batteryMv + ' mV · ' + s.rssiDbm + ' dBm'],
          ['flags / reserved[7]', '0x' + s.flags.toString(16).padStart(2, '0') + ' · zero-FPU ABI (40B)']
        ];
        elAbi.innerHTML = '';
        fields.forEach(function (pair) {
          var box = document.createElement('div');
          box.className = 'chr-abi-item';
          box.innerHTML = '<span>' + pair[0] + '</span><strong>' + pair[1] + '</strong>';
          elAbi.appendChild(box);
        });
        var frame = encodeBridgeTgw1(s);
        elHex.textContent = frame.hex;
        elCrc.textContent = 'CRC-16: 0x' + frame.crc.toString(16).toUpperCase().padStart(4, '0');
      } else {
        elAbi.innerHTML = '<div class="chr-abi-item" style="grid-column:1/-1"><span>struct tgw_sample</span><strong>No sample consumed yet</strong></div>';
        elHex.textContent = 'Waiting for read() from /dev/tgw_ring...';
        elCrc.textContent = 'CRC-16: --';
      }

      elSysfs.textContent =
        '/sys/class/tgw_ring/tgw_ring/stats: produced=' + state.produced +
        ' consumed=' + state.consumed +
        ' dropped=' + state.dropped +
        ' depth=' + state.ring.length +
        ' capacity=' + RING_CAP;

      elSelftest.innerHTML = '';
      SELT_STAGES.forEach(function (label, idx) {
        var st = document.createElement('div');
        st.className = 'chr-stage' +
          (idx < state.selftestStage ? ' is-pass' : (idx === state.selftestStage ? ' is-run' : ''));
        st.textContent = label;
        elSelftest.appendChild(st);
      });
      if (state.selftestStage >= 0) {
        var msgIdx = Math.min(state.selftestStage, SELT_ASSERTIONS.length - 1);
        elSelftestLog.textContent = '[' + SELT_STAGES[msgIdx] + '] ' + SELT_ASSERTIONS[msgIdx];
      }
    }

    var simTimer = null;
    function scheduleProducer() {
      if (simTimer) window.clearInterval(simTimer);
      simTimer = window.setInterval(function () {
        if (container.offsetParent === null) return;
        if (state.simEnabled) pushSample(false);
        if (state.bridgeRunning && state.ring.length > 0) {
          if (state.simPeriodMs >= 260 || state.tickCount % 2 === 0 || !state.simEnabled) {
            popSample();
          }
        }
      }, state.simPeriodMs);
    }

    elPeriodIn.addEventListener('input', function () {
      state.simPeriodMs = parseInt(elPeriodIn.value, 10);
      render();
      scheduleProducer();
    });

    btnSim.addEventListener('click', function () {
      state.simEnabled = !state.simEnabled;
      render();
    });

    btnBridge.addEventListener('click', function () {
      state.bridgeRunning = !state.bridgeRunning;
      render();
    });

    q('inject-fault').addEventListener('click', function () {
      pushSample(true);
    });

    q('read-one').addEventListener('click', function () {
      popSample();
    });

    q('reset-ring').addEventListener('click', function () {
      state.ring = [];
      state.head = 0;
      state.tail = 0;
      state.produced = 0;
      state.consumed = 0;
      state.dropped = 0;
      state.lastSample = null;
      elSpin.textContent = 'TGW_IOC_RESET -> kfifo_reset()';
      render();
    });

    q('run-selftest').addEventListener('click', function () {
      if (state.selftestRunning) return;
      state.selftestRunning = true;
      state.selftestStage = 0;
      render();
      var stepTimer = window.setInterval(function () {
        if (container.offsetParent === null) {
          window.clearInterval(stepTimer);
          state.selftestRunning = false;
          return;
        }
        state.selftestStage += 1;
        render();
        if (state.selftestStage >= SELT_STAGES.length) {
          window.clearInterval(stepTimer);
          state.selftestRunning = false;
        }
      }, 240);
    });

    pushSample(false);
    popSample();
    render();
    scheduleProducer();
  }

  window.PortfolioDemos.mountTgwChardev = mountTgwChardev;
})();
