// Visual placement only. Store identity, entrances, zones and parking remain in
// ../config.js; this file never defines a second navigation/interaction system.
export const HQ_ASSET='assets/models/neon/hq-shell.glb';
export const HQ_CONTEXT_ASSET='assets/models/neon/hq-context.glb';
export const HQ_COLLISION_HEIGHT=28;
export const HQ_PROPS=[
  {id:'bench-west',type:'bench',x:-45.4,z:67.4,width:3.4,depth:.85},
  {id:'bench-east',type:'bench',x:-30.7,z:67.4,width:3.4,depth:.85},
  {id:'planter-west',type:'planter',x:-51,z:67.7,width:1.25,depth:1.25},
  {id:'planter-east',type:'planter',x:-25,z:67.7,width:1.25,depth:1.25},
  {id:'vending',type:'vending',x:-48.5,z:68,width:1.05,depth:.8},
  {id:'bin',type:'bin',x:-27.7,z:68,width:.5,depth:.5},
  {id:'lamp-west',type:'lamp',x:-52.4,z:68,width:.28,depth:.28},
  {id:'lamp-east',type:'lamp',x:-23.6,z:68,width:.28,depth:.28},
  {id:'barrier-west',type:'barrier',x:-42.5,z:66.8,width:1.0,depth:.22},
  {id:'barrier-east',type:'barrier',x:-33.5,z:66.8,width:1.0,depth:.22},
];
export const HQ_CONTEXT=[
  {x:-67,z:104,scale:1.1,yaw:Math.PI+.04},
  {x:-40,z:113,scale:1.1,yaw:Math.PI},
  {x:-14,z:108,scale:1.0,yaw:Math.PI-.06},
];
