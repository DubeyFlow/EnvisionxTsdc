import test from 'node:test';
import assert from 'node:assert/strict';
import {RoadNetwork} from '../src/city/RoadNetwork.js';
import {CollisionWorld} from '../src/city/CollisionWorld.js';
import {CarController} from '../src/city/CarController.js';
import {CROSS_STREETS} from '../src/city/neon/DenseLayout.js';
import {RoadSurfaceQuery} from '../src/city/RoadSurfaceQuery.js';
import {CITY} from '../src/city/config.js';
import {VEHICLE,toKmh,steeringLimit} from '../src/city/VehicleTuning.js';
test('junction coverage uses the connected surface union, with the current source junction plus the legacy capsule-union regression',()=>{
  const roads=new RoadNetwork(),world=new CollisionWorld(roads),car=new CarController(world);assert.equal(world.valid(CROSS_STREETS[0],4,0),true);Object.assign(car.state,{x:CROSS_STREETS[0],z:4,yaw:0});for(let i=0;i<60;i++)car.update(CITY.step,{throttle:1,steer:0,brake:0});assert.ok(car.state.z<4);assert.equal(car.blocked,false);
  // A tyre circle spanning a perpendicular junction fits the union, not either strip.
  const cross=new RoadNetwork();cross.paths=[];cross.addPath([{x:-10,z:0},{x:10,z:0}],2);cross.addPath([{x:0,z:-10},{x:0,z:10}],2);const surface=new RoadSurfaceQuery(cross.paths);assert.equal(surface.contains(1.5,1.5,.6),true);assert.equal(surface.contains(2.5,2.5,.6),false);
});
test('circle/AABB corners use radial separation instead of an invisible expanded square',()=>{
  const c=new CollisionWorld({contains:()=>true});c.addBox(0,0,2,2);assert.equal(c.valid(1.8,3.15,0),true);assert.equal(c.valid(0,0,0),false);
});
test('swept contact stops at a thin solid obstacle even when both endpoints are clear',()=>{
  const c=new CollisionWorld({contains:()=>true});c.addBox(0,0,.04,20,3);const from={x:-8,z:0,yaw:Math.PI/2},to={x:8,z:0,yaw:Math.PI/2},hit=c.move(from,to);assert.ok(hit.hit);assert.ok(hit.pose.x<-2.3);assert.equal(c.valid(hit.pose.x,hit.pose.z,hit.pose.yaw),true);assert.ok(Math.abs(hit.pose.z)<1e-9);
});
test('parallel curb motion stays valid; glancing contact and reverse recovery remain bounded',()=>{
  const c=new CollisionWorld(new RoadNetwork()),car=new CarController(c);Object.assign(car.state,{x:-60,z:2.45,yaw:Math.PI/2});for(let i=0;i<60;i++)car.update(CITY.step,{throttle:1,steer:0,brake:0});assert.equal(car.blocked,false);assert.ok(car.state.x>-59);
  for(let i=0;i<180;i++){const before={...car.state};car.update(CITY.step,{throttle:1,steer:1,brake:0});assert.ok(Math.hypot(car.state.x-before.x,car.state.z-before.z)<=VEHICLE.maxForwardSpeed*CITY.step+1e-7);assert.ok(c.valid(car.state.x,car.state.z,car.state.yaw));}const before={...car.state};for(let i=0;i<90;i++)car.update(CITY.step,{throttle:0,steer:0,brake:1});assert.ok(Math.hypot(car.state.x-before.x,car.state.z-before.z)>.1);
});
test('nonfinite states and invalid time deltas cannot inject unstable velocities or transforms',()=>{
  const car=new CarController(new CollisionWorld(new RoadNetwork())),before={...car.state};car.update(NaN,{throttle:1});assert.deepEqual(car.state,before);car.state.speed=Infinity;car.update(CITY.step,{throttle:1});assert.equal(car.state.speed,0);assert.deepEqual({x:car.state.x,z:car.state.z,yaw:car.state.yaw},CITY.spawn);
});
test('real integration builds speed progressively, reaches exactly 120 km/h and never exceeds it',()=>{
  const car=new CarController(new CollisionWorld({contains:()=>true})),trace=[];let reached;
  for(let i=0;i<1200;i++){car.update(CITY.step,{throttle:1,steer:0,brake:0});assert.ok(toKmh(car.state.speed)<=120+1e-9);if(i%60===59)trace.push(car.state.speed);if(!reached&&car.state.speed===VEHICLE.maxForwardSpeed)reached=(i+1)*CITY.step;}
  assert.ok(trace[0]>4&&trace[0]<5);assert.ok(reached>7&&reached<9);assert.ok(Math.abs(toKmh(car.state.speed)-120)<1e-9);assert.ok(trace.slice(0,7).every((v,i)=>i===0||v>trace[i-1]));assert.equal(VEHICLE.acceleration/3.5,1.3);
});
test('progressive braking has bounded deceleration and cannot instantly reverse from high speed',()=>{
  for(const kmh of[25,60,120]){const car=new CarController(new CollisionWorld({contains:()=>true}));car.state.speed=kmh/3.6;let stopped=false;for(let i=0;i<600;i++){const v=car.state.speed;car.update(CITY.step,{throttle:0,brake:1,steer:0});assert.ok(v-car.state.speed<=VEHICLE.brakeHigh*CITY.step+1e-9);assert.ok(car.state.speed>=0);if(!i)assert.ok(v-car.state.speed<3*CITY.step);if(!car.state.speed){stopped=true;break;}}assert.ok(stopped);for(let i=0;i<10;i++)car.update(CITY.step,{brake:1});assert.equal(car.state.speed,0);}
});
test('full high-speed steering stays within the lateral limit with finite, bounded heading changes',()=>{
  assert.ok(steeringLimit(2)>steeringLimit(20));for(const sign of[-1,1]){const car=new CarController(new CollisionWorld({contains:()=>true}));car.state.speed=VEHICLE.maxForwardSpeed;for(let i=0;i<300;i++){const yaw=car.state.yaw;car.update(CITY.step,{throttle:1,steer:sign});assert.ok(Math.abs(car.state.yaw-yaw)<.005);assert.ok(car.state.speed**2*Math.abs(Math.tan(car.state.steer))/VEHICLE.wheelbase<=VEHICLE.lateralAcceleration+1e-8);assert.ok([car.state.x,car.state.z,car.state.yaw].every(Number.isFinite));}}
});
