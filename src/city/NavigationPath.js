import { angleDelta, distance } from './config.js';

const lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t });
export const bearing = (a, b) => Math.atan2(b.x - a.x, a.z - b.z);

// Round junctions with collision-checked quadratic fillets. Never smooth
// across an obstacle or outside the road. Dense samples feed pure pursuit.
export function smoothRoute(raw, collision, config) {
  if (raw.length < 3) return raw;
  const corners = [raw[0]];
  for (let i = 1; i < raw.length - 1; i++) {
    if (Math.abs(angleDelta(bearing(raw[i], raw[i + 1]), bearing(raw[i - 1], raw[i]))) > .025) corners.push(raw[i]);
  }
  corners.push(raw.at(-1));
  const result = [corners[0]];
  for (let i = 1; i < corners.length - 1; i++) {
    const a = corners[i - 1], b = corners[i], c = corners[i + 1];
    let rounded = null;
    for (let trim = Math.min(config.cornerTrim, distance(a, b) * .44, distance(b, c) * .44); trim > .2; trim *= .65) {
      const from = lerp(b, a, trim / distance(a, b)), to = lerp(b, c, trim / distance(b, c));
      const count = Math.max(3, Math.ceil(trim * 2 / config.sampleSpacing));
      const samples = Array.from({ length: count + 1 }, (_, j) => lerp(lerp(from, b, j / count), lerp(b, to, j / count), j / count));
      if (!collision || samples.every((p, j) => collision.valid(p.x, p.z, bearing(samples[Math.max(0, j - 1)], samples[Math.min(count, j + 1)]), .05))) { rounded = samples; break; }
    }
    result.push(...(rounded || [b]));
  }
  result.push(corners.at(-1));
  const dense = [result[0]];
  for (let i = 1; i < result.length; i++) {
    const a = result[i - 1], b = result[i], count = Math.max(1, Math.ceil(distance(a, b) / config.sampleSpacing));
    for (let j = 1; j <= count; j++) dense.push(lerp(a, b, j / count));
  }
  return dense;
}
