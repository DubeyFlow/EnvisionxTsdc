import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { StoreFlow, STATES } from '../src/city/StoreFlow.js';
import { DESTINATIONS, insideZone, getStore, CITY, distance } from '../src/city/config.js';
import { RoadNetwork } from '../src/city/RoadNetwork.js';
import { CollisionWorld } from '../src/city/CollisionWorld.js';
import { CarController } from '../src/city/CarController.js';
import { AutoNavigator } from '../src/city/AutoNavigator.js';

function harness(reduced = false) {
  const runtime = { car: { x: -38, z: 60, yaw: -1.5, speed: 0, wheel: 83, steer: .1 }, camera: { firstPerson: true, fov: 58, position: { x: -38, y: 1.4, z: 60 }, target: { x: -50, y: 1, z: 60 } }, progress: 7, controls: true, pages: [], transitions: [], resumes: 0, renderer: {} };
  const flow = new StoreFlow({
    reduced, capture: () => structuredClone({ vehicle: runtime.car, camera: runtime.camera }), lock: () => { runtime.controls = false; runtime.car.speed = 0; },
    restore: saved => { runtime.car = { ...saved.vehicle, speed: 0 }; runtime.camera = structuredClone(saved.camera); },
    onTransition: data => runtime.transitions.push(data.store.id), onPage: store => runtime.pages.push(store.id),
    onResume: () => { runtime.controls = true; runtime.resumes++; },
  });
  flow.start(); return { flow, runtime };
}

