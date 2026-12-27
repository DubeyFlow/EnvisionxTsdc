// DEMONSTRATION ARCHITECTURE ONLY. No surveyed TSDC layout or room allocation.
const rooms=Array.from({length:6},(_,i)=>{
 const side=i<3?-1:1,x=[-12,0,12][i%3],z=side*6.3,width=10,depth=8.4,doorZ=side*2.1;
 return {id:'demo-'+(601+i),number:String(601+i),label:'Demo '+(601+i),x,z,width,depth,height:2.8,side,
  furniture:['classroom','computer','presentation','design','puzzle','performance'][i],
  door:{x,z:doorZ,width:2.2,yaw:side<0?0:Math.PI},
  windows:[{x:x-2.5,z:side*10.5,width:3},{x:x+2.5,z:side*10.5,width:3}],
  walls:[{axis:'x',x,z:side*10.5,length:width,window:true},{axis:'z',x:x-width/2,z,length:depth},{axis:'z',x:x+width/2,z,length:depth},{axis:'x',x:x-3.05,z:doorZ,length:3.9,front:true},{axis:'x',x:x+3.05,z:doorZ,length:3.9,front:true}],
  desks:Array.from({length:6},(_,n)=>({x:x+(n%2?2.7:-2.7),z:side*(4+Math.floor(n/2)*2.05),yaw:side<0?0:Math.PI})),
  // Reserved spectators stay at the edge. The central 1.4 m walking strip stays clear.
  gathering:Array.from({length:8},(_,n)=>({x:x-2.1+(n%4)*1.4,z:side*(1.22+Math.floor(n/4)*.55),yaw:side<0?0:Math.PI})),
  gatheringZone:{x,z:side*1.5,width:5.2,depth:1.1},
 };
});
export const floorPrototypeConfig={id:'tsdc-sixth-demo',name:'Sixth floor / demonstration',floorNumber:6,source:{kind:'prototype',verified:false},dimensions:{width:43,depth:27},rooms,
 cameraBounds:{minX:-17,maxX:17,minZ:-9,maxZ:9},
 corridors:[{x:0,z:0,width:38,depth:4.2}],stairs:[{x:-19.5,z:0,width:3.4,depth:5.5,steps:11}],elevators:[{x:19.5,z:0,width:3.3,depth:4.2}],
 walkableAreas:[{minX:-18,maxX:18,minZ:-2.05,maxZ:2.05}],
 waypoints:[-18,-12,-6,0,6,12,18].flatMap((x,i)=>[{id:'n'+i,x,z:-.4},{id:'s'+i,x,z:.4}]),
 directed:true,edges:[...Array.from({length:6},(_,i)=>['n'+i,'n'+(i+1)]),...Array.from({length:6},(_,i)=>['s'+(6-i),'s'+(5-i)]),['n6','s6'],['s0','n0']],
 population:{desktop:46,mobile:24,low:18,participantsPerRoom:2,speed:1.25,minSpacing:.43,crowdInterval:.65,maxCrowdPerRoom:8},
 ambientSpawns:Array.from({length:34},(_,i)=>({x:-16+((i+50)%17)*1.9,z:i%2?.4:-.4})),
 futureModels:{floor:null,rooms:{}},
};
