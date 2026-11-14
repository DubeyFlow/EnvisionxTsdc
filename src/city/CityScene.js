import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { AssetRegistry } from './AssetRegistry.js';
import { Materials } from './Materials.js';
import { buildStreet, buildCar } from './Geometry.js';
import { buildLandmark } from './Landmarks.js';
import { DrivingCamera } from './DrivingCamera.js';
import { DESTINATIONS } from './config.js';
import { buildEnvironment } from './EnvironmentArt.js';
import { bindFieldCar } from './FieldCar.js';
import { batch } from './StaticBatch.js';
import { reducedMotion } from './MotionPreference.js';
import { HQFacade } from './neon/HQFacade.js';
import { NightLighting } from './neon/NightLighting.js';
import { applyNightMaterials } from './neon/NeonMaterials.js';
import { HQStreetscape } from './neon/HQStreetscape.js';
import { HQ_ASSET, HQ_CONTEXT_ASSET, HQ_COLLISION_HEIGHT, HQ_CONTEXT } from './neon/district-config.js';
import { RoadSurface } from './neon/RoadSurface.js';
import { shareTextures } from './neon/SharedTextures.js';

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
      const m = this.materials = new Materials(this.assets), street = new THREE.Group(); applyNightMaterials(m); buildStreet(street, roads, m); buildEnvironment(street,m); batch(street); this.scene.add(street);
      this.landmarks = new Map(); this.optionalModels = [];
      for (const d of DESTINATIONS) {
        const fallback = buildLandmark(d, m);
        // Glazing and thin metal trim receive lighting without extra caster draws.
        fallback.traverse(o=>{if(o.material===m.glass||o.material===m.steel)o.castShadow=false;});
        batch(fallback); this.scene.add(fallback); collision.addBox(d.x, d.z, d.width, d.depth, d.id==='hq'?HQ_COLLISION_HEIGHT:d.height + 3);
        if(d.id==='hq') { this.hq = new HQFacade(d,m); this.hq.root.visible=false;this.scene.add(this.hq.root);this.hqFallback=fallback;this.landmarks.set(d.id,this.hq.root); }
        else this.landmarks.set(d.id, fallback);
        // Slots intentionally null until real optimised assets exist. No probing or speculative requests.
        if (d.model) this.optionalModels.push({ destination: d, fallback });
      }
      collision.addBox(0, 26, 5, 2, 7);
      for (const x of [-13, 13]) collision.addBox(x, 29, 5, 1.2, 1);
      this.car = batchCar(buildCar(m)); this.scene.add(this.car.root); this.assets.own(this.scene);
      this.hqStreet=new HQStreetscape(this.scene,this.hq,m);this.hqStreet.root.visible=false;this.roadSurface=new RoadSurface(this.scene,m);
      this.reduced=reducedMotion();this.doorOpen=0;this.shadowClock=Infinity;
      this.doors=[...this.landmarks].map(([id,root])=>({id,left:root.getObjectByName('DoorLeft'),right:root.getObjectByName('DoorRight')}));
      this.detailLods=[];this.scene.traverse(o=>{if(o.isLOD)this.detailLods.push(o);});
      onProgress('Eight storefronts and the vehicle prepared. Rendering the first frame…');
      this.abort = new AbortController();
      this.renderer.domElement.setAttribute('aria-hidden', 'true'); container.append(this.renderer.domElement);
      this.renderer.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); onLost(); }, { signal: this.abort.signal });
      this.observer = new ResizeObserver(() => this.resize()); this.observer.observe(container); this.resize();
      // The hero shell streams during the existing intro, without delaying Skip.
      this.heroStatus='loading';this.hqPromise=this.loadHQ();
    } catch (error) { this.dispose(); throw error; }
  }
  highlight(id) {
    if (id === this.highlighted) return; this.highlighted = id;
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
    this.hq.broadcast.setQuality(quality);
    this.roadSurface.setQuality(quality);void this.configureEffects();
    this.shadowLODClock=Infinity;
  }
  setMotion(reduced){this.reduced=reduced;this.rig.reduced=reduced;if(reduced&&this.rig.cinematic)this.rig.cinematic.duration=0;}
  async loadHQ() {
    const model=await this.assets.model(HQ_ASSET);if(this.disposed)return;
    if(!model){this.heroStatus='fallback';return;}
    try {this.hq.install(model);this.hqStreet.installContext(model,HQ_CONTEXT.slice(0,1));this.hq.root.visible=true;this.hqStreet.root.visible=true;this.assets.releaseGeometry(this.hqFallback);this.hqFallback=null;this.heroStatus='ready';this.renderer.shadowMap.needsUpdate=true;this.contextPromise=this.loadHQContext(model);}
    catch(error){this.heroStatus='fallback';console.warn('[City] HQ asset alignment unavailable; previous facade retained.',error);}
  }
  async loadHQContext(reference){const model=await this.assets.model(HQ_CONTEXT_ASSET);if(!model||this.disposed)return;this.sharedContextTextures=shareTextures(reference,model);model.traverse(o=>{for(const m of[].concat(o.material||[]))if(/FakeInterior/.test(m.name)){m.emissive.set('#f4c089');m.emissiveMap=m.map;m.emissiveIntensity=.42;}});this.hqStreet.installContext(model,HQ_CONTEXT.slice(1));}
  loadOptionalAssets() {
    if (this.optionalPromise) return this.optionalPromise;
    this.optionalPromise = (async () => {
      const vehicle=await this.assets.model('assets/models/envision/field-car-optimized.glb');
      if(vehicle&&!this.disposed){
        try {const replacement=batchCar(bindFieldCar(vehicle,this.materials)),previous=this.car;this.scene.add(replacement.root);this.assets.releaseGeometry(previous.root);this.car=replacement;this.vehicleAsset='field-car-optimized.glb';}
        catch(error){console.warn('[City] Vehicle rig unavailable; authored fallback retained.',error);}
      }
      for (const { destination, fallback } of this.optionalModels) {
        if (this.disposed) return;
        const model = await this.assets.model(destination.model);
        if (model && !this.disposed) { const visual = model.clone(true); visual.position.copy(fallback.position); visual.rotation.copy(fallback.rotation); fallback.visible = false; this.scene.add(visual); }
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
    this.hq.update(this.environmentTime,this.reduced,this.highlighted==='hq',this.camera.position.distanceTo(this.hq.root.position)<95);this.lighting.update(this.environmentTime,this.reduced);
    this.rig.update(pose, dt, overview);
    this.shadowLODClock=(this.shadowLODClock||0)+dt;
    if(this.shadowLODClock>.5){this.shadowLODClock=0;let changed=false;
      for(const root of this.landmarks.values()){const distance=Math.hypot(root.position.x-pose.x,root.position.z-pose.z),enabled=this.quality?.level==='high'||this.quality?.level==='medium'&&distance<85;
        root.traverse(o=>{if(!o.isMesh)return;if(o.userData.nightCaster===undefined)o.userData.nightCaster=o.castShadow;const next=o.userData.nightCaster&&enabled;if(o.castShadow!==next){o.castShadow=next;changed=true;}});
      }if(changed)this.renderer.shadowMap.needsUpdate=true;
    }
    const nearEye = Math.hypot(this.camera.position.x - pose.x, this.camera.position.z - pose.z) < 2.2;
    this.car.update(pose, this.rig.firstPerson && !overview && ((!this.rig.cinematic && !this.rig.scripted) || nearEye), dt);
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
    this.effects?.dispose();this.effects=null;this.assets.dispose(); this.environment?.dispose(); this.renderer?.dispose(); this.renderer?.domElement.remove();
  }
}