test('passing any of the eight stores never opens a section, including in reverse', () => {
  for (const store of DESTINATIONS) for (const speed of [8, -2, .23]) {
    const { flow, runtime } = harness(); const car = { ...store.bay, speed };
    assert.equal(flow.proximity(car), null); for (let i = 0; i < 120; i++) flow.update(1 / 60);
    assert.equal(flow.state, STATES.DRIVE); assert.equal(runtime.pages.length, 0);
  }
});
test('E/Enter/click entry guard rejects motion and out-of-zone poses independently of stale prompts', () => {
  for (const store of DESTINATIONS) {
    const { flow, runtime } = harness();
    flow.proximity({ ...store.bay, speed: 0 }); assert.equal(flow.state, STATES.INTERACT);
    assert.equal(flow.enter(store.id, { ...store.bay, speed: 3 }), false);
    assert.equal(flow.enter(store.id, { ...store.bay, x: store.bay.x + store.interactionZone.halfWidth + .1, speed: 0 }), false);
    assert.equal(flow.enter(store.id, { ...store.bay, z: store.bay.z + store.interactionZone.halfDepth + .1, speed: 0 }), false);
    assert.equal(runtime.pages.length, 0); assert.equal(runtime.controls, true);
  }
});
test('stopping presents interaction but requires explicit entry; acceleration dismisses it', () => {
  const { flow, runtime } = harness(), store = DESTINATIONS[0];
  assert.equal(flow.proximity({ ...store.bay, speed: .1 }).id, store.id); assert.equal(runtime.pages.length, 0);
  assert.equal(flow.proximity({ ...store.bay, speed: .5 }), null); assert.equal(flow.state, STATES.DRIVE);
  assert.equal(flow.proximity({ ...store.bay, x: store.bay.x + 7, speed: 0 }), null);
});
test('all eight stores complete enter → selected section → exit → same car and camera', () => {
  for (const store of DESTINATIONS) {
    const { flow, runtime } = harness(); Object.assign(runtime.car, store.bay);
    const saved = structuredClone(runtime.car), camera = structuredClone(runtime.camera), renderer = runtime.renderer;
    flow.proximity(runtime.car); assert.ok(flow.enter(store.id, runtime.car));
    assert.equal(flow.state, STATES.TRANSITION); assert.equal(runtime.controls, false); assert.equal(runtime.pages.length, 0);
    assert.equal(flow.enter(store.id, runtime.car), false); flow.update(.4); assert.equal(runtime.pages.length, 0); flow.update(.45);
    assert.equal(flow.state, STATES.PAGE); assert.deepEqual(runtime.pages, [store.id]);
    flow.proximity(runtime.car); assert.equal(flow.state, STATES.PAGE);
    assert.ok(flow.exit()); assert.equal(flow.state, STATES.RETURN); assert.equal(runtime.controls, false);
    runtime.car.x = 999; runtime.camera.firstPerson = false; flow.update(.85);
    assert.equal(flow.state, STATES.DRIVE); assert.equal(runtime.controls, true); assert.deepEqual(runtime.car, saved); assert.deepEqual(runtime.camera, camera);
    assert.equal(runtime.progress, 7); assert.equal(runtime.renderer, renderer); assert.equal(runtime.resumes, 1);
  }
});
test('twenty repeated store visits preserve pose and only open the chosen view once per request', () => {
  const { flow, runtime } = harness(true);Object.assign(runtime.car,DESTINATIONS[0].bay);const saved = { ...runtime.car };
  for (let i = 0; i < 20; i++) { assert.ok(flow.enter('hq', runtime.car)); assert.equal(flow.state, STATES.PAGE); assert.ok(flow.exit()); assert.equal(flow.state, STATES.DRIVE); }
  assert.deepEqual(runtime.car, saved); assert.equal(runtime.pages.length, 20); assert.equal(runtime.resumes, 20); assert.ok(runtime.pages.every(id => id === 'hq'));
});
test('Quick Browse is the only explicit route that can bypass parking; it preserves current session', () => {
  const { flow, runtime } = harness(true); runtime.car.x = 0; runtime.car.z = 40; runtime.car.speed = 4;
  const before = { ...runtime.car }; assert.equal(flow.enter('hq', runtime.car), false);
  assert.equal(flow.enter('hq', runtime.car, { direct: true }), true); assert.equal(flow.state, STATES.PAGE);
  flow.exit(); assert.equal(runtime.car.x, before.x); assert.equal(runtime.car.z, before.z); assert.equal(runtime.car.yaw, before.yaw); assert.equal(runtime.car.speed, 0);
});
test('real Auto Drive arrives at all eight stores without opening a page', () => {
  for (const store of DESTINATIONS) {
    const roads = new RoadNetwork(), car = new CarController(new CollisionWorld(roads)), auto = new AutoNavigator(roads), { flow, runtime } = harness();
    auto.start(car.state, store); flow.auto(true); let arrived = false;
    for (let i = 0; i < 120 * 60; i++) {
      const nav = auto.update(car.state, CITY.step, car.blocked); assert.ok(!nav?.error, nav?.error);
      if (nav?.arrived) { car.stop(); flow.auto(false); arrived = true; } else car.update(CITY.step, nav);
      flow.proximity(car.state, auto.active); flow.update(CITY.step); if (arrived) break;
    }
    assert.ok(arrived); assert.ok(distance(car.state, store.bay) < 1); assert.equal(flow.state, STATES.INTERACT); assert.equal(runtime.pages.length, 0); assert.ok(insideZone(car.state, store));
  }
});
test('world entry boots city only; store pages are full-screen DOM regions, not content dialogs', () => {
  const html = fs.readFileSync(new URL('../world/index.html', import.meta.url), 'utf8');
  assert.match(html, /src="src\/city\/main.js"/); assert.doesNotMatch(html, /src\/punk\/(site|hero|intro)|hero-stage|intro-poster|href="city.html"/);
  assert.match(html, /<section id="store-page"/); assert.doesNotMatch(html, /<dialog id="content"/);
  const source = fs.readFileSync(new URL('../src/city/StoreViews.js', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /index\.html#|location\.href|location\.reload/);
  assert.doesNotMatch(fs.readFileSync(new URL('../src/city/main.js', import.meta.url), 'utf8'), /location\.reload/);
  assert.equal(getStore('hq').view, 'about'); assert.equal(getStore('campus').view, 'campus');
});
