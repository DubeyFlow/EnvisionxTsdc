import {editTime, PREVIEW_CUE, GRAB_START, GRAB_CONTACT, GRAB_END, SCREEN_CROSS, FINAL_BEATS, RULE_BARRIERS, BREAK_CUE} from './CameraTiming.js';

const tone = (from, to, level, length, wave = 'sine') => ({from, to, level, length, wave});
const noise = (from, to, level, length, filter = 'bandpass') => ({from, to, level, length, filter});
const foot = [noise(280, 115, .23, .11), tone(92, 43, .14, .14)];
const cues = [
  [0.16, [noise(2400, 670, .20, .24), tone(117, 62, .13, .33, 'triangle')]],
  [0.83, [noise(735, 1760, .13, .36)]],
  [2.28, [noise(3400, 1500, .12, .31)]],
  ...[5.27, 5.79, 6.40, 10.77, 11.36, 11.91, 22.64, 23.39].map(time => [time, foot]),
  [PREVIEW_CUE, [tone(192, 143, .12, .25, 'triangle'), noise(1200, 810, .13, .21)]],
  ...[1.45, 3, 4.55].map((time, index) => [PREVIEW_CUE + time, [tone(135 - index * 15, 93, .10, .13, 'triangle')]]),
  [PREVIEW_CUE + 6.10, [noise(3300, 420, .20, .38), tone(110, 69, .10, .31)]],
  [PREVIEW_CUE + 7.72, [noise(1670, 290, .23, .21), tone(82, 41, .21, .29)]],
  [GRAB_START + .02, [tone(87, 36, .22, .52), noise(6900, 560, .17, .43)]],
  [GRAB_START + .58, [noise(275, 1680, .17, .44), tone(52, 77, .12, .43)]],
  [GRAB_CONTACT, [tone(112, 38, .31, .42), noise(1600, 240, .26, .36),tone(274,91,.17,.19,'triangle')]],
  [GRAB_END - .64, [tone(180, 37, .16, .70, 'triangle'), noise(320, 3100, .14, .72)]],
  [SCREEN_CROSS - .15, [tone(58, 396, .12, .40, 'triangle'), noise(515, 4600, .20, .37)]],
  ...[FINAL_BEATS.lost, FINAL_BEATS.override, FINAL_BEATS.liberated].map((time, i) =>
    [SCREEN_CROSS + time, [tone(180 + i * 53, 78 + i * 46, .12, .21, 'triangle'), noise(2200 + i * 220, 910, .09, .18)]]),
  ...RULE_BARRIERS.map((time,i)=>[SCREEN_CROSS+time,[
    noise(1210+i*480,245,.11,.17),tone(89+i*23,46,.13,.27,'triangle'),
  ]]),
  [SCREEN_CROSS+BREAK_CUE+.13,[tone(131,45,.26,.47),tone(510,176,.12,.24,'triangle'),noise(3180,880,.19,.29)]],
  [SCREEN_CROSS + FINAL_BEATS.logo + .16, [
    tone(112, 42, .32, .76), tone(98, 96, .20, .92, 'triangle'), tone(196, 196, .11, .87),
    tone(293.7, 293.7, .08, .72), noise(5200, 1440, .14, .48),
  ]],
  [SCREEN_CROSS + FINAL_BEATS.handoff, [tone(293, 109, .09, .39), noise(670, 230, .10, .42)]],
].map(([time, voices]) => ({at: editTime(time), voices})).sort((a, b) => a.at - b.at);

const calmStart = editTime(GRAB_START - .49);
const calmEnd = editTime(GRAB_START);
const blackout = editTime(PREVIEW_CUE + 7.72);
const portal = editTime(SCREEN_CROSS);

export class SignalSound {
  constructor() {
    this.last = -1;
    this.nodes = new Set();
  }

  get enabled() { return this.context?.state === 'running'; }

