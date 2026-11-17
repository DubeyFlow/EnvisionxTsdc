import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { indexCampus, hotspotBounds, searchCampus, campusMarkers, resolveCampusRoute } from '../src/campus/map/CampusData.js';
import { readCampusLink, campusHash } from '../src/campus/map/CampusLinks.js';
import { MapTransform } from '../src/campus/map/MapTransform.js';
import { CampusMap } from '../src/campus/map/CampusMap.js';
import { CampusModels } from '../src/campus/map/CampusModels.js';
import { decodeLocalPlan } from '../src/campus/map/LocalPlanImage.js';
import { DestinationManager } from '../src/city/DestinationManager.js';
import { StoreFlow, STATES } from '../src/city/StoreFlow.js';
import { RoadNetwork } from '../src/city/RoadNetwork.js';
import { CollisionWorld } from '../src/city/CollisionWorld.js';
import { CarController } from '../src/city/CarController.js';
import { AutoNavigator } from '../src/city/AutoNavigator.js';
import { CITY, STORES, distance } from '../src/city/config.js';

const load = async url => JSON.parse(readFileSync(new URL('../' + url, import.meta.url), 'utf8'));
const data = await load('data/campus-map.json');
const clone = () => structuredClone(data);
const settle = async () => { for (let i = 0; i < 5; i++) await new Promise(done => setImmediate(done)); };
function env({ reduced = true, hash = '' } = {}) {
  const dom = new JSDOM(readFileSync(new URL('../world/index.html', import.meta.url), 'utf8'), { url: 'http://localhost/' + hash });
  const { window } = dom, frames = new Map(), observers = [], captures = new Map(), rect = { left: 0, top: 0, width: 800, height: 520 }; let frameId = 0;
  const globals = { window, document: window.document, location: window.location, history: window.history, HTMLElement: window.HTMLElement,
    AbortController: window.AbortController, CSS: { escape: value => String(value).replace(/["\\]/g, '\\$&') },
    matchMedia: () => ({ matches: reduced }), requestAnimationFrame: fn => { frames.set(++frameId, fn); return frameId; }, cancelAnimationFrame: id => frames.delete(id),
    ResizeObserver: class { constructor(fn) { this.fn = fn; this.disconnected = false; observers.push(this); } observe() {} disconnect() { this.disconnected = true; } },
  };
  const previous = new Map(Object.keys(globals).map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  for (const [key, value] of Object.entries(globals)) Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
  window.HTMLElement.prototype.getBoundingClientRect = () => rect;
  window.HTMLElement.prototype.scrollIntoView = window.HTMLElement.prototype.scrollTo = () => {};
  window.HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open',''); };
  window.HTMLDialogElement.prototype.close = function () { this.removeAttribute('open'); this.dispatchEvent(new window.Event('close')); };
  window.Element.prototype.setPointerCapture = function (id) { captures.set(id, this); };
  window.Element.prototype.hasPointerCapture = function (id) { return captures.get(id) === this; };
  window.Element.prototype.releasePointerCapture = function (id) { if (captures.get(id) === this) captures.delete(id); };
  const root = document.querySelector('#store-body');
  return { window, root, rect, frames, observers, captures,
    click(node) { assert.ok(node); node.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true })); },
    change(node) { node.dispatchEvent(new window.Event('change', { bubbles: true })); },
    input(node) { node.dispatchEvent(new window.Event('input', { bubbles: true })); },
    pointer(node, type, id, x, y) { const event = new window.Event(type, { bubbles: true, cancelable: true }); Object.defineProperties(event, { pointerId: { value: id }, clientX: { value: x }, clientY: { value: y }, button: { value: 0 } }); node.dispatchEvent(event); },
    tick(time) { const next = [...frames]; frames.clear(); for (const [, fn] of next) fn(time); },
    cleanup() { dom.window.close(); for (const [key, value] of previous) { if (value) Object.defineProperty(globalThis, key, value); else delete globalThis[key]; } },
  };
}
function harness(environment, loader = load) {
  const roads = new RoadNetwork(), collision = new CollisionWorld(roads);
  for (const store of STORES) collision.addBox(store.x, store.z, store.width, store.depth);
  const car = new CarController(collision), auto = new AutoNavigator(roads, collision), camera = { firstPerson: true, fov: 58 };
  const manager = new DestinationManager(); manager.views.load = loader; manager.views.motion = () => {};
  const flow = new StoreFlow({ capture: () => structuredClone({ vehicle: car.state, camera }), lock: () => { auto.cancel(); car.stop(); }, restore: saved => { car.state = { ...saved.vehicle }; car.previous = { ...car.state }; Object.assign(camera, saved.camera); },
    onTransition: () => manager.beginTransition(), onPage: store => manager.displayStore(store), onReturn: () => manager.hideStore(), onResume: () => manager.finishReturn() });
  manager.attach({ enter: (id, direct) => flow.enter(id, car.state, { direct }), exit: () => flow.exit() }); flow.start();
  return { roads, collision, car, auto, camera, manager, flow };
}

test('all 33 demonstration rooms have normalized hotspots and stable IDs, independent of city coordinates', () => {
  const index = indexCampus(data); assert.equal(index.buildings.size, 3); assert.equal(index.floors.size, 7); assert.equal(index.rooms.size, 33);
  for (const entry of index.rooms.values()) { const b = hotspotBounds(entry.room.hotspot); assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.width < 1.000002 && b.y + b.height < 1.000002); assert.equal(entry.room.status, 'demonstration'); assert.equal(entry.room.model.src, null); }
  assert.match(data.disclaimer, /not actual TSDC/i);
});

