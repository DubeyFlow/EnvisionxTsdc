import * as THREE from 'three';
import {CITY_MODELS} from './CityArtConfig.js';
import {shareTextures} from './SharedTextures.js';
import {blockDetails} from './BackgroundDetails.js';
import {batch} from '../StaticBatch.js';
export class ArchitectureLibrary {
  constructor(assets){this.assets=assets;this.prototypes=new Map();this.reference=null;this.materials=new Map();this.report=[];}
  async load(id){
    const source=await this.assets.model(CITY_MODELS[id]);if(!source)return false;
    let shared=null;if(this.reference)shared=shareTextures(this.reference,source);else this.reference=source;
    source.traverse(o=>{if(!o.isMesh)return;for(const m of[].concat(o.material)){m.roughness=Math.max(.45,m.roughness);m.envMapIntensity=.4;if(/FakeInterior/.test(m.name)){m.emissive.set('#ffd5a0');m.emissiveMap=m.map;m.emissiveIntensity=.48;}
      const key=[m.name,m.color.getHex(),m.roughness,m.metalness,m.side,m.emissive.getHex(),m.emissiveIntensity,...['map','normalMap','aoMap','roughnessMap','metalnessMap','emissiveMap'].map(k=>m[k]?.uuid||'')].join('|');if(this.materials.has(key)){o.material=this.materials.get(key);if(o.material!==m)m.dispose();}else this.materials.set(key,m);
    }});
    for(const variant of['full','podium','low-full','low-podium']){const node=source.getObjectByName(variant);if(!node)throw Error('Architecture variant missing: '+id+'/'+variant);const root=new THREE.Group();root.add(node.clone(true));root.updateMatrixWorld(true);const geometryCopies=new Map();root.traverse(o=>{if(o.geometry){if(!geometryCopies.has(o.geometry))geometryCopies.set(o.geometry,o.geometry.clone());o.geometry=geometryCopies.get(o.geometry);}});batch(root);this.assets.own?.(root);this.prototypes.set(id+'/'+variant,root);}
    this.report.push({id,url:CITY_MODELS[id],shared});return true;
  }
  get(id,variant='full'){return this.prototypes.get(id+'/'+variant);}
}

// One pooled set of geometry/material instances, shared by destinations/blocks.
export class ArchitectureInstances {
  constructor(scene,library,materials=null){this.root=new THREE.Group();this.root.name='ImportedCityArchitecture';scene.add(this.root);this.library=library;this.materials=materials;this.details=new Map();this.items=[];this.buckets=new Map();this.frustum=new THREE.Frustum();this.projection=new THREE.Matrix4();this.clock=1;this.serial=0;}
  add(asset,variant,matrix,{storeId=null,background=false}={}){const prototype=this.library.get(asset,variant);if(!prototype)return;prototype.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(prototype,true),sphere=box.getBoundingSphere(new THREE.Sphere()).applyMatrix4(matrix);this.items.push({id:this.serial++,asset,variant,matrix:matrix.clone(),storeId,background,sphere});this.clock=1;}
  bucket(asset,variant,shadow){const key=[asset,variant,shadow].join('|');if(this.buckets.has(key))return this.buckets.get(key);const prototype=this.library.get(asset,variant),parts=[],append=(root,backgroundOnly=false)=>{root.updateMatrixWorld(true);root.traverse(o=>{if(!o.isMesh)return;const mesh=new THREE.InstancedMesh(o.geometry,o.material,96);mesh.name='ImportedArchitectureInstances';mesh.castShadow=shadow&&!/Glass|FakeInterior/.test(o.material.name);mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.count=0;this.root.add(mesh);parts.push({mesh,base:o.matrixWorld.clone(),backgroundOnly});});};append(prototype);if(this.materials&&variant.endsWith('full')){const id=asset+'/'+variant;if(!this.details.has(id))this.details.set(id,blockDetails(asset,variant,this.library,this.materials));append(this.details.get(id),true);}const bucket={parts,signature:''};this.buckets.set(key,bucket);return bucket;}
  update(camera,pose,quality,dt){
    this.clock+=dt;if(this.clock<.10)return;this.clock=0;camera.updateMatrixWorld();this.projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);this.frustum.setFromProjectionMatrix(this.projection);const eye=camera.position,groups=new Map(),background=[];
    const collect=item=>{const distance=item.sphere.center.distanceTo(eye),low=quality?.level==='low'||distance>(quality?.level==='high'?70:48),variant=(low?'low-':'')+item.variant,shadow=!!item.storeId&&quality?.level!=='low'&&Math.hypot(item.sphere.center.x-pose.x,item.sphere.center.z-pose.z)<(quality?.level==='high'?48:32),key=[item.asset,variant,shadow].join('|');if(!groups.has(key))groups.set(key,{asset:item.asset,variant,shadow,items:[]});groups.get(key).items.push(item);};
    for(const item of this.items){if(!this.frustum.intersectsSphere(item.sphere))continue;if(item.background)background.push(item);else collect(item);}
    background.sort((a,b)=>a.sphere.center.distanceToSquared(eye)-b.sphere.center.distanceToSquared(eye));const limit=quality?.level==='low'?8:quality?.level==='medium'?16:30,max=quality?.level==='low'?155:quality?.level==='medium'?220:290;for(const item of background.slice(0,limit))if(item.sphere.center.distanceTo(eye)<max)collect(item);
    for(const b of this.buckets.values())for(const p of b.parts)p.mesh.count=0;
    const matrix=new THREE.Matrix4();for(const g of groups.values()){const b=this.bucket(g.asset,g.variant,g.shadow);for(const p of b.parts){const items=p.backgroundOnly?g.items.filter(item=>item.background):g.items;items.forEach((item,i)=>{matrix.multiplyMatrices(item.matrix,p.base);p.mesh.setMatrixAt(i,matrix);});p.mesh.count=items.length;p.mesh.instanceMatrix.needsUpdate=true;}}
    this.visibleItems=[...groups.values()].reduce((n,g)=>n+g.items.length,0);
  }
}