  async toggle() {
    if (this.disposed) return;
    if (this.enabled) {
      this.stop();
      await this.context.suspend();
      return;
    }
    const Context = window.AudioContext ?? window.webkitAudioContext;
    if (!Context) return;
    this.context ??= new Context();
    await this.context.resume();
    if (!this.disposed && !this.bus) this.build();
  }

  build() {
    const context = this.context;
    this.bus = context.createGain();
    this.bus.gain.value = .60;
    const compressor = context.createDynamicsCompressor();
    compressor.threshold.value = -17;
    compressor.ratio.value = 4;
    this.bus.connect(compressor).connect(context.destination);

    this.noise = context.createBuffer(1, Math.floor(context.sampleRate * 1.6), context.sampleRate);
    const raw = this.noise.getChannelData(0);
    let seed = 121393;
    for (let i = 0; i < raw.length; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      raw[i] = seed / 2147483648 - 1;
    }

    this.bed = context.createGain();
    this.bed.gain.value = 0;
    this.bed.connect(this.bus);
    for (const [frequency, level, type] of [[57, .17, 'sine'], [115.5, .072, 'triangle'], [36, .20, 'sine']]) {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.frequency.value = frequency;
      oscillator.type = type;
      gain.gain.value = level;
      oscillator.connect(gain).connect(this.bed);
      oscillator.start();
    }
    const staticSource = context.createBufferSource();
    staticSource.buffer = this.noise;
    staticSource.loop = true;
    const staticFilter = context.createBiquadFilter();
    staticFilter.type = 'bandpass';
    staticFilter.frequency.value = 1720;
    const staticGain = context.createGain();
    staticGain.gain.value = .10;
    staticSource.connect(staticFilter).connect(staticGain).connect(this.bed);
    staticSource.start();
  }

  update(time, rate) {
    if (this.enabled && this.bus) {
      const amplitude = time >= calmStart && time < calmEnd ? .007
        : time >= portal ? .03 : time >= blackout ? .10 : .29 + .08 * Math.sin(time * .87);
      this.bed.gain.setTargetAtTime(amplitude, this.context.currentTime, .06);
      if (time > this.last && time - this.last < .3) {
        for (const cue of cues) if (this.last < cue.at && time >= cue.at) {
          for (const voice of cue.voices) this.play(voice, rate);
        }
      }
    }
    this.last = time;
  }

  play(cue, rate) {
    const context = this.context;
    const amp = context.createGain();
    const start = context.currentTime;
    const duration = cue.length / Math.max(rate, .5);
    let source, filter;
    if (cue.filter) {
      source = context.createBufferSource();
      source.buffer = this.noise;
      source.loop = duration > this.noise.duration;
      filter = context.createBiquadFilter();
      filter.type = cue.filter;
      filter.Q.value = .79;
      filter.frequency.setValueAtTime(cue.from, start);
      filter.frequency.exponentialRampToValueAtTime(cue.to, start + duration);
      source.connect(filter).connect(amp);
    } else {
      source = context.createOscillator();
      source.type = cue.wave;
      source.frequency.setValueAtTime(cue.from, start);
      source.frequency.exponentialRampToValueAtTime(cue.to, start + duration);
      source.connect(amp);
    }
    amp.gain.setValueAtTime(.001, start);
    amp.gain.linearRampToValueAtTime(cue.level, start + Math.min(.042, duration * .25));
    amp.gain.exponentialRampToValueAtTime(.001, start + duration);
    amp.connect(this.bus);
    this.nodes.add(source);
    source.onended = () => { this.nodes.delete(source); source.disconnect(); filter?.disconnect(); amp.disconnect(); };
    source.start();
    source.stop(start + duration + .006);
  }

  stop() {
    if (this.bed) {
      const now = this.context.currentTime;
      this.bed.gain.cancelScheduledValues(now);
      this.bed.gain.setTargetAtTime(0, now, .028);
    }
    for (const node of this.nodes) try { node.stop(); } catch { /* Already stopped. */ }
  }

  dispose() {
    this.disposed = true;
    this.stop();
    if (this.context && this.context.state !== 'closed') void this.context.close().catch(() => {});
  }
}
