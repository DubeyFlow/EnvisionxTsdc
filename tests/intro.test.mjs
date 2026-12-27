import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {registerHooks} from 'node:module';import {JSDOM} from 'jsdom';
import {IntroDirector} from '../src/city/intro/IntroDirector.js';import {IntroAudio} from '../src/city/intro/IntroAudio.js';import {IntroGraphics} from '../src/city/intro/IntroGraphics.js';
import {CityIntroTour,INTRO_DURATION} from '../src/city/intro/CityIntroTour.js';import {RoadNetwork} from '../src/city/RoadNetwork.js';import {CollisionWorld} from '../src/city/CollisionWorld.js';import {STORES,CITY} from '../src/city/config.js';
import {DestinationManager} from '../src/city/DestinationManager.js';import {StoreFlow,STATES} from '../src/city/StoreFlow.js';
import {AssetRegistry} from '../src/city/AssetRegistry.js';
const hook=registerHooks({resolve(spec,context,next){if(spec==='./CityScene.js'&&context.parentURL?.endsWith('/src/city/CityApp.js'))return {url:new URL('./helpers/CitySceneStub.mjs',import.meta.url).href,shortCircuit:true};return next(spec,context);}});
const {CityApp}=await import('../src/city/CityApp.js');hook.deregister();
const load=async url=>JSON.parse(readFileSync(new URL('../'+url,import.meta.url),'utf8'));
const memory=()=>{const values=new Map();return{getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)}};
const fakeAudio=()=>({muted:true,begin(){this.active=true;},update(){},stop(){this.active=false;},mute(){this.muted=true;this.stop();},async enable(){this.muted=false;return true;},dispose(){this.disposed=true;}});
const graphics=()=>({start(){this.started=true;},seek(t){this.time=t;},stop(){this.started=false;}});
function env({hash='',reduced=false}={}){
  const dom=new JSDOM(readFileSync(new URL('../world/index.html',import.meta.url),'utf8'),{url:'http://localhost/'+hash,pretendToBeVisual:true}),w=dom.window,frames=new Map();let id=0;
  const ctx=new Proxy({},{get:(o,k)=>o[k]||(()=>{})});w.HTMLCanvasElement.prototype.getContext=()=>ctx;
  w.HTMLDialogElement.prototype.showModal=function(){this.setAttribute('open','');};w.HTMLDialogElement.prototype.close=function(){this.removeAttribute('open');this.dispatchEvent(new w.Event('close'));};
  const values={window:w,document:w.document,location:w.location,history:w.history,HTMLElement:w.HTMLElement,AbortController:w.AbortController,CSS:{escape:v=>String(v)},matchMedia:()=>({matches:reduced}),requestAnimationFrame:fn=>{frames.set(++id,fn);return id;},cancelAnimationFrame:key=>frames.delete(key),ResizeObserver:class{observe(){}disconnect(){}}};
  const previous=new Map(Object.keys(values).map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));for(const [k,v]of Object.entries(values))Object.defineProperty(globalThis,k,{value:v,writable:true,configurable:true});
  return{w,frames,click(selector){const el=document.querySelector(selector);assert.ok(el,selector);el.click();},tick(time){const queued=[...frames];frames.clear();for(const[,fn]of queued)fn(time);},close(){dom.window.close();for(const[k,d]of previous){if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k];}}};
}
function appHarness(e,options={}){
  let app,manager;const intro=new IntroDirector({audio:fakeAudio(),graphics:graphics(),storage:options.storage||memory(),reduced:options.reduced||false,onBrowse:()=>manager.show('browse'),onReplay:()=>app.replayIntro()});
  manager=new DestinationManager({onAccess:()=>intro.skip(),onPause:()=>{intro.hideTutorial();app?.pause();}});manager.views.load=load;manager.views.motion=()=>{};
  app=new CityApp(manager,intro,null,()=>null);return{app,intro,manager,dispose(){app.dispose();manager.dispose();intro.dispose();}};
}
test('loading has immediate skip and Quick Browse; skip before readiness completes once when the city attaches',()=>{
  const e=env(),intro=new IntroDirector({audio:fakeAudio(),graphics:graphics(),storage:memory()});let finished=0;
  try{assert.equal(intro.state,'loading');e.click('#intro-skip');assert.equal(intro.state,'complete');assert.ok(document.querySelector('#city-intro').hidden);intro.attach({onFinish:()=>finished++,canTutorial:()=>true});intro.skip();assert.equal(finished,1);assert.equal(document.querySelector('#driving-tutorial').hidden,false);}finally{intro.dispose();e.close();}
});
test('full intro uses the actual app frame loop, freezes the vehicle, hands off to chase and shows the tutorial',()=>{
  const e=env(),h=appHarness(e),initial={...h.app.car.state};
  try{assert.equal(h.app.flow.state,STATES.INTRO);assert.equal(e.frames.size,1);assert.equal(h.app.scene.enhancements,0);e.click('#intro-play');
    const start=performance.now();for(let i=1;i<1000&&h.intro.state==='playing';i++){e.tick(start+i*1000/60);assert.equal(e.frames.size,1);assert.deepEqual(h.app.car.state,initial);}
    assert.equal(h.intro.state,'complete');assert.ok(h.app.flow.canDrive);assert.equal(h.app.scene.rig.firstPerson,false);assert.equal(h.app.scene.rig.scripted,null);
    assert.ok(Math.abs(h.app.scene.camera.position.z-(CITY.spawn.z+Math.cos(CITY.spawn.yaw)*7.2))<1e-8);assert.equal(document.querySelector('#driving-tutorial').hidden,false);assert.equal(h.app.scene.enhancements,1);
    e.click('#tutorial-dismiss');assert.equal(document.querySelector('#driving-tutorial').hidden,true);
  }finally{h.dispose();assert.equal(e.frames.size,0);e.close();}
});
test('skipping at every shot boundary restores controls immediately and preserves car pose',()=>{
  for(const time of[0,1.2,1.9,2.9,3.6,6.7,8.4]){const e=env(),h=appHarness(e);try{const pose={...h.app.car.state};e.click('#intro-play');for(let i=0;i<time*60;i++)h.intro.update(1/60);e.click('#intro-skip');assert.ok(h.app.flow.canDrive);assert.deepEqual(h.app.car.state,pose);assert.equal(h.app.scene.rig.scripted,null);assert.ok(document.querySelector('#city-intro').hidden);}finally{h.dispose();e.close();}}
});
test('reduced motion presents the identity and enters directly without a moving camera sequence',()=>{
  const e=env({reduced:true}),h=appHarness(e,{reduced:true});try{e.click('#intro-play');assert.equal(h.intro.state,'complete');assert.equal(h.intro.elapsed,0);assert.ok(h.app.flow.canDrive);assert.equal(h.app.scene.camera.position.z,CITY.spawn.z+Math.cos(CITY.spawn.yaw)*7.2);}finally{h.dispose();e.close();}
});

