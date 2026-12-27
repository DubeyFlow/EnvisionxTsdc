import * as THREE from 'three';
import {Feed, SEQUENCE, TAKEOVER_TIME, RECOVERY_TIME} from './BroadcastProgram.js';

const idleStarts = {
  dead: Feed.OFF, bars: Feed.BARS, lock: Feed.NO_SIGNAL, red: Feed.SEARCHING, static: Feed.STATIC,
};
const idleStates = [Feed.NO_SIGNAL, Feed.BUFFERING, Feed.STATIC, Feed.SEARCHING, Feed.BARS];
// Average emitted color and intensity, shared by the screen and their local spill lights.
const carriers = [
  [0x000000, 0], [0x7298c7, .29], [0xa5ccf1, .27], [0x5bb7ff, .36],
  [0x84c7f6, .34], [0x5095fb, .47], [0xdceeff, .55], [0xa6c7fc, .52],
  [0x2266f1, .65], [0x0086ff, .74], [0x63baff, 1], [0xb9dfff, .85],
].map(([color, level]) => ({color: new THREE.Color(color), level}));

export class BroadcastController {
  constructor(displays) {
    this.screens = new Map(displays.map((screen, index) => {
      const id = screen.type === 'hero' ? 'signal-06' : `receiver-${String(index + 1).padStart(2, '0')}`;
      const start = index % 6 === 1 ? Feed.BUFFERING : idleStarts[screen.type];
      return [id, {...screen, id, index, start, state: Feed.OFF, level: 0}];
    }));
    this.main = this.screens.get('signal-06');
    this.overrides = new Map();
    this.accumulated = new THREE.Color();
    this.reset();
  }

  beginSequence(time) {
    this.sequenceStart = time;
  }

  reset() {
    this.sequenceStart = Infinity;
    this.message = '';
    this.roomPower = 1;
    this.overrides.clear();
  }

  setScreen(id, feed, {time = 0, card = 0} = {}) {
    if (!this.screens.has(id) || !carriers[feed] || !Number.isFinite(time)) return false;
    this.overrides.set(id, {feed, at: time, card});
    return true;
  }

  releaseScreen(id) {
    this.overrides.delete(id);
  }

  update(time) {
    const act = time - this.sequenceStart;
    let cue;
    for (const item of SEQUENCE) if (act >= item.at) cue = item;
    this.message = cue?.message ?? '';
    const smooth = THREE.MathUtils.smoothstep;
    // One descending envelope under the takeover. No alternating light flashes.
    const fade = smooth(act, TAKEOVER_TIME + .13, TAKEOVER_TIME + .69);
    this.roomPower = 1 - .95 * fade + .37 * smooth(act, RECOVERY_TIME + 1.5, RECOVERY_TIME + 3.8);
    for (const screen of this.screens.values()) {
      const {index, start, id, material} = screen;
      let feed, age, card = 0, gain;
      const command = this.overrides.get(id);
      if (command && time >= command.at) {
        ({feed, card} = command);
        age = time - command.at;
        gain = 1;
      } else if (screen === this.main) {
        feed = cue?.feed ?? Feed.SEARCHING;
        age = cue ? act - cue.at : time;
        card = cue?.card ?? 0;
        gain = feed === Feed.PORTAL ? 1.72 : feed === Feed.HIJACKED ? 1.68 : 1.23;
      } else {
        const cycle = 4.8 + (index * .67) % 4.9;
        const offset = (index % 7) * .41;
        const step = Math.floor((time + offset) / cycle);
        feed = step === 0 ? start : idleStates[(index * 3 + step) % idleStates.length];
        age = step === 0 ? time : (time + offset) % cycle;
        const delay = (index % 7) * .067;
        const drop = TAKEOVER_TIME + .09 + delay;
        const blackout = smooth(act, drop, drop + .37);
        const recoverAt = RECOVERY_TIME + (index % 5) * .31;
        const recover = smooth(act, recoverAt, recoverAt + .64);
        gain = .72 * (1 - blackout) + .32 * recover;
        if (blackout === 1) feed = recover > 0 ? Feed.NO_SIGNAL : Feed.OFF;
      }
      const live = carriers[feed];
      const envelope = feed === Feed.OFF ? 0 : gain * (.92 + .08 * smooth(age, 0, .36));
      const power = envelope * (1 + .04 * Math.sin(time * 1.48 + index * 1.91));
      screen.state = feed;
      screen.level = live.level * power;
      const uniform = material.uniforms;
      uniform.clock.value = time;
      uniform.age.value = age;
      uniform.feed.value = feed;
      const alternate=screen!==this.main&&feed===Feed.NO_SIGNAL&&index%4<2?14+index%2:null;
      uniform.card.value = alternate??(feed === Feed.RESTRICTED && card > 0 ? 11 + card : feed);
      uniform.power.value = power;
    }
  }

  linkSpill(light, base, main = false) {
    const a = [...this.screens.values()].filter(screen => main === (screen === this.main));
    const weights = a.map(screen => ({
      screen, weight: main ? 1 : 1 / (1 + Math.pow(light.position.distanceTo(screen.position), 3)),
    }));
    const total = weights.reduce((sum, item) => sum + item.weight, 0);
    return () => {
      let level = 0;
      this.accumulated.setRGB(0, 0, 0);
      for (const {screen, weight} of weights) {
        const contribution = weight * screen.level;
        const {r, g, b} = carriers[screen.state].color;
        level += contribution;
        this.accumulated.r += r * contribution;
        this.accumulated.g += g * contribution;
        this.accumulated.b += b * contribution;
      }
      if (level > 0) light.color.copy(this.accumulated).multiplyScalar(1 / level);
      light.intensity = base * level / total;
    };
  }
}
