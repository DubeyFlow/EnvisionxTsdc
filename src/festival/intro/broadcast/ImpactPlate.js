import {GRAB_CONTACT,GRAB_END} from './CameraTiming.js';

const smoothstep=(value,a,b)=>{
  const t=Math.min(1,Math.max(0,(value-a)/(b-a)));
  return t*t*(3-2*t);
};
export function impactAt(time) {
  const age=time-GRAB_CONTACT;
  return smoothstep(age,0,.035)*(1-smoothstep(age,.072,.21));
}
const strokes=[
  '0,109 378,379 0,145','4,224 380,396 11,235','61,0 406,369 101,0',
  '275,0 457,358 294,0','538,0 515,347 557,0','1000,30 587,357 977,28',
  '1000,182 624,382 1000,216','1000,446 607,435 1000,463','1000,925 599,512 979,933',
  '734,800 548,506 727,835','452,800 466,510 472,800','0,710 399,498 6,740',
  '0,533 361,453 0,557','0,363 356,426 0,378',
];
export class ImpactPlate {
  constructor(dialog) {
    const node=document.createElement('div');
    node.className='signal-impact';
    node.hidden=true;
    node.setAttribute('aria-hidden','true');
    node.innerHTML=`<svg viewBox="0 0 1000 800" preserveAspectRatio="none">
      <polygon class="ink" points="0,0 440,0 335,208 0,355"/>
      <polygon class="ink" points="1000,488 1000,800 530,800 693,630"/>
      <polygon class="blue" points="0,118 389,376 58,266 201,447 0,298"/>
      <polygon class="blue" points="1000,142 610,375 925,266 837,451 1000,299"/>
      <polygon class="blue" points="1000,800 590,504 791,729 630,681 820,800"/>
      ${strokes.map((line,i)=>`<polygon class="${i%4===0?'cyan':'paper'}" points="${line}"/>`).join('')}
      </svg><div></div>`;
    dialog.querySelector('.broadcast-shade').after(node);
    this.node=node;
  }
  paint(time,anchor,quiet) {
    const impact=quiet?0:impactAt(time);
    const pull=quiet?0:smoothstep(time,GRAB_CONTACT+.23,GRAB_CONTACT+.53)*(1-smoothstep(time,GRAB_END-.40,GRAB_END));
    this.node.hidden=(!impact&&!pull)||!anchor;
    if(this.node.hidden)return '';
    this.node.dataset.phase=impact>.01?'contact':'pull';
    this.node.style.setProperty('--ink-opacity',String(impact||pull*.20));
    this.node.style.setProperty('--ink-x',`${anchor.x*13}%`);
    this.node.style.setProperty('--ink-y',`${-anchor.y*10}%`);
    return this.node.dataset.phase;
  }
}
