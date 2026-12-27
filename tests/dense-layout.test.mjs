import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {RoadNetwork} from '../src/city/RoadNetwork.js';
import {CollisionWorld} from '../src/city/CollisionWorld.js';
import {CarController} from '../src/city/CarController.js';
import {AutoNavigator} from '../src/city/AutoNavigator.js';
import {CITY,DESTINATIONS,insideZone,distance,angleDelta} from '../src/city/config.js';
import {DENSE_CITY,CROSS_STREETS,DIAGONAL_STREET,BUILDING_CORES,STREET_ENDS} from '../src/city/neon/DenseLayout.js';
import {DESTINATIONS as LEGACY_DESTINATIONS} from './fixtures/legacy-city-config.mjs';
import {DenseGroundQuery} from '../src/city/neon/DenseGroundQuery.js';
function world(){const roads=new RoadNetwork(),collision=new CollisionWorld(roads);for(const b of[...BUILDING_CORES,...STREET_ENDS])collision.addBox(b.x,b.z,b.width,b.depth,b.height,0,b);return{roads,collision};}

test('supplied master is unchanged; District Zero retains the calibrated surface without loading previous architecture',async()=>{
 const bytes=await readFile('assets/cyberpunk/buildings/cyberpunk_city.glb');assert.equal(createHash('sha256').update(bytes).digest('hex'),'c7ee6ea189844680e3962c4ffb0984d7d78df15969707f3bd3dfc1e79216ea4c');assert.equal(DENSE_CITY.scale,8);
 const scene=await readFile('src/city/CityScene.js','utf8');assert.doesNotMatch(scene,/new ArchitectureInstances|CITY_BLOCKS|new HQStreetscape|new CityEnvironment|new CyberDistrict/);assert.match(scene,/new DistrictZero\(this\.scene,roads,this\.facades,this\.assets\)/);
 const architecture=await readFile('src/city/district/Architecture.js','utf8');assert.match(architecture,/roads\.surface\(\)\.triangles/);assert.match(architecture,/new DenseGroundQuery\('pavement'\)\.triangles/);
});
test('exact source ground separates asphalt from pavement; all eight bays and visible road-end colliders have clearance',()=>{
 const{roads,collision}=world(),pavement=new DenseGroundQuery('pavement');assert.ok(roads.contains(-60,0,1));assert.equal(roads.contains(-60,5.5,1),false);assert.ok(pavement.contains(-60,-5.5,.35));
 for(const d of DESTINATIONS)assert.ok(collision.valid(d.bay.x,d.bay.z,d.bay.yaw,.2),d.id);
 for(const b of BUILDING_CORES)for(let x=b.x-b.width/2;x<=b.x+b.width/2;x+=.25)for(let z=b.z-b.depth/2;z<=b.z+b.depth/2;z+=.25)assert.equal(roads.contains(x,z),false,b.id+' overlaps a real source road');
 assert.equal(new Set(DESTINATIONS.map(d=>d.sourceArchitecture.id)).size,8);for(const old of LEGACY_DESTINATIONS)assert.ok(DESTINATIONS.every(d=>!insideZone({...old.bay,speed:0},d)),old.id+' legacy trigger removed');
 for(const x of CROSS_STREETS)assert.ok(collision.valid(x,30,0,.1));
 const car=new CarController(collision);Object.assign(car.state,{x:100,z:0,yaw:Math.PI/2,speed:120/3.6});for(let i=0;i<120&&!car.blocked;i++)car.update(CITY.step,{throttle:1});assert.ok(car.blocked);assert.equal(car.lastCollision.box.id,'visible-street-end-13');assert.ok(collision.valid(car.state.x,car.state.z,car.state.yaw));
});
test('optimized surface lookup agrees with direct source-triangle containment across both surfaces',()=>{
 let seed=1923;const random=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
 for(const kind of['road','pavement']){const q=new DenseGroundQuery(kind);for(let i=0;i<4000;i++){const x=-130+random()*260,z=-70+random()*140;const expected=q.triangles.some(t=>{const c=t.map((a,i)=>{const b=t[(i+1)%3];return(b.x-a.x)*(z-a.z)-(b.z-a.z)*(x-a.x);});return c.every(v=>v>=-1e-5)||c.every(v=>v<=1e-5);});assert.equal(q.point(x,z),expected,kind+' at '+x+','+z);}assert.equal(q.point(8000,0),false);assert.equal(q.point(NaN,0),false);}
});
test('dense-city A* and physical controller reach all stores from spawn, every store, all twelve cross-street approaches and both diagonal headings',async()=>{
 const{roads,collision}=world(),diagonalYaw=Math.atan2(DIAGONAL_STREET[1].x-DIAGONAL_STREET[0].x,DIAGONAL_STREET[0].z-DIAGONAL_STREET[1].z),starts=[{id:'spawn',pose:CITY.spawn},...DESTINATIONS.map(d=>({id:d.id,pose:d.bay})),...CROSS_STREETS.flatMap((x,i)=>[-30,30].map(z=>({id:`cross-${i}-${z}`,pose:{x,z,yaw:z<0?Math.PI:0}}))),...[diagonalYaw,diagonalYaw+Math.PI].map((yaw,i)=>({id:'diagonal-'+i,pose:{x:-108,z:35.2167,yaw}}))],results=[];
 for(const start of starts)for(const target of DESTINATIONS){if(start.id===target.id)continue;const car=new CarController(collision);Object.assign(car.state,start.pose);car.previous={...car.state};const nav=new AutoNavigator(roads,collision);assert.ok(nav.start(car.state,target),`${start.id}→${target.id}: ${nav.error}`);let frames=0,reversed=false;
   for(;nav.active&&frames<24000;frames++){const before={...car.state},control=nav.update(car.state,CITY.step,car.blocked);assert.ok(!control?.error,`${start.id}→${target.id}: ${control?.error}`);if(control?.arrived)break;car.update(CITY.step,control);reversed||=car.state.speed<-.1;assert.equal(car.blocked,false,`${start.id}→${target.id}: ${car.lastCollision?.category}`);assert.ok(distance(car.state,before)<=Math.abs(car.state.speed)*CITY.step+1e-8);}
   assert.equal(nav.status,'arrived',`${start.id}→${target.id}`);assert.ok(insideZone(car.state,target));assert.ok(Math.abs(angleDelta(car.state.yaw,nav.parkingYaw))<nav.config.parkingHeadingTolerance);results.push({from:start.id,to:target.id,seconds:frames*CITY.step,reversed,position:{x:car.state.x,z:car.state.z,yaw:car.state.yaw}});
 }
 assert.equal(results.length,176);await writeFile('artifacts/dense-city/route-regression.json',JSON.stringify({routes:results.length,collisionContacts:0,results},null,2));
});
