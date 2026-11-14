/* =========================================================================
   ENVISION / AUDIO ENGINE
   An original, browser-generated score and SFX set. No audio files.
   The AudioContext is only created after a user gesture.
   ========================================================================= */

const STORAGE_KEY = 'envision.audio.muted';
const BPM = 110;
const BEAT = 60 / BPM;
const BAR = BEAT * 4;
const INTRO_BARS = 8;
export const INTRO_DURATION = BAR * INTRO_BARS; // ~17.45s

const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));

function readMuted() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    // Sound is opt-in on a first visit. A saved choice always wins.
    return saved === null ? true : saved === '1';
  } catch {
    return true;
  }
}

function writeMuted(value) {
  try {
    localStorage.setItem(STORAGE_KEY, value ? '1' : '0');
  } catch {
    /* storage may be unavailable; the session still remembers the state */
  }
}

class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.noiseBuffer = null;
    this.muted = readMuted();
    this.listeners = new Set();
    this.introBus = null;
    this.introTimer = null;
    this.ambient = null;
    this.ambientTimer = null;
    this.lastSfx = new Map();
    this.started = false;
  }

  get supported() {
    return Boolean(window.AudioContext || window.webkitAudioContext);
  }

  get isMuted() {
    return this.muted;
  }

  ensure() {
    if (!this.supported) return null;
    if (!this.ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new Ctx();
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -18;
      comp.knee.value = 18;
      comp.ratio.value = 4;
      comp.attack.value = 0.003;
      comp.release.value = 0.25;
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.68;
      this.master.connect(comp);
      comp.connect(this.ctx.destination);
      this.noiseBuffer = this.#makeNoise();
      this.started = true;
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  subscribe(fn) {
    this.listeners.add(fn);
    fn({ muted: this.muted, supported: this.supported });
    return () => this.listeners.delete(fn);
  }

  #emit() {
    for (const fn of this.listeners) fn({ muted: this.muted, supported: this.supported });
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    writeMuted(this.muted);
    if (this.master && this.ctx) {
      const now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.68, now, 0.035);
    }
    this.#emit();
    return this.muted;
  }

  toggle() {
    this.ensure();
    return !this.setMuted(!this.muted);
  }

  #makeNoise() {
    const ctx = this.ctx;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  /* ── primitives ────────────────────────────────────────────────────── */

  #tone(dest, {
    freq = 220, type = 'sine', start = 0, dur = 0.2, gain = 0.1,
    attack = 0.006, release = 0.08, detune = 0, glide = null,
    filter = null, q = 1,
  } = {}) {
    const ctx = this.ctx;
    if (!ctx || !dest) return;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freq), start);
    if (glide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, glide), start + dur);
    if (detune) osc.detune.setValueAtTime(detune, start);
    const rel = clamp(release, 0.01, Math.max(0.011, dur * 0.9));
    const safeDur = Math.max(dur, attack + rel + 0.01);
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(Math.max(0.0002, gain), start + attack);
    env.gain.setValueAtTime(Math.max(0.0002, gain), start + safeDur - rel);
    env.gain.exponentialRampToValueAtTime(0.0001, start + safeDur);
    let node = osc;
    if (filter) {
      const f = ctx.createBiquadFilter();
      f.type = filter;
      f.frequency.setValueAtTime(filter === 'lowpass' ? 900 : 4000, start);
      f.Q.value = q;
      node.connect(f);
      node = f;
    }
    node.connect(env);
    env.connect(dest);
    osc.start(start);
    osc.stop(start + safeDur + 0.08);
  }

  #noise(dest, {
    start = 0, dur = 0.12, gain = 0.08, filter = 'highpass', freq = 6000, q = 0.8,
  } = {}) {
    const ctx = this.ctx;
    if (!ctx || !dest || !this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const f = ctx.createBiquadFilter();
    f.type = filter;
    f.frequency.setValueAtTime(freq, start);
    f.Q.value = q;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(Math.max(0.0002, gain), start + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, start + Math.max(0.03, dur));
    src.connect(f);
    f.connect(env);
    env.connect(dest);
    src.start(start);
    src.stop(start + dur + 0.05);
  }

  #kick(dest, start, gain = 0.36) {
    this.#tone(dest, {
      freq: 155, glide: 44, type: 'sine', start, dur: 0.32,
      gain, attack: 0.002, release: 0.2,
    });
    this.#noise(dest, { start, dur: 0.02, gain: gain * 0.12, filter: 'lowpass', freq: 250 });
  }

  #snare(dest, start, gain = 0.12) {
    this.#noise(dest, { start, dur: 0.16, gain, filter: 'bandpass', freq: 1900, q: 0.7 });
    this.#tone(dest, { freq: 190, glide: 120, type: 'triangle', start, dur: 0.09, gain: gain * 0.42 });
  }

  #hat(dest, start, open = false, gain = 0.035) {
    this.#noise(dest, {
      start, dur: open ? 0.17 : 0.045, gain,
      filter: 'highpass', freq: open ? 7200 : 9200,
    });
  }

  /* ── intro score ───────────────────────────────────────────────────── */

  startIntro() {
    const ctx = this.ensure();
    if (!ctx) return false;
    this.stopIntro();

    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0.0001, ctx.currentTime);
    bus.gain.linearRampToValueAtTime(0.85, ctx.currentTime + 0.35);
    bus.connect(this.master);
    this.introBus = bus;

    const t0 = ctx.currentTime + 0.1;
    const roots = [55, 43.65, 65.41, 49, 55, 43.65, 65.41, 98];
    const chords = [
      [220, 261.63, 329.63], [174.61, 220, 261.63],
      [196, 261.63, 329.63], [196, 246.94, 293.66],
      [220, 261.63, 329.63], [174.61, 220, 261.63],
      [196, 261.63, 329.63], [220, 261.63, 329.63],
    ];
    const bassPattern = [1, 0, 1, 0.65, 0, 1, 0.65, 0];
    const arpNotes = [69, 72, 76, 72, 69, 72, 76, 79];
    const arpPattern = [1, 0, 0, 1, 1, 0, 1, 0];

    // Opening hit.
    this.#kick(bus, t0, 0.42);
    this.#noise(bus, { start: t0, dur: 0.9, gain: 0.08, filter: 'highpass', freq: 1600 });
    this.#tone(bus, { freq: 55, type: 'sawtooth', start: t0, dur: 1.6, gain: 0.12, release: 0.8, filter: 'lowpass', q: 0.8 });

    for (let bar = 0; bar < INTRO_BARS; bar++) {
      const bt = t0 + bar * BAR;
      const root = roots[bar];
      const chord = chords[bar];
      const intensity = bar < 4 ? 1 : 1.12;

      for (let b = 0; b < 4; b++) {
        const st = bt + b * BEAT;
        if (b === 0 || b === 2) this.#kick(bus, st, 0.33 * intensity);
        if (b === 1 || b === 3) this.#snare(bus, st, 0.12 * intensity);
        this.#hat(bus, st, false, 0.025);
        this.#hat(bus, st + BEAT * 0.5, false, 0.018);
        if (bar >= 2) this.#hat(bus, st + BEAT * 0.25, false, 0.012);
        if (bar >= 4) this.#hat(bus, st + BEAT * 0.75, false, 0.012);
      }

      for (let e = 0; e < 8; e++) {
        const v = bassPattern[e];
        if (!v) continue;
        const st = bt + e * (BEAT / 2);
        const octave = e >= 5 ? 2 : 1;
        this.#tone(bus, {
          freq: root * octave, type: 'sawtooth', start: st,
          dur: BEAT * 0.42, gain: 0.09 * v, attack: 0.006, release: 0.12,
          filter: 'lowpass', q: 2.2,
        });
        this.#tone(bus, {
          freq: root * octave * 0.5, type: 'sine', start: st,
          dur: BEAT * 0.48, gain: 0.12 * v, attack: 0.004, release: 0.16,
        });
      }

      // Pad: two detuned saws per chord tone, low in the mix.
      chord.forEach((freq, n) => {
        const st = bt + 0.01;
        const dur = BAR - 0.06;
        this.#tone(bus, {
          freq, type: 'sawtooth', start: st, dur, gain: 0.018,
          attack: 0.18, release: 0.25, detune: -7, filter: 'lowpass', q: 0.9,
        });
        this.#tone(bus, {
          freq, type: 'triangle', start: st, dur, gain: 0.012,
          attack: 0.22, release: 0.3, detune: 8,
        });
        if (bar >= 4) {
          this.#tone(bus, {
            freq: freq * 2, type: 'sine', start: st + 0.12,
            dur: BAR * 0.45, gain: 0.008, attack: 0.3, release: 0.4,
          });
        }
      });

      // Arpeggio in the second half, like a signal resolving.
      if (bar >= 4) {
        for (let s = 0; s < 8; s++) {
          if (!arpPattern[s]) continue;
          const st = bt + s * (BEAT / 2);
          this.#tone(bus, {
            freq: midi(arpNotes[(s + bar) % arpNotes.length] + 12),
            type: 'square', start: st, dur: BEAT * 0.24,
            gain: 0.022, attack: 0.004, release: 0.07,
            filter: 'lowpass', q: 1.6,
          });
        }
      }

      // Transition risers.
      if (bar === 3 || bar === 6) {
        this.#noise(bus, {
          start: bt + BAR * 0.45, dur: BAR * 0.55, gain: 0.07,
          filter: 'highpass', freq: 1200,
        });
      }
    }

    // Final hit + decaying chord.
    const finale = t0 + (INTRO_BARS - 1) * BAR + BEAT * 2;
    this.#kick(bus, finale, 0.45);
    this.#snare(bus, finale, 0.18);
    [220, 329.63, 440, 659.25].forEach((freq, i) => {
      this.#tone(bus, {
        freq, type: i % 2 ? 'triangle' : 'sawtooth', start: finale,
        dur: 2.5, gain: 0.05, attack: 0.02, release: 1.4,
        detune: i * 4, filter: 'lowpass', q: 0.7,
      });
    });

    // A soft tape-stop click at the very end.
    this.#noise(bus, {
      start: t0 + INTRO_DURATION - 0.08, dur: 0.1, gain: 0.05,
      filter: 'bandpass', freq: 700,
    });

    this.introTimer = window.setTimeout(() => this.stopIntro(), (INTRO_DURATION + 1.2) * 1000);
    return true;
  }

  stopIntro() {
    if (this.introTimer) {
      clearTimeout(this.introTimer);
      this.introTimer = null;
    }
    const bus = this.introBus;
    if (!bus || !this.ctx) return;
    this.introBus = null;
    const now = this.ctx.currentTime;
    try {
      bus.gain.cancelScheduledValues(now);
      bus.gain.setValueAtTime(Math.max(0.0001, bus.gain.value), now);
      bus.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
      window.setTimeout(() => {
        try { bus.disconnect(); } catch { /* already gone */ }
      }, 700);
    } catch {
      /* already disconnected */
    }
  }

  /* ── ambient (explorer) ────────────────────────────────────────────── */

  startAmbient() {
    const ctx = this.ensure();
    if (!ctx || this.ambient) return false;
    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0.0001, ctx.currentTime);
    bus.gain.linearRampToValueAtTime(0.52, ctx.currentTime + 2.4);
    bus.connect(this.master);

    const nodes = [];
    const low = ctx.createOscillator();
    low.type = 'sine';
    low.frequency.value = 46;
    const lowGain = ctx.createGain();
    lowGain.gain.value = 0.045;
    low.connect(lowGain).connect(bus);
    low.start();
    nodes.push(low);

    const mid = ctx.createOscillator();
    mid.type = 'triangle';
    mid.frequency.value = 69;
    const midGain = ctx.createGain();
    midGain.gain.value = 0.014;
    const midFilter = ctx.createBiquadFilter();
    midFilter.type = 'lowpass';
    midFilter.frequency.value = 220;
    mid.connect(midFilter).connect(midGain).connect(bus);
    mid.start();
    nodes.push(mid);

    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.055;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.012;
    lfo.connect(lfoGain).connect(lowGain.gain);
    lfo.start();
    nodes.push(lfo);

    this.ambient = { bus, nodes };

    const blip = () => {
      if (!this.ambient || !this.ctx) return;
      const now = this.ctx.currentTime;
      const freq = [110, 138.59, 164.81, 220][Math.floor(Math.random() * 4)];
      this.#tone(bus, {
        freq, type: 'sine', start: now + 0.02, dur: 0.7,
        gain: 0.02, attack: 0.05, release: 0.45,
      });
    };
    this.ambientTimer = window.setInterval(blip, 5800);
    return true;
  }

  stopAmbient() {
    if (this.ambientTimer) {
      clearInterval(this.ambientTimer);
      this.ambientTimer = null;
    }
    const amb = this.ambient;
    if (!amb || !this.ctx) return;
    this.ambient = null;
    const now = this.ctx.currentTime;
    try {
      amb.bus.gain.cancelScheduledValues(now);
      amb.bus.gain.setValueAtTime(Math.max(0.0001, amb.bus.gain.value), now);
      amb.bus.gain.exponentialRampToValueAtTime(0.0001, now + 0.8);
      window.setTimeout(() => {
        amb.nodes.forEach((n) => { try { n.stop(); } catch { /* already stopped */ } });
        try { amb.bus.disconnect(); } catch { /* already disconnected */ }
      }, 1000);
    } catch {
      /* already gone */
    }
  }

  /* ── game + UI sound effects ───────────────────────────────────────── */

  sfx(name = 'tick') {
    const ctx = this.ensure();
    if (!ctx || this.muted) return false;
    const now = ctx.currentTime + 0.005;
    const stamp = performance.now();
    if (stamp - (this.lastSfx.get(name) || 0) < 26) return false;
    this.lastSfx.set(name, stamp);

    switch (name) {
      case 'hit':
        this.#tone(this.master, { freq: 1046.5, type: 'triangle', start: now, dur: 0.09, gain: 0.07, release: 0.05 });
        this.#tone(this.master, { freq: 1568, type: 'sine', start: now + 0.012, dur: 0.07, gain: 0.035, release: 0.04 });
        break;
      case 'perfect':
        this.#tone(this.master, { freq: 1318.5, type: 'triangle', start: now, dur: 0.1, gain: 0.07, release: 0.06 });
        this.#tone(this.master, { freq: 1975.5, type: 'sine', start: now + 0.02, dur: 0.12, gain: 0.035, release: 0.08 });
        break;
      case 'miss':
        this.#tone(this.master, { freq: 146.83, glide: 82, type: 'sawtooth', start: now, dur: 0.16, gain: 0.06, release: 0.1, filter: 'lowpass', q: 2 });
        break;
      case 'found':
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
          this.#tone(this.master, { freq: f, type: 'triangle', start: now + i * 0.075, dur: 0.22, gain: 0.065, release: 0.12 });
        });
        break;
      case 'pickup':
        this.#tone(this.master, { freq: 880, glide: 1320, type: 'sine', start: now, dur: 0.12, gain: 0.06, release: 0.06 });
        break;
      case 'crash':
        this.#noise(this.master, { start: now, dur: 0.3, gain: 0.12, filter: 'lowpass', freq: 900 });
        this.#tone(this.master, { freq: 110, glide: 40, type: 'sawtooth', start: now, dur: 0.4, gain: 0.12, release: 0.25 });
        break;
      case 'start':
        this.#tone(this.master, { freq: 220, type: 'square', start: now, dur: 0.07, gain: 0.05, release: 0.04 });
        this.#tone(this.master, { freq: 440, type: 'square', start: now + 0.09, dur: 0.1, gain: 0.05, release: 0.06 });
        break;
      case 'over':
        this.#tone(this.master, { freq: 329.63, glide: 164.81, type: 'triangle', start: now, dur: 0.55, gain: 0.08, release: 0.4 });
        this.#noise(this.master, { start: now, dur: 0.4, gain: 0.04, filter: 'highpass', freq: 900 });
        break;
      case 'tick':
      default:
        this.#tone(this.master, { freq: 1200, type: 'square', start: now, dur: 0.035, gain: 0.028, release: 0.02 });
        break;
    }
    return true;
  }
}

export const audio = new AudioEngine();
export default audio;
