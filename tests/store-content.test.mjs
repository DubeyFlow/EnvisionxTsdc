import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { StoreViews } from '../src/city/StoreViews.js';
import { DestinationManager } from '../src/city/DestinationManager.js';
import { StoreFlow, STATES } from '../src/city/StoreFlow.js';
import { CarController } from '../src/city/CarController.js';
import { RoadNetwork } from '../src/city/RoadNetwork.js';
import { CollisionWorld } from '../src/city/CollisionWorld.js';
import { STORES } from '../src/city/config.js';
import { verifiedEvents, filterEvents, sessions, dayKey } from '../src/city/content/ProgrammeData.js';
import { registrationMode, validateParticipant, submitRegistration } from '../src/city/content/RegistrationService.js';
import { verifiedMedia } from '../src/city/content/MediaGallery.js';
import { GAMES } from '../src/city/content/ArcadePage.js';
import { reveal } from '../src/city/content/PageMotion.js';
import { mediaUrl, webUrl } from '../src/city/content/Html.js';

// Fictional records are test fixtures only; no sample event or media is published.
const programme = {
  timezone: 'Asia/Kolkata', edition: 'TEST FIXTURE', categories: [{ id: 'test', label: 'Fixture category' }, { id: 'other', label: 'Other fixture category' }],
  events: [
    { id: 'fixture-one', title: 'Fixture one', categoryId: 'test', status: 'verified', sourceUrl: 'https://example.org/official-test', description: 'Testing a detail view', eligibility: 'Fixture eligibility', rules: ['Fixture rule'], registration: { status: 'open' }, sessions: [{ start: '2030-01-01T10:00:00+05:30', end: '2030-01-01T11:00:00+05:30', venue: { label: 'Fixture venue' } }] },
    { id: 'fixture-two', title: 'Fixture two', categoryId: 'other', status: 'verified', sourceUrl: 'https://example.org/official-test', registration: { status: 'closed' }, sessions: [{ start: '2030-01-02T12:00:00+05:30', venue: 'Other fixture venue' }] },
    { id: 'draft', title: 'Unapproved draft', status: 'sample_copy', sourceUrl: 'https://example.org/draft' },
  ],
};
const config = { mode: 'api', verified: true, endpoint: '/api/registration', serviceLabel: 'TEST SERVICE', privacyUrl: 'https://example.org/privacy', timeoutMs: 1000 };
const participant = { eventId: 'fixture-one', name: 'Test Participant', email: 'participant@example.org', college: 'Test Institution', phone: '', consent: true };
const local = async url => JSON.parse(readFileSync(new URL('../' + url, import.meta.url), 'utf8'));
const settle = async () => { for (let i = 0; i < 8; i++) await new Promise(resolve => setImmediate(resolve)); };

