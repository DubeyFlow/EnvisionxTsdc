import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {launchBrowser, openCity} from './browser-harness.mjs';

const home = 'http://127.0.0.1:8000';
const output = 'artifacts/illegal-broadcast-final';
const mime = {'.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json',
  '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.ttf': 'font/ttf'};
await mkdir(output, {recursive: true});
const browser = await launchBrowser();
const report = {shots: [], checks: [], errors: []};
const shootOnly = process.argv.includes('--stills');
const checksOnly = process.argv.includes('--checks');
const timingOnly = process.argv.includes('--timing');

async function open(options = {}) {
  const context = await browser.newContext(options);
  const requests = [];
  // Mirror this checkout and the existing pinned CDN imports without external network.
  await context.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.protocol === 'blob:') return route.continue();
    requests.push(url.pathname);
    let file = decodeURIComponent(url.pathname).slice(1);
    if (url.origin === home) {
      if (url.pathname.endsWith('/')) file += 'index.html';
    } else if (url.origin === 'https://cdn.jsdelivr.net' && file.startsWith('npm/three@0.170.0/')) {
      file = 'node_modules/three/' + file.slice('npm/three@0.170.0/'.length);
    } else if (url.origin === 'https://cdn.jsdelivr.net' && file === 'npm/gsap@3.12.5/+esm') {
      return route.fulfill({contentType: 'text/javascript', body: `export {gsap} from '${home}/node_modules/gsap/index.js';`});
    } else return route.abort();
    if (file.split('/').includes('..')) return route.abort();
    try {
      let body = await readFile(file);
      if (file === 'src/city/main.js') body += '\nwindow.__cityQA={get app(){return app},intro,destinations,settings};';
      await route.fulfill({body, contentType: mime[path.extname(file)] ?? 'application/octet-stream'});
    } catch {
      await route.fulfill({status: 404, body: ''});
    }
  });
  const page = await context.newPage();
  await page.addInitScript(() => {
    const Audio = window.AudioContext?.prototype;
    if (!Audio) return;
    window.audioTest = {tones: 0, noise: 0, closed: 0};
    for (const [method, count] of [['createOscillator', 'tones'], ['createBufferSource', 'noise'], ['close', 'closed']]) {
      const original = Audio[method];
      Audio[method] = function (...args) {
        window.audioTest[count]++;
        return original.apply(this, args);
      };
    }
  });
  page.on('pageerror', error => report.errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') report.errors.push(message.text()); });
  return {context, page, requests};
}

const dialog = page => page.locator('.broadcast-intro');
const waitForCanvas = async page => {
  await page.locator('.broadcast-intro[data-state=PREVIEW] .broadcast-stage canvas').waitFor({state: 'attached', timeout: 20000});
  assert.equal(await dialog(page).getAttribute('data-count'), '28');
  assert.equal(await page.locator('.broadcast-stage canvas').count(), 1);
};
async function capture(page, name, shot) {
  await page.goto(`${home}/?intro=preview&shot=${shot}`);
  await waitForCanvas(page);
  await page.screenshot({path: `${output}/${name}.png`});
  report.shots.push(name);
}

