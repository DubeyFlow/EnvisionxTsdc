import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { AssetRegistry } from './AssetRegistry.js';
import { Materials } from './Materials.js';
import { buildCar } from './Geometry.js';
import { DrivingCamera } from './DrivingCamera.js';
import { DESTINATIONS } from './config.js';
import { bindFieldCar } from './FieldCar.js';
import { bindSupercar, SUPERCAR_ASSET } from './SupercarRig.js';
import { batch } from './StaticBatch.js';
import { reducedMotion } from './MotionPreference.js';
import { NightLighting } from './neon/NightLighting.js';
import { applyNightMaterials } from './neon/NeonMaterials.js';
import { BillboardManager } from './billboards/BillboardManager.js';
import { CyberDistrict } from './neon/CyberDistrict.js';
import { NPCManager } from './npc/NPCManager.js';
import { PedestrianNetwork } from './npc/PedestrianNetwork.js';
import {DenseEntrance} from './neon/DenseEntrance.js';
import {BUILDING_CORES} from './neon/DenseLayout.js';
import {denseStreetFittings} from './neon/DenseStreetFittings.js';

function batchCar(car){
  for(const name of ['Body','Cockpit','Wheel_FL','Wheel_FR','Wheel_RL','Wheel_RR']){const part=car.root.getObjectByName(name);if(part)batch(part);}
  return car;
}

