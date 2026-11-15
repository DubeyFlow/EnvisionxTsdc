import { spring } from './Spring.js';
import { clearCameraPosition } from './CameraObstruction.js';
export class DrivingCamera {
  constructor(camera, reduced, collision) {
    this.camera = camera; this.reduced = reduced; this.collision = collision; this.firstPerson = false; this.initial = true;
    // Use the camera's vector type so the rig is independent of renderer ownership.
    this.Vector = camera.position.constructor;
    this.target = new this.Vector(); this.velocity = new this.Vector(); this.targetVelocity = new this.Vector(); this.switchTime = 0;
  }
  toggle() { this.firstPerson = !this.firstPerson; this.switchTime = this.reduced ? 0 : .4; if (this.reduced) this.initial = true; this.velocity.set(0, 0, 0); }
  setVehicleView(view){this.vehicleView=view;this.initial=true;}
  capture() { return { position: { ...this.camera.position }, target: { ...this.target }, fov: this.camera.fov, firstPerson: this.firstPerson }; }
  drivingView(car) {
    const x = Math.sin(car.yaw), z = -Math.cos(car.yaw), first = this.firstPerson;
    const v=this.vehicleView||{eyeForward:.08,eyeSide:.38,eyeHeight:1.4,targetHeight:1.28};
    const position = first ? { x: car.x + x * v.eyeForward + Math.cos(car.yaw) * v.eyeSide, y: v.eyeHeight, z: car.z + z * v.eyeForward + Math.sin(car.yaw) * v.eyeSide } : { x: car.x - x * 7.2, y: 3.2, z: car.z - z * 7.2 };
    const target = first ? { x: position.x + x * 14, y: v.targetHeight, z: position.z + z * 14 } : { x: car.x + x * (car.speed < -.1 ? 1.5 : 4), y: .9, z: car.z + z * (car.speed < -.1 ? 1.5 : 4) };
    return { position: clearCameraPosition({ x: car.x, y: 1.3, z: car.z }, position, this.collision.boxes), target, fov: first ? 58 : 50, firstPerson: first };
  }
  transitionTo(view, duration) {
    this.scripted = null;
    this.cinematic = { start: this.capture(), end: view, elapsed: 0, duration: this.reduced ? 0 : duration };
  }
  release(view) {
    this.scripted = null;
    this.cinematic = null; this.firstPerson = view.firstPerson; this.camera.position.copy(view.position); this.target.copy(view.target); this.camera.fov = view.fov;
    this.velocity.set(0, 0, 0); this.targetVelocity.set(0, 0, 0); this.switchTime = 0; this.initial = false;
  }
  clearObstruction(anchor, position) {
    position.copy(clearCameraPosition(anchor, position, this.collision.boxes));
  }
  update(car, dt, overview = false) {
    if (this.scripted) { const view = this.scripted; this.camera.position.copy(view.position); this.target.copy(view.target); this.camera.fov = view.fov ?? 50; this.camera.updateProjectionMatrix(); this.camera.lookAt(this.target); return; }
    if (this.cinematic) {
      const t = this.cinematic; t.elapsed += dt;
      const p = t.duration ? Math.min(1, t.elapsed / t.duration) : 1, ease = p * p * (3 - 2 * p);
      for (const key of ['x', 'y', 'z']) { this.camera.position[key] = t.start.position[key] + (t.end.position[key] - t.start.position[key]) * ease; this.target[key] = t.start.target[key] + (t.end.target[key] - t.start.target[key]) * ease; }
      this.camera.fov = t.start.fov + ((t.end.fov ?? 50) - t.start.fov) * ease; this.camera.updateProjectionMatrix(); this.camera.lookAt(this.target); return;
    }
    const forward = new this.Vector(Math.sin(car.yaw), 0, -Math.cos(car.yaw));
    const anchor = new this.Vector(car.x, 1.3, car.z);
    const position = new this.Vector(car.x, 0, car.z), target = position.clone();
    if (overview) { position.add(new this.Vector(45, 37, 53)); target.set(car.x - 9, 0, car.z - 10); }
    else if (this.firstPerson) { const v=this.vehicleView||{eyeForward:.08,eyeSide:.38,eyeHeight:1.4,targetHeight:1.28};position.addScaledVector(forward, v.eyeForward); position.add(new this.Vector(Math.cos(car.yaw) * v.eyeSide, 0, Math.sin(car.yaw) * v.eyeSide)); position.y = v.eyeHeight; target.copy(position).addScaledVector(forward, 14); target.y = v.targetHeight; }
    else {
      position.addScaledVector(forward,-7.2);position.y=3.2;
      const wanted=car.speed<-.1?1.5:4;
      this.lookDistance=this.initial||this.reduced?wanted:(this.lookDistance??4)+(wanted-(this.lookDistance??4))*(1-Math.exp(-dt*5));
      target.addScaledVector(forward,this.lookDistance);target.y=.9;
      const anticipation=this.reduced?0:Math.max(-.45,Math.min(.45,(car.steer||0)*(car.speed||0)*.08));
      target.x+=Math.cos(car.yaw)*anticipation;target.z+=Math.sin(car.yaw)*anticipation;
    }
    if (!overview) this.clearObstruction(anchor, position);
    if (this.initial || this.reduced) { this.camera.position.copy(position); this.target.copy(target); this.velocity.set(0, 0, 0); this.targetVelocity.set(0, 0, 0); }
    else if (this.firstPerson && this.switchTime <= 0) {
      this.camera.position.copy(position); spring(this.target, this.targetVelocity, target, 18, dt);
    } else { spring(this.camera.position, this.velocity, position, this.switchTime > 0 ? 18 : 10, dt); spring(this.target, this.targetVelocity, target, 14, dt); }
    if (!overview) this.clearObstruction(anchor, this.camera.position);
    const fov = this.firstPerson && !overview ? 58 : 50;
    this.camera.fov += (fov - this.camera.fov) * (this.reduced ? 1 : 1 - Math.exp(-dt * 12)); this.camera.updateProjectionMatrix();
    this.camera.lookAt(this.target); this.initial = false; this.switchTime = Math.max(0, this.switchTime - dt);
  }
}
