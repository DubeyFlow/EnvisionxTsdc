import {EscapeSound} from './Sound.js';

export class SpraySound extends EscapeSound {
  async toggle() {
    if (this.disposed) return false;
    if (this.togglePending) return this.togglePending;
    this.togglePending = super.toggle();
    try {
      const enabled = await this.togglePending;
      if (!this.disposed && enabled) this.setupNoise();
      return !this.disposed && enabled;
    } finally { this.togglePending = null; }
  }
  setupNoise() {
    if (this.noise) return;
    const ctx = this.context;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * .7;
    this.noise = ctx.createBufferSource();
    this.noise.buffer = buffer;
    this.noise.loop = true;
    const low = ctx.createBiquadFilter(), hiss = ctx.createBiquadFilter();
    low.type = 'lowpass';
    low.frequency.value = 155;
    hiss.type = 'bandpass';
    hiss.frequency.value = 2800;
    hiss.Q.value = .7;
    this.ambience = ctx.createGain();
    this.ambience.gain.value = .055;
    this.sprayGain = ctx.createGain();
    this.sprayGain.gain.value = 0;
    this.noise.connect(low).connect(this.ambience).connect(ctx.destination);
    this.noise.connect(hiss).connect(this.sprayGain).connect(ctx.destination);
    this.noise.start();
  }
  spray(active) {
    if (active === this.spraying || !this.sprayGain) return;
    this.spraying = active;
    this.sprayGain.gain.setTargetAtTime(active ? .16 : 0, this.context.currentTime, .028);
    if (!active && this.enabled) this.tone(465, .07, 'triangle', .009);
  }
  cue(state, time, block, lamp) {
    if (!this.enabled) return;
    if (state !== this.state) {
      this.state = state;
      this.shakes = 0;
      this.lastStep = -1;
      if (state === 'LOGO_REVEAL') this.reveal = false;
    }
    const step = Math.floor(Math.abs(block.stride) * 2.4);
    if (block.walk > .3 && step !== this.lastStep) {
      this.lastStep = step;
      this.tone(74 + step % 2 * 19, .105, 'triangle', .032);
    }
    const lit = lamp > .35;
    if (lit !== this.lit) this.tone(lit ? 835 : 250, .14, 'triangle', .014);
    this.lit = lit;
    if (state === 'PREPARE_SPRAY' && time > .34 && time < 1 && Math.floor(time * 12) > this.shakes) {
      this.shakes = Math.floor(time * 12);
      this.tone(1000 + (this.shakes % 3) * 270, .054, 'triangle', .013);
    }
    if (state === 'LOGO_REVEAL' && time > .64 && !this.reveal) {
      this.reveal = true;
      this.tone(220, .7, 'sine', .035);
      this.tone(440, .95, 'sine', .022);
    }
  }
  suspend() { this.spray(false); super.suspend(); }
  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.noise?.stop();
    this.noise?.disconnect();
    this.ambience?.disconnect();
    this.sprayGain?.disconnect();
    super.dispose();
  }
}