async function profile(page) {
  return page.evaluate(async () => {
    const {createBroadcast} = await import('/src/festival/intro/broadcast/BroadcastScene.js');
    const {Feed, SEQUENCE} = await import('/src/festival/intro/broadcast/BroadcastProgram.js');
    const {WALK_END, PREVIEW_CUE, REACTION_CUE, GRAB_START, GRAB_CONTACT, GRAB_END, SCREEN_CROSS}
      = await import('/src/festival/intro/broadcast/CameraTiming.js');
    const {Vector3, PerspectiveCamera} = await import('three');
    const stage = document.createElement('div');
    stage.style.cssText = 'position:fixed;inset:0;z-index:9999';
    document.body.append(stage);
    const abort = new AbortController();
    const scene = await createBroadcast(stage, {signal: abort.signal, low: innerWidth < 700, onLoss() {}});
    const {broadcast, stranger, grab} = scene;
    try {
      const receivers = [...broadcast.screens.values()];
      const unique = new Set(receivers.map(screen => screen.material)).size;
      scene.frame(1);
      const first = broadcast.screens.get('receiver-01');
      const second = broadcast.screens.get('receiver-02');
      const secondState = second.state;
      broadcast.setScreen(first.id, Feed.PORTAL);
      scene.frame(1);
      const independent = first.state === Feed.PORTAL && second.state === secondState;
      broadcast.releaseScreen(first.id);
      const messages = SEQUENCE.map(item => {
        scene.frame(PREVIEW_CUE + item.at + .08);
        return broadcast.message;
      });
      scene.frame(PREVIEW_CUE + 8.6);
      const blackout = receivers.filter(screen => screen !== broadcast.main && screen.state !== Feed.OFF).length;
      const chamberPower = broadcast.roomPower;
      scene.frame(PREVIEW_CUE + 13);
      const recovery = receivers.filter(screen => screen !== broadcast.main && screen.state !== Feed.OFF).length;
      const shots = [1.45, 6.35, 9.3, 13.22, 16.52, 23.52].map(time => scene.frame(time));
      const stop = stranger.pose(WALK_END).z;
      const hold = stranger.pose(REACTION_CUE - .05).z;
      const retreat = stranger.pose(REACTION_CUE + 2).z - stop;
      const shoes = stranger.root.getObjectByName('garment-shoes');
      const vertex = new Vector3();
      const farthest = root => {
        let far = -Infinity;
        root.traverse(node => {
          if (!node.isSkinnedMesh) return;
          for (let i = 0; i < node.geometry.attributes.position.count; i++) {
            node.getVertexPosition(i, vertex).applyMatrix4(node.matrixWorld);
            far = Math.max(far, grab.plane.distanceToPoint(vertex));
          }
        });
        return far;
      };
      scene.frame(GRAB_START - .11);
      const hiddenBefore = !grab.signal.root.visible;
      scene.frame(GRAB_START + .24);
      const firstTip = farthest(grab.signal.root);
      const firstWrist = grab.plane.distanceToPoint(grab.signal.root.position);
      const openCurl = grab.signal.digits[1].joints[0].rotation.x;
      scene.frame(GRAB_CONTACT - .0001);
      const beforeAttach = stranger.root.position.clone();
      scene.frame(GRAB_CONTACT);
      const attachJump = stranger.root.position.distanceTo(beforeAttach);
      const contactDistance = stranger.torso.getWorldPosition(new Vector3())
        .distanceTo(grab.signal.attachment.getWorldPosition(new Vector3()));
      scene.frame(GRAB_CONTACT + .29);
      const digitCurl = grab.signal.digits[1].joints[0].rotation.x - openCurl;
      scene.frame(GRAB_START + 1.84);
      const pullDistance = stranger.root.position.distanceTo(beforeAttach);
      const scaleError = stranger.root.scale.distanceTo(new Vector3(1, 1, 1));
      scene.frame(GRAB_END - .015);
      const clippedHand = farthest(grab.signal.root);
      const clippedActor = farthest(stranger.root);
      const attachedAtLip = grab.attached;
      scene.frame(GRAB_END + .42);
      const hiddenAfter = !stranger.root.visible && !grab.signal.root.visible && !grab.attached;
      const camera = new PerspectiveCamera();
      const distanceAt = time => {
        grab.camera(camera, time, innerWidth / innerHeight);
        return grab.plane.distanceToPoint(camera.position);
      };
      const screenCrossing = [distanceAt(SCREEN_CROSS - .11), distanceAt(SCREEN_CROSS), distanceAt(SCREEN_CROSS + .018)];
      let soleFloor = Infinity, toeDrift = 0, plantedSamples = 0, previous;
      for (let i = 0; i < 520; i++) {
        const t = 5 + i / 72;
        stranger.pose(t);
        if (i % 9 === 0) for (let v = 0; v < shoes.geometry.attributes.position.count; v++) {
          shoes.getVertexPosition(v, vertex).applyMatrix4(shoes.matrixWorld);
          soleFloor = Math.min(soleFloor, vertex.y);
        }
        const toes = ['LeftToeBase', 'RightToeBase'].map(name => stranger.root.getObjectByName(name).getWorldPosition(new Vector3()));
        if (previous) for (const [side, toe] of toes.entries()) {
          if (toe.y < .028 && previous[side].y < .028) {
            toeDrift = Math.max(toeDrift, toe.distanceTo(previous[side]));
            plantedSamples++;
          }
        }
        previous = toes;
      }
      const intervals = [];
      await new Promise(resolve => {
        let last;
        function measure(now) {
          scene.frame(8.95 + intervals.length / 60);
          if (last) intervals.push(now - last);
          last = now;
          if (intervals.length < 48) requestAnimationFrame(measure);
          else resolve();
        }
        requestAnimationFrame(measure);
      });
      intervals.sort((a, b) => a - b);
      return {unique, independent, messages, blackout, chamberPower, recovery,
        shots, stop, hold, retreat, soleFloor, toeDrift, plantedSamples,
        screenCrossing,
        grab: {hiddenBefore, firstTip, firstWrist, attachJump, contactDistance, digitCurl, pullDistance, scaleError,
          clippedHand, clippedActor, attachedAtLip, hiddenAfter},
        viewport: [innerWidth, innerHeight], dpr: scene.dpr, frameSamples: intervals.length,
        medianMs: intervals[24], p95Ms: intervals[45],
        calls: scene.info.render.calls, triangles: scene.info.render.triangles};
    } finally {
      abort.abort();
      scene.dispose();
      stage.remove();
    }
  });
}

