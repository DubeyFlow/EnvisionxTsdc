import {clamp, smooth} from '../config.js';

export const FilmState = Object.freeze({
  INITIALIZING: 'INITIALIZING', SILENCE: 'SILENCE', GRAFFITI_ANOMALY: 'GRAFFITI_ANOMALY',
  REALITY_TRANSFORMATION: 'REALITY_TRANSFORMATION', CHARACTER_ACKNOWLEDGMENT: 'CHARACTER_ACKNOWLEDGMENT',
  INTERACTION_READY: 'INTERACTION_READY', FRAME_DEFORMATION: 'FRAME_DEFORMATION', FRAME_BREAK: 'FRAME_BREAK',
  LOGO_REVEAL: 'LOGO_REVEAL', HOMEPAGE_TRANSITION: 'HOMEPAGE_TRANSITION', COMPLETE: 'COMPLETE',
});
const S = FilmState;
const cues = {
  [S.SILENCE]: [2.8, S.GRAFFITI_ANOMALY],
  [S.GRAFFITI_ANOMALY]: [3.05, S.REALITY_TRANSFORMATION],
  [S.REALITY_TRANSFORMATION]: [2.7, S.CHARACTER_ACKNOWLEDGMENT],
  [S.CHARACTER_ACKNOWLEDGMENT]: [3.18, S.INTERACTION_READY],
  [S.FRAME_BREAK]: [1.04, S.LOGO_REVEAL],
  [S.LOGO_REVEAL]: [1.76, S.HOMEPAGE_TRANSITION],
  [S.HOMEPAGE_TRANSITION]: [.9, S.COMPLETE],
};
export class FilmTimeline {
  constructor(onState) {
    this.onState = onState;
    this.state = S.INITIALIZING;
    this.time = this.elapsed = 0;
  }
  get interactive() { return this.state === S.INTERACTION_READY || this.state === S.FRAME_DEFORMATION; }
  enter(state) {
    this.state = state;
    this.time = 0;
    this.onState(state);
  }
  start() { if (this.state === S.INITIALIZING) this.enter(S.SILENCE); }
  engage() { if (this.state === S.INTERACTION_READY) this.enter(S.FRAME_DEFORMATION); }
  release() { if (this.state === S.FRAME_DEFORMATION) this.enter(S.INTERACTION_READY); }
  break() {
    if (!this.interactive) return false;
    this.enter(S.FRAME_BREAK);
    return true;
  }
  step(dt) {
    this.time += dt;
    this.elapsed += dt;
    const cue = cues[this.state];
    if (cue && this.time >= cue[0]) this.enter(cue[1]);
  }
}

export function sceneCue(state, time, elapsed, tension = 0) {
  const pose = {x: -1.45, z: 1.09, yaw: 2.75, arm: .14, walk: 0, stride: 0, notice: 0, tension, showCan: true, reach: 0};
  const cue = {state, time, elapsed, pose, lamp: 1, stroke: 0, growth: 0, lift: 0, breakage: 0, spray: false, contact: 0};
  if (state === S.SILENCE) {
    pose.yaw = 2.46 + .29 * smooth(1.5, 2.8, time);
    pose.notice = .24 * smooth(.9, 1.9, time);
    cue.lamp = .04 + .82 * smooth(.26, .90, time) - .19 * smooth(1.01, 1.16, time) + .33 * smooth(1.19, 1.67, time);
    return cue;
  }
  if (state === S.GRAFFITI_ANOMALY) {
    cue.stroke = smooth(.60, 1.62, time);
    cue.spray = time >= .60 && time < 1.62;
    cue.growth = smooth(1.64, 3.02, time);
    pose.arm = .14 + .86 * smooth(.10, .58, time) - .72 * smooth(1.68, 2.38, time);
    pose.notice = -.12 * smooth(1.8, 2.6, time);
    return cue;
  }
  cue.stroke = cue.growth = 1;
  if (state === S.REALITY_TRANSFORMATION) {
    cue.lift = smooth(.02, 2.45, time);
    const retreat = smooth(.38, 1.54, time);
    pose.z += .52 * retreat;
    pose.x += .13 * retreat;
    pose.arm = .28 * (1 - smooth(.40, 1.46, time));
    pose.notice = -.44 * smooth(.15, .92, time) + .19 * smooth(1.25, 2.7, time);
    pose.yaw -= .51 * smooth(.8, 2.7, time);
    pose.stride = -.55 * retreat;
    pose.walk = .68 * smooth(.37, .58, time) * (1 - smooth(1.24, 1.55, time));
    cue.lamp = 1 - .13 * Math.sin(Math.PI * smooth(.18, 1.2, time));
    return cue;
  }
  cue.lift = 1;
  if (state === S.CHARACTER_ACKNOWLEDGMENT) {
    const step = smooth(.55, 1.51, time);
    pose.x = -1.32 + .39 * step;
    pose.z = 1.61 + .02 * step;
    pose.yaw = 2.24 - 1.72 * smooth(.04, 1.33, time);
    pose.notice = -.25 + .45 * smooth(.12, 1.07, time);
    pose.arm = 0;
    pose.stride = step * .4;
    pose.walk = .53 * smooth(.53, .73, time) * (1 - smooth(1.19, 1.50, time));
    pose.reach = smooth(1.32, 2.16, time);
    cue.contact = smooth(2.02, 2.25, time);
    return cue;
  }
  Object.assign(pose, {x: -.93, z: 1.63, yaw: .52, arm: 0, notice: .20 + .14 * tension, reach: 1});
  cue.contact = 1;
  if (state === S.FRAME_BREAK) {
    cue.breakage = smooth(.19, 1.04, time);
    pose.reach = 1 - smooth(.2, .69, time);
    pose.notice += .32 * smooth(.21, .55, time);
    cue.lamp = 1 - .27 * cue.breakage;
  }
  if (state === S.LOGO_REVEAL || state === S.HOMEPAGE_TRANSITION || state === S.COMPLETE) {
    cue.breakage = 1;
    pose.reach = 0;
  }
  return cue;
}

export function tensionAmount(distance, threshold) {
  return clamp(Math.abs(distance) / threshold);
}