test('invalid geometry, duplicate IDs and misleading verified floor configurations are rejected', () => {
  assert.throws(() => hotspotBounds({ type: 'rect', x: -.1, y: 0, width: .2, height: .2 }), /image-relative/);
  assert.throws(() => hotspotBounds({ type: 'polygon', points: [[0,0],[.1,.1],[.2,.2]] }), /image-relative/);
  assert.deepEqual(hotspotBounds({ type: 'polygon', points: [[.1,.2],[.4,.2],[.3,.5]] }), { x: .1, y: .2, width: .30000000000000004, height: .3 });
  const duplicate = clone(); duplicate.buildings[1].floors[0].rooms[0].id = duplicate.buildings[0].floors[0].rooms[0].id; assert.throws(() => indexCampus(duplicate), /unique/);
  const bad = clone(); bad.buildings[0].floors[0].status = 'verified'; assert.throws(() => indexCampus(bad), /approved image/);
  bad.buildings[0].floors[0].image.src = 'assets/photos/test-fixture.png'; bad.buildings[0].floors[0].sourceUrl = 'https://example.org/fixture'; assert.throws(() => indexCampus(bad), /Demonstration rooms/);
});

test('search spans rooms, groups and linked demo markers across floors; verified events never attach to demonstration rooms', () => {
  const index = indexCampus(data), markers = campusMarkers(index);
  assert.ok(searchCampus(index, 'Library').length >= 2); assert.ok(searchCampus(index, 'learning resources').length >= 2);
  const result = searchCampus(index, 'Demo venue', markers); assert.equal(result[0].room.id, 'b-1-robotics');
  const programme = { events: [{ id: 'test-event', status: 'verified', title: 'Fixture event', sourceUrl: 'https://example.org/fixture', sessions: [{ venue: { roomId: 'b-1-robotics' } }] }] };
  assert.equal(campusMarkers(index, programme).filter(m => m.kind === 'verified').length, 0);
  const approved = clone(), floor = approved.buildings[1].floors[1]; floor.status = 'verified'; floor.sourceUrl = 'https://example.org/fixture'; floor.image.src = 'assets/photos/test-fixture.png'; floor.rooms.forEach(r => r.status = 'verified');
  const approvedIndex = indexCampus(approved), mapped = campusMarkers(approvedIndex, programme);
  assert.equal(mapped.find(m => m.eventId === 'test-event').roomId, 'b-1-robotics'); assert.equal(searchCampus(approvedIndex, 'Fixture event', mapped)[0].room.id, 'b-1-robotics');
});

test('room/floor links round-trip, resolve to valid locations and tolerate unavailable IDs', () => {
  const selection = { buildingId: 'block-a', floorId: 'a-1', roomId: 'a-1-library' };
  assert.deepEqual(readCampusLink(campusHash(selection)), selection); assert.deepEqual(readCampusLink('#store/campusExtra?floor=a-1'), {});
  const resolved = resolveCampusRoute(indexCampus(data), selection); assert.equal(resolved.roomId, 'a-1-library');
  const missing = resolveCampusRoute(indexCampus(data), { roomId: 'missing', floorId: 'a-1' }); assert.equal(missing.floorId, 'a-1'); assert.match(missing.warning, /unavailable/);
});

