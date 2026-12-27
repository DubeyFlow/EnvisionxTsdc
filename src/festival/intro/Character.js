import * as THREE from 'three';
import {smooth,clamp} from './config.js';
const Y=new THREE.Vector3(0,1,0);
/** Rosie keeps her genuine skin, bind matrices and authored Armature clip. */
export class EscapeCharacter {
 constructor(gltf,canGltf){
  this.root=new THREE.Group();this.body=new THREE.Group();this.orientation=new THREE.Group();this.root.add(this.body);this.body.add(this.orientation);this.orientation.rotation.y=-Math.PI/2;
  this.model=gltf.scene;this.meshes=[];this.bones=[];this.model.traverse(o=>{if(o.isSkinnedMesh){this.meshes.push(o);o.castShadow=o.receiveShadow=true;o.frustumCulled=false;}if(o.isBone)this.bones.push(o);});
  if(!this.meshes.length)throw Error('Rosie has no usable skin');
  this.model.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(this.model,true),center=box.getCenter(new THREE.Vector3());this.scale=2.5/(box.max.y-box.min.y);
  this.model.scale.multiplyScalar(this.scale);this.model.position.add(new THREE.Vector3(-center.x*this.scale,-box.min.y*this.scale,-center.z*this.scale));this.orientation.add(this.model);
  this.base=this.bones.map(b=>b.quaternion.clone());this.mixer=new THREE.AnimationMixer(this.model);
  this.runClip=gltf.animations.find(c=>c.name==='Armature');if(!this.runClip)throw Error('Rosie source animation is missing');
  const bone=name=>this.model.getObjectByName(name);this.hand=bone('R_Hand_32');this.upper=bone('R_Upperarm_34');this.forearm=bone('R_Forearm_33');this.head=bone('Head_17');this.spine=bone('Spine02_36');this.feet=[bone('L_Foot_2'),bone('R_Foot_11')];
  if(!this.hand||!this.upper||!this.forearm||this.feet.some(f=>!f))throw Error('Rosie skeleton differs from the reviewed asset');
  this.point=new THREE.Vector3();this.world=new THREE.Vector3();this.axis=new THREE.Vector3();this.q=new THREE.Quaternion();
  this.root.updateMatrixWorld(true);
  this.paintClip=this.authorPoseClip('ENVISION_Paint',3.1,t=>this.paintPose(t,false));this.reactionClip=this.authorPoseClip('ENVISION_Reaction',1.45,t=>this.paintPose(3.05+t,true));this.restore();
  this.actions=[this.paintClip,this.reactionClip,this.runClip].map((c,i)=>{const a=this.mixer.clipAction(c);a.setLoop(i===2?THREE.LoopRepeat:THREE.LoopOnce,Infinity);a.clampWhenFinished=true;a.play();a.paused=true;return a;});
  this.strideSpeed=this.measureStride();this.sampleActions(0,0,1,0,0,0);this.runStart=this.bones.map(b=>b.quaternion.clone());this.cruiseSpeed=4;this.footSamples=[];
  // Sole vertices only, rather than full-mesh collision/CPU reskinning each frame.
  for(const mesh of this.meshes){const p=mesh.geometry.attributes.position,indices=[];for(let i=0;i<p.count;i++)if(p.getY(i)<.115)indices.push(i);this.footSamples.push({mesh,indices});}
  this.can=canGltf.scene;this.canMount=new THREE.Group();this.hand.add(this.canMount);this.canMount.scale.setScalar(1/this.scale);this.can.scale.setScalar(1.65);this.can.position.y=-.10;this.canMount.add(this.can);this.canBox=new THREE.Box3();this.nozzle=new THREE.Object3D();this.nozzle.position.set(0,.178,.018);this.can.add(this.nozzle);
  const cap=this.can.getObjectByName('cap');if(cap){this.cap=cap.clone();this.cap.scale.setScalar(1.65);this.cap.position.set(-2.6,.025,1.6);this.cap.rotation.z=Math.PI/2;cap.visible=false;}
  this.can.traverse(o=>{if(o.isMesh)o.castShadow=true;});
  this.metadata={rigged:true,joints:this.meshes[0].skeleton.bones.length,skinnedMeshes:this.meshes.length,clips:gltf.animations.map(c=>({name:c.name,duration:c.duration,tracks:c.tracks.length})),runClip:this.runClip.name,rootMotion:false,strideSpeed:this.strideSpeed,cruisePlaybackRate:this.cruiseSpeed/this.strideSpeed,soleSamples:this.footSamples.reduce((n,s)=>n+s.indices.length,0)};
 }
 restore(){this.bones.forEach((b,i)=>b.quaternion.copy(this.base[i]));this.root.updateMatrixWorld(true);}
 rotateWorld(bone,axis,angle){const parent=bone.parent.getWorldQuaternion(new THREE.Quaternion()),world=bone.getWorldQuaternion(new THREE.Quaternion());bone.quaternion.copy(parent.invert().multiply(new THREE.Quaternion().setFromAxisAngle(axis,angle).multiply(world)));this.root.updateMatrixWorld(true);}
 aim(bone,child,target){const origin=bone.getWorldPosition(new THREE.Vector3()),from=child.getWorldPosition(new THREE.Vector3()).sub(origin).normalize(),to=target.clone().sub(origin).normalize();const world=bone.getWorldQuaternion(new THREE.Quaternion()),parent=bone.parent.getWorldQuaternion(new THREE.Quaternion());bone.quaternion.copy(parent.invert().multiply(new THREE.Quaternion().setFromUnitVectors(from,to).multiply(world)));this.root.updateMatrixWorld(true);}
 armIK(target){
  const a=this.upper.getWorldPosition(new THREE.Vector3()),b=this.forearm.getWorldPosition(new THREE.Vector3()),c=this.hand.getWorldPosition(new THREE.Vector3()),l1=a.distanceTo(b),l2=b.distanceTo(c),direction=target.clone().sub(a),distance=clamp(direction.length(),.02,(l1+l2)*.985);direction.normalize();
  const along=(l1*l1-l2*l2+distance*distance)/(2*distance),height=Math.sqrt(Math.max(0,l1*l1-along*along));let hint=new THREE.Vector3(-1,-.4,0);hint.addScaledVector(direction,-hint.dot(direction)).normalize();const elbow=a.clone().addScaledVector(direction,along).addScaledVector(hint,height),wrist=a.clone().addScaledVector(direction,distance);this.aim(this.upper,this.forearm,elbow);this.aim(this.forearm,this.hand,wrist);
 }
 paintPose(t,reaction){
  this.restore();const alert=reaction?smooth(3.1,3.5,t):0;
  this.rotateWorld(this.spine,Y,Math.sin(t*2.6)*.035+alert*.45);this.rotateWorld(this.head,Y,alert*1.35+Math.sin(t*2)*.025);
  const target=new THREE.Vector3(-.36,1.62+Math.sin(t*6)*.10,.64+Math.cos(t*5)*.06);if(reaction)target.lerp(new THREE.Vector3(-.35,1.36,.34),alert);this.armIK(target);
 }
 authorPoseClip(name,duration,pose){
  const times=[],values=this.bones.map(()=>[]);for(let i=0;i<=36;i++){const t=duration*i/36;times.push(t);pose(t);this.bones.forEach((b,j)=>values[j].push(...b.quaternion.toArray()));}
  return new THREE.AnimationClip(name,duration,this.bones.map((b,i)=>new THREE.QuaternionKeyframeTrack(b.name+'.quaternion',times,values[i])));
 }
 sampleActions(paint,react,run,pt,rt,runTime){const weights=[paint,react,run],times=[pt,rt,runTime];this.actions.forEach((a,i)=>{a.enabled=true;a.time=times[i];a.setEffectiveWeight(weights[i]);});this.mixer.update(0);this.root.updateMatrixWorld(true);}
 measureStride(){
  const frames=[],dt=this.runClip.duration/96;for(let i=0;i<=96;i++){this.sampleActions(0,0,1,0,0,Math.min(this.runClip.duration-.00001,i*dt));frames.push(this.feet.map(f=>f.getWorldPosition(new THREE.Vector3())));}
  const speeds=[];for(let i=1;i<frames.length;i++)for(let side=0;side<2;side++){const a=frames[i-1][side],b=frames[i][side],other=frames[i][1-side];if(b.y<other.y+.025&&b.z<a.z)speeds.push((a.z-b.z)/dt);}speeds.sort((a,b)=>a-b);return Math.max(.5,speeds[Math.floor(speeds.length/2)]||2);
 }
 ground(z){return z<1.32?.055:z<1.51?.17:.005;}
 groundFeet(){this.root.position.y=0;this.root.updateMatrixWorld(true);let clearance=Infinity;for(const {mesh,indices}of this.footSamples){mesh.skeleton.update();for(const i of indices){mesh.getVertexPosition(i,this.point).applyMatrix4(mesh.matrixWorld);clearance=Math.min(clearance,this.point.y-this.ground(this.point.z));}}if(Number.isFinite(clearance))this.root.position.y=-clearance;this.root.updateMatrixWorld(true);}
 update(t){
  if(t>=4.48&&!this.droppedPosition){this.update(4.479);this.root.updateMatrixWorld(true);this.droppedPosition=this.can.getWorldPosition(new THREE.Vector3());this.droppedQuaternion=this.can.getWorldQuaternion(new THREE.Quaternion());this.root.parent.attach(this.can);}
  const blend=smooth(4.35,4.88,t),react=smooth(3.02,3.23,t)*(1-blend),paint=(1-smooth(3.02,3.23,t))*(1-blend),e=Math.max(0,t-4.5),s=clamp(e/.65),distance=this.cruiseSpeed*(e<=.65?.65*(s*s*s-.5*s*s*s*s):e-.325);
  // Escape along the existing pavement, avoiding an unnecessary curb-height jump.
  this.root.position.set(-1.7+distance,0,1.02);this.root.rotation.y=THREE.MathUtils.lerp(Math.PI,Math.PI/2,smooth(4.25,4.85,t));this.body.rotation.x=.10*blend-.045*react;
  const phase=(distance/this.strideSpeed)%this.runClip.duration;this.sampleActions(paint,react,blend,Math.min(t,3.1),clamp(t-3.05,0,1.45),phase);
  // The source's upper arm differs ~19.5° across its endpoints. Close that seam
  // with a short blend to its actual first pose, retaining the real run cycle.
  const seam=smooth(this.runClip.duration-.10,this.runClip.duration,phase)*blend;if(seam>0)this.bones.forEach((b,i)=>b.quaternion.slerp(this.runStart[i],seam));this.groundFeet();
  // Keep the original prop upright in world space while the real hand bone moves.
  const handWorld=this.hand.getWorldQuaternion(new THREE.Quaternion()),desired=new THREE.Quaternion().setFromEuler(new THREE.Euler(-.35,this.root.rotation.y,0));this.canMount.quaternion.copy(handWorld.invert().multiply(desired));
  if(this.droppedPosition){const d=t-4.48;this.can.position.set(this.droppedPosition.x+d*.45,Math.max(.065,this.droppedPosition.y-4*d*d)+Math.abs(Math.sin(Math.max(0,d-.55)*9))*Math.exp(-d*2)*.32,this.droppedPosition.z+.25*d);this.can.quaternion.copy(this.droppedQuaternion);this.can.rotateZ(Math.min(d*9,Math.PI*3.5));this.can.rotateX(d*2);this.can.updateMatrixWorld(true);this.canBox.setFromObject(this.can,true);this.can.position.y+=Math.max(0,this.ground(this.can.position.z)+.005-this.canBox.min.y);}
  this.root.visible=t<8.4;this.mixer.time=t;
 }
 dispose(){this.mixer.stopAllAction();this.mixer.uncacheRoot(this.model);for(const skeleton of new Set(this.meshes.map(m=>m.skeleton)))skeleton.dispose();}
}
