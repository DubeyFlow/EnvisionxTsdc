import {mkdir, writeFile} from 'node:fs/promises';
import {launchBrowser, localContext} from './browser-harness.mjs';

const output = 'artifacts/fourth-wall';
await mkdir(output, {recursive: true});
const browser = await launchBrowser();
const report = [];
try {
  for (const [name, viewport] of [['desktop', {width: 1440, height: 900}], ['portrait', {width: 390, height: 844}]]) {
    const {context} = await localContext(browser, {viewport, hasTouch: name === 'portrait', isMobile: name === 'portrait'});
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', item => { if (item.type() === 'error') errors.push(item.text()); });
    await page.goto('http://127.0.0.1:8000/?intro=0');
    await page.evaluate(async () => {
      const {FourthWallScene} = await import('/src/festival/intro/fourth-wall/FourthWallScene.js');
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = '/src/festival/intro/fourth-wall/film.css';
      document.head.append(link);
      await new Promise(resolve => { link.onload = resolve; });
      const preview = document.createElement('dialog');
      preview.className = 'escape-intro fourth-wall';
      preview.innerHTML = '<div class="film-matte"></div><header class="film-header"><span>ENVISION / FOURTH WALL</span><div><button>Skip intro ↗</button></div></header><div class="film-window"><div class="film-screen"><div class="film-image"></div><svg class="film-border" viewBox="0 0 1000 600" preserveAspectRatio="none"><path d="M0 0H1000V600H0Z"/><path class="film-corner" d="M0 58V0H72M928 0H1000V58M1000 542V600H928M72 600H0V542"/></svg></div></div><span class="film-footnote">Studio Lane</span>';
      document.body.append(preview);
      preview.showModal();
      window.filmStill = new FourthWallScene(preview.querySelector('.film-image'), {signal: new AbortController().signal});
      await window.filmStill.load();
      await document.fonts.ready;
    });
    const stills = [
      ['silence', {state: 'SILENCE', time: 2, pose: {x: -1.45, z: 1.09, yaw: 2.46, arm: .14, walk: 0, stride: 0, notice: .37, tension: 0, showCan: true}}],
      ['anomaly', {state: 'GRAFFITI_ANOMALY', time: 2.55, stroke: 1, growth: .91, pose: {x: -1.45, z: 1.09, yaw: 2.75, arm: .88, walk: 0, stride: 0, notice: 0, tension: 0}}],
      ['contact', {state: 'INTERACTION_READY', time: 0, stroke: 1, growth: 1, lift: 1, pose: {x: -.93, z: 1.63, yaw: .52, arm: 0, walk: 0, stride: 0, notice: .20, tension: 0, showCan: true, reach: 1}}],
    ];
    for (const [shot, parameters] of stills) {
      const metrics = await page.evaluate(input => {
        const scene = window.filmStill;
        scene.render(input, .5);
        const contact = scene.actor.contactPoint.clone().project(scene.camera);
        return {contact: [(contact.x + 1) / 2, (1 - contact.y) / 2], calls: scene.renderer.info.render.calls};
      }, parameters);
      await page.screenshot({path: `${output}/stills-${name}-${shot}.png`});
      report.push({name, shot, ...metrics, errors: [...errors]});
    }
    await page.evaluate(() => window.filmStill.dispose());
    await context.close();
  }
} finally {
  await writeFile(output + '/stills.json', JSON.stringify(report, null, 2));
  await browser.close();
}
console.log(report);
