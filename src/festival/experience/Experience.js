import {CHAPTERS,clamp,sampleScore} from './score.js';
import {escapeHTML,categoryLabel} from '../EventData.js';

let essential;
// Network/decode work starts under Rosie. The GPU scene starts only at handoff.
export function preloadExperience(){
  if(essential)return essential;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches||navigator.connection?.saveData)return Promise.resolve(null);
  essential=Promise.all([import('https://cdn.jsdelivr.net/npm/gsap@3.12.5/+esm'),import('./FrameScene.js'),document.fonts.ready]).catch(()=>null);
  const image=new Image();image.src='/assets/site/world-preview.webp';void image.decode().catch(()=>{});
  return essential;
}
export function challengeLinks(data){
  const e=escapeHTML;
  return data.events.map((event,i)=>`<a class="challenge-choice" href="/events/?event=${encodeURIComponent(event.id)}" data-challenge="${i}" data-event="${e(event.id)}"><span class="challenge-number">${String(i+1).padStart(2,'0')} / ${e(categoryLabel(data,event))}</span><strong>${e(event.title)}</strong><span class="challenge-details">${event.detailsStatus==='verified'?e(event.description||'Explore this event'):'Details Coming Soon'} <b aria-hidden="true">↗</b></span></a>`).join('')||'<p>The official programme is being prepared. <a href="/events/">Visit Events ↗</a></p>';
}

