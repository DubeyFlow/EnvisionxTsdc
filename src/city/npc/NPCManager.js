import * as THREE from 'three';
import {NPCActor,clothingMaterial,REQUIRED_CLIPS} from './NPCActor.js';
import {NPC_POPULATION} from './PedestrianData.js';
import {PedestrianMotion} from './PedestrianMotion.js';

// One city-owned manager. No renderer, animation frame, listener or audio owner.
export class NPCManager {
  constructor(scene,assets,{network=null}={}){
    this.assets=assets;this.root=new THREE.Group();this.root.name='Pedestrians';scene.add(this.root);this.actors=[];this.prototypes=new Map();this.materials=new Map();this.status='pending';this.suspended=false;this.reduced=false;this.quality='high';this.frustum=new THREE.Frustum();this.matrix=new THREE.Matrix4();this.sphere=new THREE.Sphere(new THREE.Vector3(),1.45);this.clock=0;
    this.network=network;this.motion=network?new PedestrianMotion(network):null;this.accumulator=0;
  }
  load(){
    if(this.loadPromise)return this.loadPromise;
    this.loadPromise=(async()=>{this.status='loading';try{
      const response=await fetch(new URL('assets/models/npcs/manifest.json',document.baseURI),{signal:this.assets.abort.signal});if(!response.ok)throw Error('NPC manifest HTTP '+response.status);const entries=await response.json();
      for(const metadata of entries){if(this.disposed)return;const source=await this.assets.model(metadata.src);if(this.disposed)return;if(!source)continue;
        if(REQUIRED_CLIPS.some(name=>!source.animations?.some(c=>c.name===name))){console.warn('[NPC] Required verified clip missing; character omitted.',metadata.id);continue;}
        let skin=null;source.traverse(o=>{if(o.isSkinnedMesh)skin=o;});if(!skin||!skin.geometry.attributes._garment_mask)throw Error('NPC production skin/mask unavailable');this.prototypes.set(metadata.id,{source,metadata,material:skin.material});
      }
      if(this.disposed)return;
      const issues=this.network?.validate()||[];if(issues.length)throw Error('Unsafe pedestrian route: '+JSON.stringify(issues[0]));
      this.setPopulation(NPC_POPULATION);this.status=this.prototypes.size===2?'ready':'partial';
    }catch(error){if(!this.disposed){this.status='unavailable';console.warn('[NPC] Population unavailable; city remains usable.',error);}}})();return this.loadPromise;
  }
  setPopulation(definitions){
    for(const actor of this.actors)actor.dispose();this.actors=[];
    for(const definition of definitions){const entry=this.prototypes.get(definition.model);if(!entry)continue;const node=this.network?.nodes.get(definition.startNode),data=node?{...definition,x:node.x,z:node.z,y:node.y}:definition;if(!Number.isFinite(data.x)||!Number.isFinite(data.z))continue;const key=definition.model+'|'+definition.tint;if(!this.materials.has(key))this.materials.set(key,clothingMaterial(entry.material,definition.tint));const actor=new NPCActor(data,entry.source,entry.metadata,this.materials.get(key));this.motion?.attach(actor);this.actors.push(actor);this.root.add(actor.root);}this.applyDensity();
  }
  applyDensity(){const cap=this.quality==='low'?8:this.quality==='medium'?12:16;for(const[index,actor]of this.actors.entries()){actor.requested=index<cap;if(!actor.requested){actor.enabled=false;actor.setVisible(false);}else if(!actor.enabled&&this.actors.every(other=>!other.enabled||Math.hypot(other.position.x-actor.position.x,other.position.z-actor.position.z)>.8)){actor.enabled=true;}}}
  setQuality(quality){this.quality=quality.level;this.applyDensity();}
  setReduced(value){this.reduced=value;this.root.visible=!value;if(value)for(const actor of this.actors){actor.setVisible(false);actor.setShadow(false);}}
  suspend(value){this.suspended=value;this.accumulator=0;for(const actor of this.actors)actor.poseAccumulator=0;}
  previewClip(id,name,seconds=3){this.actors.find(a=>a.id===id)?.preview(name,seconds);}
  update(dt,camera,car){
    if(this.disposed||this.suspended||this.reduced)return;this.clock+=dt;this.applyDensity();this.accumulator+=Math.min(.12,dt);while(this.accumulator>=1/30){this.motion?.step(this.actors,1/30,car);this.accumulator-=1/30;}const alpha=this.accumulator*30;
    camera.updateMatrixWorld();this.matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);this.frustum.setFromProjectionMatrix(this.matrix);
    const nearby=[];for(const actor of this.actors){const p=actor.previous;actor.root.position.x=p.x+(actor.position.x-p.x)*alpha;actor.root.position.z=p.z+(actor.position.z-p.z)*alpha;const delta=Math.atan2(Math.sin(actor.heading-p.yaw),Math.cos(actor.heading-p.yaw));actor.root.rotation.y=p.yaw+delta*alpha;const distance=camera.position.distanceTo(actor.root.position);this.sphere.center.copy(actor.root.position);this.sphere.center.y+=.9;const visible=actor.enabled&&distance<(this.quality==='low'?50:this.quality==='medium'?70:85)&&this.frustum.intersectsSphere(this.sphere);actor.setVisible(visible);const poseHz=!visible?0:distance<25?(this.quality==='low'?15:this.quality==='medium'?20:30):distance<45?15:8;actor.lod={tier:!visible?'culled':distance<25?'near':distance<45?'mid':'far',poseHz};if(actor.enabled)actor.animate(dt,poseHz);actor.setShadow(false);if(visible&&distance<20)nearby.push({actor,distance});}
    if(this.quality==='high')for(const {actor}of nearby.sort((a,b)=>a.distance-b.distance).slice(0,2))actor.setShadow(true);
  }
  snapshot(){return{status:this.status,population:this.actors.length,enabled:this.actors.filter(a=>a.enabled).length,visible:this.actors.filter(a=>a.visibilityState).length,suspended:this.suspended,reduced:this.reduced,mixers:this.actors.length,clock:this.clock,simulationSteps:this.motion?.steps||0,actors:this.actors.map(a=>({...a.snapshot(),enabled:a.enabled,arrivals:a.arrivals||0,travelled:a.travelled||0,blockedReason:a.blockedReason,blockedSeconds:a.blockedSeconds||0}))};}
  dispose(){if(this.disposed)return;this.disposed=true;for(const actor of this.actors)actor.dispose();for(const material of this.materials.values())material.dispose();this.actors=[];this.prototypes.clear();this.materials.clear();this.root.removeFromParent();}
}
