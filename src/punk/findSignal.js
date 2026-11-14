/* =========================================================================
   FIND THE SIGNAL / a site-wide hidden-object game
   Nine signals across the zine and the 3D campus. Local storage only.
   ========================================================================= */

const STORAGE_KEY = 'envision.signals.v1';
export const SIGNAL_TOTAL = 9;

export const SIGNAL_META = [
  { id: 'hero', label: 'COVER', where: 'the cover' },
  { id: 'manifesto', label: 'MANIFESTO', where: 'the manifesto' },
  { id: 'frequencies', label: 'FREQUENCIES', where: 'the frequency posters' },
  { id: 'campus', label: 'CAMPUS', where: 'the exploded campus' },
  { id: 'college', label: 'THE PLACE', where: 'the TSDC facts' },
  { id: 'arcade', label: 'ARCADE', where: 'the arcade' },
  { id: 'programme', label: 'PROGRAMME', where: 'the programme' },
  { id: 'wall', label: 'THE WALL', where: 'the photo wall' },
  { id: 'explorer', label: '3D CAMPUS', where: 'inside the 3D campus' },
];

const META_BY_ID = new Map(SIGNAL_META.map((item) => [item.id, item]));

function loadFound() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    if (!Array.isArray(raw)) return new Set();
    return new Set(raw.filter((id) => META_BY_ID.has(id)));
  } catch {
    return new Set();
  }
}

function saveFound(found) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...found]));
  } catch {
    /* progress remains for this page view */
  }
}

export class SignalHunt {
  constructor({ audio = null, toast = () => {}, onChange = null } = {}) {
    this.audio = audio;
    this.toast = toast;
    this.onChange = onChange;
    this.found = loadFound();
    this.root = document.querySelector('.signal-hud');
    this.toggleBtn = document.getElementById('signal-toggle');
    this.panel = document.getElementById('signal-panel');
    this.countEl = document.getElementById('signal-count');
    this.statusEl = document.getElementById('signal-status');
    this.barEl = document.getElementById('signal-progress-bar');
    this.hintBtn = document.getElementById('signal-hint');
    this.resetBtn = document.getElementById('signal-reset');
    this.closeBtn = document.getElementById('signal-close');
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.buttons = [];
    this._outside = null;
  }

