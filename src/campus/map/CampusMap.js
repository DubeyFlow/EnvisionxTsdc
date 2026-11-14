import { esc, mediaUrl, link } from '../../city/content/Html.js';
import { indexCampus, resolveCampusRoute, searchCampus, campusMarkers, verifiedFloor, hotspotBounds } from './CampusData.js';
import { campusHash } from './CampusLinks.js';
import { MapViewport } from './MapViewport.js';
import { decodeLocalPlan } from './LocalPlanImage.js';

function shapeMarkup(shape, width, height, className = '') {
  if (shape.type === 'polygon') return `<polygon class="${className}" points="${shape.points.map(p => `${p[0] * width},${p[1] * height}`).join(' ')}"/>`;
  return `<rect class="${className}" x="${shape.x * width}" y="${shape.y * height}" width="${shape.width * width}" height="${shape.height * height}"/>`;
}

export class CampusMap {
  constructor(root, data, programme = {}, { signal, route = {}, onRoute = () => {}, decodeImage = decodeLocalPlan, requestModel = null } = {}) {
    this.root = root; this.index = indexCampus(data); this.markers = campusMarkers(this.index, programme);
    this.abort = new AbortController(); this.decodeImage = decodeImage; this.onRoute = onRoute; this.requestModel = requestModel;
    this.selection = null; this.preview = null; this.uploadVersion = 0; this.disposed = false;
    const ownSignal = this.abort.signal; this.parentSignal = signal; this.onAbort = () => this.dispose();
    signal?.addEventListener('abort', this.onAbort, { once: true });
    root.innerHTML = `<section class="campus-map"><div class="cm-heading" data-reveal><p class="eyebrow">04 / THE SURVEY STUDIO</p><p class="store-lede">Find a room.<br>Understand the place.</p><p>The ENVISION district is fictional. This separate campus viewer uses only the plan and room data identified below.</p></div><p class="cm-accuracy" data-plan-accuracy></p>
      <div class="cm-controls"><label>Building<select id="plan-building">${data.buildings.map(b => `<option value="${esc(b.id)}">${esc(b.name)}</option>`).join('')}</select></label><label>Floor<select id="plan-floor"></select></label><label class="cm-search">Search all floors<input id="plan-search" type="search" placeholder="Room, department or event" autocomplete="off"></label><button data-clear-search>Clear search</button></div>
      <div class="cm-workspace"><section class="cm-map-column"><div class="cm-toolbar"><button id="zoom-out" aria-label="Zoom campus plan out">−</button><output data-plan-zoom aria-label="Zoom relative to fitted plan">100%</output><button id="zoom-in" aria-label="Zoom campus plan in">+</button><button id="zoom-fit">Fit plan</button><button data-reset-plan>Reset view</button><label><input type="checkbox" data-show-markers checked> Venue markers</label></div>
      <div class="cm-viewport" data-map-viewport tabindex="0" role="region" aria-label="Interactive floor plan" aria-describedby="map-gesture-help"><div class="cm-stage" data-map-stage><svg id="floor-plan" xmlns="http://www.w3.org/2000/svg" aria-label="Floor plan and room hotspots"></svg></div></div><p id="map-gesture-help" class="source-line">Drag to pan · wheel or pinch to zoom · keyboard: arrows, + / −, Home to fit · choose a room on the plan or in the directory.</p><p class="cm-plan-caption" data-plan-caption></p><div class="cm-share-floor"><button data-copy-floor>Copy floor link</button><input data-floor-url readonly hidden aria-label="Direct floor link"></div><p class="cm-status" data-map-status role="status"></p>
      <details class="cm-image-tools"><summary>Preview a floor image</summary><p>A device-local preview only. Existing hotspots are hidden because they have not been aligned to your image. Nothing is uploaded or saved.</p><label>PNG, JPEG or WebP, up to 15 MB<input type="file" data-plan-upload accept="image/png,image/jpeg,image/webp"></label><button data-clear-preview hidden>Restore configured plan</button></details></section>
      <aside class="cm-directory"><h2>Room directory</h2><p data-room-count class="source-line" role="status"></p><div id="plan-rooms"></div><section id="room-detail" aria-live="polite"></section></aside></div></section>`;
    this.ui = Object.fromEntries(Object.entries({ building:'#plan-building', floor:'#plan-floor', search:'#plan-search', svg:'#floor-plan', stage:'[data-map-stage]', viewport:'[data-map-viewport]', rooms:'#plan-rooms', detail:'#room-detail', status:'[data-map-status]', accuracy:'[data-plan-accuracy]', caption:'[data-plan-caption]', upload:'[data-plan-upload]', clearPreview:'[data-clear-preview]', markers:'[data-show-markers]' }).map(([key, selector]) => [key, root.querySelector(selector)]));
    this.viewport = new MapViewport(this.ui.viewport, this.ui.stage, { signal: ownSignal, onChange: pose => { root.querySelector('[data-plan-zoom]').textContent = `${Math.round(pose.zoom * 100)}%`; } });
    const options = { signal: ownSignal };
    this.ui.building.addEventListener('change', () => this.navigate({ buildingId: this.ui.building.value }), options);
    this.ui.floor.addEventListener('change', () => this.navigate({ floorId: this.ui.floor.value }), options);
    this.ui.search.addEventListener('input', () => { this.drawDirectory(); this.highlight(); }, options);
    this.ui.markers.addEventListener('change', () => this.drawPlan({ fit: false }), options);
    this.ui.upload.addEventListener('change', () => this.upload(this.ui.upload.files?.[0]), options);
    root.addEventListener('click', event => {
      const room = event.target.closest('[data-campus-room]'); if (room) this.selectRoom(room);
      if (event.target.closest('#zoom-in')) this.viewport.zoom(1.35);
      if (event.target.closest('#zoom-out')) this.viewport.zoom(1 / 1.35);
      if (event.target.closest('#zoom-fit')) this.viewport.fit();
      if (event.target.closest('[data-reset-plan]')) { this.ui.search.value = ''; this.ui.markers.checked = true; this.navigate({ floorId: this.selection.floorId }); this.viewport.fit(); }
      if (event.target.closest('[data-clear-search]')) { this.ui.search.value = ''; this.drawDirectory(); this.highlight(); this.ui.search.focus(); }
      if (event.target.closest('[data-clear-preview]')) { this.clearPreview(); this.drawPlan(); this.ui.status.textContent = 'Configured plan restored. Local preview released.'; }
      if (event.target.closest('[data-copy-room]')) void this.copyLink();
      if (event.target.closest('[data-copy-floor]')) void this.copyLink(true);
      if (event.target.closest('[data-open-room-model]') && this.requestModel && this.selection.roomId) void this.openModel();
    }, options);
    root.addEventListener('keydown', event => { const room = event.target.closest('[data-campus-room]'); if (room && ['Enter',' '].includes(event.key)) { event.preventDefault(); this.selectRoom(room); } }, options);
    root.addEventListener('error', event => { if (event.target.matches?.('[data-plan-image]')) { event.target.style.display = 'none'; this.ui.status.textContent = 'The floor image could not load. The directory and supplied hotspots remain usable without it.'; } }, { ...options, capture: true });
    this.navigate(route, { focusRoom: true });
    if (programme._unavailable && !this.selection.warning) this.ui.status.textContent = 'Event information could not load. Floor plans and room navigation remain usable.';
    if (signal?.aborted) this.dispose();
  }
  get current() { return this.index.floors.get(this.selection.floorId); }
  clearPreview() {
    this.uploadVersion++; this.uploadAbort?.abort(); this.preview?.dispose(); this.preview = null;
    this.ui.upload.value = ''; this.ui.clearPreview.hidden = true;
  }
  navigate(route = {}, { write = true, focusRoom = false } = {}) {
    if (this.disposed) return;
    const previousFloor = this.selection?.floorId, hadPreview = !!this.preview;
    this.clearPreview(); this.selection = resolveCampusRoute(this.index, route);
    const { floor, building } = this.current; this.ui.building.value = building.id;
    this.ui.floor.innerHTML = building.floors.map(f => `<option value="${esc(f.id)}">${esc(f.name)}${verifiedFloor(f) ? '' : ' · demo / unverified'}</option>`).join(''); this.ui.floor.value = floor.id;
    this.drawPlan({ fit: previousFloor !== floor.id || hadPreview }); this.drawDirectory(); this.highlight(); this.drawRoom(); this.ui.status.textContent = this.selection.warning;
    if (focusRoom && this.selection.roomId) this.viewport.focus(this.index.rooms.get(this.selection.roomId).bounds);
    if (write) this.onRoute({ ...this.selection });
  }
  selectRoom(element) {
    const id = element.dataset.campusRoom, fromPlan = !!element.closest('svg');
    this.navigate({ roomId: id }, { focusRoom: true });
    const selector = `${fromPlan ? '.cm-hotspot' : 'button'}[data-campus-room="${CSS.escape(id)}"]`;
    (fromPlan ? this.ui.svg : this.ui.rooms).querySelector(selector)?.focus({ preventScroll: true });
  }
  drawPlan({ fit = true } = {}) {
    const { floor, building } = this.current, image = this.preview || floor.image, width = image.width, height = image.height;
    const source = this.preview?.url || mediaUrl(floor.image.src), demo = !verifiedFloor(floor), fontSize = Math.max(10, width / 70);
    this.ui.stage.style.width = width + 'px'; this.ui.stage.style.height = height + 'px';
    this.ui.svg.setAttribute('viewBox', `0 0 ${width} ${height}`); this.ui.svg.style.setProperty('--plan-label-size', fontSize + 'px');
    const rooms = this.preview ? [] : floor.rooms || [];
    const markers = this.preview || !this.ui.markers.checked ? [] : this.markers.filter(m => rooms.some(r => r.id === m.roomId));
    this.ui.svg.innerHTML = `<rect class="cm-plan-paper" width="${width}" height="${height}"/>${source ? `<image data-plan-image href="${esc(source)}" x="0" y="0" width="${width}" height="${height}" preserveAspectRatio="none"/>` : `<g aria-hidden="true">${(floor.areas || []).map(a => shapeMarkup(a.hotspot, width, height, `cm-area cm-area-${a.kind === 'courtyard' ? 'courtyard' : 'corridor'}`)).join('')}</g>`}
      ${rooms.map(room => { const b = hotspotBounds(room.hotspot), label = room.name; return `<g class="cm-hotspot" data-campus-room="${esc(room.id)}" role="button" tabindex="0" aria-label="${esc(label)}${demo ? ', demonstration room' : ''}">${shapeMarkup(room.hotspot, width, height)}<text x="${(b.x + b.width / 2) * width}" y="${(b.y + b.height / 2) * height}" text-anchor="middle" dominant-baseline="middle">${esc(label)}</text></g>`; }).join('')}
      ${markers.map(m => { const b = this.index.rooms.get(m.roomId).bounds; return `<g class="cm-marker ${m.kind === 'demonstration' ? 'is-demo' : ''}" data-campus-room="${esc(m.roomId)}" role="button" tabindex="0" aria-label="${esc(m.title)}${m.kind === 'demonstration' ? ', demonstration only' : ''}"><circle cx="${(b.x + b.width * .8) * width}" cy="${(b.y + b.height * .22) * height}" r="${fontSize * .8}"/><text x="${(b.x + b.width * .8) * width}" y="${(b.y + b.height * .22) * height}" text-anchor="middle" dominant-baseline="middle">${m.kind === 'demonstration' ? 'D' : 'E'}</text></g>`; }).join('')}`;
    this.ui.accuracy.textContent = this.preview ? 'LOCAL PREVIEW / UNVERIFIED — this image has not been aligned or approved. All room hotspots and venue markers are hidden.' : demo ? this.index.data.disclaimer || 'DEMONSTRATION ONLY — not actual TSDC floor plans or verified room locations.' : 'VERIFIED FLOOR IMAGE — room positions are supplied by the approved floor data. The fictional ENVISION city is separate.';
    this.ui.caption.textContent = `${building.name} / ${floor.name} · ${this.preview ? this.preview.name + ' · local preview' : demo ? 'Demonstration / unverified layout' : 'Approved floor image'}${!source && !this.preview ? ' · schematic, no floor image supplied' : ''}. ${markers.some(m => m.kind === 'demonstration') ? 'D = demonstration venue marker, not a confirmed event.' : ''}`;
    const floorLink = this.root.querySelector('[data-floor-url]'); floorLink.value = new URL(campusHash({ buildingId: building.id, floorId: floor.id }), location.href).href; floorLink.hidden = true;
    if (fit) this.viewport.setImage(width, height); this.highlight();
  }
  drawDirectory() {
    const query = this.ui.search.value.trim();
    const results = query ? searchCampus(this.index, query, this.markers) : [...this.index.rooms.values()].filter(r => r.floor.id === this.selection.floorId);
    this.root.querySelector('[data-room-count]').textContent = `${results.length} ${query ? 'matches across all floors' : 'rooms on this floor'}`;
    this.ui.rooms.innerHTML = results.length ? results.slice(0, 100).map(({ room, floor, building }) => `<button data-campus-room="${esc(room.id)}" aria-pressed="${room.id === this.selection.roomId}"><strong>${esc(room.name)}</strong><small>${esc(building.name)} / ${esc(floor.name)}${verifiedFloor(floor) ? '' : ' · demonstration'}</small><small>${esc(room.department || 'No department supplied')}</small></button>`).join('') : '<p>No rooms match. Try a room name, department or linked event, or clear the search.</p>';
  }
  highlight() {
    const matching = new Set(this.ui.search.value.trim() ? searchCampus(this.index, this.ui.search.value, this.markers).map(e => e.room.id) : []);
    this.root.querySelectorAll('[data-campus-room]').forEach(element => {
      const selected = element.dataset.campusRoom === this.selection.roomId;
      element.classList.toggle('is-selected', selected); element.classList.toggle('is-match', matching.has(element.dataset.campusRoom));
      if (element.tagName === 'BUTTON') element.setAttribute('aria-pressed', String(selected));
    });
  }
  drawRoom() {
    const entry = this.index.rooms.get(this.selection.roomId);
    if (!entry) { this.ui.detail.innerHTML = '<h2>Room information</h2><p>Choose a room on the plan or in the directory. Search also finds departments and linked events on other floors.</p>'; return; }
    const { room, floor, building } = entry, markers = this.markers.filter(m => m.roomId === room.id);
    const url = new URL(campusHash({ buildingId: building.id, floorId: floor.id, roomId: room.id }), location.href).href;
    this.ui.detail.innerHTML = `<p class="eyebrow">${verifiedFloor(floor) ? 'APPROVED ROOM DATA' : 'DEMONSTRATION ROOM / NOT VERIFIED'}</p><h2>${esc(room.name)}</h2><p>${esc(room.description || 'Room information has not been supplied.')}</p><dl><div><dt>Building / floor</dt><dd>${esc(building.name)} / ${esc(floor.name)}</dd></div><div><dt>${verifiedFloor(floor) ? 'Department / group' : 'Demonstration group'}</dt><dd>${esc(room.department || 'Not supplied')}</dd></div><div><dt>Room ID</dt><dd>${esc(room.id)}</dd></div></dl>${markers.length ? `<h3>Venue markers</h3><ul>${markers.map(m => `<li><strong>${esc(m.title)}</strong><p>${m.kind === 'demonstration' ? 'Demonstration only. No official event is assigned.' : link(m.sourceUrl, 'Verified event source')}</p></li>`).join('')}</ul>` : '<p>No confirmed event venue is assigned to this room.</p>'}
      <label class="cm-room-link">Direct room link<input data-room-url readonly value="${esc(url)}"></label><button data-copy-room>Copy room link</button><p class="source-line">${verifiedFloor(floor) ? link(floor.sourceUrl, 'Approved plan source') : 'This link identifies a demonstration location; it does not verify its accuracy.'}</p>
      ${room.model?.src && room.model.status === 'verified' && room.model.alignment === 'verified' && this.requestModel ? '<button data-open-room-model>Open supplied 3D room ↗</button>' : '<p class="source-line">No verified 3D room model is available. The 2D map remains usable.</p>'}`;
  }
  async copyLink(floorOnly = false) {
    const input = floorOnly ? this.root.querySelector('[data-floor-url]') : this.ui.detail.querySelector('[data-room-url]'); if (!input) return;
    try { if (!globalThis.navigator?.clipboard?.writeText) throw Error(); await navigator.clipboard.writeText(input.value); if (!this.disposed) this.ui.status.textContent = floorOnly ? 'Floor link copied.' : 'Room link copied.'; }
    catch { if (!this.disposed) { input.hidden = false; input.focus(); input.select(); this.ui.status.textContent = 'Link selected. Use your device’s Copy command.'; } }
  }
  async openModel() {
    this.ui.status.textContent = 'Opening the supplied room model…';
    try { await this.requestModel(this.selection.roomId, { signal: this.abort.signal }); if (!this.disposed) this.ui.status.textContent = '3D view requested. The 2D map is preserved.'; }
    catch { if (!this.disposed) this.ui.status.textContent = 'The optional 3D view is unavailable. You can continue using the 2D plan.'; }
  }
  async upload(file) {
    if (!file || this.disposed) return;
    this.clearPreview(); const token = ++this.uploadVersion, floorId = this.selection.floorId;
    const controller = new AbortController(); this.uploadAbort = controller;
    this.ui.status.textContent = 'Reading the image on this device…';
    try {
      const preview = await this.decodeImage(file, { signal: controller.signal });
      if (this.disposed || token !== this.uploadVersion || this.selection.floorId !== floorId) { preview.dispose(); return; }
      this.preview = preview; this.ui.clearPreview.hidden = false; this.drawPlan(); this.ui.status.textContent = 'Local preview loaded. Hotspots are hidden until a correctly aligned dataset is configured.';
    } catch (error) { if (!this.disposed && token === this.uploadVersion && !controller.signal.aborted) { this.drawPlan(); this.ui.status.textContent = error.message || 'This floor image could not load.'; } }
  }
  dispose() {
    if (this.disposed) return; this.disposed = true; this.clearPreview(); this.abort.abort(); this.viewport?.dispose(); this.parentSignal?.removeEventListener('abort', this.onAbort);
  }
}

export const mountCampusMap = (root, data, programme, options) => new CampusMap(root, data, programme, options);
