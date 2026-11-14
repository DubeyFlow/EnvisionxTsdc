/**
 * Monsoon-window gate: a fogged pane over the scene. Wipe a "V" to look through,
 * or hold the button. Resolves once, then fades the glass away.
 */
export class Gate {
  constructor({ canvas, holdBtn, prompt, sound }) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { willReadFrequently: true });
    this.holdBtn = holdBtn;
    this.prompt = prompt;
    this.sound = sound;
    this.stroke = [];
    this.done = false;
    this.wiped = 0;
    this.#resize();
    this.#paintFog();
    addEventListener('resize', this.onResize = () => { if (!this.done) { this.#resize(); this.#paintFog(); } });
    this.opened = new Promise((res) => (this.resolve = res));
    this.#bindDraw();
    this.#bindHold();
  }

  #resize() {
    const dpr = Math.min(devicePixelRatio, 2);
    this.dpr = dpr;
    this.canvas.width = innerWidth * dpr;
    this.canvas.height = innerHeight * dpr;
  }

  #paintFog() {
    const { ctx: g, canvas: c } = this;
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, c.width, c.height);
    const grd = g.createLinearGradient(0, 0, 0, c.height);
    grd.addColorStop(0, 'rgba(196,206,216,0.93)');
    grd.addColorStop(1, 'rgba(214,206,198,0.95)');
    g.fillStyle = grd;
    g.fillRect(0, 0, c.width, c.height);
    // Condensation grain.
    const area = (c.width * c.height) / 900;
    for (let i = 0; i < area; i++) {
      g.fillStyle = `rgba(255,255,255,${Math.random() * 0.25})`;
      const r = Math.random() * 1.6 * this.dpr;
      g.fillRect(Math.random() * c.width, Math.random() * c.height, r, r);
    }
    // Droplets, some with runs.
    const drops = Math.round((c.width * c.height) / (14000 * this.dpr));
    for (let i = 0; i < drops; i++) {
      const x = Math.random() * c.width, y = Math.random() * c.height, r = (1.5 + Math.random() * 4.5) * this.dpr;
      if (Math.random() < 0.12) {
        g.globalCompositeOperation = 'destination-out';
        g.strokeStyle = 'rgba(0,0,0,0.55)';
        g.lineWidth = r * 0.8;
        g.lineCap = 'round';
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + (Math.random() - 0.5) * 6, y + (40 + Math.random() * 160) * this.dpr); g.stroke();
        g.globalCompositeOperation = 'source-over';
      }
      const d = g.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r);
      d.addColorStop(0, 'rgba(255,255,255,0.75)');
      d.addColorStop(0.6, 'rgba(160,172,186,0.35)');
      d.addColorStop(1, 'rgba(120,130,140,0.0)');
      g.fillStyle = d;
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
  }

  #wipe(x0, y0, x1, y1) {
    const g = this.ctx, k = this.dpr;
    g.globalCompositeOperation = 'destination-out';
    g.lineCap = g.lineJoin = 'round';
    g.lineWidth = Math.max(54, Math.min(innerWidth, innerHeight) * 0.085) * k;
    g.shadowColor = 'rgba(0,0,0,1)';
    g.shadowBlur = 18 * k;
    g.strokeStyle = 'rgba(0,0,0,0.92)';
    g.beginPath(); g.moveTo(x0 * k, y0 * k); g.lineTo(x1 * k, y1 * k); g.stroke();
    g.shadowBlur = 0;
  }

  #bindDraw() {
    const c = this.canvas;
    let last = null, lastT = 0;
    c.addEventListener('pointerdown', (e) => {
      if (this.done) return;
      this.sound.start();
      c.setPointerCapture(e.pointerId);
      last = { x: e.clientX, y: e.clientY };
      lastT = performance.now();
      this.stroke = [last];
      this.#wipe(last.x, last.y, last.x + 0.1, last.y);
      this.prompt.classList.add('drawing');
    });
    c.addEventListener('pointermove', (e) => {
      if (!last || this.done) return;
      const p = { x: e.clientX, y: e.clientY };
      this.#wipe(last.x, last.y, p.x, p.y);
      const now = performance.now();
      const speed = Math.hypot(p.x - last.x, p.y - last.y) / Math.max(1, now - lastT);
      this.sound.squeak(Math.min(1, speed / 2));
      this.stroke.push(p);
      last = p; lastT = now;
    });
    const end = () => {
      if (!last || this.done) return;
      last = null;
      this.sound.squeak(0);
      this.prompt.classList.remove('drawing');
      if (isV(this.stroke) || this.#wipedFraction() > 0.38) this.open();
      else this.prompt.querySelector('.gate-hint').textContent = 'Almost. Down, then up — like a V.';
    };
    c.addEventListener('pointerup', end);
    c.addEventListener('pointercancel', end);
  }

  #bindHold() {
    const btn = this.holdBtn;
    const ring = btn.querySelector('.hold-ring circle');
    const LEN = 2 * Math.PI * 22;
    ring.style.strokeDasharray = LEN;
    ring.style.strokeDashoffset = LEN;
    let t0 = 0, raf = 0;
    const HOLD = 1100;
    const step = () => {
      const k = Math.min(1, (performance.now() - t0) / HOLD);
      ring.style.strokeDashoffset = LEN * (1 - k);
      if (k >= 1) { stop(); this.open(); return; }
      raf = requestAnimationFrame(step);
    };
    const start = (e) => {
      if (this.done || t0) return;
      e.preventDefault();
      this.sound.start();
      t0 = performance.now();
      btn.classList.add('holding');
      raf = requestAnimationFrame(step);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      t0 = 0;
      btn.classList.remove('holding');
      if (!this.done) ring.style.strokeDashoffset = LEN;
    };
    btn.addEventListener('pointerdown', start);
    btn.addEventListener('pointerup', stop);
    btn.addEventListener('pointerleave', stop);
    btn.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) start(e); });
    btn.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') stop(); });
  }

  #wipedFraction() {
    const { canvas: c, ctx } = this;
    const step = 24 * this.dpr;
    let clear = 0, total = 0;
    const data = ctx.getImageData(0, 0, c.width, c.height).data;
    for (let y = step / 2; y < c.height; y += step)
      for (let x = step / 2; x < c.width; x += step) {
        total++;
        if (data[(Math.floor(y) * c.width + Math.floor(x)) * 4 + 3] < 60) clear++;
      }
    return clear / total;
  }

  open() {
    if (this.done) return;
    this.done = true;
    removeEventListener('resize', this.onResize);
    this.sound.whoosh();
    this.resolve();
  }
}

/** True when a stroke goes down to a low point and back up, with the ends spread apart. */
export function isV(pts) {
  if (pts.length < 8) return false;
  const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
  const w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys);
  const minSize = Math.min(innerWidth, innerHeight) * 0.12;
  if (h < minSize || w < minSize * 0.5) return false;
  let lo = 0;
  ys.forEach((y, i) => { if (y > ys[lo]) lo = i; });
  const a = pts[0], b = pts[lo], c = pts[pts.length - 1];
  if (lo < 3 || lo > pts.length - 4) return false;
  const leftDrop = b.y - a.y, rightRise = b.y - c.y;
  if (leftDrop < h * 0.55 || rightRise < h * 0.45) return false;
  const dir1 = Math.sign(b.x - a.x), dir2 = Math.sign(c.x - b.x);
  return dir1 !== 0 && dir1 === dir2 && Math.abs(c.x - a.x) > w * 0.5;
}
