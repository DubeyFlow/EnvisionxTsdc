import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { SprayStage } from '../src/festival/spray-stage.js';

function createContext() {
  return new Proxy({
    createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: () => ({ addColorStop() {} }),
    getImageData: () => ({ data: new Uint8ClampedArray([0, 0, 0, 255]) }),
  }, {
    get(target, key) {
      return key in target ? target[key] : () => {};
    },
  });
}

test('pointer spray reveals the wall, keeps progress on resize, and reset/reveal controls settle correctly', () => {
  const dom = new JSDOM('<div id="stage"><canvas data-spray-top></canvas><div data-spray-cursor></div></div>');
  const { window } = dom;
  const original = {
    window: globalThis.window,
    document: globalThis.document,
    AbortController: globalThis.AbortController,
    getContext: window.HTMLCanvasElement.prototype.getContext,
  };
  const contexts = new WeakMap();
  window.HTMLCanvasElement.prototype.getContext = function getContext() {
    if (!contexts.has(this)) contexts.set(this, createContext());
    return contexts.get(this);
  };
  globalThis.window = window;
  globalThis.document = window.document;
  globalThis.AbortController = window.AbortController;

  try {
    let width = 400;
    let height = 320;
    const stageEl = window.document.querySelector('#stage');
    const canvas = stageEl.querySelector('canvas');
    const progress = [];
    const captures = [];
    stageEl.getBoundingClientRect = () => ({ left: 0, top: 0, width, height });
    canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width, height });
    canvas.setPointerCapture = (id) => captures.push(id);
    const stage = new SprayStage(stageEl, { onProgress: (value) => progress.push(value) });

    for (const [type, x] of [['pointerdown', 50], ['pointermove', 280], ['pointerup', 280]]) {
      const event = new window.Event(type, { bubbles: true, cancelable: true });
      Object.assign(event, { clientX: x, clientY: 150, button: 0, pointerId: 7 });
      (type === 'pointerup' ? window : canvas).dispatchEvent(event);
    }

    assert.deepEqual(captures, [7]);
    assert.ok(progress.at(-1) > 0);
    const beforeResize = progress.at(-1);
    width = 440;
    height = 360;
    stage.refreshSize();
    assert.equal(progress.at(-1), beforeResize);

    stage.reset();
    assert.equal(progress.at(-1), 0);
    stage.revealAll();
    assert.equal(progress.at(-1), 100);
    assert.equal(stage.cleared, true);
    stage.destroy();
  } finally {
    window.close();
    globalThis.window = original.window;
    globalThis.document = original.document;
    globalThis.AbortController = original.AbortController;
    window.HTMLCanvasElement.prototype.getContext = original.getContext;
  }
});
