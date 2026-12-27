import {levelPlan} from './plan.js';
import {rooms,scale,world} from './layout.js';
import {CampusNavigation,starts} from './navigation.js';
import {CampusCrowd} from './crowd.js';
import {population} from './roomNumbers.js';
import {roomTransmission} from './roomTransmission.js';
import {campusMarkup} from './markup.js';
import {campusTime,compileActivities,previewClock,readActivity,sessionTime,statusText} from './activity.js';
import {FestivalClock} from '../live/FestivalClock.js';
import {categoryLabel,escapeHTML as e,loadEvents,readJSON} from '../../festival/EventData.js';
import {phaseLabel} from '../../festival/EventSchedule.js';
import {mountEventMap as mountDirectory} from '../../festival/OfficialEventMap.js';

const roomIndex=new Map(rooms.filter(room=>room.label).map(room=>[room.id,room]));
const labelRoom=room=>room?.kind==='classroom'?'Room '+room.label:room?.label;
const normalized=value=>String(value??'').toLowerCase().trim();
const clickable='[data-view],[data-camera],[data-plan-room],[data-result-room],[data-result-event],[data-mode],[data-play],[data-clear-route],[data-close-room]';
const [xOffset,zOffset]=world([0,0]);

export function mountLevelCampus(root,data,{signal,locations}={}) {
  root.innerHTML=campusMarkup(data);
  const get=selector=>root.querySelector(selector);
  const plan=get('[data-plan]'),model=get('[data-model]'),message=get('[data-message]');
  const modelButton=get('[data-view="model"]'),planButton=get('[data-view="plan"]');
  const controls=get('.camera-tools'),search=get('[data-search]'),results=get('[data-results]');
  const details=get('[data-room-info]'),origin=get('[data-origin]'),query=search.querySelector('input');
  const clock=new FestivalClock(previewClock),compiled=compileActivities(data);
  if(document.querySelector('.world-return'))get('[data-campus-city]').hidden=true;
  const abort=new AbortController(), options={signal:abort.signal};
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const params=new URLSearchParams(location.search);
  clock.mode=params.get('mode')==='preview'?'prototype':'official';
  plan.innerHTML=levelPlan({interactive:true});
  const targets=new Map([...plan.querySelectorAll('[data-plan-room]')].map(node=>[node.dataset.planRoom,node]));
  const path=plan.querySelector('[data-plan-route]');
  mountDirectory(get('[data-official-directory]'),data,{...options,locations});

  let graph,crowd,scene,loading,failed=false,selectedRoom=null,selectedEvent=null,routePoints=[];
  let view=params.get('view')==='plan'?'plan':'model';
  let activity,states=new Map(),activitySign='',detailSign='',timer,lastTick=performance.now();
  let lastSync=lastTick,syncing=false,scheduleVersion=JSON.stringify(data.events.map(event=>event.sessions));
  const getGraph=()=>graph??=new CampusNavigation();
  function eventEntry(id) {
    const entries=activity.events.filter(entry=>entry.event.id===id);
    return entries.find(item=>['live','scheduled','gathering'].includes(item.state))??
      entries.find(item=>!['completed','cancelled'].includes(item.state)&&item.roomId)??
      entries.find(item=>item.roomId)??entries[0];
  }
  function focusRoom(id) {
    if(selectedRoom===id)return;
    selectedRoom=roomIndex.has(id)?id:null;
    get('[data-selection-label]').textContent=selectedRoom?labelRoom(roomIndex.get(selectedRoom)):'Overview';
    scene?.focus(selectedRoom);
    for(const [room,target] of targets)target.setAttribute('aria-pressed',String(room===selectedRoom));
  }
  function activeRoute() {
    const valid=selectedRoom&&['classroom','hall'].includes(roomIndex.get(selectedRoom)?.kind);
    get('[data-wayfinding]').hidden=!valid;
    const choices=valid&&origin.value;
    routePoints=choices?getGraph().wayfind(origin.value,selectedRoom):[];
    const metres=Math.round(routePoints.reduce((sum,p,i)=>sum+(i?Math.hypot(p.x-routePoints[i-1].x,p.z-routePoints[i-1].z):0),0));
    const text=routePoints.length?starts[origin.value].label+' → '+labelRoom(roomIndex.get(selectedRoom))+' · about '+metres+' m':
      choices?'No mapped route from this starting point.':'';
    get('[data-route-info]').textContent=text;
    get('[data-clear-route]').hidden=!choices;
    path.setAttribute('points',routePoints.map(p=>[(p.x-xOffset)/scale[0],(p.z-zOffset)/scale[1]].join(',')).join(' '));
    scene?.route(routePoints);
  }
  function drawDetails(force=false) {
    const room=roomIndex.get(selectedRoom),event=data.events.find(ev=>ev.id===selectedEvent);
    const entries=room?activity.rooms.get(room.id)??[]:[];
    const primary=selectedEvent?eventEntry(selectedEvent):entries[0];
    const upcoming=entries.filter(next=>next.id!==primary?.id&&['upcoming','gathering','delayed'].includes(next.state));
    const title=event?.title??labelRoom(room);
    const key=JSON.stringify([title,selectedRoom,clock.mode,primary?.event.id,primary?.id,primary?.state,
      primary?.start,primary?.end,upcoming.map(next=>[next.id,next.start,next.state])]);
    if(!force&&key===detailSign)return;
    detailSign=key;
    details.hidden=!title;
    if(!title)return;
    details.innerHTML=roomTransmission({room,event,primary,upcoming,title,preview:activity.preview,labelRoom});
  }
  function select(id,{event=false,focus=false}={}) {
    selectedEvent=event?id:null;
    focusRoom(event?eventEntry(id)?.roomId:id);
    if(!id)scene?.focus(null);
    drawDetails(true);activeRoute();
    if(focus) {
      if(selectedRoom&&matchMedia('(max-width: 720px)').matches) {
        details.scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'});
      }
      details.querySelector('h3')?.focus({preventScroll:true});
    }
  }
  function find(submit=false) {
    const phrase=normalized(query.value);
    if(!phrase){results.replaceChildren();get('[data-result-status]').textContent='';return;}
    const roomMatches=[...roomIndex.values()].filter(room=>
      [room.label,labelRoom(room),room.kind,room.id.replaceAll('-',' ')].some(text=>normalized(text).includes(phrase)));
    const events=data.events.filter(event=>[event.title,categoryLabel(data,event),...(event.filterGroups??[]),
      ...activity.events.filter(item=>item.event.id===event.id).map(item=>phaseLabel(event,item))]
      .some(text=>normalized(text).includes(phrase)));
    results.innerHTML=roomMatches.map(room=>'<button type="button" data-result-room="'+e(room.id)+'">'+e(labelRoom(room))+'</button>').join('')+
      events.map(event=>{
        const slot=eventEntry(event.id),place=roomIndex.get(slot?.roomId);
        return '<button type="button" data-result-event="'+e(event.id)+'"><strong>'+e(event.title)+'</strong><span>'+
          e(labelRoom(place)||'LOCATION TO BE ANNOUNCED')+'</span></button>';
      }).join('');
    const count=roomMatches.length+events.length;
    get('[data-result-status]').textContent=count?count+(count===1?' result':' results'):'No matching events or rooms.';
    const exact=roomMatches.find(room=>[room.label,labelRoom(room)].some(text=>normalized(text)===phrase));
    const exactEvent=events.find(event=>normalized(event.title)===phrase);
    if(exact)select(exact.id,{focus:submit});
    else if(submit&&exactEvent)select(exactEvent.id,{event:true,focus:true});
    else if(submit&&count===1)select((roomMatches[0]??events[0]).id,{event:!roomMatches.length,focus:true});
  }
  function update({force=false,findAgain=false}={}) {
    activity=readActivity(compiled,clock);
    const time=get('[data-campus-clock]');
    time.value=activity.preview?clock.label:campusTime.format(new Date());
    const slider=get('[data-time]');
    if(Number(slider.value)!==Math.floor(clock.time))slider.value=Math.floor(clock.time);
    slider.setAttribute('aria-valuetext',clock.label);
    const play=get('[data-play]');
    play.textContent=clock.playing?'Pause preview':'Play preview';
    play.setAttribute('aria-pressed',String(clock.playing));
    const signature=JSON.stringify([clock.mode,clock.day,activity.events.map(item=>[item.id,item.state,item.crowdState,item.roomId,item.popularity,item.capacity])]);
    if(!force&&activitySign===signature)return;
    activitySign=signature;
    states=new Map([...activity.rooms].map(([id,entries])=>[id,entries[0].state]));
    get('[data-mode-note]').textContent=activity.preview?'Demonstration times, room assignments and simulated crowds.':
      activity.preEvent?'Pre-event campus. Confirmed venue information appears when supplied.':'Student activity is simulated from the official schedule.';
    get('[data-clock-mode]').textContent=activity.preview?'PREVIEW CLOCK':'INDIA STANDARD TIME';
    crowd?.setActivity(activity.events.map(entry=>({...entry,state:entry.crowdState})));
    scene?.setStates(states,activity.events);
    for(const [id,target] of targets)target.dataset.state=states.get(id)??'unallocated';
    const newRoom=selectedEvent?eventEntry(selectedEvent)?.roomId:selectedRoom;
    if(selectedRoom!==(newRoom??null)){focusRoom(newRoom);activeRoute();}
    drawDetails();
    if(findAgain&&query.value)find();
  }
  function setMode(next) {
    clock.mode=next;clock.playing=false;
    get('[data-preview]').hidden=next!=='prototype';
    for(const button of root.querySelectorAll('[data-mode]'))button.setAttribute('aria-pressed',String(button.dataset.mode===next));
    get('[data-day]').value=clock.day;
    update({force:true,findAgain:true});
  }
  function setVisible() {
    const showModel=view==='model'&&Boolean(scene);
    model.hidden=!showModel;plan.hidden=showModel;
    modelButton.setAttribute('aria-pressed',String(showModel));planButton.setAttribute('aria-pressed',String(!showModel));
    for(const button of controls.querySelectorAll('button:not([data-camera="reset"])'))button.disabled=!showModel;
    get('[data-quality]').disabled=!showModel;
    scene?.refresh();
  }
  function fallback() {
    if(failed)return;
    failed=true;scene?.dispose();scene=null;
    modelButton.disabled=true;message.hidden=false;
    message.textContent='3D is unavailable. The interactive plan and event finder are ready.';
    setVisible();
    crowd=null;
  }
  function show(next) {
    view=next;setVisible();
    if(view!=='model'||scene||loading||failed)return;
    loading=Promise.all([import('./scene.js'),import('../live/NPCManager.js')]).then(([{createLevelScene},{NPCManager}])=>{
      if(abort.signal.aborted)return;
      const weak=navigator.hardwareConcurrency>0&&navigator.hardwareConcurrency<=4;
      const coarse=matchMedia('(pointer:coarse)').matches;
      crowd=new CampusCrowd(getGraph(),weak?population.low:coarse?population.touch:population.desktop);
      const simulation={attach:stage=>new NPCManager(stage,crowd,{miniature:true}),step:dt=>crowd.step(dt),snapshot:()=>crowd.snapshot()};
      scene=createLevelScene(model,{onSelect:id=>select(id,{focus:matchMedia('(max-width: 720px)').matches}),simulation,motion:!reduced.matches});
      scene.canvas.addEventListener('webglcontextlost',fallback,{once:true,...options});
      setVisible();
      if(selectedRoom)scene.focus(selectedRoom);
      scene.route(routePoints);
      update({force:true});
    }).catch(fallback);
  }
  root.addEventListener('click',event=>{
    const button=event.target.closest(clickable);
    if(!button)return;
    const {view:next,camera,planRoom,resultRoom,resultEvent,mode}=button.dataset;
    if(next)show(next);
    if(mode)setMode(mode);
    if(planRoom||resultRoom)select(planRoom??resultRoom,{focus:Boolean(resultRoom)||matchMedia('(max-width: 720px)').matches});
    if(resultEvent)select(resultEvent,{event:true,focus:true});
    if(camera==='reset'||button.hasAttribute('data-close-room'))select(null);
    if(camera==='in'||camera==='out')scene?.zoom(camera==='in'?1.25:.8);
    if(camera==='rotate')scene?.rotate();
    if(button.hasAttribute('data-play')){
      if(!clock.playing&&clock.time>=previewClock.end)clock.setTime(previewClock.start);
      clock.playing=!clock.playing;
      lastTick=performance.now();
      update();
    }
    if(button.hasAttribute('data-clear-route')){origin.value='';activeRoute();}
  },options);
  plan.addEventListener('keydown',event=>{
    if(event.target.dataset.planRoom&&['Enter',' '].includes(event.key)){
      event.preventDefault();select(event.target.dataset.planRoom);
    }
  },options);
  search.addEventListener('input',()=>find(),options);
  search.addEventListener('submit',event=>{event.preventDefault();find(true);},options);
  origin.addEventListener('change',activeRoute,options);
  get('[data-day]').addEventListener('change',event=>{clock.setDay(event.target.value);update({force:true,findAgain:true});},options);
  get('[data-speed]').addEventListener('change',event=>{clock.speed=Number(event.target.value);},options);
  get('[data-time]').addEventListener('input',event=>{clock.setTime(event.target.value);update();},options);
  get('[data-quality]').addEventListener('change',event=>scene?.quality(event.target.value),options);
  reduced.addEventListener('change',event=>scene?.setMotion(!event.matches),options);
  function tick(){
    const now=performance.now();
    if(!document.hidden) {
      clock.update(Math.min((now-lastTick)/1000,.3));update();
      if(!syncing&&now-lastSync>=30000&&clock.mode==='official'){
        lastSync=now;syncing=true;
        void loadEvents(abort.signal,{requireCampus:true}).then(next=>{
          const version=JSON.stringify(next.events.map(event=>event.sessions));
          if(version===scheduleVersion||abort.signal.aborted)return;
          scheduleVersion=version;data=next;compiled.live=compileActivities(next).live;
          update({force:true,findAgain:true});
        }).catch(()=>{}).finally(()=>{syncing=false;});
      }
    }
    lastTick=now;
  }
  function dispose(){clearInterval(timer);scene?.dispose();abort.abort();}
  window.addEventListener('pagehide',event=>{if(!event.persisted)dispose();},options);
  signal?.addEventListener('abort',dispose,{once:true,...options});
  setMode(clock.mode);
  if(params.has('room')){
    const id=params.get('room');
    select(roomIndex.has(id)?id:[...roomIndex.values()].find(room=>room.label===id)?.id);
  }else if(params.has('event')&&data.events.some(event=>event.id===params.get('event')))select(params.get('event'),{event:true});
  show(view);
  timer=setInterval(tick,180);
  return {dispose,select,snapshot:()=>({...scene?.stats(),actors:crowd?.snapshot(),mode:clock.mode,
    room:selectedRoom,state:Object.fromEntries(states),routePoints:routePoints.length})};
}

export async function mountCampusRoute(root,{signal}={}) {
  const [data,locations]=await Promise.all([
    loadEvents(signal),readJSON('event-map.json',signal).catch(()=>undefined),
  ]);
  if(!signal?.aborted)return mountLevelCampus(root,data,{signal,locations});
}
