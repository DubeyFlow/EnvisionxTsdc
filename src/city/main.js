// The root website is the city. Accessible section views boot independently of WebGL.
import { DestinationManager } from './DestinationManager.js';
import { IntroDirector, directContent } from './intro/IntroDirector.js';
import { ExperienceSettings } from './ExperienceSettings.js';
import {storeRoute} from './StoreRegistry.js';
let app = null, cancelled = false;
const settings=new ExperienceSettings({onChange:value=>{intro.setReducedMotion(value.reduced);app?.configure(value);},onOpen:()=>{destinations.closeAll();destinations.show('settings');}});
// Keep shared audio/lifecycle hooks; normal World entry never starts the legacy tour.
const intro = new IntroDirector({ directEntry:true,onBrowse: () => destinations.show('browse'), onReplay: () => app?.replayIntro(),reduced:settings.value.reduced });
document.querySelector('.website-return')?.addEventListener('click',()=>{
  // Returning from a direct World visit counts as completing the opening session.
  try{sessionStorage.setItem('envision.great-escape.v1','1');}catch{/* Return URL also bypasses replay when storage is unavailable. */}
});
const destinations = new DestinationManager({ onPause: () => { intro.hideTutorial(); app?.pause(); }, onAccess: () => intro.skip(),onNavigate:id=>location.assign(storeRoute(id)+'?fromWorld=1') });
if (directContent(location.hash)) destinations.route();
const loadingTimer = setTimeout(() => {
  if (!app && !cancelled) { document.querySelector('#load-status').textContent = 'The graphics engine is taking longer to load. Quick Browse remains available.'; intro.stage('The graphics engine is taking longer. Skip or use Quick Browse while it loads.'); }
}, 12000);
window.addEventListener('pagehide', e => {
  if (e.persisted) { intro.suspend(true); app?.pause(); app?.pauseLoop(); return; }
  cancelled = true; clearTimeout(loadingTimer);settings.dispose(); intro.dispose(); destinations.dispose(); app?.dispose();
});
// Resume a cached document's existing session; never reload it to leave a store.
window.addEventListener('pageshow', e => { if (e.persisted) { intro.suspend(false);app?.experience?.resumeNavigation();app?.audio.suspend(document.hidden); app?.startLoop(); } });
try {
  const { CityApp } = await import('./CityApp.js');
  // Canvas signs use the same locally licensed display face as the content.
  // A failed font request falls back to the readable system face.
  await document.fonts?.ready;
  await document.fonts?.load('100px EnvisionDisplay').catch(()=>{});
  intro.stage('Graphics engine ready. Preparing the ENVISION district…');
  if (!cancelled) app = new CityApp(destinations, intro,settings.value);
} catch (error) {
  console.error('[ENVISION city] Graphics unavailable.', error);
  intro.fail();
  document.body.dataset.graphics='unavailable';
  document.querySelector('#city').setAttribute('aria-label','ENVISION. 3D unavailable. Use Quick Browse to access all sections.');
  document.querySelector('#load-status').textContent = '3D is unavailable. Quick Browse opens the same full-screen sections. Reload to retry graphics.';
  document.querySelectorAll('[data-auto]').forEach(b => b.disabled = true);
  destinations.attach({});
  destinations.route();
} finally { clearTimeout(loadingTimer); }
