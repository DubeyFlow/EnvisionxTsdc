/* =========================================================================
   ENVISION / CAMPUS EXPERIENCE
   Renderer, lights, stable-ID selection, camera transitions, event pins,
   projected labels and the optional real-model replacement slots.
   The interaction layer knows nothing about the procedural geometry.
   ========================================================================= */

import * as THREE from 'three';
import { ProceduralCampus } from './ProceduralCampus.js';
import { CameraRig } from './CameraRig.js';
import { ModelLoader } from './ModelLoader.js';

function webglAvailable() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

function shortBuildingName(name = '') {
  return String(name).replace(/^Block\s+[A-Z]\s*\/\s*/i, '');
}

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export class CampusExperience {
  constructor({
    container,
    labelLayer = null,
    metadata,
    reduced = false,
    onSelection = () => {},
    onModelStatus = () => {},
    onContextLost = () => {},
  }) {
    if (!container) throw new Error('A stage container is required.');
    if (!metadata) throw new Error('Campus metadata is required.');
    if (!webglAvailable()) throw new Error('WebGL is unavailable in this browser.');

    this.container = container;
    this.labelLayer = labelLayer;
    this.metadata = metadata;
    this.reduced = reduced;
    this.onSelection = onSelection;
    this.onModelStatus = onModelStatus;
    this.onContextLost = onContextLost;
    this.config = metadata.raw;

    this.disposed = false;
    this.running = true;
    this.visible = true;
    this.exploded = false;
    this.hovered = null;
    this._lastSelectionKey = '';
    this._interiorRequests = new Set();

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(this.config.background || '#12110f');
    this.scene.fog = new THREE.Fog(this.config.background || '#12110f', 190, 420);

    this.camera = new THREE.PerspectiveCamera(40, 1, 0.1, 900);
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.className = 'campus-canvas';
    this.renderer.domElement.setAttribute('aria-hidden', 'true');
    this.container.prepend(this.renderer.domElement);

    this.#buildLights();

    this.procedural = new ProceduralCampus({
      scene: this.scene,
      metadata: this.metadata,
      reduced: this.reduced,
    });

    this.rig = new CameraRig({
      camera: this.camera,
      domElement: this.renderer.domElement,
      config: this.config,
      reduced: this.reduced,
    });

    this.modelLoader = new ModelLoader({ onStatus: this.onModelStatus });

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.pointerDown = null;
    this.dragging = false;
    this._clock = new THREE.Clock();

    this.#buildTooltip();
    this.#buildLabels();
    this.#bindEvents();

    this._resizeObserver = new ResizeObserver(() => this.resize());
    this._resizeObserver.observe(this.container);
    this._visibility = new IntersectionObserver((entries) => {
      this.visible = entries.some((entry) => entry.isIntersecting);
    }, { threshold: 0.01 });
    this._visibility.observe(this.container);

    this._onVisibility = () => {
      this.running = !document.hidden;
      if (this.running) {
        this._clock.start();
        this.renderOnce();
      }
    };
    document.addEventListener('visibilitychange', this._onVisibility);

    this.resize();
    this.procedural.setSelection({});
    this.#emit('clear', false);
    this.#startLoop();
    this.#loadShellModels();
  }

  /* ── scene dressing ────────────────────────────────────────────────── */

  #buildLights() {
    const hemi = new THREE.HemisphereLight(0x94a7c6, 0x191410, 0.5);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight(0xffdfb0, 2.15);
    key.position.set(84, 112, 66);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = -125;
    key.shadow.camera.right = 125;
    key.shadow.camera.top = 125;
    key.shadow.camera.bottom = -125;
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 330;
    key.shadow.bias = -0.0008;
    this.scene.add(key);

    const rim = new THREE.DirectionalLight(0xff3a25, 0.65);
    rim.position.set(-96, 46, -88);
    this.scene.add(rim);

    const courtyard = new THREE.PointLight(0xe2ff00, 34, 82, 2);
    courtyard.position.set(0, 8, -4);
    this.scene.add(courtyard);

    const stage = new THREE.PointLight(0xff3a25, 32, 70, 2);
    stage.position.set(0, 7, 42);
    this.scene.add(stage);
  }

  #buildTooltip() {
    this.tooltip = document.createElement('div');
    this.tooltip.className = 'campus-tooltip';
    this.tooltip.setAttribute('aria-hidden', 'true');
    this.container.append(this.tooltip);
  }

  #buildLabels() {
    if (!this.labelLayer) return;
    this.labelLayer.innerHTML = '';
    this.labelLayer.classList.add('campus-label-layer');
    this.buildingLabels = new Map();
    this.eventLabels = new Map();

    for (const building of this.metadata.buildings) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'campus-label campus-label--building';
      button.innerHTML = `<b>${building.short || building.id.slice(-1).toUpperCase()}</b><span>${shortBuildingName(building.name)}</span><i aria-hidden="true">↗</i>`;
      button.setAttribute('aria-label', `Focus ${building.name}`);
      button.addEventListener('click', () => this.selectBuilding(building.id));
      this.labelLayer.append(button);
      this.buildingLabels.set(building.id, button);
    }

    for (const [id, pin] of this.procedural.eventMap) {
      const event = pin.event;
      const color = this.config.tracks?.[event.track]?.color || '#e2ff00';
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'campus-label campus-label--event';
      button.style.setProperty('--track-color', color);
      button.innerHTML = `<b aria-hidden="true">✶</b><span>${event.label || id}</span>`;
      button.setAttribute('aria-label', `Focus ${event.label || id} marker`);
      button.addEventListener('click', () => this.selectEvent(id));
      this.labelLayer.append(button);
      this.eventLabels.set(id, button);
    }
  }

  /* ── interaction ───────────────────────────────────────────────────── */

  #bindEvents() {
    const canvas = this.renderer.domElement;

    this._onPointerDown = (event) => {
      this.pointerDown = { x: event.clientX, y: event.clientY };
      this.dragging = false;
      this.container.classList.add('is-dragging');
    };

    this._onPointerMove = (event) => {
      if (this.pointerDown) {
        if (Math.hypot(event.clientX - this.pointerDown.x, event.clientY - this.pointerDown.y) > 6) {
          this.dragging = true;
        }
        return;
      }
      if (event.pointerType === 'touch') return;
      const hit = this.#pick(event);
      this.#setHover(hit, event);
    };

    this._onPointerUp = (event) => {
      const wasDrag = this.dragging
        || (this.pointerDown && Math.hypot(event.clientX - this.pointerDown.x, event.clientY - this.pointerDown.y) > 6);
      this.pointerDown = null;
      this.dragging = false;
      this.container.classList.remove('is-dragging');
      if (wasDrag) return;
      const hit = this.#pick(event);
      if (!hit) {
        this.clearSelection();
        return;
      }
      if (hit.type === 'event') this.selectEvent(hit.id);
      else if (hit.type === 'room') this.selectRoom(hit.id);
      else if (hit.type === 'building') this.selectBuilding(hit.id);
      else this.clearSelection();
    };

    this._onPointerLeave = () => {
      this.pointerDown = null;
      this.dragging = false;
      this.container.classList.remove('is-dragging');
      this.#setHover(null);
    };

    this._onDoubleClick = (event) => {
      const hit = this.#pick(event);
      if (hit?.type === 'room') this.selectRoom(hit.id, { interior: true });
    };

    this._onContextLost = (event) => {
      event.preventDefault();
      this.running = false;
      cancelAnimationFrame(this._raf);
      this.onContextLost();
    };

    canvas.addEventListener('pointerdown', this._onPointerDown);
    canvas.addEventListener('pointermove', this._onPointerMove);
    canvas.addEventListener('pointerup', this._onPointerUp);
    canvas.addEventListener('pointerleave', this._onPointerLeave);
    canvas.addEventListener('dblclick', this._onDoubleClick);
    canvas.addEventListener('webglcontextlost', this._onContextLost, false);
    this._canvas = canvas;
  }

  #pick(event) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    return this.procedural.raycast(this.raycaster);
  }

  #setHover(hit, event = null) {
    const id = hit && ['room', 'building', 'event'].includes(hit.type) ? hit.id : null;
    const key = hit ? `${hit.type}:${id}` : '';
    this.procedural.setHoveredRoom(hit?.type === 'room' ? id : null);
    this.hovered = key;
    this.container.classList.toggle('is-hovering', Boolean(key));

    if (!key || !event || !this.tooltip) {
      this.tooltip.classList.remove('is-on');
      return;
    }

    let label = '';
    if (hit.type === 'room') {
      const room = this.metadata.getRoom(hit.id);
      label = room ? `${room.name} / ${room.category}` : 'ROOM';
    } else if (hit.type === 'building') {
      const building = this.metadata.getBuilding(hit.id);
      label = building ? building.name : 'BLOCK';
    } else if (hit.type === 'event') {
      label = this.metadata.getEvent(hit.id)?.label || 'SIGNAL';
    }

    const rect = this.container.getBoundingClientRect();
    this.tooltip.textContent = `${label} / CLICK TO FOCUS`;
    this.tooltip.style.transform = `translate(${Math.min(rect.width - 24, event.clientX - rect.left + 16)}px, ${Math.max(18, event.clientY - rect.top - 18)}px)`;
    this.tooltip.classList.add('is-on');
  }

  setHoveredRoom(roomId) {
    this.procedural.setHoveredRoom(roomId);
  }

  /* ── stable-ID selection ───────────────────────────────────────────── */

  getState() {
    const selection = { ...this.procedural.selection };
    return {
      ...selection,
      building: this.metadata.getBuilding(selection.buildingId),
      floor: this.metadata.getFloor(selection.floorId),
      room: this.metadata.getRoom(selection.roomId),
      event: this.metadata.getEvent(selection.eventId),
      exploded: this.exploded,
    };
  }

  #emit(type, focus = true) {
    this.#updateLabels();
    this.onSelection({ type, focus, state: this.getState() });
    this.renderOnce();
  }

  selectBuilding(buildingId, { focus = true, explode = null } = {}) {
    const building = this.metadata.getBuilding(buildingId);
    if (!building) return false;
    if (typeof explode === 'boolean') this.setExploded(explode);
    this.procedural.setSelection({ buildingId });
    if (focus) this.rig.focusBuilding(building);
    this.#emit('building', focus);
    return true;
  }

  selectFloor(floorId, { focus = true } = {}) {
    const floor = this.metadata.getFloor(floorId);
    if (!floor) return false;
    const building = this.metadata.getBuilding(floor.buildingId);
    this.procedural.setSelection({ buildingId: building.id, floorId });
    if (focus) this.rig.focusFloor(building, floor);
    this.#emit('floor', focus);
    this.#loadFloorReplacement(floor);
    return true;
  }

  selectRoom(roomId, { interior = false, focus = true } = {}) {
    const room = this.metadata.getRoom(roomId);
    if (!room) return false;
    const building = room._building;
    const floor = room._floor;
    this.procedural.setSelection({
      buildingId: building.id,
      floorId: floor.id,
      roomId,
      interior,
    });
    if (focus) {
      if (interior) this.rig.enterRoom(room);
      else this.rig.focusRoom(room);
    }
    this.#emit(interior ? 'interior' : 'room', focus);
    if (interior) this.#loadRoomReplacement(room);
    return true;
  }

  selectEvent(eventId, { focus = true } = {}) {
    const event = this.metadata.getEvent(eventId);
    if (!event) return false;
    const location = this.metadata.locateEvent(event);
    if (!location) return false;
    const building = event.buildingId ? this.metadata.getBuilding(event.buildingId) : null;
    this.procedural.setSelection({
      buildingId: event.buildingId || null,
      floorId: event.floorId || null,
      roomId: event.roomId || null,
      eventId,
      interior: false,
    });
    if (focus) {
      const anchor = this.procedural.getEventAnchor(eventId);
      this.rig.focusEvent(anchor || location, building);
    }
    this.#emit('event', focus);
    return true;
  }

  clearSelection({ focus = true } = {}) {
    this.procedural.setSelection({});
    if (focus) this.rig.reset();
    this.#emit('clear', focus);
  }

  setExploded(value) {
    this.exploded = Boolean(value);
    this.procedural.setExploded(this.exploded);
    if (this.reduced) {
      this.procedural.explodeValue = this.exploded ? 1 : 0;
      this.procedural.update(0);
    }
    this.#emit('explode', false);
  }

  frameExploded(buildingId = null) {
    const building = buildingId ? this.metadata.getBuilding(buildingId) : null;
    this.rig.explodeView(building);
  }

  view(name) {
    this.rig.view(name);
    this.#emit('view', false);
  }

  reset() {
    this.setExploded(false);
    this.clearSelection();
  }

  /* ── optional real-model slots ─────────────────────────────────────── */

  async #loadShellModels() {
    for (const building of this.metadata.buildings) {
      const model = await this.modelLoader.loadBuildingShell(building);
      if (model && !this.disposed) {
        this.procedural.attachBuildingModel(building.id, model);
        this.#emit('model', false);
      }
    }
  }

  async #loadFloorReplacement(floor) {
    if (!floor.model) return;
    const model = await this.modelLoader.loadFloorModel(floor);
    if (model && !this.disposed) {
      this.procedural.attachFloorModel(floor.id, model);
      this.procedural.setSelection(this.procedural.selection);
      this.renderOnce();
    }
  }

  async #loadRoomReplacement(room) {
    if (!room.interiorModel || this._interiorRequests.has(room.id)) return;
    this._interiorRequests.add(room.id);
    const model = await this.modelLoader.loadRoomInterior(room);
    if (model && !this.disposed) {
      this.procedural.attachRoomInterior(room.id, model);
      this.procedural.setSelection(this.procedural.selection);
      this.renderOnce();
    }
  }

  async loadRoomInterior(roomId) {
    const room = this.metadata.getRoom(roomId);
    if (!room) return;
    await this.#loadRoomReplacement(room);
  }

  /* ── projected labels ──────────────────────────────────────────────── */

  #updateLabels() {
    if (!this.labelLayer) return;
    const rect = this.container.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const selection = this.procedural.selection;
    const showBuilding = !selection.interior;
    const showEvents = !selection.interior;
    const projected = new THREE.Vector3();
    const items = [];

    for (const [id, button] of this.buildingLabels) {
      const building = this.metadata.getBuilding(id);
      if (!building) continue;
      const anchor = this.procedural.getBuildingAnchor(id);
      if (!anchor) continue;
      projected.copy(anchor).project(this.camera);
      const onScreen = showBuilding
        && projected.z > -1 && projected.z < 1
        && projected.x > -1.08 && projected.x < 1.08
        && projected.y > -1.08 && projected.y < 1.08;
      button.classList.toggle('is-on', onScreen);
      button.classList.toggle('is-active', selection.buildingId === id && !selection.roomId);
      if (!onScreen) continue;
      items.push({
        button,
        x: (projected.x * 0.5 + 0.5) * rect.width,
        y: (-projected.y * 0.5 + 0.5) * rect.height,
        priority: 0,
      });
    }

    for (const [id, button] of this.eventLabels) {
      const anchor = this.procedural.getEventAnchor(id);
      if (!anchor) continue;
      projected.copy(anchor).project(this.camera);
      const onScreen = showEvents
        && projected.z > -1 && projected.z < 1
        && projected.x > -1.1 && projected.x < 1.1
        && projected.y > -1.1 && projected.y < 1.1;
      button.classList.toggle('is-on', onScreen);
      button.classList.toggle('is-active', selection.eventId === id);
      if (!onScreen) continue;
      items.push({
        button,
        x: (projected.x * 0.5 + 0.5) * rect.width,
        y: (-projected.y * 0.5 + 0.5) * rect.height,
        priority: 1,
      });
    }

    // Keep labels inside the stage and out of each other's way. The camera
    // can put two anchors on one pixel; the offset pass preserves both.
    const gap = 8;
    const edge = 10;
    const topSafe = rect.height < 500 ? 62 : 88;
    const bottomSafe = 58;
    const placed = [];
    const overlaps = (a, b) => a.x < b.x + b.w + gap
      && a.x + a.w + gap > b.x
      && a.y < b.y + b.h + gap
      && a.y + a.h + gap > b.y;

    items.sort((a, b) => a.priority - b.priority || a.y - b.y || a.x - b.x);

    for (const item of items) {
      const { button } = item;
      const w = button.offsetWidth || 120;
      const h = button.offsetHeight || 28;
      const minX = edge;
      const maxX = Math.max(edge, rect.width - edge - w);
      const minY = topSafe;
      const maxY = Math.max(topSafe, rect.height - bottomSafe - h);
      const baseX = clamp(item.x - w / 2, minX, maxX);
      const baseY = clamp(item.y - h - 6, minY, maxY);
      const step = h + gap + 2;
      const candidates = [
        [0, 0], [0, -step], [0, step], [0, -step * 2], [0, step * 2],
        [w * 0.55 + gap, 0], [-w * 0.55 - gap, 0],
        [w * 0.55 + gap, -step], [-w * 0.55 - gap, -step],
      ];

      let chosen = null;
      let fallback = null;
      for (const [dx, dy] of candidates) {
        const box = {
          x: clamp(baseX + dx, minX, maxX),
          y: clamp(baseY + dy, minY, maxY),
          w,
          h,
        };
        fallback = box;
        if (!placed.some((other) => overlaps(box, other))) {
          chosen = box;
          break;
        }
      }
      if (!chosen) chosen = fallback;
      placed.push(chosen);
      button.style.transform = `translate3d(${chosen.x + w / 2}px, ${chosen.y + h / 2}px, 0) translate(-50%, -50%)`;
    }
  }

  /* ── lifecycle ─────────────────────────────────────────────────────── */

  resize() {
    if (this.disposed) return;
    const rect = this.container.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    this.renderer.setSize(rect.width, rect.height, false);
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.rig.resize(rect.width, rect.height);
    this.renderOnce();
  }

  renderOnce() {
    if (this.disposed) return;
    this.renderer.render(this.scene, this.camera);
    this.#updateLabels();
  }

  #startLoop() {
    const animate = () => {
      if (this.disposed) return;
      this._raf = requestAnimationFrame(animate);
      if (!this.running || !this.visible) return;
      const dt = Math.min(0.05, this._clock.getDelta());
      this.rig.update(dt);
      this.procedural.update(dt);
      this.renderer.render(this.scene, this.camera);
      this.#updateLabels();
    };
    this._raf = requestAnimationFrame(animate);
  }

  focusEventById(eventId) {
    return this.selectEvent(eventId);
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.running = false;
    cancelAnimationFrame(this._raf);
    this._resizeObserver?.disconnect();
    this._visibility?.disconnect();
    document.removeEventListener('visibilitychange', this._onVisibility);
    if (this._canvas) {
      this._canvas.removeEventListener('pointerdown', this._onPointerDown);
      this._canvas.removeEventListener('pointermove', this._onPointerMove);
      this._canvas.removeEventListener('pointerup', this._onPointerUp);
      this._canvas.removeEventListener('pointerleave', this._onPointerLeave);
      this._canvas.removeEventListener('dblclick', this._onDoubleClick);
      this._canvas.removeEventListener('webglcontextlost', this._onContextLost);
    }
    this.rig?.dispose();
    this.procedural?.dispose();
    this.modelLoader?.dispose();
    this.renderer?.dispose();
    this.renderer?.domElement?.remove();
    this.tooltip?.remove();
    if (this.labelLayer) {
      this.labelLayer.innerHTML = '';
      this.labelLayer.classList.remove('campus-label-layer');
    }
  }
}

export default CampusExperience;
