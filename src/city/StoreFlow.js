import { DESTINATIONS, getStore, insideZone } from './config.js';

export const STATES = Object.freeze({ INTRO: 'INTRO', DRIVE: 'CITY_DRIVING', AUTO: 'CITY_AUTODRIVE', INTERACT: 'STORE_INTERACTION', TRANSITION: 'STORE_TRANSITION', PAGE: 'STORE_PAGE', RETURN: 'RETURN_TO_CITY' });
const allowed = {
  INTRO: ['CITY_DRIVING'], CITY_DRIVING: ['CITY_AUTODRIVE', 'STORE_INTERACTION', 'STORE_TRANSITION', 'INTRO'],
  CITY_AUTODRIVE: ['CITY_DRIVING', 'STORE_INTERACTION', 'STORE_TRANSITION', 'INTRO'],
  STORE_INTERACTION: ['CITY_DRIVING', 'CITY_AUTODRIVE', 'STORE_TRANSITION', 'INTRO'],
  STORE_TRANSITION: ['STORE_PAGE', 'RETURN_TO_CITY'], STORE_PAGE: ['RETURN_TO_CITY'], RETURN_TO_CITY: ['CITY_DRIVING'],
};
export class StoreFlow {
  constructor({ capture, lock, restore, onTransition = () => {}, onPage = () => {}, onReturn = () => {}, onResume = () => {}, onState = () => {}, reduced = false }) {
    Object.assign(this, { capture, lock, restore, onTransition, onPage, onReturn, onResume, onState, reduced });
    this.state = STATES.INTRO; this.nearby = null; this.store = null; this.saved = null; this.elapsed = 0; this.duration = reduced ? 0 : .85;
  }
  set(next) {
    if (next === this.state) return;
    if (!allowed[this.state]?.includes(next)) throw Error(`Invalid city state transition: ${this.state} → ${next}`);
    this.state = next; this.onState(next);
  }
  get canDrive() { return [STATES.DRIVE, STATES.AUTO, STATES.INTERACT].includes(this.state); }
  start() { if (this.state === STATES.INTRO) this.set(STATES.DRIVE); }
  replayIntro() { if (!this.canDrive) return false; this.nearby = null; this.set(STATES.INTRO); return true; }
  adoptPage(id) {
    const store = getStore(id); if (!store || !this.canDrive) return false;
    this.saved = this.capture(); this.store = store; this.nearby = null; this.lock(); this.set(STATES.TRANSITION); this.set(STATES.PAGE); return true;
  }
  auto(active) { if (this.canDrive) this.set(active ? STATES.AUTO : STATES.DRIVE); }
  proximity(car, autoActive = false) {
    if (!this.canDrive) { this.nearby = null; return null; }
    this.nearby = DESTINATIONS.find(store => insideZone(car, store)) || null;
    this.set(this.nearby ? STATES.INTERACT : autoActive ? STATES.AUTO : STATES.DRIVE);
    return this.nearby;
  }
  enter(id, car, { direct = false } = {}) {
    const store = getStore(id);
    if (!store || !this.canDrive || (!direct && !insideZone(car, store))) return false;
    this.saved = this.capture(); this.store = store; this.nearby = null; this.lock(); this.elapsed = 0;
    this.set(STATES.TRANSITION); this.onTransition({ store, snapshot: this.saved, duration: this.duration, direct });
    if (!this.duration) this.update(0);
    return true;
  }
  exit() {
    if (![STATES.PAGE, STATES.TRANSITION].includes(this.state)) return false;
    this.set(STATES.RETURN); this.elapsed = 0; this.onReturn({ snapshot: this.saved, duration: this.duration });
    if (!this.duration) this.update(0);
    return true;
  }
  update(dt) {
    if (![STATES.TRANSITION, STATES.RETURN].includes(this.state)) return;
    this.elapsed += dt;
    if (this.elapsed + 1e-9 < this.duration) return;
    if (this.state === STATES.TRANSITION) { this.set(STATES.PAGE); this.onPage(this.store); }
    else {
      const saved = this.saved; this.restore(saved); this.saved = null; this.store = null;
      this.set(STATES.DRIVE); this.onResume(saved);
    }
  }
}