  init() {
    this.buttons = [...document.querySelectorAll('[data-signal]')];
    for (const btn of this.buttons) {
      if (!btn.dataset.signalLabel) {
        btn.dataset.signalLabel = btn.getAttribute('aria-label') || 'Collect hidden signal';
      }
      btn.addEventListener('click', (event) => {
        event.preventDefault();
        this.collect(btn.dataset.signal, btn);
      });
    }

    this.toggleBtn?.addEventListener('click', () => this.togglePanel());
    this.closeBtn?.addEventListener('click', () => this.togglePanel(false));
    this.hintBtn?.addEventListener('click', () => this.hint());
    this.resetBtn?.addEventListener('click', () => this.reset());
    this._outside = (event) => {
      if (!this.root || this.panel?.hidden) return;
      if (!this.root.contains(event.target)) this.togglePanel(false);
    };
    document.addEventListener('pointerdown', this._outside);
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && this.panel && !this.panel.hidden) this.togglePanel(false);
    });

    this.refresh();
    return this;
  }

  get total() {
    return SIGNAL_TOTAL;
  }

  get count() {
    return this.found.size;
  }

  isFound(id) {
    return this.found.has(id);
  }

  collect(id, button = null) {
    if (!META_BY_ID.has(id) || this.found.has(id)) return false;
    this.found.add(id);
    saveFound(this.found);
    const meta = META_BY_ID.get(id);
    this.refresh();
    button?.blur();
    this.audio?.sfx('found');

    if (this.found.size >= SIGNAL_TOTAL) {
      this.toast('ALL NINE SIGNALS FOUND. The campus is yours. ✶', { duration: 5200 });
    } else {
      this.toast(`SIGNAL ${this.found.size}/${SIGNAL_TOTAL} FOUND — ${meta.label}. ${SIGNAL_TOTAL - this.found.size} still loose.`, { duration: 3800 });
    }
    this.onChange?.(this);
    return true;
  }

  refresh() {
    if (this.countEl) this.countEl.textContent = `${this.found.size} / ${SIGNAL_TOTAL}`;
    if (this.barEl) this.barEl.style.transform = `scaleX(${this.found.size / SIGNAL_TOTAL})`;
    if (this.statusEl) {
      this.statusEl.textContent = this.found.size >= SIGNAL_TOTAL
        ? `All ${SIGNAL_TOTAL} found on this device. No timer. No account. Just attention.`
        : `${this.found.size} of ${SIGNAL_TOTAL} found on this device. Hints are allowed.`;
    }
    if (this.toggleBtn) {
      this.toggleBtn.setAttribute('aria-label', `Find the Signal, ${this.found.size} of ${SIGNAL_TOTAL} found`);
    }

    for (const btn of this.buttons) {
      const id = btn.dataset.signal;
      const isFound = this.found.has(id);
      btn.classList.toggle('is-found', isFound);
      if (isFound) {
        btn.setAttribute('aria-label', 'Signal already found');
        btn.setAttribute('aria-disabled', 'true');
        btn.disabled = true;
        if (!btn.querySelector('.is-resolved')) {
          btn.innerHTML = '<span class="is-resolved" aria-hidden="true">★</span>';
        }
      } else {
        btn.removeAttribute('aria-disabled');
        btn.disabled = false;
        btn.innerHTML = '<span aria-hidden="true">✶</span>';
        btn.setAttribute('aria-label', btn.dataset.signalLabel || 'Collect hidden signal');
      }
    }
  }

  togglePanel(force) {
    if (!this.panel || !this.toggleBtn) return;
    const open = typeof force === 'boolean' ? force : this.panel.hidden;
    this.panel.hidden = !open;
    this.toggleBtn.setAttribute('aria-expanded', String(open));
    if (open) this.closeBtn?.focus({ preventScroll: true });
  }

  hint() {
    const hidden = this.found.size < SIGNAL_TOTAL;
    if (!hidden) {
      this.toast('Every signal is already found. Nothing left to chase — for now.');
      return;
    }
    const candidates = this.buttons.filter((btn) => !this.found.has(btn.dataset.signal) && btn.offsetParent !== null);
    if (candidates.length) {
      const btn = candidates[Math.floor(Math.random() * candidates.length)];
      const id = btn.dataset.signal;
      const meta = META_BY_ID.get(id);
      btn.scrollIntoView({ behavior: this.reduced ? 'auto' : 'smooth', block: 'center', inline: 'center' });
      btn.classList.remove('is-hinted');
      // Restart the hint animation reliably.
      void btn.offsetWidth;
      btn.classList.add('is-hinted');
      window.setTimeout(() => btn.classList.remove('is-hinted'), 3400);
      this.toast(`HINT: a signal is hiding near ${meta?.where || 'this page'}.`, { duration: 4000 });
      this.togglePanel(false);
      return;
    }

    const onExplorer = document.body.classList.contains('explore');
    this.toast(
      onExplorer
        ? 'Everything on this page is found. The other signals are hidden across the homepage zine.'
        : 'This page is clear. The last signals are inside the 3D campus — open the explorer.',
      { duration: 4600 }
    );
  }

  focusSignal(id) {
    const btn = this.buttons.find((b) => b.dataset.signal === id);
    if (btn && !this.found.has(id) && btn.offsetParent !== null) {
      btn.scrollIntoView({ behavior: this.reduced ? 'auto' : 'smooth', block: 'center' });
      btn.classList.remove('is-hinted');
      void btn.offsetWidth;
      btn.classList.add('is-hinted');
      window.setTimeout(() => btn.classList.remove('is-hinted'), 3400);
      this.togglePanel(false);
      return;
    }
    if (btn && this.found.has(id)) {
      this.toast(`${META_BY_ID.get(id)?.label || 'SIGNAL'} is already found.`);
      return;
    }
    this.toast(id === 'explorer'
      ? 'The ninth signal is inside the 3D campus. Open the explorer from the navigation.'
      : 'That signal lives on another page. Check the homepage zine.');
  }

  reset() {
    this.found.clear();
    saveFound(this.found);
    this.refresh();
    this.toast('HUNT RESET — nine signals are loose again.', { duration: 3600 });
    this.onChange?.(this);
  }
}