function environment() {
  const dom = new JSDOM(readFileSync(new URL('../world/index.html', import.meta.url), 'utf8'), { url: 'http://localhost/', pretendToBeVisual: true });
  const { window } = dom; const frames = new Map(); let frameId = 0, paused = 0, unloaded = 0;
  const keys = ['window','document','HTMLElement','location','history','CSS','AbortController','matchMedia','requestAnimationFrame','cancelAnimationFrame','ResizeObserver','localStorage','devicePixelRatio','fetch','gsap'];
  const previous = new Map(keys.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  const context = new Proxy({}, { get(target, key) { if (key in target) return target[key]; if (key === 'measureText') return text => ({ width: String(text).length * 8 }); if (/^create.*Gradient$/.test(key)) return () => ({ addColorStop() {} }); return () => {}; } });
  window.HTMLCanvasElement.prototype.getContext = () => context;
  window.HTMLCanvasElement.prototype.getBoundingClientRect = () => ({ width: 720, height: 420, top: 0, left: 0 });
  window.HTMLMediaElement.prototype.pause = () => { paused++; };
  window.HTMLMediaElement.prototype.load = () => { unloaded++; };
  // jsdom has no top-layer renderer; emulate only dialog open/close state.
  window.HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); };
  window.HTMLDialogElement.prototype.close = function () { this.removeAttribute('open'); this.dispatchEvent(new window.Event('close')); };
  window.HTMLElement.prototype.scrollIntoView = () => {};
  window.HTMLElement.prototype.scrollTo = () => {};
  const globals = { window, document: window.document, HTMLElement: window.HTMLElement, location: window.location, history: window.history,
    CSS: { escape: value => String(value).replace(/["\\]/g, '\\$&') }, AbortController: window.AbortController,
    matchMedia: () => ({ matches: true }), localStorage: window.localStorage, devicePixelRatio: 1,
    requestAnimationFrame: fn => { frames.set(++frameId, fn); return frameId; }, cancelAnimationFrame: id => frames.delete(id),
    ResizeObserver: class { observe() {} disconnect() {} }, fetch: async () => { throw Error('Unexpected network request in content test'); }, gsap: undefined };
  for (const [key, value] of Object.entries(globals)) Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
  const root = window.document.querySelector('#store-body');
  return { window, root, frames, get paused() { return paused; }, get unloaded() { return unloaded; },
    click: element => { assert.ok(element, 'click target exists'); element.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true })); },
    change: element => element.dispatchEvent(new window.Event('change', { bubbles: true })),
    tick(time) { const queued = [...frames]; frames.clear(); for (const [, fn] of queued) fn(time); },
    cleanup() { dom.window.close(); for (const [key, descriptor] of previous) { if (descriptor) Object.defineProperty(globalThis, key, descriptor); else delete globalThis[key]; } },
  };
}
function session(env, loader = local) {
  const car = new CarController(new CollisionWorld(new RoadNetwork())), camera = { firstPerson: false, fov: 50 };
  let flow;
  const manager = new DestinationManager({ onPause: () => car.stop() }); manager.views.load = loader; manager.views.motion = () => {};
  flow = new StoreFlow({ capture: () => structuredClone({ vehicle: car.state, camera }), lock: () => car.stop(), restore: saved => { car.state = { ...saved.vehicle }; car.previous = { ...car.state }; Object.assign(camera, saved.camera); }, onTransition: () => manager.beginTransition(), onPage: store => manager.displayStore(store), onReturn: () => manager.hideStore(), onResume: () => manager.finishReturn() });
  manager.attach({ enter: (id, direct) => flow.enter(id, car.state, { direct }), exit: () => flow.exit() }); flow.start();
  return { car, camera, flow, manager };
}

test('publication gate rejects sample events, unverified media, unsafe links and duplicate IDs', () => {
  assert.equal(verifiedEvents(programme).length, 2);
  assert.equal(filterEvents(verifiedEvents(programme), { category: 'other', query: 'two' })[0].id, 'fixture-two');
  assert.equal(sessions(verifiedEvents(programme)).length, 2); assert.equal(dayKey('2030-01-01T20:00:00Z'), '2030-01-02');
  assert.equal(verifiedEvents({ events: [...programme.events, programme.events[0], { id: 'bad', title: 'Bad', status: 'verified', sourceUrl: 'javascript:alert(1)' }] }).length, 2);
  assert.equal(webUrl('javascript:alert(1)'), null); assert.equal(mediaUrl('assets/../private.json'), null); assert.equal(mediaUrl('//example.org/a.jpg'), null);
  assert.deepEqual(verifiedMedia({ slots: [{ id: 'missing-rights', src: 'assets/photos/test.webp', status: 'verified', credit: 'Test' }] }), []);
});

