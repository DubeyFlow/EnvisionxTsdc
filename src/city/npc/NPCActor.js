import * as THREE from 'three';
import {clone} from 'three/addons/utils/SkeletonUtils.js';

export const NPC_STATES=Object.freeze({IDLE:'IDLE',WALK:'WALK',INTERACT:'INTERACT',WAVE:'WAVE',REACT:'REACT'});
export const REQUIRED_CLIPS=['Walk','Idle','Idle_Neutral','Interact','Wave'];
export function clothingMaterial(source,color){
  const material=source.clone(),uniform={value:new THREE.Color(color||'#ffffff')};
  material.onBeforeCompile=shader=>{
    shader.uniforms.uGarmentTint=uniform;
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nattribute float _garment_mask;\nvarying float vGarmentMask;').replace('#include <color_vertex>','#include <color_vertex>\nvGarmentMask=_garment_mask;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 uGarmentTint;\nvarying float vGarmentMask;').replace('#include <color_fragment>','#include <color_fragment>\nfloat garmentShade=clamp(dot(diffuseColor.rgb,vec3(0.2126,0.7152,0.0722))*2.0,0.24,0.8);\ndiffuseColor.rgb=mix(diffuseColor.rgb,uGarmentTint*garmentShade,vGarmentMask);');
  };material.customProgramCacheKey=()=> 'envision-npc-garment-v1';material.roughness=.83;material.envMapIntensity=.3;return material;
}

export class NPCActor {
  constructor(definition,prototype,metadata,material){
    this.id=definition.id;this.definition=definition;this.metadata=metadata;this.root=new THREE.Group();this.root.name='npc:'+this.id;this.model=clone(prototype);this.root.add(this.model);
    this.scale=(definition.height||1.8)/metadata.bodyHeight;this.model.scale.multiplyScalar(this.scale);this.root.position.set(definition.x,definition.y??.145,definition.z);this.root.rotation.y=definition.yaw||0;
    this.meshes=[];this.skeletons=new Set();this.model.traverse(o=>{if(o.isSkinnedMesh){o.material=material;o.frustumCulled=false;o.castShadow=false;o.receiveShadow=true;this.meshes.push(o);this.skeletons.add(o.skeleton);}});
    this.mixer=new THREE.AnimationMixer(this.model);this.actions=new Map();for(const clip of prototype.animations)this.actions.set(clip.name,this.mixer.clipAction(clip));
    for(const name of REQUIRED_CLIPS)if(!this.actions.has(name))throw Error('NPC clip unavailable: '+name);
    this.behaviorState=NPC_STATES.IDLE;this.currentWaypoint=null;this.destinationWaypoint=null;this.movementSpeed=0;this.personalSpaceRadius=.32;this.activityTimer=.3+(definition.seed||.5)*2;this.visibilityState=false;this.lod={tier:'culled',poseHz:0};this.poseAccumulator=0;this.poseUpdates=0;this.animationPhase=(definition.seed||.5)*1.6;this.enabled=true;this.heading=definition.yaw||0;this.previous={x:definition.x,z:definition.z,yaw:this.heading};this.position={x:definition.x,z:definition.z};
    this.play('Idle_Neutral',NPC_STATES.IDLE,0);this.action.time=this.animationPhase%this.action.getClip().duration;this.mixer.update(0);
  }
  play(name,state=NPC_STATES.IDLE,fade=.22){
    const next=this.actions.get(name);if(!next)throw Error('Unsupported NPC clip '+name);if(this.action===next){this.behaviorState=state;return;}
    const old=this.action;next.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).play();next.time=this.animationPhase%next.getClip().duration;if(old&&fade>0)next.crossFadeFrom(old,fade,false);else old?.stop();this.action=next;this.clipName=name;this.behaviorState=state;
    this.groundTarget=(this.metadata.groundOffsets[name]||0)*this.scale;
  }
  preview(name,seconds=3){this.previewRemaining=seconds;this.play(name,name==='Walk'?NPC_STATES.WALK:name==='Wave'?NPC_STATES.WAVE:name==='Interact'?NPC_STATES.INTERACT:NPC_STATES.IDLE);}
  animate(dt,poseHz){
    if(this.disposed||!this.enabled)return;
    this.animationPhase+=dt*(this.clipName==='Walk'&&!this.previewRemaining?Math.max(.05,this.movementSpeed)/(this.metadata.walkMetresPerSecond*this.scale):1);
    this.model.position.y+=(this.groundTarget-this.model.position.y)*(1-Math.exp(-dt*12));this.poseAccumulator+=dt;
    if(poseHz<=0){this.poseAccumulator=0;return;}
    if(this.poseAccumulator+1e-6<1/poseHz)return;const elapsed=Math.min(.15,this.poseAccumulator);this.poseAccumulator=0;
    this.action.setEffectiveTimeScale(this.clipName==='Walk'&&!this.previewRemaining?Math.max(.05,this.movementSpeed)/(this.metadata.walkMetresPerSecond*this.scale):1);this.mixer.update(elapsed);this.poseUpdates++;
    if(this.previewRemaining>0){this.previewRemaining-=elapsed;if(this.previewRemaining<=0)this.play('Idle_Neutral');}
  }
  setVisible(value){if(value&&!this.visibilityState){this.action.time=this.animationPhase%this.action.getClip().duration;this.mixer.update(0);}this.visibilityState=value;this.root.visible=value;}
  setShadow(value){for(const mesh of this.meshes)mesh.castShadow=value;}
  snapshot(){return{id:this.id,model:this.definition.model,state:this.behaviorState,clip:this.clipName,position:{...this.position},yaw:this.heading,currentWaypoint:this.currentWaypoint,destinationWaypoint:this.destinationWaypoint,speed:this.movementSpeed,activityTimer:this.activityTimer,visible:this.visibilityState,lod:{...this.lod},poseUpdates:this.poseUpdates,animationTime:this.action.time,skinCount:this.meshes.length,joints:[...this.skeletons][0]?.bones.length||0};}
  dispose(){if(this.disposed)return;this.disposed=true;this.mixer.stopAllAction();this.mixer.uncacheRoot(this.model);for(const skeleton of this.skeletons)skeleton.dispose();this.root.removeFromParent();}
}
