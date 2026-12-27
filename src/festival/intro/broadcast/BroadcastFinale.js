import {FINAL_BEATS, SCREEN_CROSS, TUNNEL_START} from './CameraTiming.js';
import {SignalTunnel} from './SignalTunnel.js';

const {lost, override, liberated, logo, handoff, end} = FINAL_BEATS;
const lines = [
  {time: lost, words: ['SIGNAL', 'LOST.']},
  {time: override, words: ['SYSTEM', 'OVERRIDDEN.']},
  {time: liberated, words: ['TRANSMISSION', 'LIBERATED.']},
];

const remap = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
function ease(t, a, b) {
  const f = remap(t, a, b);
  return f * f * (3 - 2 * f);
}

const mark = (alt = '') => `<img src="/logo.png" width="8423" height="3220" alt="${alt}" draggable="false">`;
const cuts = [
  [0, 19, -27, -22, -8], [19, 39, 33, -10, 6], [39, 61, -40, 8, -6],
  [61, 80, 31, 14, 5], [80, 100, -27, 25, -7],
];

export class BroadcastFinale {
  constructor(dialog) {
    this.dialog = dialog;
    const stage = document.createElement('div');
    stage.className = 'signal-finale';
    stage.hidden = true;
    stage.innerHTML = `
      <div class="signal-passage" aria-hidden="true"><canvas></canvas></div>
      <div class="signal-messages" aria-hidden="true">
        ${lines.map(({words}, i) => `<p class="signal-message" data-line="${i}" hidden>${words.map(word => `<span>${word}</span>`).join(' ')}</p>`).join('')}
      </div>
      <div class="signal-poster" hidden>
        <div class="signal-poster-plates" aria-hidden="true"><i></i><i></i></div>
        <div class="signal-bridge" aria-hidden="true">${cuts.map(()=>'<i></i>').join('')}</div>
        <div class="signal-lockup">
          <div class="signal-mark">
            ${cuts.map(() => `<span class="signal-cut" aria-hidden="true">${mark()}</span>`).join('')}
            ${mark('ENVISION')}
          </div>
          <p>BREAK THE FRAME</p>
        </div>
      </div>`;
    dialog.querySelector('.broadcast-shade').after(stage);
    this.stage = stage;
    this.passage = stage.querySelector('.signal-passage');
    this.cards = [...stage.querySelectorAll('.signal-message')];
    this.poster = stage.querySelector('.signal-poster');
    this.wings = [...stage.querySelectorAll('.signal-poster-plates i')];
    this.bridge=[...stage.querySelectorAll('.signal-bridge i')];
    this.mark = stage.querySelector('.signal-mark');
    this.full = this.mark.querySelector(':scope > img');
    this.cuts = [...this.mark.querySelectorAll('.signal-cut')];
    this.tagline = this.poster.querySelector('.signal-lockup p');
    this.tunnel = new SignalTunnel(stage.querySelector('canvas'));
    this.home = document.querySelector('.network-stage .wall-logo img');
    this.cuts.forEach((piece, i) => {
      const [top, bottom] = cuts[i];
      piece.style.clipPath = `inset(${top}% 0 ${100 - bottom}%)`;
    });
  }

  invalidate() { this.landing = undefined; }

  clear() {
    if (this.stage.hidden) return;
    this.stage.hidden = true;
    delete this.dialog.dataset.finale;
    delete this.dialog.dataset.beat;
    this.landing = undefined;
    document.body.classList.remove('signal-logo-travel');
  }

  measureLanding() {
    if (!this.home) return null;
    const dest = this.home.getBoundingClientRect(), origin = this.mark.getBoundingClientRect();
    if (!this.home.offsetWidth || dest.bottom < 0 || dest.top > innerHeight || !origin.width) return null;
    let rotation = 0;
    for (const element of [this.home.parentElement, this.home.closest('.network-stage')]) {
      const matrix = new DOMMatrixReadOnly(getComputedStyle(element).transform);
      rotation += Math.atan2(matrix.b, matrix.a);
    }
    return {
      x: dest.left + (dest.width - origin.width) / 2 - origin.left,
      y: dest.top + (dest.height - origin.height) / 2 - origin.top,
      scale: this.home.offsetWidth / origin.width, rotation,
    };
  }

