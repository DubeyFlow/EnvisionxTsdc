/* =========================================================================
   ENVISION / 3D CAMPUS EXPLORER CONTROLLER
   Loads the stable metadata first, then mounts the 3D experience. If WebGL
   fails, the same rail, panel and directory remain fully usable as a 2D
   information layer. URLs are shareable by stable ID.
   ========================================================================= */

import { audio } from './audio.js';
import { toast } from './toast.js';
import { SignalHunt } from './findSignal.js';
import { MetadataStore } from '../experience/MetadataStore.js';
import { CampusExperience } from '../experience/CampusExperience.js';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isNarrow = () => matchMedia('(max-width: 760px)').matches;

const esc = (value = '') => String(value)
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&#39;');

const shortName = (name = '') => String(name).replace(/^Block\s+[A-Z]\s*\/\s*/i, '');
const roomCount = (floor) => Array.isArray(floor?.rooms) ? floor.rooms.length : 0;

let metadata = null;
let experience = null;
let stageOffline = false;
let currentState = null;
let currentView = 'campus';
let readyForUrl = false;
let ambientOn = false;

let fallbackState = {
  buildingId: null,
  floorId: null,
  roomId: null,
  eventId: null,
  interior: false,
  exploded: false,
};

/* ── boot ─────────────────────────────────────────────────────────────── */

async function boot() {
  initCursor();
  initSound();
  initDialogs();
  initSignalHunt();
  initMobileJumps();
  initKeyboard();
  initViewButtons();
  initStatusControls();
  bindRail();
  bindPanel();

  try {
    metadata = await MetadataStore.load();
  } catch (error) {
    console.error('[ENVISION] Campus metadata failed to load.', error);
    showError('DATA / CAMPUS CONFIG UNAVAILABLE', error);
    toast('Campus data did not load. Reload to try again.', { duration: 4800 });
    return;
  }

  renderBuildingRail();
  renderDirectory();
  updateCounts();
  applyState(overviewState(), 'clear');

  const initial = getInitialSelection();

  try {
    experience = new CampusExperience({
      container: $('#x-stage'),
      labelLayer: $('#x-labels'),
      metadata,
      reduced,
      onSelection: ({ type, state }) => applyState(state, type),
      onModelStatus: ({ status, label, path }) => {
        if (status === 'error') {
          toast(`Model slot "${label}" failed. Procedural fallback is still live.`, { duration: 4200 });
          console.warn(`[ENVISION] Falling back for ${path}`);
        }
      },
      onContextLost: () => {
        showError('WEBGL / CONTEXT LOST');
        experience = null;
        stageOffline = true;
        toast('The 3D context was lost. The 2D directory still works.', { duration: 5000 });
      },
    });
    stageOffline = false;
    markReady();
    if (new URLSearchParams(location.search).has('debug')) {
      window.__envision = { experience, metadata };
    }
  } catch (error) {
    console.warn('[ENVISION] The 3D explorer could not start.', error);
    stageOffline = true;
    showError(error?.message || 'WEBGL / UNAVAILABLE', error);
  }

  applyInitialSelection(initial);
  readyForUrl = true;
  syncUrl(currentState);
}

/* ── state shapes ─────────────────────────────────────────────────────── */

function overviewState() {
  return {
    buildingId: null,
    floorId: null,
    roomId: null,
    eventId: null,
    interior: false,
    exploded: fallbackState.exploded,
    building: null,
    floor: null,
    room: null,
    event: null,
  };
}

function fallbackViewState() {
  return {
    ...fallbackState,
    building: metadata?.getBuilding(fallbackState.buildingId) || null,
    floor: metadata?.getFloor(fallbackState.floorId) || null,
    room: metadata?.getRoom(fallbackState.roomId) || null,
    event: metadata?.getEvent(fallbackState.eventId) || null,
  };
}

function getInitialSelection() {
  const params = new URLSearchParams(location.search);
  const pin = metadata.findEvent(params.get('pin'));
  if (pin) return { type: 'event', id: pin.id, interior: false };

  const room = metadata.findRoom(params.get('room'));
  if (room) return { type: 'room', id: room.id, interior: params.get('interior') === '1' };

  const floorQuery = params.get('floor');
  if (floorQuery) {
    const floor = metadata.getFloor(floorQuery);
    if (floor) return { type: 'floor', id: floor.id, interior: false };
  }

  const buildingQuery = params.get('building');
  if (buildingQuery) {
    const building = metadata.getBuilding(buildingQuery)
      || metadata.buildings.find((item) => (item.short || '').toLowerCase() === buildingQuery.toLowerCase());
    if (building) return { type: 'building', id: building.id, interior: false };
  }

  return null;
}

function applyInitialSelection(initial) {
  if (!initial) {
    if (experience) experience.clearSelection();
    else applyState(overviewState(), 'clear');
    return;
  }
  if (initial.type === 'event') selectEvent(initial.id);
  else if (initial.type === 'room') selectRoom(initial.id, { interior: initial.interior });
  else if (initial.type === 'floor') selectFloor(initial.id);
  else if (initial.type === 'building') selectBuilding(initial.id);
}

/* ── selection wrappers (3D or 2D fallback) ───────────────────────────── */

