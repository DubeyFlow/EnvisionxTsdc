import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'meshoptimizer';
import {NPCActor,clothingMaterial} from '../src/city/npc/NPCActor.js';
import {NPC_POPULATION,PEDESTRIAN_ROUTES} from '../src/city/npc/PedestrianData.js';
import {PedestrianNetwork} from '../src/city/npc/PedestrianNetwork.js';
import {PedestrianMotion} from '../src/city/npc/PedestrianMotion.js';
import {pedestrianPaving} from '../src/city/npc/PedestrianPaving.js';
import {RoadNetwork} from '../src/city/RoadNetwork.js';
import {CollisionWorld} from '../src/city/CollisionWorld.js';
import {BUILDING_CORES} from '../src/city/neon/DenseLayout.js';
import {DESTINATIONS} from '../src/city/config.js';
import {inspectGltf,sha256} from '../scripts/neon/inspect-gltf.mjs';
import {AssetRegistry} from '../src/city/AssetRegistry.js';
import {NPCManager} from '../src/city/npc/NPCManager.js';
function network(){const roads=new RoadNetwork(),collision=new CollisionWorld(roads);for(const b of BUILDING_CORES)collision.addBox(b.x,b.z,b.width,b.depth,b.height,0,b);return new PedestrianNetwork(roads,collision);}
function walkers(nav){return NPC_POPULATION.map(d=>{const node=nav.nodes.get(d.startNode);return{id:d.id,definition:d,enabled:true,personalSpaceRadius:.32,position:{x:node.x,z:node.z},previous:{x:node.x,z:node.z,yaw:0},heading:0,movementSpeed:0,activityTimer:.4+d.seed*1.8,play(name,state='IDLE'){this.clipName=name;this.behaviorState=state;}};});}
test('two real production characters retain one 62-joint skin, all five clips, source hashes and sampled fidelity',async()=>{
  const build=JSON.parse(await readFile('assets/models/npcs/build.json','utf8'));assert.equal(build.characters.length,2);const manifest=JSON.parse(await readFile('assets/models/npcs/manifest.json','utf8'));await MeshoptDecoder.ready;
  for(const entry of build.characters){assert.equal(sha256(await readFile(entry.source)),entry.sourceSha256);const actual=await inspectGltf(entry.output.file);assert.equal(actual.sha256,entry.output.sha256);assert.deepEqual(actual.dependencies,[]);assert.ok(actual.bytes<420000);assert.ok(entry.maximumSampleErrorMetres<.002);assert.ok(entry.rebaseError<1e-5);assert.ok(entry.groundOffsets.walkSpeed>1.1&&entry.groundOffsets.walkSpeed<1.5);
    const bytes=await readFile(entry.output.file),gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');gltf.scene.animations=gltf.animations;const skins=[];gltf.scene.traverse(o=>{if(o.isSkinnedMesh)skins.push(o);});assert.equal(skins.length,1);assert.equal(skins[0].skeleton.bones.length,62);assert.ok(skins[0].geometry.attributes._garment_mask);assert.deepEqual(gltf.animations.map(c=>c.name).sort(),['Idle','Idle_Neutral','Walk','Interact','Wave'].sort());
    const mat=clothingMaterial(skins[0].material,'#b64e58'),meta=manifest.find(m=>m.id===entry.id),a=new NPCActor({id:'a',model:entry.id,x:0,z:0,height:1.8,seed:.1},gltf.scene,meta,mat),b=new NPCActor({id:'b',model:entry.id,x:2,z:0,height:1.8,seed:.7},gltf.scene,meta,mat);assert.notEqual([...a.skeletons][0].bones[0],[...b.skeletons][0].bones[0]);assert.equal(a.meshes[0].geometry,b.meshes[0].geometry);a.preview('Wave',3);a.animate(.1,30);assert.notEqual(a.mixer.time,b.mixer.time);assert.equal(b.clipName,'Idle_Neutral');assert.throws(()=>a.preview('Run'),/Unsupported/);a.dispose();b.dispose();assert.equal(a.mixer._actions.length,0);assert.equal(b.mixer._bindings.length,0);mat.dispose();
  }
});
test('sixteen distinct people cover eight stores, both sexes and eight legal source-frontage components',()=>{
  const nav=network();assert.equal(NPC_POPULATION.length,16);assert.equal(new Set(NPC_POPULATION.map(d=>d.id)).size,16);assert.equal(NPC_POPULATION.filter(d=>d.model==='man').length,8);assert.equal(new Set(NPC_POPULATION.slice(0,8).map(d=>d.store)).size,8);assert.equal(PEDESTRIAN_ROUTES.length,8);assert.deepEqual(nav.validate(),[]);
  for(const person of NPC_POPULATION){const route=nav.route(person.startNode,person.goalNode);assert.ok(route?.length>1);assert.notEqual(route[0].id,route.at(-1).id);for(const point of route)assert.ok(nav.legal(point));}assert.equal(nav.route('invalid','missing'),null);
  const surface=pedestrianPaving(nav,new THREE.MeshStandardMaterial()),p=surface.geometry.attributes.position;for(let i=0;i<p.count;i+=3){const a=new THREE.Vector3().fromBufferAttribute(p,i),b=new THREE.Vector3().fromBufferAttribute(p,i+1),c=new THREE.Vector3().fromBufferAttribute(p,i+2);assert.ok(new THREE.Vector3().crossVectors(b.sub(a),c.sub(a)).y>=0);}surface.geometry.dispose();surface.material.dispose();
});
test('three minutes of fixed-step navigation preserve roads, entrances, personal space and bounded movement while reaching destinations',()=>{
  const nav=network(),motion=new PedestrianMotion(nav),actors=walkers(nav);actors.forEach(a=>motion.attach(a));let closest=Infinity,maxStep=0;
  for(let frame=0;frame<180*30;frame++){
    const before=actors.map(a=>({...a.position}));motion.step(actors,1/30,{x:0,z:68,yaw:0});
    for(let i=0;i<actors.length;i++){const a=actors[i];assert.ok(nav.legal(a.position),a.id+' left legal pavement');const step=Math.hypot(a.position.x-before[i].x,a.position.z-before[i].z);maxStep=Math.max(maxStep,step);assert.ok(step<.05,'No teleport');for(let j=i+1;j<actors.length;j++)closest=Math.min(closest,Math.hypot(a.position.x-actors[j].position.x,a.position.z-actors[j].position.z));}
  }
  assert.ok(closest>=.65,'Personal space');assert.ok(actors.every(a=>a.arrivals>=1),JSON.stringify(actors.map(a=>({id:a.id,arrivals:a.arrivals,blocked:a.blockedReason,at:a.position,way:a.currentWaypoint}))));assert.ok(actors.every(a=>a.travelled>12&&a.arrivals>=3));assert.ok(maxStep>0);
});
test('basic occupied-path guard waits for a vehicle, then resumes without a fabricated dodge or teleport',()=>{
  const nav=network(),motion=new PedestrianMotion(nav),actor=walkers(nav).find(a=>a.id==='events-01');motion.attach(actor);actor.activityTimer=0;const initial={...actor.position},car={x:initial.x,z:initial.z+1.4,yaw:0};for(let i=0;i<60;i++)motion.step([actor],1/30,car);assert.equal(actor.blockedReason,'vehicle');assert.ok(Math.hypot(actor.position.x-initial.x,actor.position.z-initial.z)<.4);assert.equal(actor.clipName,'Idle_Neutral');for(let i=0;i<120;i++)motion.step([actor],1/30,{x:0,z:68,yaw:0});assert.equal(actor.blockedReason,null);assert.ok(actor.travelled>1);assert.notEqual(actor.behaviorState,'REACT');
});
test('the existing asset cache keeps clips alongside one shared decoded scene and makes only one request',async()=>{
  const previousFetch=globalThis.fetch;let requests=0,parses=0;const source=new THREE.Group(),clip=new THREE.AnimationClip('Idle',1,[]),assets=new AssetRegistry({getLoader:async()=>({parseAsync:async()=>{parses++;return{scene:source,animations:[clip]};}})});globalThis.fetch=async()=>{requests++;return{ok:true,arrayBuffer:async()=>new ArrayBuffer(1)};};
  try{const[a,b]=await Promise.all([assets.model('person.glb'),assets.model('person.glb')]);assert.equal(a,b);assert.equal(a.animations[0],clip);assert.equal(requests,1);assert.equal(parses,1);assets.dispose();assert.equal(assets.roots.size,0);assert.equal(assets.pending.size,0);}finally{globalThis.fetch=previousFetch;assets.dispose();}
});
test('real rigs keep stable identities across density, pause and reduced motion; replacement releases mixers without disposing shared geometry',async()=>{
  await MeshoptDecoder.ready;const nav=network(),scene=new THREE.Scene(),manager=new NPCManager(scene,{}, {network:nav}),manifest=JSON.parse(await readFile('assets/models/npcs/manifest.json','utf8')),sources=[];
  for(const metadata of manifest){const bytes=await readFile(metadata.src),gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');gltf.scene.animations=gltf.animations;let skin;gltf.scene.traverse(o=>{if(o.isSkinnedMesh)skin=o;});manager.prototypes.set(metadata.id,{source:gltf.scene,metadata,material:skin.material});sources.push(skin);}
  let sharedFreed=0;for(const source of sources)source.geometry.addEventListener('dispose',()=>sharedFreed++);
  manager.setPopulation(NPC_POPULATION);const actors=[...manager.actors],camera=new THREE.PerspectiveCamera(50,1.6,.08,500);camera.position.set(-44,2.5,60);camera.lookAt(-44,1,66);for(let i=0;i<180;i++)manager.update(1/60,camera,{x:0,z:68,yaw:0});assert.equal(manager.actors.length,16);assert.ok(manager.actors.some(a=>a.travelled>0&&a.poseUpdates===0));
  manager.setQuality({level:'low'});assert.equal(manager.snapshot().enabled,8);assert.equal(new Set(manager.actors.filter(a=>a.enabled).map(a=>a.definition.store)).size,8);manager.suspend(true);const frozen=manager.snapshot();manager.update(30,camera);assert.deepEqual(manager.snapshot(),frozen);manager.suspend(false);manager.setReduced(true);assert.equal(manager.snapshot().visible,0);const clock=manager.clock;manager.update(30,camera);assert.equal(manager.clock,clock);manager.setReduced(false);manager.setQuality({level:'high'});assert.ok(manager.snapshot().enabled>=8&&manager.snapshot().enabled<=16);assert.ok(manager.actors.every(a=>a.requested),'All 16 requested; crowded reactivation waits for safe spacing');assert.ok(manager.actors.every((a,i)=>a===actors[i]));
  const materialCount=manager.materials.size;manager.setPopulation(NPC_POPULATION);assert.equal(manager.materials.size,materialCount);assert.ok(actors.every(a=>a.disposed&&a.mixer._actions.length===0&&a.root.parent===null));assert.equal(sharedFreed,0);manager.dispose();assert.equal(manager.snapshot().mixers,0);assert.equal(manager.materials.size,0);assert.equal(manager.root.parent,null);assert.equal(sharedFreed,0);for(const source of sources){source.geometry.dispose();source.material.dispose();}assert.equal(sharedFreed,2);
});
