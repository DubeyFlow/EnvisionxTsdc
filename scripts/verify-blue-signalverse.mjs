import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {extname} from 'node:path';
import {launchBrowser,openCity} from './browser-harness.mjs';

const origin = 'http://127.0.0.1:8000';
const output = 'artifacts/blue-signalverse';
const mime = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json',
  '.glb':'model/gltf-binary','.ttf':'font/ttf','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp',
  '.jpg':'image/jpeg','.jpeg':'image/jpeg','.wasm':'application/wasm'};
const report = {shots: [], errors: []};
const browser = await launchBrowser();
await mkdir(output, {recursive: true});
const captureOnly = process.argv.includes('--stills');
const checksOnly = process.argv.includes('--checks');

async function setup(viewport,{motion='no-preference',failed}={}) {
  const portrait = viewport.width < 700;
  const context = await browser.newContext({viewport, isMobile: portrait, hasTouch: portrait,
    reducedMotion:motion,deviceScaleFactor:portrait?2:1});
  const requests=[];
  await context.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.protocol === 'blob:') return route.continue();
    let file = decodeURIComponent(url.pathname).slice(1);
    requests.push(file);
    if (url.origin === origin) {
      if (url.pathname.endsWith('/')) file += 'index.html';
    } else if (url.origin === 'https://cdn.jsdelivr.net' && file.startsWith('npm/three@0.170.0/')) {
      file = 'node_modules/three/' + file.slice('npm/three@0.170.0/'.length);
    } else if (url.origin === 'https://cdn.jsdelivr.net' && file === 'npm/gsap@3.12.5/+esm') {
      return route.fulfill({contentType: 'text/javascript', body: `export {gsap} from '${origin}/node_modules/gsap/index.js';`});
    } else return route.abort();
    if (file.split('/').includes('..')) return route.abort();
    try {
      if(failed==='crt'&&file==='assets/models/broadcast/crt.glb')return route.fulfill({status:404});
      let body=await readFile(file);
      if(file==='src/city/main.js')body+='\nwindow.__cityQA={get app(){return app},intro,destinations,settings};';
      await route.fulfill({body, contentType: mime[extname(file)] ?? 'application/octet-stream'});
    } catch {
      await route.fulfill({status: 404, body: 'Not found'});
    }
  });
  const page = await context.newPage();
  await page.addInitScript(({disableWebGL})=>{
    window.soundProbe={started:0,closed:0,suspended:0};
    window.introResult=null;
    window.visualCues=[];
    new MutationObserver(records=>{
      for(const record of records){
        const value=record.target.getAttribute(record.attributeName);
        if(value&&!window.visualCues.includes(value))window.visualCues.push(value);
      }
    }).observe(document,{subtree:true,attributes:true,attributeFilter:['data-ink-beat','data-beat']});
    document.addEventListener('escape:finished',event=>{window.introResult=event.detail});
    const prototype=window.AudioContext?.prototype;
    if(prototype)for(const [method,key] of [['createOscillator','started'],['close','closed'],['suspend','suspended']]) {
      const original=prototype[method];
      prototype[method]=function(...args){window.soundProbe[key]++;return original.apply(this,args);};
    }
    if(disableWebGL){
      const get=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(type,...args){return type==='webgl2'?null:get.call(this,type,...args);};
    }
  },{disableWebGL:failed==='webgl'});
  page.on('pageerror', error => report.errors.push(error.message));
  page.on('console', message => {
    const value=message.text();
    if(failed&&(value.includes('broadcast switched')||value.includes('404')))return;
    if (message.type() === 'error' || value.includes('broadcast switched')) report.errors.push(value);
  });
  return {context, page, requests};
}

async function shot(page, name, beat, index) {
  await page.goto(origin + '/?intro=preview&shot=' + beat);
  const dialog = page.locator('.broadcast-intro[data-state="PREVIEW"]');
  await dialog.waitFor({timeout: 24000});
  assert.equal(await dialog.getAttribute('data-count'), '28', name);
  assert.equal(await dialog.getAttribute('data-shot'), String(index), name);
  assert.deepEqual(report.errors.map(error=>error.slice(0,460)), [], name);
  await page.screenshot({path: `${output}/${name}.png`});
  report.shots.push(name);
}

