/* Shared plumbing for the four arcade games. */

export const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
export const lerp = (a, b, t) => a + (b - a) * t;

/* Only one booth may run at a time. Starting a game stops the previous one. */
let activeGame = null;

export function claimGame(id, stop) {
  if (activeGame && activeGame.id !== id) activeGame.stop?.();
  activeGame = { id, stop };
}

export function releaseGame(id) {
  if (activeGame?.id === id) activeGame = null;
}

export function isActiveGame(id) {
  return activeGame?.id === id;
}

export function getBest(key) {
  try {
    const value = Number(localStorage.getItem(key));
    return Number.isFinite(value) && value > 0 ? value : 0;
  } catch {
    return 0;
  }
}

export function saveBest(key, value) {
  const current = getBest(key);
  if (value <= current) return { best: current, isBest: false };
  try { localStorage.setItem(key, String(Math.round(value))); } catch { /* ignore */ }
  return { best: Math.round(value), isBest: true };
}

export function fitCanvas(canvas, onResize) {
  const ctx = canvas.getContext('2d');
  let width = 0;
  let height = 0;
  let dpr = 1;

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    width = Math.max(1, rect.width);
    height = Math.max(1, rect.height);
    dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    onResize?.(width, height);
  };

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  // Defer the first sizing until after callers have read `ctx` from this object.
  queueMicrotask(resize);

  return {
    ctx,
    get width() { return width; },
    get height() { return height; },
    resize,
    destroy() { observer.disconnect(); },
  };
}

export function setCanvasFont(ctx, size, family = '"JetBrains Mono", monospace', weight = '500') {
  ctx.font = `${weight} ${size}px ${family}`;
}

export function isTypingTarget(target) {
  if (!(target instanceof HTMLElement)) return false;
  return /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable;
}

export function shellTemplate({ bestLabel = 'BEST 0', help = '', controls = '' } = {}) {
  return `
    <div class="game-shell">
      <div class="game-hud">
        <span class="game-hud-item">SCORE <b data-score>0</b></span>
        <span class="game-hud-item" data-time-wrap>TIME <b data-time>30</b></span>
        <span class="game-hud-item">COMBO <b data-combo>×1</b></span>
        <span class="game-hud-item game-best" data-best>${bestLabel}</span>
      </div>
      <div class="game-screen">
        <canvas aria-label="Game canvas"></canvas>
        <div class="game-overlay" data-overlay></div>
      </div>
      <div class="game-help">
        <span>${help}</span>
        ${controls ? `<span class="game-controls">${controls}</span>` : ''}
      </div>
    </div>`;
}

export function setOverlay(overlay, html, { hidden = false } = {}) {
  if (!overlay) return;
  overlay.innerHTML = html;
  overlay.classList.toggle('is-hidden', hidden);
}
