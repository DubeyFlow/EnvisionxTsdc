import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { gsap } from 'gsap';
import { World } from './World.js';
import { Gate } from './Gate.js';
import { SoundScape } from './SoundScape.js';
import { Overture } from './Overture.js';

gsap.ticker.lagSmoothing(0); // UI runs on wall-clock time even when the GPU is slow

const $ = (s) => document.querySelector(s);
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

const sound = new SoundScape();
let overture = null, world, spec, campusSpec = {}, eventSpec = { name: 'ENVISION', tagline: 'The tech and cultural fest of TSDC', date: 'To be announced', place: 'Kandivali East, Mumbai', pillars: [] }, scroll, mode = 'gate', controls = null;

boot();

async function boot() {
  const counter = $('#load-count');
  const bar = $('#load-bar');
  const count = { v: 0 };
  const show = () => { counter.textContent = String(Math.round(count.v)).padStart(2, '0'); bar.style.transform = `scaleX(${count.v / 100})`; };
  gsap.to(count, { v: 40, duration: 0.6, ease: 'power1.out', onUpdate: show });

  try {
    const res = await fetch('data/floors.json', { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    spec = await res.json();
  } catch (err) {
    return fail(location.protocol === 'file:'
      ? 'Open this through a local web server, not as a file. See README.'
      : `Could not read data/floors.json (${err.message}).`);
  }
  try {
    const cres = await fetch('data/campus.json', { cache: 'no-store' });
    if (cres.ok) campusSpec = await cres.json();
  } catch { /* the campus falls back to generated blocks with no zones */ }
  try {
    const eres = await fetch('data/event.json', { cache: 'no-store' });
    if (eres.ok) eventSpec = await eres.json();
  } catch { /* defaults above */ }
  gsap.to(count, { v: 75, duration: 0.4, onUpdate: show });

  try {
    world = new World($('#stage'), spec, campusSpec, eventSpec);
  } catch (err) {
    return fail(err.message === 'WEBGL_UNAVAILABLE'
      ? 'This browser has WebGL turned off. Turn on hardware acceleration or try another browser.'
      : `The 3D scene failed to start: ${err.message}`);
  }
  world.onContextLost = () => toast('Graphics were reset by the browser. Reload to continue.');
  world.building.addPins(spec.storyFocusFloor ?? 1, spec.sampleEventPins || []);
  buildLabels();
  scroll = new Scroll();
  world.onFrame = frame;
  applyStory(0, 0);

  await document.fonts?.ready;
  world.campus.redrawPortal();
  await gsap.to(count, { v: 100, duration: 0.6, ease: 'power2.out', onUpdate: show });
  gsap.to('#loader', { opacity: 0, duration: 0.8, delay: 0.15, onComplete: () => ($('#loader').hidden = true) });

  // Opening: tune the signal. The festival site (index.html) owns the main opening now, so this
  // page goes straight to the monsoon-glass gate; add ?intro=1 to replay the dial here.
  if (/[?&]intro=1/.test(location.search)) {
    world.paused = true;
    overture = new Overture({ el: $('#overture'), event: eventSpec, sound });
    await overture.done;
    world.paused = false;
  }

  // Gate
  const gate = new Gate({ canvas: $('#fog'), holdBtn: $('#hold-btn'), prompt: $('#gate'), sound });
  gsap.fromTo('#gate .gate-copy > *', { y: 14, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.08, duration: 0.8, delay: 0.5 });
  $('#skip-btn').addEventListener('click', () => { gate.open(); enterExplorer(); });
  bindSoundToggle();
  await gate.opened;
  gsap.to('#fog', { opacity: 0, scale: 1.04, filter: 'blur(8px)', duration: 1.3, ease: 'power2.inOut', onComplete: () => $('#fog').remove() });
  gsap.to('#gate', { opacity: 0, duration: 0.6, onComplete: () => ($('#gate').hidden = true) });
  if (mode === 'gate') {
    mode = 'story';
    $('#hud').hidden = false;
    gsap.fromTo('#hud', { opacity: 0 }, { opacity: 1, duration: 1, delay: 0.6 });
    scroll.enable();
    award('gate', 25);
  }
}

function fail(msg) {
  $('#load-count').textContent = '!';
  $('#load-msg').textContent = msg;
  $('#load-msg').hidden = false;
}

/* ---------------- Scroll engine ---------------- */
class Scroll {
  constructor() {
    this.target = 0; this.current = 0; this.enabled = false;
    this.beatAt = 0.385; this.beatDone = false;
    const len = 7000; // wheel pixels for the whole story
    addEventListener('wheel', (e) => {
      if (!this.enabled) return;
      e.preventDefault();
      const d = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY;
      this.set(this.target + d / len);
    }, { passive: false });
    let ty = null;
    addEventListener('touchstart', (e) => { if (this.enabled) ty = e.touches[0].clientY; }, { passive: true });
    addEventListener('touchmove', (e) => {
      if (!this.enabled || ty == null) return;
      e.preventDefault();
      const y = e.touches[0].clientY;
      this.set(this.target + (ty - y) / (innerHeight * 5));
      ty = y;
    }, { passive: false });
    addEventListener('touchend', () => (ty = null));
    addEventListener('keydown', (e) => {
      if (!this.enabled || e.target.closest?.('button')) return;
      const step = { ArrowDown: 0.04, PageDown: 0.1, ' ': 0.1, ArrowUp: -0.04, PageUp: -0.1 }[e.key];
      if (step) { e.preventDefault(); this.set(this.target + step); }
      if (e.key === 'Home') this.set(0);
      if (e.key === 'End') this.set(1);
    });
  }
  /** Scrolling stops at the hold beat until the visitor opens the building. */
  set(v) {
    v = clamp01(v);
    if (!this.beatDone && v > this.beatAt) { v = this.beatAt; showBeat(); }
    this.target = v;
  }
  enable() { this.enabled = true; }
  disable() { this.enabled = false; }
  update(dt) { this.current += (this.target - this.current) * (1 - Math.exp(-dt * 3)); return this.current; }
}

/* ---------------- Story ---------------- */
const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3();

const AERIAL = { pos: [150, 250, 285], target: [0, 0, 12] };

function keyframes() {
  const b = world.building, F = spec.storyFocusFloor ?? 1;
  const fy = b.floors[F].index * b.H + 1 * b.floors[F].index * b.gap + 0.45; // focus floor when fully exploded
  const tall = b.H * b.floors.length + b.gap * (b.floors.length - 1);
  return [
    [0.0, [0, 180, 40], [0, 0, 6]],
    [0.2, [84, 82, 108], [0, 4, 6]],
    [0.385, [70, 50, 82], [0, 6, 4]],
    [0.55, [-70, tall + 36, 96], [0, tall * 0.45, 0]],
    [0.7, [-34, fy + 14, 44], [4, fy + 1, 2]],
    [0.84, [50, fy + 30, 50], [6, fy, 0]],
    [0.93, [96, 125, 135], [0, 0, 20]],
    [1.0, AERIAL.pos, AERIAL.target],
  ];
}

function applyStory(p, dt) {
  const K = keyframes();
  let i = 0;
  while (i < K.length - 2 && p > K[i + 1][0]) i++;
  const [p0, a0, t0] = K[i], [p1, a1, t1] = K[i + 1];
  const t = ease(clamp01((p - p0) / (p1 - p0)));
  tmpA.fromArray(a0).lerp(new THREE.Vector3(...a1), t);
  tmpB.fromArray(t0).lerp(new THREE.Vector3(...t1), t);
  world.camera.position.copy(tmpA);
  world.camera.lookAt(tmpB);

  const b = world.building;
  b.explode = Math.max(smooth(0.385, 0.5, p), beat.preview) * (1 - smooth(0.88, 0.97, p));
  b.focus = p > 0.6 && p < 0.88 ? spec.storyFocusFloor ?? 1 : -1;
  b.setPinOpacity(smooth(0.63, 0.68, p) * (1 - smooth(0.82, 0.86, p)));

  // Chapter copy
  document.querySelectorAll('.chapter').forEach((el) => {
    const a = +el.dataset.from, z = +el.dataset.to;
    const o = smooth(a, a + 0.03, p) * (1 - smooth(z - 0.03, z, p));
    el.style.opacity = o;
    el.style.transform = `translateY(${(1 - o) * 18}px)`;
    el.style.visibility = o > 0.01 ? 'visible' : 'hidden';
  });
  world.campus.setOpacity(smooth(0.88, 0.95, p));
  world.setAtmosphere(0.0042 - 0.003 * smooth(0.86, 0.97, p), 1 - smooth(0.86, 0.95, p));
  const fin = smooth(0.95, 0.99, p);
  const finale = $('#finale');
  finale.style.opacity = fin;
  finale.style.visibility = fin > 0.01 ? 'visible' : 'hidden';
  finale.classList.toggle('live', fin > 0.6);

  // HUD
  const alt = Math.max(0, world.camera.position.y);
  $('#alt-value').textContent = `${alt.toFixed(0)} m`;
  const names = ['Approach', 'Descent', 'Exploded view', 'Venues', 'Campus'];
  const bounds = [0, 0.2, 0.385, 0.6, 0.88, 1];
  const idx = p < 0.2 ? 0 : p < 0.385 ? 1 : p < 0.6 ? 2 : p < 0.88 ? 3 : 4;
  $('#chapter-num').textContent = `0${idx + 1} / 05`;
  $('#chapter-name').textContent = names[idx];
  document.querySelectorAll('.seg i').forEach((el, k) => {
    el.style.transform = `scaleX(${clamp01((p - bounds[k]) / (bounds[k + 1] - bounds[k]))})`;
  });
  $('#scroll-hint').style.opacity = (1 - smooth(0.01, 0.05, p)) * (beatVisible ? 0 : 1);
  $('#cta-bar').style.opacity = 1 - fin;
  $('#cta-bar').style.visibility = fin > 0.95 ? 'hidden' : 'visible';
  if (p > 0.7) award('venues', 25);
  if (p > 0.96) award('finale', 25);
  sound.setStory(p);
}

function frame(dt, time) {
  if (mode === 'story') applyStory(scroll.update(dt), dt);
  else if (mode === 'gate') {
    // A slow drift above the clouds behind the fogged glass.
    world.camera.position.set(Math.sin(time * 0.05) * 12, 170, 30 + Math.cos(time * 0.05) * 8);
    world.camera.lookAt(0, 0, 0);
  } else if (mode === 'explore') { controls.update(); updateCard(); }
  updateLabels();
}

/* ---------------- Hold beat ---------------- */
const beat = { preview: 0 };
let beatVisible = false, beatBound = false;
function showBeat() {
  if (beatVisible || scroll.beatDone || mode !== 'story') return;
  beatVisible = true;
  const el = $('#beat');
  el.hidden = false;
  gsap.fromTo(el, { opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1, duration: 0.5, ease: 'back.out(1.6)' });
  if (beatBound) return;
  beatBound = true;
  const btn = $('#beat-btn');
  const fill = btn.querySelector('.fill');
  const LEN = 2 * Math.PI * 52;
  fill.style.strokeDasharray = LEN;
  fill.style.strokeDashoffset = LEN;
  let t0 = 0, raf = 0;
  const HOLD = 1300;
  const step = () => {
    const k = Math.min(1, (performance.now() - t0) / HOLD);
    fill.style.strokeDashoffset = LEN * (1 - k);
    beat.preview = k * 0.35;          // the building starts to lift while you hold
    sound.squeak(0.25 * k);
    if (k >= 1) return done();
    raf = requestAnimationFrame(step);
  };
  const start = (e) => { if (scroll.beatDone || t0) return; e.preventDefault(); sound.start(); t0 = performance.now(); btn.classList.add('holding'); raf = requestAnimationFrame(step); };
  const stop = () => {
    if (scroll.beatDone) return;
    cancelAnimationFrame(raf); t0 = 0; btn.classList.remove('holding'); sound.squeak(0);
    gsap.to(beat, { preview: 0, duration: 0.4 });
    fill.style.strokeDashoffset = LEN;
  };
  const done = () => {
    cancelAnimationFrame(raf);
    scroll.beatDone = true;
    sound.squeak(0);
    sound.whoosh();
    award('hold', 25);
    gsap.to(beat, { preview: 0, duration: 0.01 });
    gsap.to('#beat', { opacity: 0, scale: 1.15, duration: 0.5, onComplete: () => { $('#beat').hidden = true; beatVisible = false; } });
    scroll.set(0.47); // carry the visitor into the exploded view
  };
  btn.addEventListener('pointerdown', start);
  btn.addEventListener('pointerup', stop);
  btn.addEventListener('pointerleave', stop);
  btn.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) start(e); });
  btn.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') stop(); });
}

