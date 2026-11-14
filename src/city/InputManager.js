const KEYS = new Set(['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'c', 'e', 'enter', 'r', 'm', 'escape']);
export class InputManager {
  constructor({ onAction, enabled = () => true }) {
    this.abort = new AbortController(); this.keys = new Set(); this.pointers = new Map(); this.enabled = enabled;
    const signal = this.abort.signal;
    window.addEventListener('keydown', e => {
      if (!enabled() || e.target.closest('input,textarea,select,[contenteditable],dialog')) return;
      const k = e.key.toLowerCase(); if (!KEYS.has(k)) return;
      // Enter on a focused DOM control must retain native keyboard activation.
      if(k==='enter'&&e.target.closest('button,a,summary,[role="button"]'))return;
      e.preventDefault(); this.keys.add(k);
      if (!e.repeat) onAction(k);
    }, { signal });
    window.addEventListener('keyup', e => this.keys.delete(e.key.toLowerCase()), { signal });
    window.addEventListener('blur', () => this.clear(), { signal });
    document.addEventListener('visibilitychange', () => this.clear(), { signal });
    document.addEventListener('focusin', e => { if (e.target.closest('input,textarea,select,[contenteditable],dialog')) this.clear(); }, { signal });
    this.buttons=[...document.querySelectorAll('[data-input]')];
    window.addEventListener('resize',()=>this.clear(),{signal});
    for (const button of this.buttons) {
      button.addEventListener('pointerdown', e => { if (!enabled()) return; e.preventDefault(); button.setPointerCapture(e.pointerId); this.pointers.set(e.pointerId, button.dataset.input); button.classList.add('pressed'); }, { signal });
      const release = e => { this.pointers.delete(e.pointerId); if([...this.pointers.values()].includes(button.dataset.input))button.classList.add('pressed');else button.classList.remove('pressed'); };
      for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) button.addEventListener(type, release, { signal });
    }
  }
  read() {
    const has = (...keys) => keys.some(k => this.keys.has(k)) || [...this.pointers.values()].some(k => keys.includes(k));
    return { throttle: +has('w', 'arrowup', 'throttle'), brake: +has('s', 'arrowdown', 'brake'), steer: +has('d', 'arrowright', 'right') - +has('a', 'arrowleft', 'left') };
  }
  clear() { this.keys.clear();const ids=[...this.pointers.keys()];this.pointers.clear();for(const button of this.buttons||[]){button.classList.remove('pressed');for(const id of ids)if(button.hasPointerCapture?.(id))button.releasePointerCapture(id);} }
  dispose() { this.clear(); this.abort.abort(); }
}
