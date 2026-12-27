import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {extname} from 'node:path';
import {launchBrowser,openCity} from './browser-harness.mjs';
import {levelPlan} from '../src/campus/level06/plan.js';
import {circulation, rooms, scale, source, walls, wallSegments} from '../src/campus/level06/layout.js';

const origin = 'http://127.0.0.1:8000';
const route = '/campus-map/';
const out = 'artifacts/live-campus-2-final';
const archive = 'backups/live-campus-2-checkpoints-cg-2026-12-17';
const browser = await launchBrowser();
const report = {errors:[], views:{}};
const mime = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json',
  '.ttf':'font/ttf','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg',
  '.webp':'image/webp','.glb':'model/gltf-binary','.wasm':'application/wasm'};
await mkdir(out,{recursive:true});

async function open(viewport,{fallback=false,override=null}={}) {
  const mobile = viewport.width<650;
  const context = await browser.newContext({viewport,isMobile:mobile,hasTouch:mobile,deviceScaleFactor:mobile?2:1});
  await context.route('**/*',async handler=>{
    const url = new URL(handler.request().url());
    if(url.protocol==='blob:')return handler.continue();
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
      if(file==='data/campus-level06.json'&&override)return handler.fulfill({json:override});
      if(file==='src/campus/level06/review.js') {
        const js=await readFile(file,'utf8');
        return handler.fulfill({contentType:'text/javascript',body:js.replace(
          'return {dispose,select,snapshot:', 'return window.__campusQA={dispose,select,snapshot:')});
      }
      if(file==='src/city/main.js') {
        const js=await readFile(file,'utf8');
        return handler.fulfill({contentType:'text/javascript',body:js+'\nwindow.__cityQA={get app(){return app},intro,destinations,settings};'});
      }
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
  await page.locator('#main').screenshot({path:`${out}/${name}.png`});
  await page.waitForFunction(()=>window.__campusQA.snapshot().samples>=35);
  const {actors,...stats}=await snapshot(page);
  report.views[name]={...stats,population:actors.length};
  assert.equal(report.views[name].orthographic,true);
  assert.ok(report.views[name].drawCalls>0);
}
const snapshot=page=>page.evaluate(()=>window.__campusQA.snapshot());
const shot=(page,name)=>page.locator('#main').screenshot({path:out+'/'+name+'.png',timeout:18000});
const setTime=(page,time)=>page.locator('[data-time]').evaluate((input,time)=>{
  input.value=time;input.dispatchEvent(new Event('input',{bubbles:true}));
},time);
const detail=page=>page.locator('[data-room-info]');

try {
  geometryAudit();
  const desktop=await open({width:1440,height:960});
  const p=desktop.page;
  await captureModel(p,'desktop-isometric');
  assert.equal((await snapshot(p)).mode,'official');
  assert.match(await p.locator('[data-mode-note]').textContent(),/Pre-event/);
  const label=p.locator('.level06-label').filter({hasText:/^602$/});
  const r=await label.boundingBox();
  await p.mouse.click(r.x+r.width/2,r.y+r.height/2+8);
  await detail(p).getByRole('heading',{name:'Room 602'}).waitFor();
  await p.locator('#level-query').fill('608');
  await detail(p).getByRole('heading',{name:'Room 608'}).waitFor();
  await p.waitForFunction(()=>__campusQA.snapshot().zoom>2);
  await p.locator('[data-origin]').selectOption('lifts');
  assert.match(await p.locator('[data-route-info]').textContent(),/Lift lobby → Room 608/);
  await p.waitForFunction(()=>__campusQA.snapshot().routePoints>1);
  await p.waitForTimeout(350);
  await shot(p,'focused-room');
  await p.getByRole('button',{name:'Clear route'}).click();
  assert.equal((await snapshot(p)).routePoints,0);
  await p.getByRole('button',{name:'Full floor',exact:true}).click();
  await detail(p).waitFor({state:'hidden'});
  await p.waitForFunction(()=>Math.abs(__campusQA.snapshot().zoom-1)<.13);
  await p.getByRole('button',{name:'Rotate view'}).click();
  await p.waitForFunction(()=>__campusQA.snapshot().angle>1.3);
  await shot(p,'rotated');
  await p.getByRole('button',{name:'Top-down plan'}).click();
  await p.locator('[data-plan] svg').waitFor();
  await p.waitForFunction(()=>!__campusQA.snapshot().active);
  await shot(p,'top-down');
  await p.getByRole('button',{name:'3D cutaway'}).click();
  await p.locator('[data-model] canvas').waitFor();
  await p.getByRole('button',{name:'Full floor',exact:true}).click();

  await p.locator('#level-query').fill('BGMI');
  await p.locator('[data-result-event="bgmi"]').click();
  assert.match(await detail(p).textContent(),/LOCATION TO BE ANNOUNCED/);
  await p.getByRole('button',{name:'Preview mode'}).click();
  await p.locator('[data-day]').selectOption('day-2');
  await setTime(p,589);
  assert.match(await detail(p).textContent(),/Gathering/);
  await setTime(p,620);
  assert.equal((await snapshot(p)).room,'upper-west-2');
  assert.equal(Object.values((await snapshot(p)).state).filter(s=>s==='scheduled').length,4);
  await p.waitForFunction(()=>__campusQA.snapshot().actors.some(a=>a.room==='upper-west-2'&&a.pose==='seated'&&!a.transferring),{},{timeout:30000});
  await shot(p,'active-bgmi');
  const {actors,...active}=await snapshot(p);
  report.views['active-bgmi']={...active,population:actors.length};
  await p.getByRole('button',{name:'Full floor',exact:true}).click();
  await p.locator('#level-query').fill('');
  await p.waitForFunction(()=>Math.abs(__campusQA.snapshot().zoom-1)<.06);
  await shot(p,'simultaneous-events');
  await setTime(p,678);
  await p.locator('#level-query').fill('BGMI');
  await p.locator('[data-result-event="bgmi"]').click();
  assert.match(await detail(p).textContent(),/Completed/);
  await p.locator('[data-speed]').selectOption('6');
  await p.getByRole('button',{name:'Play preview'}).click();
  await p.waitForFunction(()=>Number(document.querySelector('[data-time]').value)>678);
  await p.getByRole('button',{name:'Pause preview'}).click();
  await p.locator('[data-day]').selectOption('day-1');
  assert.equal((await snapshot(p)).mode,'prototype');
  await p.getByRole('button',{name:'Live mode'}).click();
  assert.equal((await snapshot(p)).mode,'official');
  await p.evaluate(()=>__campusQA.dispose());
  assert.equal(await p.locator('[data-model] canvas').count(),0);
  report.desktop='Raycast, search, reset, rotation, top-down, clear route, unknown venue, preview phases and Play/Pause checked.';
  await desktop.context.close();

  const phone=await open({width:390,height:844});
  await captureModel(phone.page,'mobile-isometric');
  const stage=phone.page.locator('[data-model]');
  await stage.scrollIntoViewIfNeeded();
  const b=await stage.boundingBox();
  const cdp=await phone.context.newCDPSession(phone.page);
  const cx=Math.round(b.x+b.width/2),cy=Math.round(b.y+b.height/2);
  const touch=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
  await touch('touchStart',[{x:cx-26,y:cy,id:1},{x:cx+26,y:cy,id:2}]);
  await touch('touchMove',[{x:cx-58,y:cy,id:1},{x:cx+58,y:cy,id:2}]);
  await touch('touchEnd',[]);
  await phone.page.waitForFunction(()=>__campusQA.snapshot().zoom>1.25);
  await touch('touchStart',[{x:cx,y:cy,id:1}]);
  await touch('touchMove',[{x:cx+49,y:cy+17,id:1}]);
  await touch('touchEnd',[]);
  await phone.page.waitForFunction(()=>Math.abs(__campusQA.snapshot().center[0])>.25);
  await phone.page.getByRole('button',{name:'Full floor',exact:true}).click();
  await phone.page.locator('#level-query').fill('614');
  await detail(phone.page).getByRole('heading',{name:'Room 614'}).waitFor();
  await shot(phone.page,'mobile-focused');
  report.mobile='390px touch viewport, two-finger pinch, one-finger pan, room focus and bottom sheet.';
  await phone.context.close();

  const tablet=await open({width:820,height:1180});
  await captureModel(tablet.page,'tablet-isometric');
  await tablet.context.close();

  const fallback=await open({width:390,height:844},{fallback:true});
  await fallback.page.goto(origin+route);
  await fallback.page.locator('[data-message]').waitFor();
  const target=fallback.page.locator('[data-plan-room="upper-west-2"]');
  await target.focus();
  await fallback.page.keyboard.press('Enter');
  await detail(fallback.page).getByRole('heading',{name:'Room 602'}).waitFor();
  await fallback.page.locator('#level-query').fill('BGMI');
  await fallback.page.locator('[data-result-event="bgmi"]').click();
  assert.match(await detail(fallback.page).textContent(),/LOCATION TO BE ANNOUNCED/);
  assert.equal(await fallback.page.locator('canvas').count(),0);
  await shot(fallback.page,'mobile-fallback');
  report.fallback='WebGL blocked and interactive plan, keyboard and event finder verified.';
  await fallback.context.close();

  const fixture={version:1,days:{'day-2':'2027-04-01'},sessions:[
    {sessionId:'bgmi-day-2',verified:true,roomId:'middle-west-2',start:'10:00',end:'11:00',delayMinutes:30,status:'confirmed'},
    {sessionId:'fifa-day-2',verified:true,roomId:'upper-east-1',start:'10:00',end:'11:00',status:'cancelled'},
  ]};
  const official=await open({width:1440,height:960},{override:fixture});
  const o=official.page;
  await o.clock.install({time:new Date('2027-04-01T10:19:00+05:30')});
  await o.goto(origin+route+'?event=bgmi&view=plan');
  assert.match(await detail(o).innerText(),/Room 608/);
  assert.match(await detail(o).innerText(),/Delayed/);
  await o.locator('[data-origin]').selectOption('lower');
  await o.waitForFunction(()=>__campusQA.snapshot().routePoints>0);
  fixture.sessions[0].roomId='lower-west-1';
  await o.clock.fastForward(31000);
  await detail(o).getByText('Room 612',{exact:true}).waitFor();
  assert.match(await o.locator('[data-route-info]').textContent(),/Room 612/);
  await o.clock.setFixedTime(new Date('2027-04-01T10:31:00+05:30'));
  await detail(o).getByText('Scheduled ongoing').waitFor();
  await o.locator('#level-query').fill('FIFA');
  await o.locator('[data-result-event="fifa"]').click();
  await detail(o).getByText('Cancelled',{exact:true}).waitFor();
  await o.goto(origin+'/events/?event=bgmi');
  await o.locator('[data-detail]').getByText('Room 612',{exact:false}).waitFor();
  await o.goto(origin+'/schedule/');
  await o.locator('[data-session="bgmi-day-2"]').getByText('Room 612',{exact:false}).waitFor();
  await o.goto(origin+'/register/?event=bgmi');
  assert.equal(await o.locator('[data-submit]').isDisabled(),true);
  assert.equal(await o.locator('#pass-event').inputValue(),'bgmi');
  report.official='Open live map picked up a fixture room change on its next poll and redirected wayfinding. Revised time, cancellation, Events, Schedule and draft registration verified.';
  await official.context.close();

  if(!process.argv.includes('--skip-world')){
    const world=await open({width:1440,height:900});
    const {page:w}=await openCity(world.context);
    const saved=await w.evaluate(async()=>{
      const {getStore}=await import('/src/city/config.js');
      const a=__cityQA.app;
      a.pause();Object.assign(a.car.state,getStore('campus').bay);a.car.previous={...a.car.state};
      a.scene.rig.firstPerson=true;a.scene.rig.initial=true;a.startLoop();
      return {x:a.car.state.x,z:a.car.state.z};
    });
    await w.waitForSelector('#enter-prompt:not([hidden])');
    await w.locator('#enter').click();
    await w.waitForURL('**/campus-map/?fromWorld=1');
    await w.getByRole('heading',{name:'LIVE CAMPUS.'}).waitFor();
    await w.locator('.world-return').click();
    await w.waitForFunction(()=>window.__cityQA?.app?.scene.cityStatus==='ready');
    const restored=await w.evaluate(()=>({x:__cityQA.app.car.state.x,z:__cityQA.app.car.state.z,first:__cityQA.app.scene.rig.firstPerson}));
    assert.ok(Math.hypot(saved.x-restored.x,saved.z-restored.z)<.1);
    assert.equal(restored.first,true);
    report.world='Actual Campus Store opens the new map and restores the saved bay and cockpit without replay.';
    await world.context.close();
  }

  const manifest=JSON.parse(await readFile(archive+'/preserved-files.json','utf8'));
  for (const {path,hash} of manifest) {
    assert.equal(createHash('sha256').update(await readFile(path)).digest('hex').toUpperCase(),hash,path);
  }
  report.protectedFiles=manifest.length;
  assert.deepEqual(report.errors,[]);
} finally {
  await browser.close();
  await writeFile(out+'/review-report.json',JSON.stringify(report,null,2)+'\n');
}
