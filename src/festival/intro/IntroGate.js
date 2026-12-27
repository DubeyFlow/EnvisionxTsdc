import {FrameLoop} from '../../city/FrameLoop.js';
import {EDIT_DURATION, editTime, sceneTime, GRAB_START, SCREEN_CROSS, STILL_TIMES} from './broadcast/CameraTiming.js';
import {SignalSound} from './broadcast/SignalSound.js';
import {BroadcastFinale} from './broadcast/BroadcastFinale.js';
import {ImpactPlate} from './broadcast/ImpactPlate.js';

const sessionKey = 'envision.great-escape.v1';

export function shouldPlayIntro() {
  const intro = new URLSearchParams(location.search).get('intro');
  if (document.documentElement.dataset.escapeSkip === '1' || intro === '0') return false;
  if (intro === '1' || intro === 'preview') return true;
  const params = new URLSearchParams(location.search);
  if (params.has('fromWorld') || params.has('return') || performance.getEntriesByType('navigation')[0]?.type === 'back_forward') return false;
  try {
    return sessionStorage.getItem(sessionKey) !== '1' && !location.hash;
  } catch {
    return !location.hash;
  }
}

function createDialog() {
  const dialog = document.createElement('dialog');
  dialog.className = 'broadcast-intro';
  dialog.dataset.state = 'LOADING';
  dialog.setAttribute('aria-labelledby', 'broadcast-title');
  dialog.innerHTML = `
    <div class="broadcast-stage"></div>
    <div class="broadcast-shade" aria-hidden="true"></div>
    <div class="broadcast-fallback" aria-hidden="true"><img src="/logo.png" width="8423" height="3220" alt=""></div>
    <header class="broadcast-header">
      <p><span aria-hidden="true"></span> SIGNAL 06 <b aria-hidden="true">/</b> ENVISION</p>
      <div class="broadcast-actions">
        <button type="button" data-broadcast-pause hidden>Pause preview</button>
        <button type="button" data-broadcast-sound aria-pressed="false" hidden>Sound off</button>
        <button type="button" data-broadcast-effects aria-pressed="false" hidden>Reduce effects</button>
        <button type="button" data-broadcast-skip autofocus>Skip intro ↗</button>
      </div>
    </header>
    <div class="broadcast-title">
      <p>THE ILLEGAL BROADCAST</p>
      <h2 id="broadcast-title">Into the<br>Signalverse<span>.</span></h2>
    </div>
    <p class="broadcast-status" role="status">Acquiring signal…</p>
    <p class="broadcast-transcript" aria-live="polite"></p>`;
  return dialog;
}

function installReplay(signal, prepareHome) {
  if (document.querySelector('[data-replay-escape]')) return;
  const footer = document.createElement('div');
  footer.className = 'escape-footer';
  footer.innerHTML = '<button type="button" data-replay-escape>Replay opening ↗</button><a href="/intro-credits.html">Cinematic credits</a>';
  const host = document.querySelector('.site-footer');
  if (!host) return;
  host.append(footer);
  footer.querySelector('button').addEventListener('click', () => {
    if (!document.querySelector('.broadcast-intro')) void runEscape({signal, prepareHome, force: true});
  }, {signal});
}

