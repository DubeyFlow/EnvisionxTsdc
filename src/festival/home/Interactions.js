const limit=(n,min,max)=>Math.max(min,Math.min(max,n));
const pointer=(event,node)=>{
  const r=node.getBoundingClientRect();
  return [limit((event.clientX-r.left)/r.width*2-1,-1,1),limit((event.clientY-r.top)/r.height*2-1,-1,1)];
};

function motionLoop(reduced) {
  const jobs=new Set();
  let frame=0,last;
  function tick(now) {
    frame=0;
    if(document.hidden){last=undefined;jobs.clear();return;}
    const dt=last?limit((now-last)/1000,.008,.032):1/60;
    last=now;
    for(const job of jobs)if(!job(dt))jobs.delete(job);
    if(jobs.size)frame=requestAnimationFrame(tick);else last=undefined;
  }
  return {
    wake(job) {
      if(document.hidden)return;
      jobs.add(job);
      if(!frame)frame=requestAnimationFrame(tick);
    },
    suspend() {cancelAnimationFrame(frame);jobs.clear();frame=0;last=undefined;},
    spring(values,draw,{tension=130,decay=16}={}) {
      const at=[...values],goal=[...values],v=values.map(()=>0);
      const job=dt=>{
        let active=false;
        for(let i=0;i<at.length;i++) {
          v[i]=(v[i]+(goal[i]-at[i])*tension*dt)*Math.exp(-dt*decay);
          at[i]+=v[i]*dt;
          if(Math.abs(v[i])+Math.abs(goal[i]-at[i])>.005)active=true;
          else {at[i]=goal[i];v[i]=0;}
        }
        draw(at);
        return active;
      };
      return (next,immediate=false)=>{
        for(let i=0;i<goal.length;i++){
          goal[i]=next[i];
          if(immediate||reduced.matches){at[i]=goal[i];v[i]=0;}
        }
        if(immediate||reduced.matches)draw(at);else this.wake(job);
      };
    },
  };
}

function mountFrame(root,loop,options) {
  const tabs=[...root.querySelectorAll('[data-frame-tab]')],status=root.querySelector('[data-frame-status]');
  const drive=loop.spring([0],([amount])=>root.style.setProperty('--break',String(limit(amount,0,1.07))),{tension:148,decay:15});
  let open=false,gesture,ignoreClick=false;
  function present(next) {
    open=next;
    root.dataset.frameOpen=String(next);
    for(const tab of tabs)tab.setAttribute('aria-pressed',String(next));
    status.textContent=next?'Frame broken · Break the Frame':'Frame locked';
    drive([Number(next)]);
  }
  for(const tab of tabs){
    tab.addEventListener('pointerdown',event=>{
      if(event.button!==0||gesture)return;
      gesture={id:event.pointerId,x:event.clientX,y:event.clientY,sign:tab.dataset.frameTab==='left'?-1:1,length:0};
      tab.setPointerCapture?.(event.pointerId);
    },options);
    tab.addEventListener('pointermove',event=>{
      if(gesture?.id!==event.pointerId)return;
      const width=root.clientWidth;
      const outward=Math.max(0,(event.clientX-gesture.x)*gesture.sign)+Math.abs(event.clientY-gesture.y)*.43;
      gesture.length=Math.max(gesture.length,outward);
      if(gesture.length>6)drive([limit(Number(open)+outward/(width*.29),0,1)],true);
    },options);
    const release=event=>{
      if(gesture?.id!==event.pointerId)return;
      const moved=gesture.length>6;
      if(moved){ignoreClick=true;setTimeout(()=>{ignoreClick=false;},0);}
      present(open||event.type==='pointerup'&&gesture.length>root.clientWidth*.075);
      gesture=null;
    };
    tab.addEventListener('pointerup',release,options);
    tab.addEventListener('pointercancel',release,options);
    tab.addEventListener('lostpointercapture',release,options);
    tab.addEventListener('click',()=>{if(!ignoreClick)present(!open);},options);
  }
  document.querySelector('[data-frame-reset]').addEventListener('click',()=>present(false),options);
  return ()=>{
    gesture=null;
    drive([Number(open)],true);
  };
}

function mountLetters(field,loop,reduced,options) {
  const heading=field.querySelector('[data-letter-title]');
  const title=heading.textContent.trim();
  heading.setAttribute('aria-label',title);
  const letters=[];
  const words=title.split(' ').map(word=>{
    const group=document.createElement('span');
    group.className='bd-letter-word';group.setAttribute('aria-hidden','true');
    for(const character of word) {
      const letter=document.createElement('span');
      letter.className='bd-letter';letter.textContent=character;
      group.append(letter);letters.push(letter);
    }
    return group;
  });
  heading.replaceChildren(...words.flatMap((word,i)=>i?[' ',word]:[word]));
  const drive=loop.spring(letters.flatMap(()=>[0,0,0]),values=>{
    letters.forEach((letter,i)=>{
      letter.style.setProperty('--lx',values[i*3]+'px');
      letter.style.setProperty('--ly',values[i*3+1]+'px');
      letter.style.setProperty('--lr',values[i*3+2]+'deg');
    });
  },{tension:115,decay:13});
  const rest=letters.flatMap(()=>[0,0,0]);
  const reset=()=>drive(rest);
  let timer;
  heading.addEventListener('pointermove',event=>{
    if(event.pointerType==='touch'||reduced.matches)return;
    drive(letters.flatMap(letter=>{
      const r=letter.parentElement.getBoundingClientRect();
      const x=r.x+letter.offsetLeft-letter.parentElement.offsetLeft+letter.offsetWidth/2;
      const y=r.y+r.height/2;
      const dx=x-event.clientX,dy=y-event.clientY;
      const d=Math.max(7,Math.hypot(dx,dy)),effect=Math.max(0,1-d/132)**2;
      return [33*(dx/d)*effect,32*(dy/d)*effect,14*(dx/d)*effect];
    }));
  },{...options,passive:true});
  heading.addEventListener('pointerleave',reset,options);
  const release=field.querySelector('[data-letter-release]');
  release.addEventListener('click',()=>{
    field.dataset.released='true';
    drive(letters.flatMap((_,i)=>reduced.matches?[0,0,0]:[Math.sin(i*1.17)*19,-Math.sin(.63+i*.72)*37,Math.sin(i*.75)*16]));
    clearTimeout(timer);
    timer=setTimeout(()=>{reset();delete field.dataset.released;},reduced.matches?380:700);
  },options);
  options.signal.addEventListener('abort',()=>clearTimeout(timer),{once:true});
  return ()=>{
    clearTimeout(timer);
    delete field.dataset.released;
    drive(rest,true);
  };
}

