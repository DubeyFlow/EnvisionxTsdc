import * as THREE from 'three';
import {buildRelayArchitecture} from './RelayArchitecture.js';
import {inkSurface, palette, printHull} from './InkMaterials.js';
import {blue} from './Palette.js';

// The chamber builder uses these colors to identify its material slots.
const room = new Map([
  ['a19a8d', ['#3c5174', .42, .24]], ['9d9a91', ['#425a80', .38, .19]],
  ['777675', ['#305480', .25, .16]], ['9e9a91', ['#5276a4', .28, .10]],
  ['a69c89', ['#bbcde5', .21, .09]], ['954435', ['#194ca9', .37, .19]],
  ['bba376', [blue.mark, .19, .12]], ['262724', ['#142748', .20, .16]],
  ['522b24', ['#326eca', .19, .10]], ['161815', ['#101e38', .18, .16]],
]);

export function styleSignalverse(view, {complete = true, impact} = {}) {
  const hero = view.broadcast.main.mesh.parent;
  const scene = hero.parent;
  const processed = new Set();
  const cabinet = hero.children.find(mesh => mesh.isMesh && mesh !== view.broadcast.main.mesh);
  inkSurface(cabinet.material, {dots: .33, hatch: .1, density: 34, wash: .23});
  cabinet.material.color.set('#96b6e0');
  cabinet.material.metalness = .12;
  cabinet.material.roughness = .83;
  printHull(cabinet, .0051, palette.ink);
  processed.add(cabinet.material);

  const actor = [];
  view.stranger?.root.traverse(node => { if (node.isSkinnedMesh) actor.push(node); });
  for (const mesh of actor) {
    const garment = mesh.name.startsWith('garment-');
    const fabric = /hoodie|trousers|hat/.test(mesh.name);
    if (!processed.has(mesh.material)) {
      inkSurface(mesh.material, {
        dots: fabric ? .54 : .23, hatch: fabric ? .24 : .06, density: fabric ? 36 : 49, rim: fabric ? .37 : .09,
        garment: complete ? ({'garment-hoodie':1, 'garment-trousers':2, 'garment-hat':3}[mesh.name] ?? 0) : 0, impact,
      });
      processed.add(mesh.material);
    }
    if (mesh.name.includes('hoodie')) mesh.material.color.set('#3d6094');
    if (mesh.name.includes('trousers')) mesh.material.color.set('#58708c');
    if (mesh.name.includes('hat')) mesh.material.color.set('#3762a1');
    if (fabric || garment && mesh.name.includes('shoe')) printHull(mesh, fabric ? .010 : .006, blue.ink);
  }
  for (const object of scene.children) {
    if (object.isHemisphereLight) {
      object.color.set(blue.ice);
      object.groundColor.set('#212f52');
    }
    if (object.isSpotLight) {
      // Preserve the existing rig placement and assign two practical colors.
      object.color.set(object.position.x > 3.5 ? '#306ee0' : object.position.x < 0 ? '#bddfff' : '#f1f6ff');
    }
    const material = object.material;
    if (!material?.isMeshStandardMaterial || processed.has(material)) continue;
    const values = room.get(material.color.getHexString());
    if (values) {
      const [color, dots, hatch] = values;
      material.color.set(color);
      material.metalness *= .20;
      material.bumpScale *= .14;
      inkSurface(material, {dots, hatch, density: 26, wash: .83});
    } else if (material.emissiveIntensity > 1) {
      const warm = material.color.r > .5 && material.color.g < .15;
      material.color.set(warm ? blue.brand : blue.ice);
      material.emissive.set(warm ? blue.mark : blue.logoIce);
    } else if (material.map?.image?.width === 768) {
      material.color.set('#a9cfff');
    }
    processed.add(material);
  }
  const cyan = new THREE.DirectionalLight('#4b9cfe', .90);
  cyan.position.set(-3.4, 2.4, -4.5);
  const key = new THREE.DirectionalLight('#e3edff', .78);
  key.position.set(1.5, 3.4, 1.8);
  scene.add(cyan, key);
  scene.background.set('#07162c');
  scene.fog.color.set('#11284c');
  scene.fog.density = .048;
  const relayPower = buildRelayArchitecture(scene, complete);
  return (roomPower, signal = 0) => {
    if (!complete) return;
    cyan.intensity = .90 * (.11 + .89 * roomPower) + .16 * signal;
    key.intensity = .78 * (.08 + .92 * roomPower);
    relayPower(Math.min(1,roomPower*.80+signal*.20));
  };
}