/* ---------------- XP ---------------- */
const earned = new Set();
let xp = 0;
function award(id, amount) {
  if (earned.has(id)) return;
  earned.add(id);
  const from = { v: xp };
  xp += amount;
  gsap.to(from, { v: xp, duration: 0.9, ease: 'power2.out', onUpdate: () => ($('#xp-value').textContent = Math.round(from.v)) });
  const el = $('#xp');
  el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
  sound.blip();
}

/* ---------------- Floor + pin labels (DOM, projected) ---------------- */
const labels = [];
function buildLabels() {
  const host = $('#labels');
  const b = world.building;
  b.floors.forEach((f) => {
    const el = document.createElement('div');
    el.className = 'floor-label';
    el.innerHTML = `<span class="fl-name"></span><span class="fl-tag">Plan pending</span>`;
    el.querySelector('.fl-name').textContent = f.data.name;
    host.appendChild(el);
    labels.push({ el, kind: 'floor', f, pos: new THREE.Vector3() });
  });
  for (const z of world.campus.zones) {
    const el = document.createElement('div');
    el.className = 'pin-label';
    el.innerHTML = `<strong></strong><span>Concept zone</span>`;
    el.querySelector('strong').textContent = z.name;
    host.appendChild(el);
    labels.push({ el, kind: 'zone', z, pos: new THREE.Vector3(z.x, 24, z.z) });
  }
  for (const f of b.floors) for (const pin of f.pins) {
    const el = document.createElement('div');
    el.className = 'pin-label';
    el.innerHTML = `<strong></strong><span>Sample · venue TBA</span>`;
    el.querySelector('strong').textContent = pin.userData.label;
    host.appendChild(el);
    labels.push({ el, kind: 'pin', pin, pos: new THREE.Vector3() });
  }
}

