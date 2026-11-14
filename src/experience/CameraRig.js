/* =========================================================================
   ENVISION / CAMERA RIG
   Orbit controls plus deterministic camera transitions for campus, block,
   floor, room and interior views. Reduced motion gets instant cuts.
   ========================================================================= */

import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export class CameraRig {
  constructor({ camera, domElement, config, reduced = false }) {
    this.camera = camera;
    this.config = config;
    this.reduced = reduced;
    this.controls = new OrbitControls(camera, domElement);
    this.controls.enablePan = false;
    this.controls.enableDamping = !reduced;
    this.controls.dampingFactor = 0.07;
    this.controls.rotateSpeed = 0.58;
    this.controls.zoomSpeed = 0.72;
    this.controls.minDistance = 12;
    this.controls.maxDistance = 410;
    this.controls.minPolarAngle = 0.12;
    this.controls.maxPolarAngle = Math.PI * 0.475;
    this.controls.target.set(0, 7, 4);

    this.transition = null;
    this._tmpTarget = camera.position.clone();
    this.defaultView = config.defaultView || { position: [100, 72, 128], target: [0, 8, 4] };
    this.#applyView(this.defaultView, 0, { min: 12, max: 410 });
  }

  #applyView(view, duration = 1.1, limits = null) {
    const position = view.position || this.defaultView.position;
    const target = view.target || this.defaultView.target;
    this.goto(
      { x: position[0], y: position[1], z: position[2] },
      { x: target[0], y: target[1], z: target[2] },
      duration,
      limits
    );
  }

  goto(position, target, duration = 1.1, limits = null) {
    const startPosition = this.camera.position.clone();
    const startTarget = this.controls.target.clone();
    const endPosition = position.isVector3 ? position.clone() : new (this.camera.position.constructor)(position.x, position.y, position.z);
    const endTarget = target.isVector3 ? target.clone() : new (this.controls.target.constructor)(target.x, target.y, target.z);

    if (this.reduced || duration <= 0) {
      this.camera.position.copy(endPosition);
      this.controls.target.copy(endTarget);
      this.camera.lookAt(endTarget);
      if (limits) this.#limits(limits);
      this.controls.update();
      this.transition = null;
      return;
    }

    this.controls.enabled = false;
    this.transition = {
      elapsed: 0,
      duration,
      startPosition,
      startTarget,
      endPosition,
      endTarget,
      limits,
    };
  }

  #limits(limits) {
    if (!limits) {
      this.controls.minDistance = 12;
      this.controls.maxDistance = 410;
      this.controls.minPolarAngle = 0.12;
      this.controls.maxPolarAngle = Math.PI * 0.475;
      return;
    }
    if (typeof limits.min === 'number') this.controls.minDistance = limits.min;
    if (typeof limits.max === 'number') this.controls.maxDistance = limits.max;
    if (typeof limits.minPolar === 'number') this.controls.minPolarAngle = limits.minPolar;
    if (typeof limits.maxPolar === 'number') this.controls.maxPolarAngle = limits.maxPolar;
  }

  view(name = 'campus') {
    const view = this.config.views?.[name] || this.defaultView;
    this.#applyView(view, 1.25, { min: 12, max: 410 });
  }

  reset() {
    this.#applyView(this.defaultView, 1.3, { min: 12, max: 410 });
  }

  focusBuilding(building) {
    if (!building) return;
    const fw = building.footprint.width;
    const fd = building.footprint.depth;
    const totalH = building._totalHeight || 12;
    const cx = building.position[0];
    const cz = building.position[2];
    const position = {
      x: cx + fw * 0.92,
      y: totalH * 1.28 + 12,
      z: cz + fd * 1.45 + 16,
    };
    const target = { x: cx, y: totalH * 0.36, z: cz };
    this.goto(position, target, 1.15, { min: 24, max: 250 });
  }

  focusFloor(building, floor) {
    if (!building || !floor) return;
    const fw = building.footprint.width;
    const fd = building.footprint.depth;
    const height = building.floorHeight || 4.2;
    const baseY = (floor.level || 0) * height;
    const cx = building.position[0];
    const cz = building.position[2];
    const position = {
      x: cx + fw * 0.42,
      y: baseY + height * 1.35 + 5,
      z: cz + fd * 1.25 + 12,
    };
    const target = { x: cx, y: baseY + height * 0.43, z: cz };
    this.goto(position, target, 1.15, { min: 14, max: 180 });
  }

  focusRoom(room) {
    if (!room) return;
    const building = room._building;
    const floor = room._floor;
    if (!building || !floor) return;
    const baseY = (floor.level || 0) * (building.floorHeight || 4.2);
    const x = building.position[0] + room.x;
    const z = building.position[2] + room.z;
    // A high three-quarter cutaway clears the near walls and looks down into
    // the room. Storeys above a focused room are hidden by the procedural
    // layer, so the furniture reads instead of a blank facade.
    const span = Math.max(room.w, room.d);
    const position = {
      x: x + Math.max(4, room.w * 0.32),
      y: baseY + Math.max(11, span * 1.1),
      z: z + Math.max(9, room.d * 2),
    };
    const target = { x: x - room.w * 0.02, y: baseY + 1.1, z: z - room.d * 0.04 };
    this.goto(position, target, 1.2, { min: 6, max: 68 });
  }

  enterRoom(room) {
    if (!room) return;
    const building = room._building;
    const floor = room._floor;
    if (!building || !floor) return;
    const baseY = (floor.level || 0) * (building.floorHeight || 4.2);
    const floorY = baseY + 0.42; // rooms sit on their own raised floor slab
    const x = building.position[0] + room.x;
    const z = building.position[2] + room.z;
    // Enter from one inside corner and look diagonally across the furniture,
    // rather than parking the camera nose-first against the door wall.
    const target = {
      x: x - room.w * 0.18,
      y: floorY + 1.18,
      z: z - room.d * 0.28,
    };
    const position = {
      x: x + room.w * 0.3,
      y: floorY + 1.72,
      z: z + room.d * 0.3,
    };
    this.goto(position, target, 1.45, {
      min: 1.2,
      max: Math.max(6, Math.min(room.w, room.d) * 0.85),
      minPolar: 0.4,
      maxPolar: Math.PI * 0.68,
    });
  }

  explodeView(building = null) {
    if (!building) {
      const p = this.defaultView.position || [100, 72, 128];
      const t = this.defaultView.target || [0, 8, 4];
      this.goto(
        { x: p[0] * 1.18, y: 108, z: p[2] * 1.18 },
        { x: t[0], y: 16, z: t[2] },
        1.2,
        { min: 24, max: 480 }
      );
      return;
    }
    const fw = building.footprint.width;
    const fd = building.footprint.depth;
    const floors = building.floors || [];
    const maxLevel = floors.reduce((max, floor) => Math.max(max, floor.level || 0), 0);
    const rise = maxLevel * (building.explodeGap || 10) * 0.7;
    const top = (building._totalHeight || 12) + rise;
    const cx = building.position[0];
    const cz = building.position[2];
    const position = {
      x: cx + fw * 0.52,
      y: top * 0.86 + 8,
      z: cz + fd * 1.3 + 24,
    };
    const target = { x: cx, y: top * 0.42, z: cz };
    this.goto(position, target, 1.2, { min: 24, max: 340 });
  }

  focusEvent(location, building = null) {
    if (!location) return;
    const position = {
      x: location.x + (building ? building.footprint.width * 0.45 : 18),
      y: location.y + (building ? building.footprint.depth * 0.45 : 15),
      z: location.z + (building ? building.footprint.depth * 0.8 : 24),
    };
    const target = { x: location.x, y: location.y, z: location.z };
    this.goto(position, target, 1.2, { min: 10, max: 170 });
  }

  update(dt) {
    if (this.transition) {
      const tr = this.transition;
      tr.elapsed += dt;
      const t = Math.min(1, tr.elapsed / tr.duration);
      const e = easeInOut(t);
      this.camera.position.lerpVectors(tr.startPosition, tr.endPosition, e);
      this.controls.target.lerpVectors(tr.startTarget, tr.endTarget, e);
      this.camera.lookAt(this.controls.target);
      if (t >= 1) {
        this.transition = null;
        this.controls.enabled = true;
        this.#limits(tr.limits);
        this.controls.update();
      }
      return true;
    }
    this.controls.update();
    return false;
  }

  get isTransitioning() {
    return Boolean(this.transition);
  }

  resize(width, height) {
    this.camera.aspect = Math.max(0.2, width / Math.max(1, height));
    this.camera.updateProjectionMatrix();
  }

  dispose() {
    this.controls.dispose();
  }
}

export default CameraRig;
