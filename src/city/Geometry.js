import * as THREE from 'three';
import { segmentProjection } from './RoadNetwork.js';
import { distance, DESTINATIONS } from './config.js';

import { box, cylinder } from './MeshPrimitives.js';
export { box, cylinder } from './MeshPrimitives.js';
export { buildFieldCar as buildCar } from './FieldCar.js';

function ribbon(points, inner, outer, y) {
  const positions = [], uvs = [];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i], length = distance(a, b), nx = -(b.z - a.z) / length, nz = (b.x - a.x) / length;
    const v = [a.x + nx * inner, y, a.z + nz * inner, b.x + nx * inner, y, b.z + nz * inner, b.x + nx * outer, y, b.z + nz * outer, a.x + nx * outer, y, a.z + nz * outer];
    for (const j of (outer>inner?[0,2,1,0,3,2]:[0,1,2,0,2,3])) { positions.push(v[j * 3], v[j * 3 + 1], v[j * 3 + 2]); uvs.push(v[j * 3], v[j * 3 + 2]); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.computeVertexNormals(); return g;
}
function mesh(parent, geometry, material) { const m = new THREE.Mesh(geometry, material); m.receiveShadow = true; parent.add(m); return m; }

export function buildStreet(parent, roads, m) {
  box(parent, m.lawn, 900, .6, 900, 0, -.36, 0).castShadow=false;
  for (const path of roads.paths) {
    // Sidewalk sections are omitted where a connected road/driveway crosses them.
    mesh(parent, ribbon(path.points, -path.halfWidth, path.halfWidth, .015), m.road);
    // Round ends and bends match RoadNetwork.contains()'s swept-radius contract.
    // Their world-space UVs match the ribbons, including at overlapping junctions.
    for(let i=0;i<path.points.length;i++){
      const p=path.points[i],a=path.points[i-1],b=path.points[i+1];
      if(a&&b&&Math.abs((p.x-a.x)*(b.z-p.z)-(p.z-a.z)*(b.x-p.x))<.00001)continue;
      const g=new THREE.CircleGeometry(path.halfWidth,24).rotateX(-Math.PI/2),pos=g.attributes.position,uv=[];
      for(let j=0;j<pos.count;j++)uv.push(pos.getX(j)+p.x,pos.getZ(j)+p.z);
      g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));const cap=mesh(parent,g,m.road);cap.position.set(p.x,.019,p.z);
    }
    for (let i = 1; i < path.points.length; i++) {
      const a = path.points[i - 1], b = path.points[i], len = distance(a, b), nx = -(b.z - a.z) / len, nz = (b.x - a.x) / len;
      if (path.kind === 'bay') continue;
      for (const side of [-1, 1]) {
        const offset = path.halfWidth + 1.5, p = { x: (a.x + b.x) / 2 + nx * offset * side, z: (a.z + b.z) / 2 + nz * offset * side };
        const intersects = roads.paths.some(other => other !== path && other.points.some((v, j) => j && distance(p, segmentProjection(p, other.points[j - 1], v)) < other.halfWidth + 1));
        if (!intersects) {
          mesh(parent, ribbon([a, b], path.halfWidth * side, (path.halfWidth + 3) * side, .14), m.concrete);
          const kerb = box(parent, m.paper, .18, .22, len, (a.x + b.x) / 2 + nx * (path.halfWidth + .1) * side, .09, (a.z + b.z) / 2 + nz * (path.halfWidth + .1) * side);
          kerb.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
        }
      }
      if (path.kind === 'road' && i % 4 === 0) { const dash = box(parent, m.paper, .12, .015, Math.min(2.2, len), (a.x + b.x) / 2, .03, (a.z + b.z) / 2); dash.rotation.y = Math.atan2(b.x - a.x, b.z - a.z); dash.castShadow = false; }
    }
  }
  // Recognisable arrival plaza: paving, route inlay, sculpture, seating.
  box(parent, m.paper, 38, .15, 24, 0, .015, 29);
  box(parent, m.red, 32, .025, .35, 0, .1, 29);
  const sculpture = new THREE.Group(); sculpture.position.set(0, .12, 26); parent.add(sculpture);
  const left = box(sculpture, m.red, .7, 5, 1, -1.1, 2.5); left.rotation.z = .4;
  const right = box(sculpture, m.red, .7, 6.5, 1, 1.1, 3.1); right.rotation.z = -.4;
  const title = new THREE.Mesh(new THREE.PlaneGeometry(15, 3.75), m.sign('ENVISION', { subtitle: 'TAKE YOUR OWN ROUTE' })); title.rotation.x = -Math.PI / 2; title.position.set(0, .105, 35); parent.add(title);
  for (let x = -13; x <= 13; x += 26) { box(parent, m.sage, 5, .4, 1.2, x, .55, 29); box(parent, m.ink, .2, .5, 1.1, x - 1.7, .25, 29); box(parent, m.ink, .2, .5, 1.1, x + 1.7, .25, 29); }
  for (let x = -2.8; x <= 2.8; x += .8) box(parent, m.paper, .45, .012, 2.8, x, .038, 57);
  // Low-detail infrastructure: deterministic placement, no random city blocks.
  for (const x of [-68, 68]) for (const z of [-32, -12, 20, 37]) {
    cylinder(parent, m.ink, .12, 5.3, x, 2.65, z);
    box(parent, m.ink, 1.8, .12, .18, x, 5.3, z);
    box(parent, m.paper, .6, .1, .35, x + .6, 5.2, z);
  }
  for (const [x, z] of [[-58, 25], [58, 25], [-58, -25], [58, -25], [-16, -26], [16, -26], [20, 30], [-20, 30]]) {
    cylinder(parent, m.roof, .22, 3.4, x, 1.8, z);
  }
  for (const d of DESTINATIONS) {
    const bay = new THREE.Group(); bay.position.set(d.bay.x, .04, d.bay.z); bay.rotation.y = -d.bay.yaw; parent.add(bay);
    for (const x of [-2.8, 2.8]) box(bay, m.yellow, .12, .025, 8.6, x, 0);
    for (const z of [-4.3, 4.3]) box(bay, m.yellow, 5.6, .025, .12, 0, 0, z);
    const dx = d.entrance.x - d.bay.x, dz = d.entrance.z - d.bay.z, length = Math.hypot(dx, dz), direction = Math.atan2(dx, dz);
    const walk = box(parent, m.concrete, 3.4, .14, Math.max(1, length - 3.5), d.bay.x + dx * (.5 + 1.75 / length), .07, d.bay.z + dz * (.5 + 1.75 / length)); walk.rotation.y = direction;
  }
}
