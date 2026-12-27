import {MOTION} from './motion-config.js';
export async function startMotion({signal}){
  const preference=matchMedia('(prefers-reduced-motion: reduce)');if(preference.matches)return;
  let gsap;try{({gsap}=await import('https://cdn.jsdelivr.net/npm/gsap@3.12.5/+esm'));}catch{return;}
  if(signal.aborted)return;
  const fine=matchMedia('(hover:hover) and (pointer:fine)'),desktop=matchMedia('(min-width:901px) and (hover:hover) and (pointer:fine)');
  let raf=0,timeline,active=true,intro,passTween;const sequence=document.querySelector('.wall-sequence'),stage=sequence?.querySelector('.wall-stage');
  if(desktop.matches)document.documentElement.classList.remove('no-motion');
  document.documentElement.style.setProperty('--page-motion',MOTION.page+'s');
  const ctx=gsap.context(()=>{
    if(stage){
      // One opening score operating on the final hero itself, without a detached loader.
      intro=gsap.timeline({defaults:{ease:'power3.inOut'},onComplete:()=>stage.classList.add('intro-complete')})
        .from('.wall-blue',{scaleX:.02,rotation:-14,duration:.7},0)
        .from('.wall-title .type-line',{yPercent:115,rotation:5,stagger:.15,duration:.9},.12)
        .from('.wall-logo',{clipPath:'inset(0 100% 0 0)',rotation:12,duration:.8},.4)
        .from('.wall-tape',{scaleX:0,rotation:-12,duration:.6},.6)
        .from('.wall-footer,.wall-meta',{opacity:0,y:12,duration:.6},1);
      intro.timeScale(intro.duration()/MOTION.opening);
      if(desktop.matches){
        timeline=gsap.timeline({paused:true,defaults:{ease:'none'}})
          .to('.wall-title .type-line:first-child',{xPercent:-45,rotation:-7,opacity:0},0)
          .to('.wall-title .type-line:last-child',{xPercent:40,rotation:7,opacity:0},0)
          .to('.wall-logo',{scale:.34,x:()=>{const logo=stage.querySelector('.wall-logo');return stage.clientWidth*.16-logo.offsetLeft-logo.offsetWidth*.33;},y:()=>{const logo=stage.querySelector('.wall-logo');return 8-logo.offsetTop-logo.offsetHeight*.33;},rotation:0},0)
          .to('.wall-blue',{scale:2.4,rotation:0},0)
          .to(stage,{backgroundColor:'#0866F5'},0)
          .to('.wall-meta',{color:'#F5F7FC'},0)
          .to('.wall-tape',{rotation:0,yPercent:-300,opacity:0},0)
          .to('.wall-footer',{autoAlpha:0,y:-35},0)
          .fromTo('.wall-next',{visibility:'hidden',opacity:0,y:100},{visibility:'visible',opacity:1,y:0},.25)
          .fromTo('.frame-outline',{scale:.4,rotation:-25},{scale:1,rotation:-5},.25);
        const update=()=>{raf=0;if(!active)return;const rect=sequence.getBoundingClientRect(),distance=sequence.offsetHeight-innerHeight;if(rect.top<0&&intro.progress()<1)intro.progress(1);timeline.progress(Math.max(0,Math.min(1,-rect.top/Math.max(1,distance))));};
        const schedule=()=>{if(active&&!raf)raf=requestAnimationFrame(update);};
        addEventListener('scroll',schedule,{passive:true,signal});addEventListener('resize',schedule,{passive:true,signal});
        intro.eventCallback('onComplete',()=>{stage.classList.add('intro-complete');update();});
      }
    }
    if(fine.matches){
      document.querySelectorAll('[data-tilt]').forEach(el=>{
        const x=gsap.quickTo(el,'rotationY',{duration:MOTION.pointer,ease:'power2.out'}),y=gsap.quickTo(el,'rotationX',{duration:MOTION.pointer,ease:'power2.out'});
        el.addEventListener('pointermove',ev=>{if(!active)return;const r=el.getBoundingClientRect();x(((ev.clientX-r.left)/r.width-.5)*MOTION.rotation);y(-((ev.clientY-r.top)/r.height-.5)*MOTION.rotation);},{signal});
        el.addEventListener('pointerleave',()=>{if(active){x(0);y(0);}},{signal});
      });
    }
    const about=document.querySelector('.about-wall');
    if(about&&desktop.matches){
      const lines=about.querySelectorAll('.about-line');
      const onScroll=()=>{if(!active)return;const progress=Math.max(0,Math.min(1,(innerHeight-about.getBoundingClientRect().top)/(innerHeight+about.offsetHeight)));gsap.set(lines[0],{xPercent:-12+progress*24});gsap.set(lines[1],{xPercent:12-progress*24});};
      addEventListener('scroll',onScroll,{passive:true,signal});onScroll();
    }
    document.addEventListener('festival:pass-change',()=>{if(active){passTween?.revert();passTween=gsap.fromTo('[data-pass-event]',{clipPath:'inset(0 100% 0 0)',x:-8},{clipPath:'inset(0 0% 0 0)',x:0,duration:MOTION.pass,ease:'power3.out',overwrite:true,clearProps:'clipPath,transform'});}},{signal});
  });
  const stop=()=>{active=false;cancelAnimationFrame(raf);timeline?.kill();passTween?.revert();ctx.revert();document.documentElement.classList.add('no-motion');};
  signal.addEventListener('abort',stop,{once:true});preference.addEventListener('change',event=>{if(event.matches)stop();},{signal});
  desktop.addEventListener('change',()=>stop(),{signal});
}