export function mountInteractions(options) {
  const reduced=matchMedia('(prefers-reduced-motion: reduce)'),fine=matchMedia('(hover: hover) and (pointer: fine)');
  const loop=motionLoop(reduced);
  const hero=document.querySelector('[data-hero]');
  const gate=document.querySelector('[data-gateway]');
  const reach=(node,prefix)=>{
    const drive=loop.spring([0,0],([x,y])=>{
      node.style.setProperty(`--${prefix}-x`,String(x));
      node.style.setProperty(`--${prefix}-y`,String(y));
    });
    node.addEventListener('pointermove',event=>{if(fine.matches&&event.pointerType!=='touch'&&!reduced.matches)drive(pointer(event,node));},{...options,passive:true});
    node.addEventListener('pointerleave',()=>drive([0,0]),options);
    return ()=>drive([0,0],true);
  };
  const resetHero=reach(hero,'hero'),resetGate=reach(gate,'gate');
  const settleFrame=mountFrame(document.querySelector('[data-frame]'),loop,options);
  const settleLetters=mountLetters(document.querySelector('[data-letter-field]'),loop,reduced,options);

  let warp,loading,visualEpoch=0,away,transitTimer,transition;
  function disposeWarp() {
    visualEpoch++;warp?.dispose();warp=null;
  }
  const gateImage=gate.querySelector('[data-warp]');
  gate.addEventListener('pointermove',event=>{
    if(!fine.matches||reduced.matches||event.pointerType==='touch'||document.body.classList.contains('escape-is-playing'))return;
    const position=pointer(event,gateImage);
    if(warp){warp.move(position);return;}
    if(loading||away)return;
    const epoch=visualEpoch;
    loading=import('../network/WarpSurface.js').then(({WarpSurface})=>{
      if(epoch!==visualEpoch||options.signal.aborted||document.hidden||!gate.matches(':hover'))return;
      warp=new WarpSurface(gateImage);
      warp.move(position);
    }).catch(()=>{away=true;}).finally(()=>{loading=null;});
  },{...options,passive:true});
  gate.addEventListener('pointerenter',()=>{away=false;},options);
  gate.addEventListener('pointerleave',()=>{visualEpoch++;warp?.rest();},options);

  function finishTransition() {
    clearTimeout(transitTimer);transition?.remove();transition=null;
  }
  for(const link of document.querySelectorAll('[data-city-gate]')){
    link.addEventListener('click',event=>{
      if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey||reduced.matches)return;
      event.preventDefault();
      if(transition)return;
      disposeWarp();
      transition=document.createElement('div');transition.className='bd-gateway-transition';transition.setAttribute('aria-hidden','true');
      for(let i=0;i<5;i++){
        const frame=document.createElement('i');frame.style.setProperty('--j',i);transition.append(frame);
      }
      document.body.append(transition);
      transitTimer=setTimeout(()=>location.assign(link.href),385);
    },options);
  }

  for(const button of document.querySelectorAll('[data-secret]')){
    const panel=document.getElementById(button.getAttribute('aria-controls')),key='envision.transmission.'+button.dataset.secret;
    function show(value) {
      panel.hidden=!value;button.setAttribute('aria-expanded',String(value));
    }
    // Remember that each transmission was found, but keep the page quiet on return.
    try{if(localStorage.getItem(key)==='1')button.dataset.discovered='true';}catch{}
    button.addEventListener('click',()=>{
      show(panel.hidden);
      if(!panel.hidden){
        button.dataset.discovered='true';
        try{localStorage.setItem(key,'1');}catch{}
      }
    },options);
  }
  const reveals=[...document.querySelectorAll('.bd-reveal')];
  const observe=new IntersectionObserver(entries=>{
    for(const item of entries)if(item.isIntersecting){item.target.classList.add('is-shown');observe.unobserve(item.target);}
  },{threshold:.12});
  for(const element of reveals)observe.observe(element);
  function resetMotion() {
    loop.suspend();resetHero();resetGate();settleFrame();settleLetters();disposeWarp();
  }
  const overlayObserver=new MutationObserver(()=>{
    if(document.body.classList.contains('escape-is-playing')||document.body.classList.contains('menu-is-open'))resetMotion();
  });
  overlayObserver.observe(document.body,{attributes:true,attributeFilter:['class']});
  function motionPreference() {
    document.body.classList.toggle('bd-motion-ready',!reduced.matches);
    if(reduced.matches)resetMotion();
  }
  motionPreference();
  reduced.addEventListener('change',motionPreference,options);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)resetMotion();},options);
  window.addEventListener('pagehide',()=>{finishTransition();resetMotion();},options);
  options.signal.addEventListener('abort',()=>{
    finishTransition();resetMotion();observe.disconnect();overlayObserver.disconnect();
  },{once:true});
  document.body.dataset.blueHome='ready';
}
