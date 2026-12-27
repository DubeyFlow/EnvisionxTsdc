import {clamp, smooth} from '../config.js';
import {tensionAmount} from './FilmTimeline.js';

const W = 1000, H = 600;
const edges = [
  '0,0 492,0 429,17 365,12 0,12', '435,12 501,0 1000,0 1000,17 728,12',
  '0,0 15,19 10,193 29,273 7,323 0,315', '0,306 13,331 15,600 0,600',
  '1000,0 1000,289 987,271 979,186 990,128 990,0', '1000,271 1000,600 986,585 991,398 972,339',
  '0,600 0,585 273,586 358,574 463,582 424,600', '432,600 535,576 619,588 1000,586 1000,600',
];
const exits = [[-155,-156,-14],[160,-155,13],[-230,-32,24],[-215,141,-19],[208,-90,-19],[242,124,18],[-141,151,-9],[139,157,15]];
const colors = ['#8cd4fc', '#fbbc3c', '#046af8', '#fbfcfd', '#fbbc3c', '#046af8', '#8cd4fc', '#fbbc3c'];

export function boundaryMarkup() {
  return `
    <svg class="film-border" viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 0H1000M0 600H1000"></path>
      <path data-edge-line="left" d="M0 0V600"></path>
      <path data-edge-line="right" d="M1000 0V600"></path>
      <path class="film-corner" d="M0 58V0H72M928 0H1000V58M1000 542V600H928M72 600H0V542"></path>
      <path class="film-seam" data-film-seam></path>
      <path class="film-crack" data-film-crack></path>
      <circle data-film-touch r="3.5" fill="#fbfcfd" opacity="0"></circle>
      <g class="film-break-pieces">${edges.map((points, i) => `<polygon points="${points}" fill="${colors[i]}"></polygon>`).join('')}</g>
    </svg>
    <div class="film-grip film-grip-left" data-pull="left" aria-hidden="true"><i></i></div>
    <div class="film-grip film-grip-right" data-pull="right" aria-hidden="true"><i></i></div>`;
}

