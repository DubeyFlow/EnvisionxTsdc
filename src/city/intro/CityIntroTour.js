import { getStore, distance, clamp } from '../config.js';
import { smoothRoute } from '../NavigationPath.js';
import { NAVIGATION } from '../NavigationConfig.js';
import { clearCameraPosition } from '../CameraObstruction.js';

export const INTRO_DURATION = 9;
export const introPhase = t => t < 1.1 ? 'identity' : t < 1.8 ? 'type' : t < 2.8 ? 'arena' : t < 3.5 ? 'hq' : t < 6.6 ? 'street' : t < 8.3 ? 'car' : 'handoff';
const ease = t => { const p = clamp(t,0,1); return p*p*(3-2*p); };
const mix = (a,b,t) => Object.fromEntries(['x','y','z'].map(k => [k,a[k]+(b[k]-a[k])*t]));
const blend = (a,b,t) => ({ position:mix(a.position,b.position,t),target:mix(a.target,b.target,t),fov:a.fov+(b.fov-a.fov)*t });
export class CityIntroTour {
  constructor(roads, collision, car, endView) {
    this.collision=collision; this.car={...car}; this.endView=structuredClone(endView);
    const registration=getStore('registration'), start={x:registration.bay.x,z:registration.driveway[0].z};
    const front={x:car.x+Math.sin(car.yaw)*7,z:car.z-Math.cos(car.yaw)*7};
    let goal=roads.nearest(front);
    if(distance(goal,car)<4){const candidates=roads.nodes.filter(n=>distance(n,car)>=5&&distance(n,car)<=10);if(candidates.length)goal=candidates.reduce((a,b)=>distance(a,front)<distance(b,front)?a:b);}
    let raw=roads.route(start,{x:goal.x,z:goal.z})||[{x:car.x,z:car.z}];
    // Replays use the last local stretch rather than racing across the district.
    let length=0,first=raw.length-1;
    while(first>0&&length+distance(raw[first],raw[first-1])<33){length+=distance(raw[first],raw[first-1]);first--;}
    raw=raw.slice(first);this.path=smoothRoute(raw,collision,NAVIGATION);this.lengths=[0];
    for(let i=1;i<this.path.length;i++)this.lengths.push(this.lengths.at(-1)+distance(this.path[i-1],this.path[i]));
  }
  point(fraction) {
    const d=clamp(fraction,0,1)*this.lengths.at(-1);let i=1;
    while(i<this.path.length-1&&this.lengths[i]<d)i++;
    if(this.path.length<2)return {...this.path[0],y:4.8};
    const a=this.path[i-1],b=this.path[i],t=(d-this.lengths[i-1])/(this.lengths[i]-this.lengths[i-1]||1);
    return {x:a.x+(b.x-a.x)*t,y:4.8,z:a.z+(b.z-a.z)*t};
  }
  storefront(id, progress) {
    const s=getStore(id),camera=s.entranceCamera;
    return {position:{x:camera.position.x+(id==='hq'?(progress-.5)*3:0),y:4.2,z:camera.position.z+(id==='events'?(progress-.5)*3:0)},target:{x:camera.target.x,y:Math.min(6,s.height*.45),z:camera.target.z},fov:50};
  }
  chase() {
    const c=this.car,position={x:c.x-Math.sin(c.yaw)*7.2,y:3.2,z:c.z+Math.cos(c.yaw)*7.2};
    return {position:clearCameraPosition({x:c.x,y:1.3,z:c.z},position,this.collision.boxes),target:{x:c.x+Math.sin(c.yaw)*4,y:.9,z:c.z-Math.cos(c.yaw)*4},fov:50};
  }
  sample(time) {
    const c=this.car;
    if(time<1.8)return {position:{x:c.x-12,y:23,z:18},target:{x:c.x+35,y:14,z:0},fov:50};
    if(time<2.8)return this.storefront('events',(time-1.8));
    if(time<3.5)return this.storefront('hq',(time-2.8)/.7);
    if(time<6.6){const t=ease((time-3.5)/3.1),position=this.point(t),ahead=this.point(Math.min(1,t+.14));
      let target={x:ahead.x,y:1.5,z:ahead.z};
      if(t>.8)target=mix(target,{x:c.x,y:1,z:c.z},ease((t-.8)/.2));
      if(distance(position,target)<1)target={x:c.x,y:1,z:c.z};
      return {position,target,fov:50};}
    const chase=this.chase();
    if(time<8.3){const t=ease((time-6.6)/1.7),right={x:Math.cos(c.yaw),z:Math.sin(c.yaw)};
      const reveal={position:{x:chase.position.x+right.x*5,y:2.7,z:chase.position.z+right.z*5},target:{x:c.x,y:1,z:c.z},fov:50};
      const view=blend(reveal,chase,t);view.position=clearCameraPosition({x:c.x,y:1.3,z:c.z},view.position,this.collision.boxes);return view;}
    return blend(chase,this.endView,ease((time-8.3)/.7));
  }
}