function updateLabels() {
  const b = world.building, cam = world.camera;
  const w = innerWidth, h = innerHeight;
  for (const L of labels) {
    let vis;
    if (L.kind === 'floor') {
      L.pos.set(b.W / 2 + 1.5, b.floorY(L.f.index) + 0.4, b.D / 2);
      vis = smooth(0.35, 0.7, b.explode) * (0.35 + 0.65 * L.f.vis);
      L.el.classList.toggle('focused', b.focus === L.f.index);
    } else if (L.kind === 'zone') {
      vis = world.campus.opacity;
    } else {
      L.pin.getWorldPosition(L.pos);
      L.pos.y += 4.2;
      vis = L.pin.userData.mat.opacity;
    }
    const v = L.pos.clone().project(cam);
    const behind = v.z > 1;
    L.el.style.opacity = behind ? 0 : vis;
    L.el.style.transform = `translate(${(v.x * 0.5 + 0.5) * w}px, ${(-v.y * 0.5 + 0.5) * h}px)`;
  }
}

/* ---------------- Explorer ---------------- */
function enterExplorer() {
  if (mode === 'explore') return;
  mode = 'explore';
  scroll.disable();
  $('#hud').hidden = true;
  $('#beat').hidden = true; beatVisible = false;
  scroll.beatDone = true;
  $('#finale').style.visibility = 'hidden';
  document.querySelectorAll('.chapter').forEach((el) => (el.style.visibility = 'hidden'));
  const b = world.building;
  b.setPinOpacity(0);
  b.focus = -1;
  gsap.to(b, { explode: 0, duration: 0.8 });

  controls = new OrbitControls(world.camera, world.renderer.domElement);
  Object.assign(controls, {
    enableDamping: true, dampingFactor: 0.08, minDistance: 14, maxDistance: 340,
    maxPolarAngle: Math.PI * 0.46, screenSpacePanning: false,
  });
  controls.target.set(0, 7, 0);
  controls.addEventListener('change', clampTarget);
  world.setAtmosphere(0.0016, 0.1);
  world.campus.setOpacity(1);
  flyTo([70, 48, 82], [0, 6, 4], 1.6);

  $('#explorer').hidden = false;
  gsap.fromTo('#explorer > *', { opacity: 0, y: 10 }, { opacity: 1, y: 0, stagger: 0.06, duration: 0.5 });
  if (!$('#floor-list').children.length) buildFloorList();
  bindExplorerInput();
}