test('zoom anchors, pan constraints, resize and fit operate in image space at desktop and mobile sizes', () => {
  for (const [width,height] of [[800,520],[320,400],[1200,600]]) {
    const model = new MapTransform(width,height), point = { x: width / 2, y: height / 2 }, before = model.imagePoint(point);
    model.pose = model.zoom(2,point); const after = model.imagePoint(point); assert.ok(Math.abs(before.x-after.x)<1e-8 && Math.abs(before.y-after.y)<1e-8);
    const clamped = model.constrain({ scale: model.fitScale * 99, x: 1e9, y: -1e9 }); assert.equal(clamped.scale, model.fitScale * 12); assert.ok(clamped.x <= 24 && clamped.y >= height-model.imageHeight*clamped.scale-24);
    model.pose = model.focus({x:.1,y:.1,width:.2,height:.2}); assert.ok(model.pose.scale >= model.fitScale);
    model.resize(height,width); assert.ok(Object.values(model.pose).every(Number.isFinite)); model.fit(); assert.equal(model.pose.scale, model.fitScale);
  }
});

test('actual viewer switches floors, highlights rooms, searches globally and resets without a 3D model', () => {
  const e = env(), changes = [], viewer = new CampusMap(e.root, clone(), {}, { onRoute: route => changes.push(route) });
  try {
    assert.match(e.root.querySelector('[data-plan-accuracy]').textContent, /DEMONSTRATION/); assert.equal(e.root.querySelector('[data-open-room-model]'), null);
    e.root.querySelector('#plan-search').value = 'Demo venue'; e.input(e.root.querySelector('#plan-search'));
    assert.equal(e.root.querySelectorAll('#plan-rooms button').length, 1); e.click(e.root.querySelector('#plan-rooms button'));
    assert.equal(viewer.selection.floorId, 'b-1'); assert.equal(viewer.selection.roomId, 'b-1-robotics'); assert.match(e.root.querySelector('#room-detail').textContent, /Demonstration only/);
    assert.ok(e.root.querySelector('svg .cm-hotspot.is-selected')); assert.ok(changes.length >= 2);
    const link = e.root.querySelector('[data-room-url]').value; assert.match(link, /room=b-1-robotics/);
    e.click(e.root.querySelector('[data-copy-floor]'));const floorLink=e.root.querySelector('[data-floor-url]');assert.match(floorLink.value,/floor=b-1/);assert.doesNotMatch(floorLink.value,/room=/);assert.equal(floorLink.hidden,false);
    e.click(e.root.querySelector('[data-reset-plan]')); assert.equal(viewer.selection.roomId, null); assert.equal(e.root.querySelector('#plan-search').value, ''); assert.equal(viewer.viewport.model.pose.scale, viewer.viewport.model.fitScale);
    for (const floor of viewer.index.floors.keys()) { viewer.navigate({ floorId: floor }); assert.equal(viewer.selection.floorId, floor); assert.ok(e.root.querySelectorAll('.cm-hotspot').length > 0); }
  } finally { viewer.dispose(); assert.equal(e.frames.size, 0); assert.ok(e.observers.every(o=>o.disconnected)); e.cleanup(); }
});

test('mouse/touch pan and pinch work; dragging never activates a room and tapping retains the hotspot target', () => {
  const e = env(), viewer = new CampusMap(e.root, clone());
  try {
    viewer.viewport.zoom(2); const hotspot = e.root.querySelector('.cm-hotspot'), initial = {...viewer.viewport.model.pose};
    e.pointer(hotspot,'pointerdown',1,200,200); assert.equal(e.captures.get(1),hotspot);
    e.pointer(hotspot,'pointermove',1,260,220); assert.ok(viewer.viewport.model.pose.x > initial.x);
    e.pointer(hotspot,'pointerup',1,260,220); e.click(hotspot); assert.equal(viewer.selection.roomId,null);
    e.pointer(hotspot,'pointerdown',2,260,220); e.pointer(hotspot,'pointerup',2,260,220); e.click(hotspot); assert.ok(viewer.selection.roomId);
    viewer.viewport.fit(); const viewport=e.root.querySelector('[data-map-viewport]'), scale=viewer.viewport.model.pose.scale;
    e.pointer(viewport,'pointerdown',3,300,200);e.pointer(viewport,'pointerdown',4,500,200);e.pointer(viewport,'pointermove',4,600,200);
    assert.ok(Math.abs(viewer.viewport.model.pose.scale-scale*1.5)<1e-8);
    e.pointer(viewport,'pointercancel',3,300,200);e.pointer(viewport,'pointerup',4,600,200);assert.equal(viewer.viewport.pointers.size,0);
  } finally { viewer.dispose(); e.cleanup(); }
});

