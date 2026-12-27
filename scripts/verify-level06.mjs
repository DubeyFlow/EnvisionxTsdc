import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {extname} from 'node:path';
import {launchBrowser} from './browser-harness.mjs';
import {levelPlan} from '../src/campus/level06/plan.js';
import {circulation, rooms, scale, source, walls, wallSegments} from '../src/campus/level06/layout.js';

const origin = 'http://127.0.0.1:8000';
const route = '/campus-map/level-06/';
const out = 'artifacts/live-campus-2';
const archive = 'backups/live-campus-2-checkpoints-ab-2026-12-17';
const browser = await launchBrowser();
const report = {errors:[], views:{}};
const mime = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json',
  '.ttf':'font/ttf','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.glb':'model/gltf-binary'};
await mkdir(out,{recursive:true});

async function open(viewport,{fallback=false}={}) {
  const mobile = viewport.width<650;
  const context = await browser.newContext({viewport,isMobile:mobile,hasTouch:mobile,deviceScaleFactor:mobile?2:1});
  await context.route('**/*',async handler=>{
    const url = new URL(handler.request().url());
    let file = decodeURIComponent(url.pathname).slice(1);
    if (url.origin===origin) {
      if (url.pathname.endsWith('/')) file += 'index.html';
    } else if (url.origin==='https://cdn.jsdelivr.net'&&file.startsWith('npm/three@0.170.0/')) {
      file = 'node_modules/three/' + file.slice('npm/three@0.170.0/'.length);
    } else if (url.origin==='https://cdn.jsdelivr.net'&&file==='npm/gsap@3.12.5/+esm') {
      return handler.fulfill({contentType:'text/javascript',body:`export {gsap} from '${origin}/node_modules/gsap/index.js';`});
    } else return handler.abort();
    if (file.split('/').includes('..')) return handler.abort();
    try {
      await handler.fulfill({body:await readFile(file),contentType:mime[extname(file)]??'application/octet-stream'});
    } catch {
      await handler.fulfill({status:404,body:'Not found'});
    }
  });
  const page = await context.newPage();
  if (fallback) await page.addInitScript(()=>{
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(type,...options) {
      return type.startsWith('webgl')?null:original.call(this,type,...options);
    };
  });
  page.on('pageerror',error=>report.errors.push(error.message));
  page.on('console',entry=>{
    if (entry.type()==='error'&&!(fallback&&entry.text().includes('Error creating WebGL context'))) {
      report.errors.push(entry.text());
    }
  });
  return {page,context};
}

function geometryAudit() {
  assert.equal(rooms.filter(room=>room.kind==='classroom').length,14);
  assert.deepEqual(rooms.filter(room=>room.kind==='classroom').map(room=>room.label),
    Array.from({length:14},(_,index)=>String(index+601)));
  for (const kind of ['stairs','washroom','lift']) assert.equal(rooms.filter(room=>room.kind===kind).length,2,kind);
  assert.equal(rooms.filter(room=>room.kind==='unconfirmed'&&!room.label).length,4);
  assert.equal(walls.find(wall=>wall.axis==='x'&&wall.position===858&&wall.start===526).openings.length,3);
  const zones = [...rooms.map(room=>room.bounds),...circulation];
  for (const [i,[x,z,r,b]] of zones.entries()) {
    assert.ok(r>x&&b>z);
    for (const [x2,z2,r2,b2] of zones.slice(i+1)) {
      assert.ok(Math.min(r,r2)<=Math.max(x,x2)||Math.min(b,b2)<=Math.max(z,z2),'Floor finishes overlap');
    }
  }
  for (const wall of walls) {
    const segments = wallSegments(wall);
    for (const [i,part] of segments.entries()) {
      assert.ok(part.end>part.start&&part.end<=wall.end,'Valid wall segment range');
      assert.equal(part.start,i===0?wall.start:segments[i-1].end,'Continuous wall decomposition');
    }
  }
  assert.equal((source.hallInside[2]-source.hallInside[0])*scale[0],source.hallMetres[0]);
  assert.equal((source.hallInside[3]-source.hallInside[1])*scale[1],source.hallMetres[1]);
}

