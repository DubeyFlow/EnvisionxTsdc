import { DESTINATIONS } from './config.js';
import { toKmh } from './VehicleTuning.js';
export class CityHUD {
  constructor(roads) {
    this.roads = roads; this.canvas = document.querySelector('#mini-map'); this.ctx = this.canvas.getContext('2d');
    this.speed = document.querySelector('#speed'); this.mode = document.querySelector('#mode'); this.routeStatus = document.querySelector('#route-status'); this.enter = document.querySelector('#enter'); this.last = 0;
    this.prompt=document.querySelector('#enter-prompt');this.enterLabel=document.querySelector('#enter-label');this.cancel=document.querySelector('#cancel-auto');
  }
  draw(car, auto, nearby, time, active) {
    this.prompt.hidden = !nearby || !active;
    const label=nearby?`${nearby.title} — ${nearby.section}`:'';if(label!==this.enterLabel.textContent)this.enterLabel.textContent=label;
    if(time-this.last<90)return;const elapsed=Math.max(0,time-this.last)/1000;this.last=time;
    const actual=toKmh(Math.abs(car.speed));this.displaySpeed=actual<.18?0:(this.displaySpeed??actual)+(actual-(this.displaySpeed??actual))*(1-Math.exp(-elapsed*16));this.speed.textContent=String(Math.round(this.displaySpeed));
    this.mode.textContent = auto.active ? `AUTO DRIVE / ${auto.destination.title.toUpperCase()}` : active ? 'FREE DRIVE' : 'PARKED / READY';
    this.routeStatus.hidden = !auto.active && !(auto.status === 'arrived' && nearby);
    this.routeStatus.textContent = auto.active ? `${auto.reverse?'Reversing carefully':auto.status === 'parking' ? 'Parking' : auto.status === 'recalculated' ? 'Route recalculated' : 'Following route'} · ${Math.ceil(auto.remaining)} m to bay` : 'Parked · Press E or tap Enter Store';
    this.cancel.hidden = !auto.active;
    const c = this.ctx, w = this.canvas.width, h = this.canvas.height, s = .92;
    c.clearRect(0, 0, w, h); c.fillStyle = '#F2EBDD'; c.fillRect(0, 0, w, h);
    const point = p => [w / 2 + p.x * s, h / 2 + p.z * s];
    c.fillStyle = '#d1d5c8';for(const t of this.roads.surface().triangles){c.beginPath();t.forEach((p,i)=>i?c.lineTo(...point(p)):c.moveTo(...point(p)));c.closePath();c.fill();}
    c.lineCap = 'round';
    for (const path of this.roads.paths) { c.strokeStyle = '#666d66'; c.lineWidth = path.halfWidth * 2 * s; c.beginPath(); path.points.forEach((p, i) => i ? c.lineTo(...point(p)) : c.moveTo(...point(p))); c.stroke(); }
    if (auto.active) { c.beginPath(); auto.path.slice(Math.max(0, auto.index - 1)).forEach((p, i) => i ? c.lineTo(...point(p)) : c.moveTo(...point(p)));c.strokeStyle='#F2EBDD';c.lineWidth=5;c.stroke();c.strokeStyle = '#E83F36'; c.lineWidth = 2.5;c.stroke(); }
    for (const [i, d] of DESTINATIONS.entries()) { const [x, y] = point(d); c.fillStyle = i ? '#557264' : '#b42b26'; c.fillRect(x - 9, y - 6, 18, 12); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = 'bold 9px monospace'; c.fillText(String(i + 1).padStart(2, '0'), x, y + 3); }
    if (auto.destination && (auto.active || auto.status === 'arrived' && nearby)) { const [x, y] = point(auto.destination.bay); c.beginPath(); c.arc(x, y, 5, 0, Math.PI * 2); c.fillStyle = '#E83F36'; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke(); }
    const [x, y] = point(car); c.save(); c.translate(x, y); c.rotate(car.yaw); c.beginPath(); c.moveTo(0, -6); c.lineTo(4, 5); c.lineTo(-4, 5); c.closePath(); c.fillStyle = '#F2D44B'; c.strokeStyle = '#242729'; c.lineWidth = 1; c.fill(); c.stroke(); c.restore();
  }
}