test('configured images, polygon hotspots and image-error fallback share the same normalized image space', () => {
  const e=env(), configured=clone(),floor=configured.buildings[0].floors[0];
  floor.image.src='assets/photos/test-fixture.webp';floor.image.width=2000;floor.image.height=1000;
  floor.rooms[0].hotspot={type:'polygon',points:[[.1,.1],[.3,.1],[.3,.3],[.1,.3]]};
  const viewer=new CampusMap(e.root,configured);
  try{
    assert.equal(e.root.querySelector('[data-plan-image]').getAttribute('href'),'assets/photos/test-fixture.webp');
    assert.equal(e.root.querySelector('svg').getAttribute('viewBox'),'0 0 2000 1000');
    assert.equal(e.root.querySelector('.cm-hotspot polygon').getAttribute('points'),'200,100 600,100 600,300 200,300');
    e.root.querySelector('[data-plan-image]').dispatchEvent(new e.window.Event('error'));
    assert.match(e.root.querySelector('[data-map-status]').textContent,/could not load/);
    e.click(e.root.querySelector('#plan-rooms button'));assert.ok(viewer.selection.roomId);assert.match(e.root.querySelector('[data-plan-accuracy]').textContent,/DEMONSTRATION/);
  }finally{viewer.dispose();e.cleanup();}
});

test('map keyboard controls, marker visibility and room focus work without moving the city or resetting map zoom', () => {
  const e=env(),viewer=new CampusMap(e.root,clone());
  try{
    viewer.navigate({floorId:'b-1'});const viewport=e.root.querySelector('[data-map-viewport]'),base=viewer.viewport.model.pose.scale;
    viewport.dispatchEvent(new e.window.KeyboardEvent('keydown',{key:'+',bubbles:true,cancelable:true}));assert.ok(viewer.viewport.model.pose.scale>base);
    const before={...viewer.viewport.model.pose};e.root.querySelector('[data-show-markers]').checked=false;e.change(e.root.querySelector('[data-show-markers]'));
    assert.equal(e.root.querySelectorAll('.cm-marker').length,0);assert.deepEqual(viewer.viewport.model.pose,before);
    viewport.dispatchEvent(new e.window.KeyboardEvent('keydown',{key:'Home',bubbles:true,cancelable:true}));assert.equal(viewer.viewport.model.pose.scale,base);
    const room=e.root.querySelector('#plan-rooms button');room.focus();room.dispatchEvent(new e.window.KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}));
    assert.equal(document.activeElement.dataset.campusRoom,viewer.selection.roomId);assert.ok(document.activeElement.classList.contains('is-selected'));
  }finally{viewer.dispose();e.cleanup();}
});

test('smooth wheel/button zoom schedules one on-demand animation, settles, and cleans up on exit', () => {
  const e=env({reduced:false}), viewer=new CampusMap(e.root,clone());
  try {
    for(let i=0;i<20;i++)e.click(e.root.querySelector('#zoom-in'));assert.equal(e.frames.size,1);
    for(let i=0;i<150&&e.frames.size;i++)e.tick(performance.now()+i*17);
    assert.equal(e.frames.size,0);assert.ok(viewer.viewport.model.pose.scale>viewer.viewport.model.fitScale);
    const viewport=e.root.querySelector('[data-map-viewport]');viewport.dispatchEvent(new e.window.WheelEvent('wheel',{deltaY:100,clientX:350,clientY:250,cancelable:true}));assert.equal(e.frames.size,1);
    viewer.dispose();assert.equal(e.frames.size,0);e.click(e.root.querySelector('#zoom-in'));assert.equal(e.frames.size,0);
  }finally{viewer.dispose();e.cleanup();}
});

test('local image preview hides all hotspots, is discarded on floor switch and cannot be revived after exit', async () => {
  const e=env();let released=0,resolveLate;
  const viewer=new CampusMap(e.root,clone(),{}, {decodeImage:async file=>file.name==='late'?new Promise(resolve=>{resolveLate=resolve;}):({url:'blob:test-only',name:file.name,width:1200,height:800,dispose(){released++;}})});
  try {
    await viewer.upload({name:'local-test'});assert.match(e.root.querySelector('[data-plan-accuracy]').textContent,/LOCAL PREVIEW/);assert.equal(e.root.querySelectorAll('svg [data-campus-room]').length,0);
    viewer.navigate({floorId:'a-1'});assert.equal(released,1);assert.ok(e.root.querySelectorAll('.cm-hotspot').length);
    const pending=viewer.upload({name:'late'});viewer.dispose();resolveLate({url:'blob:late',width:100,height:100,dispose(){released++;}});await pending;assert.equal(released,2);assert.equal(viewer.preview,null);
  }finally{viewer.dispose();e.cleanup();}
});

