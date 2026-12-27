import * as THREE from 'three';

export const WALL = Object.freeze({width: 6.74, height: 3.24, y: 2.55, z: .06});

export class GraffitiTexture {
  constructor(parent, mobile) {
    const canvas = document.createElement('canvas');
    canvas.width = mobile ? 1024 : 2048;
    canvas.height = Math.round(canvas.width * WALL.height / WALL.width);
    this.canvas = canvas;
    this.context = canvas.getContext('2d');
    this.texture = new THREE.CanvasTexture(canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.generateMipmaps = false;
    this.texture.minFilter = THREE.LinearFilter;
    this.surface = new THREE.Mesh(new THREE.PlaneGeometry(WALL.width, WALL.height),
      new THREE.MeshStandardMaterial({map: this.texture, transparent: true, depthWrite: false, roughness: 1}));
    this.surface.position.set(0, WALL.y, WALL.z);
    this.surface.receiveShadow = true;
    this.surface.renderOrder = 2;
    parent.add(this.surface);
    this.stamps = 0;
    this.brush = this.makeBrush();
  }
  makeBrush() {
    const brush = document.createElement('canvas');
    brush.width = brush.height = 96;
    const ctx = brush.getContext('2d');
    const fade = ctx.createRadialGradient(48, 48, 1, 48, 48, 44);
    for (const [where, alpha] of [[0,.65],[.32,.48],[.65,.13],[1,0]]) fade.addColorStop(where, `rgba(0,0,0,${alpha})`);
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, 96, 96);
    for (let i = 0; i < 420; i++) {
      const range = Math.sqrt(Math.random()) * 46, angle = Math.random() * Math.PI * 2;
      ctx.fillStyle = `rgba(0,0,0,${Math.random() * (1 - range / 53) * .7})`;
      ctx.fillRect(48 + Math.cos(angle) * range, 48 + Math.sin(angle) * range, .5 + Math.random() * 1.3, 1);
    }
    return brush;
  }
  tint(color) {
    if (this.color === color) return;
    this.color = color;
    const stamp = this.tinted ??= this.brush.cloneNode();
    const ctx = stamp.getContext('2d');
    ctx.clearRect(0, 0, 96, 96);
    ctx.drawImage(this.brush, 0, 0);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 96, 96);
    ctx.globalCompositeOperation = 'source-over';
  }
  paint(uv, {color, size, density}) {
    const x = uv.x * this.canvas.width, y = (1 - uv.y) * this.canvas.height;
    const radius = size * this.canvas.width / WALL.width;
    const prev = this.previous;
    const distance = prev ? Math.hypot(x - prev.x, y - prev.y) : 0;
    const count = Math.max(1, Math.min(90, Math.ceil(distance / Math.max(2, radius * .35))));
    this.tint(color);
    this.context.globalAlpha = .25 + density * .47;
    for (let i = 1; i <= count; i++) {
      const a = i / count;
      const px = prev ? prev.x + (x - prev.x) * a : x, py = prev ? prev.y + (y - prev.y) * a : y;
      const r = radius * (.9 + Math.random() * .18);
      this.context.drawImage(this.tinted, px - r, py - r, r * 2, r * 2);
    }
    this.context.globalAlpha = 1;
    this.previous = {x, y};
    this.stamps += count;
    this.dirty = true;
  }
  endStroke() { this.previous = null; }
  clear() {
    this.context.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.stamps = 0;
    this.endStroke();
    this.dirty = true;
  }
  upload() {
    if (!this.dirty) return;
    this.texture.needsUpdate = true;
    this.dirty = false;
  }
}
