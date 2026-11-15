import { angleDelta, clamp, distance } from './config.js';
import { CollisionWorld } from './CollisionWorld.js';
import { segmentProjection } from './RoadNetwork.js';
import { bearing, smoothRoute } from './NavigationPath.js';
import { NAVIGATION } from './NavigationConfig.js';
import { VEHICLE,engineAcceleration,brakeDeceleration,steeringLimit } from './VehicleTuning.js';

export class AutoNavigator {
  constructor(roads, collision = new CollisionWorld(roads), tuning = {}) {
    this.roads = roads; this.collision = collision; this.config = { ...NAVIGATION, ...tuning };
    this.edgeCache = new Map(); this.cancel();
  }
  cancel() {
    this.active = false; this.path = []; this.destination = null; this.index = 0;
    this.remaining = 0; this.status = 'idle'; this.error = ''; this.blockedTime = 0;
  }
  fail(message) { this.active = false; this.status = 'error'; this.error = message; return { error: message }; }
  manualOverride(input) {
    if (!this.active || !(input.throttle || input.brake || input.steer)) return false;
    this.cancel(); return true;
  }
  get revision() { return `${this.roads.revision}:${this.collision.revision}`; }
  edgeAllowed(a, b) {
    const key = this.roads.edgeKey(a.id, b.id);
    if (!this.edgeCache.has(key)) {
      const yaw = bearing(a, b), count = Math.max(1, Math.ceil(distance(a, b) / .75));
      let valid = true;
      for (let i = 0; i <= count; i++) {
        if (!this.collision.valid(a.x + (b.x - a.x) * i / count, a.z + (b.z - a.z) * i / count, yaw, .05)) { valid = false; break; }
      }
      this.edgeCache.set(key, valid);
    }
    return this.edgeCache.get(key);
  }
  plan(car) {
    if (this.cacheRevision !== this.revision) { this.edgeCache.clear(); this.cacheRevision = this.revision; }
    const path = this.roads.route(car, this.destination.bay, { edgeAllowed: (a, b) => this.edgeAllowed(a, b) });
    if (!path?.length) return false;
    this.path = smoothRoute(path, this.collision, this.config); this.index = 0;
    this.lengths = [0];
    for (let i = 1; i < this.path.length; i++) this.lengths.push(this.lengths[i - 1] + distance(this.path[i - 1], this.path[i]));
    this.progress = 0; this.remaining = this.lengths.at(-1); this.routeRevision = this.revision;
    this.blockedTime = 0; this.stallTime = 0; this.lastProgress = 0;
    return true;
  }
  start(car, destination) {
    this.cancel();
    if (!destination?.bay || !Number.isFinite(destination.bay.x) || !Number.isFinite(destination.bay.z)) { this.fail('Destination unavailable. Choose another store.'); return false; }
    this.destination = destination; this.elapsed = 0; this.lastReplan = -Infinity; this.replans = 0; this.consecutiveReplans = 0;
    const bay = destination.bay;
    if (![car.x, car.z, car.yaw, bay.yaw].every(Number.isFinite) ||
      !this.collision.valid(car.x, car.z, car.yaw) || !this.collision.valid(bay.x, bay.z, bay.yaw) ||
      distance(car, this.roads.nearest(car)) > 4.5 || distance(bay, this.roads.nearest(bay)) > 1.5 || !this.plan(car)) {
      this.fail('No safe connected route. Return to the road, choose another store, or use Quick Browse.'); return false;
    }
    this.active = true; this.status = 'driving'; return true;
  }
  replan(car) {
    this.replans++; this.consecutiveReplans++; this.lastReplan = this.elapsed;
    if (this.consecutiveReplans > this.config.maxReplans || !this.plan(car)) return this.fail('Route unavailable or obstructed. Take the wheel or choose another store.');
    this.status = 'recalculated'; return null;
  }
  update(car, dt, blocked = false) {
    if (!this.active) return null;
    const cfg = this.config, bay = this.destination.bay;
    this.elapsed += dt; this.blockedTime = blocked ? this.blockedTime + dt : 0;
    if (this.revision !== this.routeRevision) { const failure = this.replan(car); if (failure) return failure; }
    // Monotonic local projection avoids jumping to a later crossing of the route.
    let best = this.path.length === 1 ? distance(car, bay) : Infinity, projected = this.progress;
    for (let i = Math.max(1, this.index - 2); i < Math.min(this.path.length, this.index + 18); i++) {
      const p = segmentProjection(car, this.path[i - 1], this.path[i]), d = distance(car, p);
      if (d < best) { best = d; projected = this.lengths[i - 1] + distance(this.path[i - 1], p); }
    }
    this.progress = Math.max(this.progress, projected);
    if (this.progress > 3) this.consecutiveReplans = 0;
    while (this.index < this.path.length - 1 && this.lengths[this.index] < this.progress) this.index++;
    this.remaining = Math.max(distance(car, bay), this.lengths.at(-1) - this.progress);
    this.stallTime = this.progress - this.lastProgress > .15 ? 0 : this.stallTime + dt;
    if (!this.stallTime) this.lastProgress = this.progress;
    if ((best > cfg.deviationTolerance || this.blockedTime > cfg.blockedTimeout || this.stallTime > cfg.stallTimeout) && this.elapsed - this.lastReplan > cfg.replanDelay) {
      const failure = this.replan(car); if (failure) return failure;
    }
    const atBay = distance(car, bay) <= cfg.parkingTolerance && this.index > this.path.length - 8;
    if (atBay && Math.abs(car.speed) <= cfg.parkingSpeed) {
      if (Math.abs(angleDelta(car.yaw, bay.yaw)) > cfg.parkingHeadingTolerance) return this.fail('Parking approach needs adjustment. Take the wheel to finish parking.');
      this.active = false; this.status = 'arrived'; this.remaining = 0; return { arrived: true };
    }
    const lookahead = clamp(cfg.lookaheadBase + Math.abs(car.speed) * cfg.lookaheadSpeed, cfg.lookaheadMin, cfg.lookaheadMax);
    let i = this.index;
    while (i < this.path.length - 1 && this.lengths[i] < this.progress + lookahead) i++;
    const target = this.path[i];
    const delta=angleDelta(bearing(car,target),car.yaw),limit=steeringLimit(car.speed);
    const steer=clamp(Math.atan(2*VEHICLE.wheelbase*Math.sin(delta)/Math.max(1,distance(car,target)))/limit,-1,1);
    let desired = cfg.cruiseSpeed;
    // Brake for upcoming turns before reaching the junction.
    for (let j = this.index; j < this.path.length - 1 && this.lengths[j] - this.progress < 12; j++) {
      const turn = Math.abs(angleDelta(bearing(this.path[j], this.path[j + 1]), car.yaw));
      if (turn > .55) desired = Math.min(desired, Math.sqrt(cfg.turnSpeed ** 2 + 2 * cfg.braking * Math.max(0, this.lengths[j] - this.progress - 3)));
    }
    // Reserve braking capacity for the speed controller's settling time, so the
    // car reaches walking speed before the bay instead of crossing it to stop.
    desired = Math.min(desired, Math.abs(delta) > .6 ? cfg.turnSpeed : cfg.cruiseSpeed, Math.sqrt(2 * cfg.braking * cfg.parkingBrakeReserve * Math.max(0, this.remaining - cfg.parkingTolerance)));
    if (this.remaining < 3) { desired = Math.min(desired, Math.max(.12, (this.remaining - cfg.parkingTolerance) * .85)); this.status = 'parking'; }
    if (atBay) desired = 0;
    const speedError = desired - car.speed, acceleration = clamp(speedError * 2, -cfg.braking, cfg.acceleration);
    const engineForce=engineAcceleration(car.speed,'auto');
    return { steer, throttle: desired > 0 && acceleration > 0 && !atBay ? clamp(acceleration / engineForce, 0, 1) : 0,
      brake:acceleration<0||atBay?clamp(Math.max(-acceleration,atBay?.4:0)/brakeDeceleration(car.speed,'auto'),0,1):0,allowReverse:false,profile:'auto'};
  }
}
