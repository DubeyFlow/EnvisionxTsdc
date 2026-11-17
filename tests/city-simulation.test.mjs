import test from 'node:test';
import assert from 'node:assert/strict';
import { RoadNetwork } from '../src/city/RoadNetwork.js';
import { CollisionWorld } from '../src/city/CollisionWorld.js';
import { CarController } from '../src/city/CarController.js';
import { AutoNavigator } from '../src/city/AutoNavigator.js';
import { spring } from '../src/city/Spring.js';
import { clearCameraPosition } from '../src/city/CameraObstruction.js';
import { AssetRegistry } from '../src/city/AssetRegistry.js';
import { InputManager } from '../src/city/InputManager.js';
import { DrivingCamera } from '../src/city/DrivingCamera.js';
import { CITY, DESTINATIONS, distance } from '../src/city/config.js';
import { VEHICLE } from '../src/city/VehicleTuning.js';

const roads = new RoadNetwork();
const coast = { throttle: 0, brake: 0, steer: 0 };
const go = { ...coast, throttle: 1 }, brake = { ...coast, brake: 1 };
function make(road = roads) { return new CarController(new CollisionWorld(road)); }
function run(car, input, seconds) { for (let i = 0; i < seconds * 60; i++) car.update(CITY.step, input); }
function at(car, x, z, yaw = 0) { car.state.x = x; car.state.z = z; car.state.yaw = yaw; car.previous = { ...car.state }; }

test('all graph nodes and all eight destinations belong to the arrival component', () => {
  const seen = new Set([0]), queue = [0]; while (queue.length) for (const n of roads.nodes[queue.shift()].links) if (!seen.has(n)) { seen.add(n); queue.push(n); }
  assert.equal(seen.size, roads.nodes.length);
  for (const d of DESTINATIONS) assert.ok(roads.route(CITY.spawn, d.bay)?.length);
});
test('acceleration is progressive, bounded and drives wheel roll', () => {
  const car = make(); at(car, -60, 0, Math.PI / 2); run(car, go, 1); const first = car.state.speed;
  assert.ok(first > 4 && first < 5); run(car, go, 5); assert.ok(car.state.speed <= VEHICLE.maxForwardSpeed); assert.ok(car.state.speed > first); assert.ok(car.state.wheel > 0); assert.ok(car.state.x > -40);
});
test('coasting naturally decelerates without spontaneous reverse', () => {
  const car = make(); at(car, -60, 0, Math.PI / 2); run(car, go, 1.5); const speed = car.state.speed; run(car, coast, 1); assert.ok(car.state.speed > 0 && car.state.speed < speed); run(car, coast, 10); assert.equal(car.state.speed, 0);
});
test('braking stops before reverse; held brake engages limited reverse', () => {
  const car = make(); at(car, -40, 0, Math.PI / 2); run(car, go, 1); run(car, brake, .75); assert.equal(car.state.speed, 0); run(car, brake, .8); assert.ok(car.state.speed < 0); run(car, brake, 1); assert.ok(car.state.speed >= -2.78); assert.ok(car.state.wheel < 8);
});
test('automatic braking cannot engage reverse', () => { const car = make(); run(car, { ...brake, allowReverse: false }, 2); assert.equal(car.state.speed, 0); });
test('steering is speed-dependent and reverse changes yaw in the opposite direction', () => {
  const unlimited = { nodes: [], contains: () => true }, a = make(unlimited), b = make(unlimited);
  a.state.speed = 2; b.state.speed = 9; run(a, { ...coast, steer: 1 }, .3); run(b, { ...coast, steer: 1 }, .3); assert.ok(a.state.steer > b.state.steer); assert.ok(a.state.yaw > 0);
  const reverse = make(unlimited); reverse.state.speed = -2; run(reverse, { ...coast, steer: 1 }, .3); assert.ok(reverse.state.yaw < CITY.spawn.yaw);
});
test('road-edge collision prevents leaving asphalt and permits backing away', () => {
  const car = make(); at(car, 0, 0, Math.PI / 2); run(car, { ...go, steer: 1 }, 4); assert.ok(car.collision.valid(car.state.x, car.state.z, car.state.yaw)); const hit = { ...car.state }; assert.equal(car.state.speed, 0); run(car, brake, .8); assert.ok(distance(hit, car.state) > .1);
});
test('solid proxy in the street blocks the car without tunnelling', () => {
  const car = make(); at(car, -25, 0, Math.PI / 2); car.collision.addBox(-10, 0, 2, 5, 4); run(car, go, 5); assert.ok(car.state.x < -12.8); assert.equal(car.state.speed, 0); assert.ok(car.blocked);
});
test('reset chooses a nearby valid location, clears motion and leaves remote spawn alone', () => {
  const car = make(); at(car, 75, -15); run(car, go, 1); car.state.x = 82; const prior = { ...car.state }; car.reset(); assert.ok(car.collision.valid(car.state.x, car.state.z, car.state.yaw)); assert.ok(distance(prior, car.state) < 15); assert.equal(car.state.speed, 0); assert.equal(car.state.steer, 0);
});
test('fixed simulation produces identical travel at 30/60/144 rendering Hz', () => {
  function simulate(fps) { const car = make(); at(car, -55, 0, Math.PI / 2); let accumulator = 0; for (let f = 0; f < fps * 3; f++) { accumulator += 1 / fps; while (accumulator + 1e-12 >= CITY.step) { car.update(CITY.step, go); accumulator -= CITY.step; } } return car.state; }
  for (const fps of [30, 144]) { const a = simulate(60), b = simulate(fps); assert.ok(distance(a, b) < 1e-7); assert.equal(a.speed, b.speed); }
});
test('camera spring settles consistently without overshoot at 30/60/144 Hz', () => {
  function simulate(fps) { const p = { x: 0, y: 0, z: 0 }, v = { ...p }, t = { x: 10, y: 3, z: -7 }; for (let i = 0; i < fps; i++) { spring(p, v, t, 10, 1 / fps); assert.ok(p.x <= 10); } return p; }
  const a = simulate(30), b = simulate(144); assert.ok(Math.abs(a.x - b.x) < 1e-10); assert.ok(Math.abs(a.x - 10) < .01);
});
test('Auto Drive reaches all eight bays through the connected street using the same vehicle simulation', () => {
  for (const d of DESTINATIONS) {
    const car = make(), auto = new AutoNavigator(roads); assert.ok(auto.start(car.state, d)); let arrived = false;
    for (let t = 0; t < 120 * 60; t++) { const input = auto.update(car.state, CITY.step, car.blocked); assert.ok(!input?.error, input?.error); if (input?.arrived) { car.stop(); arrived = true; break; } car.update(CITY.step, input); }
    assert.ok(arrived, `${d.id} arrival timed out`); assert.ok(distance(car.state, d.bay) < 1); assert.equal(car.state.speed, 0);
  }
});

