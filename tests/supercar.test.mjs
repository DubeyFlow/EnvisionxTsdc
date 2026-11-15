import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {dequantize} from '@gltf-transform/functions';
import {MeshoptDecoder} from 'meshoptimizer';
import {Matrix4,Matrix3,Vector3} from 'three';
import {VEHICLE_FOOTPRINT} from '../src/city/VehicleFootprint.js';
await MeshoptDecoder.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder}),doc=await io.read('assets/models/supercar/supercar.glb');await doc.transform(dequantize());
const hash=b=>createHash('sha256').update(b).digest('hex');
test('supplied supercar retains attribution, all source triangles and embedded texture bytes, with no exterior dependency',async()=>{
  const rig=JSON.parse(await readFile('assets/models/supercar/rig.json','utf8')),source=await io.read(rig.source);assert.equal(hash(await readFile(rig.source)),rig.sourceInspection.sha256);assert.equal(hash(await readFile('assets/models/supercar/supercar.glb')),rig.output.sha256);assert.equal(rig.output.triangles,11424);assert.deepEqual(rig.output.dependencies,[]);assert.match(rig.output.metadata.extras.author,/4d_Bob/);assert.match(rig.output.metadata.extras.license,/CC-BY-4.0/);
  assert.equal(doc.getRoot().listTextures().length,4);assert.deepEqual(doc.getRoot().listTextures().map(t=>hash(t.getImage())).sort(),source.getRoot().listTextures().map(t=>hash(t.getImage())).sort());
  const counts={};for(const node of doc.getRoot().listNodes())if(node.getMesh())counts[node.getName()]=node.getMesh().listPrimitives().reduce((n,p)=>n+(p.getIndices()?.getCount()||p.getAttribute('POSITION').getCount())/3,0);assert.deepEqual(counts,{Body:6272,Wheel_FL:1288,Wheel_FR:1288,Wheel_RL:1288,Wheel_RR:1288});
});
test('entire actual car mesh stays inside shared collision proxy at full steering lock and wheel roll',()=>{
  const scene=doc.getRoot().getDefaultScene(),pivots=doc.getRoot().listNodes().filter(n=>n.getName().startsWith('Pivot_'));
  for(const steer of[-.62,0,.62])for(const spin of[0,.6,2]){
    for(const pivot of pivots){const front=pivot.getName().includes('_F');pivot.setRotation([0,Math.sin((front?steer:0)/2),0,Math.cos((front?steer:0)/2)]);pivot.listChildren()[0].setRotation([Math.sin(spin/2),0,0,Math.cos(spin/2)]);}
    scene.traverse(node=>{for(const primitive of node.getMesh()?.listPrimitives()||[]){const p=primitive.getAttribute('POSITION'),m=new Matrix4().fromArray(node.getWorldMatrix());for(let i=0;i<p.getCount();i++){const v=new Vector3().fromArray(p.getElement(i,[])).applyMatrix4(m),r=Math.min(...VEHICLE_FOOTPRINT.offsets.map(z=>Math.hypot(v.x,v.z-z)));assert.ok(r<VEHICLE_FOOTPRINT.radius,`${node.getName()} outside proxy at steer=${steer}, spin=${spin}: ${r}`);}}});
  }
  for(const p of pivots){p.setRotation([0,0,0,1]);p.listChildren()[0].setRotation([0,0,0,1]);}
});
test('normal and tangent frames remain orthogonal after source transform baking and quantization',()=>{
  let tested=0;for(const node of doc.getRoot().listNodes())for(const p of node.getMesh()?.listPrimitives()||[]){const normals=p.getAttribute('NORMAL'),tangents=p.getAttribute('TANGENT'),m=new Matrix3().getNormalMatrix(new Matrix4().fromArray(node.getWorldMatrix()));assert.ok(normals&&tangents);for(let i=0;i<normals.getCount();i++){const n=new Vector3().fromArray(normals.getElement(i,[])).applyMatrix3(m).normalize(),t=new Vector3().fromArray(tangents.getElement(i,[])).applyMatrix3(m).normalize();assert.ok(Math.abs(n.dot(t))<.02);tested++;}}assert.ok(tested>1000);
});
