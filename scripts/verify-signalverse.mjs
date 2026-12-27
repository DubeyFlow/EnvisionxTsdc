import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {extname} from 'node:path';
import {launchBrowser} from './browser-harness.mjs';

const origin = 'http://127.0.0.1:8000';
const output = 'artifacts/signalverse-b';
const mime = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json',
  '.glb':'model/gltf-binary','.ttf':'font/ttf','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'};
const report = {shots: [], errors: []};
const browser = await launchBrowser();
await mkdir(output, {recursive: true});
const captureOnly = process.argv.includes('--stills');

async function setup(viewport) {
  const portrait = viewport.width < 700;
  const context = await browser.newContext({viewport, isMobile: portrait, hasTouch: portrait});
  await context.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.protocol === 'blob:') return route.continue();
    let file = decodeURIComponent(url.pathname).slice(1);
    if (url.origin === origin) {
      if (url.pathname.endsWith('/')) file += 'index.html';
    } else if (url.origin === 'https://cdn.jsdelivr.net' && file.startsWith('npm/three@0.170.0/')) {
      file = 'node_modules/three/' + file.slice('npm/three@0.170.0/'.length);
    } else if (url.origin === 'https://cdn.jsdelivr.net' && file === 'npm/gsap@3.12.5/+esm') {
      return route.fulfill({contentType: 'text/javascript', body: `export {gsap} from '${origin}/node_modules/gsap/index.js';`});
    } else return route.abort();
    if (file.split('/').includes('..')) return route.abort();
    try {
      await route.fulfill({body: await readFile(file), contentType: mime[extname(file)] ?? 'application/octet-stream'});
    } catch {
      await route.fulfill({status: 404, body: 'Not found'});
    }
  });
  const page = await context.newPage();
  page.on('pageerror', error => report.errors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error' || message.text().includes('broadcast switched')) report.errors.push(message.text());
  });
  return {context, page};
}

async function shot(page, name, beat, index) {
  await page.goto(origin + '/?intro=preview&shot=' + beat);
  const dialog = page.locator('.broadcast-intro[data-state="PREVIEW"]');
  await dialog.waitFor({timeout: 24000});
  assert.equal(await dialog.getAttribute('data-count'), '28', name);
  assert.equal(await dialog.getAttribute('data-shot'), String(index), name);
  assert.deepEqual(report.errors, [], name);
  await page.screenshot({path: `${output}/${name}.png`});
  report.shots.push(name);
}

async function parity(page) {
  await page.goto(origin + '/?intro=0');
  return page.evaluate(async () => {
    const {createBroadcast} = await import('/src/festival/intro/broadcast/BroadcastScene.js');
    const {STILL_TIMES} = await import('/src/festival/intro/broadcast/CameraTiming.js');
    const {Vector3} = await import('three');
    const vector = target => target.getWorldPosition(new Vector3()).toArray();
    const result = [];
    for (const art of ['original', 'signalverse']) {
      const host = document.createElement('div');
      host.style.cssText = 'position:fixed;inset:0;z-index:9999';
      document.body.append(host);
      const abort = new AbortController();
      const view = await createBroadcast(host, {signal: abort.signal, low: innerWidth < 700, onLoss() {}, art});
      try {
        const states = ['entrance','stranger','tracking','discovery','rules','hijack','reaction','contact','crossing','portal']
          .map(key => {
            const shot = view.frame(STILL_TIMES[key]);
            return [shot, view.broadcast.message, vector(view.stranger.root), vector(view.stranger.torso),
              vector(view.grab.signal.attachment), view.grab.attached,
              ...view.grab.signal.digits.map(digit => vector(digit.tip))];
          });
        const receivers = [...view.broadcast.screens.values()].map(screen => vector(screen.mesh));
        view.frame(STILL_TIMES.tracking);
        result.push({state: {states, receivers}, calls: view.info.render.calls, triangles: view.info.render.triangles});
      } finally {
        abort.abort();
        view.dispose();
        host.remove();
      }
    }
    return result;
  });
}

const physical = [
  ['01-entrance','entrance',1], ['02-stranger','stranger',2], ['03-tracking','tracking',3],
  ['04-discovery','discovery',4], ['05-broadcast','rules',5], ['06-hijack','hijack',5],
  ['07-emergence','reaction',6], ['08-contact','contact',7],
  ['09-crossing','crossing',8], ['10-portal','portal',8],
];
try {
  const desktop = await setup({width:1440,height:900});
  for (const [name, beat, index] of physical) await shot(desktop.page, name, beat, index);
  for (const beat of ['tunnel','reveal','handoff']) await shot(desktop.page, beat, beat, 8);
  const phone = await setup({width:390,height:844});
  for (const [name, beat, index] of physical.filter((_, i) => i !== 5 && i !== 8)) {
    await shot(phone.page, 'portrait-' + name, beat, index);
  }
  await phone.page.getByRole('button', {name:'Skip intro'}).tap();
  await phone.page.locator('.broadcast-intro').waitFor({state:'detached'});
  if (!captureOnly) {
    const [baseline, art] = await parity(desktop.page);
    assert.deepEqual(art.state, baseline.state);
    report.tracking = {
      original: {calls: baseline.calls, triangles: baseline.triangles},
      signalverse: {calls: art.calls, triangles: art.triangles},
    };
    const [mobileBaseline, mobileArt] = await parity(phone.page);
    assert.deepEqual(mobileArt.state, mobileBaseline.state);
    report.preserved = '28 CRT positions, actor root, torso and grab transforms, finger positions, shot IDs and screen cues matched at both viewports.';
    await desktop.page.addInitScript(() => {
      document.addEventListener('escape:finished', e => { window.result = e.detail; }, {once:true});
    });
    await desktop.page.goto(origin + '/?intro=1');
    await desktop.page.locator('.broadcast-intro[data-state="PREVIEW"] canvas').first().waitFor();
    await desktop.page.locator('.broadcast-intro').waitFor({state:'detached', timeout:32000});
    assert.equal(await desktop.page.evaluate(() => window.result.reason), 'complete');
    assert.deepEqual(await desktop.page.evaluate(() => window.result.disposal), {canvas:false, pending:0});
    await desktop.page.locator('.network-hero h1').waitFor();
    report.playback = 'Full active cinematic completes and disposes the renderer before returning to the existing homepage.';
  }
  const saved = JSON.parse(await readFile('backups/signalverse-checkpoint-a-2026-12-17/preserved-files.json', 'utf8'));
  const protectedFiles = saved.filter(row => row.path !== 'src/festival/intro/broadcast/BroadcastScene.js');
  for (const {path, hash} of protectedFiles) {
    assert.equal(createHash('sha256').update(await readFile(path)).digest('hex').toUpperCase(), hash, path);
  }
  report.protectedFiles = protectedFiles.length;
  assert.deepEqual(report.errors, []);
} finally {
  await browser.close();
  await writeFile(`${output}/browser-report.json`, JSON.stringify(report,null,2) + '\n');
}