function selectBuilding(buildingId, options = {}) {
  if (experience) return experience.selectBuilding(buildingId, options);
  const building = metadata?.getBuilding(buildingId);
  if (!building) return false;
  fallbackState = {
    ...fallbackState,
    buildingId,
    floorId: null,
    roomId: null,
    eventId: null,
    interior: false,
  };
  if (typeof options.explode === 'boolean') fallbackState.exploded = options.explode;
  applyState(fallbackViewState(), 'building');
  return true;
}

function selectFloor(floorId, options = {}) {
  if (experience) return experience.selectFloor(floorId, options);
  const floor = metadata?.getFloor(floorId);
  if (!floor) return false;
  fallbackState = {
    ...fallbackState,
    buildingId: floor.buildingId,
    floorId,
    roomId: null,
    eventId: null,
    interior: false,
  };
  applyState(fallbackViewState(), 'floor');
  return true;
}

function selectRoom(roomId, { interior = false, focus = true } = {}) {
  if (experience) return experience.selectRoom(roomId, { interior, focus });
  const room = metadata?.getRoom(roomId);
  if (!room) return false;
  if (interior) {
    toast('3D is offline. Showing the room details instead of the interior.', { duration: 3800 });
  }
  fallbackState = {
    ...fallbackState,
    buildingId: room.buildingId,
    floorId: room.floorId,
    roomId,
    eventId: null,
    interior: false,
  };
  applyState(fallbackViewState(), 'room');
  return true;
}

function selectEvent(eventId, options = {}) {
  if (experience) return experience.selectEvent(eventId, options);
  const event = metadata?.getEvent(eventId);
  if (!event) return false;
  const location = metadata.locateEvent(event);
  if (!location) return false;
  fallbackState = {
    ...fallbackState,
    buildingId: event.buildingId || null,
    floorId: event.floorId || null,
    roomId: event.roomId || null,
    eventId,
    interior: false,
  };
  applyState(fallbackViewState(), 'event');
  return true;
}

function clearSelection() {
  if (experience) experience.clearSelection();
  else {
    fallbackState = { ...fallbackState, buildingId: null, floorId: null, roomId: null, eventId: null, interior: false };
    applyState(overviewState(), 'clear');
  }
}

function toggleExploded(force = null) {
  if (!experience) {
    toast('Exploded floors need the 3D view. The 2D directory still has every level and room.', { duration: 3800 });
    audio.sfx('tick');
    return;
  }
  const next = typeof force === 'boolean' ? force : !(currentState?.exploded ?? fallbackState.exploded);
  if (next && currentState?.interior) {
    selectRoom(currentState.roomId, { interior: false });
  }
  experience.setExploded(next);
  if (next) {
    experience.frameExploded(currentState?.building?.id || null);
  } else if (currentState?.roomId) {
    selectRoom(currentState.roomId, { interior: false });
  } else if (currentState?.floorId) {
    selectFloor(currentState.floorId);
  } else if (currentState?.buildingId) {
    selectBuilding(currentState.buildingId);
  } else if (currentState?.eventId) {
    selectEvent(currentState.eventId);
  } else {
    experience.clearSelection();
  }
  audio.sfx('tick');
}

function resetExperience() {
  currentView = 'campus';
  setViewActive('campus');
  if (experience) experience.reset();
  else {
    fallbackState = { buildingId: null, floorId: null, roomId: null, eventId: null, interior: false, exploded: false };
    applyState(overviewState(), 'clear');
  }
  audio.sfx('tick');
}

/* ── UI state application ─────────────────────────────────────────────── */

function applyState(state, type = 'selection') {
  if (!state) state = overviewState();
  currentState = state;

  if (['building', 'floor', 'room', 'interior', 'event', 'clear'].includes(type)) {
    currentView = '';
    setViewActive(null);
  }
  if (type === 'view') currentView = currentView || 'campus';

  const building = state.building || null;
  const floor = state.floor || null;
  const room = state.room || null;
  const event = state.event || null;

  const code = event?.id?.toUpperCase()
    || room?.id?.toUpperCase()
    || floor?.id?.toUpperCase()
    || building?.id?.toUpperCase()
    || 'NONE';
  const codeEl = $('#x-panel-code');
  if (codeEl) codeEl.textContent = code;

  let status = 'CAMPUS OVERVIEW / READY';
  let camera = 'CAMERA / CAMPUS';
  if (event) {
    status = `SIGNAL PIN / ${event.label || event.id}`;
    camera = 'CAMERA / SIGNAL PIN';
  } else if (room) {
    status = state.interior ? `INTERIOR / ${room.name}` : `ROOM / ${room.name}`;
    camera = state.interior ? 'CAMERA / INTERIOR' : 'CAMERA / ROOM';
  } else if (floor) {
    status = `LEVEL / ${floor.name}`;
    camera = 'CAMERA / LEVEL';
  } else if (building) {
    status = `BLOCK / ${building.name}`;
    camera = `CAMERA / BLOCK ${building.short || ''}`;
  }
  if (type === 'view') camera = `CAMERA / ${String(currentView || 'campus').toUpperCase()}`;
  if (type === 'explode') camera = currentState.exploded ? 'CAMERA / EXPLODED FLOORS' : camera;
  if (stageOffline) {
    status = '3D OFFLINE / 2D DIRECTORY ACTIVE';
    camera = 'CAMERA / OFFLINE';
  }

  const statusEl = $('#x-status-text');
  if (statusEl) statusEl.textContent = status;
  const cameraEl = $('#x-camera-label');
  if (cameraEl) cameraEl.textContent = camera;

  const explodeBtn = $('#x-explode');
  if (explodeBtn) {
    const on = Boolean(state.exploded) && !stageOffline;
    explodeBtn.setAttribute('aria-pressed', String(on));
    explodeBtn.disabled = stageOffline;
    explodeBtn.setAttribute('aria-disabled', String(stageOffline));
    explodeBtn.textContent = stageOffline ? '3D OFFLINE' : on ? 'RESTORE FLOORS' : 'EXPLODE FLOORS';
  }

  renderFloors(building);
  renderRooms(building, floor);
  paintBuildingActive(building?.id || null);

  const panel = $('#x-panel-body');
  if (panel) panel.innerHTML = renderPanel(state, type);
  if (panel && stageOffline) {
    for (const btn of panel.querySelectorAll('[data-action="explode"]')) {
      btn.disabled = true;
      btn.setAttribute('aria-disabled', 'true');
    }
  }

  if (readyForUrl) syncUrl(state);
}

