// Offline conversion helpers. No production city module imports this tool.
import * as THREE from 'three';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';

export function parseCharacter(bytes) {
  const warnings = new Map(), original = console.warn;
  let root;
  try {
    console.warn = (...args) => { const message = args.map(String).join(' '); warnings.set(message, (warnings.get(message) || 0) + 1); };
    root = new FBXLoader().parse(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
  } finally { console.warn = original; }
  const meshes = [], bones = [];
  root.traverse(o => { if (o.isMesh) meshes.push(o); if (o.isBone) bones.push(o); });
  return { root, report: { meshes: meshes.map(o => o.name), importedBoneObjects: bones.length, clips: root.animations.map(c => ({ name: c.name, duration: c.duration, tracks: c.tracks.length })), warnings: [...warnings].map(([message, count]) => ({ message, count })), textureMaps: meshes.flatMap(m => [].concat(m.material).flatMap(mat => Object.values(mat).filter(v => v?.isTexture).map(t => t.name))) } };
}

export function selectCharacter(root, style = 'Punk') {
  const parts = ['Head', 'Body', 'Legs', 'Feet'].map(part => root.getObjectByName(`${style}_${part}`));
  if (parts.some(p => !p?.isSkinnedMesh)) throw Error(`Missing ${style} modular part`);
  root.updateMatrixWorld(true);
  const armature = root.getObjectByName('CharacterArmature');
  const canonical = parts[0].skeleton.bones.map(bone => armature.getObjectByName(bone.name));
  if (new Set(canonical).size !== canonical.length || canonical.some(b => !b?.isBone)) throw Error('Ambiguous canonical skeleton');
  const keep = new Set([root, armature, ...parts]);
  // FBXLoader inserts a same-name identity child per mesh/bone. Bind the four
  // parts to the actual animated parent bones, then remove those duplicate leaves.
  for (const bone of canonical) for (let p = bone; p; p = p.parent) keep.add(p);
  for (const clip of root.animations) for (const track of clip.tracks) {
    const node = armature.getObjectByName(track.name.slice(0, track.name.lastIndexOf('.')));
    if (node) for (let p = node; p; p = p.parent) keep.add(p);
  }
  for (const mesh of parts) {
    const inverses = mesh.skeleton.boneInverses.map(m => m.clone());
    mesh.bind(new THREE.Skeleton(canonical, inverses), mesh.bindMatrix.clone());
    mesh.normalizeSkinWeights();
  }
  const prune = node => { for (const child of [...node.children]) if (!keep.has(child)) node.remove(child); else prune(child); };
  prune(root);
  // Bake the untextured source material colours into vertices: four skin draws,
  // rather than a draw for every modular part/material combination.
  const material = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: .83, metalness: .02 });
  material.name = 'Quaternius_VertexPalette';
  for (const mesh of parts) {
    const geometry = mesh.geometry, old = [].concat(mesh.material), count = geometry.attributes.position.count;
    if (old.some(m => Object.values(m).some(v => v?.isTexture))) throw Error('Texture-bearing character needs a separate material conversion');
    const colours = new Float32Array(count * 3), existing = geometry.getAttribute('color');
    const groups = geometry.groups.length ? geometry.groups : [{ start: 0, count: geometry.index?.count || count, materialIndex: 0 }];
    for (const group of groups) {
      const colour = old[group.materialIndex].color;
      for (let n = group.start; n < group.start + group.count; n++) {
        const i = geometry.index ? geometry.index.getX(n) : n;
        colours.set([colour.r * (existing?.getX(i) ?? 1), colour.g * (existing?.getY(i) ?? 1), colour.b * (existing?.getZ(i) ?? 1)], i * 3);
      }
    }
    geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3)); geometry.clearGroups(); mesh.material = material;
  }
  root.animations = root.animations.filter(c => ['Walk', 'Idle', 'Idle_Neutral', 'Interact', 'Wave'].includes(c.name.split('|').pop())).map(c => { const clip = c.clone(); clip.name = c.name.split('|').pop(); return clip; });
  // Source export is in centimetres. Keep rig transforms intact under a metre wrapper.
  root.scale.setScalar(.01); root.name = 'Quaternius_Punk_Character'; root.updateMatrixWorld(true);
  return { root, parts, joints: canonical.length };
}

export function skinSamples(root, clipName, times = [0, .23, .61], names = null) {
  const clip = root.animations.find(c => c.name === clipName || c.name.endsWith('|' + clipName));
  if (!clip) throw Error(`Missing clip ${clipName}`);
  const mixer = new THREE.AnimationMixer(root), action = mixer.clipAction(clip).play(), samples = [];
  for (const t of times) {
    mixer.setTime(t); root.updateMatrixWorld(true);
    root.traverse(o => { if (!o.isSkinnedMesh || names && !names.includes(o.name)) return; o.skeleton.update(); const count = o.geometry.attributes.position.count; for (const i of [0, Math.floor(count / 3), count - 1]) samples.push(o.getVertexPosition(i, new THREE.Vector3()).applyMatrix4(o.matrixWorld).toArray()); });
  }
  action.stop(); mixer.uncacheRoot(root); return samples;
}
