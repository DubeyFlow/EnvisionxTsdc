import test from 'node:test';
import assert from 'node:assert/strict';
import { STORES, DESTINATIONS, CITY, insideZone, distance } from '../src/city/config.js';
import { RoadNetwork } from '../src/city/RoadNetwork.js';
import { CollisionWorld } from '../src/city/CollisionWorld.js';
import { CarController } from '../src/city/CarController.js';
import { AutoNavigator } from '../src/city/AutoNavigator.js';
import { StoreFlow, STATES } from '../src/city/StoreFlow.js';
import {DenseGroundQuery} from '../src/city/neon/DenseGroundQuery.js';
import { FrameLoop } from '../src/city/FrameLoop.js';

function world() { const roads = new RoadNetwork(), collision = new CollisionWorld(roads); for (const d of DESTINATIONS) collision.addBox(d.x, d.z, d.width, d.depth, d.height); collision.addBox(0, 26, 5, 2, 7); return { roads, collision }; }
function drive(car, auto, goal) {
  assert.ok(auto.start(car.state, goal), `No route to ${goal.id}`);
  for (let i = 0; i < 150 * 60; i++) {
    const controls = auto.update(car.state, CITY.step, car.blocked);
    assert.ok(!controls?.error, `${goal.id}: ${controls?.error} at ${car.state.x},${car.state.z}`);
    if (controls?.arrived) { car.stop(); assert.ok(insideZone(car.state, goal)); return; }
    car.update(CITY.step, controls);
  }
  assert.fail(`${goal.id}: Auto Drive timed out at ${car.state.x},${car.state.z}`);
}
function flowFor(car, reduced = false) {
  const camera = { firstPerson: false, fov: 50 }, pages = [], stateEvents = [];
  let locked = false;
  const flow = new StoreFlow({ reduced, capture: () => structuredClone({ vehicle: car.state, camera }), lock: () => { locked = true; car.stop(); }, restore: saved => { car.state = { ...saved.vehicle, speed: 0 }; car.previous = { ...car.state }; Object.assign(camera, saved.camera); }, onPage: store => pages.push(store.id), onResume: () => { locked = false; }, onState: s => stateEvents.push(s) }); flow.start();
  return { flow, camera, pages, stateEvents, get locked() { return locked; } };
}
test('all eight stores have distinct architecture, a single page key, safe bay, entrance and trigger', () => {
  assert.equal(STORES.length, 8); assert.equal(DESTINATIONS.length, 8); assert.equal(new Set(STORES.map(s => s.id)).size, 8); assert.equal(new Set(STORES.map(s => s.architecture)).size, 8);
  const { collision } = world();
  for (const store of STORES) {
    assert.equal(store.pageId, store.view); assert.ok(store.sign && store.subtitle); assert.ok(store.entranceCamera.position && store.entranceCamera.target);
    assert.ok(collision.valid(store.bay.x, store.bay.z, store.bay.yaw, .2), `${store.id} safe bay`);
    assert.ok(insideZone({ ...store.bay, speed: 0 }, store)); assert.equal(insideZone({ ...store.bay, speed: .23 }, store), false);
    assert.ok(distance(store.entrance, store.bay) > 2.7); assert.ok(new DenseGroundQuery('pavement').contains(store.entrance.x,store.entrance.z,.25));assert.ok(store.driveway.length >= 5); assert.equal(store.artStatus, 'source-frontage-with-authored-entrance');
  }
});
test('all eight reachable from arrival and all 56 ordered store-to-store routes drive without teleporting', () => {
  const { roads, collision } = world(); let routes = 0;
  for (const from of [null, ...DESTINATIONS]) for (const target of DESTINATIONS) {
    if (from?.id === target.id) continue;
    const car = new CarController(collision), auto = new AutoNavigator(roads, collision);
    if (from) { Object.assign(car.state, from.bay); car.previous = { ...car.state }; }
    drive(car, auto, target); assert.ok(distance(car.state, target.bay) < 1); routes++;
  }
  assert.equal(routes, 64);
});
test('one persistent car visits every physical store and preserves alternating camera modes on exit', () => {
  const { roads, collision } = world(), car = new CarController(collision), auto = new AutoNavigator(roads, collision), harness = flowFor(car);
  for (const [i, store] of DESTINATIONS.entries()) {
    harness.flow.auto(true); drive(car, auto, store); harness.flow.proximity(car.state, false);
    assert.equal(harness.pages.length, i, 'Auto Drive did not open content');
    harness.camera.firstPerson = i % 2 === 1; const pose = { ...car.state }, mode = harness.camera.firstPerson;
    assert.ok(harness.flow.enter(store.id, car.state)); assert.ok(harness.locked); assert.equal(harness.flow.canDrive, false);
    harness.flow.update(.85); assert.equal(harness.flow.state, STATES.PAGE); assert.equal(harness.pages.at(-1), store.id);
    assert.equal(harness.flow.enter(store.id, car.state), false); assert.ok(harness.flow.exit()); harness.flow.update(.85);
    assert.equal(harness.flow.state, STATES.DRIVE); assert.equal(harness.locked, false); assert.deepEqual(car.state, pose); assert.equal(harness.camera.firstPerson, mode);
  }
  assert.deepEqual(harness.pages, DESTINATIONS.map(s => s.id));
});
test('entering transitions can be interrupted safely without revealing a stale page', () => {
  const { collision } = world();
  for (const store of STORES) {
    const car = new CarController(collision); Object.assign(car.state, store.bay); const { flow, pages, camera } = flowFor(car); const before = { ...car.state };
    camera.firstPerson = true; flow.enter(store.id, car.state); flow.update(.3); assert.ok(flow.exit()); assert.equal(flow.exit(), false);
    assert.equal(flow.state, STATES.RETURN); assert.equal(flow.canDrive, false); flow.update(.85);
    assert.equal(flow.state, STATES.DRIVE); assert.deepEqual(pages, []); assert.deepEqual(car.state, before); assert.equal(camera.firstPerson, true);
  }
});
test('a queued route after return captures a new snapshot without corrupting the previous one', () => {
  const { collision } = world(), car = new CarController(collision), h = flowFor(car, true);
  Object.assign(car.state, STORES[0].bay); const start = { ...car.state };
  h.flow.enter(STORES[0].id, car.state); const original = h.flow.onResume;
  h.flow.onResume = () => { original(); h.flow.onResume = original; h.flow.enter(STORES[1].id, car.state, { direct: true }); };
  h.flow.exit(); assert.equal(h.flow.state, STATES.PAGE); assert.deepEqual(h.pages, [STORES[0].id, STORES[1].id]); h.flow.exit(); assert.deepEqual(car.state, start);
});
test('the shared render scheduler cannot duplicate loops across start, overlay visits, suspend and resume', () => {
  const callbacks = new Map(); let sequence = 0, calls = 0, loop;
  const request = fn => { callbacks.set(++sequence, fn); return sequence; }, cancel = id => callbacks.delete(id);
  loop = new FrameLoop(() => { calls++; loop.start(); }, { request, cancel });
  const tick = () => { const [id, fn] = callbacks.entries().next().value; callbacks.delete(id); fn(calls * 16); };
  for (let i = 0; i < 20; i++) loop.start(); assert.equal(callbacks.size, 1);
  for (let i = 0; i < 50; i++) { tick(); loop.start(); assert.equal(callbacks.size, 1); }
  loop.stop(); assert.equal(callbacks.size, 0); loop.start(); loop.start(); assert.equal(callbacks.size, 1); tick(); loop.dispose(); assert.equal(callbacks.size, 0); loop.start(); assert.equal(callbacks.size, 0); assert.equal(calls, 51);
});
