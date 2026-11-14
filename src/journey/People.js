import * as THREE from 'three';

/**
 * Human-shaped characters. Each person is built from articulated parts (head, hair, eyes, torso,
 * two legs with shoes, two arms with hands) drawn as instanced meshes, with a walk cycle, idle
 * sway, a wave, and head/body turning toward the camera when you talk to them.
 *
 * They are fictional sample characters (names and lines are made up), not real TSDC people.
 * Interactive: hover to highlight, click to start a conversation (see main.js for the card).
 */
const SKIN = ['#f3d2b3', '#e7b88f', '#d09a70', '#b17a52', '#8a5a38', '#5f3b24'];
const HAIR = ['#14100d', '#241a13', '#3a281b', '#5d4128', '#8d6b3f', '#c2ab74', '#0c0c0c', '#4a2323'];
const PANTS = ['#2a3140', '#3a4152', '#4b505d', '#1e2330', '#6a5b4b', '#7b8a9b', '#2f3a30'];
const SHOES = ['#f2efe9', '#202226', '#8c3b2a', '#2b3a55'];
const NAMES = ['Aarav', 'Diya', 'Rohan', 'Sneha', 'Kabir', 'Ananya', 'Vihaan', 'Isha', 'Arjun', 'Meera', 'Yash', 'Riya', 'Neel', 'Tara', 'Sahil', 'Pooja', 'Dev', 'Kavya', 'Om', 'Nisha', 'Rahul', 'Simran', 'Karan', 'Zoya', 'Aditya', 'Mansi', 'Harsh', 'Naina'];

const ROLES = {
  volunteer: { label: 'Volunteer', shirts: ['#ff8a1f', '#ff9a3c'], line: (z, ev) => `I'm helping out for ${ev.name}. Ask me anything.` },
  student: { label: 'Student', shirts: ['#e8e2d8', '#6f8a9e', '#3f5f4a', '#b3563c', '#2f3a4c'], line: (z, ev) => `I'm here for ${ev.name}. Haven't decided where to go first.` },
  gamer: { label: 'Gamer', shirts: ['#5b3a8c', '#2b2f3a', '#8c3a6a'], line: () => `I came for the games. Nothing beats a good tournament.` },
  coder: { label: 'Coder', shirts: ['#1d2a3a', '#25384d', '#2f2f35'], line: () => `Laptop, charger, snacks. I'm set for the tech side.` },
  performer: { label: 'Performer', shirts: ['#d9a441', '#c4455f', '#6b8f5a', '#e07b39'], line: () => `Warming up for the stage. Nervous and excited.` },
  organiser: { label: 'Organiser', shirts: ['#2c3340', '#1f4a5a'], line: (z, ev) => `I'm on the ${ev.name} organising team. Lots to coordinate.` },
};