function syncUrl(state) {
  if (!state) return;
  const url = new URL(location.href);
  const params = new URLSearchParams();
  if (state.eventId) {
    params.set('pin', state.eventId);
  } else if (state.roomId) {
    params.set('room', state.roomId);
    if (state.interior) params.set('interior', '1');
  } else if (state.floorId) {
    params.set('floor', state.floorId);
    if (state.buildingId) params.set('building', state.buildingId);
  } else if (state.buildingId) {
    params.set('building', state.buildingId);
  }
  url.search = params.toString();
  const next = `${url.pathname}${url.search}${url.hash}`;
  const now = `${location.pathname}${location.search}${location.hash}`;
  if (next !== now) history.replaceState(null, '', next);
}

/* ── rail ─────────────────────────────────────────────────────────────── */

function updateCounts() {
  if (!metadata) return;
  const buildingCount = $('#x-building-count');
  if (buildingCount) buildingCount.textContent = String(metadata.stats.buildings).padStart(2, '0');
  const statusCenter = $('.x-status-center');
  if (statusCenter) {
    statusCenter.textContent = `${String(metadata.stats.buildings).padStart(2, '0')} BLOCKS / ${String(metadata.stats.floors).padStart(2, '0')} LEVELS / ${String(metadata.stats.rooms).padStart(2, '0')} ROOMS / ${String(metadata.stats.events).padStart(2, '0')} SIGNAL PINS`;
  }
}

function renderBuildingRail() {
  const root = $('#x-buildings');
  if (!root || !metadata) return;
  root.innerHTML = metadata.buildings.map((building) => {
    const rooms = metadata.roomsByBuilding.get(building.id) || [];
    return `
      <button class="x-building" type="button" data-building="${esc(building.id)}" aria-pressed="false">
        <b aria-hidden="true">${esc(building.short || '?')}</b>
        <span>
          <strong>${esc(shortName(building.name))}</strong>
          <small>${esc(String(building.kind || 'block').toUpperCase())} / ${building.floors.length} LEVELS / ${rooms.length} ROOMS</small>
        </span>
        <em aria-hidden="true">↗</em>
      </button>`;
  }).join('');
}

function paintBuildingActive(buildingId) {
  for (const button of $$('#x-buildings [data-building]')) {
    const active = button.dataset.building === buildingId;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  }
}

function renderFloors(building) {
  const root = $('#x-floors');
  const count = $('#x-floor-count');
  if (!root) return;
  if (!building) {
    if (count) count.textContent = '—';
    root.innerHTML = '<p class="x-empty mono">PICK A BLOCK TO LOAD LEVELS.</p>';
    return;
  }
  if (count) count.textContent = String(building.floors.length).padStart(2, '0');
  root.innerHTML = building.floors.map((floor) => {
    const active = currentState?.floorId === floor.id;
    return `
      <button class="x-floor${active ? ' is-active' : ''}" type="button" data-floor="${esc(floor.id)}" aria-pressed="${active}">
        <b>${esc(floor.short || String(floor.level || 0))}</b>
        <span>${esc(floor.name || `Level ${floor.level}`)}</span>
        <small>${String(roomCount(floor)).padStart(2, '0')} RM</small>
      </button>`;
  }).join('');
}

function renderRooms(building, floor) {
  const root = $('#x-rooms');
  const count = $('#x-room-count');
  if (!root) return;
  if (!building) {
    if (count) count.textContent = '—';
    root.innerHTML = '<p class="x-empty mono">PICK A LEVEL TO LIST ROOMS.</p>';
    return;
  }

  const rooms = floor
    ? [...(floor.rooms || [])]
    : [...(metadata.roomsByBuilding.get(building.id) || [])];
  if (count) count.textContent = String(rooms.length).padStart(2, '0');

  if (!rooms.length) {
    root.innerHTML = '<p class="x-empty mono">NO ROOMS IN THIS LEVEL.</p>';
    return;
  }

  root.innerHTML = rooms.map((room, index) => {
    const active = currentState?.roomId === room.id && !currentState?.eventId;
    const location = floor ? '' : ` / ${room._floor?.short || ''}`;
    return `
      <button class="x-room-btn${active ? ' is-active' : ''}" type="button" data-room="${esc(room.id)}" aria-pressed="${active}">
        <i>${String(index + 1).padStart(2, '0')}</i>
        <span>
          <strong>${esc(room.name)}</strong>
          <small>${esc(room.category || room.type || 'space')}${esc(location)}</small>
        </span>
      </button>`;
  }).join('');
}

