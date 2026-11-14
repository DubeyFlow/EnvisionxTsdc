import { gsap } from 'gsap';

export class LoadingScreen {
  constructor() {
    this.el = document.getElementById('loader');
    this.fill = document.getElementById('progress-fill');
    this.log = document.getElementById('status-log');
    this.enterBtn = document.getElementById('enter-btn');
    this.retryBtn = document.getElementById('retry-btn');
    gsap.from('.wm-letter', { y: 24, opacity: 0, duration: 0.7, stagger: 0.05, ease: 'power3.out' });
    gsap.from('.loader-sub', { opacity: 0, duration: 0.8, delay: 0.4 });
  }

  /** Adds a status line; returns a handle to update it. */
  step(text) {
    const li = document.createElement('li');
    li.textContent = text;
    this.log.appendChild(li);
    while (this.log.children.length > 5) this.log.firstChild.remove();
    return {
      ok: (t) => { li.className = 'ok'; if (t) li.textContent = t; },
      warn: (t) => { li.className = 'warn'; if (t) li.textContent = t; },
      err: (t) => { li.className = 'err'; if (t) li.textContent = t; },
      text: (t) => { li.textContent = t; },
    };
  }

  progress(fraction) {
    this.fill.style.width = `${Math.round(Math.max(0, Math.min(1, fraction)) * 100)}%`;
  }

  /** Resolves when the visitor presses Enter (button or key). */
  ready(label = 'Enter') {
    this.progress(1);
    this.retryBtn.hidden = true;
    this.enterBtn.textContent = label;
    this.enterBtn.hidden = false;
    gsap.fromTo(this.enterBtn, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.5 });
    this.enterBtn.focus({ preventScroll: true });
    return new Promise((resolve) => {
      const go = () => { cleanup(); resolve(); };
      const onKey = (e) => { if (e.key === 'Enter') go(); };
      const cleanup = () => { this.enterBtn.removeEventListener('click', go); window.removeEventListener('keydown', onKey); };
      this.enterBtn.addEventListener('click', go);
      window.addEventListener('keydown', onKey);
    });
  }

  failed(onRetry) {
    this.retryBtn.hidden = false;
    this.retryBtn.onclick = () => { this.retryBtn.hidden = true; onRetry(); };
  }

  hide() {
    this.el.style.pointerEvents = 'none'; // the world is usable immediately, even mid-fade
    return gsap.to(this.el, {
      opacity: 0, duration: 0.7, ease: 'power2.inOut',
      onComplete: () => { this.el.hidden = true; this.el.style.display = 'none'; },
    });
  }

  show() {
    this.el.hidden = false;
    this.el.style.display = '';
    this.el.style.pointerEvents = '';
    this.enterBtn.hidden = true;
    this.progress(0);
    gsap.to(this.el, { opacity: 1, duration: 0.3 });
  }
}
