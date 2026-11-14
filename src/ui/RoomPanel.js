import { gsap } from 'gsap';

const STATUS_LABEL = {
  verified: ['Verified layout', 'verified'],
  awaiting_verified_layout: ['Model present · layout unverified', 'placeholder'],
  awaiting_model: ['Awaiting model', 'placeholder'],
  placeholder: ['Placeholder', 'placeholder'],
  preview: ['Local preview · unverified', 'preview'],
  concept: ['Concept · from reference image', 'preview'],
  error: ['Failed to load', 'error'],
};

export class RoomPanel {
  constructor() {
    this.el = document.getElementById('room-panel');
    this.openBtn = document.getElementById('panel-open');
    this.$ = (id) => document.getElementById(id);
    this.$('panel-close').addEventListener('click', () => this.close());
    this.openBtn.addEventListener('click', () => this.open());
  }

  get isOpen() { return !this.el.hidden; }

  /**
   * @param {object} room   entry from data/rooms.json
   * @param {object} view   { status, measured?:{width,depth,height}, note?, source? }
   */
  render(room, view) {
    this.$('room-category').textContent = room.category || 'Room';
    this.$('room-name').textContent = room.name;

    const [label, cls] = STATUS_LABEL[view.status] || STATUS_LABEL.placeholder;
    const badge = this.$('room-status');
    badge.textContent = label;
    badge.className = `status-badge ${cls}`;

    this.$('room-desc').textContent = room.description || 'No verified description yet.';

    const fig = this.$('room-ref');
    fig.replaceChildren();
    const img = room.referenceImages?.[0];
    if (img) {
      const el = document.createElement('img');
      el.src = typeof img === 'string' ? img : img.src;
      el.alt = `Reference photograph of the ${room.name}`;
      el.loading = 'lazy';
      el.onerror = () => { fig.replaceChildren(emptyRef('Reference photo could not be loaded.')); };
      fig.appendChild(el);
      if (img.caption) {
        const cap = document.createElement('figcaption');
        cap.textContent = img.caption;
        fig.appendChild(cap);
      }
    } else {
      fig.appendChild(emptyRef('No verified reference photograph yet.'));
    }

    const facts = [
      ['Floor', room.floorId ?? 'Unverified'],
      ['Source', view.source || '—'],
    ];
    if (view.measured) {
      const m = view.measured;
      facts.push(['Model size', `${fmt(m.width)} × ${fmt(m.depth)} m`], ['Height', `${fmt(m.height)} m`]);
    }
    if (room.dimensions) {
      const d = room.dimensions;
      facts.push(['Surveyed', `${fmt(d.width)} × ${fmt(d.depth)} m`]);
    }
    const dl = this.$('room-facts');
    dl.replaceChildren(...facts.flatMap(([k, v]) => {
      const dt = document.createElement('dt'); dt.textContent = k;
      const dd = document.createElement('dd'); dd.textContent = v;
      return [dt, dd];
    }));

    this.$('room-note').textContent = view.note || '';
  }

  open() {
    if (this.isOpen) return;
    this.el.hidden = false;
    this.openBtn.classList.remove('show');
    gsap.fromTo(this.el, { opacity: 0, x: 16 }, { opacity: 1, x: 0, duration: 0.35, ease: 'power2.out' });
  }

  close() {
    if (!this.isOpen) return false;
    gsap.to(this.el, {
      opacity: 0, x: 16, duration: 0.25, ease: 'power2.in',
      onComplete: () => { this.el.hidden = true; this.openBtn.classList.add('show'); },
    });
    return true;
  }
}

function emptyRef(text) {
  const p = document.createElement('p');
  p.className = 'ref-empty';
  p.textContent = text;
  return p;
}

function fmt(n) { return Number(n).toFixed(n < 10 ? 2 : 1); }
