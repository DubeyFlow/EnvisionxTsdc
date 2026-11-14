import test from 'node:test';
import assert from 'node:assert/strict';
import { RoadNetwork } from '../src/city/RoadNetwork.js';
import { CollisionWorld } from '../src/city/CollisionWorld.js';
import { CarController } from '../src/city/CarController.js';
import { AutoNavigator } from '../src/city/AutoNavigator.js';
import { CITY, DESTINATIONS, distance, angleDelta, insideZone } from '../src/city/config.js';
import { NAVIGATION } from '../src/city/NavigationConfig.js';
import { DrivingCamera } from '../src/city/DrivingCamera.js';
import { InputManager } from '../src/city/InputManager.js';
import { CityHUD } from '../src/city/CityHUD.js';

function world(pose = CITY.spawn, tuning = {}) {
  const roads = new RoadNetwork(), collision = new CollisionWorld(roads);
  for (const s of DESTINATIONS) collision.addBox(s.x, s.z, s.width, s.depth, s.height + 3);
  collision.addBox(0, 26, 5, 2, 7);
  for (const x of [-13, 13]) collision.addBox(x, 29, 5, 1.2, 1);
  const car = new CarController(collision); Object.assign(car.state, pose); car.previous = { ...car.state };
  return { roads, collision, car, auto: new AutoNavigator(roads, collision, tuning) };
}
function drive(w, target, { start = true, seconds = 180, onFrame = () => {} } = {}) {
  const { car, auto, collision } = w;
  if (start) assert.ok(auto.start(car.state, target), `${target.id}: ${auto.error}`);
  let maxSpeed = 0, maxBrake = 0;
  for (let frame = 0; frame < seconds * 60; frame++) {
    const before = { ...car.state }, control = auto.update(car.state, CITY.step, car.blocked);
    assert.ok(!control?.error, `${target.id}: ${control?.error} @ ${car.state.x},${car.state.z}`);
    if (control?.arrived) {
      assert.ok(distance(car.state, target.bay) <= auto.config.parkingTolerance + .015);
      assert.ok(Math.abs(car.state.speed) <= auto.config.parkingSpeed, 'arrival physically stopped before app cleanup');
      assert.ok(Math.abs(angleDelta(car.state.yaw, target.bay.yaw)) < auto.config.parkingHeadingTolerance);
      assert.ok(insideZone(car.state, target)); assert.equal(auto.active, false);
      return { frames: frame, maxSpeed, maxBrake };
    }
    car.update(CITY.step, control);
    onFrame(frame);
    assert.equal(car.blocked, false, `${target.id}: collision @ ${car.state.x},${car.state.z}`);
    assert.ok(collision.valid(car.state.x, car.state.z, car.state.yaw));
    assert.ok(distance(before, car.state) <= Math.abs(car.state.speed) * CITY.step + 1e-8, 'no teleport');
    assert.ok(Math.abs(angleDelta(car.state.yaw, before.yaw)) < .04, 'bounded heading change');
    assert.ok(car.state.acceleration <= auto.config.acceleration + 1e-8, 'configured acceleration limit');
    const aheadOfBay = (car.state.x - target.bay.x) * Math.sin(target.bay.yaw) - (car.state.z - target.bay.z) * Math.cos(target.bay.yaw);
    if (auto.remaining < 2) assert.ok(aheadOfBay < .03, 'no parking overshoot');
    maxSpeed = Math.max(maxSpeed, car.state.speed); maxBrake = Math.max(maxBrake, -car.state.acceleration);
  }
  assert.fail(`${target.id} timed out @ ${car.state.x},${car.state.z}, remaining ${auto.remaining}`);
}

test('all destinations park from eight road locations/directions, including lateral offsets and moving starts', () => {
  const starts = [CITY.spawn, { x: -60, z: 0, yaw: Math.PI / 2 }, { x: 60, z: .7, yaw: -Math.PI / 2 },
    { x: 75.6, z: 10, yaw: 0 }, { x: -75.6, z: -10, yaw: Math.PI },
    { x: 10, z: -50.6, yaw: Math.PI / 2 }, { x: 12, z: 50.6, yaw: -Math.PI / 2 },
    { x: 0, z: 61, yaw: 0, speed: 2.5 }];
  for (const pose of starts) for (const target of DESTINATIONS) {
    const result = drive(world(pose), target);
    assert.ok(result.maxSpeed < NAVIGATION.cruiseSpeed + .15);
    assert.ok(result.maxBrake <= NAVIGATION.braking + 1e-6, 'configured braking limit');
  }
});