const pad = (n) => String(n).padStart(2, '0');

/** The fourth arcade booth: a scanner/status board for the site-wide hunt. */
export function mountSignalBooth(root, hunt) {
  if (!root) return null;
  root.innerHTML = `
    <div class="signal-console">
      <div class="signal-console-top">
        <p class="signal-console-kicker"><span class="blink-dot" aria-hidden="true"></span> SITE-WIDE SCANNER / LOCAL ONLY</p>
        <p class="signal-console-copy">Nine marks are hidden in plain sight across this zine and inside the 3D campus. Click the star when you spot it. The page is the level.</p>
      </div>
      <ol class="signal-node-grid" aria-label="Nine signal locations">
        ${SIGNAL_META.map((item, i) => `
          <li>
            <button type="button" class="signal-node" data-node="${item.id}" aria-label="Signal ${i + 1}: ${item.label}">
              <span class="node-index mono">${pad(i + 1)}</span>
              <span class="node-mark" aria-hidden="true">✶</span>
              <span class="node-label mono">${item.label}</span>
            </button>
          </li>`).join('')}
      </ol>
      <div class="signal-console-status">
        <div class="signal-console-meter"><i data-console-bar></i></div>
        <p class="mono" data-console-status>0 / ${SIGNAL_TOTAL} FOUND</p>
      </div>
      <div class="signal-console-actions">
        <button class="btn small acid" type="button" data-open-hunt>OPEN THE HUNT</button>
        <button class="btn small ghost" type="button" data-console-hint>GIVE ME A HINT</button>
        <button class="btn small ghost" type="button" data-console-reset>RESET</button>
      </div>
      <p class="signal-console-foot mono">No timer · no sign-in · progress stays in this browser</p>
    </div>`;

  const nodes = [...root.querySelectorAll('[data-node]')];
  const bar = root.querySelector('[data-console-bar]');
  const status = root.querySelector('[data-console-status]');

  const refresh = () => {
    for (const node of nodes) {
      const id = node.dataset.node;
      const found = hunt.isFound(id);
      node.classList.toggle('is-found', found);
      node.setAttribute('aria-pressed', String(found));
      node.querySelector('.node-mark').textContent = found ? '★' : '✶';
      if (!found) {
        node.title = `Signal ${SIGNAL_META.findIndex((m) => m.id === id) + 1} — ${META_BY_ID.get(id)?.where || ''}`;
      } else {
        node.title = `${META_BY_ID.get(id)?.label || 'Signal'} found`;
      }
    }
    bar.style.transform = `scaleX(${hunt.count / SIGNAL_TOTAL})`;
    status.textContent = `${hunt.count} / ${SIGNAL_TOTAL} FOUND`;
  };

  nodes.forEach((node) => node.addEventListener('click', () => hunt.focusSignal(node.dataset.node)));
  root.querySelector('[data-open-hunt]')?.addEventListener('click', () => hunt.togglePanel(true));
  root.querySelector('[data-console-hint]')?.addEventListener('click', () => hunt.hint());
  root.querySelector('[data-console-reset]')?.addEventListener('click', () => hunt.reset());
  refresh();

  return { refresh };
}

export default SignalHunt;
