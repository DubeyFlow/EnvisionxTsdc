import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {extname} from 'node:path';
import {launchBrowser} from './browser-harness.mjs';

const origin = 'http://127.0.0.1:8000';
const output = 'artifacts/signalverse-a';
const types = {'.html': 'text/html', '.js': 'text/javascript', '.glb': 'model/gltf-binary', '.ttf': 'font/ttf', '.svg': 'image/svg+xml'};
const report = {shots: [], errors: []};
const browser = await launchBrowser();
await mkdir(output, {recursive: true});

async function capture(name, viewport, original = false) {
  const context = await browser.newContext({viewport});
  await context.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.protocol === 'blob:') return route.continue();
    if (url.origin !== origin) return route.abort();
    const file = url.pathname.endsWith('/') ? url.pathname.slice(1) + 'index.html' : url.pathname.slice(1);
    try {
      await route.fulfill({body: await readFile(file), contentType: types[extname(file)] ?? 'application/octet-stream'});
    } catch {
      await route.fulfill({status: 404, body: 'Not found'});
    }
  });
  try {
    const page = await context.newPage();
    page.on('pageerror', error => report.errors.push(error.message));
    page.on('console', message => {
      if (message.type() === 'error' || message.text().includes('frame could not be rendered')) report.errors.push(message.text());
    });
    await page.goto(origin + '/signalverse/' + (original ? '?look=original' : ''));
    const ready = page.locator(`#proof[data-ready="${original ? 'original' : 'signalverse'}"]`);
    await ready.waitFor({timeout: 22000});
    assert.equal(await ready.getAttribute('data-receivers'), '28');
    assert.equal(await page.locator('#proof canvas').count(), 1);
    await page.addStyleTag({content: 'header { visibility: hidden; }'});
    await page.screenshot({path: `${output}/${name}.png`});
    report.shots.push({name, viewport, drawCalls: Number(await ready.getAttribute('data-calls'))});
  } finally {
    await context.close();
  }
}

try {
  await capture('tracking-original', {width: 1440, height: 900}, true);
  await capture('tracking-signalverse', {width: 1440, height: 900});
  await capture('tracking-portrait', {width: 390, height: 844});
  const hashes = JSON.parse(await readFile('backups/signalverse-checkpoint-a-2026-12-17/preserved-files.json', 'utf8'));
  for (const {path, hash} of hashes) {
    assert.equal(createHash('sha256').update(await readFile(path)).digest('hex').toUpperCase(), hash, path);
  }
  report.protected = hashes.length;
  assert.deepEqual(report.errors, []);
} finally {
  await browser.close();
  await writeFile(`${output}/browser-report.json`, JSON.stringify(report, null, 2) + '\n');
}
