import { VEHICLE_FOOTPRINT as FOOTPRINT } from './VehicleFootprint.js';
import { angleDelta } from './config.js';
export const COLLISION={maxTravelStep:.1,maxYawStep:.025,contactIterations:10};
export class CollisionWorld {
  constructor(roads){this.roads=roads;this.boxes=[];this.revision=0;}
  addBox(x,z,width,depth,height=12,base=0,metadata={}){const box={x,z,width,depth,height,base,category:'building',...metadata};this.boxes.push(box);this.revision++;return box;}
  removeBox(box){const index=this.boxes.indexOf(box);if(index<0)return false;this.boxes.splice(index,1);this.revision++;return true;}
  contact(x,z,yaw,margin=0){
    if(![x,z,yaw,margin].every(Number.isFinite))return{category:'invalid-state',normal:{x:0,z:0}};
    for(const offset of FOOTPRINT.offsets){const px=x+Math.sin(yaw)*offset,pz=z-Math.cos(yaw)*offset,r=FOOTPRINT.radius+margin;
      if(!this.roads.contains(px,pz,r))return this.roads.surface?.().contact(px,pz,r)||{category:'road-boundary',normal:{x:0,z:0}};
      for(const box of this.boxes){const dx=px-Math.max(box.x-box.width/2,Math.min(box.x+box.width/2,px)),dz=pz-Math.max(box.z-box.depth/2,Math.min(box.z+box.depth/2,pz)),d2=dx*dx+dz*dz;
        if(d2<r*r-1e-10){const d=Math.sqrt(d2);return{category:box.category,box,point:{x:px-dx,z:pz-dz},normal:d?{x:dx/d,z:dz/d}:{x:0,z:0}};}
      }
    }return null;
  }
  valid(x,z,yaw,margin=0){return !this.contact(x,z,yaw,margin);}
  sweep(from,to){
    const dx=to.x-from.x,dz=to.z-from.z,dyaw=angleDelta(to.yaw,from.yaw),steps=Math.max(1,Math.ceil((Math.hypot(dx,dz)+2.35*Math.abs(dyaw))/COLLISION.maxTravelStep),Math.ceil(Math.abs(dyaw)/COLLISION.maxYawStep));
    const at=t=>({x:from.x+dx*t,z:from.z+dz*t,yaw:from.yaw+dyaw*t});let prior=0;
    for(let i=1;i<=steps;i++){const t=i/steps,p=at(t),hit=this.contact(p.x,p.z,p.yaw);if(hit){let low=prior,high=t;for(let j=0;j<COLLISION.contactIterations;j++){const mid=(low+high)/2,q=at(mid);if(this.valid(q.x,q.z,q.yaw))low=mid;else high=mid;}return{pose:at(Math.max(0,low-1e-6)),fraction:low,hit};}prior=t;}
    return{pose:to,fraction:1,hit:null};
  }
  move(from,to){
    const result=this.sweep(from,to);this.lastContact=result.hit;if(!result.hit)return result;
    const n=result.hit.normal,dx=to.x-result.pose.x,dz=to.z-result.pose.z,dot=dx*n.x+dz*n.z;
    // One bounded swept tangent remainder, without penetration pushout/impulse.
    if(dot<0){const slide={x:result.pose.x+dx-dot*n.x,z:result.pose.z+dz-dot*n.z,yaw:result.pose.yaw},next=this.sweep(result.pose,slide);result.pose=next.pose;}
    return result;
  }
}
