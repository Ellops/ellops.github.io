/**
 * C++20 Lock-Free SPSC Pipeline & Deterministic DSP Engine Exhibition
 * Grounded in Ellops/tgw-rt-engine (spsc_ring.hpp, dsp_filter.hpp, rt_pipeline.hpp, crc16.hpp)
 *
 * Exports: window.PortfolioDemos.mountTgwRtEngine(container)
 */
(function () {
  'use strict';

  window.PortfolioDemos = window.PortfolioDemos || {};

  var STYLE_ID = 'tgw-rt-sim-styles';
  var REPO_URL = 'https://github.com/Ellops/tgw-rt-engine';

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = [
      '.rt-root{display:flex;flex-direction:column;gap:14px;color:var(--text-primary,#f1f5f9);font-family:var(--font-sans,system-ui,sans-serif);}',
      '.rt-topbar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;padding:12px 14px;border-radius:12px;background:var(--bg-alt,#0d131b);border:1px solid var(--border,rgba(148,163,184,.16));}',
      '.rt-kicker{display:inline-flex;align-items:center;gap:7px;font-family:var(--font-mono,monospace);font-size:.7rem;letter-spacing:.06em;text-transform:uppercase;color:var(--accent,#2dd4bf);}',
      '.rt-dot{width:7px;height:7px;border-radius:50%;background:var(--accent,#2dd4bf);box-shadow:0 0 0 4px var(--accent-soft,rgba(45,212,191,.15));}',
      '.rt-title{font-family:var(--font-display,sans-serif);font-size:1.05rem;font-weight:700;margin-top:2px;}',
      '.rt-kpis{display:flex;flex-wrap:wrap;align-items:center;gap:7px;}',
      '.rt-pill{font-family:var(--font-mono,monospace);font-size:.72rem;padding:4px 9px;border-radius:999px;background:var(--bg-surface,#121a24);border:1px solid var(--border,rgba(148,163,184,.16));color:var(--text-secondary,#cbd5e1);}',
      '.rt-pill strong{color:var(--text-primary,#f1f5f9);}',
      '.rt-pill--accent{color:var(--accent,#2dd4bf);background:var(--accent-soft,rgba(45,212,191,.12));border-color:var(--accent-border,rgba(45,212,191,.32));}',
      '.rt-link{font-family:var(--font-mono,monospace);font-size:.73rem;color:var(--accent,#2dd4bf);text-decoration:none;padding:4px 9px;border-radius:999px;border:1px solid var(--accent-border,rgba(45,212,191,.32));}',
      '.rt-link:hover{background:var(--accent-soft,rgba(45,212,191,.12));}',
      '.rt-card{display:flex;flex-direction:column;gap:11px;padding:14px;border-radius:12px;background:var(--bg-alt,#0d131b);border:1px solid var(--border,rgba(148,163,184,.16));}',
      '.rt-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;}',
      '.rt-head h4{margin:0;font-family:var(--font-display,sans-serif);font-size:.96rem;font-weight:700;}',
      '.rt-sub{font-family:var(--font-mono,monospace);font-size:.7rem;color:var(--text-muted,#94a3b8);}',
      '.rt-canvas-wrap{position:relative;width:100%;height:220px;border-radius:10px;background:var(--bg-surface,#121a24);border:1px solid var(--border,rgba(148,163,184,.14));overflow:hidden;}',
      '.rt-canvas{display:block;width:100%;height:100%;}',
      '.rt-controls{display:grid;grid-template-columns:1fr auto;gap:10px;align-items:center;}',
      '.rt-sliders{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;}',
      '.rt-slider-box{padding:8px 10px;border-radius:9px;background:var(--bg-surface,#121a24);border:1px solid var(--border,rgba(148,163,184,.14));display:grid;grid-template-columns:1fr auto;gap:5px 8px;align-items:center;}',
      '.rt-slider-box label{font-family:var(--font-mono,monospace);font-size:.71rem;color:var(--text-secondary,#cbd5e1);}',
      '.rt-slider-box span{font-family:var(--font-mono,monospace);font-size:.73rem;color:var(--accent,#2dd4bf);font-weight:600;}',
      '.rt-slider-box input{grid-column:1/-1;width:100%;accent-color:var(--accent,#2dd4bf);cursor:pointer;}',
      '.rt-btn-row{display:flex;flex-wrap:wrap;gap:7px;}',
      '.rt-btn{font-family:var(--font-mono,monospace);font-size:.72rem;padding:6px 10px;border-radius:8px;border:1px solid var(--border,rgba(148,163,184,.22));background:var(--bg-surface,#121a24);color:var(--text-primary,#f1f5f9);cursor:pointer;}',
      '.rt-btn:hover{border-color:var(--accent-border,rgba(45,212,191,.45));background:var(--bg-surface-hover,#192432);}',
      '.rt-btn--primary{background:var(--accent-soft,rgba(45,212,191,.16));border-color:var(--accent-border,rgba(45,212,191,.42));color:var(--accent,#2dd4bf);}',
      '.rt-btn--gold{border-color:var(--gold-border,rgba(245,158,11,.4));color:var(--gold,#f59e0b);}',
      '.rt-btn--danger{border-color:rgba(248,113,113,.38);color:#fca5a5;}',
      '.rt-metrics{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px;}',
      '.rt-metric{padding:8px 10px;border-radius:9px;background:var(--bg-surface,#121a24);border:1px solid var(--border,rgba(148,163,184,.14));}',
      '.rt-metric span{display:block;font-family:var(--font-mono,monospace);font-size:.66rem;color:var(--text-muted,#94a3b8);}',
      '.rt-metric strong{font-family:var(--font-mono,monospace);font-size:.86rem;color:var(--text-primary,#f1f5f9);}',
      '.rt-cache-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;}',
      '.rt-cache-line{padding:11px;border-radius:10px;background:var(--bg-surface,#121a24);border:1px solid var(--border,rgba(148,163,184,.15));display:flex;flex-direction:column;gap:6px;}',
      '.rt-cache-title{display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono,monospace);font-size:.73rem;color:var(--accent,#2dd4bf);font-weight:600;}',
      '.rt-cache-fields{font-family:var(--font-mono,monospace);font-size:.71rem;color:var(--text-secondary,#cbd5e1);line-height:1.55;}',
      '.rt-pipes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;}',
      '.rt-pipe-box{padding:8px 10px;border-radius:9px;background:var(--bg-surface,#121a24);border:1px solid var(--border,rgba(148,163,184,.14));font-family:var(--font-mono,monospace);font-size:.71rem;}',
      '.rt-bar-track{height:6px;border-radius:999px;background:var(--bg-alt,#0d131b);margin-top:5px;overflow:hidden;}',
      '.rt-bar-fill{height:100%;background:linear-gradient(90deg,var(--accent,#2dd4bf),#38bdf8);transition:width .12s;}',
      '[data-theme="light"] .rt-btn--danger{color:#b91c1c;border-color:rgba(220,38,38,.4);}',
      '@media (max-width:860px){.rt-controls,.rt-sliders,.rt-cache-grid,.rt-pipes{grid-template-columns:1fr;}.rt-metrics{grid-template-columns:repeat(2,minmax(0,1fr));}}'
    ].join('\n');
    document.head.appendChild(style);
  }

  function isLight() {
    return document.documentElement.getAttribute('data-theme') === 'light';
  }

  function mountTgwRtEngine(container) {
    if (!container) return;
    injectStyles();

    var RMS_WIN = 16;
    var WARMUP = 8;
    var Z_THRESH = 3.5;
    var MAX_HIST = 96;
    var RING_CAP = 64;

    var state = {
      running: true,
      alpha: 0.25,
      noiseAmp: 0.045,
      pendingSpike: false,
      pendingNan: false,
      tempStepTicks: 0,
      count: 0,
      quarantined: 0,
      anomalies: 0,
      rawTemp: 42.5,
      emaTemp: 42.5,
      initialized: false,
      vibWindow: new Array(RMS_WIN).fill(0),
      rmsPos: 0,
      rmsFilled: 0,
      vibSqSum: 0,
      welfordMean: 0,
      welfordM2: 0,
      lastRms: 0,
      lastZ: 0,
      writeIdx: 0,
      cachedReadIdx: 0,
      readIdx: 0,
      cachedWriteIdx: 0,
      inPending: 0,
      outPending: 0,
      history: []
    };

    container.innerHTML = [
      '<div class="rt-root">',
      '  <div class="rt-topbar">',
      '    <div>',
      '      <div class="rt-kicker"><span class="rt-dot" aria-hidden="true"></span>MODERN C++20 ZERO-HEAP REAL-TIME DSP &amp; LOCK-FREE SPSC</div>',
      '      <div class="rt-title">DspFilter (EMA + 16-pt RMS + Welford Z-Score) &amp; alignas(64) Ring Pipeline</div>',
      '    </div>',
      '    <div class="rt-kpis">',
      '      <span class="rt-pill rt-pill--accent"><strong>160.0M msg/s</strong> SPSC</span>',
      '      <span class="rt-pill"><strong>4.10M/s</strong> TGW1 Codec</span>',
      '      <span class="rt-pill"><strong>3.40M/s</strong> 2-Stage DSP</span>',
      '      <a class="rt-link" href="' + REPO_URL + '" target="_blank" rel="noopener noreferrer">Ellops/tgw-rt-engine &#8599;</a>',
      '    </div>',
      '  </div>',

      '  <section class="rt-card" aria-label="Real-Time Vibration and Welford Z-Score Oscilloscope">',
      '    <div class="rt-head">',
      '      <h4>1. Live Deterministic DSP Oscilloscope</h4>',
      '      <span class="rt-sub">Teal: Raw Vib (g) &middot; Sky: 16-pt RMS &middot; Violet: EMA Temp (&deg;C) &middot; Gold: Welford |Z| (3.5&sigma;)</span>',
      '    </div>',
      '    <div class="rt-canvas-wrap" data-rt="canvas-wrap"><canvas class="rt-canvas" data-rt="canvas"></canvas></div>',
      '    <div class="rt-controls">',
      '      <div class="rt-sliders">',
      '        <div class="rt-slider-box">',
      '          <label for="rt-alpha">EMA Alpha (dsp_filter.hpp)</label>',
      '          <span data-rt="alpha-val">0.25</span>',
      '          <input id="rt-alpha" type="range" min="0.05" max="0.80" step="0.05" value="0.25" data-rt="alpha-in" />',
      '        </div>',
      '        <div class="rt-slider-box">',
      '          <label for="rt-noise">Sensor Noise Floor (&plusmn;g)</label>',
      '          <span data-rt="noise-val">0.045 g</span>',
      '          <input id="rt-noise" type="range" min="0.01" max="0.14" step="0.005" value="0.045" data-rt="noise-in" />',
      '        </div>',
      '      </div>',
      '      <div class="rt-btn-row">',
      '        <button type="button" class="rt-btn rt-btn--primary" data-rt="toggle-run">Pause</button>',
      '        <button type="button" class="rt-btn rt-btn--gold" data-rt="inject-spike">Inject +2.6g Spike</button>',
      '        <button type="button" class="rt-btn" data-rt="step-temp">Step Temp +12&deg;C</button>',
      '        <button type="button" class="rt-btn rt-btn--primary" data-rt="burst-ring">Burst 64 Samples</button>',
      '        <button type="button" class="rt-btn rt-btn--danger" data-rt="inject-nan">Inject NaN/Inf Glitch</button>',
      '        <button type="button" class="rt-btn" data-rt="reset">Reset Filter</button>',
      '      </div>',
      '    </div>',
      '    <div class="rt-metrics">',
      '      <div class="rt-metric"><span>Samples Processed</span><strong data-rt="m-count">0</strong></div>',
      '      <div class="rt-metric"><span>EMA Temp</span><strong data-rt="m-ema">42.50 &deg;C</strong></div>',
      '      <div class="rt-metric"><span>16-pt Vib RMS</span><strong data-rt="m-rms">0.000 g</strong></div>',
      '      <div class="rt-metric"><span>Welford Z-Score</span><strong data-rt="m-z">0.00 &sigma;</strong></div>',
      '      <div class="rt-metric"><span>Anomalies (&ge;3.5&sigma;)</span><strong data-rt="m-anom">0</strong></div>',
      '      <div class="rt-metric"><span>NaN/Inf Quarantined</span><strong data-rt="m-quar">0</strong></div>',
      '    </div>',
      '  </section>',

      '  <section class="rt-card" aria-label="64-Byte Cache-Line SPSC Visualizer">',
      '    <div class="rt-head">',
      '      <h4>2. Cache-Line-Aligned Lock-Free SpscRing (alignas(64))</h4>',
      '      <span class="rt-sub">std::memory_order_acquire / release &middot; 0 B hot-path heap allocs</span>',
      '    </div>',
      '    <div class="rt-cache-grid">',
      '      <div class="rt-cache-line">',
      '        <div class="rt-cache-title"><span>Producer Cache Line</span><span>0x00..0x3F (64B)</span></div>',
      '        <div class="rt-cache-fields" data-rt="prod-line">write_idx_: 0 | cached_read_idx_: 0 | memory_order_release</div>',
      '      </div>',
      '      <div class="rt-cache-line">',
      '        <div class="rt-cache-title"><span>Consumer Cache Line</span><span>0x40..0x7F (64B)</span></div>',
      '        <div class="rt-cache-fields" data-rt="cons-line">read_idx_: 0 | cached_write_idx_: 0 | memory_order_acquire</div>',
      '      </div>',
      '    </div>',
      '    <div class="rt-pipes">',
      '      <div class="rt-pipe-box">In-Ring (SpscRing&lt;Raw&gt;): <strong data-rt="in-pct">2%</strong><div class="rt-bar-track"><div class="rt-bar-fill" data-rt="in-bar" style="width:2%"></div></div></div>',
      '      <div class="rt-pipe-box">Stage 1: DspFilter + consteval CRC-16<div class="rt-bar-track"><div class="rt-bar-fill" style="width:100%"></div></div></div>',
      '      <div class="rt-pipe-box">Out-Ring (41B TGW1): <strong data-rt="out-pct">2%</strong><div class="rt-bar-track"><div class="rt-bar-fill" data-rt="out-bar" style="width:2%"></div></div></div>',
      '    </div>',
      '  </section>',
      '</div>'
    ].join('\n');

    var q = function (sel) { return container.querySelector('[data-rt="' + sel + '"]'); };
    var canvasWrap = q('canvas-wrap');
    var canvas = q('canvas');
    var btnRun = q('toggle-run');
    var elAlphaVal = q('alpha-val');
    var elNoiseVal = q('noise-val');
    var elAlphaIn = q('alpha-in');
    var elNoiseIn = q('noise-in');
    var elCount = q('m-count');
    var elEma = q('m-ema');
    var elRms = q('m-rms');
    var elZ = q('m-z');
    var elAnom = q('m-anom');
    var elQuar = q('m-quar');
    var elProdLine = q('prod-line');
    var elConsLine = q('cons-line');
    var elInPct = q('in-pct');
    var elOutPct = q('out-pct');
    var elInBar = q('in-bar');
    var elOutBar = q('out-bar');

    function processOneSample(isBurst) {
      var stepBoost = 0;
      if (state.tempStepTicks > 0) {
        stepBoost = 12.0;
        state.tempStepTicks -= 1;
      }
      var temp = 42.5 + stepBoost + Math.sin(state.count * 0.15) * 1.4 + (Math.random() - 0.5) * 0.4;
      var vib;

      if (state.pendingNan) {
        state.pendingNan = false;
        vib = NaN;
      } else if (state.pendingSpike) {
        state.pendingSpike = false;
        vib = 2.62 + (Math.random() - 0.5) * 0.1;
      } else {
        vib = 0.35 + Math.sin(state.count * 0.35) * 0.03 + (Math.random() - 0.5) * 2 * state.noiseAmp;
      }

      if (!isBurst) {
        state.writeIdx = (state.writeIdx + 1) & 0xffff;
        if (state.inPending < RING_CAP) state.inPending += 1;
        if ((state.writeIdx & 7) === 0) state.cachedReadIdx = state.readIdx;
      }

      if (!Number.isFinite(vib) || !Number.isFinite(temp)) {
        state.quarantined += 1;
        if (state.inPending > 0) state.inPending -= 1;
        state.readIdx = (state.readIdx + 1) & 0xffff;
        if ((state.readIdx & 7) === 0) state.cachedWriteIdx = state.writeIdx;
        return;
      }

      state.rawTemp = temp;
      if (!state.initialized) {
        state.emaTemp = temp;
        state.initialized = true;
      } else {
        state.emaTemp = state.alpha * temp + (1 - state.alpha) * state.emaTemp;
      }

      var sq = vib * vib;
      var oldSq = state.vibWindow[state.rmsPos];
      state.vibWindow[state.rmsPos] = sq;
      state.rmsPos = (state.rmsPos + 1) % RMS_WIN;
      if (state.rmsFilled < RMS_WIN) state.rmsFilled += 1;
      state.vibSqSum = Math.max(0, state.vibSqSum - oldSq + sq);
      var rms = Math.sqrt(state.vibSqSum / state.rmsFilled);

      var z = 0;
      if (state.count >= WARMUP) {
        var variance = state.welfordM2 / Math.max(1, state.count - 1);
        var std = Math.sqrt(variance);
        if (std > 1e-6) {
          z = (vib - state.welfordMean) / std;
        }
      }

      var isAnom = state.count >= WARMUP && Math.abs(z) >= Z_THRESH;
      if (isAnom) state.anomalies += 1;

      state.count += 1;
      var delta = vib - state.welfordMean;
      state.welfordMean += delta / state.count;
      var delta2 = vib - state.welfordMean;
      state.welfordM2 += delta * delta2;

      state.lastRms = rms;
      state.lastZ = z;

      if (state.inPending > 0) state.inPending -= 1;
      if (state.outPending < RING_CAP) state.outPending += 1;
      if (state.outPending > 0) state.outPending -= 1;

      state.readIdx = (state.readIdx + 1) & 0xffff;
      if ((state.readIdx & 7) === 0) state.cachedWriteIdx = state.writeIdx;

      state.history.push({
        vib: vib,
        rms: rms,
        z: Math.min(8, Math.abs(z)),
        rawTemp: temp,
        emaTemp: state.emaTemp,
        anom: isAnom
      });
      if (state.history.length > MAX_HIST) state.history.shift();
    }

    function stepSample() {
      var drainCount = state.inPending > 0 ? Math.min(4, state.inPending) : 1;
      for (var d = 0; d < drainCount; d++) {
        processOneSample(d > 0);
      }
      if (state.outPending > 2) {
        state.outPending = Math.max(0, state.outPending - 3);
      }
    }

    function drawCanvas() {
      var rect = canvas.getBoundingClientRect();
      var w = Math.max(240, rect.width || 600);
      var h = Math.max(160, rect.height || 220);
      var dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);

      var ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      var light = isLight();
      var gridCol = light ? 'rgba(15,23,42,0.08)' : 'rgba(148,163,184,0.12)';
      var textCol = light ? '#475569' : '#94a3b8';

      ctx.strokeStyle = gridCol;
      ctx.lineWidth = 1;
      for (var g = 1; g <= 3; g++) {
        var gy = (h / 4) * g;
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();
      }

      /* 3.5 sigma dashed threshold line mapped to right-side Z scale [0..8] */
      var zThreshY = h - (Z_THRESH / 8) * (h - 24) - 12;
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = 'rgba(245,158,11,0.75)';
      ctx.beginPath();
      ctx.moveTo(0, zThreshY);
      ctx.lineTo(w, zThreshY);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = textCol;
      ctx.font = '11px monospace';
      ctx.fillText('3.5\u03C3 threshold', 8, Math.max(12, zThreshY - 5));

      var pts = state.history;
      if (pts.length < 2) return;

      function plotSeries(accessor, maxVal, color, lw) {
        ctx.beginPath();
        ctx.strokeStyle = color;
        ctx.lineWidth = lw;
        for (var i = 0; i < pts.length; i++) {
          var x = (i / (MAX_HIST - 1)) * (w - 16) + 8;
          var val = Math.max(0, Math.min(maxVal, accessor(pts[i])));
          var y = h - (val / maxVal) * (h - 24) - 12;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      plotSeries(function (p) { return p.vib; }, 3.0, '#2dd4bf', 1.8);
      plotSeries(function (p) { return p.rms; }, 3.0, '#38bdf8', 2.0);
      plotSeries(function (p) { return (p.rawTemp - 38) / 22 * 3.0; }, 3.0, light ? 'rgba(100,116,139,0.35)' : 'rgba(148,163,184,0.35)', 1.1);
      plotSeries(function (p) { return (p.emaTemp - 38) / 22 * 3.0; }, 3.0, light ? '#7c3aed' : '#a78bfa', 1.9);
      plotSeries(function (p) { return p.z; }, 8.0, '#f59e0b', 1.5);

      for (var i = 0; i < pts.length; i++) {
        if (!pts[i].anom) continue;
        var ax = (i / (MAX_HIST - 1)) * (w - 16) + 8;
        var ay = h - (Math.min(3.0, pts[i].vib) / 3.0) * (h - 24) - 12;
        ctx.beginPath();
        ctx.arc(ax, ay, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = '#ef4444';
        ctx.fill();
      }
    }

    function renderUi() {
      var inPct = Math.round((state.inPending / RING_CAP) * 100);
      var outPct = Math.round((state.outPending / RING_CAP) * 100);
      elAlphaVal.textContent = state.alpha.toFixed(2);
      elNoiseVal.textContent = state.noiseAmp.toFixed(3) + ' g';
      btnRun.textContent = state.running ? 'Pause' : 'Resume';
      elCount.textContent = String(state.count);
      elEma.textContent = state.emaTemp.toFixed(2) + ' \u00B0C';
      elRms.textContent = state.lastRms.toFixed(3) + ' g';
      elZ.textContent = state.lastZ.toFixed(2) + ' \u03C3';
      elAnom.textContent = String(state.anomalies);
      elQuar.textContent = String(state.quarantined);
      elProdLine.textContent = 'write_idx_: ' + state.writeIdx + ' | cached_read_idx_: ' + state.cachedReadIdx + ' | release';
      elConsLine.textContent = 'read_idx_: ' + state.readIdx + ' | cached_write_idx_: ' + state.cachedWriteIdx + ' | acquire';
      elInPct.textContent = state.inPending + '/' + RING_CAP + ' (' + inPct + '%)';
      elOutPct.textContent = state.outPending + '/' + RING_CAP + ' (' + outPct + '%)';
      elInBar.style.width = Math.max(2, inPct) + '%';
      elOutBar.style.width = Math.max(2, outPct) + '%';
    }

    elAlphaIn.addEventListener('input', function () {
      state.alpha = parseFloat(elAlphaIn.value);
      renderUi();
    });

    elNoiseIn.addEventListener('input', function () {
      state.noiseAmp = parseFloat(elNoiseIn.value);
      renderUi();
    });

    btnRun.addEventListener('click', function () {
      state.running = !state.running;
      renderUi();
    });

    q('inject-spike').addEventListener('click', function () {
      state.pendingSpike = true;
      if (!state.running) {
        stepSample();
        renderUi();
        drawCanvas();
      }
    });

    q('step-temp').addEventListener('click', function () {
      state.tempStepTicks = 28;
      if (!state.running) {
        stepSample();
        renderUi();
        drawCanvas();
      }
    });

    q('burst-ring').addEventListener('click', function () {
      state.inPending = Math.min(RING_CAP, state.inPending + 48);
      state.outPending = Math.min(RING_CAP, state.outPending + 24);
      state.writeIdx = (state.writeIdx + 48) & 0xffff;
      state.cachedReadIdx = state.readIdx;
      renderUi();
    });

    q('inject-nan').addEventListener('click', function () {
      state.pendingNan = true;
      if (!state.running) {
        stepSample();
        renderUi();
        drawCanvas();
      }
    });

    q('reset').addEventListener('click', function () {
      state.count = 0;
      state.quarantined = 0;
      state.anomalies = 0;
      state.tempStepTicks = 0;
      state.inPending = 0;
      state.outPending = 0;
      state.initialized = false;
      state.vibWindow.fill(0);
      state.rmsPos = 0;
      state.rmsFilled = 0;
      state.vibSqSum = 0;
      state.welfordMean = 0;
      state.welfordM2 = 0;
      state.lastRms = 0;
      state.lastZ = 0;
      state.history = [];
      for (var i = 0; i < 16; i++) stepSample();
      renderUi();
      drawCanvas();
    });

    for (var i = 0; i < 24; i++) stepSample();
    renderUi();
    drawCanvas();

    window.setInterval(function () {
      if (container.offsetParent === null || !state.running) return;
      stepSample();
      renderUi();
      drawCanvas();
    }, 110);

    if (typeof ResizeObserver === 'function' && canvasWrap) {
      var resizeObs = new ResizeObserver(function () {
        if (container.offsetParent !== null) drawCanvas();
      });
      resizeObs.observe(canvasWrap);
    }

    window.addEventListener('resize', function () {
      if (container.offsetParent !== null) drawCanvas();
    });

    var observer = new MutationObserver(function () {
      if (container.offsetParent !== null) drawCanvas();
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  }

  window.PortfolioDemos.mountTgwRtEngine = mountTgwRtEngine;
})();
