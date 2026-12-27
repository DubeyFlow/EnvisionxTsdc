import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {extname} from 'node:path';
import {launchBrowser} from './browser-harness.mjs';
import {DESTINATIONS} from '../src/city/config.js';
import {OBSERVATION} from '../src/city/district/Design.js';
import {storeRoute} from '../src/city/StoreRegistry.js';

const base='http://127.0.0.1:8000',output=process.env.DISTRICT_QA_OUTPUT||'artifacts/district-zero';
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.ttf':'font/ttf','.svg':'image/svg+xml',
  '.glb':'model/gltf-binary','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.hdr':'application/octet-stream','.wasm':'application/wasm'};
const report={checks:[],shots:[],errors:[],profiles:{}};
const browser=await launchBrowser();
await mkdir(output,{recursive:true});
let stage;
async function session({mobile=false,reduce=false,withoutGL=false,quality='low',width=1440,height=900}={}) {
  const context=await browser.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile,reducedMotion:reduce?'reduce':'no-preference'});
  const requests=[];
  await context.addInitScript(({quality,withoutGL})=>{
    try{localStorage.setItem('envision.experience-settings.v1',JSON.stringify({quality,motion:'system'}));}catch{}
    if(withoutGL){const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(kind,...args){return kind.startsWith('webgl')?null:original.call(this,kind,...args);};}
  },{quality,withoutGL});
  await context.route('**/*',async route=>{
    const url=new URL(route.request().url());
    if(['blob:','data:'].includes(url.protocol))return route.continue();
    let file=decodeURIComponent(url.pathname.slice(1));
    if(url.origin===base){if(url.pathname.endsWith('/'))file+='index.html';}
    else if(url.origin==='https://cdn.jsdelivr.net'&&file.startsWith('npm/three@0.170.0/'))file='node_modules/three/'+file.slice('npm/three@0.170.0/'.length);
    else if(url.origin==='https://cdn.jsdelivr.net'&&file==='npm/gsap@3.12.5/+esm')return route.fulfill({contentType:'text/javascript',body:`export {gsap} from '${base}/node_modules/gsap/index.js';`});
    else return route.abort();
    if(file.split('/').some(part=>part==='..'))return route.abort();
    try{
      let body=await readFile(file);
      if(file==='src/city/main.js')body+='\nwindow.__district={get app(){return app},intro,destinations,settings};';
      requests.push({file,bytes:body.length});
      await route.fulfill({contentType:types[extname(file)]??'application/octet-stream',body});
    }catch(error){report.errors.push(`Local resource failed: ${file}: ${error.message}`);await route.fulfill({status:404});}
  });
  const page=await context.newPage();
  page.on('pageerror',error=>report.errors.push(error.message));
  page.on('console',msg=>{if(msg.type()==='error'&&!withoutGL)report.errors.push(msg.text().slice(0,750));});
  return {page,context,requests};
}
const goto=(p,path)=>p.goto(base+path);
async function ready(p) {
  await p.waitForFunction(()=>window.__district?.app?.flow.canDrive&&__district.app.scene.cityStatus==='ready',null,{timeout:40000});
  await p.evaluate(async()=>{const a=__district.app;await Promise.all([a.scene.optionalPromise,a.scene.npcPromise,a.scene.district.detailPromise]);});
  if(await p.locator('#tutorial-dismiss').isVisible())await p.locator('#tutorial-dismiss').click();
}
async function setCar(p,pose) {
  await p.evaluate(pose=>{
    const a=__district.app;a.pause();Object.assign(a.car.state,pose,{speed:0,steer:0});
    a.car.previous={...a.car.state};a.scene.rig.initial=true;
  },pose);
}
async function view(p,position,target,fov=50){
  await p.evaluate(({position,target,fov})=>{
    const a=__district.app;a.scene.rig.scripted={position:{x:position[0],y:position[1],z:position[2]},target:{x:target[0],y:target[1],z:target[2]},fov};
    a.scene.render(a.car.pose(1),0,false);
  },{position,target,fov});
}
async function shot(p,name) {await p.screenshot({path:`${output}/${name}.png`});report.shots.push(name);}
const check=text=>report.checks.push(text);

