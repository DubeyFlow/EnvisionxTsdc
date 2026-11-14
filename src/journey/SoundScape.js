/**
 * All sound is synthesised with Web Audio — no audio files to download.
 * Rain bed, a slow pad, a glass-wipe squeak and a whoosh. Starts only after a user gesture.
 */
export class SoundScape {
  constructor() {
    this.ctx = null;
    this.muted = readMuted();
  }

  start() {
    if (this.ctx) { this.ctx.resume?.(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = (this.ctx = new AC());
    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.9;
    this.master.connect(ctx.destination);

    this.noise = makeNoise(ctx, 3);

    // Rain: band-limited noise with a slow swell.
    const rain = ctx.createBufferSource();
    rain.buffer = this.noise; rain.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1400; bp.Q.value = 0.6;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 6000;
    this.rainGain = ctx.createGain(); this.rainGain.gain.value = 0;
    rain.connect(bp).connect(lp).connect(this.rainGain).connect(this.master);
    rain.start();
    this.rainGain.gain.linearRampToValueAtTime(0.07, ctx.currentTime + 2);

    // Pad: a soft A-major voicing, detuned, filtered, breathing.
    this.padGain = ctx.createGain(); this.padGain.gain.value = 0;
    const padLp = ctx.createBiquadFilter(); padLp.type = 'lowpass'; padLp.frequency.value = 700; padLp.Q.value = 0.4;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
    const lfoAmt = ctx.createGain(); lfoAmt.gain.value = 260;
    lfo.connect(lfoAmt).connect(padLp.frequency); lfo.start();
    for (const [f, d] of [[110, -6], [164.81, 5], [220, -3], [277.18, 7], [329.63, -8]]) {
      const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.detune.value = d;
      const g = ctx.createGain(); g.gain.value = 0.2;
      o.connect(g).connect(padLp); o.start();
    }
    padLp.connect(this.padGain).connect(this.master);

    // Squeak: high band noise whose level follows finger speed.
    const sq = ctx.createBufferSource(); sq.buffer = this.noise; sq.loop = true;
    const hp = ctx.createBiquadFilter(); hp.type = 'bandpass'; hp.frequency.value = 3200; hp.Q.value = 4;
    this.squeakGain = ctx.createGain(); this.squeakGain.gain.value = 0;
    sq.connect(hp).connect(this.squeakGain).connect(this.master); sq.start();

    // Radio static for the opening dial.
    const st = ctx.createBufferSource(); st.buffer = this.noise; st.loop = true;
    const sh = ctx.createBiquadFilter(); sh.type = 'highpass'; sh.frequency.value = 1800;
    this.staticGain = ctx.createGain(); this.staticGain.gain.value = 0;
    st.connect(sh).connect(this.staticGain).connect(this.master); st.start();
  }

  /** 0..1 — how far into the story. Rain fades as you descend, the pad rises. */
  setStory(p) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.rainGain.gain.setTargetAtTime(0.07 * (1 - Math.min(1, p * 2.2)) + 0.012, t, 0.4);
    this.padGain.gain.setTargetAtTime(0.02 + 0.06 * Math.min(1, p * 1.6), t, 0.6);
  }

  squeak(level) {
    if (!this.ctx) return;
    this.squeakGain.gain.setTargetAtTime(level * 0.05, this.ctx.currentTime, 0.03);
  }

  whoosh() {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const src = ctx.createBufferSource(); src.buffer = this.noise;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2;
    f.frequency.setValueAtTime(250, t); f.frequency.exponentialRampToValueAtTime(2400, t + 0.9);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.32, t + 0.25); g.gain.exponentialRampToValueAtTime(0.001, t + 1.4);
    src.connect(f).connect(g).connect(this.master);
    src.start(t); src.stop(t + 1.5);
  }

  /** 0..1 radio static level (opening dial). */
  setStatic(v) {
    if (!this.ctx) return;
    this.staticGain.gain.setTargetAtTime(v * 0.05, this.ctx.currentTime, 0.05);
  }

  /** A soft two-note chime when a station locks in. i = 0..2 */
  station(i) {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime;
    for (const f of [[392, 587.3], [329.6, 493.9], [440, 659.3]][i] || [392, 587.3]) {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.1, t + 0.04); g.gain.exponentialRampToValueAtTime(0.001, t + 1.1);
      o.connect(g).connect(this.master); o.start(t); o.stop(t + 1.2);
    }
  }

  /** Short bright ping when XP is earned. */
  blip() {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime;
    for (const [f, d] of [[880, 0], [1318.5, 0.07]]) {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(0.12, t + d + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + d + 0.35);
      o.connect(g).connect(this.master); o.start(t + d); o.stop(t + d + 0.4);
    }
  }

  toggle() {
    this.muted = !this.muted;
    try { localStorage.setItem('envision-muted', this.muted ? '1' : '0'); } catch {}
    if (this.ctx) this.master.gain.setTargetAtTime(this.muted ? 0 : 0.9, this.ctx.currentTime, 0.1);
    return this.muted;
  }
}

function makeNoise(ctx, seconds) {
  const b = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}

function readMuted() {
  try { return localStorage.getItem('envision-muted') === '1'; } catch { return false; }
}
