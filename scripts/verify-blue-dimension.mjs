import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {extname} from 'node:path';
import {launchBrowser} from './browser-harness.mjs';

const base='http://127.0.0.1:8000';
const output='artifacts/blue-dimension';
const checkpoint='backups/blue-dimension-2026-12-18';
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json',
  '.glb':'model/gltf-binary','.ttf':'font/ttf','.svg':'image/svg+xml','.png':'image/png',
  '.webp':'image/webp','.jpg':'image/jpeg','.jpeg':'image/jpeg','.wasm':'application/wasm'};
const report={checks:[],shots:[],profiles:{},errors:[]};
const browser=await launchBrowser();
await mkdir(output,{recursive:true});
let stage='initial setup';

async function session({width=1440,height=960,mobile=false,reduce=false,fixture}={}){
  const context=await browser.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile,
    reducedMotion:reduce?'reduce':'no-preference',deviceScaleFactor:mobile?2:1});
  const requests=[];
  await context.route('**/*',async route=>{
    const url=new URL(route.request().url());
    if(url.protocol==='blob:')return route.continue();
    let file=decodeURIComponent(url.pathname).slice(1);
    if(url.origin===base){if(url.pathname.endsWith('/'))file+='index.html';}
    else if(url.origin==='https://cdn.jsdelivr.net'&&file.startsWith('npm/three@0.170.0/')){
      file='node_modules/three/'+file.slice('npm/three@0.170.0/'.length);
    }else if(url.origin==='https://cdn.jsdelivr.net'&&file==='npm/gsap@3.12.5/+esm'){
      return route.fulfill({contentType:'text/javascript',body:`export {gsap} from '${base}/node_modules/gsap/index.js';`});
    }else return route.abort();
    if(file.split('/').includes('..'))return route.abort();
    try{
      if(fixture&&file==='data/campus-level06.json')return route.fulfill({json:fixture});
      let body=await readFile(file);
      if(file==='src/city/main.js')body+='\nwindow.__cityQA={get app(){return app},intro,destinations,settings};';
      requests.push({file,size:body.length});
      await route.fulfill({contentType:types[extname(file)]??'application/octet-stream',body});
    }catch{
      report.errors.push('Unserved local resource: '+file);
      await route.fulfill({status:404});
    }
  });
  const page=await context.newPage();
  page.on('pageerror',error=>report.errors.push(error.message));
  page.on('console',message=>{
    if(message.type()==='error'||message.text().includes('broadcast switched'))report.errors.push(message.text().slice(0,750));
  });
  await page.addInitScript(()=>{
    document.addEventListener('escape:finished',event=>{window.introResult=event.detail;});
  });
  return {context,page,requests};
}
const open=(page,path)=>page.goto(base+path);
const ready=page=>page.locator('[data-blue-home=ready]').waitFor();
const frame=page=>page.locator('[data-frame]');
const visual=page=>page.locator('.bd-hero-crop img');
async function shot(page,name,selector) {
  if(selector)await page.locator(selector).screenshot({path:`${output}/${name}.png`});
  else await page.screenshot({path:`${output}/${name}.png`});
  report.shots.push(name);
}
async function waitForAssets(page) {
  await page.evaluate(()=>document.fonts.ready);
  await visual(page).evaluate(image=>image.decode());
}
function record(name){report.checks.push(name);}

