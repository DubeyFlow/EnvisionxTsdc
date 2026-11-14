import { Viewer } from './core/Viewer.js';
import { AssetManager, disposeObject } from './core/AssetManager.js';
import { createPlaceholder } from './campus/Placeholder.js';
import { createLibraryConcept } from './campus/LibraryConcept.js';
import { LoadingScreen } from './ui/LoadingScreen.js';
import { RoomPanel } from './ui/RoomPanel.js';
import { gsap } from 'gsap';

// UI and camera tweens run on wall-clock time: on a slow GPU they finish on schedule
// (in fewer frames) instead of stretching out until the interface feels frozen.
gsap.ticker.lagSmoothing(0);

const DEFAULT_ROOM = 'library';

const loader = new LoadingScreen();
const panel = new RoomPanel();
const assets = new AssetManager();
const select = document.getElementById('room-select');
const toastEl = document.getElementById('toast');

let viewer;
let rooms = [];
let current = null; // { room, url, object, kind: 'model' | 'placeholder' | 'preview' }
let switching = false;

boot();

async function boot() {
  // 1 — WebGL
  const s1 = loader.step('Starting 3D renderer');
  try {
    viewer = new Viewer(document.getElementById('stage'));
    viewer.onContextLost = () => toast('Graphics context lost — trying to recover…', 6000);
    viewer.onContextRestored = () => toast('Graphics restored.');
    viewer.onQualityChange = (level, ms) =>
      console.info(`[ENVISION] Slow frames (${ms.toFixed(0)} ms) — reduced quality to level ${level}.`);
    s1.ok('3D renderer ready');
  } catch (err) {
    s1.err(err.message === 'WEBGL_UNAVAILABLE'
      ? 'WebGL is unavailable in this browser. Enable hardware acceleration or try another browser.'
      : `Renderer failed: ${err.message}`);
    return;
  }
  loader.progress(0.1);

  // 2 — Room data
  const s2 = loader.step('Reading campus data');
  try {
    const res = await fetch('data/rooms.json', { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    rooms = (await res.json()).rooms;
    s2.ok(`Campus data · ${rooms.length} rooms registered`);
  } catch (err) {
    s2.err(location.protocol === 'file:'
      ? 'Open this through a local web server, not as a file (see README).'
      : `Could not read data/rooms.json (${err.message})`);
    loader.failed(() => location.reload());
    return;
  }
  loader.progress(0.2);
  populateSelect();

  // 3 — First room
  const wanted = new URLSearchParams(location.search).get('room') || DEFAULT_ROOM;
  const room = rooms.find((r) => r.id === wanted) || rooms[0];
  select.value = room.id;
  await showRoom(room, {
    onStep: (t) => loader.step(t),
    onProgress: (f) => loader.progress(0.2 + 0.8 * f),
  });

  const label = current.kind === 'model' ? `Enter the ${room.name}` : 'Enter';
  await loader.ready(label);
  viewer.frame({ duration: 0 });
  const from = viewer.introPose();
  loader.hide();
  viewer.frame({ from, duration: 2.2 });
  // On phones the room gets the screen first; the (i) button opens details.
  if (matchMedia('(max-width: 720px)').matches) panel.close();
  bindInput();
}

/** Load a room's model if it exists; otherwise show a clearly-marked placeholder. */
async function showRoom(room, { onStep, onProgress } = {}) {
  const step = onStep || ((t) => ({ ok: () => {}, warn: () => {}, err: () => {}, text: () => {} }));
  let object, kind, view;

  const url = room.model;
  const s = step(url ? `Checking ${url}` : `No model registered for ${room.name}`);
  // "available": false reserves a future model path without probing the network,
  // so the legacy viewer never logs a 404 for a file that has not been uploaded.
  const available = url ? room.available !== false && await assets.exists(url) : false;

  if (available) {
    s.text(`Loading ${url}`);
    try {
      const gltf = await assets.load(url, (f, bytes) => {
        if (f != null) { onProgress?.(f); s.text(`Loading ${url} · ${Math.round(f * 100)}%`); }
        else s.text(`Loading ${url} · ${(bytes / 1048576).toFixed(1)} MB`);
      });
      object = gltf.scene;
      kind = 'model';
      s.ok(`Loaded ${url}`);
      view = {
        status: room.status === 'verified' ? 'verified' : 'awaiting_verified_layout',
        source: url,
      };
    } catch (err) {
      console.error(err);
      s.err(`Failed to load ${url}`);
      toast(`${room.name}: model failed to load — showing placeholder.`);
      object = createPlaceholder(room, 'Model file failed to load');
      kind = 'placeholder';
      view = { status: 'error', source: url, note: err.message };
    }
  } else if (room.id === 'library') {
    s.warn(`${url} not uploaded — showing the concept interior`);
    object = createLibraryConcept();
    kind = 'concept';
    view = {
      status: 'concept',
      source: 'Concept from your reference image',
      note: `Modelled on the library reference render, not the surveyed TSDC library. Add ${url} to replace it.`,
    };
  } else {
    if (url) s.warn(`${url} not uploaded — using placeholder`);
    else s.warn(`${room.name}: no model yet — using placeholder`);
    object = createPlaceholder(room, url ? `Missing file: ${url}` : 'No model registered');
    kind = 'placeholder';
    view = {
      status: 'awaiting_model',
      source: 'Placeholder geometry',
      note: url
        ? `Add the model at ${url} (metres, Y-up) and reload.`
        : 'Register a model path for this room in data/rooms.json.',
    };
  }

  setContent({ room, url: kind === 'model' ? url : null, object, kind }, view);
  onProgress?.(1);
}

function setContent(next, view) {
  const prev = current;
  const measured = viewer.setContent(next.object);
  if (next.kind !== 'placeholder') {
    view.measured = measured;
    view.note = [view.note, unitWarning(measured)].filter(Boolean).join(' ') || view.note;
  }
  current = next;
  panel.render(next.room, view);

  if (prev && prev.object !== next.object) {
    if (prev.url) assets.release(prev.url);
    else disposeObject(prev.object);
  }
  window.__envision = { viewer, current, view };
}

function unitWarning({ width, depth, height }) {
  const max = Math.max(width, depth, height);
  if (max > 300) return `Model is ${max.toFixed(0)} m across — it was probably exported in cm or mm. Re-export in metres.`;
  if (max < 1.5) return `Model is only ${max.toFixed(2)} m across — check that it was authored in metres.`;
  return '';
}

async function switchRoom(id) {
  if (switching || current?.room.id === id) return;
  const room = rooms.find((r) => r.id === id);
  if (!room) return;
  switching = true;
  select.disabled = true;
  toast(`Loading ${room.name}…`, 60000);
  try {
    await showRoom(room, { onProgress: (f) => toast(`Loading ${room.name}… ${Math.round(f * 100)}%`, 60000) });
    viewer.frame({ from: viewer.introPose(), duration: 1.6 });
    panel.open();
    toast(current.kind === 'placeholder' ? `${room.name}: placeholder shown` : `${room.name} loaded`);
    const u = new URL(location.href);
    u.searchParams.set('room', room.id);
    history.replaceState(null, '', u);
  } finally {
    switching = false;
    select.disabled = false;
  }
}

function populateSelect() {
  const groups = new Map();
  for (const r of rooms) {
    const g = r.category || 'Other';
    if (!groups.has(g)) groups.set(g, []);
    groups.get(g).push(r);
  }
  select.replaceChildren(...[...groups].map(([name, list]) => {
    const og = document.createElement('optgroup');
    og.label = name;
    for (const r of list) {
      const o = document.createElement('option');
      o.value = r.id;
      o.textContent = r.name;
      og.appendChild(o);
    }
    return og;
  }));
  select.addEventListener('change', () => switchRoom(select.value));
}

function bindInput() {
  document.getElementById('reset-btn').addEventListener('click', () => viewer.frame());

  window.addEventListener('keydown', (e) => {
    if (e.target instanceof HTMLSelectElement || e.target instanceof HTMLInputElement) return;
    if (e.key === 'Escape') panel.close();
    else if (e.key === 'r' || e.key === 'R') viewer.frame();
  });

  // Local drag-and-drop preview of any .glb (never saved, flagged as unverified).
  const overlay = document.getElementById('drop-overlay');
  let depth = 0;
  window.addEventListener('dragenter', (e) => { e.preventDefault(); depth++; overlay.classList.add('show'); });
  window.addEventListener('dragleave', () => { if (--depth <= 0) { depth = 0; overlay.classList.remove('show'); } });
  window.addEventListener('dragover', (e) => e.preventDefault());
  window.addEventListener('drop', async (e) => {
    e.preventDefault();
    depth = 0;
    overlay.classList.remove('show');
    const file = [...(e.dataTransfer?.files || [])].find((f) => /\.glb$/i.test(f.name));
    if (!file) { toast('Drop a .glb file to preview it.'); return; }
    try {
      const gltf = await assets.parse(await file.arrayBuffer());
      const room = { id: 'preview', name: file.name, category: 'Local preview', description: 'A file dropped from your computer. It is not part of the verified campus.' };
      setContent({ room, url: null, object: gltf.scene, kind: 'preview' }, { status: 'preview', source: 'Dropped file' });
      viewer.frame({ from: viewer.introPose(), duration: 1.4 });
      panel.open();
    } catch (err) {
      console.error(err);
      toast(`Could not read ${file.name}: ${err.message}`);
    }
  });
}

let toastTimer;
function toast(msg, ms = 2600) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), ms);
}
