import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Keep instance buffers, LOD levels and animated rig nodes independently owned.
export function batch(root) {
  root.updateMatrixWorld(true);const buckets=new Map();
  root.traverse(o=>{
    if(!o.isMesh||o.isInstancedMesh)return;
    for(let p=o;p&&p!==root;p=p.parent)if(p.userData.dynamic||p.isLOD)return;
    if(!buckets.has(o.material))buckets.set(o.material,[]);buckets.get(o.material).push(o);
  });
  const inverse=root.matrixWorld.clone().invert();
  for(const [material,meshes]of buckets){
    const copies=meshes.map(o=>{
      const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
      // Compressed GLBs may contain normalized integer attributes. Baking world
      // transforms into those would clamp positions/normals and distort the rig.
      for(const [name,a]of Object.entries(g.attributes))if(!(a.array instanceof Float32Array)||a.normalized){
        const values=new Float32Array(a.count*a.itemSize),get=['getX','getY','getZ','getW'];
        for(let i=0;i<a.count;i++)for(let j=0;j<a.itemSize;j++)values[i*a.itemSize+j]=a[get[j]](i);
        g.setAttribute(name,new THREE.Float32BufferAttribute(values,a.itemSize));
      }
      return g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse,o.matrixWorld));
    });
    const merged=mergeGeometries(copies);copies.forEach(g=>g.dispose());if(!merged)continue;
    const result=new THREE.Mesh(merged,material);result.castShadow=material.type!=='MeshBasicMaterial'&&meshes.some(o=>o.castShadow);result.receiveShadow=meshes.some(o=>o.receiveShadow);
    if(meshes.some(o=>o.name==='StoreSign'))result.name='StoreSign';
    for(const o of meshes){o.removeFromParent();o.geometry.dispose();}root.add(result);
  }
}
