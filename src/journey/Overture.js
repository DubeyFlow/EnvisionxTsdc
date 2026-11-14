import { gsap } from 'gsap';

/**
 * The opening: "tune the signal". A particle field you steer with a radio dial.
 * Three stations (the event's tracks) each pull the particles into their own shape and tell you
 * what that part of the fest is. Find all three, launch, and the particles spell ENVISION and
 * the event pass appears. Then you enter the campus.
 *
 * All event wording comes from data/event.json and is sample copy until replaced.
 */
const SPOTS = [0.16, 0.5, 0.84];
const WIDTH = 0.085;       // how close to a station counts as tuned
const FORMS = ['lattice', 'ripples', 'bounce'];
const PALETTES = {
  static: ['#6c7488', '#8a92a6', '#4d5468', '#a7aec0'],
  lattice: ['#5ad1ff', '#8fe3ff', '#2f9ccc', '#d6f4ff'],
  ripples: ['#ffb547', '#ffd28a', '#ff7a8a', '#ffe9c4'],
  bounce: ['#ff5fa8', '#ffd166', '#5ad1ff', '#ffffff'],
  logo: ['#f4efe7', '#f4efe7', '#f4efe7', '#ffb547'],
};
const FALLBACK = [
  { id: 'tech', name: 'Tech', color: '#5ad1ff', headline: 'Build it. Break it. Show it.', body: 'Hands-on challenges, demos and talks.' },
  { id: 'culture', name: 'Culture', color: '#ffb547', headline: 'Take the stage.', body: 'Music, dance, drama and art.' },
  { id: 'play', name: 'Play', color: '#ff5fa8', headline: 'Game on.', body: 'Tournaments, sports and stalls.' },
];