/* ── directory ────────────────────────────────────────────────────────── */

function renderDirectory() {
  const root = $('#x-directory');
  if (!root || !metadata) return;

  const blocks = metadata.buildings.map((building) => `
    <section class="x-dir-block" aria-labelledby="dir-${esc(building.id)}">
      <header>
        <h3 id="dir-${esc(building.id)}">
          <button class="x-dir-building" type="button" data-dir-building="${esc(building.id)}" style="border:0;background:none;padding:0;text-align:left;font:inherit;color:inherit;cursor:pointer">
            ${esc(shortName(building.name))} ↗
          </button>
        </h3>
        <p class="mono">${esc(building.id)} / ${building.floors.length} LEVELS / ${(metadata.roomsByBuilding.get(building.id) || []).length} ROOMS</p>
      </header>
      ${building.floors.map((floor) => `
        <div class="x-dir-floor">
          <button type="button" data-dir-floor="${esc(floor.id)}">
            ${esc(floor.name)} <span>${String(roomCount(floor)).padStart(2, '0')} RM</span>
          </button>
          <div class="x-dir-rooms">
            ${(floor.rooms || []).map((room) => `
              <button type="button" data-dir-room="${esc(room.id)}">${esc(room.name)}</button>`).join('')}
          </div>
        </div>`).join('')}
    </section>`).join('');

  const pins = metadata.eventLocations.map((event) => {
    const track = metadata.tracks[event.track] || {};
    return `<button type="button" data-dir-event="${esc(event.id)}" style="--trigger:${esc(track.color || '#ff2f1f')}">✶ ${esc(event.label || event.id)}</button>`;
  }).join('');

  root.innerHTML = `${blocks}
    <section class="x-dir-events" aria-labelledby="x-dir-pins">
      <h3 id="x-dir-pins">SIGNAL PINS / UNVERIFIED ANCHORS</h3>
      <p class="mono">Provisional track anchors only. No event names, dates or venues are confirmed.</p>
      <div class="x-dir-events-list">${pins}</div>
    </section>`;
}

/* ── selection panel ──────────────────────────────────────────────────── */

function trackColor(event) {
  return metadata?.tracks?.[event?.track]?.color || 'var(--red)';
}

function renderPanel(state, type) {
  if (!metadata) {
    return `<div class="x-panel-overview"><p class="mono x-eyebrow">DATA OFFLINE</p><h2 class="display">THE MAP<br />IS MISSING.</h2><p>The campus metadata did not load. Reload the page to try again.</p><a class="btn acid small" href="explore.html">RELOAD</a></div>`;
  }
  if (state.event) return renderEventPanel(state.event, state);
  if (state.room) return renderRoomPanel(state.room, state, type);
  if (state.floor) return renderFloorPanel(state.floor);
  if (state.building) return renderBuildingPanel(state.building);
  return renderOverview(state);
}

function renderOverview(state) {
  const stats = metadata.stats;
  return `
    <div class="x-panel-overview">
      <p class="mono x-eyebrow">THE WHOLE THING / PROTOTYPE 01</p>
      <h2 class="display">THREE<br />BLOCKS.<br /><span class="acid">NO GUESSWORK.</span></h2>
      <p class="x-lede serif">A campus you can orbit, peel apart and step inside.</p>
      <p>This is Prototype 01: ${stats.rooms} rooms, ${stats.floors} levels and ${stats.events} signal pins. The architecture is temporary; the interaction system is the part meant to last.</p>
      <dl class="x-stats">
        <div><dt class="mono">BLOCKS</dt><dd>${String(stats.buildings).padStart(2, '0')}</dd></div>
        <div><dt class="mono">LEVELS</dt><dd>${String(stats.floors).padStart(2, '0')}</dd></div>
        <div><dt class="mono">ROOMS</dt><dd>${String(stats.rooms).padStart(2, '0')}</dd></div>
        <div><dt class="mono">PINS</dt><dd>${String(stats.events).padStart(2, '0')}</dd></div>
      </dl>
      <div class="x-panel-actions">
        <button class="btn acid small" type="button" data-action="open-directory">OPEN THE 2D DIRECTORY</button>
        <button class="btn ghost small" type="button" data-action="explode">${state.exploded ? 'RESTORE THE FLOORS' : 'EXPLODE THE FLOORS'}</button>
      </div>
      <div class="x-event-empty">
        <strong>WHAT IS REAL HERE?</strong>
        <p>The name, college, city, three track names and the infrastructure list. The building shapes, positions, floors and furniture are a clearly-labelled concept shell.</p>
      </div>
      <p class="x-panel-note mono">STABLE IDS: building → floor → room → event anchor<br />NO SURVEYED TSDC GEOMETRY IS USED.</p>
    </div>`;
}

