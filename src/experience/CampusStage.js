import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { gsap } from 'gsap';
import { World } from '../journey/World.js';

const HOME_VIEW = { pos: [168, 122, 208], target: [0, 9, 0] };
const EXPLORE_VIEW = { pos: [150, 132, 192], target: [0, 9, 0] };
const BUILDING_VIEW = { pos: [92, 72, 118], target: [0, 11, 0] };

/**
 * A shared wrapper around the existing 3D world.
 * It never changes geometry: the hero and the explorer are two cameras on one campus.
 */
export class CampusStage {
  constructor({ container, labelHost, spec, campusSpec, eventSpec, mode = 'hero', reduced = false, onSelect, onReady }) {
    this.container = container;
    this.labelHost = labelHost;
    this.mode = mode;
    this.reduced = reduced;
    this.onSelect = onSelect;
    this.onReady = onReady;
    this.selected = null;
    this.labels = [];
    this.isTouch = matchMedia('(pointer: coarse)').matches;
    this._listeners = [];

    const probe = document.createElement('canvas');
    if (!(probe.getContext('webgl2') || probe.getContext('webgl'))) throw new Error('WEBGL_UNAVAILABLE');

    this.world = new World(container, spec, campusSpec, eventSpec);
    this.world.campus.setOpacity(1);
    this.world.setAtmosphere(mode === 'hero' ? 0.0022 : 0.0013, mode === 'hero' ? 0.16 : 0.04);
    this.world.building.explode = 0;
    this.world.building.focus = -1;

    if (mode === 'explorer') {
      this.world.building.addPins(spec.storyFocusFloor ?? 1, spec.sampleEventPins || []);
      this.world.building.setPinOpacity(0.92);
    }

    this.controls = new OrbitControls(this.world.camera, this.world.renderer.domElement);
    Object.assign(this.controls, {
      enableDamping: true,
      dampingFactor: 0.065,
      minDistance: mode === 'hero' ? 185 : 18,
      maxDistance: mode === 'hero' ? 470 : 520,
      minPolarAngle: 0.16,
      maxPolarAngle: Math.PI * 0.475,
      enablePan: mode === 'explorer',
      enableZoom: mode === 'explorer',
      autoRotate: false,
      autoRotateSpeed: 0.22,
    });

    if (mode === 'hero' && this.isTouch) {
      this.controls.enabled = false;
      this.world.renderer.domElement.style.touchAction = 'pan-y';
    }

    const view = mode === 'hero' ? HOME_VIEW : EXPLORE_VIEW;
    this.world.camera.position.fromArray(view.pos);
    this.controls.target.fromArray(view.target);
    this.controls.update();

    this.raycaster = new THREE.Raycaster();
    this.ndc = new THREE.Vector2();
    this.buildLabels();
    this.bindPointer();
    this.scheduleIdle(true);
    this.world.onFrame = (dt, time) => this.tick(dt, time);
    document.fonts?.ready.then(() => this.world.campus.redrawPortal());
    this.onReady?.(this);
  }

  tick(dt, time) {
    this.controls.update();
    this.updateLabels();
  }

  scheduleIdle(first = false) {
    clearTimeout(this.idleTimer);
    if (this.reduced || this.isTouch) return;
    this.controls.autoRotate = false;
    this.idleTimer = setTimeout(() => {
      if (!this.world.paused) this.controls.autoRotate = true;
    }, first ? 6000 : 10000);
  }

  pause() {
    this.world.paused = true;
  }

  resume() {
    this.world.paused = false;
    this.scheduleIdle();
  }

  flyTo(pos, target, duration = 1.35) {
    this.controls.autoRotate = false;
    const d = this.reduced ? 0.01 : duration;
    gsap.killTweensOf([this.world.camera.position, this.controls.target]);
    gsap.to(this.world.camera.position, { x: pos[0], y: pos[1], z: pos[2], duration: d, ease: 'power3.inOut' });
    gsap.to(this.controls.target, { x: target[0], y: target[1], z: target[2], duration: d, ease: 'power3.inOut', onComplete: () => this.scheduleIdle() });
  }

  overview(duration = 1.6) {
    this.collapseBuilding(false);
    const view = this.mode === 'hero' ? HOME_VIEW : EXPLORE_VIEW;
    this.flyTo(view.pos, view.target, duration);
    this.setSelected(null);
  }