test('collision-aware A* routes around a blocked cross street and parks without contacting it', () => {
  const w = world({ x: -75, z: -20, yaw: Math.PI });
  const target = DESTINATIONS.find(s => s.id === 'events');
  w.collision.addBox(25, 0, 5, 8);
  assert.ok(w.auto.start(w.car.state, target));
  assert.ok(w.auto.path.some(p => Math.abs(p.z) > 40), 'uses the loop instead of the obstructed cross street');
  drive(w, target, { start: false });
});

test('a newly added obstacle invalidates the route cache and recalculates before reaching the obstruction', () => {
  const w = world({ x: -75, z: -28, yaw: Math.PI });
  const target = DESTINATIONS.find(s => s.id === 'events');
  assert.ok(w.auto.start(w.car.state, target)); const old = JSON.stringify(w.auto.path);
  w.collision.addBox(25, 0, 5, 8);
  const response = w.auto.update(w.car.state, CITY.step);
  assert.ok(!response.error); assert.equal(w.auto.replans, 1); assert.notEqual(JSON.stringify(w.auto.path), old);
  drive(w, target, { start: false });
});

test('closed edges reroute A* and disconnected or invalid destinations fail safely', () => {
  const w = world(); const target = DESTINATIONS[0], node = w.roads.nearest(target.bay);
  for (const next of node.links) w.roads.setEdgeClosed(node.id, next);
  const before = { ...w.car.state };
  assert.equal(w.auto.start(w.car.state, target), false); assert.match(w.auto.error, /No safe connected route/);
  assert.deepEqual(w.car.state, before); assert.equal(w.auto.active, false);
  assert.equal(w.auto.start(w.car.state, null), false); assert.match(w.auto.error, /unavailable/);
  assert.equal(w.auto.start({ x: 500, z: 500, yaw: 0 }, target), false);
  assert.equal(w.auto.start(w.car.state, { bay: { x: 500, z: 500, yaw: 0 } }), false);
  assert.equal(w.auto.start(w.car.state, { bay: { x: NaN, z: 60, yaw: 0 } }), false);
});

test('graph revision reroutes around a closed edge without an artificial collision box', () => {
  const w = world({ x: -75, z: -28, yaw: Math.PI }), target = DESTINATIONS[1];
  assert.ok(w.auto.start(w.car.state, target)); const original = JSON.stringify(w.auto.path);
  const node = w.roads.nearest({ x: 25, z: 0 }), next = node.links.find(id => w.roads.nodes[id].x > node.x);
  w.roads.setEdgeClosed(node.id, next);
  assert.ok(!w.auto.update(w.car.state, CITY.step).error); assert.equal(w.auto.replans, 1);
  assert.notEqual(JSON.stringify(w.auto.path), original); drive(w, target, { start: false });
});

class Vector {
  constructor(x = 0, y = 0, z = 0) { this.set(x, y, z); }
  set(x, y, z) { Object.assign(this, { x, y, z }); return this; }
  copy(p) { return this.set(p.x, p.y, p.z); }
  clone() { return new Vector(this.x, this.y, this.z); }
  add(p) { return this.set(this.x + p.x, this.y + p.y, this.z + p.z); }
  addScaledVector(p, s) { return this.set(this.x + p.x * s, this.y + p.y * s, this.z + p.z * s); }
}
test('chase/cockpit camera switching during a real Auto Drive trip leaves the route and car untouched', () => {
  const w = world(), camera = { position: new Vector(), fov: 50, updateProjectionMatrix() {}, lookAt() {} };
  const rig = new DrivingCamera(camera, false, w.collision); let switches = 0;
  drive(w, DESTINATIONS[6], { onFrame: frame => {
    const before = { ...w.car.state }, route = w.auto.path;
    if (frame % 120 === 0) { rig.toggle(); switches++; }
    rig.update(w.car.pose(1), CITY.step);
    assert.deepEqual(w.car.state, before); assert.equal(w.auto.path, route); assert.ok(w.auto.active);
    assert.ok([camera.position.x, camera.position.y, camera.position.z, camera.fov].every(Number.isFinite));
    assert.ok(camera.fov >= 50 && camera.fov <= 58);
  } });
  assert.ok(switches > 2);
});

