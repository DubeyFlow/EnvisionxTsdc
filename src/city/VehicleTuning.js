// Source car, roads and buildings use metres. No display-only speed multiplier.
export const UNITS=Object.freeze({metresPerWorldUnit:1,kmhPerWorldSpeed:3.6});
export const toKmh=speed=>speed*UNITS.kmhPerWorldSpeed;
export const fromKmh=speed=>speed/UNITS.kmhPerWorldSpeed;
export const VEHICLE=Object.freeze({
  maxForwardSpeed:fromKmh(120),maxReverseSpeed:fromKmh(10),
  acceleration:4.55,accelerationFalloff:.25,reverseAcceleration:2.3,
  brakeLow:7.5,brakeHigh:13,brakeResponse:10,reverseDelay:.3,
  coastBase:.65,coastDrag:.045,wheelbase:2.5,wheelRadius:.34,
  steerLow:.62,steerSpeedReduction:.08,lateralAcceleration:8,
  steerRate:2.8,steerResponse:8,maxUpdateDelta:1/30,contactStopSpeed:.25,
  auto:Object.freeze({cruiseSpeed:4.6,turnSpeed:1.5,acceleration:1.5,braking:2.4,engineAcceleration:3.5,engineFalloff:.45,engineReferenceSpeed:9.72,brake:7.5}),
  camera:Object.freeze({distance:7.2,distanceGain:2,height:3.2,heightGain:.3,fov:50,fovGain:4,firstPersonFov:58,lookAhead:4,lookAheadGain:2}),
});
const clamp01=v=>Math.max(0,Math.min(1,v));
export const speedBlend=speed=>{const t=clamp01(Math.max(0,speed)/VEHICLE.maxForwardSpeed);return t*t*(3-2*t);};
export function steeringLimit(speed){const v=Math.abs(speed);return Math.min(VEHICLE.steerLow/(1+v*VEHICLE.steerSpeedReduction),Math.atan(VEHICLE.lateralAcceleration*VEHICLE.wheelbase/Math.max(1,v*v)));}
export function engineAcceleration(speed,profile='manual'){const v=Math.max(0,speed);return profile==='auto'?Math.max(.1,VEHICLE.auto.engineAcceleration*(1-VEHICLE.auto.engineFalloff*v/VEHICLE.auto.engineReferenceSpeed)):VEHICLE.acceleration*(1-VEHICLE.accelerationFalloff*clamp01(v/VEHICLE.maxForwardSpeed)**2);}
export const brakeDeceleration=(speed,profile='manual')=>profile==='auto'?VEHICLE.auto.brake:VEHICLE.brakeLow+(VEHICLE.brakeHigh-VEHICLE.brakeLow)*speedBlend(Math.abs(speed));
