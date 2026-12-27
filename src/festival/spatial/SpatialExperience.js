import {loadEvents,escapeHTML} from '../EventData.js';
import {advanceJourney,clamp,JOURNEY} from './journey.js';

let resources;
export function preloadDimension(){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches||navigator.connection?.saveData)return Promise.resolve(null);
  return resources??=Promise.all([import('./SpatialScene.js'),document.fonts.load('100px EnvisionDisplay'),document.fonts.load('600 30px SpaceGrotesk'),import('https://cdn.jsdelivr.net/npm/gsap@3.12.5/+esm')]).catch(()=>null);
}
export async function startDimension({signal}){
  const root=document.querySelector('[data-dimension]');if(!root||signal.aborted)return;
  if(root.experience)return root.experience;
  root.experience=new SpatialExperience(root,signal);await root.experience.init();return root.experience;
}
class SpatialExperience {
  constructor(root,parentSignal){
    this.root=root;this.abort=new AbortController();this.signal=this.abort.signal;this.track=root.querySelector('[data-scroll-track]');this.viewport=root.querySelector('[data-spatial-canvas]');
    this.maxProgress=1;this.progress=0;this.target=0;this.velocity=0;this.pointer={x:0,y:0};this.pointerTarget={x:0,y:0};this.raf=0;this.last=0;this.disposed=false;this.userStatic=false;this.enabled=false;this.samples=[];this.renderCount=0;this.inView=true;
    this.preference=matchMedia('(prefers-reduced-motion: reduce)');this.motionButton=root.querySelector('[data-spatial-motion]');this.status=root.querySelector('[data-spatial-status]');this.meter=root.querySelector('[role=progressbar]');
    this.fallbackLinks=[...root.querySelectorAll('.dimension-semantic a')];
    const options={signal:this.signal};this.tick=this.tick.bind(this);
    parentSignal.addEventListener('abort',()=>this.dispose(),{once:true,signal:this.signal});
    addEventListener('scroll',()=>this.readScroll(),{...options,passive:true});addEventListener('resize',()=>this.resize(),options);
    addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;this.pointerTarget={x:clamp(e.clientX/innerWidth)*2-1,y:1-clamp(e.clientY/innerHeight)*2};this.wake();},{...options,passive:true});
    document.documentElement.addEventListener('pointerleave',()=>{this.pointerTarget={x:0,y:0};this.wake();},options);
    document.addEventListener('visibilitychange',()=>document.hidden?this.pause():this.wake(),options);
    document.addEventListener('escape:finished',()=>{this.readScroll();this.wake();},options);
    document.querySelector('#site-menu').addEventListener('close',()=>this.wake(),options);
    addEventListener('pagehide',e=>e.persisted?this.pause():this.dispose(),options);addEventListener('pageshow',()=>{this.readScroll();this.wake();},options);
    this.preference.addEventListener('change',()=>void this.configure(),options);
    this.motionButton.addEventListener('click',()=>{this.userStatic=!this.userStatic;void this.configure();},options);
    root.querySelector('[data-spatial-browse]').addEventListener('click',()=>document.querySelector('#menu-open').click(),options);
    root.querySelectorAll('[data-spatial-jump]').forEach(link=>link.addEventListener('click',e=>{if(!this.enabled)return;e.preventDefault();history.pushState({},'',link.getAttribute('href'));this.jump(Number(link.dataset.spatialJump));},options));
    addEventListener('popstate',()=>{if(this.enabled)this.jump(location.hash==='#break-the-frame'?.55:0);},options);
  }
  async init(){this.eventData=await loadEvents(this.signal).catch(()=>({events:[],categories:[]}));if(this.disposed)return;this.mountEvents();await this.configure();if(this.disposed)return;if(this.enabled&&location.hash==='#break-the-frame'){this.jump(.55);this.progress=this.target;this.draw();}this.observer=new IntersectionObserver(entries=>{this.inView=entries[0].isIntersecting;this.inView?this.wake():this.pause();});this.observer.observe(this.track);}
  async configure(){
    const previous=this.progress,shouldEnable=!this.preference.matches&&!navigator.connection?.saveData&&!this.userStatic;
    if(!shouldEnable){this.staticMode('static');return;}
    const loaded=await preloadDimension();if(this.disposed)return;
    if(!loaded){this.staticMode('static');return;}
    // A preference can change while the module/fonts are loading.
    if(this.preference.matches||this.userStatic){this.staticMode('static');return;}
    if(!this.scene){try{const[{SpatialScene}]=loaded;this.scene=new SpatialScene(this.viewport,{eventData:this.eventData,gsap:loaded[3].gsap,onFailure:()=>{this.userStatic=true;this.staticMode('unavailable');}});}catch{this.staticMode('unavailable');return;}}
    this.maxProgress=this.scene.events.endProgress;this.track.style.height=(100+(innerWidth<760?450:500)*this.maxProgress)+'svh';this.enabled=true;this.root.classList.add('has-spatial-scene');this.root.dataset.render='webgl';this.motionButton.textContent='MOTION ON';this.motionButton.setAttribute('aria-pressed','true');this.resize();
    this.fallbackLinks.forEach(link=>link.tabIndex=-1);
    if(this.restoring){this.jump(previous);this.progress=this.target;this.velocity=0;this.restoring=false;}
    this.draw();this.wake();
  }
  staticMode(reason){
    const was=this.enabled;this.pause();this.enabled=false;this.scene?.dispose();this.scene=null;this.track.style.height='';this.root.querySelector('[data-event-overlay]').hidden=true;this.root.querySelector('[data-event-index]').hidden=false;this.root.classList.remove('has-spatial-scene');this.root.dataset.render=reason;this.motionButton.textContent='MOTION OFF';this.motionButton.setAttribute('aria-pressed','false');
    this.fallbackLinks.forEach(link=>link.removeAttribute('tabindex'));
    if(was){this.restoring=true;this.root.querySelector(this.progress>JOURNEY.sceneBoundary?'#break-the-frame':'#dimension-opening')?.scrollIntoView({block:'start',behavior:'instant'});}
  }
  readScroll(){if(!this.enabled||this.disposed)return;const rect=this.track.getBoundingClientRect();this.target=clamp(-rect.top/Math.max(1,this.track.offsetHeight-innerHeight))*this.maxProgress;this.wake();}
  resize(){if(!this.enabled||this.disposed)return;this.track.style.height=(100+(innerWidth<760?450:500)*this.maxProgress)+'svh';this.scene.resize(innerWidth,innerHeight);this.readScroll();this.draw();}
  jump(progress){scrollTo({top:this.track.getBoundingClientRect().top+scrollY+progress/this.maxProgress*(this.track.offsetHeight-innerHeight),behavior:'instant'});this.readScroll();}
  canRender(){return this.enabled&&!this.disposed&&this.inView&&!document.hidden&&!document.body.classList.contains('escape-is-playing')&&!document.body.classList.contains('menu-is-open');}
  wake(){if(this.canRender()&&!this.raf){this.last=0;this.raf=requestAnimationFrame(this.tick);}}
  pause(){cancelAnimationFrame(this.raf);this.raf=0;this.last=0;}
  tick(now){
    this.raf=0;if(!this.canRender())return;
    const raw=this.last?(now-this.last)/1000:0,dt=raw?Math.min(raw,.05):1/60;this.last=now;
    const next=advanceJourney(this.progress,this.velocity,this.target,dt,this.maxProgress);this.progress=next.progress;this.velocity=next.velocity;
    const blend=1-Math.exp(-dt*8);this.pointer.x+=(this.pointerTarget.x-this.pointer.x)*blend;this.pointer.y+=(this.pointerTarget.y-this.pointer.y)*blend;
    this.draw(dt);
    if(raw){this.samples.push(raw*1000);if(this.samples.length>=90){if(this.samples.reduce((a,b)=>a+b,0)/this.samples.length>24)this.scene.lowerQuality();this.samples=[];}}
    if(this.scene.eventsMoving||Math.abs(this.target-this.progress)>.00001||Math.abs(this.velocity)>.00003||Math.hypot(this.pointer.x-this.pointerTarget.x,this.pointer.y-this.pointerTarget.y)>.0003)this.raf=requestAnimationFrame(this.tick);
  }
  draw(dt=0){
    if(!this.enabled||this.disposed)return;this.scene.render(this.progress,this.pointer,dt);this.renderCount++;
    const value=Math.round(this.progress/this.maxProgress*100),label=this.progress>1.28?'03 / EVENT DIMENSION':this.progress<JOURNEY.sceneBoundary?'01 / ENVISION':'02 / BREAK THE FRAME';
    this.meter.setAttribute('aria-valuenow',String(value));this.meter.style.setProperty('--progress',String(this.progress/this.maxProgress));this.updateEvents();this.root.querySelector('[data-spatial-percent]').textContent=String(value).padStart(2,'0')+'%';this.status.textContent=label;
    this.root.dataset.scene=this.progress<JOURNEY.sceneBoundary?'identity':'break-the-frame';
  }
  mountEvents(){
    const box=document.createElement('div');box.className='event-dimension-ui';box.innerHTML='<nav data-event-index aria-label="Event exhibition index"></nav><aside data-event-overlay hidden aria-label="Focused exhibition event"></aside>';this.root.append(box);
    const nav=box.querySelector('nav');nav.innerHTML=this.eventData.events.map((ev,i)=>`<button data-event-jump="${i}">${escapeHTML(ev.title)}</button>`).join('')||'<a href="/events/">Open Events ↗</a>';
    nav.addEventListener('click',e=>{const b=e.target.closest('[data-event-jump]');if(b&&this.enabled)this.jump((18-(-116-Number(b.dataset.eventJump)*38))/77);else if(b)location.href='/events/?event='+encodeURIComponent(this.eventData.events[Number(b.dataset.eventJump)].id);},{signal:this.signal});
    let down;
    addEventListener('pointerdown',e=>{if(!e.target.closest('a,button,nav,aside'))down={x:e.clientX,y:e.clientY};},{signal:this.signal});
    addEventListener('pointerup',e=>{if(!down)return;const moved=Math.hypot(e.clientX-down.x,e.clientY-down.y);down=null;if(moved<8&&this.enabled){const hit=this.scene.events.hit(e.clientX,e.clientY);if(hit>=0)location.href='/events/?event='+encodeURIComponent(this.eventData.events[hit].id);}},{signal:this.signal});
    addEventListener('pointermove',e=>{if(!this.enabled||e.pointerType==='touch')return;const hit=e.target.closest('a,button,nav,aside')?-1:this.scene.events.hit(e.clientX,e.clientY);if(hit!==this.scene.events.hover){this.scene.events.hover=hit;this.root.style.cursor=hit>=0?'pointer':'';this.wake();}},{signal:this.signal,passive:true});
  }
  updateEvents(){
    const events=this.scene.events,nav=this.root.querySelector('[data-event-index]'),overlay=this.root.querySelector('[data-event-overlay]');nav.hidden=this.progress<1.28;
    nav.querySelectorAll('button').forEach((b,i)=>{if(i===events.focus)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current');});
    overlay.hidden=events.focus<0;if(events.focus!==this.focusedEvent){this.focusedEvent=events.focus;if(events.focus>=0){const r=events.records[events.focus].entry,e=escapeHTML;overlay.innerHTML=`<p>${e(r.category)}</p><h2>${e(r.event.title)}</h2><p>${e(r.event.description||'Details Coming Soon')}</p><p class="event-hover-info">${r.event.detailsStatus==='verified'?'Read the official rules and eligibility.':'Rules, date and venue await confirmation.'}</p><a href="/events/?event=${encodeURIComponent(r.event.id)}">EXPLORE EVENT ↗</a><a href="/register/?event=${encodeURIComponent(r.event.id)}">${r.event.registration?.status==='open'?'REGISTRATION':'PREVIEW REGISTRATION'} ↗</a>`;}}
    overlay.classList.toggle('is-hovered',events.hover>=0);
  }
  dispose(){if(this.disposed)return this.disposal;this.pause();this.disposed=true;this.observer?.disconnect();this.abort.abort();const gpu=this.scene?.dispose();this.scene=null;return this.disposal={pendingRAF:0,renderCount:this.renderCount,gpu,canvases:this.viewport.querySelectorAll('canvas').length};}
}
