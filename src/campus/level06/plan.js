import {circulation, footprint, rooms, walls, wallSegments} from './layout.js';

export const planViewBox = '104 225 863 823';
const fills = {
  classroom:'#f4dbb4', hall:'#aecdc3', washroom:'#afc7cf', stairs:'#aab5b3',
  lift:'#c5cdce', unconfirmed:'#e2e1d7', circulation:'#f1eee3',
};
const kindText = {
  'boys-washroom':['Boys’','washroom'], 'girls-washroom':['Girls’','washroom'],
  'upper-stair':['Upper','stair'], 'lower-stair':['Lower','stair'],
  'exam-hall':['EXAMINATION HALL'],
};
const esc = value => String(value).replace(/[&<>"']/g,s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]));
const rect = ([x,z,r,b], fill) => `<rect x="${x}" y="${z}" width="${r-x}" height="${b-z}" fill="${fill}"/>`;

// The overlay form uses the same source coordinates as the calibration image.
export function levelPlan({overlay=false,interactive=false}={}) {
  const lines = walls.flatMap(wall => wallSegments(wall).map(part=>{
    const [ax,az,bx,bz] = wall.axis==='x'
      ? [part.start,wall.position,part.end,wall.position]
      : [wall.position,part.start,wall.position,part.end];
    const color = overlay?'#de3151':part.type==='window'?'#478f9d':part.type==='lift'?'#587785':'#284557';
    if (part.type==='door') {
      if (overlay) return '';
      const len = (part.end-part.start)*part.direction;
      const end = wall.axis==='x'?[ax,az+len]:[ax+len,az];
      return `<path d="M${bx},${bz}Q${bx+end[0]-ax},${bz+end[1]-az} ${end[0]},${end[1]}L${ax},${az}" fill="none" stroke="#a8784d" stroke-width="1.4"/>`;
    }
    const weight = overlay?1.75:part.type==='solid'||part.type==='lift'?3.8:1.6;
    return `<path d="M${ax},${az}L${bx},${bz}" stroke="${color}" stroke-width="${weight}" fill="none"/>`;
  })).join('');
  const base = `<polygon points="${footprint.map(p=>p.join(',')).join(' ')}" fill="#f1eee3"/>`;
  const zones = circulation.map(r=>rect(r,fills.circulation)).join('') + rooms.map(room=>rect(room.bounds,fills[room.kind])).join('');
  const stairs = rooms.filter(room=>room.kind==='stairs').map(({bounds:[x,z,r,b]})=>{
    const treads = Array.from({length:9},(_,i)=>z+i*(b-z)/9).map(y=>`<path d="M${x} ${y}H${r}"/>`).join('');
    return `<g stroke="#516a72" stroke-width="1.25">${treads}<path d="M${(x+r)/2} ${z}V${b}" stroke-width="3"/></g>`;
  }).join('');
  const labels = rooms.filter(room=>room.label).map(room=>{
    const [x,z,r,b]=room.bounds;
    const text = kindText[room.id] ?? [room.label];
    const size = room.kind==='classroom'?20:room.kind==='hall'?18:room.kind==='lift'?17:15;
    return `<text x="${(x+r)/2}" y="${(z+b)/2+4}" font-size="${size}">${text.map((line,i)=>`<tspan x="${(x+r)/2}" dy="${i?16:0}">${esc(line)}</tspan>`).join('')}</text>`;
  }).join('');
  const targets = interactive?rooms.filter(room=>room.label).map(({id,label,bounds:[x,z,r,b]})=>
    `<rect data-plan-room="${esc(id)}" role="button" tabindex="0" aria-label="${esc(label)}" aria-pressed="false" x="${x}" y="${z}" width="${r-x}" height="${b-z}"/>`).join(''):'';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${overlay?'0 0 1100 1050':planViewBox}" role="${interactive?'group':'img'}" aria-label="Level 06 traced plan. Fourteen provisional classroom numbers, a central lift lobby, two staircases, two washrooms and the examination hall.">${overlay?'':base+zones+stairs}${lines}${overlay?'':`<g fill="#183447" paint-order="stroke" stroke="#f4efdf" stroke-width="2.2" font-weight="700" text-anchor="middle" font-family="system-ui, sans-serif">${labels}</g>${targets}<polyline data-plan-route/></svg>`}`;
}