test('touch steering cancels Auto Drive and lost pointer capture releases input; overlays suppress touch driving', () => {
  const original = { window: globalThis.window, document: globalThis.document };
  const win = new EventTarget(), doc = new EventTarget(), left = new EventTarget(); let enabled = true;
  left.dataset = { input: 'left' }; left.setPointerCapture = () => {}; left.classList = { add() {}, remove() {} };
  doc.querySelectorAll = selector => selector === '[data-input]' ? [left] : [];
  globalThis.window = win; globalThis.document = doc;
  const manager = new InputManager({ enabled: () => enabled, onAction() {} }), w = world();
  const pointer = type => { const event = new Event(type, { cancelable: true }); Object.defineProperty(event, 'pointerId', { value: 7 }); left.dispatchEvent(event); };
  try {
    w.auto.start(w.car.state, DESTINATIONS[0]); pointer('pointerdown');
    assert.equal(manager.read().steer, -1); assert.equal(w.auto.manualOverride(manager.read()), true);
    pointer('lostpointercapture'); assert.equal(manager.read().steer, 0);
    enabled = false; pointer('pointerdown'); assert.equal(manager.read().steer, 0);
  } finally { manager.dispose(); Object.assign(globalThis, original); }
});

test('HUD draws the remaining route and destination, displays parking, and clears cancellation controls', () => {
  const original = globalThis.document, elements = new Map(); let routeLines = 0;
  const ctx = new Proxy({}, { get(target, key) { if (key === 'lineTo') return () => { routeLines++; }; return target[key] ?? (() => {}); } });
  globalThis.document = { querySelector(selector) {
    if (!elements.has(selector)) elements.set(selector, selector === '#mini-map' ? { width: 240, height: 180, getContext: () => ctx } : {});
    return elements.get(selector);
  } };
  try {
    const w = world(), hud = new CityHUD(w.roads); w.auto.start(w.car.state, DESTINATIONS[0]);
    hud.draw(w.car.state, w.auto, null, 100, true);
    assert.match(elements.get('#mode').textContent, /AUTO DRIVE.*ENVISION HQ/);
    assert.match(elements.get('#route-status').textContent, /m to bay/); assert.equal(elements.get('#cancel-auto').hidden, false); assert.ok(routeLines > 0);
    w.auto.status = 'parking'; hud.draw(w.car.state, w.auto, null, 200, true); assert.match(elements.get('#route-status').textContent, /Parking/);
    w.auto.cancel(); hud.draw(w.car.state, w.auto, null, 300, true);
    assert.equal(elements.get('#cancel-auto').hidden, true); assert.equal(elements.get('#route-status').hidden, true);
  } finally { globalThis.document = original; }
});

test('already parked selection completes without moving or opening a page', () => {
  for (const target of DESTINATIONS) {
    const w = world(target.bay), before = { ...w.car.state };
    assert.ok(w.auto.start(w.car.state, target)); assert.ok(w.auto.update(w.car.state, CITY.step).arrived);
    assert.deepEqual(w.car.state, before);
  }
});

test('manual pedals/steering cancel, camera actions do not; cancellation does not modify vehicle pose or speed', () => {
  for (const input of [{ steer: 1 }, { steer: -1 }, { throttle: 1 }, { brake: 1 }]) {
    const w = world(); assert.ok(w.auto.start(w.car.state, DESTINATIONS[0]));
    const before = { ...w.car.state };
    assert.equal(w.auto.manualOverride({ camera: true }), false); assert.ok(w.auto.active);
    assert.equal(w.auto.manualOverride(input), true); assert.equal(w.auto.active, false);
    assert.deepEqual(w.car.state, before); assert.equal(w.auto.update(w.car.state, CITY.step), null);
    assert.deepEqual(w.auto.path, []); assert.equal(w.auto.destination, null);
  }
});

test('unrecoverable stalled vehicle stops retrying with a readable failure instead of loading or looping forever', () => {
  const w = world(CITY.spawn, { stallTimeout: .2, replanDelay: .1, maxReplans: 2 });
  assert.ok(w.auto.start(w.car.state, DESTINATIONS[1]));
  let result;
  for (let i = 0; i < 180 && w.auto.active; i++) result = w.auto.update(w.car.state, CITY.step, true);
  assert.ok(result.error); assert.equal(w.auto.active, false); assert.equal(w.auto.replans, 3);
});
