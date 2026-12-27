import {InterfaceSound} from './InterfaceSound.js';

let libraries;
function gsapLibrary(){
  return libraries??=import('https://cdn.jsdelivr.net/npm/gsap@3.12.5/+esm').then(module=>module.gsap).catch(()=>null);
}

// The secondary pages retain the opt-in interface sound and their existing
// event/About/pass treatments. The homepage owns its own motion lifecycle.
export async function startNetwork({signal}){
  if(document.body.networkRuntime)return document.body.networkRuntime;
  const runtime=new NetworkRuntime(signal);
  document.body.networkRuntime=runtime;
  await runtime.init();
  return runtime;
}

class NetworkRuntime{
  constructor(signal){
    this.signal=signal;
    this.sound=new InterfaceSound();
    this.preference=matchMedia('(prefers-reduced-motion: reduce)');
    this.version=0;
    try{this.sound.volume=Number(localStorage.getItem('envision.interface-volume')||50)/100;}catch{}
    signal.addEventListener('abort',()=>this.dispose(),{once:true});
  }
  async init(){
    const options={signal:this.signal};
    const controls=document.createElement('div');
    controls.className='network-tools';
    controls.innerHTML='<button type="button" data-network-sound aria-pressed="false">INTERFACE SOUND OFF</button>';
    document.querySelector('.site-footer').append(controls);
    controls.firstElementChild.addEventListener('click',async event=>{
      const button=event.currentTarget;
      const on=await this.sound.toggle();
      if(this.disposed){this.sound.dispose();return;}
      button.textContent=on?'INTERFACE SOUND ON':'INTERFACE SOUND OFF';
      button.setAttribute('aria-pressed',String(on));
    },options);
    document.addEventListener('click',event=>{if(event.target.closest('a,button'))this.sound.play();},options);
    const suspend=()=>void this.sound.context?.suspend();
    const resume=()=>{if(this.sound.enabled)void this.sound.context?.resume();};
    document.addEventListener('visibilitychange',()=>document.hidden?suspend():resume(),options);
    addEventListener('pagehide',event=>{if(event.persisted)suspend();else this.dispose();},options);
    addEventListener('pageshow',event=>{if(event.persisted)resume();},options);
    this.preference.addEventListener('change',()=>void this.refresh(),options);
    await this.refresh();
  }
  async refresh(){
    const version=++this.version;
    this.local?.abort();this.context?.revert();this.gsap?.killTweensOf('.event-poster,[data-pass-event],.about-line');
    if(this.disposed||this.preference.matches)return;
    const gsap=await gsapLibrary();
    if(this.disposed||!gsap||version!==this.version)return;
    this.gsap=gsap;
    this.local=new AbortController();
    const options={signal:this.local.signal};
    this.context=gsap.context(()=>{
      document.addEventListener('festival:pass-change',()=>{
        gsap.fromTo('[data-pass-event]',{x:-12,opacity:.4},{x:0,opacity:1,duration:.22,overwrite:true,clearProps:'transform,opacity'});
      },options);
      if(!matchMedia('(hover:hover) and (pointer:fine)').matches)return;
      for(const word of document.querySelectorAll('.about-line')){
        const move=gsap.quickTo(word,'x',{duration:.25,ease:'power2.out'});
        word.addEventListener('pointermove',e=>{
          const r=word.getBoundingClientRect();
          move(((e.clientX-r.left)/r.width-.5)*14);
        },options);
        word.addEventListener('pointerleave',()=>move(0),options);
      }
      document.addEventListener('pointermove',event=>{
        const poster=event.target.closest('.event-poster');
        if(!poster)return;
        const r=poster.getBoundingClientRect();
        gsap.to(poster,{rotateY:((event.clientX-r.left)/r.width-.5)*5,
          rotateX:-((event.clientY-r.top)/r.height-.5)*4,duration:.22,overwrite:'auto'});
      },{...options,passive:true});
      document.addEventListener('pointerout',event=>{
        const poster=event.target.closest('.event-poster');
        if(poster&&!poster.contains(event.relatedTarget))gsap.to(poster,{rotateX:0,rotateY:0,duration:.25});
      },{...options,passive:true});
    });
  }
  dispose(){
    if(this.disposed)return;
    this.disposed=true;this.local?.abort();this.context?.revert();
    this.gsap?.killTweensOf('.event-poster,[data-pass-event],.about-line');
    this.sound.dispose();
  }
}