function renderBuildingPanel(building) {
  const rooms = metadata.roomsByBuilding.get(building.id) || [];
  const events = metadata.getEventsForBuilding(building.id);
  const floors = building.floors.map((floor) => `
    <button type="button" data-action="focus-floor" data-floor="${esc(floor.id)}">
      <b>${esc(floor.short || String(floor.level))}</b>
      <span>${esc(floor.name)}</span>
      <small>${String(roomCount(floor)).padStart(2, '0')} RM</small>
    </button>`).join('');

  return `
    <p class="mono x-eyebrow">BLOCK / ${esc(building.id)}</p>
    <h2 class="display">${esc(shortName(building.name))}</h2>
    <div class="x-meta-row">
      <span class="x-chip red">${esc(building.kind || 'block')}</span>
      <span class="x-chip">${floors ? building.floors.length : 0} LEVELS</span>
      <span class="x-chip">${rooms.length} ROOMS</span>
      <span class="x-chip acid">TEMPORARY</span>
    </div>
    <p class="x-lede serif">${esc(building.label || 'A prototype block in the ENVISION campus shell.')}</p>
    <div class="x-detail-head"><span>STABLE ID</span><b>${esc(building.id)}</b></div>
    <p>Choose a level to open it, or select any room from the index. The shell lifts away when a level is focused.</p>
    <div class="x-floor-list">${floors}</div>
    ${events.length ? `
      <div class="x-related">
        <h3>SIGNAL PINS IN THIS BLOCK</h3>
        <div class="x-related-list">
          ${events.map((event) => `<button type="button" data-action="focus-event" data-event="${esc(event.id)}">✶ ${esc(event.label)} <span class="mono">/ UNVERIFIED</span></button>`).join('')}
        </div>
      </div>` : ''}
    <div class="x-panel-actions">
      <button class="btn acid small" type="button" data-action="explode">EXPLODE / RESTORE FLOORS</button>
      <button class="btn ghost small" type="button" data-action="open-directory">2D DIRECTORY</button>
    </div>
    <p class="x-panel-note mono">GEOMETRY: CONCEPT MASSING / NOT SURVEYED<br />REPLACEMENT SLOT: ${esc(building.shellModel || building.futureShellModel || 'reserved')}</p>`;
}

function renderFloorPanel(floor) {
  const building = floor._building;
  const rooms = floor.rooms || [];
  return `
    <p class="mono x-eyebrow">LEVEL / ${esc(floor.id)}</p>
    <h2 class="display">${esc(floor.name)}</h2>
    <div class="x-meta-row">
      <span class="x-chip red">${esc(building.short || '')} / ${esc(building.name)}</span>
      <span class="x-chip">${rooms.length} ROOMS</span>
      <span class="x-chip">${floor.terrace ? 'ROOF TERRACE' : `LEVEL ${esc(String(floor.level || 0))}`}</span>
    </div>
    <p class="x-lede serif">${floor.terrace ? 'Open-air prototype terrace with a pavilion and a stair head house.' : 'The exterior shell is peeled back to show the rooms on this level.'}</p>
    <div class="x-floor-list">
      ${rooms.map((room) => `
        <button type="button" data-action="focus-room" data-room="${esc(room.id)}">
          <b>${esc((room.category || 'RM').slice(0, 2).toUpperCase())}</b>
          <span>${esc(room.name)}</span>
          <small>${esc(room.type || 'space')}</small>
        </button>`).join('')}
    </div>
    <div class="x-panel-actions">
      <button class="btn ghost small" type="button" data-action="focus-building" data-building="${esc(building.id)}">← BACK TO ${esc(building.short || 'BLOCK')}</button>
      <button class="btn acid small" type="button" data-action="explode">EXPLODE / RESTORE FLOORS</button>
    </div>
    <p class="x-panel-note mono">LEVEL ID: ${esc(floor.id)}<br />CONCEPT PLAN — NOT A MEASURED TSDC FLOOR.</p>`;
}

