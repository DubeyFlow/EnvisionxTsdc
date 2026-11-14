const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
export class MapTransform {
  constructor(width = 800, height = 520) { this.width = width; this.height = height; this.imageWidth = 1600; this.imageHeight = 1100; this.fit(); }
  get fitScale() { return Math.max(.001, Math.min(Math.max(1, this.width - 32) / this.imageWidth, Math.max(1, this.height - 32) / this.imageHeight)); }
  constrain(pose) {
    const scale = clamp(pose.scale, this.fitScale * .7, this.fitScale * 12), w = this.imageWidth * scale, h = this.imageHeight * scale;
    return { scale, x: w <= this.width - 24 ? (this.width - w) / 2 : clamp(pose.x, this.width - w - 24, 24), y: h <= this.height - 24 ? (this.height - h) / 2 : clamp(pose.y, this.height - h - 24, 24) };
  }
  fit() { return this.pose = { scale: this.fitScale, x: (this.width - this.imageWidth * this.fitScale) / 2, y: (this.height - this.imageHeight * this.fitScale) / 2 }; }
  imagePoint(point, pose = this.pose) { return { x: (point.x - pose.x) / pose.scale, y: (point.y - pose.y) / pose.scale }; }
  zoom(factor, point = { x: this.width / 2, y: this.height / 2 }, pose = this.pose) {
    const anchor = this.imagePoint(point, pose), scale = clamp(pose.scale * factor, this.fitScale * .7, this.fitScale * 12);
    return this.constrain({ scale, x: point.x - anchor.x * scale, y: point.y - anchor.y * scale });
  }
  focus(bounds) {
    const w = bounds.width * this.imageWidth, h = bounds.height * this.imageHeight;
    const scale = clamp(Math.min(this.width * .65 / w, this.height * .65 / h), this.fitScale, this.fitScale * 4);
    return this.constrain({ scale, x: this.width / 2 - (bounds.x + bounds.width / 2) * this.imageWidth * scale, y: this.height / 2 - (bounds.y + bounds.height / 2) * this.imageHeight * scale });
  }
  resize(width, height) {
    const anchor = this.imagePoint({ x: this.width / 2, y: this.height / 2 }), ratio = this.pose.scale / this.fitScale;
    this.width = Math.max(1, width); this.height = Math.max(1, height);
    const scale = this.fitScale * ratio;
    return this.pose = this.constrain({ scale, x: this.width / 2 - anchor.x * scale, y: this.height / 2 - anchor.y * scale });
  }
}
