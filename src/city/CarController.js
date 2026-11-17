import { CITY, clamp, angleDelta, distance } from './config.js';
import { VEHICLE as V,engineAcceleration,brakeDeceleration,steeringLimit } from './VehicleTuning.js';

const approach = (v, target, amount) => v + clamp(target - v, -amount, amount);
export class CarController {
  constructor(collision) { this.collision = collision; this.safePoses = []; this.reset(true); }
  reset(toSpawn = false) {
    const current = this.state || CITY.spawn;
    const candidates = toSpawn ? [CITY.spawn] : [...this.safePoses, ...this.collision.roads.nodes.flatMap(n => n.links.map(id => {
      const next = this.collision.roads.nodes[id]; return { x: n.x, z: n.z, yaw: Math.atan2(next.x - n.x, -(next.z - n.z)) };
    })), CITY.spawn].filter(p => this.collision.valid(p.x, p.z, p.yaw, .2)).sort((a, b) => distance(a, current) - distance(b, current));
    this.state = { ...(candidates[0] || CITY.spawn), speed: 0, steer: 0, wheel: 0, acceleration: 0, braking: false,brakePressure:0 };
    this.previous = { ...this.state }; this.blocked = false; this.reverseHold = 0; this.safeTimer = 0;
  }
  stop() { this.state.speed = 0; this.state.steer = 0; this.state.acceleration = 0; this.state.braking = false;this.state.brakePressure=0; this.reverseHold = 0; this.previous = { ...this.state }; }
  update(dt, input) {
    if(!Number.isFinite(dt)||dt<=0)return;dt=Math.min(dt,V.maxUpdateDelta);
    if(![this.state.x,this.state.z,this.state.yaw,this.state.speed,this.state.steer,this.state.wheel].every(Number.isFinite)){this.reset(true);this.lastCollision={category:'invalid-state'};return;}
    input={...input,...Object.fromEntries(['steer','throttle','brake'].map(k=>[k,clamp(Number.isFinite(input?.[k])?input[k]:0,k==='steer'?-1:0,1)]))};
    const s = this.state; this.previous = { ...s };const automatic=input.profile==='auto',profile=automatic?'auto':'manual';
    const steerLimit=steeringLimit(s.speed),targetSteer=input.steer*steerLimit;
    s.steer=automatic?approach(s.steer,targetSteer,dt*V.steerRate):s.steer+clamp((targetSteer-s.steer)*(1-Math.exp(-dt*V.steerResponse)),-dt*V.steerRate,dt*V.steerRate);s.steer=clamp(s.steer,-steerLimit,steerLimit);
    s.braking = !!input.brake && s.speed > .05 || !!input.throttle && s.speed < -.05;
    if (input.throttle && !input.brake) {
      this.reverseHold = 0;
      s.brakePressure=0;s.speed=s.speed<0?approach(s.speed,0,dt*brakeDeceleration(s.speed,profile)*input.throttle):s.speed+engineAcceleration(s.speed,profile)*input.throttle*dt;
    } else if (input.brake) {
      s.brakePressure=automatic?input.brake:(s.brakePressure||0)+(input.brake-(s.brakePressure||0))*(1-Math.exp(-dt*V.brakeResponse));
      if(s.speed>0){s.speed=approach(s.speed,0,brakeDeceleration(s.speed,profile)*s.brakePressure*dt);this.reverseHold=0;}
      else{this.reverseHold+=dt;if(input.allowReverse!==false&&this.reverseHold>V.reverseDelay)s.speed-=V.reverseAcceleration*input.brake*dt;}
    } else {this.reverseHold=0;s.brakePressure=0;s.speed=approach(s.speed,0,dt*(V.coastBase+V.coastDrag*Math.abs(s.speed)));}
    s.speed=clamp(s.speed,-V.maxReverseSpeed,automatic?V.auto.cruiseSpeed:V.maxForwardSpeed);
    const yaw=s.yaw+s.speed/V.wheelbase*Math.tan(s.steer)*dt;
    const x = s.x + Math.sin(yaw) * s.speed * dt, z = s.z - Math.cos(yaw) * s.speed * dt;
    const movement=this.collision.move(this.previous,{x,z,yaw});this.blocked=!!movement.hit;this.lastCollision=movement.hit;
    const requested=Math.hypot(x-s.x,z-s.z),travelled=Math.hypot(movement.pose.x-s.x,movement.pose.z-s.z),direction=Math.sign(s.speed);
    s.x=movement.pose.x;s.z=movement.pose.z;s.yaw=movement.pose.yaw;s.wheel+=direction*travelled/V.wheelRadius;
    if (!this.blocked) {
      this.safeTimer += dt;
      if (this.safeTimer > .5 && this.collision.valid(s.x, s.z, s.yaw, .25)) {
        this.safeTimer = 0; this.safePoses.push({ x: s.x, z: s.z, yaw: s.yaw }); if (this.safePoses.length > 180) this.safePoses.shift();
      }
    }
    else{s.speed*=requested?Math.min(1,travelled/requested):0;if(Math.abs(s.speed)<V.contactStopSpeed)s.speed=0;}
    s.acceleration=clamp((s.speed-this.previous.speed)/dt,-V.brakeHigh,V.acceleration);
  }
  pose(alpha) {
    const a = this.previous, b = this.state;
    return { ...b, x: a.x + (b.x - a.x) * alpha, z: a.z + (b.z - a.z) * alpha, yaw: a.yaw + angleDelta(b.yaw, a.yaw) * alpha, wheel: a.wheel + (b.wheel - a.wheel) * alpha };
  }
}
