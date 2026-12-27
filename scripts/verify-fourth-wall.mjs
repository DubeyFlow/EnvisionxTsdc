import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {launchBrowser, localContext, openCity} from './browser-harness.mjs';

const base = 'http://127.0.0.1:8000';
const output = 'artifacts/fourth-wall';
const checkpoint = 'backups/fourth-wall-2026-12-17';
const report = {checks: [], errors: [], samples: []};
await mkdir(output, {recursive: true});
const browser = await launchBrowser();
const pass = message => { report.checks.push(message); console.log(message); };
const ready = page => page.waitForSelector('[data-state=INTERACTION_READY]', {timeout: 32000});

async function observe(options) {
  const {context, requests} = await localContext(browser, options);
  await context.addInitScript(() => {
    window.filmStates = [];
    window.filmResults = [];
    document.addEventListener('escape:finished', event => window.filmResults.push(event.detail));
    new MutationObserver(records => {
      for (const {target} of records) {
        const state = target.dataset.state;
        if (state && target.classList.contains('fourth-wall') && window.filmStates.at(-1) !== state) window.filmStates.push(state);
      }
    }).observe(document, {subtree: true, attributes: true, attributeFilter: ['data-state']});
  });
  const page = await context.newPage();
  page.on('pageerror', error => report.errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') report.errors.push(message.text()); });
  return {context, page, requests};
}

try {
  const {context, page, requests} = await observe({viewport: {width: 1440, height: 900}});
  await page.goto(base + '/?intro=1');
  await page.waitForSelector('[data-state=SILENCE]');
  await page.waitForFunction(() => document.querySelector('.fourth-wall')._escape.timeline.time > 1.75);
  await page.screenshot({path: output + '/01-silence.png'});
  assert.equal(await page.locator('[data-escape-sound]').getAttribute('aria-pressed'), 'false');
  await page.locator('[data-escape-sound]').click();
  await page.waitForFunction(() => document.querySelector('[data-escape-sound]').ariaPressed === 'true');
  await page.waitForFunction(() => {
    const f = document.querySelector('.fourth-wall')._escape;
    return f.timeline.state === 'GRAFFITI_ANOMALY' && f.timeline.time > 1.12 && f.scene.aerosol.mesh.visible && f.sound.spraying;
  });
  await page.screenshot({path: output + '/02-stroke.png'});
  await page.waitForFunction(() => {
    const f = document.querySelector('.fourth-wall')._escape;
    return f.timeline.state === 'GRAFFITI_ANOMALY' && f.timeline.time > 2.4 && !f.sound.spraying;
  });
  const earlyArt = await page.evaluate(() => document.querySelector('.fourth-wall')._escape.scene.paint.lastDraw);
  await page.waitForSelector('[data-state=REALITY_TRANSFORMATION]');
  await page.waitForFunction(() => {
    const forms = document.querySelector('.fourth-wall')._escape.scene.paint.forms;
    return forms.filter(f => f.mesh.visible).length >= 4 && forms.some(f => f.mesh.position.z > f.home.z + .25);
  });
  const beforeContact = await page.evaluate(() => {
    const {scene, sound} = document.querySelector('.fourth-wall')._escape;
    return {
      art: scene.paint.lastDraw, lifted: scene.paint.forms.some(f => f.mesh.position.z > f.home.z + .25),
      skinnedJoints: scene.actor.metadata.joints, handAttached: scene.actor.canMount.parent === scene.actor.hand,
      pooledMist: scene.aerosol.count, sound: sound.enabled,
    };
  });
  assert.notEqual(beforeContact.art, earlyArt);
  assert.equal(beforeContact.lifted, true);
  assert.equal(beforeContact.handAttached, true);
  assert.equal(beforeContact.skinnedJoints, 40);
  await page.screenshot({path: output + '/03-lift.png'});
  await page.waitForSelector('[data-state=CHARACTER_ACKNOWLEDGMENT]');
  await page.waitForFunction(() => Number(document.querySelector('[data-film-touch]').getAttribute('opacity')) > .7);
  await page.screenshot({path: output + '/04-contact.png'});
  await ready(page);
  assert.equal(await page.locator('.film-image canvas').count(), 1);
  assert.equal(await page.locator('[data-ink], [data-brush-size]').count(), 0);
  assert.equal(requests.filter(url => url.endsWith('.glb')).length, 2);
  assert.ok(requests.some(url => url.endsWith('rosie-optimized.glb')));
  pass('Opening, nozzle spray, autonomous growth, lifted artwork and projected hand contact');

  const grip = page.locator('[data-pull=right]');
  const rect = await grip.boundingBox();
  const x = rect.x + rect.width / 2, y = rect.y + rect.height * .76;
  const rest = await page.locator('[data-edge-line=right]').getAttribute('d');
  await page.mouse.move(x, y);
  await page.waitForTimeout(150);
  assert.notEqual(await page.locator('[data-edge-line=right]').getAttribute('d'), rest);
  await page.mouse.down();
  await page.mouse.move(x - 39, y, {steps: 8});
  await page.waitForFunction(() => {
    const b = document.querySelector('.fourth-wall')._escape.boundary;
    return b.tension > .20 && Math.abs(b.offset) > 10;
  });
  await page.screenshot({path: output + '/05-tension.png'});
  const warped = await page.locator('.film-image').evaluate(element => element.style.clipPath);
  await page.mouse.up();
  await ready(page);
  await page.waitForFunction(() => Math.abs(document.querySelector('.fourth-wall')._escape.boundary.offset) < 1);
  assert.notEqual(await page.locator('.film-image').evaluate(element => element.style.clipPath), warped);
  pass('Hover responds, partial drag opens a real gap and release springs back');
  const sample = await page.evaluate(async () => {
    const scene = document.querySelector('.fourth-wall')._escape.scene;
    const times = [];
    let last = 0;
    await new Promise(resolve => {
      function next(now) {
        if (last) times.push(now - last);
        last = now;
        if (times.length < 60) requestAnimationFrame(next);
        else resolve();
      }
      requestAnimationFrame(next);
    });
    times.sort((a, b) => a - b);
    return {view: [innerWidth, innerHeight], sampleCount: times.length,
      medianMs: times[30], p95Ms: times[56], draws: scene.renderer.info.render.calls,
      triangles: scene.renderer.info.render.triangles, dpr: scene.renderer.getPixelRatio()};
  });
  report.samples.push(sample);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 118, y, {steps: 16});
  await page.mouse.up();
  await page.waitForSelector('[data-state=FRAME_BREAK]');
  await page.waitForFunction(() => document.querySelector('.fourth-wall')._escape.timeline.time > .35);
  await page.screenshot({path: output + '/06-fracture.png'});
  await page.waitForSelector('[data-state=LOGO_REVEAL]');
  await page.waitForFunction(() => document.querySelector('.fourth-wall')._escape.timeline.time > .84);
  await page.screenshot({path: output + '/07-reveal.png'});
  await page.waitForSelector('[data-state=HOMEPAGE_TRANSITION]');
  await page.waitForFunction(() => document.body.classList.contains('film-logo-handoff') &&
    getComputedStyle(document.querySelector('.network-stage .wall-logo img')).visibility === 'hidden');
  await page.waitForFunction(() => document.querySelector('.fourth-wall')._escape.timeline.time > .31);
  await page.screenshot({path: output + '/08-handoff.png'});
  await page.waitForSelector('.escape-intro', {state: 'detached'});
  const complete = await page.evaluate(() => ({states: window.filmStates, result: window.filmResults.at(-1)}));
  assert.equal(complete.result.reason, 'complete');
  assert.equal(complete.result.disposal.pending, 0);
  assert.equal(complete.result.disposal.canvases, 0);
  assert.equal(await page.locator('.network-stage .wall-logo img').evaluate(image => getComputedStyle(image).visibility), 'visible');
  for (const state of ['INITIALIZING', 'SILENCE', 'GRAFFITI_ANOMALY', 'REALITY_TRANSFORMATION',
    'CHARACTER_ACKNOWLEDGMENT', 'INTERACTION_READY', 'FRAME_DEFORMATION', 'FRAME_BREAK', 'LOGO_REVEAL', 'HOMEPAGE_TRANSITION', 'COMPLETE']) assert.ok(complete.states.includes(state), state);
  await page.goto(base + '/');
  assert.equal(await page.locator('.escape-intro').count(), 0);
  await page.locator('[data-replay-escape]').click();
  await page.locator('[data-escape-skip]').click();
  await page.waitForSelector('.escape-intro', {state: 'detached'});
  pass('Full mouse pull, designed fracture, logo reveal, homepage handoff, disposal and Skip/replay');
  await context.close();

  const mobile = await observe({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true});
  const mp = mobile.page;
  await mp.goto(base + '/?intro=1');
  await ready(mp);
  await mp.screenshot({path: output + '/09-portrait-ready.png'});
  const mr = await mp.locator('[data-pull=right]').boundingBox();
  const point = {x: mr.x + mr.width / 2, y: mr.y + mr.height * .77};
  const cdp = await mobile.context.newCDPSession(mp);
  await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [point]});
  await cdp.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: [{x: point.x - 18, y: point.y}]});
  await cdp.send('Input.dispatchTouchEvent', {type: 'touchCancel', touchPoints: []});
  await ready(mp);
  assert.equal(await mp.evaluate(() => document.querySelector('.fourth-wall')._escape.boundary.drag), null);
  await mp.setViewportSize({width: 844, height: 390});
  await mp.waitForTimeout(230);
  await mp.screenshot({path: output + '/10-landscape-ready.png'});
  await mp.setViewportSize({width: 390, height: 844});
  await mp.waitForTimeout(230);
  await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [point]});
  await cdp.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: [{x: point.x - 65, y: point.y}]});
  await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
  await mp.waitForSelector('[data-state=FRAME_BREAK]');
  await mp.waitForSelector('.fourth-wall', {state: 'detached'});
  pass('Portrait touch drag, cancelled pull, landscape resize and touch completion');
  await mp.locator('[data-replay-escape]').tap();
  await ready(mp);
  await mp.locator('[data-film-continue]').tap();
  await mp.waitForSelector('[data-state=FRAME_BREAK]');
  await mp.waitForSelector('.fourth-wall', {state: 'detached'});
  pass('Mobile tap Continue activates the same break');
  await mobile.context.close();

  const keyboard = await observe({viewport: {width: 1280, height: 800}});
  await keyboard.page.goto(base + '/?intro=1');
  await ready(keyboard.page);
  await keyboard.page.locator('[data-film-continue]').focus();
  await keyboard.page.keyboard.press('Enter');
  await keyboard.page.waitForSelector('[data-state=FRAME_BREAK]');
  await keyboard.page.waitForSelector('.fourth-wall', {state: 'detached'});
  pass('Keyboard Continue activates the same fracture and navigates home');
  await keyboard.context.close();

  const reduced = await observe({viewport: {width: 390, height: 844}, reducedMotion: 'reduce'});
  await reduced.page.goto(base + '/?intro=1');
  await reduced.page.waitForFunction(() => window.filmResults.length);
  assert.equal(reduced.requests.filter(url => /\.glb|three@/.test(url)).length, 0);
  assert.equal(await reduced.page.evaluate(() => window.filmResults.at(-1).reason), 'static-fallback');
  await reduced.context.close();
  const failure = await observe({viewport: {width: 1280, height: 800}});
  await failure.context.route('**/*spray-paint-can-6e5292.glb', route => route.fulfill({status: 200, body: 'Invalid GLB fixture'}));
  await failure.page.goto(base + '/?intro=1');
  await failure.page.waitForFunction(() => window.filmResults.length);
  assert.equal(await failure.page.evaluate(() => window.filmResults.at(-1).reason), 'static-fallback');
  pass('Reduced motion and bad model fallback open the homepage');
  await failure.context.close();
  const lost = await observe({viewport: {width: 1280, height: 800}});
  await lost.page.goto(base + '/?intro=1');
  await lost.page.waitForSelector('[data-state=SILENCE]');
  await lost.page.locator('.film-image canvas').evaluate(canvas =>
    canvas.dispatchEvent(new Event('webglcontextlost', {cancelable: true})));
  await lost.page.waitForFunction(() => window.filmResults.length);
  assert.equal(await lost.page.evaluate(() => window.filmResults.at(-1).reason), 'static-fallback');
  pass('Context loss releases the film and opens the homepage');
  await lost.context.close();

  const world = await localContext(browser, {viewport: {width: 1440, height: 900}, reducedMotion: 'reduce'});
  const visit = await openCity(world.context);
  assert.ok(await visit.page.evaluate(() => window.__cityQA.app.flow.canDrive));
  await visit.page.locator('.website-return').click();
  await visit.page.waitForURL(url => url.pathname === '/');
  await visit.page.waitForSelector('.network-hero');
  assert.equal(await visit.page.locator('.escape-intro').count(), 0);
  await visit.page.goto(base + '/events/?event=bgmi');
  await visit.page.waitForSelector('[data-detail] h2');
  assert.equal(await visit.page.locator('[data-detail] h2').innerText(), 'BGMI');
  await visit.page.goto(base + '/register/?event=bgmi');
  await visit.page.waitForSelector('[data-submit]');
  assert.equal(await visit.page.locator('[data-submit]').isDisabled(), true);
  await visit.page.goto(base + '/campus-map/');
  await visit.page.waitForSelector('[data-campus-stage] canvas');
  assert.equal(await visit.page.locator('.escape-intro').count(), 0);
  report.errors.push(...visit.errors);
  await world.context.close();
  pass('World return, event detail, registration and Live Campus');

  const manifest = JSON.parse((await readFile(checkpoint + '/preserved-files.json', 'utf8')).replace(/^\uFEFF/, ''));
  for (const {Path, Hash} of manifest) assert.equal(createHash('sha256').update(await readFile(Path)).digest('hex').toUpperCase(), Hash, Path);
  report.protectedFiles = manifest.length;
  assert.deepEqual(report.errors, []);
} finally {
  await writeFile(output + '/browser-report.json', JSON.stringify(report, null, 2));
  await browser.close();
}
