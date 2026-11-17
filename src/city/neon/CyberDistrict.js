import * as THREE from 'three';
import {DENSE_CITY} from './DenseLayout.js';
export const DISTRICT={asset:'assets/models/cyber-district/district.glb',scale:DENSE_CITY.scale,position:{x:0,z:0},nativeCenter:DENSE_CITY.origin};
// Intact source district is now the playable environment.
export class CyberDistrict {
  constructor(scene,assets){this.assets=assets;this.root=new THREE.Group();this.root.name='SuppliedCyberpunkDistrict';scene.add(this.root);this.disposed=false;this.quality={level:'medium'};this.meshes=[];}
  async load(){
    if(this.promise)return this.promise;this.promise=(async()=>{const source=await this.assets.model(DISTRICT.asset);if(!source||this.disposed)return false;this.source=source;this.root.add(source);this.root.scale.setScalar(DISTRICT.scale);this.root.position.set(-DISTRICT.nativeCenter.x*DISTRICT.scale,0,DISTRICT.position.z-DISTRICT.nativeCenter.z*DISTRICT.scale);this.root.updateMatrixWorld(true);this.bounds=new THREE.Box3().setFromObject(this.root,true);
      source.traverse(o=>{if(!o.isMesh)return;o.castShadow=false;o.receiveShadow=false;o.frustumCulled=true;o.geometry.computeBoundingSphere();o.geometry.computeBoundingBox();this.meshes.push(o);o.material.envMapIntensity=.5;});this.loaded=true;this.setQuality(this.quality);return true;})();return this.promise;
  }
  // Material groups span several buildings. Never hide a material group as a
  // substitute for LOD: that can remove real walls or source storefronts.
  setQuality(q){this.quality=q;for(const mesh of this.meshes){mesh.visible=true;for(const t of Object.values(mesh.material))if(t?.isTexture&&t.anisotropy!==(q.anisotropy||1)){t.anisotropy=q.anisotropy||1;t.needsUpdate=true;}}}
  update(camera){if(!this.loaded)return;const distance=camera.position.distanceTo(this.bounds.getCenter(this.center??=new THREE.Vector3()));this.root.visible=distance<(this.quality.level==='low'?335:470);}
  dispose(){this.disposed=true;}
}
