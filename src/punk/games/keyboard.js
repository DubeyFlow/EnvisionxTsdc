/* =========================================================================
   GAME 02 / KEYBOARD CHAOS
   A four-lane rhythm set. D F J K or touch lanes. No backing track required.
   ========================================================================= */

import { fitCanvas, getBest, saveBest, clamp, isTypingTarget, claimGame, releaseGame } from './util.js';

const BEST_KEY = 'envision.keyboard.best';
const LANES = ['D', 'F', 'J', 'K'];
const LANE_COLORS = ['#e2ff00', '#ff2f1f', '#e9e0cc', '#79ff9c'];
const PERFECT = 0.1;
const GOOD = 0.22;
const WINDOW = 0.27;

export function mountKeyboard(root, { audio = null } = {}) {
  if (!root) return null;
  const listeners = new AbortController();

  root.innerHTML = `
    <div class="game-shell keyboard-shell">
      <div class="game-hud">
        <span class="game-hud-item">SCORE <b data-score>0</b></span>
        <span class="game-hud-item">COMBO <b data-combo>0</b></span>
        <span class="game-hud-item">ACC <b data-acc>100%</b></span>
        <span class="game-hud-item game-best" data-best>BEST ${getBest(BEST_KEY)}</span>
      </div>
      <div class="game-screen keyboard-screen">
        <canvas aria-label="Keyboard Chaos. Four lanes. Press D F J K when notes reach the line."></canvas>
        <div class="game-overlay" data-overlay>
          <p class="game-kicker mono">KEYBOARD CHAOS / 4 LANES / ONE TAKE</p>
          <h4 class="game-title display">CATCH THE<br />FREQUENCY.</h4>
          <p class="game-brief">Notes fall toward the acid line. Hit D F J K — or tap the lanes — as each note lands. Perfect timing pays more. Misses break the combo.</p>
          <button class="btn acid" type="button" data-start>START THE SET</button>
          <p class="game-tiny mono">D · F · J · K / TOUCH LANES</p>
        </div>
      </div>
      <div class="game-help">
        <span>D F J K or tap the four lanes. Timing is the whole game.</span>
        <span class="game-controls mono">D F J K</span>
      </div>
    </div>`;

  const rootBooth = root.closest('.game-booth');
  const statusEl = rootBooth?.querySelector('[data-status]');
  const canvas = root.querySelector('canvas');
  const overlay = root.querySelector('[data-overlay]');
  const scoreEl = root.querySelector('[data-score]');
  const comboEl = root.querySelector('[data-combo]');
  const accEl = root.querySelector('[data-acc]');
  const bestEl = root.querySelector('[data-best]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const S = {
    state: 'idle',
    score: 0,
    best: getBest(BEST_KEY),
    combo: 0,
    maxCombo: 0,
    hits: 0,
    misses: 0,
    elapsed: 0,
    last: 0,
    notes: [],
    feedback: [],
    laneFlash: [0, 0, 0, 0],
    beatFlash: 0,
    lastBeat: -1,
  };

  let width = 0;
  let height = 0;
  let raf = 0;

  const fit = fitCanvas(canvas, (w, h) => {
    width = w;
    height = h;
    draw();
  });
  const ctx = fit.ctx;

  function setStatus(text) {
    if (statusEl) statusEl.textContent = text;
  }

  function accuracy() {
    const judged = S.hits + S.misses;
    return judged ? Math.round((S.hits / judged) * 100) : 100;
  }

  function updateHud() {
    scoreEl.textContent = String(S.score);
    comboEl.textContent = String(S.combo);
    accEl.textContent = `${accuracy()}%`;
    bestEl.textContent = `BEST ${S.best}`;
  }

  function laneGeometry() {
    const laneW = width / 4;
    const hitY = height * 0.81;
    return { laneW, hitY };
  }

  function buildChart() {
    const notes = [];
    const start = 2.4;
    const beat = 0.5;
    const beats = 74;
    let lastLane = -1;
    for (let i = 4; i < beats; i++) {
      const t = start + i * beat;
      const density = i < 16 ? 0.55 : i < 40 ? 0.76 : 0.9;
      if (Math.random() > density) continue;
      let lane = Math.floor(Math.random() * 4);
      if (lane === lastLane) lane = (lane + 1 + Math.floor(Math.random() * 3)) % 4;
      lastLane = lane;
      notes.push({ lane, time: t, judged: false, result: '' });
      if (i > 34 && Math.random() < 0.18) {
        notes.push({ lane: (lane + 2) % 4, time: t, judged: false, result: '' });
      }
    }
    S.notes = notes.sort((a, b) => a.time - b.time);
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
    claimGame('keyboard', halt);
    buildChart();
    S.state = 'running';
    S.score = 0;
    S.combo = 0;
    S.maxCombo = 0;
    S.hits = 0;
    S.misses = 0;
    S.elapsed = 0;
    S.last = performance.now();
    S.feedback.length = 0;
    S.laneFlash = [0, 0, 0, 0];
    S.lastBeat = -1;
    setStatus('LIVE');
    overlay.classList.add('is-hidden');
    updateHud();
    audio?.ensure();
    audio?.sfx('start');
    if (!raf) raf = requestAnimationFrame(loop);
    draw();
  }

  function addFeedback(lane, text, color) {
    const { hitY } = laneGeometry();
    S.feedback.push({ lane, text, color, y: hitY - 8, life: 1 });
  }

  function judge(lane) {
    if (S.state !== 'running') return;
    S.laneFlash[lane] = 1;
    let best = null;
    let bestDelta = Infinity;
    for (const note of S.notes) {
      if (note.judged || note.lane !== lane) continue;
      const delta = Math.abs(note.time - S.elapsed);
      if (delta <= WINDOW && delta < bestDelta) {
        best = note;
        bestDelta = delta;
      }
    }
    if (!best) {
      S.combo = 0;
      addFeedback(lane, 'EMPTY', '#9c9282');
      updateHud();
      return;
    }

    best.judged = true;
    if (bestDelta <= PERFECT) {
      best.result = 'PERFECT';
      S.hits++;
      S.combo++;
      S.maxCombo = Math.max(S.maxCombo, S.combo);
      const points = Math.round(100 * (1 + Math.min(S.combo, 20) * 0.04));
      S.score += points;
      addFeedback(lane, 'PERFECT', '#e2ff00');
      audio?.sfx('perfect');
    } else if (bestDelta <= GOOD) {
      best.result = 'GOOD';
      S.hits++;
      S.combo++;
      S.maxCombo = Math.max(S.maxCombo, S.combo);
      S.score += Math.round(60 * (1 + Math.min(S.combo, 20) * 0.03));
      addFeedback(lane, 'GOOD', '#79ff9c');
      audio?.sfx('hit');
    } else {
      best.result = 'EDGE';
      S.misses++;
      S.combo = 0;
      addFeedback(lane, 'OFF BEAT', '#ff2f1f');
      audio?.sfx('miss');
    }
    updateHud();
  }

  function end() {
    S.state = 'over';
    releaseGame('keyboard');
    setStatus('OVER');
    const result = saveBest(BEST_KEY, S.score);
    S.best = result.best;
    updateHud();
    const acc = accuracy();
    const rank = acc >= 95 ? 'MACHINE HEARING'
      : acc >= 85 ? 'FREQUENCY NATIVE'
        : acc >= 70 ? 'LOUD AND LUCKY'
          : 'EAR STILL LOADING';
    overlay.innerHTML = `
      <p class="game-kicker mono">SET COMPLETE / ${acc}% ACCURACY / ${S.maxCombo} MAX COMBO</p>
      <h4 class="game-title display">${result.isBest ? 'NEW<br />PERSONAL<br />BEST.' : 'THE SET<br />IS DONE.'}</h4>
      <p class="game-score-big"><span>${S.score}</span> <small>POINTS · ${rank}</small></p>
      <p class="game-brief">${result.isBest ? 'Saved locally. No account, no global ranking, no one to impress but your next run.' : `Your local best is ${S.best}. The frequency is still out there.`}</p>
      <button class="btn acid" type="button" data-start>PLAY ANOTHER SET</button>
      <p class="game-tiny mono">PERSONAL BEST / THIS BROWSER ONLY</p>`;
    overlay.classList.remove('is-hidden');
    audio?.sfx('over');
    draw();
  }

  function loop(now) {
    raf = requestAnimationFrame(loop);
    if (S.state !== 'running') return;
    const dt = clamp((now - S.last) / 1000, 0, 0.05);
    S.last = now;
    S.elapsed += dt;

    const beatIndex = Math.floor(S.elapsed / 0.5);
    if (beatIndex !== S.lastBeat) {
      S.lastBeat = beatIndex;
      S.beatFlash = 1;
    }
    S.beatFlash = Math.max(0, S.beatFlash - dt * 3.6);
    S.laneFlash = S.laneFlash.map((v) => Math.max(0, v - dt * 5));
    for (const f of S.feedback) {
      f.life -= dt * 1.8;
      f.y -= dt * 26;
    }
    S.feedback = S.feedback.filter((f) => f.life > 0);

    for (const note of S.notes) {
      if (!note.judged && S.elapsed > note.time + WINDOW) {
        note.judged = true;
        note.result = 'MISS';
        S.misses++;
        S.combo = 0;
        addFeedback(note.lane, 'MISS', '#ff2f1f');
        audio?.sfx('miss');
        updateHud();
      }
    }

    const lastNote = S.notes[S.notes.length - 1];
    if (lastNote && S.elapsed > lastNote.time + 1.35) {
      end();
      return;
    }
    draw();
  }

  function draw() {
    if (!width || !height) return;
    const { laneW, hitY } = laneGeometry();
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#0c0b0a';
    ctx.fillRect(0, 0, width, height);

    // Lanes.
    for (let i = 0; i < 4; i++) {
      const x = i * laneW;
      ctx.fillStyle = i % 2 ? 'rgba(244,238,225,0.035)' : 'rgba(244,238,225,0.015)';
      ctx.fillRect(x, 0, laneW, height);
      if (S.laneFlash[i] > 0) {
        ctx.globalAlpha = S.laneFlash[i] * 0.13;
        ctx.fillStyle = LANE_COLORS[i];
        ctx.fillRect(x, 0, laneW, height);
        ctx.globalAlpha = 1;
      }
      ctx.strokeStyle = 'rgba(244,238,225,0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(244,238,225,0.14)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(width, 0);
    ctx.stroke();

    // Beat ladder.
    ctx.strokeStyle = 'rgba(244,238,225,0.06)';
    for (let d = 0; d < 4; d++) {
      const t = ((S.elapsed / 2) % 1);
      const y = ((d + t) / 4) * hitY;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Hit line.
    ctx.fillStyle = 'rgba(226,255,0,0.1)';
    ctx.fillRect(0, hitY - 2, width, 4);
    ctx.fillStyle = S.beatFlash > 0.3 ? '#e2ff00' : 'rgba(226,255,0,0.72)';
    ctx.fillRect(0, hitY - 1, width, 2);

    // Lane target circles + labels.
    for (let i = 0; i < 4; i++) {
      const cx = i * laneW + laneW / 2;
      ctx.strokeStyle = LANE_COLORS[i];
      ctx.globalAlpha = 0.7;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, hitY, Math.min(laneW * 0.19, 20), 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#f4eee1';
      ctx.font = '700 13px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(LANES[i], cx, hitY + Math.min(laneW * 0.19, 20) + 13);
    }

    // Notes.
    const travel = 1900; // ms from top to hit line
    const nowMs = S.elapsed * 1000;
    for (const note of S.notes) {
      if (note.judged) continue;
      const dtMs = note.time * 1000 - nowMs;
      if (dtMs > travel) continue;
      const y = hitY * (1 - dtMs / travel);
      if (y < -30) continue;
      const noteW = laneW * 0.56;
      const x = note.lane * laneW + laneW / 2 - noteW / 2;
      const h = Math.max(10, Math.min(22, laneW * 0.2));
      ctx.fillStyle = '#0a0a09';
      ctx.fillRect(x + 3, y - h / 2 + 3, noteW, h);
      ctx.fillStyle = LANE_COLORS[note.lane];
      ctx.fillRect(x, y - h / 2, noteW, h);
      ctx.fillStyle = 'rgba(10,10,9,0.65)';
      ctx.fillRect(x + 6, y - 1, noteW - 12, 2);
    }

    // Progress.
    const lastNote = S.notes[S.notes.length - 1];
    const progress = lastNote ? clamp(S.elapsed / (lastNote.time + 1.35), 0, 1) : 0;
    ctx.fillStyle = 'rgba(244,238,225,0.08)';
    ctx.fillRect(0, 0, width, 3);
    ctx.fillStyle = '#ff2f1f';
    ctx.fillRect(0, 0, width * progress, 3);

    // Feedback.
    for (const f of S.feedback) {
      const x = f.lane * laneW + laneW / 2;
      ctx.globalAlpha = clamp(f.life, 0, 1);
      ctx.fillStyle = f.color;
      ctx.font = '700 14px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(f.text, x, f.y);
    }
    ctx.globalAlpha = 1;

    if (S.state === 'running' && S.elapsed < 2.2) {
      ctx.fillStyle = 'rgba(10,10,9,0.55)';
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = '#e2ff00';
      ctx.font = '700 28px "Anton", Impact, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(S.elapsed < 1.2 ? 'READY' : 'LISTEN', width / 2, height * 0.42);
      ctx.fillStyle = 'rgba(244,238,225,0.65)';
      ctx.font = '500 11px "JetBrains Mono", monospace';
      ctx.fillText('D · F · J · K', width / 2, height * 0.48);
    }

    if (S.state === 'idle') {
      ctx.fillStyle = 'rgba(244,238,225,0.45)';
      ctx.font = '500 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('WAITING FOR INPUT', width / 2, height - 20);
    }
    void reduced;
  }

  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    if (S.state !== 'running') return;
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * (width / rect.width);
    const lane = clamp(Math.floor(x / (width / 4)), 0, 3);
    judge(lane);
  });

  window.addEventListener('keydown', (event) => {
    if (isTypingTarget(event.target)) return;
    if (S.state !== 'running' || event.repeat) return;
    const key = event.key.toLowerCase();
    const lane = LANES.findIndex((l) => l.toLowerCase() === key);
    if (lane >= 0) {
      event.preventDefault();
      judge(lane);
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
      halt(); releaseGame('keyboard'); listeners.abort();
      cancelAnimationFrame(raf);
      fit.destroy();
    },
  };
}

export default mountKeyboard;
