// ENVISION Events — SPRAY TO REVEAL (Canvas 2D Masking Stage)
// Renders a futuristic blue concrete wall with layered graffiti, paint splatters,
// scratches, and mysterious typography. Pointer/touch drag erases the layer
// using organic spray stamps, revealing the experimental event exhibition underneath.

const PALETTE = ['#0866F5', '#046AF8', '#03275C', '#071D45', '#8CD4FC', '#F5F7FC', '#0A0D14'];
const rand = (min, max) => min + Math.random() * (max - min);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

function hexRgba(hex, alpha) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

/* ── Organic Spray Stamp (soft radial core + irregular speckle halo) ──── */
function makeSprayStamp() {
  const size = 144;
  const half = size / 2;
  const stamp = document.createElement('canvas');
  stamp.width = stamp.height = size;
  const ctx = stamp.getContext('2d');

  const grad = ctx.createRadialGradient(half, half, 4, half, half, half - 6);
  grad.addColorStop(0, 'rgba(0,0,0,0.88)');
  grad.addColorStop(0.38, 'rgba(0,0,0,0.62)');
  grad.addColorStop(0.7, 'rgba(0,0,0,0.22)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Irregular spray droplets for organic reveal edges
  for (let i = 0; i < 520; i++) {
    const r = Math.pow(Math.random(), 0.65) * (half - 2);
    const a = Math.random() * Math.PI * 2;
    const dropSize = 0.8 + Math.random() * 2.2;
    const alpha = Math.max(0.08, (1 - r / half) * 0.78);
    ctx.fillStyle = `rgba(0,0,0,${alpha})`;
    ctx.beginPath();
    ctx.arc(half + Math.cos(a) * r, half + Math.sin(a) * r, dropSize, 0, Math.PI * 2);
    ctx.fill();
  }
  return stamp;
}

/* ── Futuristic Blue Concrete & Graffiti Wall Texture ─────────────────── */
function paintGraffitiWall(ctx, w, h) {
  // 1. Concrete base gradient (midnight blue -> cobalt -> deep black)
  const base = ctx.createLinearGradient(0, 0, w * 0.4, h);
  base.addColorStop(0, '#071D45');
  base.addColorStop(0.45, '#03275C');
  base.addColorStop(0.85, '#061534');
  base.addColorStop(1, '#0A0D14');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);

  // 2. Architectural concrete panel seams & tie-rod holes
  const cols = Math.max(4, Math.round(w / 240));
  const rows = Math.max(3, Math.round(h / 260));
  const cellW = w / cols;
  const cellH = h / rows;

  ctx.strokeStyle = 'rgba(140, 212, 252, 0.1)';
  ctx.lineWidth = 1.5;
  for (let c = 1; c < cols; c++) {
    const x = Math.round(c * cellW);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let r = 1; r < rows; r++) {
    const y = Math.round(r * cellH);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Tie-rod concrete dimples
  ctx.fillStyle = 'rgba(10, 13, 20, 0.45)';
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      ctx.beginPath();
      ctx.arc(c * cellW + 24, r * cellH + 24, 3, 0, Math.PI * 2);
      ctx.arc((c + 1) * cellW - 24, r * cellH + 24, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 3. Concrete grain & weathering speckles
  const grainCount = Math.min(4500, Math.round((w * h) / 380));
  for (let i = 0; i < grainCount; i++) {
    ctx.fillStyle = i % 3 === 0
      ? `rgba(140, 212, 252, ${rand(0.02, 0.07)})`
      : `rgba(10, 13, 20, ${rand(0.08, 0.22)})`;
    ctx.fillRect(Math.random() * w, Math.random() * h, rand(1, 2.5), rand(1, 2.5));
  }

  // 4. Electric blue & cyan atmospheric mist clouds
  for (let i = 0; i < 6; i++) {
    const cx = rand(w * 0.1, w * 0.9);
    const cy = rand(h * 0.1, h * 0.9);
    const rad = rand(140, 340);
    const mist = ctx.createRadialGradient(cx, cy, 10, cx, cy, rad);
    mist.addColorStop(0, i % 2 === 0 ? 'rgba(8, 102, 245, 0.22)' : 'rgba(140, 212, 252, 0.12)');
    mist.addColorStop(1, 'rgba(8, 102, 245, 0)');
    ctx.fillStyle = mist;
    ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
  }

  // 5. Giant architectural stencil typography
  ctx.save();
  ctx.translate(w * 0.05, Math.min(h * 0.34, 320));
  ctx.rotate(-0.055);
  ctx.fillStyle = 'rgba(8, 102, 245, 0.26)';
  ctx.font = `400 ${Math.round(Math.min(w * 0.2, 240))}px EnvisionDisplay, Impact, sans-serif`;
  ctx.fillText('ENVISION', 0, 0);
  ctx.strokeStyle = 'rgba(140, 212, 252, 0.28)';
  ctx.lineWidth = 2;
  ctx.strokeText('ENVISION', 6, 6);
  ctx.restore();

  // 6. Mysterious layered graffiti tags & stencil codes
  const tags = [
    'BREAK THE FRAME',
    'SPRAY TO REVEAL',
    'FIND YOUR FREQUENCY',
    '0866F5 // COBALT',
    'DAY 01 / DAY 02',
    'TSDC MUMBAI',
    'UNDERGROUND EXHIBITION',
    'SIGNAL LOCKED',
    'OFFICIAL EVENT PROGRAMME',
  ];
  for (let i = 0; i < 16; i++) {
    ctx.save();
    ctx.translate(rand(w * 0.04, w * 0.82), rand(80, Math.max(220, h - 80)));
    ctx.rotate(rand(-0.28, 0.28));
    const size = Math.round(rand(16, 48));
    ctx.font = `700 ${size}px SpaceGrotesk, Arial, sans-serif`;
    const label = tags[i % tags.length];
    if (i % 3 === 0) {
      ctx.strokeStyle = 'rgba(140, 212, 252, 0.35)';
      ctx.lineWidth = 1.4;
      ctx.strokeText(label, 0, 0);
    } else if (i % 3 === 1) {
      ctx.fillStyle = 'rgba(245, 247, 252, 0.14)';
      ctx.fillText(label, 0, 0);
    } else {
      ctx.fillStyle = 'rgba(8, 102, 245, 0.32)';
      ctx.fillText(label, 0, 0);
    }
    ctx.restore();
  }

  // 7. Scratches & etched concrete marks
  for (let i = 0; i < 38; i++) {
    ctx.strokeStyle = i % 2 === 0
      ? `rgba(245, 247, 252, ${rand(0.08, 0.24)})`
      : `rgba(140, 212, 252, ${rand(0.1, 0.28)})`;
    ctx.lineWidth = rand(0.6, 1.8);
    ctx.beginPath();
    let x = rand(0, w);
    let y = rand(0, h);
    ctx.moveTo(x, y);
    const segs = 3 + Math.floor(rand(1, 5));
    for (let s = 0; s < segs; s++) {
      x += rand(-110, 110);
      y += rand(-36, 36);
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // 8. Paint splatters & vertical drips
  for (let i = 0; i < 24; i++) {
    const cx = rand(20, w - 20);
    const cy = rand(20, h - 40);
    const r = rand(10, 42);
    const color = pick(PALETTE);
    ctx.fillStyle = hexRgba(color, rand(0.18, 0.5));

    ctx.beginPath();
    for (let a = 0; a <= Math.PI * 2 + 0.01; a += Math.PI / 7) {
      const rr = r * rand(0.5, 1.35);
      const px = cx + Math.cos(a) * rr;
      const py = cy + Math.sin(a) * rr;
      if (a === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();

    // Vertical paint drips
    if (Math.random() < 0.7) {
      const dripCount = 1 + Math.floor(Math.random() * 3);
      for (let d = 0; d < dripCount; d++) {
        const dx = cx + rand(-r * 0.6, r * 0.6);
        ctx.fillRect(dx, cy, rand(1.5, 4.5), rand(28, 140));
      }
    }

    // Fine splatter dots around the impact
    for (let s = 0; s < 16; s++) {
      ctx.beginPath();
      ctx.arc(
        cx + rand(-r * 2.4, r * 2.4),
        cy + rand(-r * 1.8, r * 2.4),
        rand(0.7, 2.8),
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  }

  // 9. Central stencil prompt near top of the wall so users know to spray
  const promptY = Math.min(210, h * 0.28);
  ctx.save();
  ctx.translate(w / 2, promptY);
  ctx.fillStyle = 'rgba(10, 13, 20, 0.72)';
  ctx.strokeStyle = 'rgba(140, 212, 252, 0.6)';
  ctx.lineWidth = 1.5;
  const boxW = Math.min(w - 40, 440);
  const boxH = 74;
  ctx.fillRect(-boxW / 2, -boxH / 2, boxW, boxH);
  ctx.strokeRect(-boxW / 2, -boxH / 2, boxW, boxH);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#8CD4FC';
  ctx.font = '700 11px SpaceGrotesk, Arial, sans-serif';
  ctx.fillText('CONCRETE WALL // GRAFFITI OVERLAY ACTIVE', 0, -14);
  ctx.fillStyle = '#F5F7FC';
  ctx.font = '700 16px SpaceGrotesk, Arial, sans-serif';
  ctx.fillText('CLICK & DRAG TO SPRAY — REVEAL POSTERS', 0, 12);
  ctx.restore();
}

export class SprayStage {
  constructor(stageEl, { onProgress = () => {}, onComplete = () => {}, onClickThrough = () => {} } = {}) {
    this.stageEl = stageEl;
    this.onProgress = onProgress;
    this.onComplete = onComplete;
    this.onClickThrough = onClickThrough;

    this.reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    this.canvas = stageEl.querySelector('[data-spray-top]');
    this.cursorEl = stageEl.querySelector('[data-spray-cursor]');
    this.ctx = this.canvas?.getContext('2d', { willReadFrequently: true }) || null;
    this.stamp = makeSprayStamp();
    this.maskCanvas = document.createElement('canvas');
    this.maskCtx = this.maskCanvas.getContext('2d');

    this.w = 1;
    this.h = 1;
    this.dpr = 1;
    this.dragging = false;
    this.dragDist = 0;
    this.last = null;
    this.cleared = false;
    this.coverage = 0;

    // 32x24 coarse coverage grid for fast O(1) progress tracking
    this.gridCols = 32;
    this.gridRows = 24;
    this.grid = new Uint8Array(this.gridCols * this.gridRows);
    this.clearedCells = 0;

    this.abort = new AbortController();
    this.init();
  }

  init() {
    if (!this.canvas || !this.ctx) {
      this.revealAll({ instant: true });
      return;
    }

    this.fit();
    if (this.reduced) {
      this.revealAll({ instant: true });
    } else {
      this.paintWall();
    }
    this.bind();
  }

  fit() {
    const rect = this.stageEl.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.w = Math.max(1, Math.round(rect.width));
    this.h = Math.max(1, Math.round(rect.height));

    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    this.canvas.style.width = `${this.w}px`;
    this.canvas.style.height = `${this.h}px`;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.maskScale = Math.min(1, 768 / Math.max(this.w, this.h));
    this.maskCanvas.width = Math.max(1, Math.round(this.w * this.maskScale));
    this.maskCanvas.height = Math.max(1, Math.round(this.h * this.maskScale));
    this.maskCtx.setTransform(this.maskScale, 0, 0, this.maskScale, 0, 0);
  }

  paintWall() {
    if (!this.ctx) return;
    this.cleared = false;
    this.canvas.style.opacity = '1';
    this.canvas.style.pointerEvents = 'auto';
    this.canvas.classList.remove('is-cleared');
    this.grid.fill(0);
    this.clearedCells = 0;
    this.coverage = 0;
    this.maskCtx.clearRect(0, 0, this.w, this.h);

    paintGraffitiWall(this.ctx, this.w, this.h);
    this.onProgress(0);
  }

  refreshSize() {
    if (!this.canvas || !this.ctx) return;
    const prevW = this.w;
    const prevH = this.h;
    const rect = this.stageEl.getBoundingClientRect();
    const nextW = Math.max(1, Math.round(rect.width));
    const nextH = Math.max(1, Math.round(rect.height));
    if (Math.abs(nextW - prevW) < 4 && Math.abs(nextH - prevH) < 4) return;

    const oldMask = document.createElement('canvas');
    oldMask.width = this.maskCanvas.width;
    oldMask.height = this.maskCanvas.height;
    oldMask.getContext('2d').drawImage(this.maskCanvas, 0, 0);
    this.fit();
    if (this.cleared) {
      this.ctx.clearRect(0, 0, this.w, this.h);
    } else {
      paintGraffitiWall(this.ctx, this.w, this.h);
      this.maskCtx.drawImage(oldMask, 0, 0, this.w, this.h);
      this.ctx.save();
      this.ctx.globalCompositeOperation = 'destination-out';
      this.ctx.drawImage(this.maskCanvas, 0, 0, this.w, this.h);
      this.ctx.restore();
    }
  }

  bind() {
    const { signal } = this.abort;

    const getPoint = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const clientX = e.clientX;
      const clientY = e.clientY;
      return {
        x: clientX - rect.left,
        y: clientY - rect.top,
        clientX,
        clientY,
      };
    };

    const moveCursor = (clientX, clientY, visible) => {
      if (!this.cursorEl) return;
      if (!visible || this.cleared) {
        this.cursorEl.classList.remove('is-visible', 'is-spraying');
        return;
      }
      this.cursorEl.style.transform = `translate3d(${clientX}px, ${clientY}px, 0) translate(-50%, -50%)`;
      this.cursorEl.classList.add('is-visible');
    };

    const onDown = (e) => {
      if (this.cleared) return;
      if (e.button !== undefined && e.button !== 0) return;
      const p = getPoint(e);
      this.dragging = true;
      this.dragDist = 0;
      this.last = { x: p.x, y: p.y };
      moveCursor(p.clientX, p.clientY, true);
      this.cursorEl?.classList.add('is-spraying');
      this.canvas.setPointerCapture?.(e.pointerId);
      this.eraseSegment(this.last, this.last);
      if (e.cancelable) e.preventDefault();
    };

    const onMove = (e) => {
      const p = getPoint(e);
      moveCursor(p.clientX, p.clientY, true);

      if (!this.dragging || !this.last || this.cleared) return;
      const dist = Math.hypot(p.x - this.last.x, p.y - this.last.y);
      this.dragDist += dist;
      this.eraseSegment(this.last, { x: p.x, y: p.y });
      this.last = { x: p.x, y: p.y };
      if (e.cancelable) e.preventDefault();
    };

    const onUp = (e) => {
      if (!this.dragging) return;
      const wasTap = this.dragDist < 8;
      this.dragging = false;
      this.last = null;
      this.cursorEl?.classList.remove('is-spraying');

      // Smart click-through: if the user tapped an already-sprayed hole, click the poster underneath!
      if (wasTap && !this.cleared) {
        const clientX = e.clientX;
        const clientY = e.clientY;
        if (typeof clientX === 'number' && typeof clientY === 'number') {
          const rect = this.canvas.getBoundingClientRect();
          const lx = Math.max(0, Math.min(this.canvas.width - 1, Math.round((clientX - rect.left) * this.dpr)));
          const ly = Math.max(0, Math.min(this.canvas.height - 1, Math.round((clientY - rect.top) * this.dpr)));
          try {
            const alpha = this.ctx.getImageData(lx, ly, 1, 1).data[3];
            if (alpha < 95) {
              this.onClickThrough(clientX, clientY);
            }
          } catch {
            // Ignore security/bounds errors
          }
        }
      }
    };

    this.canvas.addEventListener('pointerdown', onDown, { signal });
    this.canvas.addEventListener('pointermove', onMove, { signal });
    this.canvas.addEventListener('pointerleave', () => {
      if (!this.dragging) this.cursorEl?.classList.remove('is-visible', 'is-spraying');
    }, { signal });

    window.addEventListener('pointerup', onUp, { signal });
    window.addEventListener('pointercancel', onUp, { signal });
    window.addEventListener('resize', () => this.refreshSize(), { passive: true, signal });
  }

  eraseSegment(a, b) {
    if (!this.ctx || this.cleared) return;
    const c = this.ctx;
    const dist = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const steps = Math.max(1, Math.ceil(dist / 14));

    c.save();
    c.globalCompositeOperation = 'destination-out';

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = a.x + (b.x - a.x) * t;
      const y = a.y + (b.y - a.y) * t;
      const scale = rand(0.95, 1.38);
      const size = this.stamp.width * scale;
      const half = size / 2;

      c.save();
      c.translate(x + rand(-5, 5), y + rand(-5, 5));
      c.rotate(rand(0, Math.PI * 2));
      c.drawImage(this.stamp, -half, -half, size, size);
      c.restore();
      this.maskCtx.save();
      this.maskCtx.translate(x + rand(-5, 5), y + rand(-5, 5));
      this.maskCtx.rotate(rand(0, Math.PI * 2));
      this.maskCtx.drawImage(this.stamp, -half, -half, size, size);
      this.maskCtx.restore();

      // Secondary mist overspray droplets
      for (let m = 0; m < 4; m++) {
        const angle = rand(0, Math.PI * 2);
        const radius = rand(45, 95);
        const dotRadius = rand(1.5, 4.5);
        const alpha = rand(0.2, 0.55);
        c.fillStyle = `rgba(0,0,0,${alpha})`;
        c.beginPath();
        c.arc(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius, dotRadius, 0, Math.PI * 2);
        c.fill();
        this.maskCtx.fillStyle = `rgba(255,255,255,${alpha})`;
        this.maskCtx.beginPath();
        this.maskCtx.arc(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius, dotRadius, 0, Math.PI * 2);
        this.maskCtx.fill();
      }

      this.markCoverage(x, y, half * 0.65);
    }

    c.restore();

    const pct = Math.min(100, Math.round((this.clearedCells / this.grid.length) * 100));
    if (pct !== this.coverage) {
      this.coverage = pct;
      this.onProgress(this.coverage);
      if (this.coverage >= 72 && !this.cleared) {
        this.revealAll();
      }
    }
  }

  markCoverage(x, y, radius) {
    const minCol = Math.max(0, Math.floor(((x - radius) / this.w) * this.gridCols));
    const maxCol = Math.min(this.gridCols - 1, Math.floor(((x + radius) / this.w) * this.gridCols));
    const minRow = Math.max(0, Math.floor(((y - radius) / this.h) * this.gridRows));
    const maxRow = Math.min(this.gridRows - 1, Math.floor(((y + radius) / this.h) * this.gridRows));

    for (let r = minRow; r <= maxRow; r++) {
      for (let c = minCol; c <= maxCol; c++) {
        const idx = r * this.gridCols + c;
        if (this.grid[idx] === 0) {
          this.grid[idx] = 1;
          this.clearedCells++;
        }
      }
    }
  }

  reset() {
    this.paintWall();
  }

  revealAll({ instant = false } = {}) {
    if (this.cleared) return;
    this.cleared = true;
    this.dragging = false;
    this.last = null;
    this.coverage = 100;
    this.cursorEl?.classList.remove('is-visible', 'is-spraying');
    this.canvas.style.pointerEvents = 'none';
    this.canvas.classList.add('is-cleared');

    if (this.ctx && instant) {
      this.ctx.clearRect(0, 0, this.w, this.h);
    }
    this.onProgress(100);
    this.onComplete({ instant });
  }

  destroy() {
    this.abort.abort();
    this.cursorEl?.classList.remove('is-visible', 'is-spraying');
  }
}