function clampTarget() {
  const t = controls.target, b = world.building;
  void b;
  t.x = THREE.MathUtils.clamp(t.x, -170, 170);
  t.z = THREE.MathUtils.clamp(t.z, -170, 170);
  t.y = THREE.MathUtils.clamp(t.y, 0, 60);
  if (world.camera.position.y < 1.5) world.camera.position.y = 1.5;
}

function flyTo(pos, target, duration = 1.4) {
  gsap.to(world.camera.position, { x: pos[0], y: pos[1], z: pos[2], duration, ease: 'power3.inOut' });
  gsap.to(controls.target, { x: target[0], y: target[1], z: target[2], duration, ease: 'power3.inOut' });
}

function buildFloorList() {
  const list = $('#floor-list');
  const b = world.building;
  [...b.floors].reverse().forEach((f) => {
    const btn = document.createElement('button');
    btn.className = 'floor-btn';
    btn.dataset.index = f.index;
    btn.innerHTML = `<span class="fb-level"></span><span class="fb-name"></span>`;
    btn.querySelector('.fb-level').textContent = f.index === 0 ? 'G' : String(f.index);
    btn.querySelector('.fb-name').textContent = f.data.name;
    btn.addEventListener('click', () => selectFloor(f.index));
    list.appendChild(btn);
  });
  $('#collapse-btn').addEventListener('click', collapse);
  $('#campus-btn').addEventListener('click', overview);
  $('#people-btn').addEventListener('click', meetPeople);
  bindCard();
  buildZoneList();
  $('#replay-btn').addEventListener('click', replay);
}

