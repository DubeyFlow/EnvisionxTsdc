// Capture the original road-union bug before changing collision or speed tuning.
import {mkdir,writeFile} from 'node:fs/promises';
import {launchBrowser,localContext,openCity,disposeCity} from './browser-harness.mjs';
const out='artifacts/vehicle-repair';await mkdir(out,{recursive:true});const browser=await launchBrowser();
try{const {context}=await localContext(browser,{viewport:{width:1440,height:900}}),{page,errors}=await openCity(context);
  const r=await page.evaluate(async()=>{const a=window.__cityQA.app,{VEHICLE_FOOTPRINT:F}=await import('/src/city/VehicleFootprint.js');a.pause();a.car.state={...a.car.state,x:-4,z:51.25,yaw:0,speed:0,steer:0};a.car.previous={...a.car.state};a.scene.rig.initial=true;
    const p=a.car.state,covered=F.offsets.every(o=>{const x=p.x+Math.sin(p.yaw)*o,z=p.z-Math.cos(p.yaw)*o;return Array.from({length:128},(_,i)=>a.roads.contains(x+F.radius*Math.cos(i*Math.PI/64),z+F.radius*Math.sin(i*Math.PI/64))).every(Boolean);});
    return{pose:{...p},footprintPerimeterOnVisibleRoadUnion:covered,collisionValid:a.collision.valid(p.x,p.z,p.yaw),boxes:a.collision.boxes,carVisual:a.scene.vehicleAsset,decorativeMeshUsedForCarCollision:false};});
  await page.keyboard.down('w');await page.waitForTimeout(650);await page.keyboard.up('w');r.after=await page.evaluate(()=>({pose:{...window.__cityQA.app.car.state},blocked:window.__cityQA.app.car.blocked}));await page.screenshot({path:out+'/before-junction-block.png'});
  r.roadCenterlineOverlaps=[];for(const b of r.boxes){const overlaps=await page.evaluate(b=>window.__cityQA.app.roads.nodes.some(n=>Math.abs(n.x-b.x)<b.width/2&&Math.abs(n.z-b.z)<b.depth/2),b);if(overlaps)r.roadCenterlineOverlaps.push(b);}
  r.errors=errors;r.cleanup=await disposeCity(page);await writeFile(out+'/before-diagnosis.json',JSON.stringify(r,null,2));console.log(JSON.stringify({covered:r.footprintPerimeterOnVisibleRoadUnion,valid:r.collisionValid,blocked:r.after.blocked,before:r.pose,after:r.after.pose,overlaps:r.roadCenterlineOverlaps,errors}));await context.close();
}finally{await browser.close();}