  selectZone(id, { fly = true, notify = true } = {}) {
    const zone = this.world.campus.zones.find((z) => z.id === id);
    if (!zone) return;
    this.setSelected({ type: 'zone', id, zone });
    this.controls.autoRotate = false;
    if (fly) {
      const pos = [zone.x + 76, 66, zone.z + 98];
      this.flyTo(pos, [zone.x, 6, zone.z], 1.45);
    }
    if (notify) this.onSelect?.(this.selected);
  }

  selectBuilding({ fly = true, notify = true } = {}) {
    this.setSelected({ type: 'building' });
    if (fly) this.flyTo(BUILDING_VIEW.pos, BUILDING_VIEW.target, 1.45);
    if (notify) this.onSelect?.(this.selected);
  }

  selectFloor(index, { notify = true } = {}) {
    const b = this.world.building;
    const floor = b.floors[index];
    if (!floor) return;
    b.focus = index;
    b.explode = 0;
    gsap.to(b, { explode: 1, duration: this.reduced ? 0.01 : 1.05, ease: 'power3.inOut' });
    const y = index * b.H + index * b.gap + 0.45;
    this.flyTo([58, y + 37, 72], [0, y, 1], 1.3);
    this.setSelected({ type: 'floor', index, floor });
    if (notify) this.onSelect?.(this.selected);
  }

  collapseBuilding(fly = true) {
    const b = this.world.building;
    b.focus = -1;
    gsap.to(b, { explode: 0, duration: this.reduced ? 0.01 : 0.9, ease: 'power2.inOut' });
    b.setPinOpacity(0);
    this.world.campus.setOpacity(1);
    if (fly) this.flyTo(EXPLORE_VIEW.pos, EXPLORE_VIEW.target, 1.2);
  }

  selectPortal({ notify = true } = {}) {
    this.setSelected({ type: 'portal' });
    if (notify) this.onSelect?.(this.selected);
  }

  selectPerson(npc) {
    this.world.people.talkTo(npc);
    this.setSelected({ type: 'person', npc });
    this.controls.autoRotate = false;
    this.onSelect?.(this.selected);
  }

  meetPeople() {
    const g = this.world.people.npcs.find((n) => n.mode === 'stand' && !n.zone) || { x: 0, z: 46 };
    this.world.people.talkTo(null);
    this.setSelected(null);
    this.flyTo([g.x + 2, 2.4, g.z + 10], [g.x, 1.35, g.z], 1.65);
  }

  setSelected(selected) {
    this.selected = selected;
    this.labelHost?.querySelectorAll('[data-label]').forEach((el) => el.classList.remove('is-selected'));
    if (selected?.type === 'zone') this.labelHost?.querySelector(`[data-label="zone-${selected.id}"]`)?.classList.add('is-selected');
    if (selected?.type === 'building') this.labelHost?.querySelector('[data-label="building"]')?.classList.add('is-selected');
    if (selected?.type === 'floor') this.labelHost?.querySelector(`[data-label="floor-${selected.index}"]`)?.classList.add('is-selected');
  }

  buildLabels() {
    const host = this.labelHost;
    if (!host) return;
    host.innerHTML = '';
    this.labels = [];
    const add = (html, label, kind, data) => {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = `map-label map-label--${kind}`;
      el.dataset.label = label;
      el.innerHTML = html;
      el.addEventListener('click', (event) => {
        event.stopPropagation();
        if (kind === 'zone') this.selectZone(data.id);
        else if (kind === 'building') this.selectBuilding();
        else if (kind === 'floor') this.selectFloor(data.index);
      });
      host.appendChild(el);
      this.labels.push({ el, kind, data, pos: new THREE.Vector3() });
    };

    this.world.campus.zones.forEach((z, i) => {
      add(
        `<span class="ml-index">0${i + 1}</span><span class="ml-dot" style="--c:${z.color}"></span><span class="ml-copy"><strong>${z.name}</strong><em>Concept zone</em></span>`,
        `zone-${z.id}`, 'zone', z
      );
    });

    add(
      '<span class="ml-index">A</span><span class="ml-dot ml-dot--amber"></span><span class="ml-copy"><strong>Main building</strong><em>3 concept levels</em></span>',
      'building', 'building', null
    );

    if (this.mode !== 'explorer') return;
    this.world.building.floors.forEach((floor, i) => {
      add(
        `<span class="ml-index">${i === 0 ? 'G' : i}</span><span class="ml-copy"><strong>${floor.data.name}</strong><em>Plan pending</em></span>`,
        `floor-${i}`, 'floor', { index: i, floor }
      );
    });
    for (const floor of this.world.building.floors) {
      for (const pin of floor.pins) {
        add(
          `<span class="ml-dot ml-dot--amber"></span><span class="ml-copy"><strong>${pin.userData.label}</strong><em>Sample venue</em></span>`,
          `pin-${floor.index}-${pin.userData.label}`, 'pin', { pin, floor }
        );
      }
    }
  }

