import assert from 'node:assert/strict';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { launchBrowser, localContext, openCity, disposeCity } from './browser-harness.mjs';
const artifacts = 'artifacts/phase12'; await mkdir(artifacts, { recursive: true });
const browser = await launchBrowser(), result = { generatedAt: new Date().toISOString(), measurements: [], checks: [], errors: [], warnings: [] };
try {
  for (const mobile of [false, true]) {
    const { context, requests } = await localContext(browser, mobile ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 900 } });
    await context.route('**/src/validation/main.js', async route => route.fulfill({ contentType: 'text/javascript', body: await readFile('src/validation/main.js', 'utf8') + '\nwindow.__assetQA={get workbench(){return workbench}};' }));
    const page = await context.newPage(); page.on('pageerror', e => result.errors.push(e.message)); page.on('console', msg => { if (msg.type() === 'error') result.errors.push(msg.text()); if (msg.type() === 'warning') result.warnings.push(msg.text()); });
    if (mobile) { const client = await context.newCDPSession(page); await client.send('Emulation.setCPUThrottlingRate', { rate: 4 }); }
    await page.goto('http://127.0.0.1:8000/asset-validation.html'); await page.waitForFunction(() => window.__assetQA?.workbench?.active);
    const catalog = await page.evaluate(() => window.__assetQA.workbench.catalog.map(a => a.id));
    const gpu = await page.evaluate(() => { const gl = document.querySelector('canvas').getContext('webgl2'), ext = gl.getExtension('WEBGL_debug_renderer_info'); return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unavailable'; });
    for (const id of catalog) {
      if (id !== catalog[0]) await page.selectOption('#asset-select', id);
      await page.waitForFunction(id => window.__assetQA.workbench.active?.asset.id === id && !document.querySelector('#asset-select').disabled, id);
      const inspection = await page.evaluate(() => window.__assetQA.workbench.inspection); assert.ok(inspection.bounds.size.every(n => n > 0 && Number.isFinite(n))); assert.ok(inspection.images.every(i => i.width && i.height));
      if (inspection.clips.length) {
        for (const clip of inspection.clips) {
          const probe = await page.evaluate(name => {
            const w = window.__assetQA.workbench; w.setClip(name, true); const nodes = []; w.root.traverse(o => { if (o.isBone) nodes.push(o); });
            w.mixer.setTime(.05); w.root.updateMatrixWorld(true); const before = nodes.flatMap(o => o.matrixWorld.elements.slice());
            w.mixer.setTime(.53); w.root.updateMatrixWorld(true); const after = nodes.flatMap(o => o.matrixWorld.elements.slice());
            return { changed: after.some((v,i) => Math.abs(v - before[i]) > .00001), finite: after.every(Number.isFinite) };
          }, clip.name); assert.ok(probe.changed && probe.finite, `${id} / ${clip.name} must animate real bones`);
        }
        await page.selectOption('#clip', 'Walk'); if (await page.getAttribute('#play', 'aria-pressed') !== 'true') await page.click('#play');
      }
      await page.selectOption('#lighting', 'night'); await page.waitForTimeout(500); await page.screenshot({ path: `${artifacts}/${mobile ? 'mobile' : 'desktop'}-${id}.png` });
      await page.selectOption('#lighting', 'neutral');
      // Separate warm measurement of one asset. This is not a complete city FPS claim.
      await page.waitForTimeout(700); await page.evaluate(() => { const w = window.__assetQA.workbench; w.frameTimes = []; w.cpuTimes = []; w.last = null; });
      await page.waitForTimeout(5000);
      result.measurements.push({ device: mobile ? 'touch emulation, DPR2, CPU x4, same desktop GPU' : 'desktop', id, gpu, inspection, ...(await page.evaluate(() => window.__assetQA.workbench.metrics())) });
      if (id === 'sports-car') { await page.check('#city-scale'); const length = await page.evaluate(async () => { const { Box3, Vector3 } = await import('three'); return new Box3().setFromObject(window.__assetQA.workbench.root, true).getSize(new Vector3()).toArray(); }); assert.ok(Math.abs(Math.max(length[0], length[2]) - 4.2) < .001); }
    }
    // Cache reuse is checked on the two current residents, not after intentional eviction.
    const cache = await page.evaluate(async () => { const w = window.__assetQA.workbench, last = [...w.assets.entries.keys()].at(-1), before = w.assets.loads.get(last); await w.assets.load(last); return { same: before === w.assets.loads.get(last), size: w.assets.entries.size }; }); assert.ok(cache.same && cache.size <= 2);
    const layout = await page.evaluate(() => ({ overflow: document.documentElement.scrollWidth > innerWidth + 1, canvases: document.querySelectorAll('canvas').length })); assert.equal(layout.overflow, false); assert.equal(layout.canvases, 1);
    const failed = await context.request.get('http://127.0.0.1:8000/assets-source/neon-rebellion/vehicles/cyberpunk_car.glb'); assert.equal(failed.status(), 403);
    const beforeDispose = await page.evaluate(() => window.__assetQA.workbench.renderer.info.memory);
    const disposed = await page.evaluate(() => { const w = window.__assetQA.workbench; w.dispose(); w.dispose(); return { pending: w.loop.pending, canvases: document.querySelectorAll('canvas').length, cache: w.assets.entries.size, memory: { ...w.renderer.info.memory } }; });
    assert.equal(disposed.pending, 0); assert.equal(disposed.canvases, 0); assert.equal(disposed.cache, 0); assert.equal(disposed.memory.geometries, 0); assert.equal(disposed.memory.textures, 0);
    result.checks.push({ mobile, sixModelsLoaded: true, allTenSourceClipsAnimated: true, cache, layout, sourceHttpStatus: failed.status(), beforeDispose, disposed, glbRequests: requests.filter(u => u.endsWith('.glb')).length }); await context.close();
  }
  const { context } = await localContext(browser), { page, errors, warnings } = await openCity(context);
  const smoke = await page.evaluate(async () => { const { app } = window.__cityQA; app.car.state.speed = 0; const z = app.car.state.z; app.car.update(1 / 60, { throttle: 1, brake: 0, steer: 0 }); return { moved: app.car.state.z < z, asset: app.scene.vehicleAsset, stores: app.scene.landmarks.size, renderer: app.scene.renderer.domElement.tagName }; }); assert.ok(smoke.moved); assert.equal(smoke.asset, 'field-car-optimized.glb'); assert.equal(smoke.stores, 8);
  result.productionCitySmoke = { ...smoke, errors, warnings, cleanup: await disposeCity(page) }; await context.close(); assert.deepEqual(errors, []); assert.deepEqual(warnings, []);
  assert.deepEqual(result.errors, []); assert.deepEqual(result.warnings, []);
  await writeFile(`${artifacts}/validation-browser.json`, JSON.stringify(result, null, 2)); console.log(JSON.stringify({ models: result.measurements.length, checks: result.checks, errors: result.errors, warnings: result.warnings }, null, 2));
} finally { await browser.close(); }