function renderRoomPanel(room, state, type) {
  const building = room._building;
  const floor = room._floor;
  const event = metadata.getEventForRoom(room.id);
  const interior = Boolean(state.interior);

  return `
    <p class="mono x-eyebrow">${interior ? 'INTERIOR / CONCEPT DRESSING' : 'ROOM / STABLE ID'}</p>
    <h2 class="display">${esc(room.name)}</h2>
    <div class="x-meta-row">
      <span class="x-chip red">${esc(room.category || room.type || 'SPACE')}</span>
      <span class="x-chip">${esc(building.short || '')} / ${esc(floor.name)}</span>
      ${interior ? '<span class="x-chip ink">YOU ARE INSIDE</span>' : '<span class="x-chip acid">CONCEPT ROOM</span>'}
    </div>
    <p class="x-room-id">${esc(room.id)}</p>
    <p class="x-desc">${esc(room.description || 'No description has been supplied for this prototype room.')}</p>
    <div class="x-detail-head"><span>BUILDING / LEVEL</span><b>${esc(building.id)} / ${esc(floor.id)}</b></div>

    ${event ? `
      <div class="x-event-card" style="--track-color:${esc(trackColor(event))}">
        <p class="mono x-eyebrow">PROVISIONAL SIGNAL PIN</p>
        <h3>${esc(event.label || event.id)}</h3>
        <p>${esc(event.note || 'A provisional track anchor only. No confirmed event has been assigned.')}</p>
        <p class="mono">TRACK: ${esc(metadata.tracks[event.track]?.name || 'UNVERIFIED')} / STATUS: ${esc(event.status || 'unverified')}</p>
      </div>` : ''}

    <div class="x-room-actions">
      ${interior
        ? `<button class="btn ink small" type="button" data-action="exit" data-room="${esc(room.id)}"><span>EXIT THE INTERIOR</span><span aria-hidden="true">↑</span></button>
           <button class="btn ghost small" type="button" data-action="focus-room" data-room="${esc(room.id)}">VIEW FROM OUTSIDE</button>`
        : stageOffline
          ? `<button class="btn ghost small" type="button" disabled>3D OFFLINE / INTERIOR UNAVAILABLE</button>`
          : `<button class="btn acid small" type="button" data-action="enter" data-room="${esc(room.id)}"><span>ENTER THE INTERIOR</span><span aria-hidden="true">→</span></button>`}
      <button class="btn ghost small" type="button" data-action="focus-floor" data-floor="${esc(floor.id)}">← BACK TO ${esc(floor.name.toUpperCase())}</button>
    </div>

    <div class="x-plan-note">
      <p class="mono">${interior ? 'LIVE VIEW / PROCEDURAL INTERIOR' : 'SELECTION / FOCUSED ROOM'}</p>
      <p>${interior
        ? 'Walls, furniture, doors and lights are concept geometry. A future room scan can replace this layer through the interiorModel slot without moving this UI.'
        : stageOffline
          ? 'The 2D directory still shows this room, its stable ID and its signal pin. The interior remains available when WebGL is working.'
          : 'Click enter to move the camera through the room shell. The room keeps the same stable ID outside and inside.'}</p>
    </div>

    ${event ? `<div class="x-panel-actions"><button class="btn ghost small" type="button" data-action="focus-event" data-event="${esc(event.id)}">OPEN THE SIGNAL PIN ⟶</button></div>` : ''}

    <p class="x-panel-note mono">INTERIOR SLOT: ${esc(room.interiorModel || room.futureInteriorModel || 'reserved / not supplied')}<br />TEMPORARY FURNITURE — NOT A SURVEYED TSDC INTERIOR.</p>`;
}

function renderEventPanel(event, state) {
  const track = metadata.tracks[event.track] || {};
  const room = event.roomId ? metadata.getRoom(event.roomId) : null;
  const building = event.buildingId ? metadata.getBuilding(event.buildingId) : null;
  const floor = event.floorId ? metadata.getFloor(event.floorId) : null;
  const location = room
    ? `${building?.short || ''} / ${floor?.name || ''} / ${room.name}`
    : 'Outdoor prototype landmark';

  return `
    <p class="mono x-eyebrow">SIGNAL PIN / ${esc(String(event.kind || 'track').toUpperCase())}</p>
    <h2 class="display">${esc(event.label || event.id)}</h2>
    <div class="x-meta-row">
      <span class="x-chip" style="background:${esc(track.color || '#ff2f1f')};border-color:var(--ink);color:var(--ink)">${esc(track.name || 'UNVERIFIED TRACK')}</span>
      <span class="x-chip">${esc(event.status || 'UNVERIFIED')}</span>
      <span class="x-chip red">PROVISIONAL ANCHOR</span>
    </div>
    <div class="x-event-card" style="--track-color:${esc(track.color || '#ff2f1f')}">
      <p class="mono x-eyebrow">NO CONFIRMED EVENT</p>
      <h3>${esc(event.label || event.id)}</h3>
      <p>${esc(event.note || 'This is a provisional track anchor. No event name, date, venue or programme is confirmed.')}</p>
      <p class="mono">LOCATION: ${esc(location)}<br />PIN ID: ${esc(event.id)}</p>
    </div>
    <p>${event.kind === 'info'
      ? 'This kiosk marks where official registration and information will appear when TSDC releases it. No registration link exists yet.'
      : 'The pin marks a track’s prototype location inside the temporary campus shell. The official programme will replace this anchor when it exists.'}</p>
    <div class="x-room-actions">
      ${room ? `<button class="btn acid small" type="button" data-action="focus-room" data-room="${esc(room.id)}">FOCUS ${esc(room.name.toUpperCase())}</button>` : ''}
      ${building ? `<button class="btn ghost small" type="button" data-action="focus-building" data-building="${esc(building.id)}">← BACK TO ${esc(building.short || 'BLOCK')}</button>` : ''}
      <a class="btn ghost small" href="index.html#${event.track === 'info' ? 'programme' : 'frequencies'}">READ THE ${event.track === 'info' ? 'PROGRAMME' : 'TRACK'} STATUS</a>
    </div>
    <p class="x-panel-note mono">PIN STATUS: ${esc(event.status || 'unverified')} / ${esc(event.eventId || 'NO EVENT ID')}<br />A pin is not a schedule entry.</p>`;
}

/* ── page interaction wiring ──────────────────────────────────────────── */

function bindRail() {
  $('#x-buildings')?.addEventListener('click', (event) => {
    const button = event.target.closest('[data-building]');
    if (!button) return;
    selectBuilding(button.dataset.building, { explode: false });
    finalizeRailSelection();
  });
  $('#x-floors')?.addEventListener('click', (event) => {
    const button = event.target.closest('[data-floor]');
    if (!button) return;
    selectFloor(button.dataset.floor);
    finalizeRailSelection();
  });
  $('#x-rooms')?.addEventListener('click', (event) => {
    const button = event.target.closest('[data-room]');
    if (!button) return;
    selectRoom(button.dataset.room);
    finalizeRailSelection();
  });
}