export class People {
  /**
   * @param {{spec:object, campusSpec:object, event:object, isTouch:boolean}} o
   */
  constructor({ spec, campusSpec = {}, event = {}, isTouch = false }) {
    this.group = new THREE.Group();
    this.group.name = 'people';
    this.event = { name: 'ENVISION', ...event };
    this.npcs = [];
    this.time = 0;
    this.hover = -1;
    this.active = -1;
    this.camPos = new THREE.Vector3(0, 100, 0);

    const W = spec.footprint.width, D = spec.footprint.depth;
    const portal = campusSpec.portal;
    const zones = campusSpec.zones || [];
    const rnd = mulberry(21);
    const pick = (a) => a[(rnd() * a.length) | 0];
    let nameIx = 0;

    const make = (role, extra) => {
      const R = ROLES[role];
      this.npcs.push({
        id: this.npcs.length,
        name: NAMES[nameIx++ % NAMES.length],
        role, roleLabel: R.label,
        skin: pick(SKIN), hair: pick(HAIR), shirt: pick(R.shirts), pants: pick(PANTS), shoe: pick(SHOES),
        h: 0.9 + rnd() * 0.2, gait: 0.85 + rnd() * 0.35,
        yaw: rnd() * 6.28, phase: rnd() * 10, wave: 0, talk: 0, zone: null, mode: 'idle', x: 0, z: 0,
        ...extra,
      });
    };

    // Walkers circling the building.
    const walkers = isTouch ? 18 : 28;
    for (let i = 0; i < walkers; i++) {
      const off = 3 + rnd() * 10;
      make(pick(['student', 'student', 'volunteer', 'gamer', 'coder', 'performer']), {
        mode: 'walk', w: W + off * 2, d: D + off * 2, s: rnd(), speed: (0.9 + rnd() * 0.7) * (rnd() < 0.5 ? 1 : -1), pause: 0,
      });
    }
    // Small chatting groups on the plaza.
    const groups = isTouch ? 6 : 10;
    for (let g = 0; g < groups; g++) {
      let cx, cz;
      do { cx = (rnd() - 0.5) * (W + 14); cz = D / 2 + 6 + rnd() * 20; } while (portal && Math.hypot(cx - portal.x, cz - portal.z) < 11);
      const n = 3 + ((rnd() * 2) | 0);
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 + g;
        const x = cx + Math.cos(a) * 1.1, z = cz + Math.sin(a) * 1.1;
        make(pick(['student', 'student', 'organiser', 'volunteer', 'gamer']), { mode: 'stand', x, z, yaw: Math.atan2(cx - x, cz - z) });
      }
    }
    // A few people at each campus zone.
    for (const zn of zones) {
      const role = { tower: 'coder', arena: 'gamer', stage: 'performer', food: 'student', pitch: 'student' }[zn.type] || 'volunteer';
      for (let k = 0; k < (isTouch ? 2 : 4); k++) {
        const a = rnd() * 6.28, r = 11 + rnd() * 5;
        const x = zn.x + Math.cos(a) * r, z = zn.z + Math.sin(a) * r;
        make(k === 0 ? 'volunteer' : role, { mode: 'stand', zone: zn.id, x, z, yaw: Math.atan2(zn.x - x, zn.z - z) });
      }
    }
    this.#build();
  }

  #build() {
    const n = this.npcs.length;
    const mat = () => new THREE.MeshStandardMaterial({ roughness: 0.78 });
    const g = (geo) => geo;
    const legGeo = new THREE.CapsuleGeometry(0.075, 0.72, 3, 8).translate(0, -0.435, 0);
    const armGeo = new THREE.CapsuleGeometry(0.05, 0.46, 3, 8).translate(0, -0.28, 0);
    const defs = {
      head: [g(new THREE.SphereGeometry(0.105, 14, 12).scale(0.92, 1.12, 1)), n],
      hair: [g(new THREE.SphereGeometry(0.114, 14, 12).scale(0.94, 1.1, 1.02)), n],
      eyes: [g(new THREE.SphereGeometry(0.012, 6, 5)), n * 2],
      torso: [g(new THREE.CapsuleGeometry(0.17, 0.28, 4, 10).scale(1, 1, 0.64)), n],
      legs: [legGeo, n * 2],
      feet: [g(new THREE.BoxGeometry(0.1, 0.07, 0.26).translate(0, -0.84, 0.06)), n * 2],
      arms: [armGeo, n * 2],
      hands: [g(new THREE.SphereGeometry(0.047, 8, 6).translate(0, -0.6, 0)), n * 2],
    };
    this.parts = {};
    for (const [k, [geo, count]] of Object.entries(defs)) {
      const m = new THREE.InstancedMesh(geo, mat(), count);
      m.castShadow = k !== 'eyes' && k !== 'hands';
      m.frustumCulled = false;
      m.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 600); // people move: keep the ray test valid
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      this.parts[k] = m;
      this.group.add(m);
    }
    const col = new THREE.Color();
    this.npcs.forEach((p, i) => {
      this.parts.head.setColorAt(i, col.set(p.skin));
      this.parts.hair.setColorAt(i, col.set(p.hair));
      this.parts.torso.setColorAt(i, col.set(p.shirt));
      this.parts.eyes.setColorAt(i * 2, col.set('#1a1412')); this.parts.eyes.setColorAt(i * 2 + 1, col.set('#1a1412'));
      for (const s of [0, 1]) {
        this.parts.legs.setColorAt(i * 2 + s, col.set(p.pants));
        this.parts.feet.setColorAt(i * 2 + s, col.set(p.shoe));
        this.parts.arms.setColorAt(i * 2 + s, col.set(p.shirt));
        this.parts.hands.setColorAt(i * 2 + s, col.set(p.skin));
      }
    });
    for (const m of Object.values(this.parts)) m.instanceColor.needsUpdate = true;
    this.pickMeshes = [this.parts.torso, this.parts.head, this.parts.legs];
  }

  /** Ray test. Returns the npc under the pointer, or null. */
  pick(raycaster) {
    const hits = raycaster.intersectObjects(this.pickMeshes, false);
    if (!hits.length) return null;
    const h = hits[0];
    this.lastDist = h.distance;
    const i = h.object === this.parts.legs ? h.instanceId >> 1 : h.instanceId;
    return this.npcs[i] || null;
  }

  setHover(npc) {
    const id = npc ? npc.id : -1;
    if (id === this.hover) return;
    const t = this.parts.torso, c = new THREE.Color();
    if (this.hover >= 0) t.setColorAt(this.hover, c.set(this.npcs[this.hover].shirt));
    if (id >= 0) t.setColorAt(id, c.set(this.npcs[id].shirt).lerp(new THREE.Color('#ffffff'), 0.45));
    t.instanceColor.needsUpdate = true;
    this.hover = id;
  }

  /** Start/stop a conversation: the person stops, faces the camera and waves. */
  talkTo(npc) {
    if (this.active >= 0) this.npcs[this.active].talk = 0;
    this.active = npc ? npc.id : -1;
    if (npc) { npc.talk = 1; npc.wave = 0; }
  }

  headWorld(npc, out) { return out.set(npc.x, 1.85 * npc.h + 0.2, npc.z); }

  line(npc, zone) {
    return ROLES[npc.role].line(zone, this.event);
  }

  update(dt, time, cameraPos) {
    this.time = time;
    this.camPos.copy(cameraPos);
    const P = this.parts, root = M.root, up = Y_AXIS;
    this.npcs.forEach((p, i) => {
      let moving = 0;
      const talking = p.talk > 0;
      if (p.mode === 'walk') {
        if (p.pause > 0) p.pause -= dt;
        if (!talking && p.pause <= 0) {
          const per = 2 * (p.w + p.d);
          p.s = (p.s + (p.speed * dt) / per + 1) % 1;
          if (Math.random() < dt * 0.04) p.pause = 1 + Math.random() * 3;
          moving = 1;
        }
        const a = rectPos(p, p.s), b = rectPos(p, (p.s + 0.002 * Math.sign(p.speed) + 1) % 1);
        p.x = a[0]; p.z = a[1];
        if (!talking) p.targetYaw = Math.atan2(b[0] - a[0], b[1] - a[1]);
      }
      if (talking) p.targetYaw = Math.atan2(this.camPos.x - p.x, this.camPos.z - p.z);
      else if (p.mode !== 'walk') p.targetYaw = p.yaw0 ??= p.yaw;
      p.yaw += shortest(p.targetYaw - p.yaw) * Math.min(1, dt * (talking ? 6 : 8));
      if (moving) p.phase += dt * 6.4 * p.gait; else p.phase += dt * 0.9;

      const sw = moving ? Math.sin(p.phase) : 0;
      const idle = Math.sin(this.time * 1.3 + i) * 0.03;
      const bob = moving ? Math.abs(Math.cos(p.phase)) * 0.035 : 0;
      if (talking) p.wave += dt;
      const waving = talking && p.wave < 3.2;

      // root: position, yaw and height scale
      root.compose(V.set(p.x, bob * p.h, p.z), Q.setFromAxisAngle(up, p.yaw), S.set(p.h, p.h, p.h));

      const lean = moving ? 0.06 : 0;
      put(P.torso, i, root, 0, 1.2, 0, lean + idle * 0.5, 0, 0);
      // head turns slightly toward the camera when talking, otherwise a lazy look-around
      const look = talking ? clampAng(shortest(Math.atan2(this.camPos.x - p.x, this.camPos.z - p.z) - p.yaw), 0.9) : Math.sin(this.time * 0.5 + i * 2) * 0.35 * (moving ? 0.3 : 1);
      put(P.head, i, root, 0, 1.6, 0.0, 0, look, 0);
      put(P.hair, i, root, 0, 1.625, -0.012, 0, look, 0);
      for (const s of [0, 1]) {
        const side = s ? 1 : -1;
        // eyes sit on the face and turn with the head
        eyeAt(P.eyes, i * 2 + s, root, 1.62, side * 0.04, look);
        const legA = moving ? side * sw * 0.55 : side * 0.02;
        put(P.legs, i * 2 + s, root, side * 0.085, 0.9, 0, legA, 0, 0);
        put(P.feet, i * 2 + s, root, side * 0.085, 0.9, 0, legA, 0, 0);
        let armX = moving ? -side * sw * 0.5 : Math.sin(this.time * 1.1 + i + s) * 0.04;
        let armZ = -side * 0.07;
        if (s === 1 && waving) { armX = -2.5 + Math.sin(this.time * 9) * 0.35; armZ = -0.3; }
        put(P.arms, i * 2 + s, root, side * 0.215, 1.42, 0, armX, 0, armZ);
        put(P.hands, i * 2 + s, root, side * 0.215, 1.42, 0, armX, 0, armZ);
      }
    });
    for (const m of Object.values(P)) m.instanceMatrix.needsUpdate = true;
  }
}