if (timingOnly) {
  const viewports = [
    {width: 1440, height: 900, mobile: false},
    {width: 390, height: 844, mobile: true},
  ];
  report.timing = [];
  try {
    for (const {width, height, mobile} of viewports) {
      const {context, page} = await open({viewport: {width, height}, isMobile: mobile,
        deviceScaleFactor: mobile ? 2 : 1, hasTouch: mobile});
      await page.addInitScript(() => {
        let start;
        const observer = new MutationObserver(() => {
          if (!document.querySelector('.broadcast-intro[data-state="PREVIEW"] .broadcast-stage canvas')) return;
          start = performance.now();
          observer.disconnect();
        });
        observer.observe(document, {attributes: true, subtree: true, childList: true});
        document.addEventListener('escape:finished', event => {
          window.elapsedIntro = {ms: Math.round(performance.now() - start), reason: event.detail.reason};
        }, {once: true});
      });
      await page.goto(home + '/');
      await waitForCanvas(page);
      if (!mobile) await dialog(page).getByRole('button', {name: 'Sound off', exact: true}).click();
      await dialog(page).waitFor({state: 'detached', timeout: 35000});
      const result = await page.evaluate(() => ({...window.elapsedIntro, audio: window.audioTest}));
      assert.equal(result.reason, 'complete');
      assert(result.ms >= 15000 && result.ms <= 18500, `Observed ${width} × ${height} in ${result.ms} ms`);
      if (!mobile) assert(result.audio.tones >= 20 && result.audio.noise >= 12 && result.audio.closed === 1);
      else assert.deepEqual(result.audio, {tones: 0, noise: 0, closed: 0});
      report.timing.push({width, height, ...result});
      await context.close();
    }
    assert.deepEqual(report.errors, []);
  } finally {
    await browser.close();
    await writeFile(`${output}/timing-report.json`, JSON.stringify(report, null, 2) + '\n');
  }
} else try {
  const desktop = await open({viewport: {width: 1440, height: 900}, deviceScaleFactor: 1});
  if (!checksOnly) {
    for (const [index, shot] of ['entrance','stranger','tracking','discovery','rules','hijack','reaction','contact',
      'crossing','portal','tunnel','lost','override','liberated','assembly','reveal','handoff'].entries()) {
      await capture(desktop.page, String(index + 1).padStart(2, '0') + '-' + shot, shot);
    }
  }

  const portrait = await open({viewport: {width: 390, height: 844}, isMobile: true, deviceScaleFactor: 2, hasTouch: true});
  if (checksOnly) {
    const previous = JSON.parse(await readFile(`${output}/browser-report.json`, 'utf8'));
    report.shots = previous.shots;
    await portrait.page.goto(home + '/?intro=preview&shot=reveal');
    await waitForCanvas(portrait.page);
  } else {
    for (const shot of ['entrance','stranger','tracking','discovery','rules','reaction','contact','reveal']) {
      await capture(portrait.page, 'portrait-' + shot, shot);
    }
  }
  assert([...desktop.requests, ...portrait.requests].some(request => /teen-in-streetwear/.test(request)));
  assert(![...desktop.requests, ...portrait.requests].some(request => /rosie|spray-paint|\/fourth-wall\//i.test(request)));
  await portrait.page.getByRole('button', {name: 'Skip intro'}).tap();
  await dialog(portrait.page).waitFor({state: 'detached'});
  if (!shootOnly) report.mobile = await profile(portrait.page);
  await portrait.context.close();
  if (!shootOnly) {
    const {page} = desktop;
    await page.goto(home + '/?intro=preview');
    await waitForCanvas(page);
    await page.getByRole('button', {name: 'Pause preview'}).click();
    assert.equal(await page.getByRole('button', {name: 'Resume preview'}).isVisible(), true);
    await page.getByRole('button', {name: 'Resume preview'}).click();
    await page.locator('.broadcast-intro[data-shot="2"]').waitFor({timeout: 20000});
    await page.evaluate(() => document.addEventListener('escape:finished', event => { window.result = event.detail; }, {once: true}));
    await page.keyboard.press('Escape');
    await dialog(page).waitFor({state: 'detached'});
    assert.deepEqual(await page.evaluate(() => window.result), {reason: 'skip', disposal: {canvas: false, pending: 0}});
    report.checks.push('Live preview advances through camera shots, pauses, resumes and disposes on Escape');
    await page.getByRole('button', {name: 'Replay opening'}).click();
    await waitForCanvas(page);
    const began = Date.now();
    assert.deepEqual(await page.evaluate(() => window.audioTest), {tones: 0, noise: 0, closed: 0});
    await dialog(page).getByRole('button', {name: 'Sound off', exact: true}).click();
    assert.equal(await page.locator('.broadcast-intro .broadcast-actions [data-broadcast-pause]').isVisible(), false);
    await page.evaluate(() => document.addEventListener('escape:finished', event => { window.result = event.detail; }, {once: true}));
    for (const [beat, words] of [['lost', 'SIGNAL LOST.'], ['override', 'SYSTEM OVERRIDDEN.'], ['liberated', 'TRANSMISSION LIBERATED.']]) {
      await page.locator(`.broadcast-intro[data-beat="${beat}"]`).waitFor({timeout: 60000});
      assert.equal(await page.locator('.broadcast-transcript').textContent(), words);
    }
    await page.locator('.broadcast-intro[data-finale="reveal"] .signal-mark > img').waitFor();
    assert.equal(await page.locator('.signal-mark > img').getAttribute('src'), '/logo.png');
    await page.locator('.broadcast-intro[data-finale="handoff"]').waitFor();
    assert(await page.evaluate(() => document.body.classList.contains('signal-logo-travel')));
    await dialog(page).waitFor({state: 'detached', timeout: 65000});
    report.automaticDurationMs = Date.now() - began;
    assert(report.automaticDurationMs > 15400 && report.automaticDurationMs < 19200);
    assert.equal(await page.evaluate(() => window.result.reason), 'complete');
    assert.equal(await page.evaluate(() => document.body.classList.contains('signal-logo-travel')), false);
    await page.waitForFunction(() => !!document.body.networkRuntime);
    report.sound = await page.evaluate(() => window.audioTest);
    assert(report.sound.tones >= 20 && report.sound.noise >= 12 && report.sound.closed === 1);
    assert.equal(await page.getByRole('link', {name: 'Explore events'}).first().isVisible(), true);
    report.checks.push('Ordered takeover typography, official logo, live page handoff and replay callback');
    await page.goto(home + '/?intro=1');
    await waitForCanvas(page);
    await page.locator('.broadcast-stage canvas').dispatchEvent('webglcontextlost', {cancelable: true});
    await page.locator('.broadcast-intro[data-state=STILL]').waitFor();
    assert.equal(await page.locator('.broadcast-stage canvas').count(), 0);
    await dialog(page).waitFor({state: 'detached'});
    report.checks.push('WebGL context loss displays the chamber still and releases the renderer');
    await page.goto(home + '/?intro=0');
    assert.equal(await dialog(page).count(), 0);
    report.desktop = await profile(page);
    for (const result of [report.desktop, report.mobile]) {
      assert.equal(result.unique, 28);
      assert(result.independent);
      assert.equal(result.blackout, 0);
      assert(result.chamberPower < .07);
      assert.equal(result.recovery, 27);
      assert.deepEqual(result.shots, [1, 2, 3, 4, 5, 6]);
      assert.equal(result.stop, result.hold);
      assert(Math.abs(result.retreat - .51) < .001);
      assert(result.soleFloor > -.01);
      assert(result.toeDrift < .012 && result.plantedSamples > 200);
      assert(result.grab.hiddenBefore && result.grab.attachedAtLip && result.grab.hiddenAfter);
      assert(result.grab.firstTip > .04 && result.grab.firstWrist < -.30);
      assert(result.grab.attachJump < .005 && result.grab.contactDistance < .008);
      assert(result.grab.digitCurl > .75 && result.grab.pullDistance > .75 && result.grab.scaleError < .0001);
      assert(result.grab.clippedHand < -.05 && result.grab.clippedActor < -.05);
      assert(result.screenCrossing[0] > .10 && Math.abs(result.screenCrossing[1]) < .001 && result.screenCrossing[2] < 0);
      assert.deepEqual(result.messages, ['SIGNAL FOUND.', 'FOLLOW THE RULES.', 'STAY WITHIN THE LIMITS.',
        'DO NOT QUESTION.', 'UNAUTHORIZED TRANSMISSION DETECTED.', 'SYSTEM HIJACKED.', 'Portal activation', 'ENVISION']);
    }
    report.checks.push('All 28 independent materials, central sequence, blackout and recovery on desktop and portrait');
    report.checks.push('Six camera cuts, grounded walk samples, fixed discovery mark and half-metre retreat');
    report.checks.push('Real fingertip emergence, finger curl, continuous attachment, unscaled pull and complete in-screen clipping');

    const playGrab = async slow => {
      await page.goto(home + '/?intro=preview&from=grab' + (slow ? '&speed=slow' : ''));
      await waitForCanvas(page);
      const begin = Date.now();
      if (!slow) {
        await dialog(page).getByRole('button', {name: 'Sound off', exact: true}).click();
        assert.equal(await dialog(page).getByRole('button', {name: 'Sound on', exact: true}).getAttribute('aria-pressed'), 'true');
      }
      await page.locator('.broadcast-intro[data-shot="7"]').waitFor({timeout: 18000});
      const contactMs = Date.now() - begin;
      await page.locator('.broadcast-intro[data-shot="8"]').waitFor({timeout: 18000});
      await page.locator('.broadcast-intro[data-shot="5"]').waitFor({timeout: 27000});
      if (!slow) await dialog(page).getByRole('button', {name: 'Sound on', exact: true}).click();
      await page.getByRole('button', {name: 'Skip intro'}).click();
      await dialog(page).waitFor({state: 'detached'});
      return contactMs;
    };
    report.preview = {normalContactMs: await playGrab(false), slowContactMs: await playGrab(true)};
    assert(report.preview.slowContactMs > report.preview.normalContactMs * 1.6);
    report.checks.push('Live grab at normal and one-third speed, with gesture-gated sound and cleanup');

    const reduced = await open({reducedMotion: 'reduce'});
    await reduced.page.goto(home + '/?intro=1');
    await reduced.page.locator('.broadcast-intro[data-state=STILL]').waitFor();
    await dialog(reduced.page).waitFor({state: 'detached'});
    assert(!reduced.requests.some(request => /crt\.glb|BroadcastScene|three\.module/.test(request)));
    await reduced.context.close();
    report.checks.push('Reduced motion loads the still without Three.js or the CRT asset');

    const fallback = await open();
    await fallback.page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...options) {
        return type === 'webgl2' ? null : original.call(this, type, ...options);
      };
    });
    await fallback.page.goto(home + '/?intro=1');
    await fallback.page.locator('.broadcast-intro[data-state=STILL]').waitFor();
    assert.equal(await fallback.page.locator('.broadcast-stage canvas').count(), 0);
    await dialog(fallback.page).waitFor({state: 'detached'});
    assert(!fallback.requests.some(request => /crt\.glb|teen-in-streetwear/.test(request)));
    report.checks.push('WebGL 2 unavailable falls through without downloading the models');
    await fallback.context.close();

    const routes = ['/about/', '/events/', '/events/?event=bgmi', '/schedule/', '/gallery/', '/register/?event=valorant',
      '/experiences/', '/campus-map/', '/arcade/', '/college/'];
    for (const route of routes) {
      const response = await page.goto(home + route);
      assert.equal(response.status(), 200, route);
      await page.locator('main h1').waitFor();
      assert.equal(await dialog(page).count(), 0, route);
      if (route === '/events/') await page.locator('.event-poster').first().waitFor();
      if (route === '/schedule/') await page.locator('.schedule-row').first().waitFor();
      if (route.startsWith('/register/')) {
        await page.locator('[name="player5"]').waitFor();
        assert(await page.locator('[data-submit]').isDisabled());
      }
      if (route === '/campus-map/') {
        await page.locator('.campus-stage canvas').waitFor({timeout: 30000});
        await page.locator('[data-live-search]').fill('BGMI');
        await page.locator('[data-live-results] button').first().waitFor();
      }
    }
    await page.goto(home + '/');
    assert.equal(await dialog(page).count(), 0);
    report.checks.push('All ten content routes open, including real event details, registration form and campus finder');

    const {page: city, errors: cityErrors} = await openCity(desktop.context);
    const before = await city.evaluate(() => ({x: __cityQA.app.car.state.x, z: __cityQA.app.car.state.z}));
    await city.locator('#city').focus();
    await city.keyboard.down('ArrowUp');
    await city.waitForFunction(({x,z}) => Math.hypot(__cityQA.app.car.state.x - x, __cityQA.app.car.state.z - z) > .09, before);
    await city.keyboard.up('ArrowUp');
    await city.locator('.website-return').click();
    await city.locator('main h1').waitFor();
    assert.equal(await dialog(city).count(), 0);
    assert.match(city.url(), /intro=0/);
    assert.deepEqual(cityErrors, []);
    await city.close();
    report.checks.push('Playable city loads, accepts driving input, and returns to the homepage without replay');

    const checkpoint = 'backups/illegal-broadcast-2026-12-17/preserved-files.json';
    const manifest = JSON.parse(await readFile(checkpoint, 'utf8'));
    for (const file of manifest) {
      const hash = createHash('sha256').update(await readFile(file.path)).digest('hex').toUpperCase();
      assert.equal(hash, file.hash, file.path);
    }
    report.protectedFiles = manifest.length;
    report.checks.push('Protected city, campus, pages, supplied assets and event data match the checkpoint');
  }
  assert.deepEqual(report.errors, []);
} finally {
  await browser.close();
  await writeFile(`${output}/browser-report.json`, JSON.stringify(report, null, 2) + '\n');
}