function finalizeRailSelection() {
  audio.sfx('tick');
  if (isNarrow()) {
    window.setTimeout(() => {
      $('#x-panel')?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    }, 80);
  }
}

function bindPanel() {
  const panel = $('#x-panel-body');
  panel?.addEventListener('click', (event) => {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    const action = button.dataset.action;
    if (action === 'enter') {
      selectRoom(button.dataset.room, { interior: true });
      finalizeRailSelection();
    } else if (action === 'exit' || action === 'focus-room') {
      selectRoom(button.dataset.room, { interior: false });
      finalizeRailSelection();
    } else if (action === 'focus-floor') {
      selectFloor(button.dataset.floor);
      finalizeRailSelection();
    } else if (action === 'focus-building') {
      selectBuilding(button.dataset.building);
      finalizeRailSelection();
    } else if (action === 'focus-event') {
      selectEvent(button.dataset.event);
      audio.sfx('tick');
    } else if (action === 'explode') {
      toggleExploded();
    } else if (action === 'open-directory') {
      openDirectory();
    }
  });
}

function bindDirectory() {
  const root = $('#x-directory');
  root?.addEventListener('click', (event) => {
    const room = event.target.closest('[data-dir-room]');
    const floor = event.target.closest('[data-dir-floor]');
    const building = event.target.closest('[data-dir-building]');
    const pin = event.target.closest('[data-dir-event]');
    if (room) {
      closeDialogs();
      selectRoom(room.dataset.dirRoom);
      finalizeRailSelection();
    } else if (floor) {
      closeDialogs();
      selectFloor(floor.dataset.dirFloor);
      finalizeRailSelection();
    } else if (building) {
      closeDialogs();
      selectBuilding(building.dataset.dirBuilding);
      finalizeRailSelection();
    } else if (pin) {
      closeDialogs();
      selectEvent(pin.dataset.dirEvent);
      audio.sfx('tick');
    }
  });
}

function initViewButtons() {
  for (const button of $$('[data-view]')) {
    button.addEventListener('click', () => {
      const name = button.dataset.view;
      currentView = name;
      setViewActive(name);
      if (experience) experience.view(name);
      else {
        $('#x-camera-label').textContent = `CAMERA / ${name.toUpperCase()}`;
        toast('3D is offline. The 2D directory still shows every room and pin.', { duration: 3400 });
      }
      audio.sfx('tick');
    });
  }
}

function setViewActive(name) {
  for (const button of $$('[data-view]')) {
    button.classList.toggle('is-active', button.dataset.view === name);
  }
}

function initStatusControls() {
  $('#x-explode')?.addEventListener('click', () => toggleExploded());
  $('#x-reset')?.addEventListener('click', resetExperience);
}

function initMobileJumps() {
  $('#x-open-rail')?.addEventListener('click', () => {
    $('#x-rail')?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    $('#x-rail-close')?.focus({ preventScroll: true });
  });
  $('#x-open-panel')?.addEventListener('click', () => {
    $('#x-panel')?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    $('#x-panel-close')?.focus({ preventScroll: true });
  });
  $('#x-rail-close')?.addEventListener('click', () => {
    $('#x-stage')?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  });
  $('#x-panel-close')?.addEventListener('click', clearSelection);
}

/* ── dialogs ──────────────────────────────────────────────────────────── */

function openDialog(dialog) {
  if (!dialog) return;
  if (typeof dialog.showModal === 'function') {
    if (!dialog.open) dialog.showModal();
  } else {
    dialog.setAttribute('open', '');
  }
}

function closeDialogs() {
  for (const dialog of $$('dialog[open]')) {
    if (typeof dialog.close === 'function') dialog.close();
    else dialog.removeAttribute('open');
  }
}

function openDirectory() {
  const dialog = $('#x-directory-dialog');
  openDialog(dialog);
}

function initDialogs() {
  const directoryDialog = $('#x-directory-dialog');
  const directoryTrigger = $('#x-directory-trigger');

  for (const dialog of $$('dialog.x-dialog')) {
    dialog.addEventListener('click', (event) => {
      if (event.target === event.currentTarget) dialog.close?.();
    });
  }
  for (const button of $$('[data-close-dialog]')) {
    button.addEventListener('click', () => button.closest('dialog')?.close?.());
  }

  directoryTrigger?.addEventListener('click', openDirectory);
  $('#x-help')?.addEventListener('click', () => openDialog($('#x-help-dialog')));
  $('#x-error-directory')?.addEventListener('click', openDirectory);
  $('#x-error-retry')?.addEventListener('click', () => location.reload());

  bindDirectory();

  directoryDialog?.addEventListener('close', () => {
    directoryTrigger?.focus({ preventScroll: true });
  });
}

/* ── audio ────────────────────────────────────────────────────────────── */

