// Regression coverage for retained, inactive pre-import art factories.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from 'three';
import { HQFacade } from '../src/city/neon/HQFacade.js';
import { HQ_PROPS, HQ_CONTEXT } from '../src/city/neon/district-config.js';
import { RoadNetwork } from './fixtures/LegacyRoadNetwork.mjs';
import { getStore, insideZone, DESTINATIONS } from './fixtures/legacy-city-config.mjs';
import { shareTextures } from '../src/city/neon/SharedTextures.js';
import { BroadcastGraphics } from '../src/city/neon/BroadcastGraphics.js';
import { inspectGltf } from '../scripts/neon/inspect-gltf.mjs';
const context=new Proxy({}, {get:(_,key)=>key==='measureText'?()=>({width:100}):()=>{}});
function canvas(){return {width:0,height:0,getContext:()=>context};}
function materials(){const m={assets:{material:v=>v},sign:text=>{const mat=new THREE.MeshBasicMaterial();mat.userData.text=text;return mat;}};for(const name of['concrete','sage'])m[name]=new THREE.MeshStandardMaterial();return m;}
test('promoted HQ assets retain the two inspected shells and have no unresolved file dependencies',async()=>{
  const record=JSON.parse(await readFile('assets/models/neon/hq-shell.json','utf8'));
  for(const expected of[record.output,record.contextOutput]){const actual=await inspectGltf(expected.file);assert.equal(actual.sha256,expected.sha256);assert.deepEqual(actual.dependencies,[]);assert.ok(actual.extensions.includes('EXT_meshopt_compression'));assert.ok(actual.bytes<5000000);}
  assert.equal(record.output.triangles,18344);assert.equal(record.contextOutput.triangles,25612);
});
test('HQ composition preserves exact registered entrance, fits its footprint and leaves a genuine central entrance slot',()=>{
  globalThis.document={createElement:()=>canvas()};const d=getStore('hq'),hq=new HQFacade(d,materials()),source=new THREE.Group(),shell=new THREE.Mesh(new THREE.BoxGeometry(12.46018,17.02597,14.53601),new THREE.MeshStandardMaterial());shell.position.set(-1,8.501,-4.962);source.add(shell);hq.install(source);hq.root.updateMatrixWorld(true);
  const entrance=hq.root.getObjectByName('Entrance').getWorldPosition(new THREE.Vector3());assert.ok(entrance.distanceTo(new THREE.Vector3(d.entrance.x,d.entrance.y,d.entrance.z))<1e-8);
  const box=new THREE.Box3().setFromObject(hq.root),size=box.getSize(new THREE.Vector3());assert.ok(size.x<=30&&size.z<=22&&size.y<=28);
  const towers=hq.shells.map(root=>new THREE.Box3().setFromObject(root));for(const tower of towers)assert.ok(tower.min.x>d.x+2||tower.max.x<d.x-2);
  assert.ok(insideZone({...d.bay,speed:0},d));assert.equal(hq.root.getObjectByName('StoreSign').material.userData.text,'ENVISION HQ');
  hq.root.traverse(o=>o.geometry?.dispose());delete globalThis.document;
});
test('forecourt props stay outside every road/bay plus one metre, all trigger zones and the HQ pedestrian approach',()=>{
  const roads=new RoadNetwork(),d=getStore('hq');
  for(const p of HQ_PROPS)for(let dx=-p.width/2;dx<=p.width/2+.01;dx+=p.width/4)for(let dz=-p.depth/2;dz<=p.depth/2+.01;dz+=p.depth/4){const point={x:p.x+dx,z:p.z+dz,speed:0};assert.equal(roads.contains(point.x,point.z,-1),false,p.id+' road clearance');assert.ok(!DESTINATIONS.some(store=>insideZone(point,store,false)));assert.ok(Math.abs(point.x-d.entrance.x)>1.7||point.z<d.bay.z||point.z>d.entrance.z);}
  for(const p of HQ_CONTEXT)assert.equal(roads.contains(p.x,p.z,-10),false);
});
test('texture adoption reuses matching atlas data without mixing UV channels or closing a retained bitmap',()=>{
  const reference=new THREE.Group(),incoming=new THREE.Group();let closed=0;const source=new THREE.Texture({close(){throw Error('retained image closed');}});source.name='atlas';source.colorSpace=THREE.SRGBColorSpace;
  const duplicate=new THREE.Texture({close(){closed++;}});duplicate.name='atlas';duplicate.colorSpace=THREE.SRGBColorSpace;const different=duplicate.clone();different.channel=1;
  const a=new THREE.MeshStandardMaterial({map:source}),b=new THREE.MeshStandardMaterial({map:duplicate,aoMap:different});reference.add(new THREE.Mesh(new THREE.BoxGeometry(),a));incoming.add(new THREE.Mesh(new THREE.BoxGeometry(),b));
  const result=shareTextures(reference,incoming);assert.equal(result.sharedSlots,1);assert.equal(b.map,source);assert.equal(b.aoMap,different);assert.equal(closed,0); // bitmap remains in the distinct UV-channel map
});
test('broadcast texture updates are bounded and freeze under reduced motion without allocating new textures',()=>{
  globalThis.document={createElement:()=>canvas()};const art=new BroadcastGraphics({material:v=>v}),texture=art.texture;let painted=0;art.paint=()=>painted++;
  for(let i=0;i<60;i++)art.update(i/60,false);assert.equal(painted,8);art.update(2,true);art.update(3,true);assert.equal(painted,9);art.update(4,false,false);assert.equal(painted,9);assert.equal(art.texture,texture);delete globalThis.document;
});