async function parity(page) {
  await page.goto(origin + '/?intro=0');
  return page.evaluate(async () => {
    const {createBroadcast} = await import('/src/festival/intro/broadcast/BroadcastScene.js');
    const {STILL_TIMES,GRAB_CONTACT} = await import('/src/festival/intro/broadcast/CameraTiming.js');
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
        const states = ['entrance','stranger','tracking','discovery','rules','hijack','reaction','impact','contact','crossing','portal']
          .map(key => {
            const shot = view.frame(STILL_TIMES[key]);
            return [shot, view.broadcast.message, vector(view.stranger.root), ['stranger','tracking'].includes(key)?'stepped skeletal pose':vector(view.stranger.torso),
              vector(view.grab.signal.attachment), view.grab.attached,
              ...view.grab.signal.digits.map(digit => vector(digit.tip))];
          });
        const receivers = [...view.broadcast.screens.values()].map(screen => vector(screen.mesh));
        view.frame(GRAB_CONTACT);
        const contact=vector(view.grab.signal.attachment).map((x,i)=>x-vector(view.stranger.torso)[i]);
        const contactError=Math.hypot(...contact);
        const intervals=[];
        if(art==='signalverse')await new Promise(resolve=>{
          let last;
          function measure(now){
            if(last!==undefined)intervals.push(now-last);
            last=now;
            view.frame(9+intervals.length/60);
            if(intervals.length<48)requestAnimationFrame(measure);else resolve();
          }
          requestAnimationFrame(measure);
        });
        intervals.sort((a,b)=>a-b);
        view.frame(STILL_TIMES.tracking);
        result.push({state: {states, receivers},contactError,calls:view.info.render.calls,triangles:view.info.render.triangles,
          dpr:view.dpr,frameIntervals:intervals.length?{samples:48,medianMs:intervals[24],p95Ms:intervals[45]}:undefined});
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
  ['04-discovery','discovery',4], ['05-signal-found','signal',5], ['05-broadcast','rules',5], ['06-hijack','hijack',5],
  ['07-emergence','reaction',6], ['08-impact','impact',7], ['08-contact','contact',7],
  ['09-pull','pull',8], ['09-crossing','crossing',8], ['10-portal','portal',8],
];
const opened=page=>page.locator('.broadcast-intro[data-state=PREVIEW]');
const closed=page=>page.locator('.broadcast-intro').waitFor({state:'detached',timeout:35000});
const endpoint=page=>page.evaluate(()=>window.introResult);
async function skip(page){
  await page.getByRole('button',{name:'Skip intro'}).click();
  await closed(page);
  assert.equal((await endpoint(page)).reason,'skip');
}
try {
  const desktop = await setup({width:1440,height:900});
  const phone = await setup({width:390,height:844});
  if(checksOnly){
    report.shots=JSON.parse(await readFile(output+'/browser-report.json','utf8')).shots;
  }else{
    for (const [name, beat, index] of physical) await shot(desktop.page, name, beat, index);
    for (const beat of ['tunnel','override','climax','assembly','reveal','handoff']) await shot(desktop.page, beat, beat, 8);
    for (const [name, beat, index] of physical.filter(([name])=>!['05-signal-found','08-contact','09-crossing','10-portal'].includes(name))) {
      await shot(phone.page, 'portrait-' + name, beat, index);
    }
    for(const beat of ['climax','reveal'])await shot(phone.page,'portrait-'+beat,beat,8);
    await skip(phone.page);
  }
  if (!captureOnly) {
    const [baseline, art] = await parity(desktop.page);
    assert.deepEqual(art.state, baseline.state);
    assert.ok(art.contactError<.008);
    report.tracking = {
      original: {calls: baseline.calls, triangles: baseline.triangles},
      desktop: {calls: art.calls, triangles: art.triangles, contactError:art.contactError, dpr:art.dpr,frameIntervals:art.frameIntervals},
    };
    const [mobileBaseline, mobileArt] = await parity(phone.page);
    assert.deepEqual(mobileArt.state, mobileBaseline.state);
    report.tracking.mobile={calls:mobileArt.calls,triangles:mobileArt.triangles,contactError:mobileArt.contactError,dpr:mobileArt.dpr,
      frameIntervals:mobileArt.frameIntervals};
    report.preserved = '28 CRT positions, actor root, unstepped torso and grab transforms, finger positions, shot IDs and screen cues matched at both viewports.';
    await verifyPlayback(desktop,phone);
    await verifyFallbacks();
    await verifyRoutes(desktop);
  }
  const saved = JSON.parse(await readFile('backups/blue-signalverse-final-2026-12-18/preserved-files.json', 'utf8'));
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

async function verifyPlayback(desktop,phone) {
  const p=desktop.page;
  await p.bringToFront();
  await p.goto(origin+'/?intro=1');
  await opened(p).waitFor();
  const began=Date.now();
  assert.equal(await p.evaluate(()=>soundProbe.started),0);
  await p.getByRole('button',{name:'Sound off',exact:true}).click();
  await p.waitForFunction(()=>visualCues.includes('contact')&&visualCues.includes('break-the-frame'),null,{timeout:30000});
  await p.locator('.broadcast-intro[data-finale="reveal"] .signal-mark > img').waitFor();
  assert.equal(await p.locator('.signal-mark > img').getAttribute('src'),'/logo.png');
  await closed(p);
  assert.deepEqual(await endpoint(p),{reason:'complete',disposal:{canvas:false,pending:0}});
  await p.locator('.network-hero h1').waitFor();
  report.playback={desktopMs:Date.now()-began,audio:await p.evaluate(()=>soundProbe)};
  report.playback.editorialCues=await p.evaluate(()=>visualCues);
  assert.ok(report.playback.audio.started>=16&&report.playback.audio.closed===1);
  await p.goto(origin+'/?intro=preview&from=grab&speed=slow');
  await opened(p).waitFor();
  await p.getByRole('button',{name:'Sound off',exact:true}).click();
  await p.getByRole('button',{name:'Sound on',exact:true}).click();
  assert.equal(await p.evaluate(()=>soundProbe.suspended),1);
  await p.waitForFunction(()=>visualCues.includes('contact'),null,{timeout:16000});
  await p.keyboard.press('Escape');
  await closed(p);
  assert.equal((await endpoint(p)).reason,'skip');
  await p.goto(origin+'/?intro=preview&shot=climax');
  await opened(p).waitFor();
  await skip(p);
  const mobile=phone.page;
  await mobile.bringToFront();
  await mobile.goto(origin+'/?intro=1&quality=low&effects=quiet');
  await opened(mobile).waitFor();
  const start=Date.now();
  assert.equal(await opened(mobile).getAttribute('data-quality'),'low');
  assert.equal(await mobile.getByRole('button',{name:'Reduce effects'}).getAttribute('aria-pressed'),'true');
  await mobile.locator('.broadcast-intro[data-shot="7"]').waitFor({timeout:18000});
  assert.equal(await opened(mobile).getAttribute('data-ink-beat'),null);
  await closed(mobile);
  assert.deepEqual(await endpoint(mobile),{reason:'complete',disposal:{canvas:false,pending:0}});
  assert.equal(await mobile.evaluate(()=>soundProbe.started),0);
  report.playback.mobileLowQuietMs=Date.now()-start;
  await mobile.goto(origin+'/?intro=preview&shot=impact&effects=quiet');
  await opened(mobile).waitFor();
  assert.equal(await opened(mobile).getAttribute('data-ink-beat'),null);
  await mobile.screenshot({path:output+'/portrait-reduced-effects.png'});
  await skip(mobile);
  await phone.context.close();
}

async function verifyFallbacks() {
  for(const options of [{motion:'reduce'},{failed:'webgl'},{failed:'crt'}]){
    const {page,context,requests}=await setup({width:390,height:844},options);
    await page.goto(origin+'/?intro=1');
    await page.locator('.broadcast-intro[data-state=STILL] .broadcast-fallback img').waitFor({timeout:15000});
    assert.equal(await page.locator('.broadcast-stage canvas').count(),0);
    if(!options.failed){
      assert.ok(!requests.some(url=>url.includes('BroadcastScene')||url.endsWith('crt.glb')));
      await page.screenshot({path:output+'/static-fallback.png'});
    }
    await skip(page);
    await context.close();
  }
  report.fallbacks='Reduced motion, disabled WebGL and missing CRT asset reached the branded still and allowed Skip.';
}

async function verifyRoutes(desktop) {
  const p=desktop.page;
  const pages=[
    ['/events/?event=bgmi','[data-detail] h2'],
    ['/schedule/','.schedule-row'],
    ['/register/?event=bgmi','[data-submit]'],
    ['/gallery/','main h1'],
    ['/campus-map/?view=plan','[data-plan-room="upper-west-2"]'],
  ];
  for(const [route,locator] of pages){
    await p.goto(origin+route);
    await p.locator(locator).first().waitFor();
    assert.equal(await p.locator('.broadcast-intro').count(),0);
    if(route.startsWith('/register/'))assert.equal(await p.locator('[data-submit]').isDisabled(),true);
  }
  const {page:city,errors}=await openCity(desktop.context);
  const start=await city.evaluate(()=>({x:__cityQA.app.car.state.x,z:__cityQA.app.car.state.z}));
  await city.locator('#city').focus();
  await city.keyboard.down('ArrowUp');
  await city.waitForFunction(({x,z})=>Math.hypot(__cityQA.app.car.state.x-x,__cityQA.app.car.state.z-z)>.09,start);
  await city.keyboard.up('ArrowUp');
  await city.locator('.website-return').click();
  await city.waitForURL('**/?intro=0');
  await city.locator('.network-hero h1').waitFor();
  assert.equal(await city.locator('.broadcast-intro').count(),0);
  assert.deepEqual(errors,[]);
  report.routes='Events, Schedule, draft Registration, Gallery, Live Campus and actual City driving checked. City return avoided replay.';
}