function initSound() {
  const button = $('#x-sound');
  if (!button) return;

  const paint = () => {
    if (!audio.supported) {
      button.textContent = 'NO AUDIO';
      button.disabled = true;
      button.setAttribute('aria-pressed', 'false');
      return;
    }
    const on = ambientOn && !audio.isMuted;
    button.textContent = on ? 'SOUND: ON' : 'SOUND: OFF';
    button.setAttribute('aria-pressed', String(on));
    button.setAttribute('aria-label', on
      ? 'Ambient sound is on. Activate to mute.'
      : 'Ambient sound is off. Activate to start the explorer ambience.');
  };

  audio.subscribe(paint);
  button.addEventListener('click', () => {
    if (!audio.supported) return;
    audio.ensure();
    if (!ambientOn) {
      audio.setMuted(false);
      audio.startAmbient();
      ambientOn = true;
      audio.sfx('tick');
      toast('Explorer ambience on. The score is generated in your browser.', { duration: 3000 });
    } else {
      ambientOn = false;
      audio.stopAmbient();
      audio.setMuted(true);
      toast('Ambient sound muted.', { duration: 2200 });
    }
    paint();
  });

  window.addEventListener('pagehide', () => {
    ambientOn = false;
    audio.stopAmbient();
  }, { once: true });
  paint();
}

/* ── signal hunt ──────────────────────────────────────────────────────── */

function initSignalHunt() {
  const hunt = new SignalHunt({ audio, toast });
  hunt.init();
  hunt.onChange = () => {
    if (hunt.count >= hunt.total) {
      toast('ALL NINE SIGNALS FOUND. The campus is yours. ✶', { duration: 5200 });
    }
  };
}

/* ── keyboard + cursor ────────────────────────────────────────────────── */

function initKeyboard() {
  document.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
    const tag = event.target?.tagName?.toLowerCase();
    if (['input', 'textarea', 'select'].includes(tag)) return;
    if ($$('dialog[open]').length) return;

    const key = event.key.toLowerCase();
    if (event.key === 'Escape') {
      const signalPanel = $('#signal-panel');
      if (signalPanel && !signalPanel.hidden) return;
      event.preventDefault();
      clearSelection();
      return;
    }
    if (key === 'e') {
      event.preventDefault();
      toggleExploded();
    } else if (key === 'r') {
      event.preventDefault();
      resetExperience();
    } else if (key === 'c') {
      event.preventDefault();
      currentView = 'campus';
      setViewActive('campus');
      experience?.view('campus');
      if (!experience) toast('3D is offline. Use the 2D directory.', { duration: 2600 });
    } else if (key === 'a') {
      event.preventDefault();
      currentView = 'aerial';
      setViewActive('aerial');
      experience?.view('aerial');
    } else if (key === 'f') {
      event.preventDefault();
      currentView = 'front';
      setViewActive('front');
      experience?.view('front');
    } else if (key === 'd') {
      event.preventDefault();
      openDirectory();
    } else if (key === 'h' || event.key === '?') {
      event.preventDefault();
      openDialog($('#x-help-dialog'));
    }
  });
}

function initCursor() {
  const cursor = $('#cursor');
  if (!cursor || matchMedia('(pointer: coarse)').matches) return;
  let raf = 0;
  let x = 0;
  let y = 0;
  const paint = () => {
    raf = 0;
    cursor.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
  };
  window.addEventListener('pointermove', (event) => {
    x = event.clientX;
    y = event.clientY;
    cursor.classList.add('is-on');
    if (!raf) raf = requestAnimationFrame(paint);
    cursor.classList.toggle('is-hot', Boolean(event.target.closest('a, button, dialog, canvas')));
  }, { passive: true });
  document.addEventListener('pointerleave', () => cursor.classList.remove('is-on'));
}

/* ── loading / error states ───────────────────────────────────────────── */

function markReady() {
  const stage = $('#x-stage');
  const loading = $('#x-loading');
  const error = $('#x-error');
  if (stage) stage.classList.add('is-ready');
  if (error) error.hidden = true;
  if (loading) {
    window.setTimeout(() => {
      loading.hidden = true;
      loading.setAttribute('aria-hidden', 'true');
    }, reduced ? 0 : 520);
  }
  const statusbar = $('.x-statusbar');
  statusbar?.classList.add('is-live');
}

function showError(message = '3D / UNAVAILABLE', cause = null) {
  stageOffline = true;
  const stage = $('#x-stage');
  const loading = $('#x-loading');
  const errorPanel = $('#x-error');
  const code = $('#x-error-code');
  if (loading) {
    loading.hidden = true;
    loading.setAttribute('aria-hidden', 'true');
  }
  if (stage) {
    stage.classList.remove('is-ready');
    stage.classList.add('is-error');
  }
  if (errorPanel) errorPanel.hidden = false;
  if (code) code.textContent = String(message).toUpperCase();
  if (errorPanel) {
    const text = errorPanel.querySelector('.x-error-inner > p:not(.mono):not(.x-error-title)');
    if (text && cause?.message) {
      text.textContent = `The interactive prototype could not start: ${String(cause.message)} The complete 2D directory still works.`;
    }
  }
  $('.x-statusbar')?.classList.remove('is-live');
  const status = $('#x-status-text');
  if (status) status.textContent = '3D OFFLINE / 2D DIRECTORY ACTIVE';
}

/* ── start ────────────────────────────────────────────────────────────── */

setViewActive('campus');
boot();

// Close the mobile keyboard jump after the app is alive.
window.addEventListener('load', () => {
  if (metadata) document.body.classList.add('x-booted');
});
