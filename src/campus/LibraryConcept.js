import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * Concept library interior modelled on the owner's reference render: ribbon-like curved
 * bookshelves, a glazed planted court, round reading tables, desk rows and study pods.
 * Shown only while assets/models/library.glb is missing. Scale is real (metres) but the
 * layout is NOT the surveyed TSDC library.
 */
export function createLibraryConcept() {
  const W = 34, D = 22, WALL = 3, CAP = 0.12;
  const parts = { floor: [], wall: [], cap: [], wood: [], books: [], dark: [], white: [], leaf: [], lawn: [] };
  const box = (k, w, h, d, x, y, z, ry = 0) => {
    const g = new THREE.BoxGeometry(w, h, d);
    if (ry) g.rotateY(ry);
    parts[k].push(g.translate(x, y, z).toNonIndexed());
  };
  const cyl = (k, r, h, x, y, z, seg = 18) => parts[k].push(new THREE.CylinderGeometry(r, r, h, seg).translate(x, y, z).toNonIndexed());
  const group = new THREE.Group();
  group.name = 'library-concept';
  group.userData.isConcept = true;

  box('floor', W, 0.2, D, 0, 0.1, 0);
  // Perimeter walls cut at 3 m with black caps; the north wall is mostly glazing.
  const walls = [[W, 0.3, 0, D / 2], [0.3, D, -W / 2, 0], [0.3, D, W / 2, 0]];
  for (const [w, d, x, z] of walls) { box('wall', w, WALL, d, x, 0.2 + WALL / 2, z); box('cap', w + 0.02, CAP, d + 0.02, x, 0.2 + WALL + CAP / 2, z); }
  box('wall', W, 0.9, 0.3, 0, 0.65, -D / 2);
  box('cap', W, CAP, 0.32, 0, 1.1 + CAP / 2, -D / 2);
  for (let x = -W / 2; x <= W / 2; x += 2.4) box('dark', 0.08, WALL - 0.9, 0.08, x, 1.1 + (WALL - 0.9) / 2, -D / 2);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(W, WALL - 0.9), new THREE.MeshStandardMaterial({ color: '#cfe0ec', transparent: true, opacity: 0.25, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false }));
  glass.position.set(0, 1.1 + (WALL - 0.9) / 2, -D / 2);
  group.add(glass);

  // Two ribbon shelves: S-curves in plan, built from short segments with book bands.
  const ribbons = [
    [[-4, -6], [-1, -8], [3, -6], [4, -2], [2, 1], [5, 3], [9, 2], [11, -2], [14, -4]],
    [[-12, -2], [-14, -5], [-11, -7], [-7, -6], [-6, -2], [-8, 1], [-11, 2]],
  ];
  for (const pts of ribbons) {
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)));
    const n = Math.round(curve.getLength() / 0.5);
    for (let i = 0; i < n; i++) {
      const a = curve.getPoint(i / n), b = curve.getPoint((i + 1) / n);
      const len = a.distanceTo(b) + 0.04, ang = Math.atan2(b.x - a.x, b.z - a.z) + Math.PI / 2;
      const cx = (a.x + b.x) / 2, cz = (a.z + b.z) / 2;
      box('wood', len, 1.6, 0.7, cx, 1.0, cz, ang);
      box('books', len * 0.92, 0.32, 0.74, cx, 0.75, cz, ang);
      box('books', len * 0.92, 0.32, 0.74, cx, 1.3, cz, ang);
      box('wood', len, 0.06, 0.9, cx, 1.83, cz, ang);
    }
  }

  // Glazed planted court, as in the reference.
  box('lawn', 4.6, 0.25, 4.6, -6, 0.32, 5);
  for (const [w, d, x, z] of [[4.6, 0.06, -6, 2.7], [4.6, 0.06, -6, 7.3], [0.06, 4.6, -8.3, 5], [0.06, 4.6, -3.7, 5]]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(w, 3, d), glass.material);
    p.position.set(x, 1.7, z);
    group.add(p);
    box('dark', w + 0.04, 0.06, d + 0.04, x, 3.2, z);
  }
  for (const [x, z, s] of [[-6.5, 4.4, 1], [-5, 5.8, 0.8], [-7, 6.2, 0.7]]) {
    parts.wood.push(new THREE.CylinderGeometry(0.08 * s, 0.12 * s, 2 * s, 6).translate(x, 0.45 + s, z).toNonIndexed());
    parts.leaf.push(new THREE.IcosahedronGeometry(0.9 * s, 0).translate(x, 0.45 + 2.2 * s, z));
  }

  // Round tables with stools (west reading area).
  for (const [x, z] of [[-14, 6], [-11.5, 8], [-14, 9.5], [-11, 4.5], [-15, 2.5]]) {
    cyl('wood', 0.7, 0.06, x, 0.95, z); cyl('dark', 0.07, 0.75, x, 0.58, z, 8);
    for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2; cyl('wood', 0.22, 0.45, x + Math.cos(a) * 1.05, 0.42, z + Math.sin(a) * 1.05, 12); }
  }
  // Desk rows with monitors (east).
  for (let z = 4; z <= 9; z += 2.5) {
    box('wood', 7, 0.06, 0.9, 11, 0.95, z);
    for (let x = 8.2; x <= 13.8; x += 1.4) { box('dark', 0.55, 0.36, 0.05, x, 1.2, z - 0.25); box('dark', 0.42, 0.45, 0.42, x, 0.42, z + 0.75); }
    box('dark', 0.08, 0.75, 0.7, 7.6, 0.58, z); box('dark', 0.08, 0.75, 0.7, 14.4, 0.58, z);
  }
  // Straight stack rows (south-east).
  for (let x = 2; x <= 6; x += 1.6) { box('wood', 0.5, 2.1, 5, x, 1.25, 7); box('books', 0.54, 0.35, 4.7, x, 0.8, 7); box('books', 0.54, 0.35, 4.7, x, 1.5, 7); }
  // Central round seat and front desk.
  cyl('wood', 1.3, 0.45, 0, 0.42, 4.5, 28);
  box('white', 5, 1.05, 0.9, -1, 0.72, 9.6);
  box('dark', 1.6, 0.5, 0.6, -1, 1.5, 9.6);
  // Study pods along the south-west wall.
  for (const x of [-15, -11.6]) {
    for (const [w, d, ox, oz] of [[3.2, 0.06, 0, -1.4], [0.06, 2.8, -1.6, 0], [0.06, 2.8, 1.6, 0]]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(w, 2.6, d), glass.material);
      p.position.set(x + ox, 1.5, 9.4 + oz);
      group.add(p);
    }
    box('wood', 1.8, 0.06, 0.8, x, 0.95, 9.6);
  }

  const mats = {
    floor: new THREE.MeshStandardMaterial({ color: '#e9e8e5', roughness: 0.85 }),
    wall: new THREE.MeshStandardMaterial({ color: '#f7f6f3', roughness: 0.9 }),
    cap: new THREE.MeshStandardMaterial({ color: '#1c1e23', roughness: 0.6 }),
    wood: new THREE.MeshStandardMaterial({ color: '#d7b48a', roughness: 0.7 }),
    books: new THREE.MeshStandardMaterial({ map: booksTexture(), roughness: 0.85 }),
    dark: new THREE.MeshStandardMaterial({ color: '#30343b', roughness: 0.6 }),
    white: new THREE.MeshStandardMaterial({ color: '#fbfbfa', roughness: 0.5 }),
    leaf: new THREE.MeshStandardMaterial({ color: '#5f8f45', roughness: 0.9, flatShading: true }),
    lawn: new THREE.MeshStandardMaterial({ color: '#6f9b4b', roughness: 0.95 }),
  };
  for (const [k, list] of Object.entries(parts)) {
    if (!list.length) continue;
    const m = new THREE.Mesh(mergeGeometries(list), mats[k]);
    m.castShadow = k !== 'floor';
    m.receiveShadow = true;
    group.add(m);
    list.forEach((g) => g.dispose());
  }
  return group;
}

function booksTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 32;
  const g = c.getContext('2d');
  const hues = [8, 24, 38, 200, 215, 140, 350, 280, 45];
  for (let x = 0; x < 256;) {
    const w = 4 + Math.random() * 7;
    g.fillStyle = `hsl(${hues[(Math.random() * hues.length) | 0]}, ${30 + Math.random() * 35}%, ${35 + Math.random() * 30}%)`;
    g.fillRect(x, 4 + Math.random() * 6, w - 1, 32);
    x += w;
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.repeat.set(1.5, 1);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
