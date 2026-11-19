/* ============================================================
   Demo 1: ESP-IDF Discrete PID Reflow Oven Simulator
   Grounded in https://github.com/Ellops/iotoven
   - main/dpid.c (Filtered Discrete PID, N_filter = 100, Ts = 0.250s)
   - main/iot_oven_main.c (FreeRTOS 4Hz tasks, ZN & CC presets, 13-bit PWM)
   - main/hal.c & main/definitions.h (VSPI 2MHz MAX6675, LEDC GPIO 21 @ 500Hz)
   ============================================================ */

(() => {
  window.PortfolioDemos = window.PortfolioDemos || {};

  const STYLE_ID = 'rf-sim-styles';

  const injectStyles = () => {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      .rf-root {
        display: flex;
        flex-direction: column;
        gap: 1.15rem;
        font-family: var(--font-body);
        color: var(--text-primary);
      }

      .rf-telemetry {
        display: grid;
        grid-template-columns: repeat(5, minmax(0, 1fr));
        gap: 0.7rem;
      }

      .rf-stat {
        background: var(--bg-alt);
        border: 1px solid var(--border);
        border-radius: 10px;
        padding: 0.7rem 0.85rem;
        display: flex;
        flex-direction: column;
        gap: 3px;
      }

      .rf-stat__label {
        font-family: var(--font-mono);
        font-size: 0.68rem;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        color: var(--text-muted);
      }

      .rf-stat__val {
        font-family: var(--font-mono);
        font-size: 1.05rem;
        font-weight: 600;
        color: var(--text-primary);
        white-space: nowrap;
      }

      .rf-stat__val--accent { color: var(--accent); }
      .rf-stat__val--gold { color: var(--gold); }

      .rf-stage-pill {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-size: 0.88rem;
      }

      .rf-stage-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: var(--accent);
        flex-shrink: 0;
      }

      .rf-canvas-wrap {
        position: relative;
        width: 100%;
        height: 310px;
        border-radius: 12px;
        border: 1px solid var(--border);
        background: var(--bg-alt);
        overflow: hidden;
      }

      .rf-canvas {
        display: block;
        width: 100%;
        height: 100%;
      }

      .rf-legend {
        position: absolute;
        top: 10px;
        right: 12px;
        display: flex;
        flex-wrap: wrap;
        gap: 0.75rem;
        padding: 0.32rem 0.68rem;
        border-radius: 999px;
        background: var(--bg-header);
        backdrop-filter: blur(8px);
        border: 1px solid var(--border);
        font-family: var(--font-mono);
        font-size: 0.7rem;
        color: var(--text-secondary);
        pointer-events: none;
      }

      .rf-legend__item {
        display: inline-flex;
        align-items: center;
        gap: 5px;
      }

      .rf-swatch {
        width: 10px;
        height: 3px;
        border-radius: 2px;
      }

      .rf-swatch--target { background: var(--gold); }
      .rf-swatch--actual { background: var(--accent); }
      .rf-swatch--pwm { background: #38bdf8; }

      .rf-controls-grid {
        display: grid;
        grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr);
        gap: 1rem;
      }

      .rf-panel {
        background: var(--bg-alt);
        border: 1px solid var(--border);
        border-radius: 12px;
        padding: 1rem 1.1rem;
        display: flex;
        flex-direction: column;
        gap: 0.85rem;
      }

      .rf-panel__head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.5rem;
        flex-wrap: wrap;
      }

      .rf-panel__title {
        font-family: var(--font-mono);
        font-size: 0.74rem;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        color: var(--text-muted);
      }

      .rf-btn-row {
        display: flex;
        flex-wrap: wrap;
        gap: 0.5rem;
        align-items: center;
      }

      .rf-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        padding: 0.45rem 0.82rem;
        border-radius: 8px;
        border: 1px solid var(--border-strong);
        background: var(--bg-surface);
        color: var(--text-primary);
        font-family: var(--font-mono);
        font-size: 0.76rem;
        font-weight: 500;
        cursor: pointer;
        transition: border-color 0.18s ease, background-color 0.18s ease, color 0.18s ease, transform 0.15s ease;
      }

      .rf-btn:hover {
        border-color: var(--accent-border);
        color: var(--accent);
        transform: translateY(-1px);
      }

      .rf-btn--primary {
        background: var(--accent);
        border-color: var(--accent);
        color: var(--accent-contrast);
        font-weight: 600;
      }

      [data-theme="light"] .rf-btn--primary { color: #ffffff; }

      .rf-btn--primary:hover {
        background: var(--accent-strong);
        color: var(--accent-contrast);
      }

      [data-theme="light"] .rf-btn--primary:hover { color: #ffffff; }

      .rf-btn--warn {
        border-color: var(--gold-border);
        background: var(--gold-soft);
        color: var(--gold);
      }

      .rf-btn--warn:hover {
        border-color: var(--gold);
        color: var(--gold);
      }

      .rf-btn.is-active {
        background: var(--accent-soft);
        border-color: var(--accent-border);
        color: var(--accent);
      }

      .rf-sliders {
        display: grid;
        gap: 0.72rem;
      }

      .rf-slider-row {
        display: grid;
        grid-template-columns: 34px 1fr 56px;
        align-items: center;
        gap: 0.65rem;
      }

      .rf-slider-row label {
        font-family: var(--font-mono);
        font-size: 0.78rem;
        font-weight: 600;
        color: var(--text-secondary);
      }

      .rf-slider-row input[type="range"] {
        width: 100%;
        accent-color: var(--accent);
        cursor: pointer;
      }

      .rf-slider-val {
        font-family: var(--font-mono);
        font-size: 0.78rem;
        text-align: right;
        color: var(--accent);
      }

      .rf-footer {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 0.75rem;
        padding: 0.75rem 1rem;
        border-radius: 10px;
        background: var(--bg-alt);
        border: 1px solid var(--border);
        font-family: var(--font-mono);
        font-size: 0.74rem;
        color: var(--text-secondary);
      }

      .rf-code-snippet {
        color: var(--text-muted);
        overflow-x: auto;
      }

      .rf-code-snippet code {
        color: var(--accent);
      }

      .rf-repo-link {
        color: var(--accent);
        text-decoration: none;
        white-space: nowrap;
        font-weight: 500;
      }

      .rf-repo-link:hover {
        text-decoration: underline;
      }

      @media (max-width: 900px) {
        .rf-telemetry {
          grid-template-columns: repeat(3, minmax(0, 1fr));
        }
        .rf-controls-grid {
          grid-template-columns: 1fr;
        }
      }

      @media (max-width: 560px) {
        .rf-telemetry {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
        .rf-canvas-wrap {
          height: 260px;
        }
      }
    `;
    document.head.appendChild(style);
  };

  // Standard SMD reflow profiles (time in seconds -> target °C)
  const PROFILES = {
    sac305: {
      name: 'Lead-Free SAC305',
      duration: 280,
      points: [
        [0, 26],
        [75, 150],   // Preheat ramp
        [155, 180],  // Thermal Soak
        [205, 245],  // Reflow Peak
        [225, 245],  // Peak dwell
        [280, 65],   // Controlled Cooling
      ],
      bands: [
        { label: 'PREHEAT', start: 0, end: 75 },
        { label: 'SOAK', start: 75, end: 155 },
        { label: 'REFLOW', start: 155, end: 225 },
        { label: 'COOL', start: 225, end: 280 },
      ],
    },
    sn63: {
      name: 'Sn63/Pb37 Eutectic',
      duration: 260,
      points: [
        [0, 26],
        [70, 140],
        [140, 165],
        [185, 215],
        [205, 215],
        [260, 60],
      ],
      bands: [
        { label: 'PREHEAT', start: 0, end: 70 },
        { label: 'SOAK', start: 70, end: 140 },
        { label: 'REFLOW', start: 140, end: 205 },
        { label: 'COOL', start: 205, end: 260 },
      ],
    },
  };

  // Exact tuning presets commented in Ellops/iotoven/main/iot_oven_main.c
  const TUNING_PRESETS = {
    zn: { label: 'Ziegler-Nichols', kp: 7.729, ki: 2.340, kd: 6.383 },
    cc: { label: 'Cohen-Coon', kp: 8.894, ki: 2.263, kd: 5.307 },
  };

  const interpProfile = (profile, t) => {
    const pts = profile.points;
    if (t <= pts[0][0]) return pts[0][1];
    const last = pts[pts.length - 1];
    if (t >= last[0]) return last[1];
    for (let i = 0; i < pts.length - 1; i++) {
      const [t0, y0] = pts[i];
      const [t1, y1] = pts[i + 1];
      if (t >= t0 && t <= t1) {
        const u = (t - t0) / (t1 - t0);
        return y0 + u * (y1 - y0);
      }
    }
    return last[1];
  };

  const getStage = (profile, t) => {
    for (const b of profile.bands) {
      if (t >= b.start && t <= b.end) return b.label;
    }
    return 'COMPLETE';
  };

  window.PortfolioDemos.mountReflowSim = (container) => {
    if (!container) return;
    injectStyles();

    const TS = 0.25;          // pdMS_TO_TICKS(250) -> 4 Hz in main/iot_oven_main.c
    const N_FILTER = 100;     // #define N_filter 100 in main/dpid.c
    const MAX_TEMP_SCALE = 360.0; // in = (temperature / 360.0f) * 100.0f
    const AMBIENT = 26.0;

    let profileKey = 'sac305';
    let kp = TUNING_PRESETS.zn.kp;
    let ki = TUNING_PRESETS.zn.ki;
    let kd = TUNING_PRESETS.zn.kd;
    let speed = 8;
    let running = true;
    let isVisible = true;

    // Plant + PID state
    let simTime = 0;
    let ovenTemp = AMBIENT;
    let heaterPower = 0;      // 0..100%
    let delayLine = new Array(8).fill(0); // ~2.0s thermal transport deadtime (8 * 0.25s)
    let integral = 0;
    let prevErr = 0;
    let filtDeriv = 0;
    let doorEventT = -99;
    let history = [];

    const resetSim = () => {
      simTime = 0;
      ovenTemp = AMBIENT;
      heaterPower = 0;
      delayLine = new Array(8).fill(0);
      integral = 0;
      prevErr = 0;
      filtDeriv = 0;
      doorEventT = -99;
      history = [{ t: 0, actual: AMBIENT, target: interpProfile(PROFILES[profileKey], 0), pwm: 0 }];
    };

    const stepPhysics = () => {
      const profile = PROFILES[profileKey];
      if (simTime >= profile.duration) {
        // Loop smoothly after a brief pause
        resetSim();
        return;
      }

      simTime += TS;
      const targetC = interpProfile(profile, simTime);

      // Quantize temperature like 12-bit SPI thermocouple: temperature = (res >> 3) * 0.25f
      const measuredC = Math.round(ovenTemp * 4) / 4;
      const inPct = (measuredC / MAX_TEMP_SCALE) * 100.0;
      const setPct = (targetC / MAX_TEMP_SCALE) * 100.0;
      const err = setPct - inPct;

      // Discrete PID with derivative filter N_filter = 100 & clamped anti-windup (0..100%)
      const pTerm = kp * err;
      filtDeriv = (filtDeriv + kd * N_FILTER * (err - prevErr)) / (1 + N_FILTER * TS);
      const candidateI = integral + ki * TS * err;
      const rawOut = pTerm + candidateI + filtDeriv;
      const clampedOut = Math.max(0, Math.min(100, rawOut));

      // Anti-windup conditional integration
      if ((rawOut === clampedOut) || (rawOut > 100 && err < 0) || (rawOut < 0 && err > 0)) {
        integral = Math.max(-25, Math.min(100, candidateI));
      }
      prevErr = err;
      heaterPower = clampedOut;

      // Delayed SSR heating power into thermal chamber model (FOPDT)
      delayLine.push(heaterPower);
      const effectivePower = delayLine.shift();

      // Thermal dynamics: heating capacity + convective/radiative cooling
      const heatRate = (effectivePower / 100.0) * 6.4; // °C/s at 100% SSR duty
      const coolingCoeff = simTime > profile.bands[2].end ? 0.0155 : 0.0085;
      const lossRate = coolingCoeff * (ovenTemp - AMBIENT);
      const noise = (Math.random() - 0.5) * 0.14;
      ovenTemp = Math.max(AMBIENT, ovenTemp + (heatRate - lossRate) * TS + noise);

      history.push({
        t: simTime,
        actual: ovenTemp,
        target: targetC,
        pwm: heaterPower,
      });
    };

    // Build DOM
    container.innerHTML = `
      <div class="rf-root">
        <div class="rf-telemetry" aria-live="off">
          <div class="rf-stat">
            <span class="rf-stat__label">Reflow Stage</span>
            <span class="rf-stat__val rf-stage-pill"><span class="rf-stage-dot"></span><span data-rf="stage">PREHEAT</span></span>
          </div>
          <div class="rf-stat">
            <span class="rf-stat__label">Thermocouple (SPI)</span>
            <span class="rf-stat__val rf-stat__val--accent" data-rf="actual">26.0 °C</span>
          </div>
          <div class="rf-stat">
            <span class="rf-stat__label">Target Setpoint</span>
            <span class="rf-stat__val rf-stat__val--gold" data-rf="target">26.0 °C</span>
          </div>
          <div class="rf-stat">
            <span class="rf-stat__label">Tracking Error</span>
            <span class="rf-stat__val" data-rf="error">0.0 °C</span>
          </div>
          <div class="rf-stat">
            <span class="rf-stat__label">LEDC 13-bit PWM</span>
            <span class="rf-stat__val" data-rf="pwm">0% (0)</span>
          </div>
        </div>

        <div class="rf-canvas-wrap">
          <canvas class="rf-canvas" aria-label="Live PID reflow oven temperature and PWM oscilloscope"></canvas>
          <div class="rf-legend">
            <span class="rf-legend__item"><span class="rf-swatch rf-swatch--target"></span>Setpoint</span>
            <span class="rf-legend__item"><span class="rf-swatch rf-swatch--actual"></span>Oven Temp</span>
            <span class="rf-legend__item"><span class="rf-swatch rf-swatch--pwm"></span>SSR Duty</span>
          </div>
        </div>

        <div class="rf-controls-grid">
          <div class="rf-panel">
            <div class="rf-panel__head">
              <span class="rf-panel__title">Simulation &amp; Reflow Profile</span>
              <span class="mono-dim" data-rf="clock">t = 0.0s / 280s</span>
            </div>

            <div class="rf-btn-row">
              <button type="button" class="rf-btn rf-btn--primary" data-rf-action="toggle">Pause</button>
              <button type="button" class="rf-btn" data-rf-action="reset">Reset</button>
              <button type="button" class="rf-btn rf-btn--warn" data-rf-action="door">Open Oven Door (-25°C)</button>
            </div>

            <div class="rf-btn-row">
              <span class="mono-dim">Speed:</span>
              <button type="button" class="rf-btn" data-rf-speed="1">1x</button>
              <button type="button" class="rf-btn is-active" data-rf-speed="8">8x</button>
              <button type="button" class="rf-btn" data-rf-speed="16">16x</button>
              <span class="mono-dim" style="margin-left:auto">Curve:</span>
              <button type="button" class="rf-btn is-active" data-rf-profile="sac305">SAC305</button>
              <button type="button" class="rf-btn" data-rf-profile="sn63">Sn63/Pb37</button>
            </div>
          </div>

          <div class="rf-panel">
            <div class="rf-panel__head">
              <span class="rf-panel__title">Discrete PID Gains (dpid.c)</span>
              <div class="rf-btn-row">
                <button type="button" class="rf-btn is-active" data-rf-preset="zn" title="Ziegler-Nichols gains from iot_oven_main.c">ZN Preset</button>
                <button type="button" class="rf-btn" data-rf-preset="cc" title="Cohen-Coon gains from iot_oven_main.c">CC Preset</button>
              </div>
            </div>

            <div class="rf-sliders">
              <div class="rf-slider-row">
                <label for="rf-kp">Kp</label>
                <input id="rf-kp" type="range" min="1" max="16" step="0.1" value="${kp.toFixed(1)}" />
                <span class="rf-slider-val" data-rf="kp-val">${kp.toFixed(2)}</span>
              </div>
              <div class="rf-slider-row">
                <label for="rf-ki">Ki</label>
                <input id="rf-ki" type="range" min="0" max="6" step="0.05" value="${ki.toFixed(2)}" />
                <span class="rf-slider-val" data-rf="ki-val">${ki.toFixed(2)}</span>
              </div>
              <div class="rf-slider-row">
                <label for="rf-kd">Kd</label>
                <input id="rf-kd" type="range" min="0" max="12" step="0.1" value="${kd.toFixed(1)}" />
                <span class="rf-slider-val" data-rf="kd-val">${kd.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>

        <div class="rf-footer">
          <div class="rf-code-snippet">
            ESP-IDF <code>main/dpid.c</code> &middot; 4 Hz FreeRTOS (<code>Ts=0.25s</code>, <code>N_filter=100</code>) &middot; VSPI 2 MHz (<code>res&gt;&gt;3 * 0.25°C</code>) &middot; LEDC GPIO 21 (<code>out * 81.92</code>)
          </div>
          <a class="rf-repo-link" href="https://github.com/Ellops/iotoven" target="_blank" rel="noopener">Ellops/iotoven &rarr;</a>
        </div>
      </div>
    `;

    const canvas = container.querySelector('.rf-canvas');
    const ctx = canvas.getContext('2d');
    const elStage = container.querySelector('[data-rf="stage"]');
    const elActual = container.querySelector('[data-rf="actual"]');
    const elTarget = container.querySelector('[data-rf="target"]');
    const elError = container.querySelector('[data-rf="error"]');
    const elPwm = container.querySelector('[data-rf="pwm"]');
    const elClock = container.querySelector('[data-rf="clock"]');
    const btnToggle = container.querySelector('[data-rf-action="toggle"]');
    const kpInput = container.querySelector('#rf-kp');
    const kiInput = container.querySelector('#rf-ki');
    const kdInput = container.querySelector('#rf-kd');
    const kpVal = container.querySelector('[data-rf="kp-val"]');
    const kiVal = container.querySelector('[data-rf="ki-val"]');
    const kdVal = container.querySelector('[data-rf="kd-val"]');

    // Pre-simulate ~65 seconds on initial load so the graph looks alive immediately
    resetSim();
    for (let i = 0; i < 240; i++) stepPhysics();

    const syncSliders = () => {
      kpInput.value = kp.toFixed(2);
      kiInput.value = ki.toFixed(2);
      kdInput.value = kd.toFixed(2);
      kpVal.textContent = kp.toFixed(2);
      kiVal.textContent = ki.toFixed(2);
      kdVal.textContent = kd.toFixed(2);
    };

    const updateReadouts = () => {
      const profile = PROFILES[profileKey];
      const targetC = interpProfile(profile, simTime);
      const errC = targetC - ovenTemp;
      const pwm13 = Math.min(8191, Math.round(heaterPower * 81.92));

      elStage.textContent = getStage(profile, simTime);
      elActual.textContent = `${ovenTemp.toFixed(1)} °C`;
      elTarget.textContent = `${targetC.toFixed(1)} °C`;
      elError.textContent = `${errC >= 0 ? '+' : ''}${errC.toFixed(1)} °C`;
      elPwm.textContent = `${Math.round(heaterPower)}% (${pwm13})`;
      elClock.textContent = `t = ${simTime.toFixed(0)}s / ${profile.duration}s`;
    };

    // Canvas sizing
    let width = 600;
    let height = 310;
    const resize = () => {
      const rect = canvas.parentElement.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    };

    const draw = () => {
      const styles = getComputedStyle(document.documentElement);
      const accent = styles.getPropertyValue('--accent').trim() || '#2dd4bf';
      const gold = styles.getPropertyValue('--gold').trim() || '#f59e0b';
      const textMuted = styles.getPropertyValue('--text-muted').trim() || '#6f8298';
      const border = styles.getPropertyValue('--border').trim() || 'rgba(148,163,184,0.16)';
      const isLight = document.documentElement.getAttribute('data-theme') === 'light';

      ctx.clearRect(0, 0, width, height);

      const pad = { top: 34, right: 18, bottom: 32, left: 48 };
      const plotW = Math.max(60, width - pad.left - pad.right);
      const plotH = Math.max(60, height - pad.top - pad.bottom);
      const profile = PROFILES[profileKey];
      const maxTemp = 280;
      const maxT = profile.duration;

      const xOf = (t) => pad.left + (t / maxT) * plotW;
      const yOf = (temp) => pad.top + plotH - (temp / maxTemp) * plotH;

      // Stage background bands
      profile.bands.forEach((b, idx) => {
        const bx = xOf(b.start);
        const bw = xOf(b.end) - bx;
        ctx.fillStyle = idx % 2 === 0
          ? (isLight ? 'rgba(15, 23, 42, 0.025)' : 'rgba(255, 255, 255, 0.02)')
          : 'transparent';
        ctx.fillRect(bx, pad.top, bw, plotH);

        ctx.fillStyle = textMuted;
        ctx.font = '500 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(b.label, bx + bw / 2, pad.top - 10);
      });

      // Horizontal temperature grid lines
      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      [0, 50, 100, 150, 200, 250].forEach((deg) => {
        const y = yOf(deg);
        ctx.beginPath();
        ctx.moveTo(pad.left, y);
        ctx.lineTo(pad.left + plotW, y);
        ctx.stroke();

        ctx.fillStyle = textMuted;
        ctx.font = '400 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'right';
        ctx.fillText(`${deg}°`, pad.left - 8, y + 3);
      });

      // Time axis labels
      ctx.textAlign = 'center';
      for (let t = 0; t <= maxT; t += 60) {
        const x = xOf(t);
        ctx.fillStyle = textMuted;
        ctx.fillText(`${t}s`, x, height - 10);
      }

      // SSR PWM Duty strip along bottom 26% of plot
      if (history.length > 1) {
        ctx.beginPath();
        ctx.moveTo(xOf(history[0].t), pad.top + plotH);
        for (let i = 0; i < history.length; i++) {
          const p = history[i];
          const py = pad.top + plotH - (p.pwm / 100) * (plotH * 0.24);
          ctx.lineTo(xOf(p.t), py);
        }
        ctx.lineTo(xOf(history[history.length - 1].t), pad.top + plotH);
        ctx.closePath();
        ctx.fillStyle = isLight ? 'rgba(14, 165, 233, 0.16)' : 'rgba(56, 189, 248, 0.16)';
        ctx.fill();

        ctx.beginPath();
        for (let i = 0; i < history.length; i++) {
          const p = history[i];
          const py = pad.top + plotH - (p.pwm / 100) * (plotH * 0.24);
          if (i === 0) ctx.moveTo(xOf(p.t), py);
          else ctx.lineTo(xOf(p.t), py);
        }
        ctx.strokeStyle = isLight ? 'rgba(2, 132, 199, 0.65)' : 'rgba(56, 189, 248, 0.6)';
        ctx.lineWidth = 1.25;
        ctx.stroke();
      }

      // Target Setpoint Curve (dashed gold)
      ctx.save();
      ctx.beginPath();
      profile.points.forEach(([pt, py], idx) => {
        if (idx === 0) ctx.moveTo(xOf(pt), yOf(py));
        else ctx.lineTo(xOf(pt), yOf(py));
      });
      ctx.strokeStyle = gold;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 5]);
      ctx.stroke();
      ctx.restore();

      // Door disturbance marker if recent
      if (doorEventT > 0 && doorEventT <= simTime) {
        const dx = xOf(doorEventT);
        ctx.save();
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(dx, pad.top);
        ctx.lineTo(dx, pad.top + plotH);
        ctx.stroke();
        ctx.fillStyle = '#ef4444';
        ctx.font = '600 9.5px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillText('DOOR -25°C', Math.min(dx + 4, pad.left + plotW - 68), pad.top + 14);
        ctx.restore();
      }

      // Actual Simulated Oven Temperature Curve (accent + glow fill)
      if (history.length > 1) {
        const grad = ctx.createLinearGradient(0, pad.top, 0, pad.top + plotH);
        grad.addColorStop(0, isLight ? 'rgba(15, 118, 110, 0.22)' : 'rgba(45, 212, 191, 0.22)');
        grad.addColorStop(1, 'rgba(45, 212, 191, 0.0)');

        ctx.beginPath();
        ctx.moveTo(xOf(history[0].t), pad.top + plotH);
        for (let i = 0; i < history.length; i++) {
          ctx.lineTo(xOf(history[i].t), yOf(history[i].actual));
        }
        ctx.lineTo(xOf(history[history.length - 1].t), pad.top + plotH);
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();

        ctx.beginPath();
        for (let i = 0; i < history.length; i++) {
          const hx = xOf(history[i].t);
          const hy = yOf(history[i].actual);
          if (i === 0) ctx.moveTo(hx, hy);
          else ctx.lineTo(hx, hy);
        }
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2.4;
        ctx.lineJoin = 'round';
        ctx.stroke();

        // Live head dot
        const last = history[history.length - 1];
        const lx = xOf(last.t);
        const ly = yOf(last.actual);
        ctx.beginPath();
        ctx.arc(lx, ly, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = accent;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(lx, ly, 8.5, 0, Math.PI * 2);
        ctx.fillStyle = isLight ? 'rgba(15, 118, 110, 0.2)' : 'rgba(45, 212, 191, 0.24)';
        ctx.fill();
      }
    };

    // Event bindings
    btnToggle.addEventListener('click', () => {
      running = !running;
      btnToggle.textContent = running ? 'Pause' : 'Resume';
    });

    container.querySelector('[data-rf-action="reset"]').addEventListener('click', () => {
      resetSim();
      updateReadouts();
      draw();
    });

    container.querySelector('[data-rf-action="door"]').addEventListener('click', () => {
      ovenTemp = Math.max(AMBIENT, ovenTemp - 25);
      doorEventT = simTime;
      updateReadouts();
      draw();
    });

    container.querySelectorAll('[data-rf-speed]').forEach((btn) => {
      btn.addEventListener('click', () => {
        speed = Number(btn.dataset.rfSpeed) || 8;
        container.querySelectorAll('[data-rf-speed]').forEach((b) => b.classList.toggle('is-active', b === btn));
      });
    });

    container.querySelectorAll('[data-rf-profile]').forEach((btn) => {
      btn.addEventListener('click', () => {
        profileKey = btn.dataset.rfProfile;
        container.querySelectorAll('[data-rf-profile]').forEach((b) => b.classList.toggle('is-active', b === btn));
        resetSim();
        updateReadouts();
        draw();
      });
    });

    container.querySelectorAll('[data-rf-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const preset = TUNING_PRESETS[btn.dataset.rfPreset];
        if (!preset) return;
        kp = preset.kp;
        ki = preset.ki;
        kd = preset.kd;
        syncSliders();
        container.querySelectorAll('[data-rf-preset]').forEach((b) => b.classList.toggle('is-active', b === btn));
      });
    });

    const onSliderChange = () => {
      kp = parseFloat(kpInput.value);
      ki = parseFloat(kiInput.value);
      kd = parseFloat(kdInput.value);
      kpVal.textContent = kp.toFixed(2);
      kiVal.textContent = ki.toFixed(2);
      kdVal.textContent = kd.toFixed(2);
      container.querySelectorAll('[data-rf-preset]').forEach((b) => b.classList.remove('is-active'));
    };

    kpInput.addEventListener('input', onSliderChange);
    kiInput.addEventListener('input', onSliderChange);
    kdInput.addEventListener('input', onSliderChange);

    // Animation loop (paused when scrolled out of view or hidden tab)
    let rafId = null;
    let lastFrame = performance.now();
    let acc = 0;

    const tick = (now) => {
      const dt = Math.min(0.1, (now - lastFrame) / 1000);
      lastFrame = now;

      if (running && isVisible && container.offsetParent !== null) {
        acc += dt * speed;
        let stepped = false;
        while (acc >= TS) {
          stepPhysics();
          acc -= TS;
          stepped = true;
        }
        if (stepped) {
          updateReadouts();
          draw();
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    const ro = new ResizeObserver(resize);
    ro.observe(canvas.parentElement);

    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries.some((e) => e.isIntersecting);
      },
      { threshold: 0.05 }
    );
    io.observe(container);

    const mo = new MutationObserver(() => draw());
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    resize();
    updateReadouts();
    rafId = requestAnimationFrame(tick);

    container._rfCleanup = () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
    };
  };
})();
