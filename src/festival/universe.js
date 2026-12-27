// Shared chrome only. Page-specific scene and interaction controllers remain independent.
export function mountUniverse({signal}) {
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const fine=matchMedia('(hover: hover) and (pointer: fine)');
  const cursor=document.createElement('div');
  cursor.className='universe-cursor';
  cursor.setAttribute('aria-hidden','true');
  document.body.append(cursor);
  const menuButton=document.querySelector('#menu-open');
  let frame=0,x=0,y=0,active=false;
  const hide=()=>{active=false;cursor.classList.remove('is-active');};
  function paint(){
    frame=0;
    if(!active)return;
    cursor.style.left=(x+16)+'px';
    cursor.style.top=(y+16)+'px';
    cursor.classList.add('is-active');
  }
  document.addEventListener('pointermove',event=>{
    const target=event.target;
    const interactive=target instanceof Element&&target.closest('a,button');
    const excluded=target instanceof Element&&target.closest('canvas,dialog,.level-stage,.room-sheet,.escape-is-playing,.bd-gateway-transition');
    if(!fine.matches||reduced.matches||event.pointerType==='touch'||!interactive||excluded){hide();return;}
    x=event.clientX;y=event.clientY;active=true;
    if(!frame)frame=requestAnimationFrame(paint);
  },{passive:true,signal});
  document.addEventListener('pointerleave',hide,{signal});
  menuButton?.addEventListener('pointermove',event=>{
    if(!fine.matches||reduced.matches)return;
    const r=menuButton.getBoundingClientRect();
    menuButton.style.setProperty('--magnet-x',((event.clientX-r.left-r.width/2)/r.width*5)+'px');
    menuButton.style.setProperty('--magnet-y',((event.clientY-r.top-r.height/2)/r.height*5)+'px');
  },{passive:true,signal});
  const reset=()=>{
    menuButton?.style.removeProperty('--magnet-x');
    menuButton?.style.removeProperty('--magnet-y');
    hide();
  };
  menuButton?.addEventListener('pointerleave',reset,{signal});
  window.addEventListener('pagehide',reset,{signal});
  window.addEventListener('pageshow',reset,{signal});
  reduced.addEventListener('change',reset,{signal});
  fine.addEventListener('change',reset,{signal});
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries)if(entry.isIntersecting){
      observer.unobserve(entry.target);
      if(!reduced.matches)entry.target.classList.add('universe-reveal');
    }
  },{threshold:.18});
  const seen=new WeakSet();
  function refresh(){
    if(reduced.matches)return;
    for(const node of document.querySelectorAll('.editorial-heading h1,.archive-heading h1,.registration-heading h1,.map-title h1')){
      if(seen.has(node))continue;
      seen.add(node);observer.observe(node);
      node.addEventListener('animationend',()=>node.classList.remove('universe-reveal'),{once:true,signal});
    }
  }
  function dispose(){
    cancelAnimationFrame(frame);observer.disconnect();cursor.remove();reset();
  }
  signal.addEventListener('abort',dispose,{once:true});
  refresh();
  return {refresh};
}