test('all eight real store pages mount, exit through the actual manager, and restore vehicle and camera', async () => {
  const env = environment(), h = session(env);
  try {
    for (const [index, store] of STORES.entries()) {
      Object.assign(h.car.state, store.bay); h.camera.firstPerson = index % 2 === 1;
      const saved = structuredClone({ car: h.car.state, camera: h.camera });
      h.flow.proximity(h.car.state); assert.ok(h.flow.enter(store.id, h.car.state)); assert.equal(h.flow.canDrive, false);
      h.flow.update(.85); await h.manager.contentReady;
      assert.equal(h.flow.state, STATES.PAGE); assert.equal(h.manager.page.hidden, false);
      assert.equal(document.querySelector('#store-title').textContent, store.section);
      assert.doesNotMatch(env.root.textContent, /This section could not load/);
      assert.ok(env.root.textContent.trim().length > 100, `${store.id} content mounted`);
      assert.ok(!document.querySelector('#exit-store').hidden);
      env.click(document.querySelector('#exit-store')); assert.equal(h.flow.state, STATES.RETURN);
      h.flow.update(.85); assert.equal(h.flow.state, STATES.DRIVE); assert.equal(h.manager.page.hidden, true);
      assert.deepEqual(h.car.state, saved.car); assert.deepEqual(h.camera, saved.camera); assert.equal(env.frames.size, 0);
    }
  } finally { h.manager.dispose(); env.cleanup(); }
});

test('Quick Browse opens the same essential views without moving the car or adding a conventional navbar', async () => {
  const env = environment(), h = session(env), original = { ...h.car.state };
  try {
    for (const store of STORES) {
      h.manager.show('browse'); assert.ok(document.querySelector('#browse').open);
      assert.equal(document.querySelectorAll('#browse-list [data-store]').length, 8);
      env.click(document.querySelector(`#browse-list [data-store="${store.id}"]`));
      h.flow.update(.85); await h.manager.contentReady;
      assert.equal(h.manager.page.dataset.store, store.id); assert.equal(h.flow.state, STATES.PAGE);
      assert.deepEqual(h.car.state, original); assert.equal(document.querySelector('nav'), null);
      env.click(document.querySelector('#exit-store')); h.flow.update(.85); assert.deepEqual(h.car.state, original);
    }
  } finally { h.manager.dispose(); env.cleanup(); }
});

test('Events filters and details use verified records; Schedule filters real dates and venue references', async () => {
  const env = environment(), views = new StoreViews(env.root, { load: async () => structuredClone(programme), motion() {} });
  try {
    await views.show(STORES.find(s => s.view === 'events'));
    assert.equal(env.root.querySelectorAll('[data-detail]').length, 2); assert.doesNotMatch(env.root.textContent, /Unapproved draft/);
    const category = env.root.querySelector('[data-category]'); category.value = 'test'; env.change(category);
    assert.equal(env.root.querySelectorAll('[data-detail]').length, 1);
    env.click(env.root.querySelector('[data-detail]')); assert.equal(env.root.querySelector('[data-event-detail]').hidden, false);
    assert.match(env.root.querySelector('[data-event-detail]').textContent, /Fixture eligibility.*Fixture rule.*Fixture venue/s);
    env.click(env.root.querySelector('[data-back-events]')); assert.equal(env.root.querySelector('[data-programme-results]').hidden, false);
    env.click(env.root.querySelector('[data-clear-filters]')); assert.equal(env.root.querySelectorAll('[data-detail]').length, 2);
    await views.show(STORES.find(s => s.view === 'schedule'));
    assert.equal(env.root.querySelectorAll('.timeline-day').length, 2);
    const day = env.root.querySelector('[data-day]'); day.value = '2030-01-02'; env.change(day);
    assert.equal(env.root.querySelectorAll('.timeline-day').length, 1); assert.match(env.root.textContent, /Other fixture venue/);
    assert.doesNotMatch(env.root.querySelector('[data-programme-results]').textContent, /Fixture one/);
  } finally { views.dispose(); env.cleanup(); }
});