export class FrameBoundary {
  constructor(screen, timeline, {signal}) {
    this.screen = screen;
    this.timeline = timeline;
    this.side = 'right';
    this.where = .68;
    this.target = this.offset = this.velocity = 0;
    this.tension = 0;
    this.hover = null;
    this.sceneImage = screen.querySelector('.film-image');
    this.line = Object.fromEntries([...screen.querySelectorAll('[data-edge-line]')].map(el => [el.dataset.edgeLine, el]));
    this.seam = screen.querySelector('[data-film-seam]');
    this.crack = screen.querySelector('[data-film-crack]');
    this.touch = screen.querySelector('[data-film-touch]');
    this.pieces = [...screen.querySelectorAll('.film-break-pieces polygon')];
    for (const grip of screen.querySelectorAll('[data-pull]')) {
      const options = {signal};
      grip.addEventListener('pointerenter', event => this.offer(grip, event), options);
      grip.addEventListener('pointerdown', event => this.down(grip, event), options);
      grip.addEventListener('pointermove', event => this.move(grip, event), options);
      grip.addEventListener('pointerleave', () => {
        if (!this.drag && this.timeline.interactive) {
          this.target = 0;
          this.hover = null;
        }
      }, options);
      for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
        grip.addEventListener(type, event => { if (event.pointerId === this.drag?.id) this.release(); }, options);
      }
    }
    window.addEventListener('blur', () => this.release(), {signal});
  }
  anchorAt(event) {
    const stage = this.screen.getBoundingClientRect();
    return clamp((event.clientY - stage.top) / stage.height, .22, .78);
  }
  offer(grip, event) {
    if (!this.timeline.interactive || this.drag || event.pointerType === 'touch') return;
    this.side = this.hover = grip.dataset.pull;
    this.where = this.anchorAt(event);
    this.target = this.side === 'right' ? 4 : -4;
  }
  down(grip, event) {
    if (!this.timeline.interactive || this.drag || event.button !== 0) return;
    event.preventDefault();
    this.side = grip.dataset.pull;
    this.where = this.anchorAt(event);
    const threshold = Math.max(31, Math.min(event.pointerType === 'touch' ? 50 : 96, this.screen.clientWidth * .115));
    this.drag = {id: event.pointerId, grip, start: event.clientX, threshold};
    grip.setPointerCapture(event.pointerId);
    this.target = 0;
    this.timeline.engage();
  }
  move(grip, event) {
    if (!this.drag) {
      this.offer(grip, event);
      return;
    }
    if (event.pointerId !== this.drag.id) return;
    const distance = event.clientX - this.drag.start;
    this.target = clamp(distance, -this.drag.threshold, this.drag.threshold) * .83;
    this.tension = tensionAmount(distance, this.drag.threshold);
    if (Math.abs(distance) >= this.drag.threshold) this.commit();
  }
  release(reset = true) {
    const pointer = this.drag;
    this.drag = null;
    if (pointer?.grip.hasPointerCapture(pointer.id)) pointer.grip.releasePointerCapture(pointer.id);
    this.hover = null;
    if (!reset) return;
    this.target = 0;
    this.tension = 0;
    this.timeline.release();
  }
  commit() {
    if (!this.timeline.interactive) return;
    if (!this.drag) {
      this.side = 'right';
      this.target = 63;
    }
    this.tension = 1;
    this.release(false);
    this.timeline.break();
  }
  update(dt, {contact, breakage, breakTime, hand}) {
    const step = Math.min(dt, 1 / 30);
    this.velocity += ((this.target - this.offset) * 235 - this.velocity * 23) * step;
    this.offset += this.velocity * step;
    if (Math.abs(this.target - this.offset) < .03 && Math.abs(this.velocity) < .07) this.offset = this.target;
    const right = this.side === 'right';
    const width = Math.max(this.screen.clientWidth, 1);
    const handY = hand ? clamp(hand.y, .22, .82) : .68;
    const y = (contact && !this.drag && !this.hover ? handY : this.where) * H;
    const amount = clamp((this.offset + (right ? 7 : -7) * contact) / width, -.22, .22);
    const edge = right ? W : 0, x = edge + amount * W;
    this.line.left.setAttribute('d', right ? 'M0 0V600' : this.bend(edge, x, y));
    this.line.right.setAttribute('d', right ? this.bend(edge, x, y) : 'M1000 0V600');
    this.screen.style.setProperty('--film-shear', (amount * 14).toFixed(3) + 'deg');
    this.screen.style.setProperty('--film-pull', (amount * 25).toFixed(3) + '%');
    this.screen.style.setProperty('--film-tension', this.tension.toFixed(3));
    this.screen.style.setProperty('--left-grip-x', right ? '0px' : (amount * width) + 'px');
    this.screen.style.setProperty('--right-grip-x', right ? (amount * width) + 'px' : '0px');
    const innerEdge = clamp((right ? 1 : 0) + amount, 0, 1) * 100;
    const centerY = y / H * 100;
    this.sceneImage.style.clipPath = right
      ? `polygon(0 0,100% 0,100% ${centerY - 27}%,${innerEdge}% ${centerY}%,100% ${centerY + 27}%,100% 100%,0 100%)`
      : `polygon(0 0,100% 0,100% 100%,0 100%,0 ${centerY + 27}%,${innerEdge}% ${centerY}%,0 ${centerY - 27}%)`;
    if (hand && contact) {
      const hx = clamp(hand.x + .018, .08, .94) * W, hy = handY * H;
      const joint = hx + (W - hx) * .65;
      this.seam.setAttribute('d', `M${hx} ${hy} L${joint - 30} ${hy + 13} L${joint} ${hy - 8} L${right ? x : W} ${y}`);
      this.seam.style.opacity = (contact * (.58 + this.tension * .37) * (1 - breakage)).toFixed(3);
      this.touch.setAttribute('cx', hx);
      this.touch.setAttribute('cy', hy);
      this.touch.setAttribute('opacity', (contact * (1 - breakage)).toFixed(3));
    }
    this.crack.setAttribute('d', `M${x} ${y}l${right ? -25 : 25} -20  ${right ? -54 : 54} 6 ${right ? -12 : 12} -20 M${x} ${y}l${right ? -37 : 37} 22 ${right ? -47 : 47} -5`);
    this.crack.style.opacity = (smooth(.18, .87, this.tension) * (1 - breakage)).toFixed(3);
    this.pieces.forEach((piece, index) => {
      const p = smooth(.10 + index * .013, .89 + index * .012, breakTime);
      const [dx, dy, rotate] = exits[index];
      piece.setAttribute('transform', `translate(${dx * p} ${dy * p}) rotate(${rotate * p} 500 300)`);
      piece.style.opacity = (1 - smooth(.55, 1, p)).toFixed(3);
    });
  }
  bend(edge, x, y) {
    return `M${edge} 0 C${edge} ${y * .65} ${x} ${y - 54} ${x} ${y} S${edge} ${y + 78} ${edge} 600`;
  }
}