test('camera retracts before a wall, leaves clear views alone and respects height', () => {
  const anchor = { x: 0, y: 1.3, z: 0 }, desired = { x: 0, y: 3.2, z: 8 };
  const boxes = [{ x: 0, z: 5, width: 8, depth: 2, height: 12, base: 0 }];
  const p = clearCameraPosition(anchor, desired, boxes); assert.ok(p.z < 3.75); assert.ok(p.z > 3); assert.ok(p.y >= .4);
  assert.deepEqual(clearCameraPosition(anchor, desired, [{ ...boxes[0], x: 20 }]), desired);
  assert.deepEqual(clearCameraPosition(anchor, anchor, boxes), anchor);
  const reverse = clearCameraPosition(anchor, { x: 0, y: 3, z: -8 }, boxes); assert.equal(reverse.z, -8);
});

test('resource registry disposes shared resources once and null model slots do not load', async () => {
  const assets = new AssetRegistry(); let geometry = 0, material = 0, texture = 0;
  const g = { dispose: () => geometry++ }, t = { isTexture: true, dispose: () => texture++ }, m = { map: t, dispose: () => material++ };
  assets.material(m); assets.own({ traverse: callback => { callback({ geometry: g, material: m }); callback({ geometry: g, material: m }); } });
  assert.equal(await assets.model(null), null); assert.equal(assets.pending.size, 0); assets.dispose(); assets.dispose();
  assert.deepEqual([geometry, material, texture], [1, 1, 1]);
});

test('keyboard ignores forms, suspends input, releases on blur and removes listeners on dispose', () => {
  const oldWindow = globalThis.window, oldDocument = globalThis.document;
  const win = new EventTarget(), doc = new EventTarget(); doc.querySelectorAll = () => [];
  globalThis.window = win; globalThis.document = doc; let enabled = true, actions = [];
  const manager = new InputManager({ enabled: () => enabled, onAction: key => actions.push(key) });
  const key = (type, value, inField = false) => { const e = new Event(type, { cancelable: true }); Object.defineProperties(e, { key: { value }, target: { value: { closest: () => inField ? {} : null } } }); win.dispatchEvent(e); return e; };
  try {
    key('keydown', 'w', true); assert.equal(manager.read().throttle, 0);
    key('keydown', 'w'); assert.equal(manager.read().throttle, 1); win.dispatchEvent(new Event('blur')); assert.equal(manager.read().throttle, 0);
    enabled = false; key('keydown', 'c'); assert.deepEqual(actions, ['w']); enabled = true;
    key('keydown', 'c'); assert.deepEqual(actions, ['w', 'c']); manager.dispose(); key('keydown', 'w'); assert.equal(manager.read().throttle, 0);
  } finally { manager.dispose(); globalThis.window = oldWindow; globalThis.document = oldDocument; }
});