export class Overture {
  constructor({ el, event = {}, sound }) {
    this.el = el;
    this.sound = sound;
    this.event = event;
    this.pillars = (event.pillars?.length === 3 ? event.pillars : FALLBACK);
    this.$ = (s) => el.querySelector(s);
    this.canvas = this.$('#ov-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.isTouch = matchMedia('(pointer: coarse)').matches;
    this.N = this.isTouch ? 900 : 1500;
    this.f = 0.03; this.fTarget = 0.03;
    this.visited = new Set();
    this.locked = -1;
    this.state = 'tune';     // tune | logo | done
    this.t = 0;
    this.done = new Promise((r) => (this.resolve = r));
    this.#particles();
    this.#ui();
    this.#resize();
    addEventListener('resize', this.resizeFn = () => this.#resize());
    this.last = performance.now();
    this.raf = requestAnimationFrame(() => this.#frame());
  }

  /* ---------- setup ---------- */
  #particles() {
    const n = this.N;
    this.px = new Float32Array(n); this.py = new Float32Array(n);
    this.hx = new Float32Array(n); this.hy = new Float32Array(n);
    this.ci = new Uint8Array(n);
    this.depth = new Float32Array(n);
    this.logo = null;
    for (let i = 0; i < n; i++) { this.hx[i] = Math.random(); this.hy[i] = Math.random(); this.ci[i] = i % 4; }
  }

  #ui() {
    const el = this.el;
    el.hidden = false;
    el.style.opacity = '0';
    gsap.to(el, { opacity: 1, duration: 0.9 });

    const box = this.$('#ov-stations');
    this.stationEls = this.pillars.map((p, i) => {
      const d = document.createElement('div');
      d.className = 'ov-station';
      d.style.left = `${SPOTS[i] * 100}%`;
      d.style.setProperty('--c', p.color);
      d.innerHTML = `<i></i><span>0${i + 1} ${p.name}</span>`;
      box.appendChild(d);
      return d;
    });

    const tuner = this.tuner = this.$('#ov-tuner');
    let drag = false;
    const setFromEvent = (e) => {
      const r = tuner.getBoundingClientRect();
      this.fTarget = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    };
    tuner.addEventListener('pointerdown', (e) => { this.#gesture(); drag = true; tuner.setPointerCapture(e.pointerId); setFromEvent(e); });
    tuner.addEventListener('pointermove', (e) => { if (drag) setFromEvent(e); });
    const end = () => (drag = false);
    tuner.addEventListener('pointerup', end);
    tuner.addEventListener('pointercancel', end);
    tuner.addEventListener('keydown', (e) => {
      const step = { ArrowLeft: -0.02, ArrowRight: 0.02, ArrowDown: -0.02, ArrowUp: 0.02, PageDown: -0.1, PageUp: 0.1 }[e.key];
      if (step) { e.preventDefault(); this.#gesture(); this.fTarget = Math.min(1, Math.max(0, this.fTarget + step)); }
      if (e.key === 'Home') this.fTarget = 0;
      if (e.key === 'End') this.fTarget = 1;
    });
    this.wheelFn = (e) => { if (this.state !== 'tune') return; e.preventDefault(); this.#gesture(); this.fTarget = Math.min(1, Math.max(0, this.fTarget + e.deltaY / 1800)); };
    el.addEventListener('wheel', this.wheelFn, { passive: false });

    this.$('#ov-skip').addEventListener('click', () => this.skip());
    const snd = this.$('#ov-sound');
    const paint = () => { snd.textContent = this.sound.muted ? 'Sound off' : 'Sound on'; snd.setAttribute('aria-pressed', String(!this.sound.muted)); };
    paint();
    snd.addEventListener('click', () => { this.#gesture(); this.sound.toggle(); paint(); });

    const go = this.$('#ov-launch');
    go.addEventListener('click', () => { this.#gesture(); if (this.state === 'tune') this.#launch(); else if (this.state === 'logo') this.#finish(); });

    // Event pass details come from data/event.json.
    const ev = this.event;
    this.$('#ov-p-name').textContent = ev.name || 'ENVISION';
    this.$('#ov-p-date').textContent = ev.date || 'To be announced';
    this.$('#ov-p-place').textContent = [ev.college ? 'TSDC' : '', ev.place].filter(Boolean).join(', ') || 'TSDC, Kandivali East';
    this.$('#ov-p-tracks').textContent = this.pillars.map((p) => p.name).join(' · ');
    this.#copy(-1);
  }

  #gesture() { this.sound.start(); }

  #resize() {
    const dpr = Math.min(devicePixelRatio || 1, this.isTouch ? 1.25 : 1.5);
    this.w = innerWidth; this.h = innerHeight; this.dpr = dpr;
    this.canvas.width = Math.round(this.w * dpr);
    this.canvas.height = Math.round(this.h * dpr);
    if (this.state === 'logo') this.#buildLogo();
  }

  /* ---------- copy ---------- */
  #copy(i) {
    const eb = this.$('#ov-eyebrow'), ti = this.$('#ov-title'), bo = this.$('#ov-body');
    const apply = () => {
      if (i < 0) {
        eb.textContent = this.visited.size === 3 ? 'All signals found' : 'Static';
        eb.style.color = '';
        ti.style.color = '';
        ti.textContent = this.visited.size === 3 ? 'You found them all.' : 'Searching…';
        bo.textContent = this.visited.size === 3 ? 'Tech, culture and play, all in one place. Launch when you are ready.' : 'Three signals are broadcasting from one campus. Turn the dial to find them.';
      } else {
        const p = this.pillars[i];
        eb.textContent = `Station 0${i + 1} · ${p.name}`;
        eb.style.color = p.color;
        ti.style.color = p.color;
        ti.textContent = p.headline;
        bo.textContent = p.body;
      }
    };
    gsap.killTweensOf([eb, ti, bo]);
    gsap.fromTo([eb, ti, bo], { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.45, stagger: 0.05, onStart: apply });
  }

  /* ---------- flow ---------- */
  #launch() {
    this.state = 'logo';
    this.sound.whoosh();
    this.$('#ov-launch').hidden = true;
    gsap.to([this.$('.ov-copy'), this.tuner, this.$('#ov-hint'), this.$('#ov-sample')], { opacity: 0, duration: 0.6 });
    this.#buildLogo();
    const pass = this.$('#ov-pass');
    pass.hidden = false;
    gsap.fromTo(pass.children, { opacity: 0, y: 12 }, { opacity: 1, y: 0, stagger: 0.12, duration: 0.6, delay: 1.4 });
    const go = this.$('#ov-launch');
    gsap.delayedCall(2.6, () => {
      if (this.state !== 'logo') return;
      go.textContent = 'Enter the campus';
      go.hidden = false;
      gsap.fromTo(go, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.5 });
    });
  }

  #finish() {
    if (this.state === 'done') return;
    this.state = 'done';
    this.sound.setStatic(0);
    gsap.to(this.el, { opacity: 0, duration: 0.9, ease: 'power2.inOut', onComplete: () => this.#teardown() });
    this.resolve();
  }

  skip() { this.#gesture(); this.state = 'done'; this.sound.setStatic(0); gsap.to(this.el, { opacity: 0, duration: 0.5, onComplete: () => this.#teardown() }); this.resolve(); }

  #teardown() {
    cancelAnimationFrame(this.raf);
    removeEventListener('resize', this.resizeFn);
    this.el.removeEventListener('wheel', this.wheelFn);
    this.el.hidden = true;
  }

  /* ---------- the title, as particle targets ---------- */
  #buildLogo() {
    const w = this.w, h = this.h;
    const c = document.createElement('canvas');
    c.width = Math.max(200, Math.round(w)); c.height = Math.max(120, Math.round(h * 0.4));
    const g = c.getContext('2d');
    const font = (s) => `900 ${s}px Archivo, Inter, Arial, sans-serif`;
    let size = c.height * 0.8;
    g.font = font(size);
    const text = 'ENVISION';
    const full = g.measureText(text).width;
    size *= Math.min(1, (c.width * 0.86) / full);
    g.font = font(size);
    g.textBaseline = 'middle'; g.textAlign = 'left';
    const tw = g.measureText(text).width;
    const x0 = (c.width - tw) / 2;
    g.fillStyle = '#fff';
    g.fillText(text, x0, c.height / 2);
    const vx0 = x0 + g.measureText('EN').width, vx1 = vx0 + g.measureText('V').width;
    const data = g.getImageData(0, 0, c.width, c.height).data;
    const pts = [];
    let solid = 0;
    for (let i = 3; i < data.length; i += 4) if (data[i] > 128) solid++;
    const step = Math.max(2, Math.round(Math.sqrt(solid / this.N)));
    for (let y = 0; y < c.height; y += step) for (let x = 0; x < c.width; x += step) if (data[(y * c.width + x) * 4 + 3] > 128) pts.push([x, y]);
    for (let i = pts.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [pts[i], pts[j]] = [pts[j], pts[i]]; }
    const oy = this.h * 0.5 - c.height / 2;
    this.logo = { pts, vx0, vx1, oy, step };
  }

  /* ---------- frame ---------- */
  #frame() {
    if (this.state === 'done' && this.el.hidden) return;
    const now = performance.now();
    const dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    this.t += dt;
    this.f += (this.fTarget - this.f) * Math.min(1, dt * 9);

    // Which station is the dial on?
    let best = -1, s = 0;
    SPOTS.forEach((sp, i) => { const k = 1 - Math.abs(this.f - sp) / WIDTH; if (k > s) { s = k; best = i; } });
    s = Math.max(0, Math.min(1, s));
    const sm = s * s * (3 - 2 * s);
    if (this.state === 'tune') {
      const lock = sm > 0.55 ? best : -1;
      if (lock !== this.locked) {
        this.locked = lock;
        this.#copy(lock);
        if (lock >= 0 && !this.visited.has(lock)) {
          this.visited.add(lock);
          this.sound.station(lock);
          this.stationEls[lock].classList.add('tuned');
          this.$('#ov-count').textContent = `${this.visited.size} / 3`;
          if (this.visited.size === 3) this.#ready();
        }
      }
      this.sound.setStatic(1 - sm);
      this.tuner.setAttribute('aria-valuenow', String(Math.round(this.f * 100)));
      this.$('#ov-needle').style.left = `${this.f * 100}%`;
    }
    this.#draw(dt, best, sm);
    this.raf = requestAnimationFrame(() => this.#frame());
  }

  #ready() {
    const go = this.$('#ov-launch');
    go.hidden = false;
    gsap.fromTo(go, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.5, delay: 0.5 });
    this.$('#ov-hint').textContent = 'All three signals found';
  }

  #draw(dt, best, sm) {
    const ctx = this.ctx, W = this.canvas.width, H = this.canvas.height, d = this.dpr;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = this.state === 'logo' ? 'rgba(6,8,15,0.22)' : 'rgba(6,8,15,0.3)';
    ctx.fillRect(0, 0, W, H);
    ctx.setTransform(d, 0, 0, d, 0, 0);

    const w = this.w, h = this.h, t = this.t, n = this.N;
    const wide = w > 820;
    const cx = wide ? w * 0.64 : w * 0.5, cy = wide ? h * 0.47 : h * 0.5;
    const u = Math.min(w, h) * (wide ? 0.34 : 0.3);
    const logo = this.state === 'logo' && this.logo;
    const form = best >= 0 && sm > 0.02 ? FORMS[best] : null;
    const k = 1 - Math.exp(-dt * (logo ? 4.2 : 5.5));
    const mix = logo ? 1 : sm;

    // lens rings
    ctx.lineWidth = 1;
    const ringColor = logo ? '244,239,231' : form ? hexRgb(this.pillars[best].color) : '160,170,190';
    for (let r = 0; r < 3; r++) {
      ctx.strokeStyle = `rgba(${ringColor},${0.07 + 0.05 * sm})`;
      ctx.setLineDash(r === 1 ? [4, 10] : []);
      ctx.lineDashOffset = -t * (r ? 12 : 0);
      ctx.beginPath();
      ctx.arc(cx, cy, u * (0.62 + r * 0.38) * (1 + Math.sin(t * 0.8 + r) * 0.015), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // static scan lines between stations
    if (!logo && sm < 0.9) {
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = `rgba(200,210,230,${0.05 * (1 - sm)})`;
        ctx.fillRect(0, Math.random() * h, w, 1 + Math.random() * 2);
      }
    }

    const sinA = Math.sin(t * 0.6), cosA = Math.cos(t * 0.6), tilt = 0.5 + Math.sin(t * 0.3) * 0.2, sinT = Math.sin(tilt), cosT = Math.cos(tilt);
    const px = this.px, py = this.py;
    for (let i = 0; i < n; i++) {
      // wander position: a slowly drifting field with jitter (the static)
      const jitter = 26 * (1 - mix) + 2;
      let tx = this.hx[i] * w + Math.sin(t * 0.7 + i) * jitter + (Math.random() - 0.5) * jitter * 0.8;
      let ty = this.hy[i] * h + Math.cos(t * 0.6 + i * 1.3) * jitter + (Math.random() - 0.5) * jitter * 0.8;
      let dep = 0.5;
      let ci = i % 4;
      if (logo) {
        const p = this.logo.pts[i % this.logo.pts.length];
        tx = p[0] + (Math.random() - 0.5) * 0.6; ty = p[1] + this.logo.oy + (Math.random() - 0.5) * 0.6;
        ci = p[0] > this.logo.vx0 && p[0] < this.logo.vx1 ? 3 : 0;
        dep = 0.95;
      } else if (form === 'lattice') {
        const a = i % 12, b = ((i / 12) | 0) % 12, c = ((i / 144) | 0) % 11;
        let x = (a - 5.5) / 5.5, y = (b - 5.5) / 5.5, z = (c - 5) / 5;
        const x1 = x * cosA + z * sinA, z1 = -x * sinA + z * cosA;
        const y1 = y * cosT - z1 * sinT, z2 = y * sinT + z1 * cosT;
        const pr = 1 / (1 - z2 * 0.18);
        const lx = cx + x1 * u * 0.85 * pr, ly = cy + y1 * u * 0.85 * pr;
        tx = tx + (lx - tx) * sm; ty = ty + (ly - ty) * sm;
        dep = 0.5 + z2 * 0.5;
      } else if (form === 'ripples') {
        const R = 14, m = Math.floor(n / R), rk = Math.min(R - 1, (i / m) | 0);
        const th = ((i % m) / m) * Math.PI * 2 + rk * 0.35;
        const rho = u * (0.18 + rk * 0.072) + Math.sin(t * 1.4 - rk * 0.5) * u * 0.02;
        const wave = Math.sin(rk * 0.9 - t * 2.4) * u * 0.1;
        const lx = cx + Math.cos(th) * rho * 1.25, ly = cy + Math.sin(th) * rho * 0.5 - wave;
        tx = tx + (lx - tx) * sm; ty = ty + (ly - ty) * sm;
        ci = rk % 4;
        dep = 0.55 + Math.sin(th) * 0.3;
      } else if (form === 'bounce') {
        const B = 7, bm = Math.floor(n / B), bi = Math.min(B - 1, (i / bm) | 0), j = i - bi * bm;
        const yy = 1 - (j / bm) * 2, rr = Math.sqrt(Math.max(0, 1 - yy * yy)), ph = j * 2.39996 + t * 2;
        const sx = Math.cos(ph) * rr, sz = Math.sin(ph) * rr;
        const bx = cx + Math.sin(t * 0.9 + bi * 0.95) * u * 1.0, by = cy + u * 0.55 - Math.abs(Math.sin(t * 1.7 + bi * 1.3)) * u * 1.0;
        const rad = u * 0.2;
        const lx = bx + sx * rad, ly = by + yy * rad;
        tx = tx + (lx - tx) * sm; ty = ty + (ly - ty) * sm;
        ci = bi % 4;
        dep = 0.55 + sz * 0.4;
      }
      px[i] += (tx - px[i]) * k;
      py[i] += (ty - py[i]) * k;
      this.ci[i] = ci;
      this.depth[i] = dep;
    }

    // draw: one fillStyle per colour bucket
    const pal = PALETTES[logo ? 'logo' : form || 'static'];
    const size = logo ? Math.max(2, this.logo.step * 0.78) : 2.1;
    for (let c = 0; c < 4; c++) {
      ctx.fillStyle = pal[c];
      for (let i = 0; i < n; i++) {
        if (this.ci[i] !== c) continue;
        ctx.globalAlpha = Math.max(0.15, Math.min(1, 0.3 + this.depth[i] * 0.7 * (0.4 + 0.6 * (logo ? 1 : mix))));
        ctx.fillRect(px[i], py[i], size, size);
      }
    }
    ctx.globalAlpha = 1;
  }
}

function hexRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`;
}