function selectFloor(i) {
  const b = world.building;
  b.focus = i;
  gsap.to(b, { explode: 1, duration: 1.1, ease: 'power3.inOut' });
  const y = i * b.H + i * b.gap + 0.45;
  flyTo([52, y + 34, 62], [0, y, 2], 1.3);
  document.querySelectorAll('.floor-btn').forEach((el) => el.classList.toggle('active', +el.dataset.index === i));
  $('#floor-detail').hidden = false;
  $('#fd-name').textContent = b.floors[i].data.name;
  const names = [...new Set(b.floors[i].data.rooms.map((r) => r.name))].filter((n) => n !== 'Stairs and lifts');
  $('#fd-rooms').textContent = `${names.join(', ')}. Layout from your reference image, not surveyed plans.`;
  $('#collapse-btn').hidden = false;
}

function buildZoneList() {
  const list = $('#zone-list');
  for (const z of world.campus.zones) {
    const btn = document.createElement('button');
    btn.className = 'floor-btn';
    btn.dataset.zone = z.id;
    btn.innerHTML = `<span class="fb-level">•</span><span class="fb-name"></span>`;
    btn.querySelector('.fb-name').textContent = z.name;
    btn.addEventListener('click', () => selectZone(z.id));
    list.appendChild(btn);
  }
}

function selectZone(id) {
  const z = world.campus.zones.find((q) => q.id === id);
  if (!z) return;
  const b = world.building;
  b.focus = -1;
  gsap.to(b, { explode: 0, duration: 0.8 });
  flyTo([z.x + 34, 36, z.z + 46], [z.x, 4, z.z], 1.5);
  document.querySelectorAll('.floor-btn').forEach((el) => el.classList.toggle('active', el.dataset.zone === id));
  $('#floor-detail').hidden = false;
  $('#fd-name').textContent = z.name;
  $('#fd-rooms').textContent = `${z.blurb || ''} Sample zone: position and name are a concept, not a surveyed site plan.`;
  $('#collapse-btn').hidden = false;
}

/* ---------------- Characters ---------------- */
let cardNpc = null, cardBound = false;
const headV = new THREE.Vector3();

function openCard(npc) {
  cardNpc = npc;
  world.people.talkTo(npc);
  const zone = world.campus.zones.find((z) => z.id === npc.zone);
  $('#npc-name').textContent = npc.name;
  $('#npc-role').textContent = npc.roleLabel;
  $('#npc-line').textContent = `Hi, I'm ${npc.name}. ${world.people.line(npc, zone)}`;
  $('#npc-go').textContent = zone ? `Take me to ${zone.name}` : 'Show me around';
  const card = $('#npc-card');
  card.hidden = false;
  
  award('met', 25);
}

function closeCard() {
  if (!cardNpc) return;
  cardNpc = null;
  world.people.talkTo(null);
  $('#npc-card').hidden = true;
}

function updateCard() {
  if (!cardNpc) return;
  world.people.headWorld(cardNpc, headV).project(world.camera);
  const card = $('#npc-card');
  const behind = headV.z > 1;
  card.style.visibility = behind ? 'hidden' : 'visible';
  card.style.transform = `translate(${(headV.x * 0.5 + 0.5) * innerWidth}px, ${(-headV.y * 0.5 + 0.5) * innerHeight}px) translate(-50%, calc(-100% - 16px))`;
}

