// One uniform parent transform. Internal architectural spacing is never edited.
export const DENSE_CITY = Object.freeze({scale:8,origin:{x:2.2048442219626736,z:-.175}});
export const toWorld=(x,z)=>({x:(x-DENSE_CITY.origin.x)*DENSE_CITY.scale,z:(z-DENSE_CITY.origin.z)*DENSE_CITY.scale});
export const CROSS_STREETS=[-7.8375,-2.725,2.05,6.825,11.6,16.35].map(x=>toWorld(x,-.175).x);
export const DIAGONAL_STREET=[{x:-115.5,z:37.45},{x:CROSS_STREETS[0],z:26.98}];
// Spatial source references, not invented semantic mesh names. Source material
// meshes span multiple buildings, so a frontage is identified by its native cell.
export const SOURCE_FRONTAGES={
 hq:{id:'north-01',nativeX:[-12.714,-8.4],side:'north',landmark:'West-end billboard-fronted block'},
 events:{id:'north-02',nativeX:[-7.275,-3.05],side:'north',landmark:'Rounded corner and dark glazed assembly block'},
 registration:{id:'north-03',nativeX:[-2.4,1.725],side:'north',landmark:'Stone-framed window-grid tower'},
 campus:{id:'north-04',nativeX:[2.375,6.5],side:'north',landmark:'Glazed tower and corner advertising podium'},
 schedule:{id:'south-03',nativeX:[-2.4,1.725],side:'south',landmark:'Broad screen podium and tall slab'},
 media:{id:'south-04',nativeX:[2.375,6.5],side:'south',landmark:'Narrow tower and stacked media frontage'},
 arcade:{id:'south-05',nativeX:[7.15,11.275],side:'south',landmark:'Stepped tower and framed billboard canopy'},
 tsdc:{id:'south-06',nativeX:[11.925,16.025],side:'south',landmark:'East-end pale crown and theatre-sign frontage'},
};
export const STREET_ENDS=[...CROSS_STREETS.flatMap((x,i)=>[-1,1].map(sign=>({x,z:sign*58.5,width:i===0?8.5:5,depth:.22}))),...[-1,1].map(sign=>({x:sign*117,z:0,width:.22,depth:8.2})),{x:-118.5,z:38.3,width:.22,depth:8.5}].map((b,i)=>({...b,height:.9,id:'visible-street-end-'+i,category:'prop'}));
// Conservative cores inside source architectural blocks, never road envelopes.
export const BUILDING_CORES=[
  [-10.65,-1.8,2.1,1.5,6],[-5.3,-3.1,2.3,3,13],[-.35,-3.4,2.4,3.3,15],
  [4.4,-3.8,2.3,3.5,18],[9.2,-4.1,2.4,4,20],[13.9,-3.5,2.3,3.2,14],
  [-10.5,6.25,2,1.3,9],[-5.3,4.6,2.1,2.4,12],[-.3,4.5,2,2.3,14],
  [4.4,4.1,2.4,3,16],[9.2,4.3,2.4,3,15],[13.9,4.2,2.1,2.6,11],
].map(([x,z,w,d,h],i)=>({...toWorld(x,z),width:w*8,depth:d*8,height:h*8,id:`source-core-${i}`,category:'building'}));