export async function runEscape({signal, prepareHome, force = false}) {
  document.documentElement.classList.remove('escape-pending');
  if (signal.aborted) return;
  installReplay(signal, prepareHome);
  if (!force && !shouldPlayIntro()) return;

  const returnFocus = force ? document.activeElement : document.querySelector('.wall-title');
  const params = new URLSearchParams(location.search);
  const preview = !force && params.get('intro') === 'preview';
  const rate = preview && params.get('speed') === 'slow' ? .33 : 1;
  const still = preview && Object.hasOwn(STILL_TIMES, params.get('shot')) ? STILL_TIMES[params.get('shot')] : null;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const local = new AbortController(), loading = new AbortController();
  const options = {signal: local.signal};
  const dialog = createDialog();
  if (still !== null) dialog.dataset.stillFrame = '';
  const stage = dialog.querySelector('.broadcast-stage');
  const status = dialog.querySelector('.broadcast-status');
  const transcript = dialog.querySelector('.broadcast-transcript');
  const pause = dialog.querySelector('[data-broadcast-pause]');
  const soundButton = dialog.querySelector('[data-broadcast-sound]');
  const effectsButton=dialog.querySelector('[data-broadcast-effects]');
  const quality=params.get('quality');
  const budget=['high','medium','low'].includes(quality)?quality:
    matchMedia('(pointer: coarse)').matches||innerWidth<700?'medium':'high';
  let quiet=params.get('effects')==='quiet';
  try {quiet ||= localStorage.getItem('envision.signalverse.quiet')==='1';} catch {}
  const sound = new SignalSound();
  const finale = new BroadcastFinale(dialog);
  const impact=new ImpactPlate(dialog);
  function applyEffects() {
    effectsButton.setAttribute('aria-pressed',String(quiet));
    finale.quiet=quiet;
    chamber?.setQuiet(quiet);
  }
  let chamber, timer, finished = false, paused = false, staticMode = false;
  const from = preview && params.get('from');
  const start = from === 'grab' ? editTime(GRAB_START - 1.18) : from === 'finale' ? editTime(SCREEN_CROSS - 1.05) : 0;
  let elapsed = start, last, slowSamples = 0, frames = 0, crossed = false, disposeInfo;
  let resolve;
  const promise = new Promise(done => { resolve = done; });
  const loop = new FrameLoop(now => {
    try {
      if (last !== undefined) {
        const interval = now - last;
        elapsed += Math.min(.50, interval / 1000) * rate;
        if (frames++ >= 36) {
          if (slowSamples >= 20) chamber.resize(true);
          frames = slowSamples = 0;
        }
        if (interval > 31) slowSamples++;
      }
      last = now;
      if (elapsed >= EDIT_DURATION) {
        if (!preview) return finish('complete');
        elapsed = start;
      }
      paint(sceneTime(elapsed));
      sound.update(elapsed, rate);
    } catch (error) {
      console.warn('The broadcast switched to its still image.', error);
      useStill();
    }
  });

  function paint(time) {
    if (time < SCREEN_CROSS) {
      crossed = false;
      dialog.dataset.shot = chamber.frame(time);
    } else if (!crossed) {
      crossed = true;
      dialog.dataset.shot = chamber.frame(SCREEN_CROSS + .018);
    }
    const graphic=impact.paint(time,chamber.anchor,quiet);
    if(graphic) dialog.dataset.inkBeat=graphic;
    else delete dialog.dataset.inkBeat;
    const message = finale.paint(time) || chamber.broadcast.message;
    if (transcript.textContent !== message) transcript.textContent = message;
  }
  function release() {
    loop.stop();
    finale.clear();
    impact.node.hidden=true;
    sound.dispose();
    loading.abort();
    if (chamber) {
      const canvas = chamber.canvas;
      chamber.dispose();
      disposeInfo = {canvas: canvas.isConnected, pending: loop.pending};
      chamber = undefined;
    }
  }
  function finish(reason) {
    if (finished) return;
    finished = true;
    clearTimeout(timer);
    release();
    loop.dispose();
    local.abort();
    dialog.close();
    dialog.remove();
    document.body.classList.remove('escape-is-playing');
    const detail = {reason, disposal: disposeInfo};
    document.dispatchEvent(new CustomEvent('escape:finished', {detail}));
    resolve(detail);
    if (signal.aborted) return;
    void prepareHome().then(() => {
      if (!document.querySelector('.broadcast-intro') && returnFocus?.isConnected) {
        if (returnFocus.matches('.wall-title')) returnFocus.tabIndex = -1;
        returnFocus.focus({preventScroll: true});
      }
    }).catch(() => {});
  }
  function useStill() {
    if (finished || staticMode) return;
    staticMode = true;
    clearTimeout(timer);
    release();
    dialog.dataset.state = 'STILL';
    status.hidden = true;
    pause.hidden = true;
    soundButton.hidden = true;
    effectsButton.hidden=true;
    if (!preview) timer = setTimeout(() => finish('static'), 2800);
  }
  function syncPlayback() {
    last = undefined;
    if (!chamber || finished) return;
    if (document.hidden || paused || still !== null) {
      loop.stop();
      sound.stop();
    }
    else loop.start();
  }
  function togglePause() {
    paused = !paused;
    pause.textContent = paused ? 'Resume preview' : 'Pause preview';
    syncPlayback();
  }

  if (!preview) try { sessionStorage.setItem(sessionKey, '1'); } catch { /* Session storage is optional. */ }
  scrollTo({top: 0, behavior: 'instant'});
  document.body.append(dialog);
  dialog.showModal();
  document.body.classList.add('escape-is-playing');
  pause.addEventListener('click', togglePause, options);
  effectsButton.addEventListener('click',()=>{
    quiet=!quiet;
    try {localStorage.setItem('envision.signalverse.quiet',quiet?'1':'0');} catch {}
    applyEffects();
  },options);
  soundButton.addEventListener('click', async () => {
    await sound.toggle().catch(() => {});
    soundButton.textContent = sound.enabled ? 'Sound on' : 'Sound off';
    soundButton.setAttribute('aria-pressed', String(sound.enabled));
  }, options);
  dialog.querySelector('[data-broadcast-skip]').addEventListener('click', () => finish('skip'), options);
  dialog.addEventListener('cancel', event => { event.preventDefault(); finish('skip'); }, options);
  signal.addEventListener('abort', () => finish('navigation'), options);
  document.addEventListener('visibilitychange', syncPlayback, options);
  motion.addEventListener('change', () => { if (motion.matches) useStill(); }, options);
  window.addEventListener('resize', () => {
    if (!chamber) return;
    try {
      chamber.resize();
      finale.invalidate();
      paint(still ?? sceneTime(elapsed));
    } catch {
      useStill();
    }
  }, options);

  if (motion.matches) useStill();
  else {
    timer = setTimeout(useStill, 9000);
    void import('./broadcast/BroadcastScene.js').then(async ({createBroadcast}) => {
      if (loading.signal.aborted) return;
      const candidate = await createBroadcast(stage, {
        signal: loading.signal, low: matchMedia('(pointer: coarse)').matches || innerWidth < 700,
        quality:budget,
        onLoss: event => { event.preventDefault(); useStill(); },
      });
      if (finished || staticMode) return candidate.dispose();
      chamber = candidate;
      clearTimeout(timer);
      dialog.dataset.count = chamber.count;
      dialog.dataset.quality=budget;
      dialog.dataset.state = 'PREVIEW';
      status.hidden = true;
      pause.hidden = !preview || still !== null;
      soundButton.hidden = still !== null || !(window.AudioContext || window.webkitAudioContext);
      effectsButton.hidden=still!==null;
      applyEffects();
      paint(still ?? sceneTime(start));
      syncPlayback();
    }).catch(error => {
      if (!loading.signal.aborted) {
        console.warn('The broadcast switched to its still image.', error);
        useStill();
      }
    });
  }
  return promise;
}
