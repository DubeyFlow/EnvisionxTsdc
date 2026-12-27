import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createSurfaces, printPlate, random} from './Surfaces.js';

export const STAGE = {
  screen: [0.18, .55, -4.4],
  approach: [[.4, 0, 5.5], [.15, 0, 2.4], [.18, 0, -2.47]],
  clearWidth: 2.2,
};

export function buildChamber(scene) {
  const p = createSurfaces();
  const rng = random(60224);
  const buckets = new Map();
  const sets = [];
  const matrix = new THREE.Matrix4(), rotation = new THREE.Quaternion(), size = new THREE.Vector3(1, 1, 1);
  const up = new THREE.Vector3(0, 1, 0);
  function place(geometry, material, x, y, z, rx = 0, ry = 0, rz = 0, shadow = true) {
    rotation.setFromEuler(new THREE.Euler(rx, ry, rz));
    geometry.applyMatrix4(matrix.compose(new THREE.Vector3(x, y, z), rotation, size));
    const key = material.uuid + shadow;
    if (!buckets.has(key)) buckets.set(key, {material, shadow, shapes: []});
    buckets.get(key).shapes.push(geometry);
  }
  function box(m, x, y, z, w, h, d, angle = 0, shadow = true) {
    const geometry = new THREE.BoxGeometry(w, h, d);
    if (m.map?.wrapS === THREE.RepeatWrapping && m !== p.floor) {
      const unit = m === p.concrete ? 2.42 : 1.16, uv = geometry.attributes.uv;
      const faces = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
      for (let i = 0; i < uv.count; i++) {
        const [a, b] = faces[Math.floor(i / 4)];
        uv.setXY(i, (uv.getX(i) * a + x * .57 + z * .71) / unit, (uv.getY(i) * b + y * .84) / unit);
      }
    }
    place(geometry, m, x, y, z, 0, angle, 0, shadow);
  }
  const cylinder = (m, x, y, z, r, length, rx = 0, rz = 0, sides = 12) =>
    place(new THREE.CylinderGeometry(r, r, length, sides), m, x, y, z, rx, 0, rz);
  function rail(m, from, to, radius) {
    const start = new THREE.Vector3(...from), end = new THREE.Vector3(...to);
    const axis = end.clone().sub(start);
    const geometry = new THREE.CylinderGeometry(radius, radius, axis.length(), 8);
    geometry.applyMatrix4(matrix.compose(start.lerp(end, .5), rotation.setFromUnitVectors(up, axis.normalize()), size));
    const key = m.uuid + true;
    if (!buckets.has(key)) buckets.set(key, {material: m, shadow: true, shapes: []});
    buckets.get(key).shapes.push(geometry);
  }
  function cable(m, points, radius) {
    const curve = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)));
    place(new THREE.TubeGeometry(curve, Math.max(16, points.length * 5), radius, 6, false), m, 0, 0, 0);
  }
  function contact(x, z, w, d, y = .012) {
    place(new THREE.PlaneGeometry(w, d), p.occlusion, x, y, z, -Math.PI / 2, 0, 0, false);
  }

  // Board-formed bunker walls, sectional slabs and a clear service aisle.
  box(p.recess, 0, -.15, .1, 12.6, .28, 14.9, 0, false);
  for (let row = 0; row < 7; row++) for (let col = 0; col < 6; col++) {
    box(p.floor, (col - 2.5) * 2.07, -.046, (row - 3) * 2.1, 2.058, .092, 2.086, row % 2 * Math.PI, false);
  }
  for (let i = 0; i < 6; i++) {
    box(p.concrete, (i - 2.5) * 2.12, 2.78, -6.18, 2.11, 5.56, .25, 0, false);
    for (const side of [-1, 1]) {
      box(p.concrete, side * 6.15, 2.78, (i - 2.2) * 2.4, 2.39, 5.56, .28, Math.PI / 2, false);
    }
  }
  box(p.concrete, 0, 5.56, .1, 12.8, .32, 14.9, 0, false);
  for (let i = 0; i < 6; i++) box(p.concrete, (i - 2.5) * 2.12, 2.78, 7.21, 2.11, 5.56, .24, 0, false);
  box(p.recess, .64, 1.49, 7.073, 1.53, 2.98, .06);
  for (const x of [-.20, 1.48]) box(p.metal, x, 1.54, 7.03, .16, 3.08, .14);
  box(p.metal, .64, 3.09, 7.03, 1.80, .15, .14);
  box(p.recess, 0, .2, -6.01, 12.15, .37, .2, 0, false);
  for (const z of [-5.87, -1.94, 1.83, 5.43]) {
    box(p.concrete, 0, 5.19, z, 12.35, .62, .53);
    for (const side of [-1, 1]) {
      box(p.concrete, side * 5.93, 2.6, z, .53, 5.2, .61);
      box(p.lip, side * 5.67, .49, z + .31, .12, .94, .14);
    }
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 13; i++) {
      if (i === 8 || i === 11) continue;
      box(p.enamel, side * (1.09 + (i % 2) * .022), .003, -2.45 + i * .58, .065, .004, .43, -.013, false);
    }
    for (const x of [4.8, 5.05]) {
      const radius = x === 4.8 ? .18 : .095;
      cylinder(p.pipe, side * x, 4.72, .1, radius, 12.1, Math.PI / 2);
      for (const z of [-5.5, -3.92, -1.75, .55, 2.63, 4.8]) {
        cylinder(p.lip, side * x, 4.72, z, radius + .032, .09, Math.PI / 2);
        box(p.metal, side * x, 5.02, z, .1, .55, .08);
      }
    }
  }

  // The shutter and rack built into the left wall, plus a red service enclosure.
  box(p.metal, -4.58, 2.07, -5.91, 1.86, 4.05, .22);
  box(p.recess, -4.58, 2.07, -5.77, 1.59, 3.7, .10);
  for (let i = 0; i < 18; i++) box(p.pipe, -4.58, .33 + i * .20, -5.66, 1.55, .12, .13);
  box(p.oxblood, 4.93, 1.65, -5.77, 1.35, 3.24, .44);
  for (const x of [4.63, 5.22]) {
    box(p.metal, x, 1.65, -5.53, .57, 3.02, .095);
    for (let i = 0; i < 8; i++) box(p.recess, x, 2.45 - i * .09, -5.47, .39, .038, .025);
  }
  box(p.lip, 4.97, 1.49, -5.44, .08, .22, .07);
  box(p.metal, -.03, 4.34, -5.91, 3.4, .99, .19);
  box(p.recess, -.03, 4.33, -5.79, 3.18, .79, .08);
  for (let i = 0; i < 8; i++) box(p.pipe, -.03, 3.995 + i * .093, -5.71, 3.12, .053, .10);
  box(p.metal, 4.65, 3.32, -5.68, 1.22, .22, .55);
  box(p.emitRed, 4.65, 3.29, -5.371, 1.02, .075, .018);
  box(printPlate('relay'), -2.74, 4.03, -5.94, 1.34, .67, .018);
  box(printPlate('hazard'), 5.54, 1.3, -2.45, .76, .38, .016, -.50);

  // The central receiver rests on a low steel cradle. Its face stays clear of props.
  box(p.metal, .18, .27, -4.39, 3.18, .51, 2.0);
  box(p.lip, .18, .51, -4.39, 3.29, .087, 2.11);
  box(p.pipe, .18, .285, -3.374, 2.26, .27, .048);
  for (let i = 0; i < 13; i++) box(p.recess, -.84 + i * .165, .285, -3.343, .072, .16, .015);
  for (const x of [-1.40, 1.76]) {
    box(p.metal, x, .18, -4.39, .18, .32, 1.92);
    rail(p.lip, [x, .51, -3.47], [x, 2.81, -4.79], .048);
  }
  contact(.18, -4.13, 4.8, 3.7);

  function rack({x, z, angle, width, depth, levels, rows}) {
    const c = Math.cos(angle), s = Math.sin(angle);
    const at = (a, y, b) => [x + c * a + s * b, y, z - s * a + c * b];
    const support = (m, a, y, b, w, h, d) => box(m, ...at(a, y, b), w, h, d, angle);
    const height = levels.at(-1) + .92;
    for (const a of [-width / 2, width / 2]) for (const b of [-depth / 2, depth / 2]) {
      support(p.metal, a, height / 2, b, .08, height, .09);
      support(p.lip, a, .044, b, .17, .088, .17);
      for (let i = 0; i < Math.floor(height * 8); i++) {
        support(p.recess, a, .22 + i * .114, b + .05, .025, .038, .009);
      }
    }
    for (const [i, level] of levels.entries()) {
      support(p.metal, 0, level - .055, 0, width + .12, .11, depth + .1);
      support(p.lip, 0, level - .046, depth * .5 + .016, width + .14, .059, .1);
      rail(p.metal, at(-width / 2, level, -depth / 2), at(width / 2, levels[i + 1] ?? height, -depth / 2), .027);
      for (const [a, scale, type, yaw = 0, b = 0] of rows[i]) {
        const pos = at(a, level, b);
        sets.push({pos, scale, type, yaw: angle + yaw, tint: rng()});
      }
    }
    contact(x, z, width + .68, depth + .76);
  }
  rack({x: -3.29, z: -3.78, angle: .10, width: 2.48, depth: 1.02, levels: [.22, 1.25, 2.35, 3.29], rows: [
    [[-.78, .92, 'dead', .19], [.08, .91, 'bars', -.14], [.81, .80, 'dead', -.06, -.08]],
    [[-.67, 1.08, 'lock', -.13], [.59, 1.27, 'static', .03]],
    [[-.79, .85, 'bars', .18], [-.03, .80, 'dead', -.08], [.73, .93, 'red', -.11]],
    [[-.61, .91, 'dead', .21], [.35, .85, 'static', -.16, -.1]],
  ]});
  rack({x: 3.44, z: -4.02, angle: -.24, width: 2.61, depth: 1.04, levels: [.19, 1.14, 2.24, 3.17], rows: [
    [[-.86, .83, 'dead'], [-.06, .92, 'lock', .04], [.85, 1.00, 'dead', .19]],
    [[-.76, 1.06, 'static', .17], [.53, 1.29, 'bars', -.07]],
    [[-.72, 1.00, 'dead', .19], [.31, .95, 'red', -.07], [.99, .69, 'dead', -.19]],
    [[.26, 1.04, 'lock', -.09]],
  ]});
  rack({x: -4.67, z: -.72, angle: .55, width: 1.79, depth: .91, levels: [.24, 1.12, 2.1], rows: [
    [[-.47, .86, 'bars', .05], [.47, .94, 'dead', -.16]],
    [[-.42, .97, 'dead', .20], [.56, .91, 'red', -.10]],
    [[.15, 1.13, 'static', -.24]],
  ]});
  sets.push(
    {pos: [3.25, .22, .74], scale: 1.27, type: 'dead', yaw: -.63, tint: .29},
    {pos: [4.55, .06, -.75], scale: .98, type: 'lock', yaw: -.48, tint: .61},
    {pos: [-3.75, .72, 3.48], scale: 1.12, type: 'bars', yaw: .62, tint: .73},
    {pos: STAGE.screen, scale: 3.31, type: 'hero', yaw: 0, tint: .81},
  );

  // Two service trolleys bracket the shot and conceal hardware at the margins.
  for (const [x, z, w, top] of [[3.3, .7, 1.33, .22], [-3.78, 3.47, 1.63, .71], [4.9, 2.4, 1.4, .94]]) {
    box(p.metal, x, top - .055, z, w, .11, .96);
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      const legX = x + a * (w / 2 - .09), legZ = z + b * .38;
      if (top > .3) box(p.lip, legX, top * .5, legZ, .07, top, .07);
      cylinder(p.rubber, legX, .10, legZ, .098, .052, 0, Math.PI / 2);
    }
    contact(x, z, w + .67, 1.66);
  }
  for (const [x, z, angle, height, width] of [[2.7, -1.95, -.18, .42, 1.18], [3.94, -1.02, .22, .35, .85], [-2.89, -1.18, .08, .29, .94]]) {
    box(p.recess, x, height / 2, z, width, height, .62, angle);
    box(p.pipe, x, height - .055, z, width + .017, .057, .65, angle);
    box(p.lip, x, height * .54, z + .331, .21, .067, .06, angle);
    contact(x, z, width + .49, 1.11);
  }
  for (let i = 0; i < 34; i++) {
    const x = (i % 2 ? -1 : 1) * (1.32 + rng() * 4.2), z = -2.9 + rng() * 7.3;
    const w = .045 + rng() * .095;
    box(i % 4 === 0 ? p.enamel : p.metal, x, .016, z, w, .023, w * (1 + rng()), rng() * 2, false);
  }
  for (const [side, phase] of [[-1, 0], [-1, .18], [-1, .34], [1, 0], [1, .17], [1, .35]]) {
    cable(phase === .18 || phase === .17 ? p.cableRed : p.rubber, [
      [side * (5.35 - phase), 4.73, -4.95], [side * (4.9 - phase), 3.8 - phase, -5.36],
      [side * (3.61 + phase), 3.26 - phase, -4.79], [side * (2.9 + phase), 2.4, -4.76],
      [side * (3.24 + phase), .16, -3.55], [side * (2.1 + phase), .032, -2.55],
      [side * (1.26 + phase), .032, -.9 - phase], [side * (1.49 + phase), .032, .65],
      [side * (2.51 + phase), .032, 1.52], [side * (3.87 + phase), .16, 1.22],
    ], phase === 0 ? .033 : .023);
  }
  for (const [i, x] of [-.60, -.29, .21, .47, .76].entries()) {
    cable(i === 1 ? p.cableRed : p.rubber, [[x, 5.42, -3.89], [x * 1.83, 4.55, -4.15],
      [x * 2.1, 4.22 - .14 * i, -4.83], [x * 1.51, 3.49 - i * .11, -5.21], [x, 2.73, -5.27]], .023);
  }
  box(p.metal, .02, 5.37, -3.88, 1.87, .10, .28);

  for (const [x, y, z, angle] of [[-2.76, 4.79, -.85, .12], [2.87, 4.87, 2.4, -.16]]) {
    box(p.metal, x, y, z, 1.65, .24, .37, angle);
    box(p.emitWhite, x, y - .135, z, 1.46, .043, .187, angle);
    for (const a of [-.76, -.52, -.27, 0, .27, .52, .76]) {
      box(p.lip, x + a, y - .18, z, .032, .052, .26, angle);
    }
    for (const a of [-.69, .69]) rail(p.metal, [x + a, y + .12, z], [x + a, 5.38, z], .036);
  }
  for (const {material, shadow, shapes} of buckets.values()) {
    const mesh = new THREE.Mesh(mergeGeometries(shapes), material);
    mesh.castShadow = shadow;
    mesh.receiveShadow = !material.transparent;
    if (material === p.occlusion) mesh.renderOrder = 2;
    scene.add(mesh);
    for (const shape of shapes) shape.dispose();
  }
  return {sets, pilot: p.emitRed, practical: p.emitWhite, contact: p.occlusion};
}