async function captureModel(page,name) {
  await page.goto(origin+route);
  await page.locator('[data-model] canvas').waitFor();
  await page.waitForFunction(()=>!!document.querySelector('.level06-label')?.style.left);
  await page.evaluate(()=>document.fonts.ready);
  assert.equal(await page.locator('.level06-label').count(),15);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.screenshot({path:`${out}/${name}.png`,fullPage:true});
  report.views[name] = await page.evaluate(async ()=>{
    const {createLevelScene} = await import('/src/campus/level06/scene.js');
    const host = document.createElement('div');
    host.style.cssText = 'width:'+document.querySelector('[data-model]').clientWidth+'px;height:400px;position:fixed;left:-4000px';
    document.body.append(host);
    const scene = createLevelScene(host);
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    const stats = scene.stats();
    scene.dispose();
    assertRemoved(host);
    host.remove();
    return stats;
    function assertRemoved(host) {
      if (host.querySelector('canvas')) throw new Error('Canvas remained after dispose');
    }
  });
  assert.equal(report.views[name].orthographic,true);
  assert.ok(report.views[name].drawCalls>0);
}

try {
  geometryAudit();
  const desktop = await open({width:1440,height:960});
  await captureModel(desktop.page,'desktop-isometric');
  await desktop.page.getByRole('button',{name:'Top-down plan'}).click();
  await desktop.page.getByRole('img',{name:/Level 06 traced plan/}).waitFor();
  await desktop.page.screenshot({path:out+'/top-down.png',fullPage:true});
  await desktop.page.getByRole('button',{name:'3D cutaway'}).click();
  await desktop.page.locator('[data-model] canvas').waitFor();
  const phone = await open({width:390,height:844});
  await captureModel(phone.page,'mobile-isometric');
  const fallback = await open({width:390,height:844},{fallback:true});
  await fallback.page.goto(origin+route);
  await fallback.page.getByRole('status').waitFor();
  await fallback.page.getByRole('img',{name:/Level 06 traced plan/}).waitFor();
  assert.equal(await fallback.page.getByRole('button',{name:'3D cutaway'}).isDisabled(),true);
  assert.equal(await fallback.page.locator('canvas').count(),0);
  await fallback.page.screenshot({path:out+'/mobile-fallback.png',fullPage:true});
  report.fallback = 'Shared top-down geometry and labels render when WebGL is blocked.';
  await desktop.page.goto(origin+'/campus-map/');
  const link = desktop.page.getByRole('link',{name:/real Level 06 reconstruction/});
  await link.waitFor();
  assert.equal(await link.getAttribute('href'),route);
  await link.click();
  await desktop.page.getByRole('heading',{name:'LIVE CAMPUS.'}).waitFor();
  report.entry = 'Existing Campus Map links to the isolated Level 06 review.';

  await desktop.page.goto(origin+route+'?view=plan');
  const reference = await readFile(out+'/rectified-reference.png','base64');
  await desktop.page.setContent(`<style>body{margin:0;background:#fff;font:15px system-ui}main{width:1100px;display:flex;gap:10px}figure{width:545px;margin:0}figcaption{padding:9px 14px;font-weight:bold}figure>div{position:relative}img,svg{display:block;width:100%;height:auto}svg{position:absolute;inset:0}</style><main><figure><figcaption>RECTIFIED PHOTOGRAPH</figcaption><div><img src="data:image/png;base64,${reference}"></div></figure><figure><figcaption>WALL TRACE ON RECTIFIED PHOTOGRAPH</figcaption><div><img src="data:image/png;base64,${reference}">${levelPlan({overlay:true})}</div></figure></main>`);
  await desktop.page.locator('main').screenshot({path:out+'/reference-comparison.png'});

  const manifest = JSON.parse(await readFile(archive+'/preserved-files.json','utf8'));
  for (const {path,hash} of manifest) {
    assert.equal(createHash('sha256').update(await readFile(path)).digest('hex').toUpperCase(),hash,path);
  }
  report.protectedFiles = manifest.length;
  assert.deepEqual(report.errors,[]);
} finally {
  await browser.close();
  await writeFile(out+'/review-report.json',JSON.stringify(report,null,2)+'\n');
}