function bindCard() {
  if (cardBound) return;
  cardBound = true;
  $('#npc-bye').addEventListener('click', closeCard);
  $('#npc-ask').addEventListener('click', () => {
    if (!cardNpc) return;
    const zone = world.campus.zones.find((z) => z.id === cardNpc.zone);
    $('#npc-line').textContent = zone
      ? `${zone.name}: ${zone.blurb} The final schedule is to be announced.`
      : `${eventSpec.tagline}. Date: ${eventSpec.date}. Place: ${eventSpec.place}.`;
  });
  $('#npc-go').addEventListener('click', () => {
    if (!cardNpc) return;
    const id = cardNpc.zone;
    closeCard();
    if (id) selectZone(id); else overview();
  });
}

function meetPeople() {
  closeCard();
  collapse();
  // Eye-level view of a chatting group on the plaza.
  const g = world.people.npcs.find((n) => n.mode === 'stand' && !n.zone) || { x: 0, z: 46 };
  flyTo([g.x + 1, 2.1, g.z + 8], [g.x, 1.35, g.z], 1.6);
}

function overview() {
  collapse();
  flyTo(AERIAL.pos, AERIAL.target, 1.8);
}

function collapse() {
  const b = world.building;
  b.focus = -1;
  gsap.to(b, { explode: 0, duration: 1, ease: 'power3.inOut' });
  flyTo([70, 48, 82], [0, 6, 4], 1.2);
  document.querySelectorAll('.floor-btn').forEach((el) => el.classList.remove('active'));
  $('#floor-detail').hidden = true;
  $('#collapse-btn').hidden = true;
}

let explorerBound = false;
function bindExplorerInput() {
  if (explorerBound) return;
  explorerBound = true;
  const canvas = world.renderer.domElement;
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let down = null;
  canvas.addEventListener('pointerdown', (e) => (down = { x: e.clientX, y: e.clientY }));
  canvas.addEventListener('pointerup', (e) => {
    if (mode !== 'explore' || !down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) return;
    ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, world.camera);
    const hit = ray.intersectObjects(world.building.pickables, false)[0];
    const ch = ray.intersectObjects(world.campus.pickables, false)[0];
    const npc = world.people.pick(ray);
    const other = Math.min(hit ? hit.distance : Infinity, ch ? ch.distance : Infinity);
    if (npc && world.people.lastDist < other) return openCard(npc);
    closeCard();
    if (hit) return selectFloor(hit.object.userData.floorIndex);
    if (ch?.object.userData.zoneId) selectZone(ch.object.userData.zoneId);
    else if (ch?.object.userData.portal) toast('Registration opens soon. This ring will link to the sign-up form.');
  });
  canvas.addEventListener('pointermove', (e) => {
    if (mode !== 'explore') return;
    ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, world.camera);
    const near = ray.intersectObjects([...world.building.pickables, ...world.campus.pickables], false)[0];
    const npc = world.people.pick(ray);
    const onNpc = npc && (!near || world.people.lastDist < near.distance);
    world.people.setHover(onNpc ? npc : null);
    canvas.style.cursor = onNpc || near ? 'pointer' : '';
  });
  addEventListener('keydown', (e) => { if (mode === 'explore' && e.key === 'Escape') { if (cardNpc) closeCard(); else collapse(); } });
}

function replay() {
  closeCard();
  collapse();
  controls.dispose();
  controls = null;
  $('#explorer').hidden = true;
  $('#hud').hidden = false;
  gsap.set('#hud', { opacity: 1 });
  scroll.current = scroll.target = 0;
  mode = 'story';
  scroll.enable();
}

/* ---------------- Misc UI ---------------- */
function bindSoundToggle() {
  const btn = $('#sound-btn');
  const paint = () => { btn.textContent = sound.muted ? 'Sound off' : 'Sound on'; btn.setAttribute('aria-pressed', String(!sound.muted)); };
  paint();
  btn.addEventListener('click', () => { sound.start(); sound.toggle(); paint(); });
  $('#explore-btn').addEventListener('click', enterExplorer);
  $('#cta-explore').addEventListener('click', enterExplorer);
}

let toastTimer;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 4000);
}

window.__envision = { get overture() { return overture; }, get world() { return world; }, get mode() { return mode; }, get scroll() { return scroll; } };