  paint(time) {
    if (time < TUNNEL_START) {
      this.clear();
      return '';
    }
    const age = time - SCREEN_CROSS;
    this.stage.hidden = false;
    const phase = age < 0 ? 'crossing' : age < logo ? 'tunnel' : age < handoff ? 'reveal' : 'handoff';
    if (this.dialog.dataset.finale !== phase) this.dialog.dataset.finale = phase;
    const aperture = ease(time, TUNNEL_START, SCREEN_CROSS);
    this.passage.hidden = age > logo + .51;
    let climax='';
    if (!this.passage.hidden) {
      const left = 31 * (1 - aperture), top = 29 * (1 - aperture);
      const k = 8 * (1 - aperture);
      this.passage.style.clipPath = `polygon(${left + k}% ${top}%,${100 - left}% ${top}%,${100 - left}% ${100 - top - k}%,${100 - left - k}% ${100 - top}%,${left}% ${100 - top}%,${left}% ${top + k}%)`;
      climax=this.tunnel.draw(Math.max(0, time - TUNNEL_START), age, ease(age, liberated + .30, logo + .32), this.quiet);
    }

    const active = age >= logo ? -1 : lines.findLastIndex(beat => age >= beat.time);
    this.cards.forEach((card, i) => {
      card.hidden = i !== active;
      if (card.hidden) return;
      const enter = 1 - ease(age, lines[i].time, lines[i].time + .17);
      const next = lines[i + 1]?.time ?? logo;
      const leave = ease(age, next - .105, next);
      card.style.setProperty('--slice', `${enter * 85 + leave * 19}%`);
      card.style.setProperty('--shunt', `${(enter * 17 - leave * 9) * (i === 1 ? -1 : 1)}vw`);
      card.style.setProperty('--lower-strip', `${(-enter * 12 + leave * 6) * (i === 1 ? -1 : 1)}vw`);
      card.style.opacity = 1 - leave * .74;
    });

    this.poster.hidden = age < logo;
    if (this.poster.hidden) {
      this.dialog.dataset.beat = climax ? 'break-the-frame' : active < 0 ? 'entry' : ['lost', 'override', 'liberated'][active];
      return climax||(active >= 0 ? lines[active].words.join(' ') : '');
    }
    this.dialog.dataset.beat = phase === 'handoff' ? 'homepage' : 'logo';
    const open = ease(age, logo, logo + .40);
    const leave = ease(age, handoff, end - .06);
    this.wings[0].style.transform = `translate3d(${-leave * 108}%,${(1 - open) * -100 - leave * 9}%,0)`;
    this.wings[1].style.transform = `translate3d(${leave * 108}%,${(1 - open) * 100 + leave * 9}%,0)`;
    const assemble = ease(age, logo + .05, logo + .61);
    for(const [i,shard] of this.bridge.entries()){
      const [, , x,y,turn]=cuts[i];
      const settle=ease(age,logo,logo+.56+i*.023);
      shard.style.transform=`translate3d(${x*(2.7-2.2*settle)}vw,${y*(2.2-1.83*settle)}vh,0) rotate(${turn*(2.9-settle)}deg) scale(${1-.52*settle})`;
      shard.style.opacity=this.quiet ? 0 : (1-settle)*open*.88;
    }
    this.cuts.forEach((piece, i) => {
      const [, , x, y, turn] = cuts[i];
      const shift = 1 - ease(age, logo + .04 + i * .027, logo + .56 + i * .02);
      piece.style.transform = `translate(${x * shift}%,${y * shift}%) skewX(${turn * shift}deg)`;
      piece.style.opacity = assemble > .975 ? 0 : Math.min(1, open * 2.5 + .14);
      piece.style.setProperty('--plate-offset', `${this.quiet ? 0 : 8 * shift * (i % 2 ? -1 : 1)}px`);
    });
    this.full.style.opacity = assemble > .975 ? 1 : 0;
    this.tagline.style.clipPath = `inset(0 ${100 * (1 - ease(age, logo + .47, logo + .83))}% 0 0)`;
    this.tagline.style.opacity = 1 - ease(age, handoff - .02, handoff + .36);
    this.mark.style.transform = 'none';
    this.mark.style.opacity = 1;
    this.mark.style.clipPath = 'none';
    if (phase !== 'handoff') {
      this.landing = undefined;
      document.body.classList.remove('signal-logo-travel');
    } else {
      if (this.landing === undefined) this.landing = this.measureLanding();
      if (this.landing) {
        const {x, y, scale, rotation} = this.landing;
        document.body.classList.add('signal-logo-travel');
        const size = 1 + (scale - 1) * leave;
        this.mark.style.transform = `translate3d(${x * leave}px,${y * leave}px,0) rotate(${rotation * leave}rad) scale(${size})`;
      } else {
        this.mark.style.clipPath = `inset(0 0 ${leave * 100}% 0)`;
      }
    }
    return 'ENVISION. BREAK THE FRAME.';
  }
}