try {
  const desktop=await session(),p=desktop.page;
  stage='desktop initial load';
  await open(p,'/?intro=0');
  await ready(p);await waitForAssets(p);
  await p.locator('.bd-poster').first().waitFor();
  assert.equal(await p.locator('canvas').count(),0);
  assert.ok(!desktop.requests.some(r=>r.file.includes('three.module')||r.file.endsWith('crt.glb')));
  await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  assert.ok(await p.getByRole('heading',{name:'DATE ANNOUNCEMENT PENDING'}).isVisible());
  const startFiles=desktop.requests.slice();
  report.profiles.desktop=await p.evaluate(()=>{
    const nav=performance.getEntriesByType('navigation')[0];
    const paint=performance.getEntriesByName('first-contentful-paint')[0];
    return {viewport:[innerWidth,innerHeight],layoutWidth:document.documentElement.scrollWidth,
      domContentLoadedMs:Math.round(nav.domContentLoadedEventEnd),
      firstContentfulPaintMs:paint ? Math.round(paint.startTime) : null,
      heroImage:document.querySelector('.bd-hero-crop img').currentSrc.split('/').at(-1)};
  });
  report.profiles.desktop.localRequests=startFiles.length;
  report.profiles.desktop.localPayloadBytes=startFiles.reduce((sum,asset)=>sum+asset.size,0);
  assert.equal(report.profiles.desktop.layoutWidth,1440);
  await shot(p,'desktop');
  const hero=p.locator('[data-hero]');
  const h=await hero.boundingBox();
  await p.mouse.move(h.x+h.width*.81,h.y+h.height*.31);
  await p.waitForFunction(()=>Number(document.querySelector('[data-hero]').style.getPropertyValue('--hero-x'))>.29);
  const intervals=await p.evaluate(()=>new Promise(resolve=>{
    const values=[];let last;
    function sample(t){if(last!==undefined)values.push(t-last);last=t;if(values.length<36)requestAnimationFrame(sample);else resolve(values);}
    requestAnimationFrame(sample);
  }));
  report.profiles.desktop.foregroundFrameIntervals={samples:36,medianMs:intervals.sort((a,b)=>a-b)[18],p95Ms:intervals[34]};
  await p.mouse.move(5,5);
  await p.waitForFunction(()=>Math.abs(Number(document.querySelector('[data-hero]').style.getPropertyValue('--hero-x')))<.04);
  await p.locator('[data-secret=relay]').click();
  assert.match(await p.locator('#relay-transmission').textContent(),/never the limit/);
  assert.equal(await p.evaluate(()=>localStorage.getItem('envision.transmission.relay')),'1');
  await p.locator('[data-secret=relay]').click();
  await p.locator('#relay-transmission').waitFor({state:'hidden'});
  record('Desktop hero responds to pointer movement, settles at rest, and saves the optional Signal 06 discovery.');

  stage='poster filters and history';
  const day2=p.getByRole('button',{name:'Day 2',exact:true});
  await day2.click();
  assert.equal(await day2.getAttribute('aria-pressed'),'true');
  assert.equal(await p.locator('.bd-poster[data-event=bgmi]').count(),1);
  await shot(p,'posters','.bd-posters');
  await p.locator('.bd-poster[data-event=bgmi]').click();
  await p.waitForURL('**/events/?event=bgmi');
  await p.locator('[data-detail] h2').getByText('BGMI',{exact:true}).waitFor();
  await p.goBack();await ready(p);
  await p.locator('.bd-poster[data-event=bgmi]').waitFor();
  await p.goForward();
  await p.waitForURL('**/events/?event=bgmi');
  await p.goBack();await ready(p);
  record('Day 2 renders the official BGMI listing. The event link and back/forward restore the correct pages and selected festival day.');

  stage='Frame and text interactions';
  const handle=p.getByRole('button',{name:'Break the frame, right tab'});
  await handle.scrollIntoViewIfNeeded();
  const box=await handle.boundingBox();
  await p.mouse.move(box.x+box.width/2,box.y+box.height/2);
  await p.mouse.down();
  await p.mouse.move(box.x+125,box.y+box.height/2,{steps:9});
  await p.mouse.up();
  await p.waitForFunction(()=>document.querySelector('[data-frame]').dataset.frameOpen==='true');
  await p.waitForFunction(()=>Number(document.querySelector('[data-frame]').style.getPropertyValue('--break'))>.94);
  await shot(p,'playground','.bd-play');
  await p.getByRole('button',{name:'Reset frame'}).click();
  assert.equal(await frame(p).getAttribute('data-frame-open'),'false');
  await handle.focus();await p.keyboard.press('Enter');
  assert.equal(await frame(p).getAttribute('data-frame-open'),'true');
  await p.getByRole('button',{name:'Release the lettering'}).click();
  await p.locator('[data-letter-field][data-released=true]').waitFor();
  await p.locator('[data-letter-field][data-released=true]').waitFor({state:'detached'});
  await p.getByRole('button',{name:'Release the lettering'}).click();
  await p.emulateMedia({reducedMotion:'reduce'});
  await p.waitForFunction(()=>!document.body.classList.contains('bd-motion-ready')
    && !document.querySelector('[data-letter-field]').hasAttribute('data-released'));
  assert.equal(await frame(p).getAttribute('data-frame-open'),'true');
  assert.equal(await frame(p).evaluate(node=>node.style.getPropertyValue('--break')),'1');
  await p.emulateMedia({reducedMotion:'no-preference'});
  await p.locator('[data-secret=return]').click();
  assert.equal(await p.evaluate(()=>localStorage.getItem('envision.transmission.return')),'1');
  record('Mouse drag and keyboard open the frame. Reset, lettering return and a live reduced-motion toggle work. The footer transmission is independently discoverable.');

  stage='3D gateway and driving';
  await p.locator('.bd-gateway').scrollIntoViewIfNeeded();
  const warpArea=await p.locator('.bd-gate-image').boundingBox();
  await p.mouse.move(warpArea.x+warpArea.width*.62,warpArea.y+warpArea.height*.52);
  await p.locator('canvas[data-gateway-shader]').waitFor({timeout:10000});
  assert.equal(await p.locator('canvas').count(),1);
  await shot(p,'gateway','.bd-city');
  await p.locator('.bd-gateway').click();
  await p.locator('.bd-gateway-transition').waitFor({timeout:2000});
  await p.waitForURL('**/world/');
  await p.waitForFunction(()=>window.__cityQA?.app?.flow.canDrive,null,{timeout:45000});
  await p.waitForFunction(()=>window.__cityQA?.app?.scene.cityStatus==='ready',null,{timeout:45000});
  if(await p.locator('#tutorial-dismiss').isVisible())await p.locator('#tutorial-dismiss').click();
  const initial=await p.evaluate(()=>[__cityQA.app.car.state.x,__cityQA.app.car.state.z]);
  await p.locator('#city').focus();await p.keyboard.down('ArrowUp');
  await p.waitForFunction(([x,z])=>Math.hypot(x-__cityQA.app.car.state.x,z-__cityQA.app.car.state.z)>.08,initial);
  await p.keyboard.up('ArrowUp');
  await p.locator('.website-return').click();
  await p.waitForURL('**/?intro=0');await ready(p);
  assert.equal(await p.locator('.broadcast-intro,canvas[data-gateway-shader]').count(),0);
  record('One GPU canvas animates the cached city still. Gateway activation loads the actual World, driving works, and the homepage return bypasses replay.');

  stage='campus and secondary routes';
  await p.getByRole('link',{name:'Explore Live Campus'}).click();
  await p.waitForURL('**/campus-map/');
  await p.locator('[data-model] canvas').waitFor({timeout:20000});
  await p.locator('#level-query').fill('602');
  await p.locator('[data-room-info] h3').getByText('Room 602').waitFor();
  for(const [route,selector] of [['/schedule/','.schedule-row'],['/gallery/','main h1'],['/register/?event=bgmi','[data-submit]']]){
    await open(p,route);await p.locator(selector).first().waitFor();
    assert.equal(await p.locator('.broadcast-intro').count(),0);
    if(route.startsWith('/register'))assert.equal(await p.locator('[data-submit]').isDisabled(),true);
  }
  record('Live Campus enter and classroom search, Schedule, Gallery and the draft registration contract were verified.');

  stage='mobile navigation and touch';
  const phone=await session({width:390,height:844,mobile:true}),m=phone.page;
  await open(m,'/?intro=0');await ready(m);await waitForAssets(m);
  await shot(m,'mobile');
  report.profiles.mobile=await m.evaluate(()=>({viewport:[innerWidth,innerHeight],layoutWidth:document.documentElement.scrollWidth,
    heroImage:document.querySelector('.bd-hero-crop img').currentSrc.split('/').at(-1)}));
  assert.equal(report.profiles.mobile.layoutWidth,390);
  assert.equal(report.profiles.mobile.heroImage,'signalverse-hero-mobile.webp');
  const menu=m.getByRole('button',{name:/^Menu/});
  await menu.tap();
  await m.locator('#site-menu[open]').waitFor();
  await shot(m,'mobile-menu');
  await m.keyboard.press('Escape');
  assert.equal(await menu.getAttribute('aria-expanded'),'false');
  assert.equal(await m.evaluate(()=>document.activeElement.id),'menu-open');
  const mobileHandle=m.getByRole('button',{name:'Break the frame, left tab'});
  await mobileHandle.scrollIntoViewIfNeeded();
  const mb=await mobileHandle.boundingBox();
  const cdp=await phone.context.newCDPSession(m);
  const x=Math.round(mb.x+mb.width*.5),y=Math.round(mb.y+mb.height*.45);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:Math.max(2,x-43),y:y+56,id:1}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await m.waitForFunction(()=>document.querySelector('[data-frame]').dataset.frameOpen==='true');
  assert.equal(await m.locator('canvas').count(),0);
  await phone.context.close();
  record('Portrait source image, native modal navigation, Escape focus restoration and touch dragging passed.');

  stage='tablet, narrow and reduced motion';
  const tablet=await session({width:820,height:1180}),t=tablet.page;
  await open(t,'/?intro=0');await ready(t);await waitForAssets(t);
  assert.equal(await t.evaluate(()=>document.documentElement.scrollWidth),820);
  await shot(t,'tablet');
  const narrow=await session({width:320,height:640,mobile:true,reduce:true});
  const n=narrow.page;
  await open(n,'/?intro=0');await ready(n);await waitForAssets(n);
  assert.equal(await n.evaluate(()=>document.documentElement.scrollWidth),320);
  assert.equal(await n.locator('.bd-motion-ready').count(),0);
  await n.getByRole('button',{name:'Break the frame, right tab'}).tap();
  assert.equal(await frame(n).getAttribute('data-frame-open'),'true');
  assert.equal(await n.locator('canvas').count(),0);
  await tablet.context.close();await narrow.context.close();
  record('Tablet and 320px layouts had no horizontal overflow. Reduced-motion interaction worked without a homepage renderer.');

  stage='countdown fixture';
  const fixture={version:1,days:{'day-1':'2027-02-03','day-2':'2027-02-04'},sessions:[]};
  const countdown=await session({reduce:true,fixture}),c=countdown.page;
  for(const [time,label] of [['2027-02-02T22:54:56+05:30','TIME UNTIL ENVISION'],['2027-02-03T00:00:00+05:30','FESTIVAL DAY'],['2027-02-05T00:00:00+05:30','FESTIVAL COMPLETED']]){
    await c.clock.setFixedTime(new Date(time));
    await open(c,'/?intro=0');
    await c.getByRole('heading',{name:label,exact:true}).waitFor();
    if(label.startsWith('TIME')){
      assert.deepEqual(await c.locator('[data-count-digits] b').allTextContents(),['00','01','05','04']);
      await shot(c,'countdown-fixture','.bd-access');
    }
  }
  await countdown.context.close();
  record('Isolated date fixtures verify the IST countdown, festival day and completed states. The real programme still shows its pending state.');

  stage='cinematic skip and handoff';
  await p.bringToFront();
  await open(p,'/?intro=preview&shot=handoff');
  await p.locator('.broadcast-intro[data-finale=handoff]').waitFor({timeout:20000});
  assert.equal(await p.locator('body.signal-logo-travel').count(),1);
  await waitForAssets(p);
  await shot(p,'cinematic-handoff');
  await p.getByRole('button',{name:'Skip intro'}).click();
  await ready(p);
  assert.deepEqual(await p.evaluate(()=>introResult),{reason:'skip',disposal:{canvas:false,pending:0}});
  assert.equal(await p.locator('.broadcast-intro,canvas').count(),0);
  await open(p,'/?intro=1&quality=medium');
  await p.locator('.broadcast-intro[data-state=PREVIEW]').waitFor({timeout:20000});
  const begin=Date.now();
  assert.equal(await p.locator('canvas[data-gateway-shader]').count(),0);
  await ready(p);
  assert.deepEqual(await p.evaluate(()=>introResult),{reason:'complete',disposal:{canvas:false,pending:0}});
  report.profiles.cinematicVisibleMs=Date.now()-begin;
  assert.equal(await p.locator('body.signal-logo-travel').count(),0);
  await p.locator('img').evaluateAll(images=>Promise.all(images.filter(img=>img.loading==='lazy').map(img=>{
    img.loading='eager';return img.decode();
  })));
  await p.evaluate(()=>document.querySelectorAll('.bd-reveal').forEach(node=>node.classList.add('is-shown')));
  await p.screenshot({path:output+'/desktop-full.png',fullPage:true});
  report.shots.push('desktop-full');
  record('Signalverse lands its original logo at the new masthead. Skip and complete both dispose the intro renderer and activate the homepage.');
  await desktop.context.close();

  stage='preservation';
  const manifest=JSON.parse(await readFile(checkpoint+'/preserved-files.json','utf8'));
  for(const {path,hash} of manifest)assert.equal(createHash('sha256').update(await readFile(path)).digest('hex').toUpperCase(),hash,path);
  report.protectedFiles=manifest.length;
  assert.deepEqual(report.errors,[]);
} catch(error) {
  report.failedStage=stage;
  report.failure=error.message;
  throw error;
} finally {
  await browser.close();
  await writeFile(output+'/browser-report.json',JSON.stringify(report,null,2)+'\n');
}
