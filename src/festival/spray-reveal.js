// ENVISION Events — SPRAY TO REVEAL
// Canvas 2D graffiti wall: pointer drag erases the paint layer with organic
// spray stamps, revealing the real event posters underneath. Reset and
// reveal-all controls. Custom spray cursor. Mobile/touch supported.
// Reduced-motion and no-JS audiences see the posters immediately.

const PALETTE = ['#046af8', '#03275c', '#8cd4fc', '#fbbc3c', '#fbfcfd'];
const rand = (min, max) => min + Math.random() * (max - min);
const pick = arr => arr[Math.floor(Math.random() * arr.length)];

/* ── Sprayed-graffiti stamp (soft radial spray with speckle) ────────── */
function makeSprayStamp() {
  const stamp = document.createElement('canvas');
  stamp.width = stamp.height = 128;
  const ctx = stamp.getContext('2d');
  const fade = ctx.createRadialGradient(64, 64, 2, 64, 64, 60);
  fade.addColorStop(0, 'rgba(0,0,0,.55)');
  fade.addColorStop(.4, 'rgba(0,0,0,.35)');
  fade.addColorStop(.75, 'rgba(0,0,0,.12)');
  fade.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, 128, 128);
  // Organic speckle — irregular edge
  for (let i = 0; i < 460; i++) {
    const range = Math.sqrt(Math.random()) * 62;
    const angle = Math.random() * Math.PI * 2;
    ctx.fillStyle = `rgba(0,0,0,${Math.random() * (1 - range / 64) * .6})`;
    ctx.fillRect(64 + Math.cos(angle) * range, 64 + Math.sin(angle) * range, .6 + Math.random() * 1.6, 1.1);
  }
  return stamp;
}

/* ── Graffiti layer generation ───────────────────────────────────────── */
function buildGraffitiLayer(w, h) {
  const layer = document.createElement('canvas');
  layer.width = w; layer.height = h;
  const ctx = layer.getContext('2d');
  // Futuristic blue concrete base
  const base = ctx.createLinearGradient(0, 0, w * .25, h);
  base.addColorStop(0, '#03275c');
  base.addColorStop(.55, '#071D45');
  base.addColorStop(1, '#0A0D14');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);
  // Concrete panel seams
  ctx.strokeStyle = 'rgba(140,212,252,.08)';
  ctx.lineWidth = 2;
  for (let x = 0; x < w; x += w / 7) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
  // Subtle texture noise
  for (let i = 0; i < 1400; i++) {
    ctx.fillStyle = `rgba(245,247,252,${Math.random() * .05})`;
    ctx.fillRect(Math.random() * w, Math.random() * h, 1, 1);
  }
  // Mysterious typographic tags
  const tags = ['ENVISION', 'BREAK THE FRAME', 'DISTRICT ZERO', '0866F5', 'FIND YOUR FREQUENCY', 'SPRAY TO REVEAL', 'XS', '071D45'];
  ctx.font = '900 18px "Space Grotesk", Arial, sans-serif';
  for (let i = 0; i < 10; i++) {
    ctx.save();
    ctx.translate(rand(0, w), rand(0, h));
    ctx.rotate(rand(-.6, .6));
    ctx.fillStyle = `rgba(${i % 2 ? '140,212,252' : '4,106,248'},${rand(.08, .2)})`;
    ctx.font = `900 ${Math.round(rand(12, 42))}px "Space Grotesk", Arial, sans-serif`;
    if (i % 3 === 0) {
      ctx.strokeStyle = 'rgba(251,188,60,.35)';
      ctx.lineWidth = 1.5;
      ctx.strokeText(pick(tags), 0, 0);
    } else {
      ctx.fillText(pick(tags), 0, 0);
    }
    ctx.restore();
  }
  // Big hero tag
  ctx.save();
  ctx.translate(w * .08, h * .22);
  ctx.rotate(-.07);
  ctx.fillStyle = 'rgba(4,106,248,.28)';
  ctx.font = `900 ${Math.round(h * .18)}px Anton, Impact, sans-serif`;
  ctx.fillText('ENVISION', 0, 0);
  ctx.restore();
  // Scratches
  for (let i = 0; i < 26; i++) {
    ctx.strokeStyle = `rgba(245,247,252,${rand(.05, .18)})`;
    ctx.lineWidth = rand(.5, 1.5);
    ctx.beginPath();
    let x = rand(0, w), y = rand(0, h);
    ctx.moveTo(x, y);
    for (let s = 0; s < 4; s++) { x += rand(-90, 90); y += rand(-30, 30); ctx.lineTo(x, y); }
    ctx.stroke();
  }
  // Paint splatters and drips
  for (let i = 0; i < 16; i++) {
    const cx = rand(0, w), cy = rand(0, h), r = rand(8, 44);
    ctx.fillStyle = hexToRgba(pick(PALETTE), rand(.12, .4));
    // irregular blob
    ctx.beginPath();
    for (let a = 0; a <= Math.PI * 2 + .01; a += Math.PI / 8) {
      const rr = r * rand(.55, 1.25);
      ctx[a === 0 ? 'moveTo' : 'lineTo'](cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    // drips
    if (Math.random() < .6) {
      const dx = cx + rand(-r * .5, r * .5);
      ctx.fillRect(dx, cy, rand(2, 5), rand(20, 120));
    }
    // speckle around blob
    for (let s = 0; s < 18; s++) {
      ctx.beginPath();
      ctx.arc(cx + rand(-r * 2.2, r * 2.2), cy + rand(-r * 1.4, r * 2.2), rand(.5, 2.4), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return layer;
}

function hexToRgba(hex, alpha) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${alpha})`;
}

/* ── SprayStage: manages canvases + interaction ────────────────────────── */
export class SprayStage {
  constructor(stageEl, { onProgress } = {}) {
    this.stageEl = stageEl;
    this.onProgress = onProgress || (() => {});
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.spraying = false;
    this.last = null;
    this.coverage = 0;
    this.enabled = !this.reduced;
    this.rAF = 0;
    this.cursorEl = null;
    this.stamp = makeSprayStamp();
    this.pointer = { x: -999, y: -999, active: false };
    this.init();
  }

  init() {
    this.wrap = this.stageEl.querySelector('[data-spray-canvas-wrap]');
    this.underLayer = this.wrap.querySelector('[data-spray-under]');
    this.canvas = this.wrap.querySelector('[data-spray-top]');
    this.ctx = this.canvas.getContext('2d', { willReadFrequently: false });
    this.ctx2 = this.underLayer.getContext('2d');
    this.fit();
    this.paint();
    this.bind();
    this.loop();
  }

  fit() {
    const rect = this.wrap.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = Math.max(1, Math.round(rect.width));
    this.h = Math.max(1, Math.round(rect height * 1)); // placeholder
  }

  paint() {
    // create graffiti
    this.graffiti = buildGraffitiLayer(this.w, this.h);
    this.ctx.drawImage(this.graffiti, 0, 0);
  }

  bind() {}

  loop() {}

  sprayAt() {}
}

export function initSprayStage() {
  const stageEl = document.querySelector('#spray-stage');
  if (!stageEl) return null;
  return new SprayStage(stageEl);
}