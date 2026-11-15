// Promote the two verified local characters; no downloads or source changes.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {dedup,weld,prune,meshopt} from '@gltf-transform/functions';
import {MeshoptDecoder,MeshoptEncoder} from 'meshoptimizer';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {inspectGltf,sha256} from './neon/inspect-gltf.mjs';

globalThis.FileReader=class {
  readAsArrayBuffer(blob){blob.arrayBuffer().then(buffer=>{this.result=buffer;this.onloadend?.();});}
  readAsDataURL(blob){blob.arrayBuffer().then(buffer=>{this.result=`data:${blob.type};base64,${Buffer.from(buffer).toString('base64')}`;this.onloadend?.();});}
};
await Promise.all([MeshoptDecoder.ready,MeshoptEncoder.ready]);
const folder='assets/models/npcs';await mkdir(folder,{recursive:true});
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder}),report=[];
async function load(bytes){return loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');}
function skins(root){const list=[];root.traverse(o=>{if(o.isSkinnedMesh)list.push(o);});return list;}
function sample(root,clips,times=[0,.23,.61,.93]){
  const mixer=new THREE.AnimationMixer(root),meshes=skins(root),point=new THREE.Vector3(),out={};
  for(const clip of clips){mixer.stopAllAction();mixer.clipAction(clip).play();out[clip.name]=[];
    for(const time of times){mixer.setTime(time);root.updateMatrixWorld(true);const values=[];
      for(const mesh of meshes){mesh.skeleton.update();for(const i of[0,Math.floor(mesh.geometry.attributes.position.count/2),mesh.geometry.attributes.position.count-1])values.push(mesh.getVertexPosition(i,point).applyMatrix4(mesh.matrixWorld).toArray());}
      out[clip.name].push(values);
    }
  }mixer.stopAllAction();mixer.uncacheRoot(root);return out;
}
for(const id of['man','woman']){
  const source=`assets/models/neon-validation/${id}-punk.glb`,bytes=await readFile(source),gltf=await load(bytes),root=gltf.scene,meshes=skins(root),common=meshes[0],before=sample(root,gltf.animations),geometries=[];
  if(meshes.length!==4||common.skeleton.bones.length!==62)throw Error('Unreviewed source character structure');
  let rebaseError=0;root.updateMatrixWorld(true);
  for(const mesh of meshes){
    const rebase=common.skeleton.boneInverses[0].clone().invert().multiply(mesh.skeleton.boneInverses[0]);
    if(mesh.skeleton.bones.some((b,j)=>b!==common.skeleton.bones[j]))throw Error('Joint ordering differs');
    if(mesh.matrixWorld.elements.some((v,j)=>Math.abs(v-common.matrixWorld.elements[j])>1e-6))throw Error('Mesh transforms differ');
    for(let j=0;j<62;j++){const expected=common.skeleton.boneInverses[j].clone().multiply(rebase);for(let k=0;k<16;k++)rebaseError=Math.max(rebaseError,Math.abs(expected.elements[k]-mesh.skeleton.boneInverses[j].elements[k]));}
    if(rebaseError>1e-5)throw Error('Cannot safely merge these inverse bind matrices');
    const geometry=mesh.geometry.clone();
    for(const[name,a]of Object.entries(geometry.attributes)){
      if(name==='skinIndex')continue;const values=new Float32Array(a.count*a.itemSize),get=['getX','getY','getZ','getW'];for(let i=0;i<a.count;i++)for(let j=0;j<a.itemSize;j++)values[i*a.itemSize+j]=a[get[j]](i);geometry.setAttribute(name,new THREE.BufferAttribute(values,a.itemSize));
    }
    const c=geometry.attributes.color,mask=new Float32Array(c.count);
    // Only verified dark/grey clothing colours on Body/Legs; skin/hair stay intact.
    if(/Body|Legs/.test(mesh.name))for(let i=0;i<c.count;i++)mask[i]=Math.max(c.getX(i),c.getY(i),c.getZ(i))<.25?1:0;
    geometry.setAttribute('garment_mask',new THREE.BufferAttribute(mask,1));geometry.applyMatrix4(rebase);geometries.push(geometry);
  }
  const merged=new THREE.SkinnedMesh(mergeGeometries(geometries),common.material);merged.name='Punk_Character';merged.position.copy(common.position);merged.quaternion.copy(common.quaternion);merged.scale.copy(common.scale);common.parent.add(merged);merged.bind(new THREE.Skeleton(common.skeleton.bones,common.skeleton.boneInverses.map(m=>m.clone())),common.bindMatrix.clone());
  for(const mesh of meshes)mesh.removeFromParent();root.animations=gltf.animations;
  const exported=await new GLTFExporter().parseAsync(root,{binary:true,animations:gltf.animations,onlyVisible:false}),doc=await io.readBinary(new Uint8Array(exported));await doc.transform(weld(),dedup(),prune(),meshopt({encoder:MeshoptEncoder,level:'medium',quantizePosition:16,quantizeNormal:12,quantizeTexcoord:14}));
  const target=`${folder}/${id}-punk.glb`;await io.write(target,doc);const optimized=await load(await readFile(target)),mesh=skins(optimized.scene)[0],mixer=new THREE.AnimationMixer(optimized.scene),point=new THREE.Vector3();let worst=0;const ground={},footHeights={};
  for(const clip of optimized.animations){mixer.stopAllAction();mixer.clipAction(clip).play();
    for(const[index,time]of[0,.23,.61,.93].entries()){mixer.setTime(time);optimized.scene.updateMatrixWorld(true);mesh.skeleton.update();const actual=[];for(let i=0;i<mesh.geometry.attributes.position.count;i++)actual.push(mesh.getVertexPosition(i,point).applyMatrix4(mesh.matrixWorld).clone());for(const expected of before[clip.name][index]){point.fromArray(expected);let nearest=Infinity;for(const p of actual)nearest=Math.min(nearest,p.distanceToSquared(point));worst=Math.max(worst,Math.sqrt(nearest));}}
    const feet=optimized.scene.getObjectByName('FootL'),right=optimized.scene.getObjectByName('FootR'),frames=[];let minFoot=Infinity,maxLowFoot=-Infinity;
    for(let i=0;i<96;i++){mixer.setTime(clip.duration*i/96);optimized.scene.updateMatrixWorld(true);const a=feet.getWorldPosition(new THREE.Vector3()),b=right.getWorldPosition(new THREE.Vector3());frames.push([a,b]);mesh.skeleton.update();let low=Infinity;for(let j=0;j<mesh.geometry.attributes.position.count;j++)low=Math.min(low,mesh.getVertexPosition(j,point).applyMatrix4(mesh.matrixWorld).y);minFoot=Math.min(minFoot,low);maxLowFoot=Math.max(maxLowFoot,low);}
    ground[clip.name]=Math.max(0,-minFoot);footHeights[clip.name]={minimum:minFoot,maximumLowestSurface:maxLowFoot};
    if(clip.name==='Walk'){
      const velocities=[];for(let side=0;side<2;side++){const min=Math.min(...frames.map(f=>f[side].y));for(let i=1;i<frames.length;i++){const a=frames[i-1][side],b=frames[i][side];if(a.y<min+.025&&b.y<min+.025&&b.z<a.z)velocities.push((a.z-b.z)/(clip.duration/96));}}velocities.sort((a,b)=>a-b);ground.walkSpeed=velocities[Math.floor(velocities.length/2)];
    }
  }
  if(worst>.002)throw Error('Merged/quantized character pose differs by '+worst+' m');mixer.stopAllAction();mixer.uncacheRoot(optimized.scene);optimized.scene.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(optimized.scene,true);
  report.push({id,source,sourceSha256:sha256(bytes),parts:meshes.map(m=>m.name),rebaseError,maximumSampleErrorMetres:worst,bodyHeight:bounds.max.y-bounds.min.y,sourceForward:'+Z',groundOffsets:ground,footHeights,clips:optimized.animations.map(c=>({name:c.name,duration:c.duration})),samples:before,output:await inspectGltf(target)});
  geometries.forEach(g=>g.dispose());console.log(`${id}: one skin, 62 joints, ${(worst*1000).toFixed(3)} mm worst sampled error, Walk ${ground.walkSpeed.toFixed(3)} m/s`);
}
await writeFile(`${folder}/build.json`,JSON.stringify({method:'Exact per-part inverse-bind rebase into one common 62-joint skin; source vertex colours and five real clips preserved; original garment mask; no source files changed.',characters:report},null,2));
await writeFile(`${folder}/manifest.json`,JSON.stringify(report.map(c=>({id:c.id,src:`assets/models/npcs/${c.id}-punk.glb`,bodyHeight:c.bodyHeight,walkMetresPerSecond:c.groundOffsets.walkSpeed,groundOffsets:Object.fromEntries(c.clips.map(clip=>[clip.name,c.groundOffsets[clip.name]])),clips:c.clips.map(clip=>clip.name)})),null,2));
