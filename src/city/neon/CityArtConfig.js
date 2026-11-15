// Visual data only. Entrance/bay/zone/road data remain authoritative in ../config.js.
export const CITY_MODELS={small:'assets/models/neon/city/small.glb',medium:'assets/models/neon/city/medium.glb',large:'assets/models/neon/city/large.glb'};
export const DESTINATION_ART={
  events:{style:'arena',accent:'magenta',board:[0,10.9,14.45,25,4.6],shells:[['large','podium',0,0,-2,1]],roof:18.3},
  registration:{style:'access',accent:'cyan',board:[0,8.9,8.35,22,3.6],shells:[['small','podium',-7.6,0,1.4,.80],['small','podium',7.6,0,1.4,.80]],roof:11.6},
  campus:{style:'command',accent:'cyan',board:[0,9.4,9.4,22,3.8],shells:[['small','podium',-4.5,0,.4,.95],['small','podium',8.5,0,-1.2,.68]],roof:13.7},
  schedule:{style:'transit',accent:'amber',board:[-2,9.7,8.4,19,3.4],shells:[['medium','podium',-3.0,0,.1,1]],roof:19.3},
  media:{style:'depot',accent:'magenta',board:[0,9.2,13.4,20,3.6],shells:[['small','podium',-4.8,0,-.5,1],['small','podium',6.7,0,-5.6,.72]],roof:13.2},
  arcade:{style:'arcade',accent:'red',board:[0,9.4,12.4,20,3.6],shells:[['small','podium',-5,0,-.2,.95],['small','podium',7,0,-3,.72]],roof:14.5},
  tsdc:{style:'civic',accent:'amber',board:[0,10.9,13.4,21,3.6],shells:[['medium','podium',-4.8,0,-2.5,1],['small','podium',8.8,0,-5.8,.60]],roof:16.7},
};
export const CITY_BLOCKS=[
  ['small',-48,26,1.0,0],['medium',-30,26,.9,0],['large',32,26,.92,0],['small',55,25,1.0,.05],
  ['large',-48,-27,.95,0],['small',-23,-27,1.05,0],['medium',20,-27,1.05,0],['small',48,-27,1.0,-.03],
  ['medium',-144,-105,1.05,.3],['small',-117,-116,1.15,0],['large',-82,-119,1.12,0],['medium',-48,-118,.95,0],['large',-10,-120,1.18,0],['small',27,-119,1.16,0],['medium',66,-118,1.1,0],['large',119,-108,1.05,-.2],
  ['small',-153,-48,1.15,Math.PI/2],['medium',-153,3,1.1,Math.PI/2],['large',-153,54,1.05,Math.PI/2],
  ['medium',153,-48,1.15,-Math.PI/2],['small',153,2,1.2,-Math.PI/2],['large',153,55,1.0,-Math.PI/2],
  ['small',-76,112,1.1,Math.PI],['medium',-48,116,1.1,Math.PI],['large',-10,117,1.06,Math.PI],['medium',30,116,1.05,Math.PI],['small',65,114,1.15,Math.PI],
];
