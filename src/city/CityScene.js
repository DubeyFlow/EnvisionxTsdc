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
      this.renderer.outputColorSpace = THREE.SRGBColorSpace; this.renderer.toneMapping = THREE.ACESFilmicToneMapping; this.renderer.toneMappingExposure = 1.18;
      this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.scene = this.assets.own(new THREE.Scene()); this.scene.background = new THREE.Color('#d4dfdc'); this.scene.fog = new THREE.Fog('#d4dfdc', 110, 230);
      this.scene.add(new THREE.HemisphereLight('#edf4f4', '#8e957e', 1.75));
      const sun = this.sun = new THREE.DirectionalLight('#fff0d3', 3.1); sun.position.set(-80, 110, 65); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
      Object.assign(sun.shadow.camera, { left: -120, right: 120, top: 120, bottom: -120, near: 1, far: 320 }); sun.shadow.normalBias = .12; sun.shadow.bias = -.00015; this.scene.add(sun);
      // A tiny generated studio environment supplies soft paint/glass reflections.
      // It adds no lights, cube-camera loops, external HDR downloads or bloom.
      const pmrem=new THREE.PMREMGenerator(this.renderer),room=new RoomEnvironment();
      this.environment=pmrem.fromScene(room,.025, .1,100);this.scene.environment=this.environment.texture;this.scene.environmentIntensity=.3;room.dispose();pmrem.dispose();
      this.renderer.info.autoReset=false;
      this.camera = new THREE.PerspectiveCamera(50, 1, .08, 500);
      this.rig = new DrivingCamera(this.camera, reducedMotion(), collision);
      onProgress('Lighting and camera prepared. Building the connected street…');
      const m = this.materials = new Materials(this.assets), street = new THREE.Group(); buildStreet(street, roads, m); buildEnvironment(street,m); batch(street); this.scene.add(street);
      this.landmarks = new Map(); this.optionalModels = [];
      for (const d of DESTINATIONS) {
        const fallback = buildLandmark(d, m);
        // Glazing and thin metal trim receive lighting without extra caster draws.
        fallback.traverse(o=>{if(o.material===m.glass||o.material===m.steel)o.castShadow=false;});
        batch(fallback); this.scene.add(fallback); collision.addBox(d.x, d.z, d.width, d.depth, d.height + 3);
        this.landmarks.set(d.id, fallback);
        // Slots intentionally null until real optimised assets exist. No probing or speculative requests.
        if (d.model) this.optionalModels.push({ destination: d, fallback });
      }
      collision.addBox(0, 26, 5, 2, 7);
      for (const x of [-13, 13]) collision.addBox(x, 29, 5, 1.2, 1);
      this.car = batchCar(buildCar(m)); this.scene.add(this.car.root); this.assets.own(this.scene);
      this.reduced=reducedMotion();this.doorOpen=0;this.shadowClock=Infinity;
      this.doors=[...this.landmarks].map(([id,root])=>({id,left:root.getObjectByName('DoorLeft'),right:root.getObjectByName('DoorRight')}));
      this.detailLods=[];this.scene.traverse(o=>{if(o.isLOD)this.detailLods.push(o);});
      onProgress('Eight storefronts and the vehicle prepared. Rendering the first frame…');
      this.abort = new AbortController();
      this.renderer.domElement.setAttribute('aria-hidden', 'true'); container.append(this.renderer.domElement);
      this.renderer.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); onLost(); }, { signal: this.abort.signal });
      this.observer = new ResizeObserver(() => this.resize()); this.observer.observe(container); this.resize();
    } catch (error) { this.dispose(); throw error; }
  }
  highlight(id) {
    if (id === this.highlighted) return; this.highlighted = id;
    for (const [storeId, root] of this.landmarks) root.traverse(o => {
      if (o.material?.isMeshBasicMaterial && o.material.map) o.material.color.set(storeId === id ? '#fff3b7' : '#ffffff');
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
  }
  setMotion(reduced){this.reduced=reduced;this.rig.reduced=reduced;if(reduced&&this.rig.cinematic)this.rig.cinematic.duration=0;}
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
  resize() { if (this.disposed) return; const w = this.container.clientWidth, h = this.container.clientHeight; this.renderer.setSize(w, h, false); this.camera.aspect = w / Math.max(h, 1); this.camera.updateProjectionMatrix(); }
  render(pose, dt, overview) {
    if (this.disposed) return;
    this.rig.update(pose, dt, overview);
    const nearEye = Math.hypot(this.camera.position.x - pose.x, this.camera.position.z - pose.z) < 2.2;
    this.car.update(pose, this.rig.firstPerson && !overview && ((!this.rig.cinematic && !this.rig.scripted) || nearEye), dt);
    const entering=this.storeState==='STORE_TRANSITION'||this.storeState==='STORE_PAGE';
    this.doorOpen+=(Number(entering)-this.doorOpen)*(this.reduced?1:1-Math.exp(-dt*7));
    for(const {id,left,right}of this.doors){const amount=id===this.activeStore?this.doorOpen:0;if(left)left.position.x=-1.06-amount*1.9;if(right)right.position.x=1.06+amount*1.9;}
    this.shadowClock+=dt;if(this.quality?.shadowHz&&this.shadowClock>=1/this.quality.shadowHz){this.renderer.shadowMap.needsUpdate=true;this.shadowClock=0;}
    const started=performance.now();this.renderer.info.reset();this.renderer.render(this.scene, this.camera);this.cpuRenderMs=performance.now()-started;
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
    this.assets.dispose(); this.environment?.dispose(); this.renderer?.dispose(); this.renderer?.domElement.remove();
  }
}