test('event selection opens Registration through a safe return transition and prefills the chosen event', async () => {
  const env = environment(), h = session(env, async url => url.endsWith('programme.json') ? structuredClone(programme) : url.endsWith('registration.json') ? config : local(url));
  try {
    h.manager.open('events'); h.flow.update(.85); await h.manager.contentReady;
    env.click(env.root.querySelector('[data-detail="fixture-one"]')); env.click(env.root.querySelector('[data-register-event]'));
    assert.equal(h.flow.state, STATES.RETURN); h.flow.update(.85); assert.equal(h.flow.state, STATES.TRANSITION);
    h.flow.update(.85); await h.manager.contentReady;
    assert.equal(h.manager.page.dataset.store, 'registration'); assert.equal(env.root.querySelector('select').value, 'fixture-one');
  } finally { h.manager.dispose(); env.cleanup(); }
});

test('registration cannot send while unconfigured and validates names, email, event, institution and consent', async () => {
  const env = environment(), views = new StoreViews(env.root, { load: local, motion() {} });
  try {
    await views.show(STORES.find(s => s.view === 'registration'));
    assert.ok(env.root.querySelector('fieldset').disabled); assert.match(env.root.textContent, /REGISTRATION NOT OPEN/);
    assert.equal(registrationMode(config), 'api'); assert.equal(registrationMode({ ...config, verified: false }), 'unconfigured');
    assert.equal(validateParticipant(participant, verifiedEvents(programme)).valid, true);
    const invalid = validateParticipant({ ...participant, eventId: 'draft', name: '', email: 'invalid', college: '', phone: 'x', consent: false }, verifiedEvents(programme));
    assert.deepEqual(Object.keys(invalid.errors).sort(), ['college','consent','email','eventId','name','phone']);
    let sent = 0; await assert.rejects(submitRegistration({}, participant, verifiedEvents(programme), { fetcher: async () => { sent++; } }), /not configured/); assert.equal(sent, 0);
  } finally { views.dispose(); env.cleanup(); }
});

