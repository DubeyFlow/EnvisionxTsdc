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
    this.remaining = 0; this.status = 'idle'; this.error = ''; this.blockedTime = 0;this.reverse=false;this.goal=null;this.finalGoal=null;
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
    // Narrow source streets do not have space for an invented U-turn island.
    // Try forward A*, then a real low-speed reversing route using the same controller.
    let path=null;
    routeSearch:for(const reverse of[false,true]){
      const offset=reverse?Math.PI:0;
      const goal=this.goal||this.destination.bay;
      // These are parallel stopping bays, usable in either street direction.
      for(const yaw of this.goal?[goal.yaw]:[goal.yaw,goal.yaw+Math.PI]){
      const candidate=this.roads.route({...car,yaw:car.yaw+offset},{...goal,yaw:yaw+offset},{edgeAllowed:(a,b)=>this.edgeAllowed(a,b)});
      if(!candidate?.length)continue;
      if(candidate.length===1&&Math.abs(angleDelta(car.yaw,yaw))>this.config.parkingHeadingTolerance)continue;
      const length=candidate.slice(1).reduce((n,p,i)=>n+distance(candidate[i],p),0),heading=car.yaw+offset;
      const lateral=Math.abs((car.x-candidate[0].x)*Math.cos(heading)+(car.z-candidate[0].z)*Math.sin(heading));
      if(length<8&&lateral>.35)continue; // Reserve room to align before parking.
      const corners=candidate.some((p,i)=>i>0&&i<candidate.length-1&&Math.abs(angleDelta(bearing(p,candidate[i+1]),bearing(candidate[i-1],p)))>2.4);
      let tail=0,tight=false;for(let i=candidate.length-2;i>0;i--){tail+=distance(candidate[i],candidate[i+1]);if(tail>=12)break;if(Math.abs(angleDelta(bearing(candidate[i],candidate[i+1]),bearing(candidate[i-1],candidate[i])))>.65)tight=true;}
      if(corners||tight)continue;path=candidate;this.reverse=reverse;this.parkingYaw=yaw;break routeSearch;
      }
    }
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
      distance(car, this.roads.nearest(car)) > 4.5 || distance(bay, this.roads.nearest(bay)) > 1.5 || !this.planWithManeuver(car)) {
      this.fail('No safe connected route. Return to the road, choose another store, or use Quick Browse.'); return false;
    }
    this.active = true; this.status = 'driving'; return true;
  }
  planWithManeuver(car){
    if(this.plan(car))return true;
    // A manoeuvre cannot repair a disconnected/blocked street component. Check
    // connectivity once before considering setup poses, without heading limits.
    if(!this.roads.route({x:car.x,z:car.z},{x:this.destination.bay.x,z:this.destination.bay.z},{edgeAllowed:(a,b)=>this.edgeAllowed(a,b)}))return false;
    // A parallel bay opposite the current one may need a forward setup followed
    // by reverse parking. Both legs are collision-checked A* paths, with a full
    // physical stop between them. No heading or position is snapped.
    const candidates=this.roads.nodes.filter(n=>{const dx=n.x-car.x,dz=n.z-car.z,forward=dx*Math.sin(car.yaw)-dz*Math.cos(car.yaw);return forward>8&&forward<80&&Math.abs(n.z)<.01&&distance(n,this.destination.bay)>10&&(Math.abs(Math.cos(car.yaw))<.7||Math.abs(dx)>12)&&this.collision.valid(n.x,n.z,Math.PI/2,.1);}).sort((a,b)=>distance(a,car)-distance(b,car));
    for(const p of candidates){const direction=Math.abs(Math.sin(car.yaw))>.7?Math.sign(Math.sin(car.yaw)):Math.sign(p.x-car.x);this.goal={x:p.x,z:p.z,yaw:direction*Math.PI/2};if(!this.plan(car))continue;const setup=this.goal;this.goal=null;if(!this.plan(setup))continue;this.goal=setup;this.finalGoal=this.destination.bay;return this.plan(car);}
    this.goal=null;return false;
  }
  replan(car) {
    this.replans++; this.consecutiveReplans++; this.lastReplan = this.elapsed;
    if (this.consecutiveReplans > this.config.maxReplans || !this.plan(car)) return this.fail('Route unavailable or obstructed. Take the wheel or choose another store.');
    this.status = 'recalculated'; return null;
  }
  update(car, dt, blocked = false) {
    if (!this.active) return null;
    const cfg = this.config, bay = this.goal||this.destination.bay;
    this.elapsed += dt; this.blockedTime = blocked ? this.blockedTime + dt : 0;
    if(this.reverse&&car.speed>.03)return{steer:0,throttle:0,brake:cfg.braking/brakeDeceleration(car.speed,'auto'),allowReverse:false,profile:'auto'};
    if(!this.reverse&&car.speed<-.03)return{steer:0,brake:0,throttle:cfg.braking/brakeDeceleration(car.speed,'auto'),profile:'auto'};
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
      if(this.finalGoal){this.goal=null;this.finalGoal=null;if(!this.plan(car))return this.fail('Parking setup unavailable. Take the wheel.');this.status='parking';return{steer:0,throttle:0,brake:0,profile:'auto'};}
      if (Math.abs(angleDelta(car.yaw, this.parkingYaw)) > cfg.parkingHeadingTolerance) return this.fail('Parking approach needs adjustment. Take the wheel to finish parking.');
      this.active = false; this.status = 'arrived'; this.remaining = 0; return { arrived: true };
    }
    const lookahead = clamp(cfg.lookaheadBase + Math.abs(car.speed) * cfg.lookaheadSpeed, cfg.lookaheadMin, cfg.lookaheadMax);
    let i = this.index;
    while (i < this.path.length - 1 && this.lengths[i] < this.progress + lookahead) i++;
    const target = this.path[i];
    const heading=car.yaw+(this.reverse?Math.PI:0),delta=angleDelta(bearing(car,target),heading),limit=steeringLimit(car.speed);
    const steer=clamp(Math.atan(2*VEHICLE.wheelbase*Math.sin(delta)/Math.max(1,distance(car,target)))/limit,-1,1)*(this.reverse?-1:1);
    let desired = this.reverse?Math.min(2,cfg.cruiseSpeed):cfg.cruiseSpeed;
    // Brake for upcoming turns before reaching the junction.
    for (let j = this.index; j < this.path.length - 1 && this.lengths[j] - this.progress < 12; j++) {
      const turn = Math.abs(angleDelta(bearing(this.path[j], this.path[j + 1]), heading));
      if (turn > .55) desired = Math.min(desired, Math.sqrt(cfg.turnSpeed ** 2 + 2 * cfg.braking * Math.max(0, this.lengths[j] - this.progress - 3)));
    }
    // Reserve braking capacity for the speed controller's settling time, so the
    // car reaches walking speed before the bay instead of crossing it to stop.
    desired = Math.min(desired, Math.abs(delta) > .6 ? cfg.turnSpeed : cfg.cruiseSpeed, Math.sqrt(2 * cfg.braking * cfg.parkingBrakeReserve * Math.max(0, this.remaining - cfg.parkingTolerance)));
    if (this.remaining < 3) { desired = Math.min(desired, Math.max(.12, (this.remaining - cfg.parkingTolerance) * .85)); this.status = 'parking'; }
    if (atBay) desired = 0;
    const speedError = desired - (this.reverse?-car.speed:car.speed), acceleration = clamp(speedError * 2, -cfg.braking, cfg.acceleration);
    if(this.reverse)return{steer,brake:desired>0&&acceleration>0&&!atBay?clamp(acceleration/VEHICLE.reverseAcceleration,0,1):0,throttle:acceleration<0||atBay?clamp(Math.max(-acceleration,atBay?.4:0)/brakeDeceleration(car.speed,'auto'),0,1):0,allowReverse:true,profile:'auto'};
    const engineForce=engineAcceleration(car.speed,'auto');
    return { steer, throttle: desired > 0 && acceleration > 0 && !atBay ? clamp(acceleration / engineForce, 0, 1) : 0,
      brake:acceleration<0||atBay?clamp(Math.max(-acceleration,atBay?.4:0)/brakeDeceleration(car.speed,'auto'),0,1):0,allowReverse:false,profile:'auto'};
  }
}
