import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const SLAB = 0.45;
const WALL = 2.7;   // interior walls are drawn cut at 2.7 m, like a sectional axonometric
const CAP = 0.12;   // black wall tops: the "poché" line of an architectural drawing

/**
 * Concept building generated from data/floors.json (modelled on the owner's exploded
 * axonometric reference). Each floor is its own group so it can lift away while
 * staying aligned in plan. Geometry is merged per material per floor for speed.
 */
export class Building {
  constructor(spec) {
    this.spec = spec;
    this.W = spec.footprint.width;
    this.D = spec.footprint.depth;
    this.H = spec.floorHeight;
    this.gap = spec.explodeGap ?? 12;
    this.group = new THREE.Group();
    this.group.name = 'building';
    this.explode = 0;
    this.focus = -1;
    this.floors = spec.floors.map((f, i) => this.#makeFloor(f, i));
    this.pickables = this.floors.flatMap((f) => f.pickables);
  }

  #makeFloor(data, i) {
    const { W, D, H } = this;
    const g = new THREE.Group();
    g.position.y = i * H;
    this.group.add(g);

    const M = {
      slab: std('#efebe4', 0.85),
      finish: new THREE.MeshStandardMaterial({ map: floorTexture(data.terrace), roughness: 0.9, transparent: true }),
      wall: std('#f6f3ee', 0.9),
      cap: std('#1c1e23', 0.6),
      wood: std('#c9a578', 0.75),
      dark: std('#3a3f48', 0.7),
      steel: std('#b9bfc7', 0.4, 0.4),
      lawn: std('#8fb15a', 0.95),
      leaf: new THREE.MeshStandardMaterial({ color: '#6f9448', roughness: 0.9, flatShading: true, transparent: true }),
      people: new THREE.MeshStandardMaterial({ roughness: 0.8, transparent: true }),
      glass: new THREE.MeshStandardMaterial({
        color: '#b7c9d8', roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.28,
        emissive: '#ffad5a', emissiveIntensity: 0.18, depthWrite: false, side: THREE.DoubleSide,
      }),
      accent: new THREE.MeshBasicMaterial({ color: '#ffb547', transparent: true, opacity: 0 }),
    };
    const parts = Object.fromEntries(Object.keys(M).map((k) => [k, []]));
    const box = (mat, w, h, d, x, y, z, ry = 0) => {
      const geo = new THREE.BoxGeometry(w, h, d);
      if (ry) geo.rotateY(ry);
      geo.translate(x, y, z);
      parts[mat].push(geo);
    };
    const cyl = (mat, r, h, x, y, z, seg = 14) => parts[mat].push(new THREE.CylinderGeometry(r, r, h, seg).translate(x, y, z));

    const v = data.void;
    // Slab and floor finish with the courtyard / atrium hole cut out.
    const shape = new THREE.Shape();
    shape.moveTo(-W / 2, -D / 2); shape.lineTo(W / 2, -D / 2); shape.lineTo(W / 2, D / 2); shape.lineTo(-W / 2, D / 2); shape.closePath();
    if (v) {
      const hole = new THREE.Path();
      hole.moveTo(v.x - v.w / 2, -(v.z - v.d / 2)); hole.lineTo(v.x - v.w / 2, -(v.z + v.d / 2));
      hole.lineTo(v.x + v.w / 2, -(v.z + v.d / 2)); hole.lineTo(v.x + v.w / 2, -(v.z - v.d / 2)); hole.closePath();
      shape.holes.push(hole);
    }
    const slabGeo = new THREE.ExtrudeGeometry(shape, { depth: SLAB, bevelEnabled: false }).rotateX(-Math.PI / 2);
    const slab = new THREE.Mesh(slabGeo, M.slab);
    slab.castShadow = slab.receiveShadow = true;
    const finish = new THREE.Mesh(new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2), M.finish);
    finish.position.y = SLAB + 0.01;
    finish.receiveShadow = true;
    g.add(slab, finish);

