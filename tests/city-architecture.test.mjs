// Regression coverage for retained, inactive pre-import art factories.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {MeshoptDecoder} from 'meshoptimizer';
import * as THREE from 'three';
import {ArchitectureLibrary,ArchitectureInstances} from '../src/city/neon/ArchitectureLibrary.js';
import {DestinationFacade} from '../src/city/neon/DestinationFacade.js';
import {CITY_BLOCKS} from '../src/city/neon/CityArtConfig.js';
import {DESTINATIONS} from './fixtures/legacy-city-config.mjs';
import {RoadNetwork} from './fixtures/LegacyRoadNetwork.mjs';
import {inspectGltf} from '../scripts/neon/inspect-gltf.mjs';
test('curated city GLBs preserve verified hashes, self-contained dependencies and useful LODs',async()=>{
  const build=JSON.parse(await readFile('assets/models/neon/city/build.json','utf8'));assert.equal(build.models.length,3);
  for(const model of build.models){const actual=await inspectGltf(model.output.file);assert.equal(actual.sha256,model.output.sha256);assert.deepEqual(actual.dependencies,[]);assert.ok(actual.bytes<5600000);for(const variant of['full','podium'])assert.ok(model.triangles['low-'+variant]<model.triangles[variant]);}
});
test('actual imported shells and seven new facades respect every protected footprint and exact entrance',async()=>{
  await MeshoptDecoder.ready;const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder});
  const library=new ArchitectureLibrary({async model(path){const doc=await io.read(path),materials=new Map(),convert=node=>{const group=new THREE.Group();group.name=node.getName();group.applyMatrix4(new THREE.Matrix4().fromArray(node.getMatrix()));if(node.getMesh())for(const p of node.getMesh().listPrimitives()){const geometry=new THREE.BufferGeometry();for(const[s,name]of[['POSITION','position'],['NORMAL','normal'],['TEXCOORD_0','uv']]){const a=p.getAttribute(s);if(a)geometry.setAttribute(name,new THREE.BufferAttribute(a.getArray(),a.getElementSize(),a.getNormalized()));}if(p.getIndices())geometry.setIndex(new THREE.BufferAttribute(p.getIndices().getArray(),1));const material=p.getMaterial();if(!materials.has(material))materials.set(material,new THREE.MeshStandardMaterial({name:material?.getName()}));group.add(new THREE.Mesh(geometry,materials.get(material)));}for(const child of node.listChildren())group.add(convert(child));return group;},root=new THREE.Group();for(const node of doc.getRoot().getDefaultScene().listChildren())root.add(convert(node));return root;}});
  for(const id of['small','medium','large'])await library.load(id);
  const scene=new THREE.Scene(),pool=new ArchitectureInstances(scene,library),materials={assets:{material:v=>v},concrete:new THREE.MeshStandardMaterial(),sign:()=>new THREE.MeshBasicMaterial()},boards={add:()=>({material:new THREE.MeshStandardMaterial()}),attach:()=>{}};
  // Some source materials called InteriorWall also carry exterior masonry.
  // Every material surface must survive the simplified geometry LOD.
  for(const asset of['small','medium','large'])for(const variant of['full','podium','low-full','low-podium']){const expected=[];library.get(asset,variant).traverse(o=>{if(o.isMesh)expected.push(o.material);});assert.deepEqual(pool.bucket(asset,variant,false).parts.filter(p=>!p.backgroundOnly).map(p=>p.mesh.material),expected,asset+'/'+variant+' retains all source material surfaces');}
  for(const d of DESTINATIONS.filter(d=>d.id!=='hq')){const facade=new DestinationFacade(d,materials,boards);scene.add(facade.root);facade.install(library,pool);const entrance=facade.root.getObjectByName('Entrance').getWorldPosition(new THREE.Vector3());assert.ok(entrance.distanceTo(new THREE.Vector3(d.entrance.x,d.entrance.y,d.entrance.z))<1e-7,d.id+' entrance');assert.equal(facade.loaded,true);const box=new THREE.Box3().setFromObject(facade.root,true);for(const item of pool.items.filter(i=>i.storeId===d.id))box.union(new THREE.Box3().setFromObject(library.get(item.asset,item.variant),true).applyMatrix4(item.matrix));const tolerance=.12;assert.ok(box.min.x>=d.x-d.width/2-tolerance&&box.max.x<=d.x+d.width/2+tolerance,d.id+' width');assert.ok(box.min.z>=d.z-d.depth/2-tolerance&&box.max.z<=d.z+d.depth/2+tolerance,d.id+' depth');assert.ok(box.max.y<=d.height+3,d.id+' height');}
  const roads=new RoadNetwork();for(const[asset,x,z,s,yaw]of CITY_BLOCKS){const matrix=new THREE.Matrix4().compose(new THREE.Vector3(x,0,z),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),yaw),new THREE.Vector3(s,s,s)),bounds=new THREE.Box3().setFromObject(library.get(asset),true).applyMatrix4(matrix);for(let a=bounds.min.x;a<=bounds.max.x;a+=1)for(let b=bounds.min.z;b<=bounds.max.z;b+=1){assert.equal(roads.contains(a,b,-1),false,asset+' background road/bay clearance');assert.ok(!DESTINATIONS.some(d=>Math.abs(a-d.interactionZone.x)<d.interactionZone.halfWidth+1&&Math.abs(b-d.interactionZone.z)<d.interactionZone.halfDepth+1));}pool.add(asset,'full',matrix,{background:true});}
  const camera=new THREE.PerspectiveCamera(55,1.6,.08,500);camera.position.set(125,91,152);camera.lookAt(0,8,0);pool.update(camera,{x:0,z:68},{level:'low'},1);assert.ok(pool.visibleItems>0);assert.ok([...pool.buckets].filter(([,b])=>b.parts.some(p=>p.mesh.count>0)).every(([k])=>k.includes('low-')));assert.ok([...pool.buckets.values()].flatMap(b=>b.parts).every(p=>!p.mesh.castShadow));
  const geometries=new Set();scene.traverse(o=>{if(o.geometry)geometries.add(o.geometry);});for(const g of geometries)g.dispose();
});
