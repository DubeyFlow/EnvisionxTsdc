import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createBroadcastAtlas, crtMaterial} from './ScreenGraphics.js';

const CRT = '/assets/models/broadcast/crt.glb';

export async function loadReceivers(scene, placements, signal, {low, font}) {
  const response = await fetch(CRT, {signal});
  if (!response.ok) throw new Error('The receiver model could not load.');
  const loader = new GLTFLoader();
  const {scene: source} = await loader.parseAsync(await response.arrayBuffer(), '');
  const parts = [], sourceResources = new Set();
  const bounds = new THREE.Box3().setFromObject(source);
  const cent = bounds.getCenter(new THREE.Vector3());
  const reorient = new THREE.Matrix4().makeRotationY(-Math.PI / 2).multiply(
    new THREE.Matrix4().makeTranslation(-cent.x, -bounds.min.y, -cent.z)
  );
  source.updateMatrixWorld(true);
  let tube, cabinetMaterial;
  source.traverse(mesh => {
    if (!mesh.isMesh) return;
    const original = mesh.material;
    sourceResources.add(mesh.geometry).add(original);
    const flattened = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld).applyMatrix4(reorient);
    Object.keys(flattened.attributes).filter(name => !['position', 'normal', 'uv'].includes(name))
      .forEach(name => flattened.deleteAttribute(name));
    if (original.name === 'Broadcast tube') {
      tube = flattened;
      tube.computeBoundingBox();
      const {min, max} = tube.boundingBox, verts = tube.attributes.position;
      const uv = new Float32Array(verts.count * 2);
      for (let j = 0; j < verts.count; j++) {
        uv[j * 2] = (verts.getX(j) - min.x) / (max.x - min.x);
        uv[j * 2 + 1] = (verts.getY(j) - min.y) / (max.y - min.y);
      }
      tube.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      tube.translate(0, 0, .007);
    } else {
      cabinetMaterial ??= original.clone();
      parts.push(flattened);
    }
  });
  for (const resource of sourceResources) resource.dispose();
  const shell = parts.length ? mergeGeometries(parts) : null;
  parts.forEach(part => part.dispose());
  if (signal.aborted || !tube || !shell || !cabinetMaterial) {
    for (const value of Object.values(cabinetMaterial ?? {})) if (value?.isTexture) value.dispose();
    cabinetMaterial?.dispose();
    tube?.dispose();
    shell?.dispose();
    throw new Error('The receiver geometry is unavailable.');
  }
  cabinetMaterial.roughness = Math.max(.65, cabinetMaterial.roughness);
  cabinetMaterial.metalness *= .55;
  if (cabinetMaterial.normalScale) cabinetMaterial.normalScale.multiplyScalar(.77);
  if ('clearcoat' in cabinetMaterial) cabinetMaterial.clearcoat *= .23;
  const normalSets = placements.filter(set => set.type !== 'hero');
  const cabinets = new THREE.InstancedMesh(shell, cabinetMaterial, normalSets.length);
  cabinets.castShadow = cabinets.receiveShadow = true;
  scene.add(cabinets);
  const pose = new THREE.Object3D();
  function transform(set) {
    pose.position.set(...set.pos);
    pose.rotation.set(0, set.yaw, 0);
    pose.scale.set(set.scale * (.91 + set.tint * .19), set.scale, set.scale * (.94 + set.tint * .16));
    pose.updateMatrix();
    return pose.matrix;
  }
  for (const [index, set] of normalSets.entries()) {
    cabinets.setMatrixAt(index, transform(set));
    const [r, g, b] = [[.57, .67, .92], [.31, .43, .72], [.79, .88, .98], [.49, .61, .84]][index % 4];
    cabinets.setColorAt(index, new THREE.Color().setRGB(r, g, b).multiplyScalar(.80 + set.tint * .24));
  }
  const hero = new THREE.Group();
  hero.name = 'Signal 06 receiver';
  hero.applyMatrix4(transform(placements.find(set => set.type === 'hero')));
  const body = new THREE.Mesh(shell, cabinetMaterial);
  body.castShadow = body.receiveShadow = true;
  hero.add(body);
  scene.add(hero);

  await font;
  const atlas = createBroadcastAtlas(low);
  return {
    count: placements.length,
    displays: placements.map((set, index) => {
      const material = crtMaterial(atlas, index * .387 + set.tint);
      const display = new THREE.Mesh(tube, material);
      if (set.type === 'hero') {
        display.name = 'Signal 06 independent screen';
        hero.add(display);
      } else {
        display.name = 'Receiver ' + (index + 1);
        display.applyMatrix4(transform(set));
        scene.add(display);
      }
      return {type: set.type, material, mesh: display, position: new THREE.Vector3(...set.pos)};
    }),
  };
}
