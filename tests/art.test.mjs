// Regression coverage for retained, inactive pre-import art factories.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { bindFieldCar } from '../src/city/FieldCar.js';
import { buildStreet } from '../src/city/Geometry.js';
import { RoadNetwork } from './fixtures/LegacyRoadNetwork.mjs';
import { CityAudio } from '../src/city/CityAudio.js';
import { IntroAudio } from '../src/city/intro/IntroAudio.js';

function materials(){const m={assets:{material:v=>v},sign:()=>new THREE.MeshBasicMaterial()};for(const key of ['paper','red','yellow','ink','sage','concrete','glass','roof','steel','rubber','white','road','lawn','carPaint','seat','lamp','carRed'])m[key]=new THREE.MeshStandardMaterial();return m;}
test('actual local Field Car GLB meets envelope/budget and retains both camera rigs and animated light/wheel nodes',async()=>{
  const bytes=await readFile(new URL('../assets/models/envision/field-car.glb',import.meta.url)),m=materials();
  assert.ok(bytes.byteLength<=1300000);const gltf=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
  const root=gltf.scene,car=bindFieldCar(root,m),bounds=new THREE.Box3().setFromObject(root).getSize(new THREE.Vector3());
  assert.ok(bounds.x<1.92&&bounds.z<4.2&&bounds.y<1.7);let triangles=0;
  root.traverse(o=>{if(o.isMesh)triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;});assert.ok(triangles<=15000);
  const pose={x:12,z:16,yaw:.4,speed:-2,steer:.4,wheel:3,acceleration:20,braking:true};
  for(let i=0;i<150;i++)car.update(pose,false,1/60);
  assert.equal(root.getObjectByName('Pivot_FL').rotation.y,-.4);assert.equal(root.getObjectByName('Pivot_RR').rotation.y,0);assert.equal(root.getObjectByName('Wheel_FR').rotation.x,-3);
  assert.equal(root.getObjectByName('SteeringWheel').rotation.z,-.8);
  assert.equal(root.getObjectByName('BrakeLight').material.emissiveIntensity,1.1);assert.equal(root.getObjectByName('ReverseLight').material.emissiveIntensity,.75);
  assert.ok(Math.abs(root.getObjectByName('Body').rotation.x)<=.026);assert.ok(Math.abs(root.getObjectByName('Body').rotation.z)<=.035);
  car.update(pose,true,1/60);assert.equal(root.getObjectByName('Body').visible,false);assert.equal(root.getObjectByName('Cockpit').visible,true);assert.equal(root.position.z,16);
});
test('all road/sidewalk ribbons face upwards and curb tops clear pavement instead of sharing a coplanar surface',()=>{
  const root=new THREE.Group(),m=materials();buildStreet(root,new RoadNetwork(),m);let surfaces=0;
  root.traverse(o=>{if(!o.isMesh)return;if(o.geometry.type==='BufferGeometry'&&(o.material===m.concrete||o.material===m.road)){const n=o.geometry.attributes.normal;for(let i=0;i<n.count;i++)assert.ok(n.getY(i)>.99);surfaces++;}
    if(o.geometry.type==='BoxGeometry'&&o.geometry.parameters.width===.18&&o.geometry.parameters.height===.22)assert.ok(o.position.y+.11>.14+.03);
  });assert.ok(surfaces>100);
});
function context(){
  const param=()=>({value:0,setTargetAtTime(v){this.value=v;},setValueAtTime(v){this.value=v;},linearRampToValueAtTime(v){this.value=v;},exponentialRampToValueAtTime(v){this.value=v;},cancelScheduledValues(){}});
  const c={state:'running',currentTime:0,sampleRate:1000,destination:{},created:[],async resume(){},async close(){this.state='closed';},createBuffer(ch,n){return {getChannelData:()=>new Float32Array(n)};}};
  const node=()=>{const n={gain:param(),frequency:param(),Q:param(),stopped:0,disconnected:0,connect(){},disconnect(){this.disconnected++;},start(){},stop(){this.stopped++;}};c.created.push(n);return n;};c.createGain=c.createOscillator=c.createBufferSource=c.createBiquadFilter=node;return c;
}
test('city sound shares one user-enabled context, ducks pages by 8dB, and stops all continuous nodes on mute/suspend/dispose',async()=>{
  let made=0;const c=context(),source=new IntroAudio({createContext:()=>{made++;return c;}}),audio=new CityAudio(source),car={speed:5,acceleration:1};
  audio.update(car,{state:'CITY_DRIVING'});assert.equal(made,0);await source.enable();audio.update(car,{state:'CITY_DRIVING'});assert.equal(made,1);assert.equal(audio.context,c);assert.ok(audio.osc.frequency.value>46);
  const bus=audio.bus;source.begin();source.stop();assert.equal(source.master.gain.value,.055);assert.equal(source.introBus.gain.value,0);
  audio.update(car,{state:'STORE_PAGE'});assert.equal(bus.gain.value,.4);assert.equal(audio.engine.gain.value,0);
  source.mute();const engine=audio.osc;audio.update(car,{state:'CITY_DRIVING'});assert.equal(audio.nodes.length,0);assert.equal(engine.stopped,1);
  await source.enable();audio.update(car,{state:'CITY_DRIVING'});const next=audio.osc;audio.suspend(true);assert.equal(next.stopped,1);assert.equal(audio.nodes.length,0);audio.suspend(false);audio.update(car,{state:'CITY_DRIVING'});
  audio.dispose();audio.dispose();assert.equal(audio.nodes.length,0);source.dispose();assert.equal(c.state,'closed');
});