class Vector {
  constructor(x = 0, y = 0, z = 0) { this.set(x, y, z); }
  set(x, y, z) { Object.assign(this, { x, y, z }); return this; }
  copy(p) { return this.set(p.x, p.y, p.z); }
  clone() { return new Vector(this.x, this.y, this.z); }
  add(p) { return this.set(this.x + p.x, this.y + p.y, this.z + p.z); }
  addScaledVector(p, s) { return this.set(this.x + p.x * s, this.y + p.y * s, this.z + p.z * s); }
}
function cameraRig(reduced = false) {
  const camera = { position: new Vector(), fov: 50, updateProjectionMatrix() {}, lookAt(p) { this.look = p.clone(); } };
  return new DrivingCamera(camera, reduced, { boxes: [] });
}
test('chase and cockpit switching is smooth, eye-aligned and preserves car state', () => {
  const rig = cameraRig(), car = { x: 0, z: 68, yaw: 0, speed: 0 }, snapshot = { ...car };
  rig.update(car, 1 / 60); const before = rig.camera.position.clone(); rig.toggle(); rig.update(car, 1 / 60);
  assert.ok(rig.camera.position.z > car.z); assert.ok(rig.camera.position.z < before.z);
  for (let i = 0; i < 60; i++) rig.update(car, 1 / 60);
  assert.ok(Math.abs(rig.camera.position.y - 1.4) < 1e-5); assert.ok(Math.abs(rig.camera.position.x - .38) < 1e-5); assert.ok(rig.camera.fov > 57.9 && rig.camera.fov <= 58); assert.deepEqual(car, snapshot);
  rig.toggle(); for (let i = 0; i < 90; i++) rig.update(car, 1 / 60); assert.ok(Math.abs(rig.camera.position.z - 75.2) < .001); assert.ok(rig.camera.fov >= 50 && rig.camera.fov < 50.1);
});
test('reversing keeps camera behind the vehicle and turning keeps a comfortable horizon', () => {
  const rig = cameraRig(), car = { x: 0, z: 0, yaw: 0, speed: -2 };
  rig.update(car, 1 / 60); assert.ok(rig.camera.position.z > car.z); assert.ok(rig.camera.look.z < car.z);
  for (let i = 0; i < 90; i++) { car.yaw += .01; rig.update(car, 1 / 60); assert.ok(Number.isFinite(rig.camera.position.x)); assert.ok(rig.camera.position.y >= 3.1 && rig.camera.position.y <= 3.3); }
});
test('reduced-motion camera changes are immediate and obstruction retracts the actual rig', () => {
  const rig = cameraRig(true), car = { x: 0, z: 0, yaw: 0, speed: 0 };
  rig.collision.boxes.push({ x: 0, z: 5, width: 8, depth: 2, height: 12, base: 0 }); rig.update(car, 1 / 60); assert.ok(rig.camera.position.z < 3.75);
  rig.toggle(); rig.update(car, 1 / 60); assert.equal(rig.camera.position.y, 1.4); assert.equal(rig.camera.fov, 58);
});

test('actual camera rig performs entrance and reverse transitions and restores its captured mode', () => {
  const rig = cameraRig(), car = { x: -38, z: 60, yaw: -Math.PI / 2, speed: 0 };
  rig.firstPerson = true; rig.update(car, 1 / 60); const saved = rig.capture(), vehicle = { ...car };
  const entry = { position: { x: -38, y: 3.2, z: 64 }, target: { x: -38, y: 2.7, z: 69 } };
  rig.transitionTo(entry, .85); for (let i = 0; i < 52; i++) rig.update(car, 1 / 60);
  assert.ok(Math.abs(rig.camera.position.z - entry.position.z) < 1e-8); assert.deepEqual(car, vehicle);
  rig.transitionTo(saved, .85); for (let i = 0; i < 52; i++) rig.update(car, 1 / 60); rig.release(saved);
  assert.deepEqual(rig.capture(), saved); assert.equal(rig.firstPerson, true); assert.equal(rig.cinematic, null);
});
