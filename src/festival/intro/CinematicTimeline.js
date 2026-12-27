import {clamp, smooth} from './config.js';

export const SHOTS = Object.freeze({
  DARKNESS: .65,
  CHARACTER_WALK: 2.85,
  LIGHT_DISCOVERY: 1.55,
  APPROACH_WALL: 1.8,
  PREPARE_SPRAY: 1.65,
  USER_CONTROL: Infinity,
  PAINT_COMPLETION: 1.25,
  LOGO_REVEAL: 1.55,
  WEBSITE_TRANSITION: .85,
  COMPLETE: Infinity,
});
const order = Object.keys(SHOTS);

export class CinematicTimeline {
  constructor(onState) {
    this.state = order[0];
    this.time = this.elapsed = 0;
    this.onState = onState;
  }
  advance() {
    const next = order[order.indexOf(this.state) + 1];
    if (!next) return;
    this.state = next;
    this.time = 0;
    this.onState(next);
  }
  finishPainting() {
    if (this.state !== 'USER_CONTROL') return false;
    this.advance();
    return true;
  }
  step(dt) {
    this.time += dt;
    this.elapsed += dt;
    if (this.time >= SHOTS[this.state]) this.advance();
  }
}

export function lampLevel(state, t) {
  if (state === 'DARKNESS' || state === 'CHARACTER_WALK') return 0;
  if (state === 'LIGHT_DISCOVERY') {
    return .62 * smooth(.13, .33, t) * (1 - smooth(.49, .66, t)) + smooth(.85, 1.25, t);
  }
  if (state === 'LOGO_REVEAL') return 1 - .97 * smooth(0, .25, t) + .97 * smooth(.32, .78, t);
  return 1;
}

// Choreography uses the existing pavement alongside the wall at z = .055.
export function blocking(state, t) {
  const stop = {x: -1.48, z: 1.09, yaw: Math.PI, stride: 0, walk: 0, arm: 0, notice: 0};
  if (state === 'DARKNESS') return {...stop, x: -6.5, z: 1.06, yaw: Math.PI / 2};
  if (state === 'CHARACTER_WALK') {
    const distance = 3.5 * smooth(0, SHOTS.CHARACTER_WALK, t);
    return {...stop, x: -6.5 + distance, z: 1.06, yaw: Math.PI / 2, stride: distance,
      walk: smooth(0, .32, t) * (1 - smooth(2.45, 2.85, t))};
  }
  if (state === 'LIGHT_DISCOVERY') return {...stop, x: -3, z: 1.06,
    yaw: Math.PI / 2 + .56 * smooth(.68, 1.55, t), notice: .67 * smooth(.27, .74, t)};
  if (state === 'APPROACH_WALL') {
    const p = smooth(0, 1.65, t);
    return {...stop, x: -3 + 1.52 * p, z: 1.06 + .03 * p, yaw: Math.PI / 2 + .56 + (Math.PI / 2 - .56) * smooth(.75, 1.8, t),
      stride: p * 1.52, walk: smooth(0, .25, t) * (1 - smooth(1.35, 1.7, t)), notice: .45 * (1 - p)};
  }
  if (state === 'PREPARE_SPRAY') return {...stop, arm: smooth(.03, 1.25, t), shake: Math.sin(t * 59) * smooth(.32, .45, t) * (1 - smooth(.8, 1.04, t))};
  if (state === 'USER_CONTROL') return {...stop, arm: 1};
  if (state === 'PAINT_COMPLETION') {
    const p = smooth(.33, 1.25, t);
    return {...stop, x: -1.48 - .35 * p, z: 1.09 + .67 * p, stride: -.76 * p, walk: smooth(.33, .62, t) * (1 - smooth(1, 1.25, t)), arm: 1 - smooth(0, .52, t)};
  }
  return {...stop, x: -1.83, z: 1.76, idle: clamp(t)};
}
