import {DESTINATIONS} from '../config.js';
import {HQ_PROPS} from '../neon/district-config.js';
import {PEDESTRIAN_ROUTES} from './PedestrianData.js';

const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function segmentDistanceSquared(p,a,b){const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1)));return(p.x-a.x-dx*t)**2+(p.z-a.z-dz*t)**2;}
function insideExpandedBox(p,box,radius){const dx=Math.max(0,Math.abs(p.x-box.x)-box.width/2),dz=Math.max(0,Math.abs(p.z-box.z)-box.depth/2);return dx*dx+dz*dz<radius*radius;}
function compact(points){const result=[];for(const p of points){while(result.length>=2){const a=result.at(-2),b=result.at(-1);if(Math.abs((b.x-a.x)*(p.z-b.z)-(b.z-a.z)*(p.x-b.x))>.00001)break;result.pop();}result.push(p);}return result;}

import { VEHICLE_FOOTPRINT } from '../VehicleFootprint.js';
export class PedestrianNetwork {
  constructor(roads,collision){
    this.roads=roads;this.nodes=new Map();this.edges=[];this.roadSegments=[];this.boxes=[...collision.boxes,...HQ_PROPS.map(p=>({x:p.x,z:p.z,width:p.width,depth:p.depth}))];this.entrances=DESTINATIONS.map(d=>({a:d.bay,b:d.entrance,width:1.7}));this.radius=.32;this.roadClearance=.65;
    for(const path of roads.paths){const points=compact(path.points);for(let i=1;i<points.length;i++)this.roadSegments.push({a:points[i-1],b:points[i],width:path.halfWidth});}
    for(const route of PEDESTRIAN_ROUTES){route.points.forEach(([x,z],i)=>this.nodes.set(`${route.id}:${i}`,{id:`${route.id}:${i}`,x,z,y:.145,route:route.id,store:i===0?route.stores[0]:i===route.points.length-1?route.stores[1]:null,links:[]}));for(let i=1;i<route.points.length;i++){const a=this.nodes.get(`${route.id}:${i-1}`),b=this.nodes.get(`${route.id}:${i}`);a.links.push(b.id);b.links.push(a.id);this.edges.push({a,b,width:1.8,route:route.id});}}
  }
  addObstacles(boxes){this.boxes.push(...boxes);}
  staticClear(p,radius=this.radius){
    for(const box of this.boxes)if(insideExpandedBox(p,box,radius+.08))return false;
    for(const s of this.roadSegments)if(segmentDistanceSquared(p,s.a,s.b)<(s.width+radius+this.roadClearance)**2)return false;
    for(const e of this.entrances)if(segmentDistanceSquared(p,e.a,e.b)<(e.width+radius)**2)return false;
    return true;
  }
  legal(p,radius=this.radius){return this.staticClear(p,radius)&&this.edges.some(e=>segmentDistanceSquared(p,e.a,e.b)<=(e.width/2-radius+.04)**2);}
  sweep(a,b,radius=this.radius){const n=Math.max(1,Math.ceil(dist(a,b)/.12));for(let i=1;i<=n;i++)if(!this.legal({x:a.x+(b.x-a.x)*i/n,z:a.z+(b.z-a.z)*i/n},radius))return false;return true;}
  validate(){const issues=[];for(const edge of this.edges){const steps=Math.ceil(dist(edge.a,edge.b)/.2);for(let i=0;i<=steps;i++){const p={x:edge.a.x+(edge.b.x-edge.a.x)*i/steps,z:edge.a.z+(edge.b.z-edge.a.z)*i/steps};if(!this.staticClear(p)){issues.push({edge:[edge.a.id,edge.b.id],position:p});break;}}}return issues;}
  route(start,goal){
    const a=this.nodes.get(start),b=this.nodes.get(goal);if(!a||!b)return null;const open=new Set([start]),g=new Map([[start,0]]),parent=new Map();
    while(open.size){const id=[...open].reduce((best,k)=>(g.get(k)+dist(this.nodes.get(k),b))<(g.get(best)+dist(this.nodes.get(best),b))?k:best);if(id===goal){const result=[];for(let k=id;k!==undefined;k=parent.get(k))result.unshift(this.nodes.get(k));return result;}open.delete(id);const from=this.nodes.get(id);for(const next of from.links){const to=this.nodes.get(next);if(!this.sweep(from,to))continue;const cost=g.get(id)+dist(from,to);if(cost<(g.get(next)??Infinity)){g.set(next,cost);parent.set(next,id);open.add(next);}}}return null;
  }
  vehicleClear(p,car,radius=this.radius){if(!car)return true;for(const offset of VEHICLE_FOOTPRINT.offsets){const x=car.x+Math.sin(car.yaw||0)*offset,z=car.z-Math.cos(car.yaw||0)*offset;if((p.x-x)**2+(p.z-z)**2<(VEHICLE_FOOTPRINT.radius+.09+radius)**2)return false;}return true;}
}
