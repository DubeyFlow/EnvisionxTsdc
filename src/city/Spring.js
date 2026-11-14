// Closed-form critically damped spring; accepts vector-like objects with x/y/z.
export function spring(position, velocity, target, omega, dt) {
  const decay = Math.exp(-omega * dt);
  for (const key of ['x', 'y', 'z']) {
    const offset = position[key] - target[key], term = velocity[key] + omega * offset;
    position[key] = target[key] + (offset + term * dt) * decay;
    velocity[key] = (velocity[key] - omega * term * dt) * decay;
  }
}
