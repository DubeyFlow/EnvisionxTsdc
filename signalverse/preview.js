import {createBroadcast} from '../src/festival/intro/broadcast/BroadcastScene.js';
import {STILL_TIMES} from '../src/festival/intro/broadcast/CameraTiming.js';

const stage = document.querySelector('#proof');
const status = document.querySelector('#status');
const compare = document.querySelector('#compare');
const original = new URLSearchParams(location.search).get('look') === 'original';
const controller = new AbortController();
const {signal} = controller;
let view;

if (original) {
  compare.href = './';
  compare.textContent = 'Signalverse proof ↗';
}
function redraw() {
  view.resize();
  view.frame(STILL_TIMES.tracking);
}
function fail() {
  delete stage.dataset.ready;
  status.hidden = false;
  status.textContent = 'This still could not render here. Open the exported screenshot linked in the art review.';
}
function release() {
  controller.abort();
  view?.dispose();
}
addEventListener('pagehide', event => { if (!event.persisted) release(); }, {signal});
addEventListener('resize', () => { if (view) redraw(); }, {signal});
try {
  const candidate = await createBroadcast(stage, {signal, low: innerWidth < 700, onLoss: fail, art: original ? 'original' : 'proof'});
  if (signal.aborted) candidate.dispose();
  else {
    view = candidate;
    redraw();
    stage.dataset.ready = original ? 'original' : 'signalverse';
    stage.dataset.receivers = view.count;
    stage.dataset.calls = view.info.render.calls;
    status.hidden = true;
  }
} catch (error) {
  if (!signal.aborted) {
    console.warn('Signalverse frame could not be rendered.', error);
    release();
    fail();
  }
}
