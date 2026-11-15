import { VEHICLE_FOOTPRINT } from './VehicleFootprint.js';
export class CollisionWorld {
  constructor(roads) { this.roads = roads; this.boxes = []; this.revision = 0; }
  addBox(x, z, width, depth, height = 12, base = 0) { const box = { x, z, width, depth, height, base }; this.boxes.push(box); this.revision++; return box; }
  removeBox(box) { const index = this.boxes.indexOf(box); if (index < 0) return false; this.boxes.splice(index, 1); this.revision++; return true; }
  valid(x, z, yaw, margin = 0) {
    // A shared conservative footprint keeps visible bumpers inside collision.
    for (const offset of VEHICLE_FOOTPRINT.offsets) {
      const px = x + Math.sin(yaw) * offset, pz = z - Math.cos(yaw) * offset, r = VEHICLE_FOOTPRINT.radius + margin;
      if (!this.roads.contains(px, pz, r)) return false;
      for (const box of this.boxes) if (Math.abs(px - box.x) < box.width / 2 + r && Math.abs(pz - box.z) < box.depth / 2 + r) return false;
    }
    return true;
  }
}