test('local raster decoding validates size/type/dimensions and revokes object URLs on errors and cancellation', async () => {
  let created=0,released=0;
  const options={createURL(){created++;return'blob:fixture';},revokeURL(){released++;},createImage(){const image={naturalWidth:1000,naturalHeight:800};Object.defineProperty(image,'src',{set(value){if(value)queueMicrotask(()=>image.onload?.());}});return image;}};
  await assert.rejects(decodeLocalPlan({type:'image/svg+xml',size:20},options),/PNG/);assert.equal(created,0);
  const decoded=await decodeLocalPlan({type:'image/png',size:100,name:'fixture.png'},options);assert.equal(decoded.width,1000);decoded.dispose();decoded.dispose();assert.equal(released,1);
  const controller=new AbortController();const pending=decodeLocalPlan({type:'image/png',size:100},{...options,signal:controller.signal,createImage:()=>({src:''})});controller.abort();await assert.rejects(pending,{name:'AbortError'});assert.equal(released,2);
});

test('optional scanned models are never loaded from null/planned slots; verified aligned models deduplicate and dispose safely', async () => {
  const index=indexCampus(clone());let calls=0,released=0;
  const registry=new CampusModels(index,{load:async()=>{calls++;return{};},release(){released++;}});
  assert.equal(await registry.request('a-1-library'),null);assert.equal(calls,0);
  Object.assign(index.rooms.get('a-1-library').room.model,{src:'assets/models/test-only.glb',status:'verified',alignment:'verified'});
  const [a,b]=await Promise.all([registry.request('a-1-library'),registry.request('a-1-library')]);assert.equal(a,b);assert.equal(calls,1);registry.dispose();registry.dispose();assert.equal(released,1);
  let resolve;const late=new CampusModels(index,{load:()=>new Promise(done=>{resolve=done;}),release(){released++;}});const pending=late.request('a-1-library');await settle();late.dispose();resolve({});assert.equal(await pending,null);assert.equal(released,2);
});

test('drive → stop → enter campus → interact → exit restores the same car, camera and persistent city session', async () => {
  const e=env(),h=harness(e),store=STORES.find(s=>s.id==='campus');
  try {
    assert.ok(h.auto.start(h.car.state,store));let arrived=false;
    for(let i=0;i<150*60;i++){const control=h.auto.update(h.car.state,CITY.step,h.car.blocked);assert.ok(!control?.error);if(control?.arrived){h.car.stop();arrived=true;break;}h.car.update(CITY.step,control);}
    assert.ok(arrived&&distance(h.car.state,store.bay)<.33);const saved=structuredClone({car:h.car.state,camera:h.camera}), roads=h.roads;
    h.flow.proximity(h.car.state);assert.ok(h.flow.enter('campus',h.car.state));h.flow.update(.85);await h.manager.contentReady;
    assert.equal(h.flow.state,STATES.PAGE);const viewer=h.manager.views.campus;assert.ok(viewer);
    viewer.navigate({roomId:'a-1-library'},{focusRoom:true});e.click(document.querySelector('#exit-store'));h.flow.update(.85);
    assert.equal(h.flow.state,STATES.DRIVE);assert.equal(h.roads,roads);assert.deepEqual(h.car.state,saved.car);assert.deepEqual(h.camera,saved.camera);assert.ok(viewer.disposed);assert.equal(e.frames.size,0);
  }finally{h.manager.dispose();e.cleanup();}
});

test('room/floor deep links update the existing map without page reload or remount; invalid links recover', async () => {
  const e=env({hash:'#store/campus?floor=a-1&room=a-1-library'});let requests=0;
  const h=harness(e,async url=>{requests++;return load(url);});
  try {
    h.manager.route();h.flow.update(.85);await h.manager.contentReady;const viewer=h.manager.views.campus;
    assert.equal(viewer.selection.roomId,'a-1-library');assert.equal(requests,2);
    history.replaceState({},'',campusHash({floorId:'b-1',roomId:'b-1-robotics'}));h.manager.route();assert.equal(h.manager.views.campus,viewer);assert.equal(viewer.selection.roomId,'b-1-robotics');assert.equal(requests,2);
    history.replaceState({},'','#store/campus?room=missing');h.manager.route();assert.match(e.root.querySelector('[data-map-status]').textContent,/unavailable/);assert.equal(h.flow.state,STATES.PAGE);
  }finally{h.manager.dispose();e.cleanup();}
});
