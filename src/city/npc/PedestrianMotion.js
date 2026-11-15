import {NPC_STATES} from './NPCActor.js';
const angle=value=>Math.atan2(Math.sin(value),Math.cos(value));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

export class PedestrianMotion {
  constructor(network){this.network=network;this.time=0;this.steps=0;this.grid=new Map();}
  attach(actor){
    const d=actor.definition;if(!d.startNode)return;actor.currentWaypoint=d.startNode;actor.destinationWaypoint=d.goalNode;actor.route=this.network.route(d.startNode,d.goalNode);actor.waypointIndex=1;actor.arrivals=0;actor.travelled=0;actor.blockedSeconds=0;actor.blockedReason=null;actor.velocity={x:0,z:0};
    if(actor.route){const a=actor.route[0],b=actor.route[1];actor.heading=Math.atan2(b.x-a.x,b.z-a.z);actor.previous.yaw=actor.heading;}
  }
  step(actors,dt,car){
    this.time+=dt;this.steps++;this.grid.clear();for(const a of actors)if(a.enabled){const key=`${Math.floor(a.position.x/2)}:${Math.floor(a.position.z/2)}`;if(!this.grid.has(key))this.grid.set(key,[]);this.grid.get(key).push(a);}
    for(const actor of actors){
      if(!actor.enabled||actor.previewRemaining>0||!actor.route?.length)continue;actor.previous={...actor.position,yaw:actor.heading};
      if(actor.activityTimer>0){actor.activityTimer=Math.max(0,actor.activityTimer-dt);actor.movementSpeed=0;continue;}
      const point=actor.route[actor.waypointIndex];if(!point)continue;const prior=actor.route[Math.max(0,actor.waypointIndex-1)],dx=point.x-prior.x,dz=point.z-prior.z,length=Math.hypot(dx,dz),right={x:dz/length,z:-dx/length},target={x:point.x+right.x*.36,z:point.z+right.z*.36};
      const remaining=distance(actor.position,target);
      if(remaining<.24){actor.currentWaypoint=point.id;if(actor.waypointIndex<actor.route.length-1){actor.waypointIndex++;continue;}actor.arrivals++;actor.activityTimer=1.4+((actor.definition.seed+actor.arrivals*.371)%1)*3.3;actor.movementSpeed=0;actor.play(actor.arrivals%2?'Idle':'Idle_Neutral');const start=actor.destinationWaypoint;actor.destinationWaypoint=actor.route[0].id;actor.route=this.network.route(start,actor.destinationWaypoint);actor.waypointIndex=1;continue;}
      const wanted=Math.atan2(target.x-actor.position.x,target.z-actor.position.z),turn=angle(wanted-actor.heading);actor.heading+=Math.max(-2.4*dt,Math.min(2.4*dt,turn));
      let speed=(actor.definition.speed||1.05)*Math.max(0,Math.cos(turn));if(actor.waypointIndex===actor.route.length-1)speed*=Math.min(1,remaining/.8);actor.movementSpeed+=Math.max(-2.0*dt,Math.min(.95*dt,speed-actor.movementSpeed));
      let vx=Math.sin(actor.heading)*actor.movementSpeed,vz=Math.cos(actor.heading)*actor.movementSpeed;const cellX=Math.floor(actor.position.x/2),cellZ=Math.floor(actor.position.z/2),nearby=[];
      for(let x=cellX-1;x<=cellX+1;x++)for(let z=cellZ-1;z<=cellZ+1;z++)for(const other of this.grid.get(`${x}:${z}`)||[])if(other!==actor)nearby.push(other);
      for(const other of nearby){const x=actor.position.x-other.position.x,z=actor.position.z-other.position.z,r=Math.hypot(x,z);if(r<1.05&&r>.001){const push=(1.05-r)*.65;vx+=x/r*push;vz+=z/r*push;}}
      const magnitude=Math.hypot(vx,vz),cap=actor.definition.speed||1.05;if(magnitude>cap){vx*=cap/magnitude;vz*=cap/magnitude;}
      const next={x:actor.position.x+vx*dt,z:actor.position.z+vz*dt};let reason=!this.network.sweep(actor.position,next,actor.personalSpaceRadius)?'static':!this.network.vehicleClear(next,car,actor.personalSpaceRadius)?'vehicle':null;
      if(!reason&&nearby.some(other=>distance(next,other.position)<actor.personalSpaceRadius+other.personalSpaceRadius+.015))reason='pedestrian';
      if(reason){actor.blockedReason=reason;actor.blockedSeconds+=dt;actor.movementSpeed=0;actor.velocity={x:0,z:0};actor.play('Idle_Neutral');continue;}
      actor.blockedReason=null;actor.blockedSeconds=0;actor.travelled+=distance(next,actor.position);actor.position=next;actor.velocity={x:vx,z:vz};actor.movementSpeed=Math.hypot(vx,vz);
      if(actor.movementSpeed>.08)actor.play('Walk',NPC_STATES.WALK);else actor.play('Idle_Neutral');
    }
  }
}