export async function startExperience({signal}={}){
  const stage=document.querySelector('[data-experience-stage]');if(!stage||signal.aborted)return;
  if(stage.experience)return stage.experience;
  const experience=new Experience(stage,signal);stage.experience=experience;await experience.init();return experience;
}
class Experience {
  constructor(stage,signal){
    this.stage=stage;this.signal=signal;this.root=stage.closest('.next-experience');this.panels=[...stage.querySelectorAll('[data-chapter]')];this.links=[...stage.querySelectorAll('[data-chapter-link]')];
    this.preference=matchMedia('(prefers-reduced-motion: reduce)');this.small=matchMedia('(max-height:560px)');
    this.pointer={x:0,y:0};this.targetPointer={x:0,y:0};this.progress=0;this.target=0;this.velocity=0;this.breakAmount=0;this.broken=false;this.challenge=0;this.raf=0;this.renderCount=0;this.active=-1;this.disposed=false;this.inView=true;this.userStatic=false;this.last=0;this.samples=[];
    this.motionButton=stage.querySelector('[data-experience-motion]');this.readScroll=this.readScroll.bind(this);this.tick=this.tick.bind(this);
    const options={signal};
    addEventListener('scroll',this.readScroll,{...options,passive:true});addEventListener('resize',()=>this.resize(),options);
    addEventListener('pagehide',event=>{if(event.persisted)this.pause();else this.dispose();},options);
    addEventListener('pageshow',()=>{if(!this.disposed){this.readScroll();this.wake();}},options);
    document.addEventListener('visibilitychange',()=>document.hidden?this.pause():this.wake(),options);
    document.addEventListener('escape:finished',()=>this.wake(),options);
    document.querySelector('#site-menu')?.addEventListener('close',()=>this.wake(),options);
    stage.addEventListener('pointermove',event=>{if(event.pointerType==='touch'&&event.buttons===0)return;const r=stage.getBoundingClientRect();this.targetPointer.x=clamp((event.clientX-r.left)/r.width)*2-1;this.targetPointer.y=clamp((event.clientY-r.top)/r.height)*2-1;this.wake();},{...options,passive:true});
    stage.addEventListener('pointerleave',()=>{this.targetPointer={x:0,y:0};this.wake();},options);
    stage.querySelector('[data-break-frame]').addEventListener('click',event=>{this.broken=!this.broken;event.currentTarget.setAttribute('aria-pressed',String(this.broken));event.currentTarget.querySelector('span').textContent=this.broken?'PUT IT BACK TOGETHER':'BREAK IT APART';this.wake();},options);
    stage.addEventListener('pointerover',event=>{const choice=event.target.closest('[data-challenge]');if(choice){this.challenge=Number(choice.dataset.challenge)+1;this.wake();}},options);
    stage.addEventListener('focusin',event=>{const choice=event.target.closest('[data-challenge]');if(choice){this.challenge=Number(choice.dataset.challenge)+1;this.wake();}},options);
    this.links.forEach((link,i)=>link.addEventListener('click',event=>{if(!this.enhanced)return;event.preventDefault();history.pushState({chapter:CHAPTERS[i].id},'',link.getAttribute('href'));this.jump(i,true);},options));
    addEventListener('popstate',()=>{if(this.enhanced)this.jump(Math.max(0,CHAPTERS.findIndex(c=>'#'+c.id===location.hash)));},options);
    this.motionButton.addEventListener('click',()=>{this.userStatic=!this.userStatic;void this.refresh();},options);
    stage.querySelector('[data-open-browse]').addEventListener('click',()=>document.querySelector('#menu-open').click(),options);
    this.preference.addEventListener('change',()=>void this.refresh(),options);this.small.addEventListener('change',()=>this.configure(),options);
    signal.addEventListener('abort',()=>this.dispose(),{once:true});
  }
  async init(){
    this.assets=await preloadExperience();if(this.disposed)return;
    this.configure();const selected=CHAPTERS.findIndex(c=>'#'+c.id===location.hash);if(this.enhanced&&selected>=0){this.jump(selected);this.progress=this.target;this.draw();}
    this.observer=new IntersectionObserver(entries=>{this.inView=entries[0].isIntersecting;this.inView?this.wake():this.pause();});this.observer.observe(this.root);
  }
  async refresh(){if(!this.assets&&!this.preference.matches)this.assets=await preloadExperience();if(!this.disposed)this.configure();}
  jump(index,focus=false){const distance=this.root.offsetHeight-this.stage.offsetHeight;this.pendingFocus=focus?index:null;scrollTo({top:this.root.offsetTop+distance*index/(CHAPTERS.length-1),behavior:'instant'});this.readScroll();}
  configure(){
    if(this.disposed)return;const wasEnhanced=this.enhanced,previousChapter=this.active,enabled=!!this.assets&&!this.preference.matches&&!this.small.matches&&!this.userStatic;
    this.enhanced=enabled;this.root.classList.toggle('is-spatial',enabled);this.motionButton.setAttribute('aria-pressed',String(enabled));this.motionButton.textContent=enabled?'MOTION ON':'MOTION OFF';
    if(!enabled){this.pause();this.timeline?.revert();this.timeline=null;this.scene?.dispose();this.scene=null;this.panels.forEach(p=>{p.inert=false;p.removeAttribute('aria-hidden');p.removeAttribute('style');});this.stage.removeAttribute('style');this.links.forEach(l=>l.removeAttribute('aria-current'));this.root.dataset.render='static';if(wasEnhanced&&previousChapter>=0)this.panels[previousChapter].scrollIntoView({block:'start',behavior:'instant'});return;}
    const [{gsap},{FrameScene}]=this.assets;
    this.timeline?.revert();
    this.timeline=gsap.timeline({paused:true,defaults:{ease:'power2.inOut'}});
    this.panels.forEach((panel,i)=>{gsap.set(panel,{autoAlpha:i===0?1:0});if(i>0)this.timeline.fromTo(panel,{autoAlpha:0,yPercent:9,rotateX:-3},{autoAlpha:1,yPercent:0,rotateX:0,duration:.64},i-1+.36);if(i<5)this.timeline.to(panel,{autoAlpha:0,yPercent:-10,rotateX:4,duration:.64},i+.36);});
    try{if(!this.scene){this.scene=new FrameScene(this.stage.querySelector('[data-frame-canvas]'),{compact:innerWidth<760,onFailure:()=>{this.userStatic=true;this.configure();}});void this.scene.load().then(()=>this.wake());}this.root.dataset.render='webgl';}
    catch{this.scene?.dispose();this.scene=null;this.root.dataset.render='html';}
    this.resize();if(!wasEnhanced&&previousChapter>=0)this.jump(previousChapter);this.progress=this.target;this.draw(0);this.wake();
  }
  resize(){if(!this.enhanced)return;this.scene?.resize(this.stage.clientWidth,this.stage.clientHeight);this.readScroll();this.draw(0);}
  readScroll(){if(!this.enhanced)return;const rect=this.root.getBoundingClientRect(),distance=this.root.offsetHeight-this.stage.offsetHeight;this.target=clamp(-rect.top/Math.max(1,distance))*5;this.wake();}
  canRender(){return this.enhanced&&!this.disposed&&!document.hidden&&this.inView&&!document.body.classList.contains('escape-is-playing')&&!document.body.classList.contains('menu-is-open');}
  wake(){if(this.canRender()&&!this.raf){this.last=0;this.raf=requestAnimationFrame(this.tick);}}
  pause(){cancelAnimationFrame(this.raf);this.raf=0;this.last=0;}
  tick(now){
    this.raf=0;if(!this.canRender())return;const rawDt=this.last?(now-this.last)/1000:0,dt=rawDt?Math.min(.06,rawDt):1/60;this.last=now;
    const previous=this.progress,blend=1-Math.exp(-dt*14);this.progress+=(this.target-this.progress)*blend;
    this.velocity+=(clamp((this.progress-previous)/dt,-5,5)-this.velocity)*blend;
    this.pointer.x+=(this.targetPointer.x-this.pointer.x)*blend;this.pointer.y+=(this.targetPointer.y-this.pointer.y)*blend;this.breakAmount+=((this.broken?1:0)-this.breakAmount)*blend;
    this.draw(dt);if(rawDt>0){this.samples.push(rawDt*1000);if(this.samples.length===90){const mean=this.samples.reduce((a,b)=>a+b,0)/90;if(mean>24)this.scene?.lowerQuality();this.samples=[];}}
    // Demand-render: no idle GPU loop. Wake on scroll, pointer, resize, visibility.
    const unsettled=Math.abs(this.target-this.progress)>.0003||Math.abs(this.pointer.x-this.targetPointer.x)>.0003||Math.abs(this.pointer.y-this.targetPointer.y)>.0003||Math.abs(this.breakAmount-(this.broken?1:0))>.0003||Math.abs(this.velocity)>.01;
    if(unsettled)this.raf=requestAnimationFrame(this.tick);
  }
  draw(){
    if(!this.enhanced||this.disposed)return;const score=sampleScore(this.progress),a=CHAPTERS[score.a],b=CHAPTERS[score.b],gsap=this.assets[0].gsap;
    this.timeline.time(this.progress,false);
    for(const[key,from,to]of[['--scene-paper',a.background,b.background],['--scene-ink',a.ink,b.ink],['--scene-accent',a.accent,b.accent]])this.stage.style.setProperty(key,gsap.utils.interpolate(from,to,score.t));
    this.stage.style.setProperty('--travel',String(this.progress/5));this.stage.style.setProperty('--pointer-x',this.pointer.x.toFixed(3));this.stage.style.setProperty('--pointer-y',this.pointer.y.toFixed(3));
    this.scene?.render(score,{pointer:this.pointer,breakAmount:this.breakAmount,velocity:this.velocity,challenge:this.challenge});this.renderCount++;
    if(score.chapter!==this.active){
      this.active=score.chapter;this.root.dataset.chapter=CHAPTERS[this.active].id;
      this.panels.forEach((p,i)=>{p.inert=i!==this.active;p.setAttribute('aria-hidden',String(i!==this.active));});this.links.forEach((l,i)=>i===this.active?l.setAttribute('aria-current','step'):l.removeAttribute('aria-current'));
      this.stage.querySelector('[data-chapter-status]').textContent=`${String(this.active+1).padStart(2,'0')} / ${CHAPTERS[this.active].label.toUpperCase()}`;
    }
    if(this.pendingFocus===this.active&&Math.abs(this.progress-this.target)<.03){this.panels[this.active].querySelector('h1,h2')?.focus({preventScroll:true});this.pendingFocus=null;}
  }
  dispose(){
    if(this.disposed)return this.disposal;this.pause();this.disposed=true;this.observer?.disconnect();this.timeline?.revert();this.timeline=null;const gpu=this.scene?.dispose();this.scene=null;
    return this.disposal={pendingRAF:this.raf,renderCount:this.renderCount,gpu,canvases:this.stage.querySelectorAll('canvas').length};
  }
}