test('utility dialogs stop the city loop; selecting content, returning and replaying resume exactly one loop',async()=>{
  const e=env(),h=appHarness(e);try{
    e.click('#intro-skip');e.click('#browse-open');assert.equal(e.frames.size,0);assert.equal(h.app.loop.running,false);
    e.click('#browse-list button[data-store="hq"]');assert.equal(h.app.flow.state,STATES.TRANSITION);assert.equal(e.frames.size,1);
    h.app.flow.update(.85);await h.manager.contentReady;assert.equal(h.app.flow.state,STATES.PAGE);assert.equal(e.frames.size,0);
    e.click('#exit-store');assert.equal(e.frames.size,1);h.app.flow.update(.85);e.click('#help-open');assert.equal(e.frames.size,0);
    assert.equal(h.app.replayIntro(),true);assert.equal(h.app.flow.state,STATES.INTRO);assert.equal(e.frames.size,1);h.intro.skip();assert.equal(e.frames.size,1);
  }finally{h.dispose();e.close();}
});
test('explicit replay preserves the parked pose and cockpit preference; returning from a store never replays',async()=>{
  const e=env(),h=appHarness(e);try{
    e.click('#intro-skip');h.app.scene.rig.firstPerson=true;Object.assign(h.app.car.state,STORES[0].bay);h.app.car.previous={...h.app.car.state};const pose={...h.app.car.state};
    assert.ok(h.app.replayIntro());assert.equal(h.app.flow.state,STATES.INTRO);h.intro.skip();assert.deepEqual(h.app.car.state,pose);assert.equal(h.app.scene.rig.firstPerson,true);assert.equal(h.app.scene.rig.camera.position.y,1.4);
    assert.ok(h.app.enterStore('hq'));h.app.flow.update(.85);await h.manager.contentReady;const elapsed=h.intro.elapsed;e.click('#exit-store');h.app.flow.update(.85);
    assert.ok(h.app.flow.canDrive);assert.equal(h.intro.state,'complete');assert.equal(h.intro.elapsed,elapsed);assert.deepEqual(h.app.car.state,pose);assert.equal(h.app.scene.rig.firstPerson,true);
  }finally{h.dispose();e.close();}
});
test('seen sessions and explicit content links bypass the introduction; existing content can be adopted without remounting',()=>{
  const storage=memory();storage.setItem('envision.city-intro.seen.v1','1');
  for(const options of[{storage},{hash:'#store/campus?floor=a-1'}]){const e=env(options),h=appHarness(e,options);try{assert.equal(h.intro.state,'complete');assert.ok(document.querySelector('#city-intro').hidden);assert.ok(h.app.flow.canDrive);}finally{h.dispose();e.close();}}
  let pages=0,locks=0;const flow=new StoreFlow({capture:()=>({vehicle:{x:1},camera:{firstPerson:true}}),lock:()=>locks++,restore(){},onPage:()=>pages++});flow.start();assert.ok(flow.adoptPage('campus'));assert.equal(flow.state,STATES.PAGE);assert.equal(pages,0);assert.equal(locks,1);assert.equal(flow.replayIntro(),false);
});
test('Quick Browse interrupts the intro, opens real sections and visibility suspension does not advance playback',async()=>{
  const e=env(),h=appHarness(e);try{e.click('#intro-play');h.intro.update(.08);const before=h.intro.elapsed;h.intro.suspend(true);h.intro.update(.08);assert.equal(h.intro.elapsed,before);h.intro.suspend(false);
    e.click('#intro-browse');assert.equal(h.intro.state,'complete');assert.ok(document.querySelector('#browse').open);e.click('#browse-list button[data-store="events"]');h.app.flow.update(.85);await h.manager.contentReady;assert.equal(h.app.flow.state,STATES.PAGE);assert.match(document.querySelector('#store-title').textContent,/EVENTS/);
  }finally{h.dispose();e.close();}
});
test('content opened while the engine loads is adopted without another page mount, and intro focus skips hidden controls',async()=>{
  const e=env();let manager;const intro=new IntroDirector({audio:fakeAudio(),graphics:graphics(),storage:memory(),onBrowse:()=>manager.show('browse')});
  manager=new DestinationManager({onAccess:()=>intro.skip()});manager.views.load=load;manager.views.motion=()=>{};let app;
  try{e.click('#intro-browse');manager.open('hq');await manager.contentReady;const version=manager.views.version,content=document.querySelector('#store-body').innerHTML;
    app=new CityApp(manager,intro,null,()=>null);assert.equal(app.flow.state,STATES.PAGE);assert.equal(manager.views.version,version);assert.equal(document.querySelector('#store-body').innerHTML,content);manager.requestExit();app.flow.update(.85);
    assert.ok(app.replayIntro());document.querySelector('#intro-browse').focus();document.querySelector('#intro-browse').dispatchEvent(new e.w.KeyboardEvent('keydown',{key:'Tab',bubbles:true,cancelable:true}));assert.equal(document.activeElement.id,'intro-skip');
  }finally{app?.dispose();manager.dispose();intro.dispose();e.close();}
});
test('graphics failure removes the intro gate and leaves Quick Browse functional',()=>{
  const e=env(),h=appHarness(e);try{e.click('#intro-play');h.app.fail('Test graphics loss');assert.equal(h.intro.state,'failed');assert.ok(document.querySelector('#city-intro').hidden);assert.equal(document.querySelector('#city-shell').inert,false);assert.equal(e.frames.size,0);h.manager.open('hq');assert.equal(h.manager.page.hidden,false);}finally{h.dispose();e.close();}
});
test('camera tour samples avoid building interiors and end at the exact settled camera for all parking locations',()=>{
  const roads=new RoadNetwork(),collision=new CollisionWorld(roads);for(const s of STORES)collision.addBox(s.x,s.z,s.width,s.depth,s.height+3);
  for(const car of[CITY.spawn,...STORES.map(s=>s.bay)]){const end={position:{x:car.x-Math.sin(car.yaw)*7.2,y:3.2,z:car.z+Math.cos(car.yaw)*7.2},target:{x:car.x+Math.sin(car.yaw)*4,y:.9,z:car.z-Math.cos(car.yaw)*4},fov:50,firstPerson:false};const tour=new CityIntroTour(roads,collision,car,end);
    for(let t=0;t<=INTRO_DURATION;t+=1/30){const view=tour.sample(t);assert.ok([...Object.values(view.position),...Object.values(view.target),view.fov].every(Number.isFinite));for(const b of collision.boxes)assert.ok(!(view.position.y<b.height&&Math.abs(view.position.x-b.x)<b.width/2&&Math.abs(view.position.z-b.z)<b.depth/2));}
    const view=tour.sample(INTRO_DURATION);assert.deepEqual(view.position,end.position);assert.deepEqual(view.target,end.target);assert.equal(view.fov,end.fov);}
});
test('GSAP timeline is paused and clock-seeked; late loads and rejected animation imports cannot revive skipped playback',async()=>{
  const e=env();let resolve,built=0,killed=0;const timeline={fromTo(){return this;},time(t){this.t=t;},kill(){killed++;}};const gsap={context(fn){built++;fn();return{revert(){}};},timeline(options){assert.equal(options.paused,true);return timeline;}};
  try{const animation=new IntroGraphics(document.querySelector('#city-intro'),{load:()=>new Promise(done=>resolve=done)});const pending=animation.start();animation.stop();resolve(gsap);await pending;assert.equal(built,0);
    const active=new IntroGraphics(document.querySelector('#city-intro'),{load:async()=>gsap});await active.start();active.seek(5);assert.equal(timeline.t,5);active.stop();assert.equal(killed,1);
    const failed=new IntroGraphics(document.querySelector('#city-intro'),{load:async()=>{throw Error('offline');}});await failed.start();assert.equal(failed.timeline,null);
    const assets=new AssetRegistry(),warn=console.warn;try{console.warn=()=>{};assert.equal(await assets.model('assets/models/test-only-unavailable.glb'),null);assert.equal(assets.pending.size,1);assert.equal(await assets.model('assets/models/test-only-unavailable.glb'),null);}finally{console.warn=warn;assets.dispose();}
  }finally{e.close();}
});
function audioContext(){
  const param=()=>({value:0,setValueAtTime(){},setTargetAtTime(){},cancelScheduledValues(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}});
  return{state:'suspended',currentTime:0,destination:{},nodes:[],createGain(){return{gain:param(),connect(){},disconnect(){}};},createOscillator(){const n={frequency:param(),connect(){},disconnect(){},start(){},stop(){}};this.nodes.push(n);return n;},async resume(){this.state='running';},async close(){this.state='closed';}};
}
test('sound never constructs a context until an explicit enable, and mute/disposal stop every voice',async()=>{
  let created=0;const context=audioContext(),audio=new IntroAudio({createContext:()=>{created++;return context;}});audio.begin();audio.update(1);assert.equal(created,0);
  assert.ok(await audio.enable());audio.begin();for(let i=0;i<20;i++)audio.update(i*.5);assert.equal(created,1);assert.ok(context.nodes.length<=12);audio.mute();assert.equal(audio.voices.size,0);assert.equal(audio.muted,true);audio.dispose();assert.equal(context.state,'closed');
});
test('audio permission failures and enable/mute races remain silent and do not block entry',async()=>{
  const blocked=new IntroAudio({createContext:()=>{throw Error('unsupported');}});assert.equal(await blocked.enable(),false);assert.equal(blocked.muted,true);
  const context=audioContext();let resume;context.resume=()=>new Promise(done=>{resume=done;});const audio=new IntroAudio({createContext:()=>context});const pending=audio.enable();audio.mute();resume();assert.equal(await pending,false);assert.equal(audio.muted,true);assert.equal(audio.voices.size,0);audio.dispose();blocked.dispose();
  const e=env(),delayed=audioContext();let resolve;delayed.resume=()=>new Promise(done=>{resolve=done;});const uiAudio=new IntroAudio({createContext:()=>delayed}),intro=new IntroDirector({audio:uiAudio,graphics:graphics(),storage:memory()});
  try{e.click('#intro-sound');assert.equal(uiAudio.enabling,true);e.click('#intro-sound');assert.equal(uiAudio.muted,true);assert.equal(uiAudio.enabling,false);resolve();await new Promise(done=>setImmediate(done));assert.equal(uiAudio.muted,true);assert.match(document.querySelector('#intro-sound').textContent,/Sound off/);}finally{intro.dispose();e.close();}
});
test('the real pinned GSAP engine animates and reverts the typography using the manual timeline',async()=>{
  const e=env(),prior=Object.getOwnPropertyDescriptor(globalThis,'getComputedStyle');Object.defineProperty(globalThis,'getComputedStyle',{configurable:true,value:e.w.getComputedStyle.bind(e.w)});
  const module=await import('gsap/dist/gsap.js'),gsap=module.gsap||module.default.gsap;const graphic=new IntroGraphics(document.querySelector('#city-intro'),{load:async()=>gsap});
  try{await graphic.start();graphic.seek(.2);const letter=document.querySelector('[data-intro-letter]');assert.match(letter.style.transform,/translate/);graphic.seek(1.4);assert.ok(graphic.timeline.paused());graphic.stop();assert.equal(letter.style.transform,'');}
  finally{graphic.stop();gsap.ticker.sleep();if(prior)Object.defineProperty(globalThis,'getComputedStyle',prior);else delete globalThis.getComputedStyle;e.close();}
});
