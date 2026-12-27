export async function mountAboutManifesto({signal}){
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  if(signal.aborted||reduced.matches)return;
  let gsap;
  try{
    ({gsap}=await import('https://cdn.jsdelivr.net/npm/gsap@3.12.5/+esm'));
  }catch(error){
    console.warn('About page motion is unavailable; showing the static manifesto.',error);
    return;
  }
  if(signal.aborted||reduced.matches)return;
  const root=document.querySelector('.about-page');
  if(!root)return;
  const reveals=[...root.querySelectorAll('.about-reveal')];
  const numbers=[...root.querySelectorAll('[data-chapter]')];
  const context=gsap.context(()=>{
    gsap.fromTo(root.querySelectorAll('[data-hero-word]'),
      {yPercent:115,opacity:0,rotate:-3},
      {yPercent:0,opacity:1,rotate:0,duration:.9,ease:'power4.out',stagger:.12,clearProps:'all'});
    gsap.fromTo(root.querySelectorAll('.about-hero__eyebrow,.about-hero__lede,.about-hero__continue'),
      {y:18,opacity:0},
      {y:0,opacity:1,duration:.65,ease:'power3.out',stagger:.1,delay:.25,clearProps:'all'});
  },root);
  let frame=0,active=true;
  const revealObserver=new IntersectionObserver(entries=>{
    if(!active)return;
    for(const entry of entries){
      if(!entry.isIntersecting)continue;
      const element=entry.target;
      revealObserver.unobserve(element);
      context.add(()=>{
        gsap.fromTo(element,{y:28,opacity:0},{y:0,opacity:1,duration:.75,ease:'power3.out',clearProps:'all'});
        const number=element.matches('[data-chapter]')?element:element.querySelector('[data-chapter]');
        if(number){
          const target=Number(number.dataset.chapter),score={value:0};
          gsap.to(score,{value:target,duration:.7,ease:'power2.out',onUpdate:()=>{number.textContent=String(Math.round(score.value)).padStart(2,'0');},onComplete:()=>{number.textContent=String(target).padStart(2,'0');}});
        }
        if(element.matches('.about-visual')){
          gsap.fromTo(element.querySelector('.about-visual__back'),{clipPath:'inset(0 100% 0 0)',x:30},{clipPath:'inset(0 0% 0 0)',x:0,duration:1,ease:'power3.inOut',clearProps:'clipPath,transform'});
          gsap.fromTo(element.querySelector('.about-visual__front'),{clipPath:'inset(100% 0 0 0)',y:28},{clipPath:'inset(0% 0 0 0)',y:0,duration:.8,ease:'power3.out',delay:.2,clearProps:'clipPath,transform'});
        }
      });
    }
  },{rootMargin:'0px 0px -10% 0px',threshold:.12});
  reveals.forEach(element=>revealObserver.observe(element));
  const parallax=[...root.querySelectorAll('[data-parallax]')];
  const updateParallax=()=>{
    frame=0;
    if(!active)return;
    for(const element of parallax){
      const rect=element.getBoundingClientRect();
      const distance=(innerHeight/2-(rect.top+rect.height/2))/innerHeight;
      gsap.set(element,{y:Math.max(-1,Math.min(1,distance))*24});
    }
  };
  const scheduleParallax=()=>{if(active&&!frame)frame=requestAnimationFrame(updateParallax);};
  if(matchMedia('(min-width: 801px)').matches&&parallax.length){
    addEventListener('scroll',scheduleParallax,{passive:true,signal});
    addEventListener('resize',scheduleParallax,{passive:true,signal});
    updateParallax();
  }
  const stop=()=>{
    if(!active)return;
    active=false;
    cancelAnimationFrame(frame);
    revealObserver.disconnect();
    context.revert();
    parallax.forEach(element=>element.style.removeProperty('transform'));
    numbers.forEach(number=>{number.textContent=number.dataset.chapter;});
  };
  signal.addEventListener('abort',stop,{once:true});
  reduced.addEventListener('change',event=>{if(event.matches)stop();},{signal});
}
