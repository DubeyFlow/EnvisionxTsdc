import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * The campus around the building: roads, red-brick blocks, parks, five event-zone landmarks with
 * light beams, and the glowing registration ring. Everything here is a CONCEPT from the reference
 * image (see data/campus.json). Filler blocks are generated, not mapped.
 */
const XS = [-170, -110, -64, 64, 110, 170];
const ZS = [-170, -100, -52, 68, 110, 170];
const ROAD = 7;
const WALLS = ['#b4543b', '#a94a36', '#c0634a', '#9c4533', '#c9a27c', '#8f6f58'];

function mulberry(a) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export class Campus {
  constructor(spec = {}) {
    const rnd = mulberry(7);
    this.group = new THREE.Group();
    this.group.name = 'campus';
    this.zones = [];
    this.pickables = [];
    this.fade = [];
    this.opacity = 0;
    this.markers = new THREE.Group();
    this.markers.visible = false;
    this.group.add(this.markers);
    this.portalSpec = spec.portal || { x: 0, z: 46, label: 'Register for ENVISION' };
    const zones = spec.zones || [];

    this.#ground();
    this.#roads();
    const rects = this.#blocks(rnd, zones);
    this.#trees(rnd, rects, zones);
    zones.forEach((z) => this.#zone(z));
    this.#portal();
  }

  #ground() {
    const lawn = new THREE.Mesh(new THREE.CircleGeometry(215, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#566a45', roughness: 1 }));
    lawn.position.y = -0.55;
    lawn.receiveShadow = false;
    this.group.add(lawn);
  }

  #roads() {
    const tex = roadTexture();
    const parts = [];
    for (const x of XS) { const g = new THREE.PlaneGeometry(345, ROAD); g.attributes.uv.array.forEach((_, i, a) => { if (i % 2 === 0) a[i] *= 345 / 14; }); g.rotateX(-Math.PI / 2).rotateY(Math.PI / 2).translate(x, -0.45, 0); parts.push(g); }
    for (const z of ZS) { const g = new THREE.PlaneGeometry(345, ROAD); g.attributes.uv.array.forEach((_, i, a) => { if (i % 2 === 0) a[i] *= 345 / 14; }); g.rotateX(-Math.PI / 2).translate(0, -0.44, z); parts.push(g); }
    const m = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }));
    this.group.add(m);
    parts.forEach((g) => g.dispose());
  }

  /** Brick blocks with lit windows. Cells holding a zone, the plinth, or the central avenue are left clear. */
  #blocks(rnd, zones) {
    const rects = [];
    const parts = [];
    const win = windowTextures();
    for (let i = 0; i < XS.length - 1; i++) for (let j = 0; j < ZS.length - 1; j++) {
      const x0 = XS[i], x1 = XS[i + 1], z0 = ZS[j], z1 = ZS[j + 1];
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      if (x0 === -64) continue;                               // central avenue column + plinth
      if (zones.some((z) => z.x > x0 && z.x < x1 && z.z > z0 && z.z < z1)) { rects.push([x0 + 6, x1 - 6, z0 + 6, z1 - 6]); continue; }
      const nx = Math.max(1, Math.round((x1 - x0 - 2 * ROAD) / 24)), nz = Math.max(1, Math.round((z1 - z0 - 2 * ROAD) / 24));
      const cw = (x1 - x0 - ROAD - 8) / nx, cd = (z1 - z0 - ROAD - 8) / nz;
      for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) {
        if (rnd() < 0.18) continue;
        const w = cw - 3 - rnd() * 4, d = cd - 3 - rnd() * 4;
        const h = 7 + rnd() * 20 * (rnd() < 0.25 ? 1.6 : 1);
        const x = x0 + ROAD / 2 + 4 + cw * (a + 0.5) + (rnd() - 0.5), z = z0 + ROAD / 2 + 4 + cd * (b + 0.5) + (rnd() - 0.5);
        parts.push(wallBox(w, h, d, x, z, WALLS[(rnd() * WALLS.length) | 0]));
        rects.push([x - w / 2 - 1, x + w / 2 + 1, z - d / 2 - 1, z + d / 2 + 1]);
      }
      void cx; void cz;
    }
    const mesh = new THREE.Mesh(
      mergeGeometries(parts),
      new THREE.MeshStandardMaterial({ map: win.albedo, emissiveMap: win.glow, emissive: '#ffcf8a', emissiveIntensity: 1.1, vertexColors: true, roughness: 0.85 })
    );
    this.group.add(mesh);
    parts.forEach((g) => g.dispose());
    return rects;
  }

  #trees(rnd, rects, zones) {
    const pts = [];
    const free = (x, z) => !rects.some(([a, b, c, d]) => x > a && x < b && z > c && z < d) && !zones.some((q) => Math.hypot(q.x - x, q.z - z) < 22);
    for (let n = 0; n < 700 && pts.length < 170; n++) {
      const x = (rnd() - 0.5) * 330, z = (rnd() - 0.5) * 330;
      if (Math.abs(x) < 60 && z > -56 && z < 62) continue;         // plinth
      if (XS.some((v) => Math.abs(x - v) < ROAD / 2 + 1) || ZS.some((v) => Math.abs(z - v) < ROAD / 2 + 1)) continue;
      if (free(x, z)) pts.push([x, z, 0.8 + rnd() * 0.7]);
    }
    const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.3, 2.6, 6), new THREE.MeshStandardMaterial({ color: '#4a3a2c' }), pts.length);
    const crown = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.1, 1), new THREE.MeshStandardMaterial({ color: '#5f7752', roughness: 0.9, flatShading: true }), pts.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
    pts.forEach(([x, z, k], i) => {
      trunk.setMatrixAt(i, m.compose(p.set(x, 1.3 * k, z), q.identity(), s.setScalar(k)));
      crown.setMatrixAt(i, m.compose(p.set(x, 3.8 * k, z), q.identity(), s.set(k, k * 1.15, k)));
      crown.setColorAt(i, new THREE.Color().setHSL(0.26 + rnd() * 0.07, 0.3, 0.3 + rnd() * 0.1));
    });
    this.group.add(trunk, crown);
  }

  #zone(z) {
    const g = new THREE.Group();
    g.position.set(z.x, 0, z.z);
    const col = new THREE.Color(z.color);
    LANDMARKS[z.type]?.(g, col);
    this.group.add(g);

    const mk = new THREE.Group();
    mk.position.set(z.x, 0, z.z);
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(2.2, 2.2, 30, 24, 1, true).translate(0, 15, 0),
      this.#glow(col, beamTexture())
    );
    const ring = new THREE.Mesh(new THREE.TorusGeometry(7.5, 0.28, 8, 48).rotateX(Math.PI / 2).translate(0, 0.6, 0), this.#glow(col, null, 0.9));
    ring.userData.zoneId = z.id;
    beam.userData.zoneId = z.id;
    mk.add(beam, ring);
    this.markers.add(mk);
    this.pickables.push(ring, beam);
    this.zones.push({ ...z, ring, beam });
  }

  #glow(color, map, base = 0.8) {
    const mat = new THREE.MeshBasicMaterial({ color, map, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    this.fade.push({ mat, base });
    return mat;
  }

  #portal() {
    const { x, z } = this.portalSpec;
    const g = (this.portal = new THREE.Group());
    g.position.set(x, 0.05, z);
    this.portalCanvas = document.createElement('canvas');
    this.portalCanvas.width = 2048; this.portalCanvas.height = 256;
    this.portalTex = new THREE.CanvasTexture(this.portalCanvas);
    this.portalTex.colorSpace = THREE.SRGBColorSpace;
    this.portalTex.wrapS = THREE.RepeatWrapping;
    this.redrawPortal();
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(7.5, 7.5, 11, 64, 1, true).translate(0, 5.5, 0), this.#glow('#ffffff', this.portalTex, 1));
    cyl.userData.portal = true;
    const disc = new THREE.Mesh(new THREE.CircleGeometry(7.5, 48).rotateX(-Math.PI / 2).translate(0, 0.05, 0), this.#glow('#ffb547', discTexture(), 0.9));
    const rim = new THREE.Mesh(new THREE.TorusGeometry(7.5, 0.22, 8, 64).rotateX(Math.PI / 2).translate(0, 0.2, 0), this.#glow('#ffd28a', null, 1));
    const rim2 = new THREE.Mesh(new THREE.TorusGeometry(7.5, 0.22, 8, 64).rotateX(Math.PI / 2).translate(0, 11, 0), this.#glow('#ffd28a', null, 0.7));
    g.add(cyl, disc, rim, rim2);
    this.portalCyl = cyl;
    this.portalFade = this.fade.slice(-4);
    this.markers.add(g);
    this.pickables.push(cyl);
  }

  /** Call again once web fonts are ready so the ring text uses the serif face. */
  redrawPortal() {
    const c = this.portalCanvas, g = c.getContext('2d');
    g.clearRect(0, 0, c.width, c.height);
    const grd = g.createLinearGradient(0, 0, 0, c.height);
    grd.addColorStop(0, 'rgba(255,181,71,0)');
    grd.addColorStop(0.5, 'rgba(255,181,71,0.34)');
    grd.addColorStop(1, 'rgba(255,181,71,0.12)');
    g.fillStyle = grd;
    g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = '#fff5de';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = 'italic 108px "Instrument Serif", Georgia, serif';
    const text = this.portalSpec.label || 'Register for ENVISION';
    g.fillText(text, c.width * 0.25, c.height * 0.52);
    g.fillText(text, c.width * 0.75, c.height * 0.52);
    g.fillStyle = 'rgba(255,245,222,0.7)';
    g.fillRect(c.width * 0.5 - 2, c.height * 0.3, 4, c.height * 0.4);
    g.fillRect(c.width - 2, c.height * 0.3, 4, c.height * 0.4);
    if (this.portalTex) this.portalTex.needsUpdate = true;
  }

  /** 0..1 fade for beams, rings and the registration ring. */
  setOpacity(o) {
    this.opacity = o;
    this.markers.visible = o > 0.01;
    for (const f of this.fade) f.mat.opacity = f.base * o;
  }

  update(dt, time, camPos) {
    if (!this.markers.visible) return;
    // The ring thins out when the camera is close so it never washes the screen white.
    if (camPos && this.portalFade) {
      const k = THREE.MathUtils.smoothstep(camPos.distanceTo(this.portal.position), 8, 34);
      for (const f of this.portalFade) f.mat.opacity = f.base * this.opacity * k;
    }
    this.portal.rotation.y += dt * 0.28;
    const k = 1 + Math.sin(time * 2) * 0.03;
    for (const z of this.zones) z.ring.scale.set(k, 1, k);
  }
}

/* ---------- helpers ---------- */
function wallBox(w, h, d, x, z, color) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv;
  for (let v = 0; v < uv.count; v++) {
    const face = (v / 4) | 0;
    if (face === 2 || face === 3) uv.setXY(v, 0.02, 0.02);                  // roof and floor: plain texel
    else uv.setXY(v, (uv.getX(v) * (face < 2 ? d : w)) / 8, (uv.getY(v) * h) / 7);
  }
  const wall = new THREE.Color(color), roof = new THREE.Color('#8b9097');
  const col = new Float32Array(uv.count * 3);
  for (let v = 0; v < uv.count; v++) { const c = ((v / 4) | 0) === 2 ? roof : wall; col.set([c.r, c.g, c.b], v * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g.translate(x, h / 2, z);
}

function windowTextures() {
  const mk = (fill, paint) => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = fill; g.fillRect(0, 0, 128, 128);
    for (let cx = 0; cx < 2; cx++) for (let cy = 0; cy < 2; cy++) paint(g, 14 + cx * 56 + 4, 22 + cy * 52, 36, 30);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };
  return {
    albedo: mk('#ffffff', (g, x, y, w, h) => { g.fillStyle = '#6b7380'; g.fillRect(x, y, w, h); g.fillStyle = '#d8dde3'; g.fillRect(x - 3, y + h, w + 6, 3); }),
    glow: mk('#000000', (g, x, y, w, h) => { if (Math.random() < 0.55) { g.fillStyle = Math.random() < 0.7 ? '#ffc36e' : '#ffe9bd'; g.fillRect(x, y, w, h); } }),
  };
}

function roadTexture() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#34363b'; g.fillRect(0, 0, 128, 64);
  g.fillStyle = '#d8d2c0'; g.fillRect(8, 30, 52, 4);
  g.fillStyle = '#8c8f95'; g.fillRect(0, 0, 128, 2); g.fillRect(0, 62, 128, 2);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function beamTexture() {
  const c = document.createElement('canvas');
  c.width = 4; c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createLinearGradient(0, 128, 0, 0);
  grd.addColorStop(0, 'rgba(255,255,255,0.75)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 4, 128);
  return new THREE.CanvasTexture(c);
}

function discTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  grd.addColorStop(0, 'rgba(255,255,255,0.8)');
  grd.addColorStop(1, 'rgba(255,255,255,0.05)');
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

/* ---------- zone landmarks (low-poly, original) ---------- */
const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...extra });
const add = (parent, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };

const LANDMARKS = {
  tower(g, col) {
    const glass = std('#27364a', { metalness: 0.4, roughness: 0.25, emissive: col, emissiveIntensity: 0.18 });
    add(g, new THREE.BoxGeometry(12, 30, 12), glass, 0, 15, 0);
    add(g, new THREE.BoxGeometry(9, 12, 9), glass, 0, 36, 0);
    add(g, new THREE.BoxGeometry(5, 8, 5), glass, 0, 46, 0);
    add(g, new THREE.CylinderGeometry(0.15, 0.15, 12, 6), std('#ccd'), 0, 56, 0);
    add(g, new THREE.BoxGeometry(12.6, 0.5, 12.6), std(col, { emissive: col, emissiveIntensity: 0.9 }), 0, 30, 0);
    add(g, new THREE.BoxGeometry(18, 3, 18), std('#c9c3b6'), 0, 1.5, 0);
  },
  arena(g, col) {
    add(g, new THREE.CylinderGeometry(14, 15, 9, 8), std('#3a3140'), 0, 4.5, 0);
    add(g, new THREE.TorusGeometry(14.2, 0.35, 8, 8).rotateX(Math.PI / 2), std(col, { emissive: col, emissiveIntensity: 1.2 }), 0, 9.2, 0);
    add(g, new THREE.SphereGeometry(10, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), std('#6b5a78', { metalness: 0.3 }), 0, 9, 0);
  },
  stage(g, col) {
    for (let i = 4; i >= 0; i--) {
      const h = 0.8 + i * 0.7;
      add(g, new THREE.CylinderGeometry(7 + i * 2.4, 7 + i * 2.4, h, 28, 1, false, 0, Math.PI).rotateY(-Math.PI / 2), std(i % 2 ? '#d5c3a5' : '#c8b08c'), 0, h / 2, 6);
    }
    add(g, new THREE.BoxGeometry(24, 1.4, 10), std('#7a4c3a'), 0, 0.7, -9);
    add(g, new THREE.BoxGeometry(24, 0.35, 12).rotateX(0.18), std('#f3efe6'), 0, 10, -9);
    for (const x of [-11, 11]) add(g, new THREE.CylinderGeometry(0.3, 0.3, 10, 6), std('#333'), x, 5, -13);
    add(g, new THREE.BoxGeometry(22, 0.2, 0.2), std(col, { emissive: col, emissiveIntensity: 1 }), 0, 9.6, -3.5);
  },
  food(g, col) {
    add(g, new THREE.BoxGeometry(34, 5, 10), std('#c9a27c'), 0, 2.5, -4);
    ['#ff8a4c', '#ffd166', '#ef476f', '#06d6a0', '#118ab2', '#ffb547'].forEach((c, i) => add(g, new THREE.BoxGeometry(5, 0.4, 4).rotateX(0.35), std(c), -14 + i * 5.6, 4, 2.2));
    for (let i = 0; i < 12; i++) { const x = -14 + (i % 6) * 5.6, z = 8 + ((i / 6) | 0) * 5; add(g, new THREE.CylinderGeometry(1, 1, 0.12, 12), std('#f3efe6'), x, 1, z); add(g, new THREE.CylinderGeometry(0.1, 0.1, 1, 6), std('#333'), x, 0.5, z); }
    add(g, new THREE.BoxGeometry(34.4, 0.3, 10.4), std(col, { emissive: col, emissiveIntensity: 0.8 }), 0, 5.1, -4);
  },
  pitch(g) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 160;
    const x = c.getContext('2d');
    x.fillStyle = '#4f9a4a'; x.fillRect(0, 0, 256, 160);
    for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#4a9145' : '#55a050'; x.fillRect(i * 32, 0, 32, 160); }
    x.strokeStyle = '#f3f1e8'; x.lineWidth = 3; x.strokeRect(8, 8, 240, 144);
    x.beginPath(); x.moveTo(128, 8); x.lineTo(128, 152); x.stroke();
    x.beginPath(); x.arc(128, 80, 20, 0, 7); x.stroke();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    add(g, new THREE.PlaneGeometry(46, 29).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: t, roughness: 1 }), 0, 0.1, 0);
    for (const s of [-1, 1]) { add(g, new THREE.BoxGeometry(0.2, 2.4, 6), std('#eee'), s * 22.5, 1.2, 0); add(g, new THREE.BoxGeometry(46, 2.2, 2.5), std('#8f6f58'), 0, 1.1, s * 17); }
  },
};
