// Segment/AABB clipping, independent of Three.js so camera safety is testable.
export function clearCameraPosition(anchor, desired, boxes) {
  const delta = { x: desired.x - anchor.x, y: desired.y - anchor.y, z: desired.z - anchor.z };
  const length = Math.hypot(delta.x, delta.y, delta.z); let fraction = 1;
  if (length < .001) return { ...desired };
  for (const b of boxes) {
    const low = { x: b.x - b.width / 2 - .25, y: b.base - .25, z: b.z - b.depth / 2 - .25 };
    const high = { x: b.x + b.width / 2 + .25, y: b.base + b.height + .25, z: b.z + b.depth / 2 + .25 };
    let near = 0, far = 1, intersects = true;
    for (const axis of ['x', 'y', 'z']) {
      if (Math.abs(delta[axis]) < 1e-8) { if (anchor[axis] < low[axis] || anchor[axis] > high[axis]) { intersects = false; break; } }
      else {
        let a = (low[axis] - anchor[axis]) / delta[axis], c = (high[axis] - anchor[axis]) / delta[axis];
        if (a > c) [a, c] = [c, a]; near = Math.max(near, a); far = Math.min(far, c);
        if (near > far) { intersects = false; break; }
      }
    }
    if (intersects && far >= 0 && near <= 1) fraction = Math.min(fraction, Math.max(0, near - .3 / length));
  }
  return { x: anchor.x + delta.x * fraction, y: Math.max(.4, anchor.y + delta.y * fraction), z: anchor.z + delta.z * fraction };
}
