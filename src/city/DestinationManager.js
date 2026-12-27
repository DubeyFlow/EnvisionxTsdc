import { STORES, DESTINATIONS, getStore } from './config.js';
import { StoreViews } from './StoreViews.js';
import { readCampusLink, campusHash } from '../campus/map/CampusLinks.js';

export class DestinationManager {
  constructor({ onPause = () => {}, onResume = () => {}, onAccess = () => {}, onNavigate = null } = {}) {
    this.onNavigate=onNavigate;
    this.abort = new AbortController(); this.onPause = onPause; this.onResume = onResume; this.onAccess = onAccess;
    this.views = new StoreViews(document.querySelector('#store-body'), {
      onRegister: eventId => { this.registrationEventId = eventId; this.open('registration'); },
      onCampusRoute: selection => { if (!this.page.hidden && this.page.dataset.store === 'campus') history.replaceState({ store: 'campus' }, '', location.pathname+location.search+campusHash(selection)); },
    });
    this.page = document.querySelector('#store-page'); this.shell = document.querySelector('#city-shell');
    this.actions = {}; this.pendingRoute = null;
    const signal = this.abort.signal;
    document.querySelector('#browse-list').innerHTML = STORES.map((s, i) => `<button class="browse-row" data-store="${s.id}"><span>${String(i + 1).padStart(2, '0')}</span>${s.section}<i>↗</i></button>`).join('');
    document.querySelector('#destination-list').innerHTML = `<button data-destination-menu>Find a store ↗<small>${DESTINATIONS.length} STOPS / PRESS M</small></button>`;
    document.querySelector('#navigator-list').innerHTML = DESTINATIONS.map((s, i) => `<div class="destination-choice"><h3>${String(i + 1).padStart(2, '0')} / ${s.title}</h3><p>${s.section}</p><button data-auto="${s.id}" aria-label="Auto Drive to ${s.title}" disabled>Auto Drive</button><button data-store="${s.id}" aria-label="Open ${s.section} now">Open section now</button></div>`).join('');
    document.addEventListener('click', e => {
      // The full-screen page also carries data-store for identity/styling.
      // Only explicit action buttons may navigate, never its ancestor section.
      const store = e.target.closest('button[data-store]'), auto = e.target.closest('button[data-auto]'), close = e.target.closest('button[data-close]');
      if (store) this.open(store.dataset.store);
      if (auto) { this.closeAll(); this.actions.auto?.(auto.dataset.auto); }
      if (e.target.closest('[data-destination-menu]')) this.show('navigator');
      if (close) close.closest('dialog')?.close();
    }, { signal });
    document.querySelector('#browse-open').addEventListener('click', () => this.show('browse'), { signal });
    document.querySelector('#fallback-browse').addEventListener('click', () => this.show('browse'), { signal });
    document.querySelector('#skip-driving').addEventListener('click', e => { e.preventDefault(); this.show('browse'); }, { signal });
    document.querySelector('#help-open').addEventListener('click', () => this.show('help'), { signal });
    document.querySelector('#exit-store').addEventListener('click', () => this.requestExit(), { signal });
    document.addEventListener('keydown', e => { if (!e.defaultPrevented && !e.target.closest('[data-store-modal]') && e.key === 'Escape' && (!this.page.hidden || this.shell.inert)) { e.preventDefault(); this.requestExit(); } }, { signal });
    document.querySelectorAll('dialog').forEach(d => d.addEventListener('close', () => { if (!this.paused && this.page.hidden && !this.shell.inert) {this.actions.resume?.(); this.onResume(); document.querySelector('#city').focus({ preventScroll: true }); } }, { signal }));
    window.addEventListener('popstate', () => this.route(), { signal });
    window.addEventListener('hashchange', () => this.route(), { signal });
  }
  attach(actions) { this.actions = actions; }
  get paused() { return !!document.querySelector('dialog[open]'); }
  closeAll() { document.querySelectorAll('dialog[open]').forEach(d => d.close()); }
  show(id) { if (!this.page.hidden || this.shell.inert) return; this.onPause();this.actions.pause?.(); document.getElementById(id).showModal(); }
  open(id) {
    if (!getStore(id)) return false; this.onAccess(); this.closeAll();
    if (!this.actions.enter) { if(this.onNavigate)this.onNavigate(id);else this.displayStore(getStore(id));return true; }
    const accepted = this.actions.enter(id, true);
    if (!accepted && this.shell.inert) { this.pendingRoute = id; this.actions.exit?.(); }
    return accepted;
  }
  beginTransition() { this.closeAll(); this.shell.inert = true; document.querySelector('#transition-status').hidden = false; document.querySelector('#enter-prompt').hidden = true; }
  displayStore(store) {
    this.shell.inert = true; this.page.hidden = false; this.page.dataset.store = store.id;
    document.querySelector('#store-kicker').textContent = store.title;
    const title = document.querySelector('#store-title'); title.textContent = store.section; title.focus({ preventScroll: true });
    document.querySelector('#transition-status').hidden = true;
    this.contentReady = this.views.show(store, { eventId: store.view === 'registration' ? this.registrationEventId : '', campusRoute: store.view === 'campus' ? readCampusLink(location.hash) : null });
    if (store.view === 'registration') this.registrationEventId = null;
    this.page.scrollTop = 0;
    const hash = store.id === 'campus' && location.hash.split('?')[0] === '#store/campus' ? location.hash : `#store/${store.id}`;
    if (location.hash !== hash) history.pushState({ store: store.id }, '', location.pathname+location.search+hash);
    document.title = `${store.section} — ENVISION`;
  }
  hideStore() { this.page.hidden = true; this.views.dispose(); document.querySelector('#transition-status').hidden = false; }
  finishReturn() {
    this.shell.inert = false; document.querySelector('#transition-status').hidden = true; document.querySelector('#city').focus({ preventScroll: true }); document.title = 'ENVISION — Take your own route';
    if (this.pendingRoute) { const id = this.pendingRoute; this.pendingRoute = null; this.open(id); }
  }
  requestExit(updateURL = true) {
    if (this.page.hidden && !this.shell.inert) return;
    if (updateURL && location.hash !== '#city') history.pushState({}, '', location.pathname+location.search+'#city');
    if (!this.actions.exit) { this.hideStore(); this.finishReturn(); } else this.actions.exit();
  }
  route() {
    const aliases = { '#manifesto': 'hq', '#campus': 'campus', '#programme': 'schedule', '#frequencies': 'events', '#arcade': 'arcade', '#wall': 'media' };
    const id = location.hash.startsWith('#store/') ? location.hash.slice(7).split('?')[0] : aliases[location.hash];
    if (getStore(id)) {
      this.onAccess();
      if (!this.page.hidden && this.page.dataset.store === id) { if (id === 'campus') this.views.applyCampusRoute(readCampusLink(location.hash)); return; }
      if (!this.page.hidden) { this.pendingRoute = id; this.requestExit(false); } else this.open(id);
    } else if (!this.page.hidden || this.shell.inert) { this.pendingRoute = null; this.requestExit(false); }
  }
  dispose() { this.abort.abort(); this.views.dispose(); }
}
