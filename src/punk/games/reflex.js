/* =========================================================================
   GAME 01 / REFLEX RIOT
   30 seconds. Acid tiles. Click, tap or press 1–9. Chain hits for multipliers.
   ========================================================================= */

import { fitCanvas, getBest, saveBest, clamp, isTypingTarget, claimGame, releaseGame } from './util.js';

const BEST_KEY = 'envision.reflex.best';
const DURATION = 30;

export function mountReflex(root, { audio = null } = {}) {
  if (!root) return null;
  const listeners = new AbortController();

  root.innerHTML = `
    <div class="game-shell reflex-shell">
      <div class="game-hud">
        <span class="game-hud-item">SCORE <b data-score>0</b></span>
        <span class="game-hud-item">TIME <b data-time>30</b></span>
        <span class="game-hud-item">CHAIN <b data-combo>×1</b></span>
        <span class="game-hud-item game-best" data-best>BEST ${getBest(BEST_KEY)}</span>
      </div>
      <div class="game-screen reflex-screen">
        <canvas aria-label="Reflex Riot. A three by three grid. Hit the lit tile."></canvas>
        <div class="game-overlay" data-overlay>
          <p class="game-kicker mono">REFLEX RIOT / 30 SECONDS / LOCAL BEST</p>
          <h4 class="game-title display">HIT THE ACID.<br />AVOID THE NOISE.</h4>
          <p class="game-brief">A tile lights up. Hit it before it burns out. Chain hits to raise the multiplier. Wrong tiles break the chain.</p>
          <button class="btn acid" type="button" data-start>START THE RIOT</button>
          <p class="game-tiny mono">CLICK / TAP A TILE · OR PRESS 1–9</p>
        </div>
      </div>
      <div class="game-help">
        <span>Click, tap or press 1–9. Empty hits reset the chain.</span>
        <span class="game-controls mono">1—9 / POINTER</span>
      </div>
    </div>`;

  const rootBooth = root.closest('.game-booth');
  const statusEl = rootBooth?.querySelector('[data-status]');
  const canvas = root.querySelector('canvas');
  const overlay = root.querySelector('[data-overlay]');
  const scoreEl = root.querySelector('[data-score]');
  const timeEl = root.querySelector('[data-time]');
  const comboEl = root.querySelector('[data-combo]');
  const bestEl = root.querySelector('[data-best]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const S = {
    state: 'idle',
    score: 0,
    best: getBest(BEST_KEY),
    combo: 1,
    time: DURATION,
    active: -1,
    activeUntil: 0,
    nextAt: 0,
    last: 0,
    shake: 0,
    flash: 0,
    hitTile: -1,
    hitAt: 0,
    feedback: [],
    hits: 0,
    misses: 0,
  };

  let width = 0;
  let height = 0;
  let tiles = [];
  let raf = 0;

  const fit = fitCanvas(canvas, (w, h) => {
    width = w;
    height = h;
    layout();
    draw();
  });

  const ctx = fit.ctx;

  function setStatus(text) {
    if (statusEl) statusEl.textContent = text;
  }

  function updateHud() {
    scoreEl.textContent = String(S.score);
    timeEl.textContent = String(Math.max(0, Math.ceil(S.time)));
    comboEl.textContent = `×${S.combo}`;
    bestEl.textContent = `BEST ${S.best}`;
  }

  function layout() {
    const pad = Math.max(16, Math.min(width, height) * 0.06);
    const top = 46;
    const gap = Math.max(7, Math.min(width, height) * 0.018);
    const size = Math.min(
      (width - pad * 2 - gap * 2) / 3,
      (height - top - pad - gap * 2) / 3,
    );
    const ox = (width - (size * 3 + gap * 2)) / 2;
    const oy = top + (height - top - pad - (size * 3 + gap * 2)) / 2;
    tiles = [];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        tiles.push({ x: ox + c * (size + gap), y: oy + r * (size + gap), w: size, h: size });
      }
    }
  }

  function spawn(now) {
    let next = Math.floor(Math.random() * 9);
    if (next === S.active) next = (next + 1 + Math.floor(Math.random() * 8)) % 9;
    S.active = next;
    const ramp = clamp((DURATION - S.time) / DURATION, 0, 1);
    S.activeUntil = now + (900 - ramp * 340 + Math.random() * 180);
    audio?.sfx('tick');
  }

  function addFeedback(text, color, x = width / 2, y = height * 0.35) {
    S.feedback.push({ text, color, x, y, life: 1, max: 1 });
  }

  function strike(now, index) {
    if (S.state !== 'running' || index < 0) return;
    if (index === S.active) {
      const points = 10 * S.combo;
      S.score += points;
      S.hits++;
      S.hitTile = index;
      S.hitAt = now;
      S.flash = 1;
      const tile = tiles[index];
      addFeedback(`+${points}`, '#e2ff00', tile.x + tile.w / 2, tile.y + tile.h * 0.28);
      S.combo = Math.min(6, S.combo + 1);
      audio?.sfx(S.combo >= 4 ? 'perfect' : 'hit');
      S.active = -1;
      S.nextAt = now + 130 + Math.random() * 190;
      updateHud();
    } else {
      S.misses++;
      S.combo = 1;
      S.score = Math.max(0, S.score - 3);
      S.shake = reduced ? 0 : 1;
      const tile = tiles[index];
      if (tile) addFeedback('NOISE', '#ff2f1f', tile.x + tile.w / 2, tile.y + tile.h * 0.28);
      audio?.sfx('miss');
      S.active = -1;
      S.nextAt = now + 220;
      updateHud();
    }
  }

  function end() {
    S.state = 'over';
    releaseGame('reflex');
    setStatus('OVER');
    const result = saveBest(BEST_KEY, S.score);
    S.best = result.best;
    updateHud();
    const rank = S.score >= 700 ? 'CORRIDOR LEGEND'
      : S.score >= 450 ? 'CERTIFIED MENACE'
        : S.score >= 260 ? 'NOISE MAKER'
          : S.score >= 120 ? 'WIDE AWAKE'
            : 'JUST WARMING UP';
    overlay.innerHTML = `
      <p class="game-kicker mono">RIOT OVER / ${S.hits} HITS / ${S.misses} NOISE</p>
      <h4 class="game-title display">${result.isBest ? 'NEW<br />PERSONAL<br />BEST.' : 'SIGNAL<br />SURVIVED.'}</h4>
      <p class="game-score-big"><span>${S.score}</span> <small>POINTS · ${rank}</small></p>
      <p class="game-brief">${result.isBest ? 'That is the best run saved in this browser. There is no global table, so the only person to beat is you.' : `Your local best is ${S.best}. Run it again.`}</p>
      <button class="btn acid" type="button" data-start>RUN IT AGAIN</button>
      <p class="game-tiny mono">PERSONAL BEST / THIS BROWSER ONLY</p>`;
    overlay.classList.remove('is-hidden');
    audio?.sfx('over');
    draw();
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
    claimGame('reflex', halt);
    S.state = 'running';
    S.score = 0;
    S.combo = 1;
    S.time = DURATION;
    S.active = -1;
    S.last = performance.now();
    S.nextAt = S.last + 500;
    S.feedback.length = 0;
    S.hits = 0;
    S.misses = 0;
    S.hitTile = -1;
    S.shake = 0;
    setStatus('LIVE');
    overlay.classList.add('is-hidden');
    updateHud();
    audio?.ensure();
    audio?.sfx('start');
    if (!raf) raf = requestAnimationFrame(loop);
    draw();
  }

  function loop(now) {
    raf = requestAnimationFrame(loop);
    if (S.state !== 'running') return;
    const dt = clamp((now - S.last) / 1000, 0, 0.05);
    S.last = now;
    S.time -= dt;
    S.shake = Math.max(0, S.shake - dt * 6);
    S.flash = Math.max(0, S.flash - dt * 5);

    if (S.time <= 0) {
      S.time = 0;
      updateHud();
      end();
      return;
    }

    if (S.active >= 0 && now > S.activeUntil) {
      S.active = -1;
      S.combo = 1;
      S.score = Math.max(0, S.score - 2);
      S.misses++;
      S.shake = reduced ? 0 : 0.6;
      addFeedback('TOO SLOW', '#ff2f1f', width / 2, height * 0.16);
      audio?.sfx('miss');
      S.nextAt = now + 350;
      updateHud();
    }

    if (S.active < 0 && now >= S.nextAt) spawn(now);

    for (const item of S.feedback) {
      item.life -= dt * 1.5;
      item.y -= dt * 34;
    }
    S.feedback = S.feedback.filter((f) => f.life > 0);
    updateHud();
    draw(now);
  }

  function draw(now = performance.now()) {
    if (!width || !height) return;
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    if (S.shake > 0) {
      const amount = S.shake * 3;
      ctx.translate((Math.random() - 0.5) * amount, (Math.random() - 0.5) * amount);
    }

    ctx.fillStyle = '#0d0d0a';
    ctx.fillRect(-8, -8, width + 16, height + 16);
    ctx.strokeStyle = 'rgba(244,238,225,0.055)';
    ctx.lineWidth = 1;
    for (let x = 0; x < width; x += 36) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke();
    }
    for (let y = 0; y < height; y += 36) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke();
    }

    // Timer bar.
    const barY = 22;
    const barW = width - 48;
    ctx.fillStyle = 'rgba(244,238,225,0.12)';
    ctx.fillRect(24, barY, barW, 5);
    ctx.fillStyle = S.time < 8 ? '#ff2f1f' : '#e2ff00';
    ctx.fillRect(24, barY, barW * (S.time / DURATION), 5);

    const activeNow = S.active;
    tiles.forEach((tile, i) => {
      const active = i === activeNow;
      const recentlyHit = i === S.hitTile && now - S.hitAt < 220;
      ctx.fillStyle = active ? '#e2ff00' : recentlyHit ? '#79ff9c' : '#18170f';
      ctx.fillRect(tile.x, tile.y, tile.w, tile.h);
      ctx.strokeStyle = active ? '#ff2f1f' : recentlyHit ? '#79ff9c' : 'rgba(244,238,225,0.22)';
      ctx.lineWidth = active || recentlyHit ? 4 : 1;
      ctx.strokeRect(tile.x + 1.5, tile.y + 1.5, tile.w - 3, tile.h - 3);

      if (active) {
        // offset shadow + star
        ctx.fillStyle = '#ff2f1f';
        ctx.fillRect(tile.x + 6, tile.y + 6, tile.w - 12, tile.h - 12);
        ctx.fillStyle = '#e2ff00';
        ctx.fillRect(tile.x + 2, tile.y + 2, tile.w - 12, tile.h - 12);
        ctx.fillStyle = '#0a0a09';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '700 38px "Anton", Impact, sans-serif';
        ctx.fillText('✶', tile.x + tile.w / 2, tile.y + tile.h / 2);
      } else {
        ctx.fillStyle = 'rgba(244,238,225,0.22)';
        ctx.font = '500 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(String(i + 1).padStart(2, '0'), tile.x + 10, tile.y + 9);
      }
    });

    // Combo + status.
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = S.combo > 1 ? '#e2ff00' : 'rgba(244,238,225,0.5)';
    ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.fillText(`CHAIN ×${S.combo}`, 24, height - 14);
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(244,238,225,0.45)';
    ctx.fillText(S.state === 'running' ? 'FIND THE LIT TILE' : 'PRESS START', width - 24, height - 14);

    for (const item of S.feedback) {
      ctx.globalAlpha = clamp(item.life, 0, 1);
      ctx.fillStyle = item.color;
      ctx.textAlign = 'center';
      ctx.font = '700 20px "JetBrains Mono", monospace';
      ctx.fillText(item.text, item.x, item.y);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function indexFromEvent(event) {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * (width / rect.width);
    const y = (event.clientY - rect.top) * (height / rect.height);
    return tiles.findIndex((t) => x >= t.x && x <= t.x + t.w && y >= t.y && y <= t.y + t.h);
  }

  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    if (S.state !== 'running') return;
    const index = indexFromEvent(event);
    if (index >= 0) strike(performance.now(), index);
  });

  window.addEventListener('keydown', (event) => {
    if (isTypingTarget(event.target)) return;
    if (S.state !== 'running') return;
    if (/^[1-9]$/.test(event.key)) {
      event.preventDefault();
      strike(performance.now(), Number(event.key) - 1);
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
      halt(); releaseGame('reflex'); listeners.abort();
      cancelAnimationFrame(raf);
      fit.destroy();
    },
  };
}

export default mountReflex;