test('registration review sends once, uses an idempotency key and only shows success after a real-shaped confirmation', async () => {
  const env = environment(), views = new StoreViews(env.root, { load: async url => url.endsWith('programme.json') ? structuredClone(programme) : config, motion() {} });
  let sent = 0, resolve, request;
  globalThis.fetch = async (url, options) => { sent++; request = { url, ...options }; return new Promise(done => { resolve = done; }); };
  try {
    await views.show(STORES.find(s => s.view === 'registration'));
    const form = env.root.querySelector('form');
    form.dispatchEvent(new env.window.Event('submit', { bubbles: true, cancelable: true }));
    assert.equal(form.elements.name.getAttribute('aria-invalid'), 'true'); assert.equal(sent, 0);
    for (const [name, value] of Object.entries(participant)) { if (name === 'consent') form.elements[name].checked = value; else form.elements[name].value = value; }
    form.dispatchEvent(new env.window.Event('submit', { bubbles: true, cancelable: true }));
    assert.ok(form.hidden); assert.match(env.root.querySelector('[data-registration-review]').textContent, /Test Participant/);
    env.click(env.root.querySelector('[data-send-registration]')); env.click(env.root.querySelector('[data-send-registration]'));
    assert.equal(sent, 1); assert.equal(request.url, '/api/registration'); assert.ok(request.headers['Idempotency-Key']);
    assert.equal(JSON.parse(request.body).email, participant.email); assert.doesNotMatch(env.root.textContent, /You're registered/);
    resolve(new Response(JSON.stringify({ status: 'confirmed', reference: 'TEST-RECEIPT-1' }), { status: 201 })); await settle();
    assert.match(env.root.textContent, /You're registered/); assert.match(env.root.textContent, /TEST-RECEIPT-1/); assert.equal(localStorage.length, 0);
  } finally { views.dispose(); env.cleanup(); }
});

test('registration rejects ambiguous 2xx, HTTP errors and interrupted requests without inventing confirmation', async () => {
  const events = verifiedEvents(programme);
  for (const response of [new Response('{}'), new Response(JSON.stringify({ status: 'pending' })), new Response('{}', { status: 422 }), new Response('bad gateway', { status: 502 })]) {
    await assert.rejects(submitRegistration(config, participant, events, { fetcher: async () => response }), /confirm|reject/i);
  }
  await assert.rejects(submitRegistration(config, participant, events, { fetcher: async () => { throw Error('offline'); } }), /may have reached/);
  const controller = new AbortController(); controller.abort(); let sent = false;
  await assert.rejects(submitRegistration(config, participant, events, { signal: controller.signal, fetcher: async () => { sent = true; } }), { name: 'AbortError' }); assert.equal(sent, false);
});

test('official external registration stays with the service and never claims an internal confirmation', async () => {
  const env = environment(), views = new StoreViews(env.root, { load: async url => url.endsWith('programme.json') ? { events: [] } : { mode: 'external', verified: true, serviceLabel: 'TEST FORM SERVICE', formUrl: 'https://example.org/test-form' }, motion() {} });
  try {
    await views.show(STORES.find(s => s.view === 'registration'));
    assert.equal(env.root.querySelector('.text-action').href, 'https://example.org/test-form'); assert.equal(env.root.querySelector('form'), null);
    assert.doesNotMatch(env.root.textContent, /You're registered|REGISTRATION NOT OPEN/);
  } finally { views.dispose(); env.cleanup(); }
});

test('registration errors remain visible and retry keeps the same idempotency key', async () => {
  const env = environment(), keys = [], views = new StoreViews(env.root, { load: async url => url.endsWith('programme.json') ? structuredClone(programme) : config, motion() {} });
  globalThis.fetch = async (_, options) => { keys.push(options.headers['Idempotency-Key']); return new Response('{}'); };
  try {
    await views.show(STORES.find(s => s.view === 'registration'));
    const form = env.root.querySelector('form');
    for (const [name, value] of Object.entries(participant)) { if (name === 'consent') form.elements[name].checked = value; else form.elements[name].value = value; }
    form.dispatchEvent(new env.window.Event('submit', { bubbles: true, cancelable: true }));
    env.click(env.root.querySelector('[data-send-registration]')); await settle();
    assert.match(env.root.querySelector('[data-registration-status]').textContent, /not confirmed/);
    assert.equal(env.root.querySelector('[data-send-registration]').disabled, false);
    env.click(env.root.querySelector('[data-send-registration]')); await settle();
    assert.equal(keys.length, 2); assert.equal(keys[0], keys[1]); assert.doesNotMatch(env.root.textContent, /You're registered/);
  } finally { views.dispose(); env.cleanup(); }
});

test('registration request timeout and in-flight exit are reported without a fabricated receipt', async () => {
  const events = verifiedEvents(programme);
  const waiting = (_, options) => new Promise((_, reject) => options.signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')), { once: true }));
  await assert.rejects(submitRegistration(config, participant, events, { fetcher: waiting }), /may have reached/);
  const controller = new AbortController(); const pending = submitRegistration(config, participant, events, { fetcher: waiting, signal: controller.signal });
  controller.abort(); await assert.rejects(pending, { name: 'AbortError' });
});

test('Gallery filters photos/films, opens full-screen content, contains Escape and releases video on store exit', async () => {
  const env = environment(), h = session(env, async url => url.endsWith('media.json') ? { slots: [{ id: 'fixture-image', src: 'assets/photos/fixture.webp', status: 'verified', credit: 'Fixture credit', rights: 'Test permission', caption: 'Fixture photograph', width: 800, height: 600 }], videos: [{ id: 'fixture-film', src: 'assets/photos/fixture.mp4', status: 'verified', credit: 'Fixture credit', rights: 'Test permission', caption: 'Fixture film' }] } : local(url));
  try {
    h.manager.open('media'); h.flow.update(.85); await h.manager.contentReady;
    assert.equal(env.root.querySelector('img').getAttribute('loading'), 'lazy');
    env.click(env.root.querySelector('[data-open-media]')); const modal = env.root.querySelector('dialog'); assert.ok(modal.open);
    modal.querySelector('button').dispatchEvent(new env.window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    assert.equal(modal.open, false); assert.equal(h.flow.state, STATES.PAGE, 'Escape closed the viewer, not the store');
    env.click(env.root.querySelector('[data-media-filter="video"]')); assert.equal(env.root.querySelectorAll('[data-open-media]').length, 1);
    env.click(env.root.querySelector('[data-open-media]')); const video = modal.querySelector('video'); assert.ok(video.controls); assert.equal(video.preload, 'metadata');
    h.manager.requestExit(); assert.equal(modal.open, false); assert.equal(video.hasAttribute('src'), false); assert.ok(env.paused > 0 && env.unloaded > 0);
    h.flow.update(.85); assert.equal(h.flow.state, STATES.DRIVE);
  } finally { h.manager.dispose(); env.cleanup(); }
});

test('all three existing games mount, start, advance their own canvas loop and dispose it', async () => {
  const env = environment();
  try {
    for (const game of GAMES) {
      const root = document.createElement('div'); root.className = 'game-booth'; document.body.append(root);
      const module = await game.load(), instance = module[game.export](root); await settle();
      assert.ok(root.querySelector('canvas')); assert.equal(env.frames.size, 1);
      env.click(root.querySelector('[data-start]'));
      for (let i = 1; i <= 5; i++) env.tick(performance.now() + i * 17);
      assert.equal(env.frames.size, 1); instance.destroy(); assert.equal(env.frames.size, 0); root.remove();
    }
  } finally { env.cleanup(); }
});

test('Arcade lazy game loading cannot revive a game after exiting the store', async () => {
  const env = environment(), views = new StoreViews(env.root, { motion() {} });
  try {
    await views.show(STORES.find(s => s.view === 'games')); assert.equal(env.frames.size, 0);
    env.click(env.root.querySelector('[data-open-game="reflex"]')); views.dispose(); await settle(); assert.equal(env.frames.size, 0);
    await views.show(STORES.find(s => s.view === 'games'));
    env.click(env.root.querySelector('[data-open-game="reflex"]')); await settle(); assert.equal(env.frames.size, 1);
    views.dispose(); assert.equal(env.frames.size, 0);
  } finally { views.dispose(); env.cleanup(); }
});

test('stale fetches, retry controls and GSAP animations respect the section lifecycle and reduced motion', async () => {
  const env = environment(); let resolveOld, reverted = 0, animated = 0;
  const views = new StoreViews(env.root, { load: url => url.endsWith('programme.json') ? new Promise(resolve => { resolveOld = resolve; }) : local(url), motion() {} });
  try {
    const old = views.show(STORES.find(s => s.view === 'events'));
    await views.show(STORES.find(s => s.view === 'games')); resolveOld(programme); await old;
    assert.match(env.root.textContent, /Reflex Riot/); assert.doesNotMatch(env.root.textContent, /Fixture one/);
    views.load = async () => { throw Error('offline'); }; await views.show(STORES.find(s => s.view === 'about'));
    assert.ok(env.root.querySelector('[data-retry-section]'));
    views.load = local; env.click(env.root.querySelector('[data-retry-section]')); await settle(); assert.match(env.root.textContent, /Ideas deserve/);
    globalThis.gsap = { context(fn) { fn(); return { revert() { reverted++; } }; }, from() { animated++; } };
    const controller = new AbortController(); await reveal(env.root, controller.signal); assert.equal(animated, 0);
    globalThis.matchMedia = () => ({ matches: false }); await reveal(env.root, controller.signal); assert.equal(animated, 1);
    controller.abort(); assert.equal(reverted, 1);
  } finally { views.dispose(); env.cleanup(); }
});
