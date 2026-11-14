/* =========================================================================
   ENVISION / PROCEDURAL CAMPUS
   Temporary architecture built from the stable campus config:
   three blocks, seven levels, corridors, rooms, doors, windows, stairs,
   furniture, event markers. Not a surveyed TSDC reconstruction.
   ========================================================================= */

import * as THREE from 'three';

const clamp = (n, a, b) => Math.min(b, Math.max(a, n));

function seeded(seed = 7) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeAsphaltTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#181611';
  ctx.fillRect(0, 0, size, size);
  const rand = seeded(23);
  for (let i = 0; i < 4800; i++) {
    const v = 16 + Math.floor(rand() * 24);
    ctx.fillStyle = `rgba(${v + 8},${v + 6},${v},${0.12 + rand() * 0.24})`;
    const r = rand() * 2.2;
    ctx.fillRect(rand() * size, rand() * size, r, r);
  }
  ctx.strokeStyle = 'rgba(233,224,204,0.07)';
  ctx.strokeRect(0.5, 0.5, size - 1, size - 1);
  ctx.strokeStyle = 'rgba(233,224,204,0.035)';
  ctx.beginPath();
  ctx.moveTo(size / 2, 0); ctx.lineTo(size / 2, size);
  ctx.moveTo(0, size / 2); ctx.lineTo(size, size / 2);
  ctx.stroke();
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(22, 18);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function makePlazaTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, 1024, 512);
  ctx.fillStyle = '#e2ff00';
  ctx.font = '400 180px Anton, Impact, "Arial Narrow", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ENVISION', 512, 225);
  ctx.fillStyle = '#f4eee1';
  ctx.font = '700 30px "JetBrains Mono", monospace';
  ctx.fillText('TSDC / KANDIVALI EAST / PROTOTYPE 01', 512, 335);
  ctx.strokeStyle = 'rgba(255,47,31,0.85)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(180, 380);
  ctx.lineTo(844, 380);
  ctx.stroke();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function makeRoomSign(text) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#0a0a09';
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#e2ff00';
  ctx.font = '700 25px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const trimmed = String(text || '').slice(0, 18);
  ctx.fillText(trimmed.toUpperCase(), 128, 35);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export class ProceduralCampus {
  constructor({ scene, metadata, reduced = false }) {
    this.scene = scene;
    this.metadata = metadata;
    this.config = metadata.raw;
    this.reduced = reduced;

    this.buildingMap = new Map();
    this.floorMap = new Map();
    this.roomMap = new Map();
    this.eventMap = new Map();
    this.pickables = [];
    this.pinPickables = [];
    this.exploded = false;
    this.explodeValue = 0;
    this.selection = { buildingId: null, floorId: null, roomId: null, eventId: null, interior: false };
    this._tmp = new THREE.Vector3();
    this._materials = this.#materials();
    this._geometry = this.#geometry();

    this.#buildSite();
    this.#buildArchitecture();
    this.#buildEventPins();
  }

  #materials() {
    return {
      outer: new THREE.MeshStandardMaterial({ color: 0x3b362d, roughness: 0.93, metalness: 0.02 }),
      outerDark: new THREE.MeshStandardMaterial({ color: 0x27241e, roughness: 0.95 }),
      slab: new THREE.MeshStandardMaterial({ color: 0x1b1915, roughness: 0.93 }),
      corridor: new THREE.MeshStandardMaterial({ color: 0x39332a, roughness: 0.9 }),
      roomWall: new THREE.MeshStandardMaterial({ color: 0xb3a68e, roughness: 0.96 }),
      roomWallAlt: new THREE.MeshStandardMaterial({ color: 0x9e927c, roughness: 0.97 }),
      roomFloor: new THREE.MeshStandardMaterial({ color: 0x5b5142, roughness: 0.95 }),
      wood: new THREE.MeshStandardMaterial({ color: 0x6e5238, roughness: 0.9 }),
      darkWood: new THREE.MeshStandardMaterial({ color: 0x3a2b20, roughness: 0.92 }),
      metal: new THREE.MeshStandardMaterial({ color: 0x4b4b45, roughness: 0.55, metalness: 0.55 }),
      steel: new THREE.MeshStandardMaterial({ color: 0x77776e, roughness: 0.45, metalness: 0.6 }),
      fabric: new THREE.MeshStandardMaterial({ color: 0x665d4d, roughness: 1 }),
      acid: new THREE.MeshBasicMaterial({ color: 0xe2ff00, toneMapped: false }),
      red: new THREE.MeshBasicMaterial({ color: 0xff2f1f, toneMapped: false }),
      green: new THREE.MeshBasicMaterial({ color: 0x7dff9e, toneMapped: false }),
      pale: new THREE.MeshBasicMaterial({ color: 0xf4eee1, toneMapped: false }),
      glass: new THREE.MeshBasicMaterial({ color: 0xd8e4c8, toneMapped: false }),
      glassDark: new THREE.MeshBasicMaterial({ color: 0x43483e, toneMapped: false }),
      dark: new THREE.MeshBasicMaterial({ color: 0x0a0a09, toneMapped: false }),
      outlineAcid: new THREE.LineBasicMaterial({ color: 0xe2ff00, transparent: true, opacity: 0.92, depthTest: false }),
      outlineRed: new THREE.LineBasicMaterial({ color: 0xff2f1f, transparent: true, opacity: 0.9, depthTest: false }),
      invisible: new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false }),
    };
  }

  #geometry() {
    return {
      box: new THREE.BoxGeometry(1, 1, 1),
      plane: new THREE.PlaneGeometry(1, 1),
      cylinder: new THREE.CylinderGeometry(1, 1, 1, 8),
      sphere: new THREE.SphereGeometry(1, 12, 10),
      cone: new THREE.ConeGeometry(1, 1, 8),
      torus: new THREE.TorusGeometry(1, 0.12, 8, 28),
    };
  }

  #box(parent, w, h, d, x, y, z, material, { cast = false, receive = true, userData = null } = {}) {
    const mesh = new THREE.Mesh(this._geometry.box, material);
    mesh.scale.set(w, h, d);
    mesh.position.set(x, y, z);
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    if (userData) Object.assign(mesh.userData, userData);
    parent.add(mesh);
    return mesh;
  }

  #mesh(parent, geometry, material, x = 0, y = 0, z = 0, scale = 1) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.scale.setScalar(scale);
    parent.add(mesh);
    return mesh;
  }

  #outline(parent, w, h, d, y, material, userData = null) {
    const geometry = new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, d));
    const lines = new THREE.LineSegments(geometry, material);
    lines.position.y = y;
    lines.visible = false;
    lines.renderOrder = 5;
    if (userData) Object.assign(lines.userData, userData);
    parent.add(lines);
    return lines;
  }

  /* ── site ────────────────────────────────────────────────────────────── */
  #buildSite() {
    const site = this.config.site || {};
    const groundY = site.groundY ?? -0.55;
    this.groundY = groundY;
    const asphalt = makeAsphaltTexture();
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(site.width || 220, site.depth || 180),
      new THREE.MeshStandardMaterial({
        color: asphalt ? 0xffffff : 0x181611,
        map: asphalt || null,
        roughness: 0.99,
      })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = groundY;
    ground.receiveShadow = true;
    ground.userData.action = 'clear';
    this.scene.add(ground);
    this.pickables.push(ground);

    // Survey grid: a 3D drawing, not a texture.
    const positions = [];
    const { width = 220, depth = 180 } = site;
    for (let x = -width / 2; x <= width / 2; x += 20) {
      positions.push(x, groundY + 0.012, -depth / 2, x, groundY + 0.012, depth / 2);
    }
    for (let z = -depth / 2; z <= depth / 2; z += 20) {
      positions.push(-width / 2, groundY + 0.012, z, width / 2, groundY + 0.012, z);
    }
    const gridGeo = new THREE.BufferGeometry();
    gridGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    const grid = new THREE.LineSegments(gridGeo, new THREE.LineBasicMaterial({
      color: 0x5f5545, transparent: true, opacity: 0.3,
    }));
    this.scene.add(grid);

    const plaza = site.plaza || { x: 0, z: 36, w: 96, d: 56 };
    const plazaMesh = this.#box(
      this.scene, plaza.w, 0.26, plaza.d,
      plaza.x, groundY + 0.14, plaza.z,
      new THREE.MeshStandardMaterial({ color: 0x2b2720, roughness: 0.94 }),
      { receive: true }
    );
    plazaMesh.userData.action = 'clear';
    this.pickables.push(plazaMesh);

    const seams = new THREE.MeshBasicMaterial({ color: 0x6e6556, toneMapped: false });
    for (let i = -3; i <= 3; i++) {
      this.#box(this.scene, plaza.w - 3, 0.015, 0.1, plaza.x, groundY + 0.3, plaza.z + i * 8, seams, { receive: false });
    }

    const textTexture = makePlazaTexture();
    if (textTexture) {
      const decal = new THREE.Mesh(
        this._geometry.plane,
        new THREE.MeshBasicMaterial({ map: textTexture, transparent: true, depthWrite: false, toneMapped: false })
      );
      decal.scale.set(48, 24, 1);
      decal.rotation.x = -Math.PI / 2;
      decal.position.set(0, groundY + 0.315, 28);
      this.scene.add(decal);
    }

    const pathMat = new THREE.MeshStandardMaterial({ color: 0x332e25, roughness: 0.96 });
    for (const path of [
      { x: 0, z: 12, w: 12, d: 22 },
      { x: -36, z: 7, w: 8, d: 35 },
      { x: 36, z: 3, w: 8, d: 42 },
    ]) {
      this.#box(this.scene, path.w, 0.18, path.d, path.x, groundY + 0.08, path.z, pathMat);
    }

    this.#buildLandmarks();
    this.#buildLandscape();
  }

  #buildLandmarks() {
    const m = this._materials;
    const y = this.groundY;

    // Outdoor stage / culture anchor (prototype landmark only).
    const stage = new THREE.Group();
    stage.position.set(0, 0, 42);
    this.#box(stage, 17, 1.15, 10, 0, y + 0.55, 0, m.slab, { cast: true });
    this.#box(stage, 17, 5.6, 0.3, 0, y + 2.9, -4.6, m.outerDark, { cast: true });
    for (const side of [-1, 1]) {
      this.#box(stage, 0.24, 6.6, 0.24, side * 6.6, y + 3.4, 2.7, m.red, { receive: false });
      this.#box(stage, 1.5, 2.4, 1.1, side * 6.0, y + 1.9, 3.6, m.dark, { receive: false });
    }
    this.#box(stage, 13.4, 0.26, 0.26, 0, y + 6.6, 2.7, m.acid, { receive: false });
    // Painted stage mark.
    this.#box(stage, 9, 0.02, 5, 0, y + 1.145, 0, m.acid, { receive: false });
    this.scene.add(stage);

    // Play yard.
    const yard = new THREE.Group();
    yard.position.set(-31, 0, 37);
    this.#box(yard, 20, 0.16, 14, 0, y + 0.1, 0, new THREE.MeshStandardMaterial({ color: 0x252820, roughness: 0.95 }));
    this.#box(yard, 18, 0.02, 0.14, 0, y + 0.21, 0, m.green, { receive: false });
    this.#box(yard, 0.14, 0.02, 12, 0, y + 0.21, 0, m.green, { receive: false });
    for (const side of [-1, 1]) {
      this.#box(yard, 0.18, 2.2, 0.18, side * 9, y + 1.2, -6.6, m.pale, { receive: false });
      this.#box(yard, 0.18, 2.2, 0.18, side * 9, y + 1.2, 6.6, m.pale, { receive: false });
    }
    this.scene.add(yard);

    // Registration kiosk: marked as a placeholder, no URL in 3D.
    const kiosk = new THREE.Group();
    kiosk.position.set(15, 0, 30);
    this.#box(kiosk, 5.8, 1.2, 1.6, 0, y + 0.75, 0, m.darkWood, { cast: true });
    this.#box(kiosk, 4.4, 2.3, 0.16, 0, y + 3.05, -0.7, m.dark, { receive: false });
    this.#box(kiosk, 4.4, 0.24, 0.2, 0, y + 4.24, -0.7, m.acid, { receive: false });
    this.scene.add(kiosk);
  }

  #buildLandscape() {
    const y = this.groundY;
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x352a1d, roughness: 1 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x28331f, roughness: 1, flatShading: true });
    const positions = [
      [-96, 46, 1.2], [-82, 58, 0.9], [-66, 70, 1.1], [-42, 72, 1.25],
      [44, 72, 1.1], [67, 64, 1.2], [86, 50, 1.0], [98, 20, 1.15],
      [-98, 12, 1.0], [98, -30, 1.15], [-98, -36, 1.25], [80, -44, 0.95],
      [-76, -40, 1.1], [38, -40, 1.0], [-38, 58, 0.85], [24, 60, 0.95],
    ];
    for (const [x, z, s] of positions) {
      const trunk = this.#mesh(this.scene, this._geometry.cylinder, trunkMat, x, y + 1.7 * s, z);
      trunk.scale.set(0.25 * s, 3.4 * s, 0.25 * s);
      trunk.castShadow = true;
      const canopy = this.#mesh(this.scene, new THREE.IcosahedronGeometry(2.1, 0), leafMat, x, y + 4.4 * s, z);
      canopy.scale.setScalar(s);
      canopy.castShadow = true;
    }

    const m = this._materials;
    for (const [x, z] of [[-40, 54], [40, 54], [-26, 30], [26, 30], [-70, 44], [70, 44]]) {
      const group = new THREE.Group();
      group.position.set(x, 0, z);
      this.#box(group, 0.16, 6.4, 0.16, 0, y + 3.2, 0, m.outerDark);
      this.#box(group, 2.2, 0.14, 0.14, 1.05, y + 6.3, 0, m.outerDark);
      this.#box(group, 1.2, 0.2, 0.44, 2.0, y + 6.2, 0, m.acid, { receive: false });
      const pool = new THREE.Mesh(
        new THREE.CircleGeometry(3.2, 24),
        new THREE.MeshBasicMaterial({ color: 0xe2ff00, transparent: true, opacity: 0.05, depthWrite: false })
      );
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(2, y + 0.32, 0);
      group.add(pool);
      this.scene.add(group);
    }
  }

  /* ── architecture ────────────────────────────────────────────────────── */
  #buildArchitecture() {
    for (const building of this.metadata.buildings) {
      const root = new THREE.Group();
      root.position.set(building.position[0], 0, building.position[2]);
      root.userData.buildingId = building.id;
      this.scene.add(root);

      const entry = {
        building,
        root,
        floors: new Map(),
        outline: null,
        modelLoaded: false,
        modelGroup: null,
      };
      this.buildingMap.set(building.id, entry);

      for (const floor of building.floors) {
        const floorGroup = new THREE.Group();
        const baseY = (floor.level || 0) * (building.floorHeight || 4.2);
        floorGroup.position.y = baseY;
        floorGroup.userData.baseY = baseY;
        floorGroup.userData.level = floor.level || 0;
        root.add(floorGroup);

        const floorEntry = {
          floor,
          group: floorGroup,
          baseY,
          shell: null,
          corridors: null,
          rooms: new Map(),
          outline: null,
          furniture: [],
          modelLoaded: false,
          modelGroup: null,
        };
        entry.floors.set(floor.id, floorEntry);
        this.floorMap.set(floor.id, floorEntry);

        this.#buildFloorShell(floorEntry, building);
        this.#buildCorridors(floorEntry, building);
        for (const room of floor.rooms) this.#buildRoom(floorEntry, building, room);

        const outline = this.#outline(
          floorGroup,
          building.footprint.width + 0.6,
          0.36,
          building.footprint.depth + 0.6,
          0.18,
          this._materials.outlineAcid,
          { floorId: floor.id }
        );
        floorEntry.outline = outline;
      }

      entry.outline = this.#outline(
        root,
        building.footprint.width + 1.2,
        building._totalHeight + 1.4,
        building.footprint.depth + 1.2,
        (building._totalHeight + 1.4) / 2,
        this._materials.outlineRed,
        { buildingId: building.id }
      );
    }
  }

  #buildFloorShell(floorEntry, building) {
    const { floor, group, baseY } = floorEntry;
    const m = this._materials;
    const fw = building.footprint.width;
    const fd = building.footprint.depth;
    const height = building.floorHeight || 4.2;
    const h = height - 0.4;
    const shell = new THREE.Group();
    shell.userData.buildingId = building.id;
    group.add(shell);
    floorEntry.shell = shell;

    if (floor.terrace) {
      this.#buildTerraceShell(floorEntry, building, shell);
      return;
    }

    // Floor slab, split around a real courtyard/atrium void.
    const voidBox = floor.void;
    if (voidBox) {
      const vw = voidBox.w;
      const vd = voidBox.d;
      const sideW = (fw - vw) / 2;
      const wingD = (fd - vd) / 2;
      this.#box(shell, fw, 0.34, wingD, 0, 0.17, -(fd / 2 - wingD / 2), m.slab, { cast: true });
      this.#box(shell, fw, 0.34, wingD, 0, 0.17, fd / 2 - wingD / 2, m.slab, { cast: true });
      this.#box(shell, sideW, 0.34, vd, -(fw / 2 - sideW / 2), 0.17, 0, m.slab, { cast: true });
      this.#box(shell, sideW, 0.34, vd, fw / 2 - sideW / 2, 0.17, 0, m.slab, { cast: true });

      // Courtyard / atrium inner walls.
      this.#box(shell, vw, h, 0.22, 0, 0.34 + h / 2, -vd / 2, m.roomWallAlt, { receive: true });
      this.#box(shell, vw, h, 0.22, 0, 0.34 + h / 2, vd / 2, m.roomWallAlt, { receive: true });
      this.#box(shell, 0.22, h, vd, -vw / 2, 0.34 + h / 2, 0, m.roomWallAlt, { receive: true });
      this.#box(shell, 0.22, h, vd, vw / 2, 0.34 + h / 2, 0, m.roomWallAlt, { receive: true });

      // Guard rails at the void edge.
      const railY = 1.2;
      this.#box(shell, vw, 0.06, 0.08, 0, railY, -vd / 2, m.pale, { receive: false });
      this.#box(shell, vw, 0.06, 0.08, 0, railY, vd / 2, m.pale, { receive: false });
      this.#box(shell, 0.08, 0.06, vd, -vw / 2, railY, 0, m.pale, { receive: false });
      this.#box(shell, 0.08, 0.06, vd, vw / 2, railY, 0, m.pale, { receive: false });
    } else {
      this.#box(shell, fw, 0.34, fd, 0, 0.17, 0, m.slab, { cast: true });
    }

    // Exterior walls. Ground floor Block A gets a real entrance gap.
    const wallY = 0.34 + h / 2;
    const entrance = floor.level === 0 && building.id === 'block-a';
    const wallParts = [
      { side: 'north', x: 0, z: -fd / 2 + 0.15, w: fw, d: 0.3 },
      { side: 'south', x: 0, z: fd / 2 - 0.15, w: fw, d: 0.3 },
      { side: 'west', x: -fw / 2 + 0.15, z: 0, w: 0.3, d: fd },
      { side: 'east', x: fw / 2 - 0.15, z: 0, w: 0.3, d: fd },
    ];

    for (const part of wallParts) {
      const wall = this.#box(shell, part.w, h, part.d, part.x, wallY, part.z, m.outer, { cast: true });
      wall.userData.buildingId = building.id;
      this.pickables.push(wall);
      if (part.side === 'south' && entrance) {
        // Overlay the door; the visual gap is faked with dark panels and a red frame.
        this.#box(shell, 7.2, 3.1, 0.12, 0, 1.72, fd / 2 + 0.02, m.dark, { receive: false });
        this.#box(shell, 7.2, 3.2, 0.1, 0, 1.78, fd / 2 + 0.09, m.glassDark, { receive: false });
        this.#box(shell, 0.22, 3.3, 0.18, -3.6, 1.7, fd / 2 + 0.14, m.red, { receive: false });
        this.#box(shell, 0.22, 3.3, 0.18, 3.6, 1.7, fd / 2 + 0.14, m.red, { receive: false });
        this.#box(shell, 7.5, 0.22, 0.2, 0, 3.4, fd / 2 + 0.14, m.red, { receive: false });
      }
    }

    // A slab edge band for readability from above.
    this.#box(shell, fw + 0.3, 0.18, fd + 0.3, 0, 0.36, 0, m.slab, { receive: false });

    this.#buildFacadeWindows(shell, building, floor);

    // Public wayfinding on the facade.
    this.#box(shell, 2.6, 0.32, 0.12, -fw / 2 + 4.2, 0.76, fd / 2 + 0.03, m.red, { receive: false });
    this.#box(shell, 2.2, 0.18, 0.12, fw / 2 - 4.2, 0.76, fd / 2 + 0.03, m.acid, { receive: false });
  }

  #buildTerraceShell(floorEntry, building, shell) {
    const m = this._materials;
    const fw = building.footprint.width;
    const fd = building.footprint.depth;
    this.#box(shell, fw, 0.4, fd, 0, 0.2, 0, m.slab, { cast: true });
    if (floorEntry.floor.void) {
      // A terrace void is indicated by an inset dark plane and rails.
      const v = floorEntry.floor.void;
      this.#box(shell, v.w, 0.06, v.d, 0, 0.43, 0, m.dark, { receive: false });
      this.#box(shell, v.w, 0.06, 0.08, 0, 1.1, -v.d / 2, m.pale, { receive: false });
      this.#box(shell, v.w, 0.06, 0.08, 0, 1.1, v.d / 2, m.pale, { receive: false });
    }
    // Parapet.
    for (const side of [-1, 1]) {
      this.#box(shell, fw, 1.0, 0.3, 0, 0.9, side * (fd / 2 - 0.15), m.outer, { cast: false });
      this.#box(shell, 0.3, 1.0, fd, side * (fw / 2 - 0.15), 0.9, 0, m.outer, { cast: false });
    }
  }

  #buildFacadeWindows(shell, building, floor) {
    const fw = building.footprint.width;
    const fd = building.footprint.depth;
    const matrix = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const matrices = [];
    const colors = [];
    const rand = seeded((floor.level + 3) * 53 + building.id.length);
    const lit = [0xd9cfae, 0x8b8371, 0x6f6757];
    const accents = [0xe2ff00, 0xf4eee1, 0xff2f1f];

    const push = (x, y, z, rotY, color) => {
      const m = new THREE.Matrix4();
      q.setFromEuler(new THREE.Euler(0, rotY, 0));
      m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(1.55, 1.25, 0.1));
      matrices.push(m);
      colors.push(color);
    };

    const rows = [1.8, 2.95];
    for (const y of rows) {
      for (let x = -fw / 2 + 3.2; x <= fw / 2 - 3.2; x += 3.4) {
        for (const side of [-1, 1]) {
          const color = rand() < 0.2 ? accents[Math.floor(rand() * accents.length)] : lit[Math.floor(rand() * lit.length)];
          push(x, y, side * (fd / 2 + 0.04), 0, color);
        }
      }
      for (let z = -fd / 2 + 3.2; z <= fd / 2 - 3.2; z += 3.8) {
        for (const side of [-1, 1]) {
          const color = rand() < 0.18 ? accents[Math.floor(rand() * accents.length)] : lit[Math.floor(rand() * lit.length)];
          push(side * (fw / 2 + 0.04), y, z, Math.PI / 2, color);
        }
      }
    }

    if (!matrices.length) return;
    const geo = new THREE.BoxGeometry(1, 1, 0.1);
    const material = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
    const windows = new THREE.InstancedMesh(geo, material, matrices.length);
    matrices.forEach((m, i) => {
      windows.setMatrixAt(i, m);
      windows.setColorAt(i, new THREE.Color(colors[i]));
    });
    windows.instanceMatrix.needsUpdate = true;
    if (windows.instanceColor) windows.instanceColor.needsUpdate = true;
    shell.add(windows);
    void matrix;
  }

  #buildCorridors(floorEntry, building) {
    const { floor } = floorEntry;
    if (!Array.isArray(floor.corridors) || !floor.corridors.length) return;
    const group = new THREE.Group();
    group.userData.kind = 'corridors';
    floorEntry.corridors = group;
    floorEntry.group.add(group);
    const m = this._materials;
    for (const corridor of floor.corridors) {
      this.#box(group, corridor.w, 0.1, corridor.d, corridor.x, 0.39, corridor.z, m.corridor, { receive: false });
      // Ceiling light bars.
      const length = Math.max(corridor.w, corridor.d);
      const alongX = corridor.w >= corridor.d;
      const count = Math.max(2, Math.floor(length / 8));
      for (let i = 0; i < count; i++) {
        const t = (i + 0.5) / count - 0.5;
        const lx = corridor.x + (alongX ? t * corridor.w : 0);
        const lz = corridor.z + (alongX ? 0 : t * corridor.d);
        this.#box(group, alongX ? 1.8 : 0.22, 0.05, alongX ? 0.22 : 1.8, lx, 3.72, lz, m.pale, { receive: false });
      }
      // Poster panels on the corridor edges.
      const p1 = this.#box(group, alongX ? 1.2 : 0.05, 1.8, alongX ? 0.05 : 1.2,
        corridor.x + (alongX ? corridor.w * 0.35 : corridor.w / 2 + 0.06),
        1.9,
        corridor.z + (alongX ? corridor.d / 2 + 0.06 : corridor.d * 0.35),
        m.red, { receive: false });
      p1.rotation.y = alongX ? 0 : Math.PI / 2;
      const p2 = this.#box(group, alongX ? 1.0 : 0.05, 1.4, alongX ? 0.05 : 1.0,
        corridor.x - (alongX ? corridor.w * 0.32 : corridor.w / 2 + 0.06),
        2.0,
        corridor.z - (alongX ? corridor.d / 2 + 0.06 : corridor.d * 0.32),
        m.acid, { receive: false });
      p2.rotation.y = alongX ? 0 : Math.PI / 2;
    }
    void building;
  }

  #buildRoom(floorEntry, building, room) {
    const { floor, group } = floorEntry;
    const m = this._materials;
    const roomGroup = new THREE.Group();
    roomGroup.position.set(room.x, 0.42, room.z);
    roomGroup.userData.roomId = room.id;
    group.add(roomGroup);

    const height = 3.5;
    const entry = {
      room,
      group: roomGroup,
      outline: null,
      furniture: new THREE.Group(),
      ceiling: new THREE.Group(),
      interior: new THREE.Group(),
      pick: null,
      building,
      floor,
      modelLoaded: false,
      modelGroup: null,
    };
    roomGroup.add(entry.interior);
    entry.furniture.visible = false;
    entry.ceiling.visible = false;
    roomGroup.add(entry.furniture, entry.ceiling);
    floorEntry.rooms.set(room.id, entry);
    this.roomMap.set(room.id, entry);

    const floorMaterial = new THREE.MeshStandardMaterial({
      color: room.type === 'lab' ? 0x44483f
        : room.type === 'library' || room.type === 'reading' ? 0x5f523f
          : room.type === 'cafe' || room.type === 'kitchen' ? 0x514438
            : 0x5a5143,
      roughness: 0.96,
    });
    this.#box(entry.interior, room.w - 0.3, 0.1, room.d - 0.3, 0, 0.06, 0, floorMaterial, { receive: true });

    if (floor.terrace) {
      this.#buildTerraceRoom(entry, building, room);
    } else {
      this.#buildRoomWalls(entry, building, room, height);
      this.#buildRoomWindows(entry, building, room);
      this.#buildFurniture(entry, room);
    }

    // Ceiling and light strips are only exposed in interior mode.
    this.#box(entry.ceiling, room.w - 0.2, 0.1, room.d - 0.2, 0, height - 0.08, 0, m.outerDark, { receive: false });
    for (const side of [-1, 1]) {
      this.#box(entry.ceiling, Math.min(3.4, room.w * 0.42), 0.05, 0.18, side * room.w * 0.16, height - 0.16, room.d * 0.12, m.pale, { receive: false });
    }

    const pick = this.#box(
      roomGroup, Math.max(1, room.w - 0.2), height - 0.1, Math.max(1, room.d - 0.2),
      0, height / 2, 0, m.invisible,
      { cast: false, receive: false, userData: { roomId: room.id } }
    );
    entry.pick = pick;
    this.pickables.push(pick);

    entry.outline = this.#outline(
      roomGroup, room.w - 0.1, height, room.d - 0.1, height / 2,
      m.outlineAcid, { roomId: room.id }
    );
  }

  #nearestCorridor(floor, room) {
    const corridors = floor.corridors || [];
    let best = null;
    let bestDist = Infinity;
    for (const corridor of corridors) {
      const dx = Math.abs(corridor.x - room.x);
      const dz = Math.abs(corridor.z - room.z);
      const dist = dx + dz;
      if (dist < bestDist) {
        bestDist = dist;
        best = corridor;
      }
    }
    if (!best) return null;
    const dx = room.x - best.x;
    const dz = room.z - best.z;
    if (Math.abs(dx) > Math.abs(dz)) return dx > 0 ? 'west' : 'east';
    return dz > 0 ? 'north' : 'south';
  }

  #buildRoomWalls(entry, building, room, height) {
    const m = this._materials;
    const doorSide = this.#nearestCorridor(room._floor, room) || 'south';
    const doorWidth = Math.min(1.7, Math.max(1.1, Math.min(room.w, room.d) * 0.28));
    const wallMat = room.type === 'library' || room.type === 'reading' ? m.roomWallAlt : m.roomWall;

    const sides = [
      { id: 'north', length: room.w, x: 0, z: -room.d / 2, horizontal: true },
      { id: 'south', length: room.w, x: 0, z: room.d / 2, horizontal: true },
      { id: 'west', length: room.d, x: -room.w / 2, z: 0, horizontal: false },
      { id: 'east', length: room.d, x: room.w / 2, z: 0, horizontal: false },
    ];

    for (const side of sides) {
      const hasDoor = side.id === doorSide;
      const t = 0.16;
      const h = height - 0.15;
      if (!hasDoor) {
        if (side.horizontal) this.#box(entry.interior, side.length, h, t, side.x, h / 2, side.z, wallMat);
        else this.#box(entry.interior, t, h, side.length, side.x, h / 2, side.z, wallMat);
        continue;
      }

      const seg = (side.length - doorWidth) / 2;
      if (side.horizontal) {
        this.#box(entry.interior, seg, h, t, -(doorWidth / 2 + seg / 2), h / 2, side.z, wallMat);
        this.#box(entry.interior, seg, h, t, doorWidth / 2 + seg / 2, h / 2, side.z, wallMat);
        this.#box(entry.interior, doorWidth, h - 2.3, t, 0, 2.3 + (h - 2.3) / 2, side.z, wallMat);
      } else {
        this.#box(entry.interior, t, h, seg, side.x, h / 2, -(doorWidth / 2 + seg / 2), wallMat);
        this.#box(entry.interior, t, h, seg, side.x, h / 2, doorWidth / 2 + seg / 2, wallMat);
        this.#box(entry.interior, t, h - 2.3, doorWidth, side.x, 2.3 + (h - 2.3) / 2, 0, wallMat);
      }

      this.#addDoor(entry, room, side, doorWidth, m);
    }

    // Skirting and a type accent make each room readable from the air.
    const accent = room.type === 'lab' ? m.acid
      : room.type === 'library' || room.type === 'reading' ? m.green
        : room.type === 'hall' || room.type === 'studio' ? m.red
          : m.pale;
    this.#box(entry.interior, room.w - 0.5, 0.08, 0.1, 0, 0.2, -room.d / 2 + 0.14, accent, { receive: false });
    this.#box(entry.interior, 0.1, 0.08, room.d - 0.5, -room.w / 2 + 0.14, 0.2, 0, accent, { receive: false });
    void building;
  }

  #addDoor(entry, room, side, doorWidth, m) {
    const open = room.type === 'core' ? 0 : (room.id.length % 2 ? 1 : -1) * 0.38;
    const pivot = new THREE.Group();
    // Door hinge placement: always on the left edge of the opening.
    if (side.horizontal) {
      pivot.position.set(-doorWidth / 2, 0, side.z);
      const panel = this.#box(pivot, doorWidth, 2.18, 0.06, doorWidth / 2, 1.1, 0, m.darkWood);
      panel.userData.roomId = room.id;
      const handle = this.#box(pivot, 0.08, 0.08, 0.08, doorWidth - 0.18, 1.1, 0.08, m.acid, { receive: false });
      handle.userData.roomId = room.id;
      this.#box(entry.interior, 0.09, 2.2, 0.18, -doorWidth / 2 - 0.04, 1.1, side.z, m.acid, { receive: false });
      this.#box(entry.interior, 0.09, 2.2, 0.18, doorWidth / 2 + 0.04, 1.1, side.z, m.acid, { receive: false });
    } else {
      pivot.position.set(side.x, 0, -doorWidth / 2);
      const panel = this.#box(pivot, 0.06, 2.18, doorWidth, 0, 1.1, doorWidth / 2, m.darkWood);
      panel.userData.roomId = room.id;
      const handle = this.#box(pivot, 0.08, 0.08, 0.08, 0.08, 1.1, doorWidth - 0.18, m.acid, { receive: false });
      handle.userData.roomId = room.id;
      this.#box(entry.interior, 0.18, 2.2, 0.09, side.x, 1.1, -doorWidth / 2 - 0.04, m.acid, { receive: false });
      this.#box(entry.interior, 0.18, 2.2, 0.09, side.x, 1.1, doorWidth / 2 + 0.04, m.acid, { receive: false });
    }
    pivot.rotation.y = open;
    entry.interior.add(pivot);
    this.pickables.push(...pivot.children);

    // Room nameplate above the door.
    const signTexture = makeRoomSign(room.name);
    if (signTexture) {
      const sign = new THREE.Mesh(
        this._geometry.plane,
        new THREE.MeshBasicMaterial({ map: signTexture, transparent: true, toneMapped: false })
      );
      sign.scale.set(1.7, 0.42, 1);
      if (side.horizontal) {
        sign.position.set(0, 2.62, side.z + (side.z > 0 ? 0.1 : -0.1));
      } else {
        sign.position.set(side.x + (side.x > 0 ? 0.1 : -0.1), 2.62, 0);
        sign.rotation.y = side.x > 0 ? -Math.PI / 2 : Math.PI / 2;
      }
      entry.interior.add(sign);
    }
  }

  #buildRoomWindows(entry, building, room) {
    const m = this._materials;
    const fw = building.footprint.width;
    const fd = building.footprint.depth;
    const sides = [];
    if (room.x - room.w / 2 <= -fw / 2 + 0.8) sides.push('west');
    if (room.x + room.w / 2 >= fw / 2 - 0.8) sides.push('east');
    if (room.z - room.d / 2 <= -fd / 2 + 0.8) sides.push('north');
    if (room.z + room.d / 2 >= fd / 2 - 0.8) sides.push('south');
    for (const side of sides) {
      const horizontal = side === 'north' || side === 'south';
      const width = Math.min(horizontal ? room.w * 0.55 : room.d * 0.55, 4.5);
      const x = side === 'west' ? -room.w / 2 + 0.1 : side === 'east' ? room.w / 2 - 0.1 : 0;
      const z = side === 'north' ? -room.d / 2 + 0.1 : side === 'south' ? room.d / 2 - 0.1 : 0;
      if (horizontal) {
        this.#box(entry.interior, width, 1.35, 0.06, 0, 1.8, z, m.glass, { receive: false });
        this.#box(entry.interior, width + 0.2, 0.09, 0.08, 0, 2.5, z, m.dark, { receive: false });
        this.#box(entry.interior, 0.08, 1.4, 0.1, -width / 2, 1.8, z, m.dark, { receive: false });
        this.#box(entry.interior, 0.08, 1.4, 0.1, width / 2, 1.8, z, m.dark, { receive: false });
      } else {
        this.#box(entry.interior, 0.06, 1.35, width, x, 1.8, 0, m.glass, { receive: false });
        this.#box(entry.interior, 0.08, 0.09, width + 0.2, x, 2.5, 0, m.dark, { receive: false });
        this.#box(entry.interior, 0.1, 1.4, 0.08, x, 1.8, -width / 2, m.dark, { receive: false });
        this.#box(entry.interior, 0.1, 1.4, 0.08, x, 1.8, width / 2, m.dark, { receive: false });
      }
    }
  }

  #buildTerraceRoom(entry, building, room) {
    const m = this._materials;
    if (room.type === 'core') {
      this.#box(entry.interior, 5.4, 3.3, 5.2, 0, 1.65, 0, m.outer, { cast: true });
      this.#box(entry.interior, 1.2, 2.2, 0.1, 0, 1.1, 2.65, m.dark, { receive: false });
      return;
    }
    // Open pavilion.
    for (const [x, z] of [[-4.8, -7], [4.8, -7], [-4.8, 7], [4.8, 7]]) {
      this.#box(entry.interior, 0.22, 3.0, 0.22, x, 1.5, z, m.outerDark, { cast: false });
    }
    this.#box(entry.interior, 11, 0.18, 15.5, 0, 3.08, 0, m.outerDark, { cast: false });
    this.#box(entry.interior, 11, 0.05, 15.5, 0, 3.2, 0, m.acid, { receive: false });
    for (let i = 0; i < 3; i++) {
      this.#box(entry.interior, 2.2, 0.06, 0.8, -2.8, 0.77, -4 + i * 3.4, m.wood);
      this.#box(entry.interior, 0.08, 0.72, 0.08, -3.7, 0.36, -4 + i * 3.4, m.metal);
      this.#box(entry.interior, 0.08, 0.72, 0.08, -1.9, 0.36, -4 + i * 3.4, m.metal);
    }
    for (const side of [-1, 1]) {
      this.#box(entry.interior, 1.2, 0.6, 1.2, side * 5.6, 0.3, -7.5, m.darkWood);
      this.#box(entry.interior, 0.06, 0.9, 0.06, side * 5.6, 0.75, -7.5, m.green, { receive: false });
    }
    void building;
  }

  /* ── furniture ───────────────────────────────────────────────────────── */
  #desk(parent, x, z, sx = 1.4, sz = 0.7) {
    const m = this._materials;
    this.#box(parent, sx, 0.07, sz, x, 0.78, z, m.wood);
    this.#box(parent, 0.06, 0.75, sz - 0.08, x - sx / 2 + 0.08, 0.38, z, m.metal);
    this.#box(parent, 0.06, 0.75, sz - 0.08, x + sx / 2 - 0.08, 0.38, z, m.metal);
  }

  #chair(parent, x, z, color = null) {
    const m = this._materials;
    this.#box(parent, 0.44, 0.08, 0.44, x, 0.44, z, color || m.fabric);
    this.#box(parent, 0.44, 0.5, 0.06, x, 0.68, z + 0.19, color || m.fabric);
    this.#box(parent, 0.06, 0.4, 0.06, x, 0.2, z, m.metal);
  }

  #buildFurniture(entry, room) {
    const g = entry.furniture;
    const m = this._materials;
    const type = room.type;
    if (type === 'classroom') {
      this.#box(g, room.w * 0.56, 1.0, 0.1, 0, 2.0, -room.d / 2 + 0.2, m.dark, { receive: false });
      this.#box(g, room.w * 0.56 + 0.2, 0.12, 0.14, 0, 2.56, -room.d / 2 + 0.2, m.red, { receive: false });
      this.#desk(g, 0, -room.d / 2 + 2.0, 3.0, 0.9);
      this.#chair(g, 0, -room.d / 2 + 3.0);
      const cols = 4;
      const rows = 3;
      const startX = -((cols - 1) * 2.4) / 2;
      const startZ = -room.d / 2 + 4.2;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = startX + c * 2.4;
          const z = startZ + r * 2.2;
          if (Math.abs(x) + 1 < room.w / 2 && z + 1 < room.d / 2) {
            this.#desk(g, x, z);
            this.#chair(g, x, z + 0.75);
          }
        }
      }
    } else if (type === 'lab') {
      for (let i = 0; i < 3; i++) {
        const z = -room.d / 2 + 2.8 + i * 2.6;
        this.#box(g, room.w * 0.72, 0.08, 1.0, 0, 0.86, z, m.darkWood);
        this.#box(g, 0.08, 0.84, 0.9, -room.w * 0.32, 0.43, z, m.metal);
        this.#box(g, 0.08, 0.84, 0.9, room.w * 0.32, 0.43, z, m.metal);
        for (let k = -2; k <= 2; k++) {
          this.#box(g, 0.55, 0.34, 0.05, k * 1.15, 1.12, z + 0.2, m.dark, { receive: false });
          this.#box(g, 0.46, 0.26, 0.02, k * 1.15, 1.13, z + 0.23, i % 2 ? m.acid : m.green, { receive: false });
          this.#chair(g, k * 1.15, z + 0.9, m.metal);
        }
      }
    } else if (type === 'library' || type === 'reading') {
      const shelves = type === 'library' ? 5 : 3;
      for (let i = 0; i < shelves; i++) {
        const x = -room.w / 2 + 1.3 + (i % 3) * (room.w / 3.2);
        const z = -room.d / 2 + 1.1 + Math.floor(i / 3) * 2.1;
        this.#box(g, 2.2, 2.3, 0.55, x, 1.2, z, m.darkWood, { receive: false });
        for (let b = 0; b < 7; b++) {
          const bookMat = b % 3 === 0 ? m.red : b % 3 === 1 ? m.acid : m.pale;
          this.#box(g, 0.13, 0.38, 0.06, x - 0.9 + b * 0.24, 0.8 + (b % 2) * 0.9, z + 0.3, bookMat, { receive: false });
        }
      }
      for (let i = 0; i < 3; i++) {
        const x = -room.w / 4 + i * (room.w / 4);
        const z = room.d / 4;
        this.#box(g, 2.8, 0.08, 1.1, x, 0.78, z, m.wood);
        this.#box(g, 0.08, 0.75, 0.9, x - 1.2, 0.38, z, m.metal);
        this.#box(g, 0.08, 0.75, 0.9, x + 1.2, 0.38, z, m.metal);
        this.#chair(g, x - 0.75, z + 1.0);
        this.#chair(g, x + 0.75, z + 1.0);
      }
    } else if (type === 'cafe' || type === 'kitchen') {
      this.#box(g, room.w * 0.55, 1.0, 1.0, 0, 0.5, -room.d / 2 + 1.0, m.steel);
      this.#box(g, room.w * 0.55 + 0.2, 0.16, 1.1, 0, 1.12, -room.d / 2 + 1.0, m.darkWood);
      if (type === 'kitchen') {
        this.#box(g, room.w * 0.42, 0.9, 1.4, 0, 0.45, 0.8, m.steel);
        this.#box(g, room.w * 0.42, 1.0, 0.9, 0, 2.4, 0.8, m.metal, { receive: false });
      } else {
        for (let i = 0; i < 3; i++) {
          const x = -room.w / 4 + i * (room.w / 4);
          const z = room.d / 4;
          this.#box(g, 1.8, 0.08, 0.9, x, 0.77, z, m.wood);
          this.#box(g, 0.08, 0.74, 0.08, x - 0.8, 0.37, z, m.metal);
          this.#box(g, 0.08, 0.74, 0.08, x + 0.8, 0.37, z, m.metal);
          this.#chair(g, x - 0.6, z + 0.9);
          this.#chair(g, x + 0.6, z + 0.9);
        }
      }
    } else if (type === 'hall' || type === 'studio') {
      if (type === 'hall') {
        this.#box(g, room.w * 0.62, 0.4, 2.0, 0, 0.2, -room.d / 2 + 1.2, m.darkWood);
        for (let i = 0; i < 4; i++) {
          this.#box(g, room.w * 0.66, 0.35, 0.6, 0, 0.17, -room.d / 2 + 3.4 + i * 1.5, m.fabric);
        }
      } else {
        this.#box(g, room.w * 0.55, 3.3, 0.18, 0, 1.65, -room.d / 2 + 0.5, m.pale, { receive: false });
        this.#box(g, 0.18, 1.6, room.d * 0.65, -room.w / 2 + 0.8, 0.8, 0, m.pale, { receive: false });
        this.#box(g, 3.6, 0.08, 0.9, 1.4, 0.78, 0.8, m.wood);
        for (const [x, z] of [[1.0, -1.5], [2.6, -1.5], [1.8, -2.2]]) {
          this.#box(g, 0.08, 1.4, 0.08, x, 0.7, z, m.metal);
        }
      }
    } else if (type === 'lobby') {
      this.#box(g, 3.0, 1.05, 1.1, 0, 0.55, -room.d / 2 + 1.3, m.darkWood);
      this.#box(g, 3.2, 0.12, 1.2, 0, 1.12, -room.d / 2 + 1.3, m.steel);
      this.#box(g, 3.6, 0.45, 0.9, 0, 0.25, room.d / 2 - 1.7, m.fabric);
    } else if (type === 'core') {
      this.#buildStairs(g, room);
    } else {
      this.#box(g, 2.4, 0.08, 1.0, 0, 0.76, 0, m.wood);
      this.#box(g, 0.08, 0.74, 0.08, -1.0, 0.37, 0, m.metal);
      this.#box(g, 0.08, 0.74, 0.08, 1.0, 0.37, 0, m.metal);
      this.#chair(g, -0.9, 1.0);
      this.#chair(g, 0.9, 1.0);
    }
  }

  #buildStairs(parent, room) {
    const m = this._materials;
    const steps = 12;
    const startZ = -Math.min(room.d * 0.32, 2.6);
    for (let i = 0; i < steps; i++) {
      this.#box(parent, Math.min(room.w * 0.35, 1.8), 0.18, 0.32, 0, 0.09 + i * 0.24, startZ + i * 0.3, m.outerDark);
    }
    this.#box(parent, Math.min(room.w * 0.35, 1.8), 0.9, 0.08, 0, 3.0, startZ + steps * 0.3, m.metal);
    this.#box(parent, 0.06, 1.0, 0.06, -Math.min(room.w * 0.18, 0.9), 1.6, startZ + 0.6, m.acid, { receive: false });
  }

  /* ── event pins ───────────────────────────────────────────────────────── */
  #buildEventPins() {
    for (const event of this.metadata.eventLocations) {
      const loc = this.metadata.locateEvent(event);
      if (!loc) continue;
      const building = event.buildingId ? this.metadata.getBuilding(event.buildingId) : null;
      const base = building ? building._totalHeight + 1.2 : 0.2;
      const color = new THREE.Color(this.config.tracks?.[event.track]?.color || '#e2ff00');
      const mat = new THREE.MeshBasicMaterial({ color, toneMapped: false });
      const group = new THREE.Group();
      group.position.set(loc.x, base, loc.z);
      group.userData.eventId = event.id;
      const pole = new THREE.Mesh(this._geometry.cylinder, mat);
      pole.scale.set(0.07, 3.8, 0.07);
      pole.position.y = 1.9;
      group.add(pole);
      const ring = new THREE.Mesh(this._geometry.torus, mat);
      ring.position.y = 4.1;
      ring.scale.setScalar(1.1);
      group.add(ring);
      const dot = new THREE.Mesh(this._geometry.sphere, mat);
      dot.position.y = 4.1;
      dot.scale.setScalar(0.28);
      group.add(dot);
      this.scene.add(group);
      this.eventMap.set(event.id, { event, group, ring, base, anchor: new THREE.Vector3(loc.x, base + 4.1, loc.z) });
      this.pinPickables.push(pole, ring, dot);
    }
  }

  /* ── public API ──────────────────────────────────────────────────────── */
  setExploded(value) {
    this.exploded = Boolean(value);
    this.#applySelectionVisibility();
  }

  setSelection({ buildingId = null, floorId = null, roomId = null, eventId = null, interior = false } = {}) {
    this.selection = { buildingId, floorId, roomId, eventId, interior };
    this.#applySelectionVisibility();
  }

  #applySelectionVisibility() {
    const { buildingId, floorId: selectedFloorId, roomId, eventId, interior } = this.selection;

    for (const [id, entry] of this.buildingMap) {
      const isSelectedBuilding = id === buildingId;
      if (entry.outline) {
        entry.outline.visible = Boolean(isSelectedBuilding && !roomId && !interior && !entry.modelLoaded);
      }

      const selectedFloorEntry = entry.floors.get(selectedFloorId);
      const selectedLevel = selectedFloorEntry ? (selectedFloorEntry.floor.level || 0) : 0;

      for (const [idFloor, floorEntry] of entry.floors) {
        const isSelectedFloor = idFloor === selectedFloorId;
        // In interior mode only the host floor survives. In a focused room
        // view, cut away the storeys above so the room reads as a cutaway.
        const hideFloor = isSelectedBuilding && (
          (interior && idFloor !== selectedFloorId)
          || (roomId && !interior && !this.exploded && (floorEntry.floor.level || 0) > selectedLevel)
        );
        floorEntry.group.visible = !hideFloor;

        if (floorEntry.outline) {
          floorEntry.outline.visible = Boolean(isSelectedFloor && !interior);
        }

        const openShell = isSelectedBuilding && isSelectedFloor;
        const replacedByShell = entry.modelLoaded;
        if (floorEntry.shell) {
          floorEntry.shell.visible = !openShell && !replacedByShell && !floorEntry.modelLoaded;
        }
        if (floorEntry.corridors) {
          floorEntry.corridors.visible = !replacedByShell && !floorEntry.modelLoaded;
        }

        for (const [idRoom, roomEntry] of floorEntry.rooms) {
          const selectedRoom = idRoom === roomId;
          const replaced = replacedByShell || floorEntry.modelLoaded || roomEntry.modelLoaded;

          if (roomEntry.outline) roomEntry.outline.visible = Boolean(selectedRoom);
          roomEntry.interior.visible = !replaced;
          roomEntry.furniture.visible = Boolean(!replaced && isSelectedFloor);
          roomEntry.ceiling.visible = Boolean(interior && selectedRoom);
          if (roomEntry.modelGroup) {
            roomEntry.modelGroup.visible = Boolean(roomEntry.modelLoaded && isSelectedFloor);
          }
        }
      }
    }

    for (const [id, pin] of this.eventMap) {
      pin.group.scale.setScalar(id === eventId ? 1.45 : 1);
    }
  }

  /* ── replacement slots ───────────────────────────────────────────────
     Real LiDAR / photogrammetry models can be attached by stable ID. The
     procedural visual layer steps aside; pick volumes, IDs, labels, camera
     anchors and event pins stay in place.                                */

  attachBuildingModel(buildingId, object) {
    const entry = this.buildingMap.get(buildingId);
    if (!entry || !object) return false;
    if (entry.modelGroup) entry.root.remove(entry.modelGroup);
    entry.modelGroup = object;
    entry.modelLoaded = true;
    entry.root.add(object);
    this.#applySelectionVisibility();
    return true;
  }

  attachFloorModel(floorId, object) {
    const entry = this.floorMap.get(floorId);
    if (!entry || !object) return false;
    if (entry.modelGroup) entry.group.remove(entry.modelGroup);
    entry.modelGroup = object;
    entry.modelLoaded = true;
    entry.group.add(object);
    this.#applySelectionVisibility();
    return true;
  }

  attachRoomInterior(roomId, object) {
    const entry = this.roomMap.get(roomId);
    if (!entry || !object) return false;
    if (entry.modelGroup) entry.group.remove(entry.modelGroup);
    entry.modelGroup = object;
    entry.modelLoaded = true;
    entry.group.add(object);
    this.#applySelectionVisibility();
    return true;
  }

  #isVisible(object) {
    let node = object;
    while (node) {
      if (node.visible === false) return false;
      node = node.parent;
    }
    return true;
  }

  update(dt = 0.016) {
    const target = this.exploded ? 1 : 0;
    const speed = this.reduced ? 1 : Math.min(1, dt * 6.5);
    this.explodeValue += (target - this.explodeValue) * speed;
    if (Math.abs(this.explodeValue - target) < 0.001) this.explodeValue = target;

    for (const entry of this.buildingMap.values()) {
      const gap = entry.building.explodeGap || 10;
      for (const floorEntry of entry.floors.values()) {
        const level = floorEntry.floor.level || 0;
        floorEntry.group.position.y = floorEntry.baseY + level * gap * 0.7 * this.explodeValue;
      }
    }

    const time = performance.now() * 0.001;
    for (const pin of this.eventMap.values()) {
      if (this.reduced) {
        pin.ring.rotation.z = 0;
        pin.group.position.y = pin.base;
      } else {
        pin.ring.rotation.z = time * 0.4;
        pin.group.position.y = pin.base + Math.sin(time * 0.8 + pin.base) * 0.12;
      }
    }
  }

  raycast(raycaster) {
    const objects = [...this.pickables, ...this.pinPickables];
    const hits = raycaster.intersectObjects(objects, false);
    for (const hit of hits) {
      if (!this.#isVisible(hit.object)) continue;
      let object = hit.object;
      while (object) {
        if (object.userData.roomId) return { type: 'room', id: object.userData.roomId, point: hit.point };
        if (object.userData.eventId) return { type: 'event', id: object.userData.eventId, point: hit.point };
        if (object.userData.buildingId) return { type: 'building', id: object.userData.buildingId, point: hit.point };
        if (object.userData.action === 'clear') return { type: 'clear', id: null, point: hit.point };
        object = object.parent;
      }
    }
    return null;
  }

  getBuildingAnchor(buildingId) {
    const building = this.metadata.getBuilding(buildingId);
    if (!building) return null;
    return new THREE.Vector3(
      building.position[0],
      (building._totalHeight || 12) + 7,
      building.position[2]
    );
  }

  getFloorAnchor(floorId) {
    const floor = this.metadata.getFloor(floorId);
    if (!floor) return null;
    const building = this.metadata.getBuilding(floor.buildingId);
    return new THREE.Vector3(
      building.position[0],
      (floor.level || 0) * (building.floorHeight || 4.2) + 3.4,
      building.position[2]
    );
  }

  getRoomAnchor(roomId) {
    const room = this.metadata.getRoom(roomId);
    if (!room) return null;
    const building = room._building;
    const floor = room._floor;
    return new THREE.Vector3(
      building.position[0] + room.x,
      (floor.level || 0) * (building.floorHeight || 4.2) + 2.2,
      building.position[2] + room.z
    );
  }

  getEventAnchor(eventId) {
    const pin = this.eventMap.get(eventId);
    return pin ? pin.anchor.clone() : null;
  }

  getEventPosition(eventId) {
    const pin = this.eventMap.get(eventId);
    return pin ? pin.group.position.clone().add(new THREE.Vector3(0, 4.1, 0)) : null;
  }

  getRoomCenter(roomId) {
    const room = this.metadata.getRoom(roomId);
    if (!room) return null;
    const building = room._building;
    const floor = room._floor;
    return new THREE.Vector3(
      building.position[0] + room.x,
      (floor.level || 0) * (building.floorHeight || 4.2) + 1.7,
      building.position[2] + room.z
    );
  }

  getRoomSize(roomId) {
    const room = this.metadata.getRoom(roomId);
    return room ? { w: room.w, d: room.d } : null;
  }

  setHoveredRoom(roomId) {
    for (const [id, entry] of this.roomMap) {
      const hovered = id === roomId;
      entry.outline.material = hovered ? this._materials.outlineRed : this._materials.outlineAcid;
      entry.outline.visible = hovered || this.selection.roomId === id;
    }
  }

  boundsForBuilding(buildingId) {
    const building = this.metadata.getBuilding(buildingId);
    if (!building) return null;
    return {
      x: building.position[0],
      y: (building._totalHeight || 12) / 2,
      z: building.position[2],
      w: building.footprint.width,
      d: building.footprint.depth,
    };
  }

  dispose() {
    this.scene.traverse((object) => {
      if (object.geometry && object.geometry !== this._geometry.box) object.geometry.dispose?.();
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      for (const material of materials) {
        if (!material) continue;
        material.map?.dispose?.();
        if (!Object.values(this._materials).includes(material)) material.dispose?.();
      }
    });
  }
}

export default ProceduralCampus;
