// Fictional district footways, separate from the immutable vehicle road graph.
// Each component links two destinations without an uncontrolled road crossing.
export const PEDESTRIAN_ROUTES=[
  {id:'southwest',stores:['hq','tsdc'],points:[[-44,66],[-57,66],[-70,63],[-88,56],[-94.5,47],[-94.5,30]]},
  {id:'arrival-promenade',stores:['hq','registration'],points:[[-32,66],[-21,66],[-18,72],[-16,82],[16,82],[20,67],[32.5,66.5]]},
  {id:'southeast',stores:['registration','events'],points:[[44.3,66.5],[58,66.5],[74,63],[90,55],[94,44],[94,30]]},
  {id:'east-forecourt',stores:['events','arcade'],points:[[94,16.5],[94,6],[94,-6],[94,-21.5]]},
  {id:'northeast',stores:['arcade','schedule'],points:[[94.5,-34.7],[94.5,-48],[88,-59],[72,-67.5],[58,-68.5],[44,-68.5]]},
  {id:'north-promenade',stores:['schedule','campus'],points:[[32.3,-68.5],[18,-68.5],[-15,-68.5],[-32,-68]]},
  {id:'northwest',stores:['campus','media'],points:[[-44.5,-68],[-58,-68],[-76,-65],[-91,-55],[-94.5,-45],[-94.5,-34.5]]},
  {id:'west-forecourt',stores:['media','tsdc'],points:[[-94.5,-21.5],[-94.5,-7],[-94.5,6],[-94.5,15.5]]},
];
const primary=['hq','registration','events','arcade','schedule','campus','media','tsdc'],tints=['#b64e58','#71988b','#b9a56e','#5d8094'];
const primaryRoute=Object.fromEntries(primary.map((store,index)=>[store,PEDESTRIAN_ROUTES[index].id]));
export const NPC_POPULATION=PEDESTRIAN_ROUTES.flatMap((route,link)=>route.stores.map((store,side)=>{
  const rank=primary.indexOf(store),isPrimary=primaryRoute[store]===route.id,gender=(rank+Number(!isPrimary))%2?'woman':'man';
  return{id:`${store}-${isPrimary?'01':'02'}`,store,model:gender,routeId:route.id,startNode:`${route.id}:${side?route.points.length-1:0}`,goalNode:`${route.id}:${side?0:route.points.length-1}`,height:(gender==='man'?1.82:1.73)+((rank*3+side)%4)*.025,seed:((link*37+side*61+17)%97)/97,tint:tints[(rank+Number(!isPrimary)*2)%tints.length],speed:.94+((link*7+side*11)%6)*.035,priority:isPrimary?rank:8+rank};
})).sort((a,b)=>a.priority-b.priority);