async function verify(){
  stage='desktop entry';
  const desktop=await session({quality:'medium'}),p=desktop.page;
  await goto(p,'/world/');await ready(p);
  await p.evaluate(()=>__district.app.configure({quality:'medium',reduced:false}));
  await p.waitForFunction(()=>!!__district.app.scene.district.materials.palette.road.map?.image?.complete);
  await p.waitForFunction(()=>__district.app.scene.vehicleAsset==='supercar.glb');
  assert.ok(await p.evaluate(()=>__district.app.scene.district.root.getObjectByName('props/control-console.glb')?.children.length));
  assert.equal(await p.locator('#city canvas').count(),1);
  assert.equal(await p.locator('#city-intro').isVisible(),false);
  assert.equal(await p.evaluate(()=>__district.app.scene.landmarks.size),8);
  assert.ok(!desktop.requests.some(r=>/cyber-district\/district\.glb/.test(r.file)));
  await shot(p,'01-spawn');
  if(process.argv.includes('--smoke')||process.argv.includes('--shots')){
    await view(p,[-109,7,32],[-99,10,9],56);await shot(p,'02-plaza');
    await view(p,[-73,12,19],[-38,20,22],56);await shot(p,'03-guardian');
    await view(p,[-84,5,-1],[-27,11,0],55);await shot(p,'04-zero-avenue');
    await view(p,[-69,5,5],[-54,7,-8],51);await shot(p,'05-arena');
    await view(p,[-23,4,4],[-18,6,-6],54);await shot(p,'06-access-control');
    await view(p,[33,4,-6],[28,6,8],54);await shot(p,'07-memory-vault');
    await view(p,[-30,9,-5],[-18,15,19],53);await shot(p,'08-time-tower');
    await view(p,[36,5,6],[28,6,-8],54);await shot(p,'09-campus-command');
    await view(p,[-112,4,7],[-100,8,-7],54);await shot(p,'10-headquarters');
    const aircraft=await p.evaluate(()=>{
      const {scene}=__district.app,mesh=scene.district.root.getObjectByName('Flying transportation hulls');
      const matrix=new scene.camera.matrixWorld.constructor();
      scene.setMotion(true);scene.render(__district.app.car.pose(1),0,false);
      mesh.getMatrixAt(1,matrix);return matrix.elements.slice(12,15);
    });
    await view(p,[aircraft[0]-13,aircraft[1]+5,aircraft[2]+6],aircraft,49);await shot(p,'12-transport');
    await p.evaluate(()=>__district.app.scene.setMotion(false));
    await setCar(p,DESTINATIONS.find(d=>d.id==='events').bay);
    await p.locator('#fragment-collect').click();
    await view(p,[-64,9,3],[-42,13,-7],52);
    await p.waitForFunction(()=>__district.app.scene.district.root.getObjectByName('Reality Break').visible);
    await shot(p,'13-reality-break');
    await p.evaluate(()=>__district.app.scene.rig.release(__district.app.scene.rig.drivingView(__district.app.car.state)));
    await setCar(p,{x:-113,z:0,yaw:Math.PI/2});
    if(process.argv.includes('--smoke')){
      await setCar(p,{x:OBSERVATION.x,z:OBSERVATION.z,yaw:Math.PI/2});
      await p.locator('#district-lift').click();
      await p.waitForFunction(()=>__district.app.scene.rig.camera.position.y>48);
      await shot(p,'11-observation-deck');
      await p.keyboard.press('Escape');
      assert.equal(await p.locator('#district-view-tools').isVisible(),false);
      assert.deepEqual(report.errors,[]);
      return;
    }
  }
  stage='driving and camera';
  const initial=await p.evaluate(()=>__district.app.car.state.x);
  await p.locator('#city').focus();await p.keyboard.down('ArrowUp');
  await p.waitForFunction(x=>__district.app.car.state.x>x+1,initial);
  await p.keyboard.up('ArrowUp');
  await p.keyboard.press('c');await p.waitForFunction(()=>__district.app.scene.rig.firstPerson);
  await p.keyboard.press('c');await p.waitForFunction(()=>!__district.app.scene.rig.firstPerson);
  await p.keyboard.press('r');
  assert.equal(await p.evaluate(()=>{const a=__district.app,v=a.car.state;return a.collision.valid(v.x,v.z,v.yaw);}),true);
  check('Driving, both camera modes, safe reset and one gameplay canvas.');

  stage='auto drive and district activity';
  const movements=await p.evaluate(()=>__district.app.scene.npcs.snapshot());
  await p.locator('#city').focus();await p.keyboard.press('m');
  await p.locator('#navigator [data-auto=hq]').click();
  await p.waitForFunction(()=>__district.app.auto.active);
  await p.waitForFunction(()=>__district.app.auto.status==='arrived',null,{timeout:50000});
  await p.locator('#enter-prompt').waitFor();assert.equal(new URL(p.url()).pathname,'/world/');
  const after=await p.evaluate(()=>__district.app.scene.npcs.snapshot());
  assert.equal(after.status,'ready');assert.ok(after.simulationSteps>movements.simulationSteps);
  const activeTraffic=await p.evaluate(()=>__district.app.scene.district.root.children.filter(node=>node.isInstancedMesh).some(node=>node.count>0));
  assert.ok(activeTraffic);
  await p.locator('#sound-toggle').click();await p.waitForFunction(()=>__district.intro.audio.context?.state==='running');
  await p.locator('#sound-toggle').click();await p.waitForFunction(()=>__district.intro.audio.muted);
  check('Auto Drive parked at HQ without opening the page. Pedestrian simulation, flight instances and opt-in/mute audio were active.');

  stage='photo, lift and reduced motion';
  await setCar(p,{x:OBSERVATION.x,z:OBSERVATION.z,yaw:Math.PI/2});
  await p.locator('#district-lift').click();
  const fov=await p.locator('#district-view-tools input').inputValue();
  await p.waitForFunction(()=>__district.app.scene.rig.camera.position.y>46);
  await shot(p,'11-observation-deck');
  await p.getByRole('button',{name:'Pan left'}).click();
  assert.equal(fov,'54');
  await p.keyboard.press('Escape');
  await p.locator('#district-photo').click();
  await p.locator('#district-view-tools input').fill('42');
  await p.waitForFunction(()=>__district.app.scene.rig.camera.fov===42);
  const download=p.waitForEvent('download');await p.getByRole('button',{name:'Save PNG'}).click();
  assert.equal((await download).suggestedFilename(),'envision-district-zero.png');
  await shot(p,'14-photo-mode');
  await p.getByRole('button',{name:'Back to car'}).click();
  assert.equal(await p.locator('#district-view-tools').isVisible(),false);
  await p.evaluate(()=>__district.app.configure({quality:'low',reduced:true}));
  assert.equal(await p.evaluate(()=>__district.app.scene.reduced),true);
  check('Lift stop, lens, safe camera pan, PNG export and return to the vehicle; reduced motion enabled.');

  stage='all physical store links';
  for(const d of DESTINATIONS) {
    await setCar(p,d.bay);
    await p.waitForFunction(id=>__district.app.flow.nearby?.id===id,d.id);
    if(d.id==='campus')await p.locator('#camera').click();
    const firstPerson=await p.evaluate(()=>__district.app.scene.rig.firstPerson);
    await p.locator('#city').focus();await p.keyboard.press('e');
    const route=storeRoute(d.id);
    await p.waitForURL(base+route+'?fromWorld=1',{timeout:25000});
    await p.locator('.world-return').click();
    await ready(p);
    const pose=await p.evaluate(()=>{const {x,z,yaw}=__district.app.car.state;return {x,z,yaw};});
    assert.ok(Math.hypot(pose.x-d.bay.x,pose.z-d.bay.z)<.06,d.id);
    assert.ok(Math.abs(pose.yaw-d.bay.yaw)<.01,d.id);
    assert.equal(await p.evaluate(()=>__district.app.scene.rig.firstPerson),firstPerson);
    if(d.id==='campus')await p.locator('#camera').click();
  }
  check('All eight physical entrance routes opened their distinct website pages and restored vehicle position, heading and camera mode.');
  await p.locator('#browse-open').click();
  await p.waitForFunction(()=>!__district.app.loop.running&&__district.app.scene.npcs.suspended);
  await p.locator('#browse [data-close]').click();
  await p.waitForFunction(()=>__district.app.loop.running&&!__district.app.scene.npcs.suspended);
  assert.equal(await p.locator('#city canvas').count(),1);
  check('Quick Browse suspended rendering and pedestrian updates, then resumed the existing viewport.');

  stage='mobile';
  const mobile=await session({mobile:true,width:390,height:844,reduce:true}),m=mobile.page;
  await goto(m,'/world/');await ready(m);
  await m.evaluate(()=>__district.app.configure({quality:'low',reduced:true}));
  await shot(m,'15-mobile');
  assert.equal(await m.evaluate(()=>document.documentElement.scrollWidth),390);
  const x0=await m.evaluate(()=>__district.app.car.state.x);
  const ped=m.locator('[data-input=throttle]');
  const box=await ped.boundingBox(),cdp=await mobile.context.newCDPSession(m),touchPoints=[{x:box.x+box.width/2,y:box.y+box.height/2}];
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints});
  await m.waitForFunction(x=>__district.app.car.state.x>x+.3,x0);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await m.locator('#camera').tap();await m.waitForFunction(()=>__district.app.scene.rig.firstPerson);
  check('390 × 844 touch pedal and cockpit switch worked without page overflow.');
  await mobile.context.close();

  stage='WebGL fallback';
  const fallback=await session({withoutGL:true,reduce:true}),f=fallback.page;
  await goto(f,'/world/');await f.locator('body[data-graphics=unavailable]').waitFor();
  await f.locator('#browse-open').click();await f.locator('#browse[open]').waitFor();
  assert.equal(await f.locator('#browse [data-section]').count()||await f.locator('#browse-list button').count(),8);
  await fallback.context.close();check('Quick Browse retained all eight routes when WebGL was disabled.');

  stage='developer asset preview';
  const preview=await session({width:1100,height:800}),v=preview.page;
  await goto(v,'/district-zero-assets/previews/');
  await v.getByText('Column MetalSupport Curve',{exact:true}).last().waitFor();
  await v.locator('#wireframe').check();await v.locator('#lighting').selectOption('blue');
  await v.locator('#model').selectOption({label:'District pedestrian'});
  await v.waitForFunction(()=>!document.querySelector('#clip').disabled);
  await v.locator('#clip').selectOption({index:1});
  await shot(v,'asset-preview');await preview.context.close();
  check('Standalone asset preview loaded compressed modules, toggled wireframe and played a pedestrian animation.');

  stage='performance and preserved project data';
  await p.bringToFront();
  await p.locator('#help-open').click();await p.locator('#settings-open').click();
  await p.locator('#graphics-quality').selectOption('auto');
  assert.equal(await p.evaluate(()=>__district.app.performance.level),'medium');
  await p.locator('#settings [data-close]').last().click();
  for(const level of ['low','medium','high']){
    await p.evaluate(async level=>{
      const a=__district.app;a.configure({quality:level,reduced:false});
      if(level==='high'){await a.scene.hdrPromise;await a.scene.configureEffects();}
      a.performance.resetMetrics();
    },level);
    await p.waitForFunction(()=>__district.app.performance.renderSamples.length>=15,null,{timeout:30000});
    await p.evaluate(()=>__district.app.performance.resetMetrics());
    await p.waitForFunction(()=>__district.app.performance.renderSamples.length>=30,null,{timeout:30000});
    report.profiles[level]=await p.evaluate(()=>({render:__district.app.scene.stats(),frame:__district.app.performance.report()}));
  }
  const protectedFiles=JSON.parse(await readFile('backups/district-zero/protected.json','utf8'));
  for(const {path,sha256} of protectedFiles)assert.equal(createHash('sha256').update(await readFile(path)).digest('hex').toUpperCase(),sha256,path);
  report.protectedFiles=protectedFiles.length;
  report.uniqueLocalRequests=new Set(desktop.requests.map(r=>r.file)).size;
  check('Protected homepage, cinematic, Live Campus, festival data, routes and vehicle systems matched their pre-change SHA-256 hashes.');

  stage='homepage, cinematic and campus regression';
  await goto(p,'/?intro=preview&shot=handoff');
  await p.locator('.broadcast-intro[data-finale=handoff]').waitFor({timeout:25000});
  assert.equal(await p.locator('body.signal-logo-travel').count(),1);
  await p.getByRole('button',{name:'Skip intro'}).click();
  await p.locator('[data-blue-home=ready]').waitFor();
  assert.equal(await p.locator('.broadcast-intro,canvas[data-gateway-shader]').count(),0);
  await p.getByRole('link',{name:'Explore Live Campus'}).click();
  await p.locator('[data-model] canvas').waitFor({timeout:25000});
  await p.locator('#level-query').fill('602');
  await p.locator('[data-room-info] h3').getByText('Room 602').waitFor();
  check('The original Signalverse logo handoff and Skip, Blue Dimension homepage, existing Level 06 renderer and classroom finder passed.');
  assert.deepEqual(report.errors,[]);
}

try {await verify();}
catch(error) {
  report.failedStage=stage;report.failure=error.message;throw error;
} finally {
  await browser.close();
  await writeFile(`${output}/${process.argv.includes('--smoke')?'smoke':'browser-report'}.json`,JSON.stringify(report,null,2)+'\n');
}
