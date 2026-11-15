import * as THREE from 'three';
export const DISTRICT={asset:'assets/models/cyber-district/district.glb',scale:7,position:{x:0,z:-160},nativeCenter:{x:2.2048442219626736,z:-.3443885628183394}};
// An intact source architectural district beyond the playable road network.
// No decorative node is ever registered with CollisionWorld or NPC navigation.
export class CyberDistrict {
  constructor(scene,assets){this.assets=assets;this.root=new THREE.Group();this.root.name='SuppliedCyberpunkDistrict';scene.add(this.root);this.disposed=false;this.quality={level:'medium'};this.meshes=[];}
  async load(){
    if(this.promise)return this.promise;this.promise=(async()=>{const source=await this.assets.model(DISTRICT.asset);if(!source||this.disposed)return false;this.source=source;this.root.add(source);this.root.scale.setScalar(DISTRICT.scale);this.root.position.set(-DISTRICT.nativeCenter.x*DISTRICT.scale,0,DISTRICT.position.z-DISTRICT.nativeCenter.z*DISTRICT.scale);this.root.updateMatrixWorld(true);this.bounds=new THREE.Box3().setFromObject(this.root,true);
      source.traverse(o=>{if(!o.isMesh)return;o.castShadow=false;o.receiveShadow=false;o.frustumCulled=true;o.geometry.computeBoundingSphere();o.geometry.computeBoundingBox();const size=o.geometry.boundingBox.getSize(new THREE.Vector3());this.meshes.push({mesh:o,structural:!/^(metal_gray|metal_black|chrom)$/.test(o.material.name),size});o.material.envMapIntensity=.5;});this.loaded=true;this.setQuality(this.quality);return true;})();return this.promise;
  }
  setQuality(q){this.quality=q;for(const{mesh,structural}of this.meshes){mesh.visible=q.level!=='low'||structural;for(const t of Object.values(mesh.material))if(t?.isTexture)t.anisotropy=q.anisotropy||1;}}
  update(camera){if(!this.loaded)return;const distance=camera.position.distanceTo(this.bounds.getCenter(this.center??=new THREE.Vector3()));this.root.visible=distance<(this.quality.level==='low'?335:470);}
  dispose(){this.disposed=true;}
}