    const outline = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(W + 0.4, SLAB + 0.1, D + 0.4)), M.accent);
    outline.position.y = SLAB / 2;
    g.add(outline);

    const y0 = SLAB;
    const fullH = H - SLAB;

    // ---------- Perimeter ----------
    if (data.terrace) {
      for (const [w, d, x, z] of [[W, 0.3, 0, -D / 2 + 0.15], [W, 0.3, 0, D / 2 - 0.15], [0.3, D, -W / 2 + 0.15, 0], [0.3, D, W / 2 - 0.15, 0]]) {
        box('wall', w, 1.1, d, x, y0 + 0.55, z);
        box('cap', w + 0.02, CAP, d + 0.02, x, y0 + 1.1 + CAP / 2, z);
      }
      // Planting strips along the parapet, as in the reference roof.
      for (const [w, d, x, z] of [[W - 2, 1.4, 0, -D / 2 + 1.1], [W - 2, 1.4, 0, D / 2 - 1.1], [1.4, D - 5, W / 2 - 1.1, 0]]) {
        box('lawn', w, 0.5, d, x, y0 + 0.25, z);
      }
    } else {
      this.#glassRun(box, M, g, -W / 2 + 0.3, D / 2 - 0.3, W / 2 - 0.3, D / 2 - 0.3, y0, fullH, 2.4);
      this.#glassRun(box, M, g, -W / 2 + 0.3, -D / 2 + 0.3, W / 2 - 0.3, -D / 2 + 0.3, y0, fullH, 2.4);
      this.#glassRun(box, M, g, W / 2 - 0.3, -D / 2 + 0.3, W / 2 - 0.3, D / 2 - 0.3, y0, fullH, 2.4);
      this.#glassRun(box, M, g, -W / 2 + 0.3, -D / 2 + 0.3, -W / 2 + 0.3, D / 2 - 0.3, y0, fullH, 2.4);
    }

    // ---------- Void edge ----------
    if (v && v.type === 'courtyard') {
      parts.lawn.push(new THREE.BoxGeometry(v.w, 0.1, v.d).translate(v.x, 0.05, v.z));
      this.#tree(parts, v.x + 2, v.z - 1, 1.25);
      this.#tree(parts, v.x - 5, v.z + 3, 0.8);
      box('wood', 3, 0.45, 0.6, v.x - 3, 0.35, v.z - 4.5);
      box('wood', 3, 0.45, 0.6, v.x + 5, 0.35, v.z + 4.5);
      // glazed edge to the corridor
      const x1 = v.x - v.w / 2, x2 = v.x + v.w / 2, z1 = v.z - v.d / 2, z2 = v.z + v.d / 2;
      for (const [a, b, c, d] of [[x1, z1, x2, z1], [x1, z2, x2, z2], [x1, z1, x1, z2], [x2, z1, x2, z2]]) this.#glassRun(box, M, g, a, b, c, d, y0, fullH, 2.2);
    } else if (v) {
      // atrium: glass balustrade with a dark handrail
      const x1 = v.x - v.w / 2, x2 = v.x + v.w / 2, z1 = v.z - v.d / 2, z2 = v.z + v.d / 2;
      for (const [w, d, x, z] of [[v.w, 0.06, v.x, z1], [v.w, 0.06, v.x, z2], [0.06, v.d, x1, v.z], [0.06, v.d, x2, v.z]]) {
        const p = new THREE.Mesh(new THREE.BoxGeometry(w, 1.05, d), M.glass);
        p.position.set(x, y0 + 0.55, z);
        g.add(p);
        box('dark', w + 0.05, 0.06, d + 0.05, x, y0 + 1.1, z);
      }
    }

    // ---------- Rooms ----------
    const walls = new Set();
    const wall = (ax, az, bx, bz) => {
      const key = [ax, az, bx, bz].map((n) => n.toFixed(1)).join();
      const key2 = [bx, bz, ax, az].map((n) => n.toFixed(1)).join();
      if (walls.has(key) || walls.has(key2)) return;
      walls.add(key);
      const onPerimeter = (Math.abs(ax - bx) < 0.01 && Math.abs(Math.abs(ax) - W / 2) < 0.7) || (Math.abs(az - bz) < 0.01 && Math.abs(Math.abs(az) - D / 2) < 0.7);
      if (onPerimeter && !data.terrace) return;
      const len = Math.hypot(bx - ax, bz - az), cx = (ax + bx) / 2, cz = (az + bz) / 2;
      const horiz = Math.abs(az - bz) < 0.01;
      box('wall', horiz ? len : 0.22, WALL, horiz ? 0.22 : len, cx, y0 + WALL / 2, cz);
      box('cap', horiz ? len + 0.02 : 0.26, CAP, horiz ? 0.26 : len + 0.02, cx, y0 + WALL + CAP / 2, cz);
    };

    for (const r of data.rooms) {
      const x1 = r.x - r.w / 2, x2 = r.x + r.w / 2, z1 = r.z - r.d / 2, z2 = r.z + r.d / 2;
      if (r.type === 'core') {
        const h = data.terrace ? 3.2 : fullH;
        box('wall', r.w, h, r.d, r.x, y0 + h / 2, r.z);
        box('cap', r.w + 0.04, CAP, r.d + 0.04, r.x, y0 + h + CAP / 2, r.z);
        continue;
      }
      // The side facing the courtyard/atrium is glazed; the rest are walls.
      const vx = v?.x ?? 0, vz = v?.z ?? 0;
      const dx = (r.x - vx) / r.w, dz = (r.z - vz) / r.d;
      let glassSide;
      if (Math.abs(dz) > Math.abs(dx)) glassSide = dz < 0 ? 'S' : 'N';
      else glassSide = dx < 0 ? 'E' : 'W';
      const sides = { N: [x1, z1, x2, z1], S: [x1, z2, x2, z2], W: [x1, z1, x1, z2], E: [x2, z1, x2, z2] };
      for (const [s, seg] of Object.entries(sides)) {
        if (s === glassSide) this.#glassRun(box, M, g, ...seg, y0, WALL, 2.0);
        else wall(...seg);
      }
      this.#furnish(box, cyl, r, y0);
    }

    if (data.terrace) {
      for (const [x, z] of [[10, -8], [20, -6], [10, 8], [20, 8], [-4, 12], [-4, -12]]) {
        box('wood', 2.2, 0.6, 2.2, x, y0 + 0.3, z);
        this.#tree(parts, x, z, 0.55, y0 + 0.6);
      }
      for (const [x, z] of [[14, 0], [24, 0], [6, -15], [16, 15]]) box('wood', 3.2, 0.45, 0.7, x, y0 + 0.3, z);
    }

    // ---------- Merge ----------
    for (const [k, list] of Object.entries(parts)) {
      if (!list.length) continue;
      const m = new THREE.Mesh(mergeGeometries(list.map((geo) => geo.index ? geo.toNonIndexed() : geo)), M[k]);
      m.castShadow = k !== 'glass';
      m.receiveShadow = true;
      g.add(m);
      list.forEach((geo) => geo.dispose());
    }

    // ---------- People on this floor ----------
    const people = this.#people(M.people, v, data.terrace ? 10 : 16);
    people.mesh.position.y = y0;
    g.add(people.mesh);

    const pickables = [slab, finish];
    for (const p of pickables) p.userData.floorIndex = i;
    const dimmable = ['slab', 'finish', 'wall', 'cap', 'wood', 'dark', 'steel', 'lawn', 'leaf', 'people'].map((k) => M[k]);

    return { data, index: i, group: g, mats: M, dimmable, outline, pickables, vis: 1, glow: 0, pins: [], people };
  }

  /** A straight run of glazing with mullions between two points. */
  #glassRun(box, M, g, ax, az, bx, bz, y0, h, step) {
    const len = Math.hypot(bx - ax, bz - az);
    if (len < 0.5) return;
    const horiz = Math.abs(az - bz) < 0.01;
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(len, h - 0.05), M.glass);
    pane.position.set((ax + bx) / 2, y0 + h / 2, (az + bz) / 2);
    if (!horiz) pane.rotation.y = Math.PI / 2;
    pane.renderOrder = 2;
    g.add(pane);
    const n = Math.max(1, Math.round(len / step));
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      box('dark', 0.08, h, 0.08, ax + (bx - ax) * t, y0 + h / 2, az + (bz - az) * t);
    }
    box('dark', horiz ? len : 0.1, 0.08, horiz ? 0.1 : len, (ax + bx) / 2, y0 + h - 0.04, (az + bz) / 2);
  }

  #tree(parts, x, z, s, base = 0) {
    parts.wood.push(new THREE.CylinderGeometry(0.16 * s, 0.24 * s, 3 * s, 6).translate(x, base + 1.5 * s, z));
    for (const [ox, oy, oz, r] of [[0, 3.6, 0, 1.7], [0.9, 3.0, 0.4, 1.2], [-0.8, 3.2, -0.5, 1.3]]) {
      parts.leaf.push(new THREE.IcosahedronGeometry(r * s, 0).translate(x + ox * s, base + oy * s, z + oz * s));
    }
  }

  #furnish(box, cyl, r, y) {
    const pad = 1.3;
    const x1 = r.x - r.w / 2 + pad, x2 = r.x + r.w / 2 - pad, z1 = r.z - r.d / 2 + pad, z2 = r.z + r.d / 2 - pad;
    const grid = (sx, sz, fn) => { for (let x = x1 + sx / 2; x <= x2 - sx / 2 + 1e-3; x += sx) for (let z = z1 + sz / 2; z <= z2 - sz / 2 + 1e-3; z += sz) fn(x, z); };
    switch (r.type) {
      case 'classroom':
        box('wood', Math.min(4, r.w - 4), 0.9, 0.15, r.x, y + 1.6, z1 - 0.9); // board
        grid(1.8, 1.7, (x, z) => { box('wood', 1.2, 0.08, 0.6, x, y + 0.75, z); box('dark', 0.08, 0.72, 0.5, x, y + 0.36, z); box('dark', 0.45, 0.45, 0.45, x, y + 0.23, z + 0.6); });
        break;
      case 'lab':
        for (let z = z1 + 1; z <= z2 - 0.5; z += 2.7) {
          box('steel', x2 - x1, 0.9, 0.8, r.x, y + 0.45, z);
          for (let x = x1 + 0.8; x <= x2 - 0.6; x += 1.3) { box('dark', 0.55, 0.38, 0.05, x, y + 1.15, z - 0.2); box('dark', 0.42, 0.45, 0.42, x, y + 0.23, z + 0.75); }
        }
        break;
      case 'library':
        for (let x = x1 + 0.5; x <= r.x - 0.5; x += 2.2) box('wood', 0.5, 2, z2 - z1 - 1, x, y + 1, r.z);
        grid(3, 3, (x, z) => { if (x > r.x + 0.5) { box('wood', 1.8, 0.08, 1.1, x, y + 0.75, z); box('dark', 0.08, 0.72, 0.8, x, y + 0.36, z); } });
        break;
      case 'cafe':
        grid(2.6, 2.6, (x, z) => { cyl('wood', 0.55, 0.06, x, y + 0.75, z); cyl('dark', 0.06, 0.72, x, y + 0.36, z, 6); for (const [ox, oz] of [[0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]]) cyl('dark', 0.2, 0.45, x + ox, y + 0.23, z + oz, 8); });
        break;
      case 'hall':
        box('wood', r.w - 2.6, 0.5, 2.2, r.x, y + 0.25, z1 + 1.1);
        for (let z = z1 + 3.4; z <= z2; z += 1.1) for (let x = x1; x <= x2; x += 0.65) box('dark', 0.5, 0.5, 0.5, x, y + 0.25, z);
        break;
      case 'office':
        grid(3.2, 3, (x, z) => { box('wood', 1.6, 0.08, 0.8, x, y + 0.75, z); box('dark', 0.08, 0.72, 0.6, x, y + 0.36, z); box('dark', 0.5, 0.45, 0.5, x, y + 0.23, z + 0.75); });
        break;
      case 'kitchen':
        box('steel', x2 - x1, 0.9, 0.75, r.x, y + 0.45, z1 + 0.4);
        box('steel', 0.75, 0.9, z2 - z1, x1 + 0.4, y + 0.45, r.z);
        for (let x = x1 + 3; x <= x2 - 2; x += 4) box('steel', 2.6, 0.9, 1.2, x, y + 0.45, r.z + 1);
        break;
      case 'lobby':
        box('wood', 4, 1.1, 0.8, r.x, y + 0.55, r.z - 1);
        box('dark', 3, 0.45, 0.9, r.x - 2, y + 0.23, r.z + 3);
        box('dark', 3, 0.45, 0.9, r.x + 2.5, y + 0.23, r.z + 3);
        break;
    }
  }

  /** Figures walking a corridor loop around the void, with occasional stops. */
  #people(mat, v, n) {
    const geo = new THREE.CapsuleGeometry(0.22, 0.95, 3, 8).translate(0, 0.7, 0);
    const mesh = new THREE.InstancedMesh(geo, mat, n);
    mesh.castShadow = true;
    const palette = ['#2f3a4c', '#b3563c', '#d9a441', '#6f8a9e', '#8c6d9e', '#e8e2d8', '#3f5f4a', '#c86b85'];
    const vw = (v?.w ?? 16) + 3.4, vd = (v?.d ?? 12) + 3.4;
    const walkers = [];
    for (let k = 0; k < n; k++) {
      walkers.push({ cx: v?.x ?? 0, cz: v?.z ?? 0, w: vw + Math.random() * 1.2, d: vd + Math.random() * 1.2, s: Math.random(), speed: (0.8 + Math.random() * 0.6) * (Math.random() < 0.5 ? 1 : -1), pause: Math.random() < 0.3 ? 99 : 0, phase: Math.random() * 9 });
      mesh.setColorAt(k, new THREE.Color(palette[k % palette.length]));
    }
    return { mesh, walkers };
  }

  addPins(floorIndex, pins) {
    const f = this.floors[floorIndex];
    if (!f) return [];
    return (f.pins = pins.map((p) => {
      const pin = new THREE.Group();
      const mat = new THREE.MeshBasicMaterial({ color: '#ffb547', transparent: true, opacity: 0, depthTest: false });
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.55, 20, 12), mat);
      head.position.y = 4.4;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.6, 6), mat);
      stem.position.y = 2.6;
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.05, 32).rotateX(-Math.PI / 2), mat);
      ring.position.y = 0.05;
      for (const m of [head, stem, ring]) m.renderOrder = 5;
      pin.add(head, stem, ring);
      pin.position.set(p.x, SLAB, p.z);
      pin.userData = { label: p.label, mat, ring };
      f.group.add(pin);
      return pin;
    }));
  }

  floorY(i) { return this.floors[i].group.position.y + SLAB; }

  update(dt, time) {
    const k = 1 - Math.exp(-dt * 6);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    for (const f of this.floors) {
      f.group.position.y = f.index * this.H + this.explode * f.index * this.gap;
      const tv = this.focus < 0 || this.focus === f.index ? 1 : 0.14;
      f.vis += (tv - f.vis) * k;
      f.glow += ((this.focus === f.index ? 1 : 0) - f.glow) * k;
      for (const m of f.dimmable) { m.opacity = f.vis; m.depthWrite = f.vis > 0.95; }
      f.mats.glass.opacity = 0.28 * f.vis;
      f.mats.glass.emissiveIntensity = 0.18 + f.glow * 0.3;
      f.mats.accent.opacity = f.glow * (0.65 + 0.35 * Math.sin(time * 3));
      for (const pin of f.pins) pin.userData.ring.scale.setScalar(1 + 0.25 * Math.sin(time * 2.5 + pin.position.x));

      const { mesh, walkers } = f.people;
      walkers.forEach((w, i) => {
        const per = 2 * (w.w + w.d);
        if (w.pause > 0 && w.pause < 90) w.pause -= dt;
        else if (w.pause <= 0) {
          w.s = (w.s + (w.speed * dt) / per + 1) % 1;
          if (Math.random() < dt * 0.05) w.pause = 1 + Math.random() * 3;
        }
        let d = w.s * per, x, z, dir;
        if (d < w.w) { x = -w.w / 2 + d; z = -w.d / 2; dir = Math.PI / 2; }
        else if ((d -= w.w) < w.d) { x = w.w / 2; z = -w.d / 2 + d; dir = 0; }
        else if ((d -= w.d) < w.w) { x = w.w / 2 - d; z = w.d / 2; dir = -Math.PI / 2; }
        else { d -= w.w; x = -w.w / 2; z = w.d / 2 - d; dir = Math.PI; }
        if (w.speed < 0) dir += Math.PI;
        const bob = w.pause > 0 ? 0 : Math.abs(Math.sin(time * 7 + w.phase)) * 0.05;
        mesh.setMatrixAt(i, m4.compose(p.set(w.cx + x, bob, w.cz + z), q.setFromAxisAngle(up, dir), s));
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
  }

  setPinOpacity(a) {
    for (const f of this.floors) for (const pin of f.pins) pin.userData.mat.opacity = a;
  }
}

function std(color, roughness, metalness = 0) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, transparent: true });
}

function floorTexture(terrace) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = terrace ? '#d9cbb6' : '#e7e4de';
  g.fillRect(0, 0, 256, 256);
  if (terrace) {
    // timber decking boards
    for (let y = 0; y < 256; y += 16) { g.fillStyle = `rgba(120,90,60,${0.05 + Math.random() * 0.06})`; g.fillRect(0, y, 256, 14); }
  } else {
    g.strokeStyle = 'rgba(80,75,70,0.08)';
    for (let i = 0; i <= 256; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / 4, 1 / 4); // ShapeGeometry UVs are in metres → one tile per 4 m
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
