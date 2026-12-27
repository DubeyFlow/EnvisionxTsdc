import {SpraySound} from '../SpraySound.js';
import {FilmState as S} from './FilmTimeline.js';

export class FilmSound extends SpraySound {
  update(cue) {
    this.spray(this.enabled && cue.spray);
    if (!this.enabled || this.context?.state !== 'running') return;
    this.setupHum();
    const {state, time, tension, contact} = {
      ...cue, tension: cue.pose.tension || 0,
    };
    if (state !== this.lastAct) {
      this.lastAct = state;
      this.contactPlayed = false;
      this.sparkPlayed = false;
      if (state === S.REALITY_TRANSFORMATION) this.tone(128, .79, 'triangle', .024);
      if (state === S.LOGO_REVEAL) {
        this.tone(218, .94, 'sine', .042);
        this.tone(327, 1.15, 'sine', .023);
        this.tone(438, 1.38, 'sine', .013);
      }
    }
    if (state === S.SILENCE && time > .29 && !this.sparkPlayed) {
      this.sparkPlayed = true;
      this.tone(492, .19, 'triangle', .027);
    }
    if (state === S.CHARACTER_ACKNOWLEDGMENT && contact > .1 && !this.contactPlayed) {
      this.contactPlayed = true;
      this.tone(119, .15, 'triangle', .036);
      this.tone(556, .36, 'sine', .014);
    }
    if (state === S.FRAME_BREAK && time > .18 && !this.sparkPlayed) {
      this.sparkPlayed = true;
      this.tone(62, .38, 'triangle', .072);
      this.tone(960, .13, 'triangle', .019);
    }
    const phase = Math.floor(Math.abs(cue.pose.stride) * 5);
    if (cue.pose.walk > .2 && phase !== this.stepPhase) this.tone(69 + phase % 2 * 17, .09, 'triangle', .029);
    this.stepPhase = phase;
    const now = this.context.currentTime;
    this.hum.frequency.setTargetAtTime(58 + tension * 57, now, .09);
    this.humGain.gain.setTargetAtTime(.005 + tension * .037, now, .07);
  }
  setupHum() {
    if (this.hum) return;
    this.hum = this.context.createOscillator();
    this.hum.type = 'sine';
    this.humGain = this.context.createGain();
    this.humGain.gain.value = 0;
    this.hum.connect(this.humGain).connect(this.context.destination);
    this.hum.start();
  }
  dispose() {
    if (this.disposed) return;
    this.hum?.stop();
    this.hum?.disconnect();
    this.humGain?.disconnect();
    super.dispose();
  }
}
