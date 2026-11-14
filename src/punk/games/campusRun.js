/* =========================================================================
   GAME 03 / CAMPUS RUN
   A perspective corridor runner. Three lanes, signal tokens, red barriers.
   Canvas 2.5D: real collision, real speed ramp, no fake 3D claims.
   ========================================================================= */

import { fitCanvas, getBest, saveBest, clamp, isTypingTarget, claimGame, releaseGame } from './util.js';

const BEST_KEY = 'envision.campusrun.best';
const LANE_SPREAD_FAR = 0.025;
const LANE_SPREAD_NEAR = 0.19;

export function mountCampusRun(root, { audio = null } = {}) {
  if (!root) return null;
  const listeners = new AbortController();

  root.innerHTML = `
    <div class="game-shell run-shell">
      <div class="game-hud">
        <span class="game-hud-item">SCORE <b data-score>0</b></span>
        <span class="game-hud-item">SIGNALS <b data-tokens>0</b></span>
        <span class="game-hud-item">DIST <b data-dist>0m</b></span>
        <span class="game-hud-item game-best" data-best>BEST ${getBest(BEST_KEY)}</span>
      </div>
      <div class="game-screen run-screen">
        <canvas aria-label="Campus Run. A three lane corridor. Collect signal tokens, avoid red barriers."></canvas>
        <div class="game-overlay" data-overlay>
          <p class="game-kicker mono">CAMPUS RUN / THREE LANES / NO FINISH LINE</p>
          <h4 class="game-title display">RUN THE<br />CORRIDOR.</h4>
          <p class="game-brief">Collect acid signal tokens. Dodge red barriers. Switch lanes with arrows, A / D, the buttons below, or a swipe. Three hits and the run ends.</p>
          <button class="btn acid" type="button" data-start>START RUNNING</button>
          <p class="game-tiny mono">← → / A D / SWIPE</p>
        </div>
      </div>
      <div class="game-help">
        <span>Collect tokens. Dodge barriers. Speed keeps climbing.</span>
        <span class="run-controls">
          <button type="button" data-run-left aria-label="Move left">◀</button>
          <span class="run-lives mono" data-lives aria-label="Three lives">♥♥♥</span>
          <button type="button" data-run-right aria-label="Move right">▶</button>
        </span>
      </div>
    </div>`;

  const rootBooth = root.closest('.game-booth');
  const statusEl = rootBooth?.querySelector('[data-status]');
  const canvas = root.querySelector('canvas');
  const overlay = root.querySelector('[data-overlay]');
  const scoreEl = root.querySelector('[data-score]');
  const tokenEl = root.querySelector('[data-tokens]');
  const distEl = root.querySelector('[data-dist]');
  const bestEl = root.querySelector('[data-best]');
  const livesEl = root.querySelector('[data-lives]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const S = {
    state: 'idle',
    score: 0,
    best: getBest(BEST_KEY),
    tokens: 0,
    distance: 0,
    hearts: 3,
    lane: 1,
    targetLane: 1,
    speed: 0.36,
    elapsed: 0,
    last: 0,
    nextSpawn: 0,
    objects: [],
    runTime: 0,
    invuln: 0,
    flash: 0,
    flashColor: '#ff2f1f',
    shake: 0,
    feedback: [],
  };

  let width = 0;
  let height = 0;
  let raf = 0;
  let pointerStart = null;

  const fit = fitCanvas(canvas, (w, h) => {
    width = w;
    height = h;
    draw();
  });
  const ctx = fit.ctx;

  const far = () => ({
    x: width * 0.365,
    y: height * 0.25,
    w: width * 0.27,
    h: height * 0.2,
  });

  const floorY = (t) => {
    const f = far();
    return f.y + f.h + (height * 0.985 - (f.y + f.h)) * t;
  };
  const laneSpread = (t) => width * (LANE_SPREAD_FAR + (LANE_SPREAD_NEAR - LANE_SPREAD_FAR) * t);
  const laneX = (lane, t) => width / 2 + (lane - 1) * laneSpread(t);
  const depthT = (d) => Math.pow(clamp(d, 0, 1.08), 1.4);
  const scaleAt = (t) => 0.16 + t * 1.02;

  function setStatus(text) {
    if (statusEl) statusEl.textContent = text;
  }

  function updateHud() {
    scoreEl.textContent = String(Math.floor(S.score));
    tokenEl.textContent = String(S.tokens);
    distEl.textContent = `${Math.floor(S.distance)}m`;
    bestEl.textContent = `BEST ${S.best}`;
    livesEl.textContent = '♥'.repeat(Math.max(0, S.hearts)) + '♡'.repeat(Math.max(0, 3 - S.hearts));
    livesEl.setAttribute('aria-label', `${S.hearts} lives remaining`);
  }

  function move(dir) {
    if (S.state === 'idle' || S.state === 'over') return;
    const next = clamp(Math.round(S.targetLane) + dir, 0, 2);
    if (next === S.targetLane) return;
    S.targetLane = next;
    audio?.sfx('tick');
  }

  function halt() {
    if (S.state !== 'running') return;
    S.state = 'idle';
    setStatus('READY');
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    overlay.classList.remove('is-hidden');
    updateHud();
    draw();
  }

  function start() {
    claimGame('campusrun', halt);
    S.state = 'running';
    S.score = 0;
    S.tokens = 0;
    S.distance = 0;
    S.hearts = 3;
    S.lane = 1;
    S.targetLane = 1;
    S.speed = 0.36;
    S.elapsed = 0;
    S.last = performance.now();
    S.nextSpawn = 0.8;
    S.objects.length = 0;
    S.runTime = 0;
    S.invuln = 0;
    S.flash = 0;
    S.shake = 0;
    S.feedback.length = 0;
    setStatus('LIVE');
    overlay.classList.add('is-hidden');
    updateHud();
    audio?.ensure();
    audio?.sfx('start');
    if (!raf) raf = requestAnimationFrame(loop);
    draw();
  }

  function end() {
    S.state = 'over';
    releaseGame('campusrun');
    setStatus('OVER');
    const result = saveBest(BEST_KEY, S.score);
    S.best = result.best;
    updateHud();
    const rank = S.score >= 2400 ? 'CAMPUS GHOST'
      : S.score >= 1400 ? 'CORRIDOR REGULAR'
        : S.score >= 700 ? 'SIGNAL CHASER'
          : 'FINDING THE WAY';
    overlay.innerHTML = `
      <p class="game-kicker mono">RUN OVER / ${S.tokens} SIGNALS / ${Math.floor(S.distance)} METRES</p>
      <h4 class="game-title display">${result.isBest ? 'NEW<br />PERSONAL<br />BEST.' : 'THE HALLS<br />GOT YOU.'}</h4>
      <p class="game-score-big"><span>${Math.floor(S.score)}</span> <small>POINTS · ${rank}</small></p>
      <p class="game-brief">${result.isBest ? 'Saved locally. No global leaderboard, no fake crowd — just your best line through the corridor.' : `Your local best is ${S.best}. The corridor has more to give.`}</p>
      <button class="btn acid" type="button" data-start>RUN AGAIN</button>
      <p class="game-tiny mono">PERSONAL BEST / THIS BROWSER ONLY</p>`;
    overlay.classList.remove('is-hidden');
    audio?.sfx('over');
  }

  function addFeedback(text, color) {
    S.feedback.push({ text, color, life: 1 });
  }

  function spawn() {
    const lane = Math.floor(Math.random() * 3);
    const roll = Math.random();
    const type = roll < 0.46 ? 'token' : roll < 0.94 ? 'barrier' : 'token';
    S.objects.push({
      lane,
      d: 0,
      type,
      checked: false,
      wobble: Math.random() * Math.PI * 2,
    });
  }

  function hitBarrier() {
    if (S.invuln > 0) return;
    S.hearts--;
    S.invuln = 1.35;
    S.flash = 1;
    S.flashColor = '#ff2f1f';
    S.shake = reduced ? 0 : 1;
    addFeedback('CRASH', '#ff2f1f');
    audio?.sfx('crash');
    updateHud();
    if (S.hearts <= 0) end();
  }

  function collectToken() {
    S.tokens++;
    S.score += 50;
    S.flash = 0.5;
    S.flashColor = '#e2ff00';
    addFeedback('+50 SIGNAL', '#e2ff00');
    audio?.sfx('pickup');
    updateHud();
  }

  function loop(now) {
    raf = requestAnimationFrame(loop);
    if (S.state !== 'running') return;
    const dt = clamp((now - S.last) / 1000, 0, 0.05);
    S.last = now;
    S.elapsed += dt;
    S.runTime += dt;
    S.speed = 0.36 + clamp(S.elapsed / 75, 0, 1) * 0.38;
    S.distance += S.speed * 26 * dt;
    S.score += S.speed * 9 * dt;
    S.lane += (S.targetLane - S.lane) * (1 - Math.exp(-dt * 12));
    S.invuln = Math.max(0, S.invuln - dt);
    S.flash = Math.max(0, S.flash - dt * 3.2);
    S.shake = Math.max(0, S.shake - dt * 4.5);
    for (const f of S.feedback) {
      f.life -= dt * 1.4;
    }
    S.feedback = S.feedback.filter((f) => f.life > 0);

    S.nextSpawn -= dt;
    if (S.nextSpawn <= 0) {
      spawn();
      S.nextSpawn = Math.max(0.32, 0.72 - S.elapsed * 0.004) * (0.75 + Math.random() * 0.55);
    }

    for (const obj of S.objects) {
      obj.d += dt * S.speed;
      if (!obj.checked && obj.d >= 0.87) {
        obj.checked = true;
        const collisionLane = clamp(Math.round(S.lane), 0, 2);
        if (obj.lane === collisionLane) {
          if (obj.type === 'barrier') hitBarrier();
          else collectToken();
        }
      }
    }
    S.objects = S.objects.filter((o) => o.d < 1.1);
    updateHud();
    draw();
  }

  function drawCorridor() {
    const f = far();
    const farBottom = f.y + f.h;

    ctx.fillStyle = '#090908';
    ctx.fillRect(0, 0, width, height);

    // Far opening / campus night beyond the corridor.
    ctx.fillStyle = '#1a0d0a';
    ctx.fillRect(f.x, f.y, f.w, f.h);
    ctx.fillStyle = '#0a0a09';
    ctx.fillRect(f.x + 4, f.y + 4, f.w - 8, f.h - 8);
    // blocky skyline
    ctx.fillStyle = '#2a211b';
    const sky = [
      [0.08, 0.35, 0.18], [0.3, 0.18, 0.2], [0.55, 0.45, 0.16], [0.75, 0.25, 0.2],
    ];
    sky.forEach(([x, y, w]) => {
      const bx = f.x + 6 + (f.w - 12) * x;
      const bh = (f.h - 12) * y;
      const bw = (f.w - 12) * w;
      ctx.fillRect(bx, f.y + f.h - 7 - bh, bw, bh);
    });
    ctx.fillStyle = '#e2ff00';
    ctx.font = '700 8px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('TSDC / NIGHT', f.x + f.w / 2, f.y + f.h - 14);
    ctx.fillStyle = '#ff2f1f';
    ctx.fillRect(f.x + 6, f.y + f.h - 6, f.w - 12, 2);

    // Ceiling.
    ctx.fillStyle = '#0d0c0a';
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(width, 0);
    ctx.lineTo(f.x + f.w, f.y); ctx.lineTo(f.x, f.y);
    ctx.closePath(); ctx.fill();
    // Floor.
    ctx.fillStyle = '#17140f';
    ctx.beginPath();
    ctx.moveTo(0, height); ctx.lineTo(width, height);
    ctx.lineTo(f.x + f.w, farBottom); ctx.lineTo(f.x, farBottom);
    ctx.closePath(); ctx.fill();
    // Walls.
    ctx.fillStyle = '#13110e';
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(f.x, f.y); ctx.lineTo(f.x, farBottom); ctx.lineTo(0, height);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#15120f';
    ctx.beginPath();
    ctx.moveTo(width, 0); ctx.lineTo(f.x + f.w, f.y); ctx.lineTo(f.x + f.w, farBottom); ctx.lineTo(width, height);
    ctx.closePath(); ctx.fill();

    // Ceiling ribs.
    for (let i = 0; i < 5; i++) {
      const t = (i / 5 + (S.runTime * 0.24) % 1) % 1;
      const y = (1 - t) * f.y;
      const lx = f.x - (f.x) * t;
      const rx = width - (width - (f.x + f.w)) * t;
      ctx.strokeStyle = `rgba(244,238,225,${0.05 + t * 0.12})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(lx, y);
      ctx.lineTo(rx, y);
      ctx.stroke();
    }

    // Floor perspective grid, moving toward the viewer.
    const offset = (S.runTime * S.speed * 1.8) % 1;
    ctx.strokeStyle = 'rgba(244,238,225,0.08)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 9; i++) {
      const t = (i / 9 + offset) % 1;
      const y = floorY(t);
      const spread = laneSpread(t) * 1.5;
      ctx.beginPath();
      ctx.moveTo(width / 2 - spread, y);
      ctx.lineTo(width / 2 + spread, y);
      ctx.stroke();
    }
    [-1.5, -0.5, 0.5, 1.5].forEach((boundary) => {
      ctx.beginPath();
      ctx.moveTo(width / 2, farBottom);
      ctx.lineTo(width / 2 + boundary * laneSpread(1), height * 0.985);
      ctx.stroke();
    });

    // Wall panels and posters moving past.
    const panelOffset = (S.runTime * S.speed * 1.2) % 1;
    for (let i = 0; i < 6; i++) {
      const t1 = (i / 6 + panelOffset) % 1;
      const t2 = t1 + 1 / 6;
      if (t2 > 1.03) continue;
      const a = clamp(t1, 0, 1);
      const b = clamp(t2, 0, 1);
      // left wall panel
      const xa = f.x * (1 - a);
      const xb = f.x * (1 - b);
      const ta = f.y * (1 - a);
      const tb = f.y * (1 - b);
      const ba = farBottom + (height - farBottom) * a;
      const bb = farBottom + (height - farBottom) * b;
      ctx.fillStyle = i % 2 ? 'rgba(244,238,225,0.025)' : 'rgba(255,47,31,0.035)';
      ctx.beginPath();
      ctx.moveTo(xa, ta); ctx.lineTo(xb, tb); ctx.lineTo(xb, bb); ctx.lineTo(xa, ba);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(244,238,225,0.08)';
      ctx.stroke();

      // poster / door on the left
      const px1 = xa + (xb - xa) * 0.12;
      const px2 = xa + (xb - xa) * 0.62;
      const py1 = ta + (ba - ta) * 0.24;
      const py2 = ta + (ba - ta) * 0.64;
      ctx.fillStyle = i % 3 === 0 ? '#ff2f1f' : i % 3 === 1 ? '#e2ff00' : '#2b261f';
      ctx.beginPath();
      ctx.moveTo(px1, py1); ctx.lineTo(px2, ta + (bb - tb) * 0.24 + (tb - ta));
      ctx.lineTo(px2, ta + (bb - tb) * 0.64 + (tb - ta)); ctx.lineTo(px1, py2);
      ctx.closePath(); ctx.fill();
      // right wall seam
      const rxa = f.x + f.w + (width - f.x - f.w) * a;
      const rxb = f.x + f.w + (width - f.x - f.w) * b;
      ctx.strokeStyle = 'rgba(244,238,225,0.08)';
      ctx.beginPath();
      ctx.moveTo(rxa, ta); ctx.lineTo(rxb, tb);
      ctx.stroke();
    }

    // Wall trim lines.
    ctx.strokeStyle = 'rgba(255,47,31,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, height * 0.62);
    ctx.lineTo(f.x, farBottom);
    ctx.moveTo(width, height * 0.62);
    ctx.lineTo(f.x + f.w, farBottom);
    ctx.stroke();

    // Ceiling lights.
    const lightOffset = (S.runTime * S.speed * 0.78) % 1;
    for (let i = 0; i < 4; i++) {
      const t = (i / 4 + lightOffset) % 1;
      const y = (1 - t) * f.y + 6;
      const w = width * 0.1 * (1 - t * 0.55);
      ctx.fillStyle = `rgba(226,255,0,${0.3 + (1 - t) * 0.55})`;
      ctx.fillRect(width / 2 - w / 2, y, w, 3 + (1 - t) * 2);
    }
  }

  function drawObject(obj) {
    const t = depthT(obj.d);
    const x = laneX(obj.lane, t);
    const y = floorY(t);
    const scale = scaleAt(t);
    if (y < far().y + far().h - 2) return;

    // shadow
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.beginPath();
    ctx.ellipse(x, y + 2, width * 0.055 * scale, height * 0.012 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    if (obj.type === 'token') {
      const lift = height * 0.115 * scale;
      const r = width * 0.022 * scale;
      const wobble = Math.sin(S.runTime * 5 + obj.wobble) * height * 0.012 * scale;
      ctx.save();
      ctx.translate(x, y - lift + wobble);
      ctx.rotate(Math.PI / 4 + S.runTime * 1.6);
      ctx.fillStyle = '#0a0a09';
      ctx.fillRect(-r + 3, -r + 3, r * 2, r * 2);
      ctx.fillStyle = '#e2ff00';
      ctx.fillRect(-r, -r, r * 2, r * 2);
      ctx.fillStyle = '#0a0a09';
      ctx.fillRect(-r * 0.28, -r * 0.28, r * 0.56, r * 0.56);
      ctx.restore();
      ctx.strokeStyle = 'rgba(226,255,0,0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(x, y - lift + wobble, r * 1.8, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      const bw = width * 0.15 * scale;
      const bh = height * 0.16 * scale;
      ctx.fillStyle = '#ff2f1f';
      ctx.fillRect(x - bw / 2, y - bh, bw, bh);
      ctx.fillStyle = '#0a0a09';
      ctx.fillRect(x - bw / 2 + 3, y - bh + 3, bw - 6, 5 * scale);
      ctx.save();
      ctx.beginPath();
      ctx.rect(x - bw / 2, y - bh, bw, bh);
      ctx.clip();
      ctx.strokeStyle = 'rgba(10,10,9,0.75)';
      ctx.lineWidth = Math.max(2, 5 * scale);
      for (let k = -2; k < 5; k++) {
        ctx.beginPath();
        ctx.moveTo(x - bw / 2 + k * 12 * scale, y);
        ctx.lineTo(x - bw / 2 + k * 12 * scale + bh * 0.8, y - bh);
        ctx.stroke();
      }
      ctx.restore();
      ctx.strokeStyle = '#0a0a09';
      ctx.lineWidth = 2;
      ctx.strokeRect(x - bw / 2, y - bh, bw, bh);
    }
  }

  function drawPlayer() {
    const t = 0.93;
    const x = laneX(S.lane, t);
    const y = floorY(t);
    const scale = (height * 0.115) / 44;
    if (S.invuln > 0 && Math.floor(S.invuln * 14) % 2 === 0) return;
    const stride = Math.sin(S.runTime * 14);

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 27, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // legs
    ctx.strokeStyle = '#e9e0cc';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-5, -16); ctx.lineTo(-8 + stride * 8, 0);
    ctx.moveTo(5, -16); ctx.lineTo(8 - stride * 8, 0);
    ctx.stroke();

    // body
    ctx.fillStyle = '#e2ff00';
    ctx.beginPath();
    ctx.moveTo(-13, -44); ctx.lineTo(13, -44); ctx.lineTo(10, -14); ctx.lineTo(-10, -14);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ff2f1f';
    ctx.fillRect(-14, -39, 28, 7);

    // arms
    ctx.strokeStyle = '#e9e0cc';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-12, -38); ctx.lineTo(-20 - stride * 6, -24);
    ctx.moveTo(12, -38); ctx.lineTo(20 + stride * 6, -24);
    ctx.stroke();

    // head
    ctx.fillStyle = '#f4eee1';
    ctx.beginPath();
    ctx.arc(0, -53, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0a0a09';
    ctx.fillRect(-6, -56, 12, 4);
    // a little signal flag
    ctx.strokeStyle = '#f4eee1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(16, -35); ctx.lineTo(16, -64);
    ctx.stroke();
    ctx.fillStyle = '#e2ff00';
    ctx.beginPath();
    ctx.moveTo(16, -64); ctx.lineTo(29, -59); ctx.lineTo(16, -54);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function draw() {
    if (!width || !height) return;
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    if (S.shake > 0) {
      const amount = S.shake * 5;
      ctx.translate((Math.random() - 0.5) * amount, (Math.random() - 0.5) * amount);
    }
    drawCorridor();

    const sorted = [...S.objects].sort((a, b) => a.d - b.d);
    for (const obj of sorted) drawObject(obj);
    drawPlayer();

    // Lane indicators on the floor near the player.
    for (let lane = 0; lane < 3; lane++) {
      const x = laneX(lane, 0.96);
      const activeLane = Math.abs(S.lane - lane) < 0.4;
      ctx.fillStyle = activeLane ? 'rgba(226,255,0,0.5)' : 'rgba(244,238,225,0.18)';
      ctx.fillRect(x - 12, height - 8, 24, 2);
    }

    // Feedback.
    S.feedback.forEach((f, i) => {
      ctx.globalAlpha = clamp(f.life, 0, 1);
      ctx.fillStyle = f.color;
      ctx.font = '700 16px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(f.text, width / 2, height * 0.36 - i * 22);
    });
    ctx.globalAlpha = 1;

    if (S.flash > 0) {
      ctx.globalAlpha = S.flash * 0.22;
      ctx.fillStyle = S.flashColor;
      ctx.fillRect(0, 0, width, height);
      ctx.globalAlpha = 1;
    }

    if (S.state === 'running' && S.elapsed < 1.2) {
      ctx.fillStyle = 'rgba(10,10,9,0.5)';
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = '#e2ff00';
      ctx.font = '700 26px "Anton", Impact, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('RUN', width / 2, height * 0.46);
    }
    ctx.restore();
  }

  canvas.addEventListener('pointerdown', (event) => {
    if (S.state !== 'running') return;
    event.preventDefault();
    pointerStart = { x: event.clientX, y: event.clientY, t: performance.now() };
  });
  canvas.addEventListener('pointerup', (event) => {
    if (S.state !== 'running' || !pointerStart) return;
    event.preventDefault();
    const dx = event.clientX - pointerStart.x;
    const dy = event.clientY - pointerStart.y;
    if (Math.abs(dx) > 26 && Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 1 : -1);
    else if (Math.hypot(dx, dy) < 22) {
      const rect = canvas.getBoundingClientRect();
      move(event.clientX - rect.left < rect.width / 2 ? -1 : 1);
    }
    pointerStart = null;
  });
  canvas.addEventListener('pointercancel', () => { pointerStart = null; });

  root.querySelector('[data-run-left]')?.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    move(-1);
  });
  root.querySelector('[data-run-right]')?.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    move(1);
  });

  window.addEventListener('keydown', (event) => {
    if (isTypingTarget(event.target)) return;
    if (S.state !== 'running') return;
    if (event.key === 'ArrowLeft' || event.key.toLowerCase() === 'a') {
      event.preventDefault();
      move(-1);
    } else if (event.key === 'ArrowRight' || event.key.toLowerCase() === 'd') {
      event.preventDefault();
      move(1);
    }
  }, { signal: listeners.signal });

  overlay.addEventListener('click', (event) => {
    if (event.target.closest('[data-start]')) start();
  });

  updateHud();
  draw();
  if (raf) cancelAnimationFrame(raf);
  raf = requestAnimationFrame(loop);

  return {
    start,
    destroy() {
      halt(); releaseGame('campusrun'); listeners.abort();
      cancelAnimationFrame(raf);
      fit.destroy();
    },
  };
}

export default mountCampusRun;