export class CityScene {
  constructor(container, roads, collision, onLost, { onProgress = () => {} } = {}) {
    this.assets = new AssetRegistry(); this.container = container; this.disposed = false;
    try {
      this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      this.renderer.setPixelRatio(1);
      this.assets.configure(this.renderer);
      this.renderer.outputColorSpace = THREE.SRGBColorSpace; this.renderer.toneMapping = THREE.ACESFilmicToneMapping; this.renderer.toneMappingExposure = 1.05;
      this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.scene = this.assets.own(new THREE.Scene());
      this.lighting = new NightLighting(this.scene, DESTINATIONS.find(d=>d.id==='hq')); this.sun = this.lighting.moon;
      // A tiny generated studio environment supplies soft paint/glass reflections.
      // It adds no lights, cube-camera loops, external HDR downloads or bloom.
      const pmrem=new THREE.PMREMGenerator(this.renderer),room=new RoomEnvironment();
      let panel=0;room.traverse(o=>{if(o.material?.isMeshBasicMaterial)o.material.color.set(['#327c9c','#7c3c67','#c58c52'][panel++%3]);else if(o.material?.color)o.material.color.set('#364b66');});
      this.environment=pmrem.fromScene(room,.025, .1,100);this.scene.environment=this.environment.texture;this.scene.environmentIntensity=.35;room.dispose();pmrem.dispose();
      this.renderer.info.autoReset=false;
      this.camera = new THREE.PerspectiveCamera(50, 1, .08, 500);
      this.rig = new DrivingCamera(this.camera, reducedMotion(), collision);
      onProgress('Lighting and camera prepared. Building the connected street…');
      const m=this.materials=new Materials(this.assets);applyNightMaterials(m);
      this.billboards=new BillboardManager();this.cyberDistrict=new CyberDistrict(this.scene,this.assets);
      this.landmarks=new Map();this.facades=new Map();
      for(const d of DESTINATIONS){const facade=new DenseEntrance(d,m,this.billboards);if(d.id==='hq')this.hq=facade;const root=facade.root;root.userData.front=d.front;root.userData.depth=5;root.userData.artStatus=d.artStatus;this.scene.add(root);this.landmarks.set(d.id,root);this.facades.set(d.id,facade);}
      for(const b of BUILDING_CORES)collision.addBox(b.x,b.z,b.width,b.depth,b.height,0,b);
      denseStreetFittings(this.scene,collision,m);
      this.car=batchCar(buildCar(m));this.scene.add(this.car.root);this.assets.own(this.scene);
      this.reduced=reducedMotion();this.doorOpen=0;this.shadowClock=Infinity;
      this.doors=[...this.landmarks].map(([id,root])=>({id,left:root.getObjectByName('DoorLeft'),right:root.getObjectByName('DoorRight')}));
      this.detailLods=[];this.scene.traverse(o=>{if(o.isLOD)this.detailLods.push(o);});
      onProgress('Eight storefronts and the vehicle prepared. Rendering the first frame…');
      this.abort = new AbortController();
      this.renderer.domElement.setAttribute('aria-hidden', 'true'); container.append(this.renderer.domElement);
      this.renderer.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); onLost(); }, { signal: this.abort.signal });
      this.observer = new ResizeObserver(() => this.resize()); this.observer.observe(container); this.resize();
      // One shared district streams once during the intro; Skip remains immediate.
      this.pedestrians=new PedestrianNetwork(roads,collision);this.npcs=new NPCManager(this.scene,this.assets,{network:this.pedestrians});this.npcs.setReduced(this.reduced);this.heroStatus=this.cityStatus='loading';this.cityPromise=this.loadCity();this.hqPromise=this.cityPromise;this.npcPromise=this.cityPromise.then(()=>{if(!this.disposed)return this.npcs.load();});
      if(new URLSearchParams(location.search).get('debug')==='collision')void import('./CollisionDebug.js').then(({CollisionDebug})=>{if(!this.disposed)this.collisionDebug=new CollisionDebug(this.scene,roads,collision,this.npcs,this.assets);});
    } catch (error) { this.dispose(); throw error; }
  }
  highlight(id) {
    if (id === this.highlighted) return; this.highlighted = id;
    for(const[storeId,record]of this.billboards.records)record.material.emissiveIntensity=storeId===id?1.22:1.05;
    for (const [storeId, root] of this.landmarks) root.traverse(o => {
      if (o.material?.isMeshBasicMaterial && o.material.map && !o.material.userData.environmentGraphic) o.material.color.set(storeId === id ? '#fff3b7' : '#ffffff');
      if(o.name==='ThresholdStripe')o.material.emissiveIntensity=storeId===id?.35:0;
    });
  }
  interaction(id,state) {this.activeStore=id;this.storeState=state;}
  setQuality(quality){
    if(this.disposed)return;this.quality=quality;
    if(this.renderer.getPixelRatio()!==quality.dpr)this.renderer.setPixelRatio(quality.dpr);
    const enabled=quality.shadowSize>0;
    if(enabled!==this.renderer.shadowMap.enabled){this.renderer.shadowMap.enabled=enabled;this.scene.traverse(o=>{for(const material of [].concat(o.material||[]))material.needsUpdate=true;});}
    if(quality.shadowSize&&this.sun.shadow.mapSize.x!==quality.shadowSize){this.sun.shadow.map?.dispose();this.sun.shadow.map=null;this.sun.shadow.mapSize.set(quality.shadowSize,quality.shadowSize);}
    if(!enabled&&this.sun.shadow.map){this.sun.shadow.map.dispose();this.sun.shadow.map=null;}
    this.renderer.shadowMap.autoUpdate=false;this.renderer.shadowMap.needsUpdate=enabled;this.shadowClock=Infinity;
    for(const lod of this.detailLods)lod.levels[1].distance=quality.detailDistance;
    this.materials.setQuality(quality);this.resize();
    this.lighting.setQuality(quality);
    this.hq.broadcast?.setQuality(quality);this.billboards.setQuality(quality);
    this.roadSurface?.setQuality(quality);void this.configureEffects();
    this.shadowLODClock=Infinity;
    this.npcs?.setQuality(quality);
    this.car?.setQuality?.(quality);
    this.cyberDistrict?.setQuality(quality);
  }
  setMotion(reduced){this.reduced=reduced;this.rig.reduced=reduced;this.billboards.setReduced(reduced);this.npcs?.setReduced(reduced);if(reduced&&this.rig.cinematic)this.rig.cinematic.duration=0;}
  suspendMedia(value){this.billboards?.suspend(value);this.npcs?.suspend(value);}
  async loadCity(){
    try{const ready=await this.cyberDistrict.load();if(this.disposed)return;this.cityStatus=ready?'ready':'asset-unavailable';this.heroStatus=ready?'ready':'fallback';this.renderer.shadowMap.needsUpdate=true;}
    catch(error){if(!this.disposed){this.cityStatus='asset-unavailable';this.heroStatus='fallback';console.warn('[City] Supplied district unavailable; content remains accessible.',error);}}
  }
  loadOptionalAssets() {
    if (this.optionalPromise) return this.optionalPromise;
    this.optionalPromise = (async () => {
      const sports=await this.assets.model(SUPERCAR_ASSET);
      if(sports&&!this.disposed){try{const replacement=bindSupercar(sports,this.assets),previous=this.car;this.scene.add(replacement.root);this.assets.releaseGeometry(previous.root);this.car=replacement;this.rig.setVehicleView(replacement.view);replacement.setQuality(this.quality||{level:'medium'});this.vehicleAsset='supercar.glb';document.querySelector('#vehicle-credit')?.removeAttribute('hidden');return;}catch(error){console.warn('[City] Supplied car rig unavailable; Field Car retained.',error);}}
      const vehicle=await this.assets.model('assets/models/envision/field-car-optimized.glb');
      if(vehicle&&!this.disposed){
        try {const replacement=batchCar(bindFieldCar(vehicle,this.materials)),previous=this.car;this.scene.add(replacement.root);this.assets.releaseGeometry(previous.root);this.car=replacement;this.vehicleAsset='field-car-optimized.glb';}
        catch(error){console.warn('[City] Vehicle rig unavailable; authored fallback retained.',error);}
      }
    })(); return this.optionalPromise;
  }
  async configureEffects(){
    if(this.disposed)return;
    if(this.quality?.level!=='high'){this.effects?.dispose();this.effects=null;return;}
    try {this.effectsModule??=import('./neon/NightEffects.js');const {NightEffects}=await this.effectsModule;if(this.disposed||this.quality?.level!=='high'||this.effects)return;this.effects=new NightEffects(this.renderer,this.scene,this.camera);this.resize();}
    catch(error){if(!this.disposed)console.warn('[City] Bloom unavailable; direct night render retained.',error);}
  }
  resize() { if (this.disposed) return; const w = this.container.clientWidth, h = this.container.clientHeight; this.renderer.setSize(w, h, false); this.camera.aspect = w / Math.max(h, 1); this.camera.updateProjectionMatrix();this.effects?.resize(w,h,this.renderer.getPixelRatio()); }
  render(pose, dt, overview) {
    if (this.disposed) return;
    this.environmentTime=((this.environmentTime||0)+Math.max(0,dt))%600;
    for(const[id,facade]of this.facades)facade.update(this.environmentTime,this.reduced,this.highlighted===id);
    this.rig.update(pose, dt, overview);
    this.lighting.update(this.environmentTime,this.reduced,this.camera,this.landmarks);this.architecture?.update(this.camera,pose,this.quality,dt);this.billboards.update(this.camera,dt);
    this.npcs?.update(dt,this.camera,pose);
    this.cyberDistrict?.update(this.camera);
    this.shadowLODClock=(this.shadowLODClock||0)+dt;
    if(this.shadowLODClock>.1){this.shadowLODClock=0;let changed=false;

      for(const root of this.landmarks.values()){const distance=Math.hypot(root.position.x-pose.x,root.position.z-pose.z),enabled=this.quality?.level==='high'&&distance<60||this.quality?.level==='medium'&&distance<42;
        const detailDistance=root.position.distanceTo(this.camera.position),range=this.quality?.level==='high'?90:this.quality?.level==='medium'?65:50;if(detailDistance>range+5)root.userData.entryDetail=false;else if(detailDistance<range-5)root.userData.entryDetail=true;const entry=root.getObjectByName('EntranceDoors');if(entry)entry.visible=root.userData.entryDetail!==false;
        root.traverse(o=>{if(!o.isMesh)return;if(o.name==='ThresholdStripe')o.visible=root.userData.entryDetail!==false;if(o.userData.nightCaster===undefined)o.userData.nightCaster=o.castShadow;const next=o.userData.nightCaster&&enabled;if(o.castShadow!==next){o.castShadow=next;changed=true;}});
      }if(changed)this.renderer.shadowMap.needsUpdate=true;
    }
    const nearEye = Math.hypot(this.camera.position.x - pose.x, this.camera.position.z - pose.z) < 2.2;
    this.car.update(pose, this.rig.firstPerson && !overview && ((!this.rig.cinematic && !this.rig.scripted) || nearEye), dt);
    this.collisionDebug?.update(pose);
    const entering=this.storeState==='STORE_TRANSITION'||this.storeState==='STORE_PAGE';
    this.doorOpen+=(Number(entering)-this.doorOpen)*(this.reduced?1:1-Math.exp(-dt*7));
    for(const {id,left,right}of this.doors){const amount=id===this.activeStore?this.doorOpen:0;if(left)left.position.x=-1.06-amount*1.9;if(right)right.position.x=1.06+amount*1.9;}
    this.shadowClock+=dt;if(this.quality?.shadowHz&&this.shadowClock>=1/this.quality.shadowHz){this.renderer.shadowMap.needsUpdate=true;this.shadowClock=0;}
    const started=performance.now();this.renderer.info.reset();if(this.effects)this.effects.render();else this.renderer.render(this.scene, this.camera);this.cpuRenderMs=performance.now()-started;
  }
  stats(){
    const textures=new Set(),geometries=new Set();let instances=0,instanceBytes=0;
    this.scene.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.isInstancedMesh){instances+=o.count;instanceBytes+=o.instanceMatrix.array.byteLength;}for(const mat of [].concat(o.material||[]))for(const v of Object.values(mat))if(v?.isTexture)textures.add(v);});textures.add(this.scene.environment);
    let textureBytes=0,geometryBytes=instanceBytes;for(const texture of textures){if(!texture)continue;if(texture.isCompressedTexture)textureBytes+=texture.mipmaps.reduce((n,m)=>n+m.data.byteLength,0);else{const image=texture.image;if(image?.width&&image?.height)textureBytes+=image.width*image.height*(texture.type===THREE.HalfFloatType?8:texture.type===THREE.FloatType?16:4)*(texture.generateMipmaps?4/3:1);}}
    for(const geometry of geometries){for(const a of Object.values(geometry.attributes))geometryBytes+=a.array.byteLength;geometryBytes+=geometry.index?.array.byteLength||0;}
    return {drawCallsIncludingShadows:this.renderer.info.render.calls,trianglesIncludingShadows:this.renderer.info.render.triangles,cpuRenderMs:this.cpuRenderMs,geometryBuffersBytes:geometryBytes,estimatedTextureBytes:Math.round(textureBytes),instances,detailLods:this.detailLods.length,gpuResources:{...this.renderer.info.memory},dpr:this.renderer.getPixelRatio(),shadows:this.renderer.shadowMap.enabled,shadowSize:this.sun.shadow.map?.width||0};
  }
  dispose() {
    if (this.disposed) return; this.disposed = true; this.abort?.abort(); this.observer?.disconnect();
    this.scene?.traverse(o => { if (o.isLight) o.shadow?.dispose?.(); });
    this.effects?.dispose();this.effects=null;this.cyberDistrict?.dispose();this.collisionDebug?.dispose();this.npcs?.dispose();this.billboards?.dispose();this.assets.dispose(); this.environment?.dispose(); this.renderer?.dispose(); this.renderer?.domElement.remove();
  }
}
