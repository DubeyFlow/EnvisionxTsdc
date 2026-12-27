import * as THREE from 'three';
import {PALETTE} from './PaintPalette.js';
import {clamp} from './config.js';

export class SprayController {
  constructor(canvas, camera, graffiti, {signal, onMark, onSize}) {
    this.canvas = canvas;
    this.camera = camera;
    this.graffiti = graffiti;
    this.onMark = onMark;
    this.settings = {color: PALETTE[0][1], size: .23, density: .65};
    this.aim = new THREE.Vector3(-.25, 1.96, .06);
    this.raycaster = new THREE.Raycaster();
    this.ndc = new THREE.Vector2();
    this.point = null;
    this.capture = null;
    this.valid = false;
    this.active = false;
    const opts = {signal};
    canvas.addEventListener('pointerdown', event => {
      if (!this.active || this.capture !== null || event.button !== 0) return;
      event.preventDefault();
      this.capture = event.pointerId;
      canvas.setPointerCapture?.(event.pointerId);
      this.aimAt(event);
      this.stamp();
    }, opts);
    canvas.addEventListener('pointermove', event => {
      if (!this.active || (this.capture !== null && this.capture !== event.pointerId)) return;
      if (event.pointerType === 'touch' && this.capture === null) return;
      this.aimAt(event);
      if (this.capture !== null) this.stamp();
    }, opts);
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      canvas.addEventListener(type, event => { if (event.pointerId === this.capture) this.stop(); }, opts);
    }
    canvas.addEventListener('pointerleave', () => {
      if (this.capture === null) this.valid = false;
    }, opts);
    canvas.addEventListener('wheel', event => {
      if (!this.active || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      this.settings.size = clamp(this.settings.size + Math.sign(event.deltaY) * -.035, .075, .57);
      onSize(this.settings.size);
    }, {signal, passive: false});
    window.addEventListener('blur', () => this.stop(), opts);
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.stop(); }, opts);
  }
  aimAt(event) {
    const rect = this.canvas.getBoundingClientRect();
    this.point = {x: event.clientX, y: event.clientY};
    this.ndc.set((this.point.x - rect.left) / rect.width * 2 - 1, 1 - (this.point.y - rect.top) / rect.height * 2);
    this.raycaster.setFromCamera(this.ndc, this.camera);
    const hit = this.raycaster.intersectObject(this.graffiti.surface, false)[0];
    this.valid = Boolean(hit);
    this.canvas.classList.toggle('on-wall', this.valid);
    if (!hit) {
      this.graffiti.endStroke();
      return;
    }
    this.aim.copy(hit.point);
    this.uv = hit.uv;
  }
  get spraying() { return this.active && this.valid && this.capture !== null; }
  stamp() {
    if (!this.spraying) return;
    const first = !this.graffiti.stamps;
    this.graffiti.paint(this.uv, this.settings);
    if (first) this.onMark();
  }
  step(dt) {
    this.timer = (this.timer || 0) + dt;
    if (this.spraying && this.timer >= .044) {
      this.timer = 0;
      if (this.point) this.aimAt({clientX: this.point.x, clientY: this.point.y});
      this.stamp();
    }
    this.graffiti.upload();
  }
  stop() {
    const captured = this.capture;
    this.capture = null;
    if (captured !== null && this.canvas.hasPointerCapture?.(captured)) this.canvas.releasePointerCapture(captured);
    this.graffiti.endStroke();
    this.timer = 0;
  }
}
