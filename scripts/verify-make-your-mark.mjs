import assert from 'node:assert/strict';
import {mkdir, writeFile} from 'node:fs/promises';
import {launchBrowser, localContext, openCity} from './browser-harness.mjs';

const base = 'http://127.0.0.1:8000';
const output = 'artifacts/make-your-mark';
const report = {checks: [], errors: []};
await mkdir(output, {recursive: true});
const browser = await launchBrowser();
const pass = name => { report.checks.push(name); console.log(name); };

async function pageFor(options) {
  const {context, requests} = await localContext(browser, options);
  await context.addInitScript(() => {
    window.markStates = [];
    window.markResults = [];
    document.addEventListener('escape:finished', event => window.markResults.push(event.detail));
    new MutationObserver(records => {
      for (const record of records) {
        const state = record.target.dataset?.state;
        if (state && record.target.classList.contains('make-mark') && window.markStates.at(-1) !== state) window.markStates.push(state);
      }
    }).observe(document, {subtree: true, attributes: true, attributeFilter: ['data-state']});
  });
  const page = await context.newPage();
  page.on('pageerror', error => report.errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') report.errors.push(message.text()); });
  return {page, context, requests};
}

const sceneReady = page => page.waitForSelector('[data-state=USER_CONTROL]', {timeout: 30000});
const snapshot = page => page.evaluate(() => {
  const scene = document.querySelector('.make-mark')._escape;
  return {
    texture: [scene.graffiti.canvas.width, scene.graffiti.canvas.height],
    stamps: scene.graffiti.stamps, spraying: scene.spray.spraying,
    nodes: scene.actor.metadata.joints, canAttached: scene.actor.canMount.parent === scene.actor.hand,
    step: scene.timeline.state, sound: scene.sound.enabled,
    light: scene.light.light.intensity, particlePool: scene.particles.count,
    canvases: document.querySelectorAll('.escape-stage canvas').length,
    wrist: scene.actor.hand.getWorldPosition(scene.actor.gripWorld).toArray(),
  };
});
function wallPoint(page, u, v) {
  return page.evaluate(async ({u, v}) => {
    const {Vector3} = await import('three');
    const scene = document.querySelector('.make-mark')._escape, wall = scene.graffiti.surface;
    const {width, height} = wall.geometry.parameters;
    const p = wall.localToWorld(new Vector3((u - .5) * width, (v - .5) * height, 0)).project(scene.camera);
    const rect = scene.canvas.getBoundingClientRect();
    return {x: rect.left + (p.x + 1) * .5 * rect.width, y: rect.top + (1 - p.y) * .5 * rect.height};
  }, {u, v});
}

try {
  const {page, context, requests} = await pageFor({viewport: {width: 1440, height: 900}});
  await page.goto(base + '/?intro=1');
  await page.waitForSelector('[data-state=CHARACTER_WALK]');
  await page.screenshot({path: output + '/walk.png'});
  await page.waitForSelector('[data-state=LIGHT_DISCOVERY]');
  await page.waitForTimeout(1000);
  await page.screenshot({path: output + '/discovery.png'});
  await sceneReady(page);
  const initial = await snapshot(page);
  assert.equal(initial.nodes, 40);
  assert.equal(initial.canAttached, true);
  assert.equal(initial.canvases, 1);
  assert.equal(initial.sound, false);
  assert.equal(initial.stamps, 0);
  assert.ok(initial.light > 10);
  assert.equal(requests.filter(url => url.endsWith('.glb')).length, 2);
  pass('Original Rosie, two local GLBs, grounded approach states, industrial spotlight and one canvas');

  await page.locator('[data-escape-sound]').click();
  await page.waitForFunction(() => document.querySelector('[data-escape-sound]').ariaPressed === 'true');
  const a = await wallPoint(page, .38, .48), b = await wallPoint(page, .68, .69);
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move(b.x, b.y, {steps: 20});
  await page.waitForTimeout(180);
  const sprayed = await snapshot(page);
  assert.ok(sprayed.stamps > 15);
  assert.equal(sprayed.spraying, true);
  assert.ok(Math.hypot(...sprayed.wrist.map((value, i) => value - initial.wrist[i])) > .06);
  assert.ok(await page.evaluate(() => document.querySelector('.make-mark')._escape.particles.mesh.visible));
  const alignment = await page.evaluate(async () => {
    const {Vector3} = await import('three');
    const scene = document.querySelector('.make-mark')._escape;
    const nozzle = scene.actor.nozzle;
    const aim = scene.actor.aimPoint.clone().sub(nozzle.getWorldPosition(new Vector3())).normalize();
    return nozzle.getWorldDirection(new Vector3()).dot(aim);
  });
  assert.ok(alignment > .96, 'Can nozzle dot product: ' + alignment);
  await page.screenshot({path: output + '/painting.png'});
  await page.mouse.up();
  await page.waitForTimeout(400);
  assert.equal((await snapshot(page)).spraying, false);
  assert.equal(await page.evaluate(() => document.querySelector('.make-mark')._escape.sound.spraying), false);
  await page.locator('[data-escape-sound]').click();
  await page.waitForFunction(() => document.querySelector('[data-escape-sound]').ariaPressed === 'false');
  pass('Pointer raycast, real paint accumulation, wrist motion, nozzle alignment, particles and gesture audio');

  const preWheel = await page.locator('[data-brush-size]').inputValue();
  await page.mouse.move(a.x, a.y);
  await page.mouse.wheel(0, -100);
  assert.ok(Number(await page.locator('[data-brush-size]').inputValue()) > Number(preWheel));
  await page.locator('[data-ink="#fbbc3c"]').click();
  await page.locator('[data-brush-density]').fill('0.9');
  const c = await wallPoint(page, .63, .44);
  await page.mouse.move(c.x, c.y);
  await page.mouse.down();
  await page.waitForTimeout(400);
  await page.mouse.up();
  const colors = await page.evaluate(() => {
    const g = document.querySelector('.make-mark')._escape.graffiti;
    const pixels = g.context.getImageData(0, 0, g.canvas.width, g.canvas.height).data;
    let blue = 0, yellow = 0;
    for (let i = 0; i < pixels.length; i += 4) if (pixels[i + 3] > 25) {
      if (pixels[i + 2] > pixels[i] + 60) blue++;
      if (pixels[i] > pixels[i + 2] + 60) yellow++;
    }
    return {blue, yellow};
  });
  assert.ok(colors.blue > 100 && colors.yellow > 100);
  await page.keyboard.press('r');
  assert.ok((await snapshot(page)).stamps > 0);
  await page.keyboard.press('r');
  assert.equal((await snapshot(page)).stamps, 0);
  const revealA = await wallPoint(page, .27, .32), revealB = await wallPoint(page, .78, .26);
  await page.mouse.move(revealA.x, revealA.y);
  await page.mouse.down();
  await page.mouse.move(revealB.x, revealB.y, {steps: 16});
  await page.keyboard.press('Escape');
  assert.equal((await snapshot(page)).spraying, false);
  await page.mouse.up();
  const before = await snapshot(page);
  await page.locator('[data-finish-paint]').click();
  await page.waitForSelector('[data-state=LOGO_REVEAL]');
  await page.waitForFunction(() => document.querySelector('.make-mark')._escape.alley.paint.value >= 1.015);
  assert.equal((await snapshot(page)).stamps, before.stamps);
  assert.ok(await page.evaluate(() => document.querySelector('.make-mark')._escape.alley.paint.value > .1));
  await page.screenshot({path: output + '/reveal.png'});
  await page.waitForSelector('.escape-intro', {state: 'detached'});
  const result = await page.evaluate(() => window.markResults.at(-1));
  assert.equal(result.reason, 'complete');
  assert.equal(result.disposal.pending, 0);
  assert.equal(result.disposal.canvases, 0);
  assert.deepEqual(await page.evaluate(() => window.markStates), [
    'DARKNESS', 'CHARACTER_WALK', 'LIGHT_DISCOVERY', 'APPROACH_WALL', 'PREPARE_SPRAY',
    'USER_CONTROL', 'PAINT_COMPLETION', 'LOGO_REVEAL', 'WEBSITE_TRANSITION', 'COMPLETE',
  ]);
  await page.waitForSelector('.network-hero');
  await page.goto(base + '/events/?event=bgmi');
  await page.waitForSelector('[data-detail] h2');
  assert.equal(await page.locator('[data-detail] h2').innerText(), 'BGMI');
  await page.goto(base + '/register/?event=bgmi');
  await page.waitForSelector('[data-submit]');
  assert.equal(await page.locator('[data-submit]').isDisabled(), true);
  await page.goto(base + '/campus-map/');
  await page.waitForSelector('[data-campus-stage] canvas');
  assert.equal(await page.locator('.escape-intro').count(), 0);
  await page.goto(base + '/');
  assert.equal(await page.locator('.escape-intro').count(), 0);
  await page.locator('[data-replay-escape]').click();
  await page.locator('[data-escape-skip]').click();
  await page.waitForSelector('.escape-intro', {state: 'detached'});
  pass('Color overlap, size/density, confirmed clear, Escape stops spraying, official reveal retains artwork and homepage handoff cleans up');
  await context.close();

  const mobile = await pageFor({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true});
  const mp = mobile.page;
  await mp.goto(base + '/?intro=1');
  await sceneReady(mp);
  await mp.screenshot({path: output + '/mobile.png'});
  const m1 = await wallPoint(mp, .49, .5), m2 = await wallPoint(mp, .66, .63);
  const touch = await mobile.context.newCDPSession(mp);
  await touch.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [m1]});
  await touch.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: [m2]});
  await mp.waitForTimeout(150);
  await touch.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
  const mobilePaint = await snapshot(mp);
  assert.ok(mobilePaint.stamps > 2);
  assert.equal(mobilePaint.spraying, false);
  assert.equal(mobilePaint.texture[0], 1024);
  await mp.setViewportSize({width: 844, height: 390});
  await mp.waitForTimeout(200);
  await mp.screenshot({path: output + '/landscape.png'});
  const m3 = await wallPoint(mp, .5, .57);
  await touch.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [m3]});
  await touch.send('Input.dispatchTouchEvent', {type: 'touchCancel', touchPoints: []});
  assert.equal((await snapshot(mp)).spraying, false);
  await mp.locator('[data-escape-skip]').tap();
  await mp.waitForSelector('.escape-intro', {state: 'detached'});
  pass('Portrait touch painting, landscape resize, touch cancellation and touch Skip');
  await mobile.context.close();

  const reduced = await pageFor({viewport: {width: 390, height: 844}, reducedMotion: 'reduce'});
  await reduced.page.goto(base + '/?intro=1');
  await reduced.page.waitForFunction(() => window.markResults.length);
  assert.equal(reduced.requests.filter(url => /\.glb|three@/.test(url)).length, 0);
  assert.equal(await reduced.page.evaluate(() => window.markResults.at(-1).reason), 'static-fallback');
  await reduced.context.close();
  const failure = await pageFor({viewport: {width: 1280, height: 800}});
  await failure.context.route('**/*spray-paint-can-6e5292.glb', route => route.fulfill({status: 200, body: 'Invalid GLB fixture'}));
  await failure.page.goto(base + '/?intro=1');
  await failure.page.waitForFunction(() => window.markResults.length);
  assert.equal(await failure.page.evaluate(() => window.markResults.at(-1).reason), 'static-fallback');
  pass('Reduced-motion and missing-asset fallbacks open the website');
  await failure.context.close();
  const world = await localContext(browser, {viewport: {width: 1440, height: 900}, reducedMotion: 'reduce'});
  const visit = await openCity(world.context);
  assert.ok(await visit.page.evaluate(() => window.__cityQA.app.flow.canDrive));
  await visit.page.locator('.website-return').click();
  await visit.page.waitForURL(url => url.pathname === '/');
  await visit.page.waitForSelector('.network-hero');
  assert.equal(await visit.page.locator('.escape-intro').count(), 0);
  report.errors.push(...visit.errors);
  await world.context.close();
  pass('Events, pending registration, Live Campus and the direct World return route still work');
  assert.deepEqual(report.errors, []);
} finally {
  await writeFile(output + '/report.json', JSON.stringify(report, null, 2));
  await browser.close();
}
