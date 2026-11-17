import {DESTINATIONS} from '../config.js';
// Short local footways on the source pavement; no invented cross-street crossings.
export const PEDESTRIAN_ROUTES=DESTINATIONS.map(d=>({id:'frontage-'+d.id,stores:[d.id,d.id],points:[[d.x-7,d.front==='S'?-5.25:5.45],[d.x-3,d.front==='S'?-5.25:5.45]]}));
const primary=['hq','registration','events','arcade','schedule','campus','media','tsdc'],tints=['#b64e58','#71988b','#b9a56e','#5d8094'];
export const NPC_POPULATION=PEDESTRIAN_ROUTES.flatMap((route,link)=>route.stores.map((store,side)=>{
  const rank=primary.indexOf(store),isPrimary=side===0,gender=(rank+Number(!isPrimary))%2?'woman':'man';
  return{id:`${store}-${isPrimary?'01':'02'}`,store,model:gender,routeId:route.id,startNode:`${route.id}:${side?route.points.length-1:0}`,goalNode:`${route.id}:${side?0:route.points.length-1}`,height:(gender==='man'?1.82:1.73)+((rank*3+side)%4)*.025,seed:((link*37+side*61+17)%97)/97,tint:tints[(rank+Number(!isPrimary)*2)%tints.length],speed:.94+((link*7+side*11)%6)*.035,priority:isPrimary?rank:8+rank};
})).sort((a,b)=>a.priority-b.priority);
