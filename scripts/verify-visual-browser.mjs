// Isolated localhost-only QA. No user profile, authentication or external app data.
import { chromium } from 'playwright-core';
import { readFile,mkdir,writeFile } from 'node:fs/promises';
import path from 'node:path';
const root=process.cwd(),out=path.join(root,'artifacts/phase10');await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:'C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe',headless:true,args:['--no-first-run','--disable-default-apps']});
const errors=[],warnings=[];let vehicleRequests=0;
try{
  const context=await browser.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1});
  await context.route('**/*',async route=>{
    const url=route.request().url(),base='https://cdn.jsdelivr.net/npm/three@0.170.0/';
    if(url.startsWith(base)){const relative=url.slice(base.length);if(relative.includes('..'))return route.abort();return route.fulfill({contentType:'text/javascript',body:await readFile(path.join(root,'node_modules/three',relative),'utf8')});}
    if(url==='https://cdn.jsdelivr.net/npm/gsap@3.12.5/+esm')return route.fulfill({contentType:'text/javascript',body:"export { gsap } from 'http://127.0.0.1:8000/node_modules/gsap/index.js';"});
    // Expose private handles only in this isolated test response, never production files.
    if(url==='http://127.0.0.1:8000/src/city/main.js')return route.fulfill({contentType:'text/javascript',body:(await readFile(path.join(root,'src/city/main.js'),'utf8'))+'\nwindow.__cityQA={get app(){return app},intro,destinations,settings};'});
    if(url.endsWith('/assets/models/envision/field-car-optimized.glb'))vehicleRequests++;
    if(url.startsWith('http://127.0.0.1:8000/'))return route.continue();return route.abort();
  });
  const page=await context.newPage();page.on('pageerror',error=>errors.push(error.message));page.on('console',message=>{if(message.type()==='error')errors.push(message.text());if(message.type()==='warning')warnings.push(message.text());});
  page.on('requestfailed',request=>errors.push(request.url()+' '+request.failure()?.errorText));
  await page.goto('http://127.0.0.1:8000/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!document.querySelector('#intro-play').disabled,{timeout:30000});
  if(!await page.evaluate(()=>document.fonts.check('100px EnvisionDisplay')))throw Error('Display font unavailable: '+JSON.stringify({errors,faces:await page.evaluate(()=>[...document.fonts].map(f=>({family:f.family,status:f.status})))}));
  await page.locator('#intro-skip').click();await page.waitForFunction(()=>document.body.dataset.appState==='CITY_DRIVING');
  await page.waitForFunction(()=>window.__cityQA?.app?.scene.vehicleAsset==='field-car-optimized.glb');
  await page.locator('#tutorial-dismiss').click();await page.screenshot({path:path.join(out,'city-desktop.png')});
  // Flat pavement normals are also inspected with shadows disabled for comparison.
  await page.evaluate(()=>window.__cityQA.app.scene.renderer.shadowMap.enabled=false);await page.screenshot({path:path.join(out,'pavement-no-shadows.png')});await page.evaluate(()=>window.__cityQA.app.scene.renderer.shadowMap.enabled=true);
  await page.keyboard.down('w');await page.waitForFunction(()=>Number(document.querySelector('#speed').textContent)>=5);await page.keyboard.up('w');
  await page.keyboard.down('s');await page.waitForFunction(()=>Number(document.querySelector('#speed').textContent)===0);await page.keyboard.up('s');
  await page.keyboard.press('c');await page.waitForFunction(()=>{const s=window.__cityQA.app.scene,p=window.__cityQA.app.car.state;return s.camera.fov>57.99&&Math.hypot(s.camera.position.x-p.x-.38,s.camera.position.z-p.z+.08)<.05;});await page.screenshot({path:path.join(out,'cockpit-desktop.png')});
  await page.locator('#browse-open').click();await page.locator('#browse-list button[data-store="events"]').click();await page.waitForFunction(()=>document.body.dataset.appState==='STORE_PAGE');
  await page.locator('#exit-store').click();await page.waitForFunction(()=>document.body.dataset.appState==='CITY_DRIVING');
  if(!await page.evaluate(()=>window.__cityQA.app.scene.rig.firstPerson))throw Error('Quick Browse did not preserve cockpit mode');
  const registry=await page.evaluate(async()=>{const {DESTINATIONS}=await import('/src/city/config.js');return DESTINATIONS.map(d=>({id:d.id,bay:d.bay}));});
  const snapshots=[];
  for(const destination of registry){
    await page.evaluate(({bay})=>{const app=window.__cityQA.app;app.pause();Object.assign(app.car.state,bay);app.car.previous={...app.car.state};app.scene.rig.firstPerson=false;app.scene.rig.initial=true;},destination);
    await page.waitForFunction(()=>document.body.dataset.appState==='STORE_INTERACTION');
    await page.screenshot({path:path.join(out,'store-'+destination.id+'.png')});
    await page.evaluate(async id=>{const {getStore}=await import('/src/city/config.js'),d=getStore(id),a=window.__cityQA.app,dx=d.entrance.x-d.x,dz=d.entrance.z-d.z,len=Math.hypot(dx,dz);a.scene.rig.scripted={position:{x:d.entrance.x+dx/len*26,y:8,z:d.entrance.z+dz/len*26},target:{x:d.x,y:5,z:d.z},fov:50};},destination.id);
    await page.waitForFunction(()=>!!window.__cityQA.app.scene.rig.scripted);await page.screenshot({path:path.join(out,'facade-'+destination.id+'.png')});await page.evaluate(()=>window.__cityQA.app.scene.rig.scripted=null);
    const before=await page.evaluate(()=>{const a=window.__cityQA.app;return {vehicle:JSON.stringify(a.car.state),camera:a.scene.rig.firstPerson};});
    await page.locator('#enter').click();await page.waitForFunction(()=>document.body.dataset.appState==='STORE_PAGE');
    if(!await page.evaluate(id=>window.__cityQA.app.scene.landmarks.get(id).getObjectByName('DoorLeft').position.x< -1.4,destination.id))throw Error('Door animation missing '+destination.id);
    const store=await page.locator('#store-page').getAttribute('data-store');if(store!==destination.id)throw Error('Wrong store '+store);
    await page.keyboard.down('w');const frozen=await page.evaluate(()=>window.__cityQA.app.car.state.speed===0);await page.keyboard.up('w');if(!frozen)throw Error('Driving while content open');
    await page.locator('#exit-store').click();await page.waitForFunction(()=>['CITY_DRIVING','STORE_INTERACTION'].includes(document.body.dataset.appState));
    const after=await page.evaluate(()=>{const a=window.__cityQA.app;return {vehicle:JSON.stringify(a.car.state),camera:a.scene.rig.firstPerson};});if(JSON.stringify(before)!==JSON.stringify(after))throw Error('Store pose mismatch '+destination.id);snapshots.push(destination.id);
  }
  await page.evaluate(()=>{const a=window.__cityQA.app;a.car.reset();a.car.previous={...a.car.state};a.scene.rig.initial=true;});
  await page.locator('#sound-toggle').click();await page.waitForFunction(()=>window.__cityQA.app.audio.nodes.length>0);
  const audio=await page.evaluate(()=>({context:window.__cityQA.intro.audio.context.state,engine:window.__cityQA.app.audio.osc.frequency.value}));
  await page.locator('#sound-toggle').click();await page.waitForFunction(()=>window.__cityQA.app.audio.nodes.length===0);
  await page.evaluate(()=>window.__cityQA.app.replayIntro());await page.waitForFunction(()=>document.body.dataset.appState==='INTRO');
  await page.waitForFunction(()=>window.__cityQA.intro.state==='complete'&&window.__cityQA.app.flow.canDrive,null,{timeout:45000});
  const introTime=await page.evaluate(()=>window.__cityQA.intro.elapsed);if(introTime!==9)throw Error('Unexpected intro duration '+introTime);
  if(await page.locator('#tutorial-dismiss').isVisible())await page.locator('#tutorial-dismiss').click();
  await page.setViewportSize({width:390,height:844});
  const cdp=await context.newCDPSession(page);await cdp.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
  await page.evaluate(()=>{const a=window.__cityQA.app;a.pause();a.car.reset(true);a.scene.rig.initial=true;});
  await page.waitForFunction(()=>document.body.dataset.appState==='CITY_DRIVING');await page.screenshot({path:path.join(out,'city-mobile.png')});
  const left=await page.locator('[data-input=left]').boundingBox(),go=await page.locator('[data-input=throttle]').boundingBox();
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:left.x+left.width/2,y:left.y+left.height/2,id:0},{x:go.x+go.width/2,y:go.y+go.height/2,id:1}]});
  await page.waitForFunction(()=>{const s=window.__cityQA.app.car.state;return s.speed>.7&&s.steer<-.1;});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});await page.waitForFunction(()=>{const s=window.__cityQA.app.input.read();return !s.throttle&&!s.steer;});
  await page.evaluate(()=>window.__cityQA.app.pause());
  await page.setViewportSize({width:844,height:390});await page.screenshot({path:path.join(out,'city-mobile-landscape.png')});
  await page.setViewportSize({width:390,height:844});
  const stats=await page.evaluate(()=>{const s=window.__cityQA.app.scene;return{drawCalls:s.renderer.info.render.calls,triangles:s.renderer.info.render.triangles,geometries:s.renderer.info.memory.geometries,textures:s.renderer.info.memory.textures,renderers:document.querySelectorAll('#city canvas').length,vehicle:s.vehicleAsset};});
  const sheet=await context.newPage();await sheet.setViewportSize({width:1600,height:620});
  await sheet.setContent('<style>body{margin:0;padding:16px;background:#f2ebdd;color:#242729;font:14px Arial;display:grid;grid-template-columns:repeat(4,1fr);gap:12px}figure{margin:0}img{display:block;width:100%}figcaption{padding:10px 0;font-weight:bold}</style>'+registry.map(d=>'<figure><img src="http://127.0.0.1:8000/artifacts/phase10/facade-'+d.id+'.png"><figcaption>'+d.id.toUpperCase()+' / DEVELOPMENT ART</figcaption></figure>').join(''));
  await sheet.waitForFunction(()=>[...document.images].every(img=>img.complete&&img.naturalWidth>0));await sheet.screenshot({path:path.join(out,'facade-contact-sheet.png')});await sheet.close();
  const fontReady=await page.evaluate(async()=>{await document.fonts.ready;await document.fonts.load('100px EnvisionDisplay');return document.fonts.check('100px EnvisionDisplay');});if(!fontReady||vehicleRequests!==1)throw Error('Font/asset load contract failed: '+JSON.stringify({fontReady,vehicleRequests,errors,warnings}));
  const cleanup=await page.evaluate(()=>{const {app,intro,destinations,settings}=window.__cityQA;app.dispose();intro.dispose();destinations.dispose();settings.dispose();return{loopRunning:app.loop.running,pendingFrame:app.loop.pending,canvases:document.querySelectorAll('#city canvas').length,audioNodes:app.audio.nodes.length,geometries:app.scene.renderer.info.memory.geometries,textures:app.scene.renderer.info.memory.textures};});
  if(cleanup.loopRunning||cleanup.pendingFrame||cleanup.canvases||cleanup.audioNodes||cleanup.geometries||cleanup.textures)throw Error('Resources retained: '+JSON.stringify(cleanup));
  const result={errors,warnings,desktop:[1440,900],mobile:[390,844],tested:['load','skip','drive','brake','settled cockpit camera','Quick Browse','eight physical entry/exit loops using controlled parking poses','saved pose/camera','page input lock','GLB load once','sound enable/mute','full replay/handoff','emulated simultaneous touch steering/accelerator and cancellation','portrait/landscape resize','loaded local display font','renderer/audio/loop teardown'],stores:snapshots,audio,introTime,stats,vehicleRequests,fontReady,cleanup,renderer:'isolated headless Brave; device FPS and perceived audio not qualified'};await writeFile(path.join(out,'browser-results.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));if(errors.length)process.exitCode=1;
}finally{await browser.close();}