/* ---------- helpers ---------- */
const Y_AXIS = new THREE.Vector3(0, 1, 0);
const V = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), E = new THREE.Euler();
const M = { root: new THREE.Matrix4(), local: new THREE.Matrix4(), out: new THREE.Matrix4() };

/** Place one instance of a part: pivot offset (px,py,pz) and rotation about x/y/z. */
function put(mesh, idx, root, px, py, pz, rx = 0, ry = 0, rz = 0) {
  E.set(rx, ry, rz);
  M.local.makeRotationFromEuler(E).setPosition(px, py, pz);
  M.out.multiplyMatrices(root, M.local);
  mesh.setMatrixAt(idx, M.out);
}

function eyeAt(mesh, idx, root, y, x, look) {
  // Rotate the eye offset around the head's vertical axis.
  const c = Math.cos(look), s = Math.sin(look);
  const lx = x * c + 0.098 * s, lz = -x * s + 0.098 * c;
  M.local.makeTranslation(lx, y, lz);
  M.out.multiplyMatrices(root, M.local);
  mesh.setMatrixAt(idx, M.out);
}

function rectPos(p, s) {
  const per = 2 * (p.w + p.d);
  let d = s * per;
  if (d < p.w) return [-p.w / 2 + d, -p.d / 2];
  if ((d -= p.w) < p.d) return [p.w / 2, -p.d / 2 + d];
  if ((d -= p.d) < p.w) return [p.w / 2 - d, p.d / 2];
  d -= p.w;
  return [-p.w / 2, p.d / 2 - d];
}

function shortest(a) { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; }
function clampAng(a, m) { return Math.max(-m, Math.min(m, a)); }
function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