  updateLabels() {
    if (!this.labelHost) return;
    const w = this.container.clientWidth || innerWidth;
    const h = this.container.clientHeight || innerHeight;
    const cam = this.world.camera;
    const b = this.world.building;
    const exploded = b.explode > 0.25;

    for (const L of this.labels) {
      let visible = true;
      if (L.kind === 'zone') {
        L.pos.set(L.data.x, 25, L.data.z);
        visible = this.world.campus.markers.visible;
      } else if (L.kind === 'building') {
        L.pos.set(0, b.H * b.floors.length + 7, 0);
        visible = !exploded;
      } else if (L.kind === 'floor') {
        L.pos.set(b.W / 2 + 2.2, b.floorY(L.data.index) + 1.2, b.D / 2);
        visible = exploded && (b.focus < 0 || b.focus === L.data.index);
      } else if (L.kind === 'pin') {
        L.data.pin.getWorldPosition(L.pos);
        L.pos.y += 4.6;
        visible = exploded && L.data.pin.userData.mat.opacity > 0.1 && (b.focus < 0 || b.focus === L.data.floor.index);
      }
      const p = L.pos.clone().project(cam);
      const off = p.z > 1 || p.x < -1.14 || p.x > 1.14 || p.y < -1.14 || p.y > 1.14;
      L.el.classList.toggle('is-hidden', !visible || off);
      if (off) continue;
      L.el.style.transform = `translate(${(p.x * 0.5 + 0.5) * w}px, ${(-p.y * 0.5 + 0.5) * h}px)`;
    }
  }

  bindPointer() {
    const canvas = this.world.renderer.domElement;
    let down = null;
    const onDown = (e) => { down = { x: e.clientX, y: e.clientY }; };
    const onUp = (e) => {
      if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 7) return;
      const rect = canvas.getBoundingClientRect();
      this.ndc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
      this.raycaster.setFromCamera(this.ndc, this.world.camera);
      const buildingHit = this.raycaster.intersectObjects(this.world.building.pickables, false)[0];
      const campusHit = this.raycaster.intersectObjects(this.world.campus.pickables, false)[0];
      const npc = this.mode === 'explorer' ? this.world.people.pick(this.raycaster) : null;
      const other = Math.min(buildingHit ? buildingHit.distance : Infinity, campusHit ? campusHit.distance : Infinity);
      const nearNpc = npc && this.world.people.lastDist < other;

      if (nearNpc) return this.selectPerson(npc);
      if (buildingHit) {
        if (this.world.building.explode > 0.25) this.selectFloor(buildingHit.object.userData.floorIndex);
        else this.selectBuilding();
        return;
      }
      if (campusHit?.object.userData.zoneId) return this.selectZone(campusHit.object.userData.zoneId);
      if (campusHit?.object.userData.portal) return this.selectPortal();
      this.setSelected(null);
      this.onSelect?.(null);
    };
    const onMove = (e) => {
      if (this.isTouch) return;
      const rect = canvas.getBoundingClientRect();
      this.ndc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
      this.raycaster.setFromCamera(this.ndc, this.world.camera);
      const near = this.raycaster.intersectObjects(this.world.campus.pickables, false)[0]
        || this.raycaster.intersectObjects(this.world.building.pickables, false)[0];
      const npc = this.mode === 'explorer' ? this.world.people.pick(this.raycaster) : null;
      const nearNpc = npc && (!near || this.world.people.lastDist < near.distance);
      if (this.mode === 'explorer') this.world.people.setHover(nearNpc ? npc : null);
      canvas.style.cursor = nearNpc || near ? 'pointer' : 'grab';
    };
    const onLeave = () => {
      canvas.style.cursor = 'grab';
      if (this.mode === 'explorer') this.world.people.setHover(null);
    };
    const onStart = () => { this.controls.autoRotate = false; clearTimeout(this.idleTimer); };
    const onEnd = () => this.scheduleIdle();

    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerleave', onLeave);
    this.controls.addEventListener('start', onStart);
    this.controls.addEventListener('end', onEnd);
    this._listeners.push(() => {
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerleave', onLeave);
    });
  }

  dispose() {
    clearTimeout(this.idleTimer);
    this._listeners.forEach((off) => off());
    this.controls.dispose();
    this.world.renderer.dispose();
  }
}
