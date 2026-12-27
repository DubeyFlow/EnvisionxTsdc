import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {EscapeCharacter} from './Character.js';
import {CameraDirector} from './CameraDirector.js';
import {buildAlley} from './Alley.js';
import {EscapeSound} from './Sound.js';
import {ESCAPE,clamp,cameraTime} from './config.js';

export function disposeTree(root){
 const geometries=new Set(),materials=new Set(),textures=new Set();root?.traverse(o=>{if(o.geometry)geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:o.material?[o.material]:[]){materials.add(m);for(const value of Object.values(m))if(value?.isTexture)textures.add(value);}});
 for(const t of textures){t.dispose();t.source?.data?.close?.();}for(const m of materials)m.dispose();for(const g of geometries)g.dispose();
 return{geometries:geometries.size,materials:materials.size,textures:textures.size};
}
export class EscapeScene{
 constructor(host,{signal,onProgress,onDone,onPrepare,onFailure}){
  this.host=host;this.signal=signal;this.onDone=onDone;this.onPrepare=onPrepare;this.onFailure=onFailure;this.onProgress=onProgress;this.elapsed=0;this.running=false;this.disposed=false;this.raf=0;this.sound=new EscapeSound();this.frameTimes=[];
  this.scene=new THREE.Scene();this.scene.background=new THREE.Color(0x071327);this.scene.fog=new THREE.Fog(0x071327,17,46);
  this.camera=new THREE.PerspectiveCamera(43,1,.06,85);this.director=new CameraDirector(this.camera);
  this.renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
  this.renderer.setPixelRatio(Math.min(devicePixelRatio||1,innerWidth<700?1.15:1.5));this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.25;this.renderer.outputColorSpace=THREE.SRGBColorSpace;
  this.renderer.domElement.setAttribute('aria-hidden','true');host.append(this.renderer.domElement);
  this.renderer.domElement.addEventListener('webglcontextlost',event=>{event.preventDefault();this.onFailure('context-lost');},{signal});
  this.resize=()=>{const {width,height}=host.getBoundingClientRect();this.renderer.setSize(width,height);this.camera.aspect=width/Math.max(1,height);this.camera.updateProjectionMatrix();if(this.actor)this.render(this.elapsed);};
  addEventListener('resize',this.resize,{signal});this.resize();
  const hemi=new THREE.HemisphereLight(0x4c73ba,0x141b35,.3),sun=new THREE.DirectionalLight(0x82acff,.3);sun.position.set(-5,9,5);sun.castShadow=true;sun.shadow.mapSize.setScalar(innerWidth<700?512:1024);Object.assign(sun.shadow.camera,{left:-10,right:14,top:10,bottom:-8,near:.5,far:35});sun.shadow.bias=-.0006;sun.shadow.normalBias=.03;this.moon=sun;
  this.scene.add(hemi,sun);const rim=new THREE.DirectionalLight(0x337dff,1.5);rim.position.set(4,5,-2);const fill=new THREE.DirectionalLight(0x91b8ff,.3);fill.position.set(2,3,7);this.scene.add(rim,fill);
  for(const [x,y,z,power]of[[-4.5,4.6,3,22],[7.5,4.6,2.5,30]]){const warm=new THREE.PointLight(0xffc36b,power,9,2);warm.position.set(x,y,z);this.scene.add(warm);}
 }
 async load(){
  const loader=new GLTFLoader();let loaded=0;
  const model=async url=>{const response=await fetch(url,{signal:this.signal});if(!response.ok)throw Error('A cinematic model could not load');const gltf=await loader.parseAsync(await response.arrayBuffer(),'');if(this.disposed||this.signal.aborted){disposeTree(gltf.scene);throw new DOMException('Aborted','AbortError');}this.onProgress(++loaded,2,url===ESCAPE.character?'Rosie ready.':'Spray can ready.');return gltf;};
  const results=await Promise.allSettled([model(ESCAPE.character),model(ESCAPE.can)]);
  if(results.some(r=>r.status==='rejected')){for(const r of results)if(r.status==='fulfilled')disposeTree(r.value.scene);throw Error('Cinematic model unavailable');}
  const [rosie,can]=results.map(r=>r.value);if(this.disposed){disposeTree(rosie.scene);disposeTree(can.scene);return;}this.pendingRoots=[rosie.scene,can.scene];
  let image=document.querySelector('.brand img');await image.decode();if(this.disposed){disposeTree(rosie.scene);disposeTree(can.scene);return;}
  this.actor=new EscapeCharacter(rosie,can);this.scene.add(this.actor.root);if(this.actor.cap)this.scene.add(this.actor.cap);this.pendingRoots=[];
  this.alley=buildAlley(this.scene,image,innerWidth<700);this.createMist();this.render(0);
 }
 createMist(){
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(72*3),3));geometry.setAttribute('life',new THREE.BufferAttribute(new Float32Array(72),1));
  const material=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{tint:{value:new THREE.Color(0x8ebdff)}},vertexShader:'attribute float life;varying float vLife;void main(){vLife=life;vec4 p=modelViewMatrix*vec4(position,1.0);gl_Position=projectionMatrix*p;gl_PointSize=clamp(110.0/max(1.0,-p.z),2.0,22.0);}',fragmentShader:'uniform vec3 tint;varying float vLife;void main(){float r=length(gl_PointCoord-.5);float a=smoothstep(.5,.05,r)*vLife*.32;gl_FragColor=vec4(tint,a);}'});
  this.mist=new THREE.Points(geometry,material);this.mist.frustumCulled=false;this.scene.add(this.mist);this.nozzle=new THREE.Vector3();
 }
 render(t){
  if(this.disposed||!this.actor)return;this.elapsed=t;this.actor.update(t);this.alley.update(t,this.actor.root);this.moon.castShadow=t<3.06;this.scene.updateMatrixWorld(true);
  this.actor.nozzle.getWorldPosition(this.nozzle);const p=this.mist.geometry.attributes.position,a=this.mist.geometry.attributes.life;
  for(let i=0;i<p.count;i++){const age=(t*2.5+i*.618)%1,spread=age*.24,angle=i*2.399; p.setXYZ(i,this.nozzle.x+Math.cos(angle)*spread,this.nozzle.y+Math.sin(angle)*spread+.12*age,this.nozzle.z-age*.85);a.setX(i,t<3.1?(1-age)*Math.min(1,t*4):0);}p.needsUpdate=a.needsUpdate=true;
  this.director.update(cameraTime(t),this.actor.root,this.camera.aspect);this.renderer.render(this.scene,this.camera);this.sound.tick(t);
  if(t>=8.7&&!this.prepared){this.prepared=true;this.onPrepare();}
 }
 play(){
  if(this.disposed||this.running)return;this.running=true;this.last=performance.now();
  const frame=now=>{this.raf=0;if(!this.running||this.disposed)return;const dt=clamp((now-this.last)/1000,0,.1);this.last=now;this.frameTimes.push(dt*1000);this.elapsed+=dt;this.render(Math.min(this.elapsed,ESCAPE.duration));if(this.elapsed>=ESCAPE.duration){this.running=false;this.onDone();return;}if(this.frameTimes.length===75){const mean=this.frameTimes.reduce((a,b)=>a+b,0)/75;if(mean>65){this.renderer.setPixelRatio(1);this.renderer.shadowMap.enabled=false;}if(mean>95){this.onFailure('slow-device');return;}}this.raf=requestAnimationFrame(frame);};
  this.raf=requestAnimationFrame(frame);
 }
 pause(){this.running=false;cancelAnimationFrame(this.raf);this.raf=0;this.sound.suspend();}
 resume(){this.sound.resume();this.play();}
 logoRect(){const mural=this.alley.mural,w=mural.geometry.parameters.width,h=mural.geometry.parameters.height;const corners=[[-w/2,h/2],[w/2,-h/2]].map(([x,y])=>mural.localToWorld(new THREE.Vector3(x,y,0)).project(this.camera));return{left:(corners[0].x+1)*innerWidth/2,top:(1-corners[0].y)*innerHeight/2,width:(corners[1].x-corners[0].x)*innerWidth/2,height:(corners[0].y-corners[1].y)*innerHeight/2};}
 dispose(){if(this.disposed)return this.disposal;this.pause();this.disposed=true;this.sound.dispose();this.actor?.dispose();for(const root of this.pendingRoots||[])disposeTree(root);this.pendingRoots=[];this.scene.traverse(o=>o.shadow?.map?.dispose());const resources=disposeTree(this.scene);this.scene.clear();this.renderer.renderLists.dispose();this.renderer.dispose();this.renderer.forceContextLoss();this.renderer.domElement.remove();this.disposal={...resources,running:this.running,pending:this.raf,canvases:this.host.querySelectorAll('canvas').length};return this.disposal;}
}
