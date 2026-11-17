import test from 'node:test';import assert from 'node:assert/strict';import { readFile } from 'node:fs/promises';
import * as THREE from 'three';import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from '../assets/vendor/meshopt/meshopt_decoder.module.js';
import { PerformanceManager } from '../src/city/PerformanceManager.js';import { batch } from '../src/city/StaticBatch.js';
import { buildEnvironment } from '../src/city/EnvironmentArt.js';import { bindFieldCar } from '../src/city/FieldCar.js';import { AssetRegistry } from '../src/city/AssetRegistry.js';
import { JSDOM } from 'jsdom';import { ExperienceSettings } from '../src/city/ExperienceSettings.js';import { InputManager } from '../src/city/InputManager.js';
import { MapViewport } from '../src/campus/map/MapViewport.js';
test('automatic quality adapts only after sustained pressure, stays bounded and ignores paused frame gaps',()=>{
  const changes=[],p=new PerformanceManager({deviceDpr:2,onChange:q=>changes.push(q)});let now=0;
  for(let i=0;i<300;i++)p.frame(now+=40);assert.ok(p.dpr<1.75);assert.ok(p.dpr>=p.config.minDpr);
  const before=p.totalFrames;p.frame(now+=30000,false);p.frame(now+=40000);assert.equal(p.totalFrames,before);
  p.setPreset('low');for(let i=0;i<500;i++)p.frame(now+=50);assert.equal(p.dpr,1);assert.equal(p.level,'low');
  p.setPreset('auto');for(let i=0;i<1000;i++)p.frame(now+=50);assert.equal(p.level,'low');assert.ok(p.dpr>=.75);assert.ok(p.samples.length<=600);assert.ok(changes.length>2);
});
test('render cadence is capped independently of 144Hz input/simulation and transitions still receive elapsed time',()=>{
  for(const [coarse,target]of[[false,60],[true,30]]){const p=new PerformanceManager({coarse}),steps=[];let renders=0;
    for(let i=0;i<1440;i++){const now=i*1000/144;p.frame(now,i<1000);const dt=p.renderDelta(now);if(dt!==null){renders++;steps.push(dt);}}
    assert.ok(Math.abs(renders-target*10)<=2,`${renders} / ${target}`);assert.ok(steps.at(-1)>0);assert.ok(Math.abs(p.report().meanRenderFps-target)<1);
    p.resetClock();assert.equal(p.renderDelta(100000),0);assert.equal(p.renderDelta(100001),null);
  }
});
test('visible long stalls remain in measured frame intervals instead of being hidden by simulation delta clamps',()=>{
  const p=new PerformanceManager();p.frame(0);p.renderDelta(0);p.frame(1500);p.renderDelta(1500);
  assert.equal(p.report().stallsOver100Ms,1);assert.equal(p.report().p95RenderMs,1500);assert.ok(p.report().meanRenderFps<1);
  p.frame(2000,false);p.frame(60000);assert.equal(p.report().stallsOver100Ms,1);
});
function materials(){const m={assets:{material:v=>v},sign:()=>new THREE.MeshBasicMaterial()};for(const key of['paper','red','yellow','ink','sage','concrete','glass','roof','steel','rubber','white','road','lawn','carPaint','seat','lamp','carRed'])m[key]=new THREE.MeshStandardMaterial();return m;}
test('compressed original GLB preserves rig, animated lights and world bounds after integer attributes are batched',async()=>{
  await MeshoptDecoder.ready;const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),load=async file=>{const b=await readFile(new URL('../assets/models/envision/'+file,import.meta.url));return (await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene;};
  const original=await load('field-car.glb'),compressed=await load('field-car-optimized.glb'),originalBounds=new THREE.Box3().setFromObject(original,true),before=new THREE.Box3().setFromObject(compressed,true);
  assert.ok(before.min.distanceTo(originalBounds.min)<.002);assert.ok(before.max.distanceTo(originalBounds.max)<.002);
  const m=materials(),car=bindFieldCar(compressed,m);for(const part of['Body','Cockpit','Wheel_FL','Wheel_FR','Wheel_RL','Wheel_RR'])batch(compressed.getObjectByName(part));
  const after=new THREE.Box3().setFromObject(compressed,true);assert.ok(after.min.distanceTo(before.min)<.002,JSON.stringify({before:before.min,after:after.min}));assert.ok(after.max.distanceTo(before.max)<.002,JSON.stringify({before:before.max,after:after.max}));
  car.update({x:7,z:9,yaw:0,speed:2,steer:.3,wheel:2,acceleration:1,braking:true},true,1/30);assert.equal(compressed.getObjectByName('SteeringWheel').rotation.z,-.6);assert.equal(compressed.getObjectByName('Pivot_FL').rotation.y,-.3);
  const source=await readFile(new URL('../assets/models/envision/field-car.glb',import.meta.url)),optimized=await readFile(new URL('../assets/models/envision/field-car-optimized.glb',import.meta.url));assert.ok(optimized.length<source.length*.2);
});
test('static batching preserves instanced crowns and independent background LODs',()=>{
  const root=new THREE.Group(),m=materials();buildEnvironment(root,m);const crowns=root.getObjectByName('TreeCrowns');assert.equal(crowns.count,32);
  const lods=[];root.traverse(o=>{if(o.isLOD)lods.push(o);});assert.equal(lods.length,12);batch(root);assert.equal(root.getObjectByName('TreeCrowns'),crowns);
  for(const lod of lods){assert.equal(lod.levels.length,2);assert.ok(lod.levels[0].object.isInstancedMesh);assert.ok(lod.levels[0].object.instanceMatrix.array.every(Number.isFinite));}
  const camera=new THREE.PerspectiveCamera();camera.position.set(0,3,300);camera.updateMatrixWorld();root.updateMatrixWorld(true);lods[0].update(camera);assert.equal(lods[0].getCurrentLevel(),1);
});
test('replacing fallback geometry releases it once while retaining shared resources and disposing instances',()=>{
  const assets=new AssetRegistry(),world=assets.own(new THREE.Group()),old=new THREE.Group(),shared=new THREE.BoxGeometry(),unique=new THREE.BoxGeometry();let freed=0,sharedFreed=0,instancesFreed=0;
  unique.addEventListener('dispose',()=>freed++);shared.addEventListener('dispose',()=>sharedFreed++);old.add(new THREE.Mesh(unique),new THREE.Mesh(shared));world.add(old,new THREE.Mesh(shared));
  assets.releaseGeometry(old);assert.equal(freed,1);assert.equal(sharedFreed,0);const instances=new THREE.InstancedMesh(shared,new THREE.MeshBasicMaterial(),1);instances.addEventListener('dispose',()=>instancesFreed++);world.add(instances);assets.dispose();assets.dispose();assert.equal(freed,1);assert.equal(sharedFreed,1);assert.equal(instancesFreed,1);
});
test('verified interior scopes load only on request, deduplicate and release on store abort without closing shared codecs',async()=>{
  const fetch=globalThis.fetch;let requests=0,freed=0;const geometry=new THREE.BoxGeometry();geometry.addEventListener('dispose',()=>freed++);
  const root=new THREE.Group();root.add(new THREE.Mesh(geometry,new THREE.MeshBasicMaterial()));const owner=new AssetRegistry({getLoader:async()=>({parseAsync:async()=>({scene:root})})}),signal=new AbortController();
  globalThis.fetch=async()=>{requests++;return{ok:true,arrayBuffer:async()=>new ArrayBuffer(1)};};
  try{const scope=owner.interiorScope(signal.signal);assert.equal(requests,0);assert.equal(await scope.load({src:'room.glb',status:'demo'}),null);
    const descriptor={src:'assets/models/campus/test-room.glb',status:'verified',alignment:'verified'};assert.equal(await scope.load(descriptor),root);assert.equal(await scope.load(descriptor),root);assert.equal(requests,1);
    const world=owner.own(new THREE.Group());world.add(root);signal.abort();assert.equal(root.parent,null);assert.equal(freed,1);assert.equal(owner.scopes.size,0);assert.equal(owner.disposed,false);owner.dispose();assert.equal(freed,1);
  }finally{globalThis.fetch=fetch;owner.dispose();}
});
async function domTest(run){
  const dom=new JSDOM(await readFile(new URL('../world/index.html',import.meta.url),'utf8'),{url:'http://localhost/'}),w=dom.window,frames=new Map(),media={matches:false,listeners:new Set(),addEventListener(type,fn){this.listeners.add(fn);},removeEventListener(type,fn){this.listeners.delete(fn);}};let frameId=0;
  const values={window:w,document:w.document,localStorage:w.localStorage,matchMedia:()=>media,AbortController:w.AbortController,ResizeObserver:class{observe(){}disconnect(){}},requestAnimationFrame:fn=>{frames.set(++frameId,fn);return frameId;},cancelAnimationFrame:id=>frames.delete(id)},previous=new Map();
  for(const [key,value]of Object.entries(values)){previous.set(key,Object.getOwnPropertyDescriptor(globalThis,key));Object.defineProperty(globalThis,key,{configurable:true,value});}
  try{await run(w,media);}finally{dom.window.close();for(const [key,value]of previous){if(value)Object.defineProperty(globalThis,key,value);else delete globalThis[key];}}
}
test('graphics/motion settings persist, respect device reduced motion and remove their listeners on disposal',()=>domTest((w,media)=>{
  let changed,opened=0;const settings=new ExperienceSettings({onChange:value=>changed=value,onOpen:()=>opened++});
  const quality=document.querySelector('#graphics-quality'),motion=document.querySelector('#motion-setting');quality.value='low';quality.dispatchEvent(new w.Event('change'));motion.value='reduce';motion.dispatchEvent(new w.Event('change'));
  assert.equal(changed.quality,'low');assert.equal(changed.reduced,true);document.querySelector('#settings-open').click();assert.equal(opened,1);settings.dispose();
  const restored=new ExperienceSettings();assert.equal(restored.value.quality,'low');assert.equal(restored.value.reduced,true);restored.motion='system';media.matches=true;assert.equal(restored.value.reduced,true);restored.dispose();
}));
test('two touches on one pedal retain visual state until both release; viewport changes release held input',()=>domTest(w=>{
  const button=document.querySelector('[data-input=throttle]'),captured=new Set();button.setPointerCapture=id=>captured.add(id);button.hasPointerCapture=id=>captured.has(id);button.releasePointerCapture=id=>captured.delete(id);
  const input=new InputManager({onAction(){}}),pointer=(type,id)=>{const e=new w.Event(type,{bubbles:true,cancelable:true});Object.defineProperty(e,'pointerId',{value:id});button.dispatchEvent(e);};
  pointer('pointerdown',1);pointer('pointerdown',2);pointer('pointerup',1);assert.equal(input.read().throttle,1);assert.ok(button.classList.contains('pressed'));
  w.dispatchEvent(new w.Event('resize'));assert.equal(input.read().throttle,0);assert.equal(captured.has(2),false);assert.equal(button.classList.contains('pressed'),false);input.dispose();
}));
test('Enter activates focused website links/buttons instead of being consumed as a driving shortcut',()=>domTest(w=>{
  const actions=[],input=new InputManager({onAction:key=>actions.push(key)}),link=document.querySelector('#skip-driving'),button=document.querySelector('#camera');
  for(const target of[link,button]){const event=new w.KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true});target.dispatchEvent(event);assert.equal(event.defaultPrevented,false);}
  assert.equal(actions.length,0);const event=new w.KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true});document.querySelector('#city').dispatchEvent(event);assert.equal(event.defaultPrevented,true);assert.deepEqual(actions,['enter']);input.dispose();
}));
test('campus zoom settles immediately when the device requests reduced motion and removes the media listener on exit',()=>domTest((w,media)=>{
  const element=document.createElement('div'),stage=document.createElement('div');element.append(stage);document.body.append(element);
  const viewport=new MapViewport(element,stage);viewport.setImage(1000,800);viewport.zoom(2);assert.ok(viewport.raf);const target={...viewport.target};media.matches=true;for(const fn of media.listeners)fn();
  assert.equal(viewport.raf,0);assert.deepEqual(viewport.model.pose,target);assert.deepEqual(viewport.target,target);viewport.dispose();assert.equal(media.listeners.size,0);
}));
