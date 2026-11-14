import { readJson } from './content/Html.js';
import { reveal } from './content/PageMotion.js';

// A single mounted section. All fetches, listeners, media and animations are scoped
// to its AbortSignal; the persistent city renderer belongs to CityApp alone.
export class StoreViews {
  constructor(root, { onRegister = () => {}, onCampusRoute = () => {}, load = readJson, motion = reveal } = {}) {
    this.root = root; this.version = 0; this.onRegister = onRegister; this.onCampusRoute = onCampusRoute; this.load = load; this.motion = motion;
  }
  dispose() { this.version++; this.abort?.abort(); this.campus = null; }
  async show(store, context = {}) {
    this.dispose(); const version = this.version; this.abort = new AbortController(); const signal = this.abort.signal; this.campusRoute = context.campusRoute || {};
    this.root.innerHTML = '<p role="status">Opening this section…</p>';
    try {
      const options = { signal, onRegister: this.onRegister, eventId: context.eventId || '' };
      if (store.view === 'campus') {
        const [{mountCampusMap},data, programme] = await Promise.all([import('../campus/map/CampusMap.js'),this.load('data/campus-map.json', signal), this.load('data/programme.json', signal).catch(() => ({ events: [], _unavailable: true }))]);
        if (signal.aborted || version !== this.version) return;
        this.campus = mountCampusMap(this.root, data, programme, { signal, route: this.campusRoute, onRoute: this.onCampusRoute });
      } else if (['about', 'college'].includes(store.view)) {
        const [{aboutPage,collegePage},institution, programme] = await Promise.all([import('./content/Editorial.js'),this.load('data/institution.json', signal), this.load('data/programme.json', signal)]);
        if (signal.aborted || version !== this.version) return;
        this.root.innerHTML = store.view === 'about' ? aboutPage(institution, programme) : collegePage(institution);
      } else if (['events', 'schedule'].includes(store.view)) {
        const [{mountProgramme},programme] = await Promise.all([import('./content/ProgrammePage.js'),this.load('data/programme.json', signal)]); if (signal.aborted || version !== this.version) return;
        mountProgramme(this.root, programme, { ...options, schedule: store.view === 'schedule' });
      } else if (store.view === 'registration') {
        const [{mountRegistration},programme, config] = await Promise.all([import('./content/RegistrationPage.js'),this.load('data/programme.json', signal), this.load('data/registration.json', signal)]);
        if (signal.aborted || version !== this.version) return;
        mountRegistration(this.root, programme, config, options);
      } else if (store.view === 'gallery') {
        const [{mountGallery},media] = await Promise.all([import('./content/MediaGallery.js'),this.load('data/media.json', signal)]); if (signal.aborted || version !== this.version) return;
        mountGallery(this.root, media, options);
      } else if (store.view === 'games') {const {mountArcade}=await import('./content/ArcadePage.js');if(signal.aborted||version!==this.version)return;mountArcade(this.root,options);}
      else throw Error('This section is unavailable.');
      if (signal.aborted || version !== this.version) return;
      void this.motion(this.root, signal);
    } catch (error) {
      if (!signal.aborted && version === this.version) {
        this.root.innerHTML = '<section class="content-empty"><div><h2>This section could not load.</h2><p>Your city session is safe. Retry, or use Exit Store to return to the street.</p><button data-retry-section>Retry section ↗</button></div></section>';
        this.root.querySelector('[data-retry-section]').addEventListener('click', () => this.show(store, { ...context, campusRoute: this.campusRoute }), { signal });
      }
    }
  }
  applyCampusRoute(route) { this.campusRoute = route; this.campus?.navigate(route, { write: false, focusRoom: true }); }
}
