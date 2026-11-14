import { CITY, clamp, angleDelta, distance } from './config.js';

const approach = (v, target, amount) => v + clamp(target - v, -amount, amount);
export class CarController {
  constructor(collision) { this.collision = collision; this.safePoses = []; this.reset(true); }
  reset(toSpawn = false) {
    const current = this.state || CITY.spawn;
    const candidates = toSpawn ? [CITY.spawn] : [...this.safePoses, ...this.collision.roads.nodes.flatMap(n => n.links.map(id => {
      const next = this.collision.roads.nodes[id]; return { x: n.x, z: n.z, yaw: Math.atan2(next.x - n.x, -(next.z - n.z)) };
    })), CITY.spawn].filter(p => this.collision.valid(p.x, p.z, p.yaw, .2)).sort((a, b) => distance(a, current) - distance(b, current));
    this.state = { ...(candidates[0] || CITY.spawn), speed: 0, steer: 0, wheel: 0, acceleration: 0, braking: false };
    this.previous = { ...this.state }; this.blocked = false; this.reverseHold = 0; this.safeTimer = 0;
  }
  stop() { this.state.speed = 0; this.state.steer = 0; this.state.acceleration = 0; this.state.braking = false; this.reverseHold = 0; this.previous = { ...this.state }; }
  update(dt, input) {
    const s = this.state; this.previous = { ...s };
    const steerLimit = .62 / (1 + Math.abs(s.speed) * .08);
    s.steer = approach(s.steer, input.steer * steerLimit, dt * 2.8);
    s.braking = !!input.brake && s.speed > .05 || !!input.throttle && s.speed < -.05;
    if (input.throttle && !input.brake) {
      this.reverseHold = 0;
      s.speed = s.speed < 0 ? approach(s.speed, 0, dt * 7.5) : s.speed + 3.5 * (1 - .45 * s.speed / 9.72) * input.throttle * dt;
    } else if (input.brake) {
      if (s.speed > 0) { s.speed = approach(s.speed, 0, 7.5 * input.brake * dt); this.reverseHold = 0; }
      else { this.reverseHold += dt; if (input.allowReverse !== false && this.reverseHold > .3) s.speed -= 2.3 * input.brake * dt; }
    } else { this.reverseHold = 0; s.speed = approach(s.speed, 0, dt * (.65 + .045 * Math.abs(s.speed))); }
    s.speed = clamp(s.speed, -2.78, 9.72);
    const yaw = s.yaw + s.speed / 2.5 * Math.tan(s.steer) * dt;
    const x = s.x + Math.sin(yaw) * s.speed * dt, z = s.z - Math.cos(yaw) * s.speed * dt;
    this.blocked = !this.collision.valid(x, z, yaw);
    if (!this.blocked) {
      s.x = x; s.z = z; s.yaw = yaw; s.wheel += s.speed * dt / .34;
      this.safeTimer += dt;
      if (this.safeTimer > .5 && this.collision.valid(s.x, s.z, s.yaw, .25)) {
        this.safeTimer = 0; this.safePoses.push({ x: s.x, z: s.z, yaw: s.yaw }); if (this.safePoses.length > 180) this.safePoses.shift();
      }
    }
    else { s.speed = 0; }
    s.acceleration = clamp((s.speed - this.previous.speed) / dt, -8, 5);
  }
  pose(alpha) {
    const a = this.previous, b = this.state;
    return { ...b, x: a.x + (b.x - a.x) * alpha, z: a.z + (b.z - a.z) * alpha, yaw: a.yaw + angleDelta(b.yaw, a.yaw) * alpha, wheel: a.wheel + (b.wheel - a.wheel) * alpha };
  }
}
