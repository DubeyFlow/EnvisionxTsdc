import * as THREE from 'three';
export function inspectModel(gltf) {
  const root = gltf.scene; root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root, true), size = box.getSize(new THREE.Vector3()), meshes = [], textures = new Set(), materials = new Set(), geometries = new Set(), bones = new Set();
  let triangles = 0;
  root.traverse(o => {
    if (o.isMesh) { meshes.push(o); geometries.add(o.geometry); triangles += (o.geometry.index?.count || o.geometry.attributes.position.count) / 3; }
    if (o.isSkinnedMesh) for (const b of o.skeleton.bones) bones.add(b);
    for (const mat of [].concat(o.material || [])) { materials.add(mat); for (const v of Object.values(mat)) if (v?.isTexture) textures.add(v); }
  });
  let geometryBytes = 0, textureBytes = 0;
  for (const g of geometries) { for (const a of Object.values(g.attributes)) geometryBytes += a.array.byteLength; geometryBytes += g.index?.array.byteLength || 0; }
  const images = [...textures].map(t => { const { width = 0, height = 0 } = t.image || {}; textureBytes += width * height * 4 * (t.generateMipmaps ? 4 / 3 : 1); return { name: t.name, width, height, colorSpace: t.colorSpace, compressed: !!t.isCompressedTexture }; });
  return { bounds: { min: box.min.toArray(), max: box.max.toArray(), size: size.toArray() }, meshNames: meshes.map(o => o.name), triangles, materials: materials.size, meshes: meshes.length, skinnedMeshes: meshes.filter(o => o.isSkinnedMesh).length, joints: bones.size, geometryBytes, estimatedTextureBytes: Math.round(textureBytes), images, clips: gltf.animations.map(c => ({ name: c.name, duration: c.duration, tracks: c.tracks.length })) };
}
