import {categoryLabel,escapeHTML} from './EventData.js';
import {matchesCategory,occurrences,phaseLabel,dayLabel} from './EventSchedule.js';
import {formatSession,venueText} from '../city/content/ProgrammeData.js';

const e=escapeHTML;
const offsetTimestamp=value=>typeof value==='string'&&/(?:Z|[+-]\d\d:\d\d)$/.test(value)&&Number.isFinite(Date.parse(value));

function hourSlot(session,timezone){
  if(!offsetTimestamp(session.start))return null;
  const instant=new Date(session.start);
  const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{
    timeZone:timezone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23',
  }).formatToParts(instant).filter(part=>part.type!=='literal').map(part=>[part.type,part.value]));
  const date=new Intl.DateTimeFormat('en-IN',{timeZone:timezone,day:'numeric',month:'short',year:'numeric'}).format(instant);
  const time=new Intl.DateTimeFormat('en-IN',{timeZone:timezone,hour:'numeric',minute:'2-digit',hourCycle:'h12'}).format(instant);
  return {key:`${parts.year}-${parts.month}-${parts.day}-${parts.hour}`,label:`${time} / ${date}`};
}

export function groupScheduleRows(rows,timezone='Asia/Kolkata'){
  const groups=new Map();
  for(const row of rows){
    const slot=hourSlot(row.session,timezone);
    const dayId=row.session.dayId||'day-tba';
    const key=slot?`time:${dayId}:${slot.key}`:`pending:${dayId}`;
    let group=groups.get(key);
    if(!group){
      group={key,type:slot?'time':'pending',dayId,label:slot?.label||'TIME / AWAITING ANNOUNCEMENT',rows:[]};
      groups.set(key,group);
    }
    group.rows.push(row);
  }
  return [...groups.values()];
}

export function isConfirmedSessionActive(session,now=Date.now()){
  if(!['confirmed','live'].includes(session.status)||!offsetTimestamp(session.start)||!offsetTimestamp(session.end))return false;
  const start=Date.parse(session.start),end=Date.parse(session.end);
  return end>start&&now>=start&&now<end;
}

function statusLabel(session){
  if(session.status==='tentative')return 'TENTATIVE / NOT FINAL';
  if(session.status==='cancelled')return 'CANCELLED';
  if(session.status==='completed')return 'COMPLETED';
  if(session.status==='live')return 'LIVE';
  if(session.status==='delayed')return 'DELAYED';
  return offsetTimestamp(session.start)?'TIME LISTED':'SCHEDULE DETAILS PENDING';
}

function dayDate(day,timezone){
  if(!day?.date)return 'DATE / TO BE ANNOUNCED';
  const instant=new Date(`${day.date}T12:00:00Z`);
  return Number.isFinite(instant.getTime())
    ?new Intl.DateTimeFormat('en-IN',{timeZone:timezone,day:'numeric',month:'short',year:'numeric'}).format(instant)
    :'DATE / TO BE ANNOUNCED';
}

function venueIsKnown(value){
  if(!value)return false;
  return !/(?:to be announced|awaiting confirmation|\btba\b)/i.test(venueText(value));
}

export function mountTimeCollapse(root,data,{signal}={}){
  const timezone=data.timezone||'Asia/Kolkata';
  const rows=occurrences(data,'all').map((row,index)=>({...row,key:`occurrence-${index}`}));
  const rowByKey=new Map(rows.map(row=>[row.key,row]));
  const categories=data.filterGroups||data.categories||[];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let day='all',category='all',query='',selectedKey=null,gsap=null,context=null;
  let disposed=false,renderRevision=0,activeTimer=0;

  root.className='time-collapse';
  root.innerHTML=`<div class="tc-controls">
    <div class="tc-day-switch" role="group" aria-label="Programme day">
      <button type="button" class="tc-day-button is-selected" data-day="all" aria-pressed="true"><span class="tc-day-button__index">00</span><span class="tc-day-button__name">Both days</span><span class="tc-day-button__date">FULL RUN / 2 DAYS</span><span class="tc-day-button__count" data-day-count="all">—</span></button>
      ${(data.days||[]).map((item,index)=>`<button type="button" class="tc-day-button" data-day="${e(item.id)}" aria-pressed="false"><span class="tc-day-button__index">${String(index+1).padStart(2,'0')}</span><span class="tc-day-button__name">${e(item.label)}</span><span class="tc-day-button__date">${e(dayDate(item,timezone))}</span><span class="tc-day-button__count" data-day-count="${e(item.id)}">—</span></button>`).join('')}
    </div>
    <div class="tc-filter-row">
      <label class="tc-search" for="tc-event-search"><span>SEARCH THE PROGRAMME</span><input id="tc-event-search" type="search" placeholder="Event, category, description" autocomplete="off"></label>
      <button type="button" class="tc-clear" data-clear-filters>RESET FILTERS <span aria-hidden="true">↺</span></button>
    </div>
    <div class="tc-category-strip" role="group" aria-label="Filter by event category">
      <span class="tc-category-strip__label">SIGNAL / CATEGORY</span>
      <button type="button" data-category="all" aria-pressed="true">ALL</button>
      ${categories.map(item=>`<button type="button" data-category="${e(item.id)}" aria-pressed="false">${e(item.label)}</button>`).join('')}
    </div>
  </div>
  <div class="tc-results-header">
    <div><p class="tc-results-header__eyebrow">02 / VERIFIED EVENT OCCURRENCES</p><h3 data-selected-day>BOTH DAYS / RUNNING ORDER</h3></div>
    <p class="tc-result-count" role="status" aria-live="polite"></p>
  </div>
  <div class="tc-board-layout">
    <div class="tc-event-track" data-event-track role="region" aria-label="Event timeline"></div>
    <aside id="event-detail" class="tc-detail" data-event-detail aria-label="Selected event details" aria-live="polite" aria-atomic="true"></aside>
  </div>`;

  const track=root.querySelector('[data-event-track]');
  const detail=root.querySelector('[data-event-detail]');
  const count=root.querySelector('.tc-result-count');
  const dayHeading=root.querySelector('[data-selected-day]');
  const dayButtons=[...root.querySelectorAll('[data-day]')];
  const search=root.querySelector('#tc-event-search');
  const options=signal?{signal}:undefined;
  const motionTargets=()=>[track,detail,...root.querySelectorAll('.tc-time-group')];

  function filteredRows(forDay=day){
    const term=query.toLocaleLowerCase();
    return rows.filter(row=>{
      if(forDay!=='all'&&row.session.dayId!==forDay)return false;
      if(!matchesCategory(row.event,category))return false;
      if(!term)return true;
      const text=[row.event.title,row.event.description,categoryLabel(data,row.event),phaseLabel(row.event,row.session),dayLabel(data,row.session.dayId)].join(' ').toLocaleLowerCase();
      return text.includes(term);
    });
  }

  function renderDetail(){
    const row=selectedKey?rowByKey.get(selectedKey):null;
    if(!row){
      detail.innerHTML=`<div class="tc-detail__standby"><span class="tc-detail__overline">DETAIL PANEL / STANDBY</span><span class="tc-detail__glyph" aria-hidden="true">＋</span><h4>SELECT A<br>TIME MARKER.</h4><p>Confirmed event details resolve here. Unannounced information stays marked pending.</p><div class="tc-detail__diagnostic"><span>NAME</span><b>VERIFIED LISTING</b><span>TIME / LOCATION</span><b>WHEN ANNOUNCED</b></div></div>`;
      return;
    }
    const {event,session}=row;
    const venue=session.venue||event.venue;
    const time=offsetTimestamp(session.start)?formatSession(session,timezone):'To Be Announced';
    const description=event.fullDescription||event.description||'Description to be announced.';
    const phase=phaseLabel(event,session);
    const eventUrl=`/events/?event=${encodeURIComponent(event.slug||event.id)}`;
    const mapUrl=`/campus-map/?event=${encodeURIComponent(event.id)}`;
    detail.innerHTML=`<div class="tc-detail__panel">
      <div class="tc-detail__panel-top"><span>SELECTED LISTING / ${e(dayLabel(data,session.dayId))}</span><button type="button" data-close-detail aria-label="Close event details">CLOSE ×</button></div>
      <p class="tc-detail__category">${e(categoryLabel(data,event))}${phase?` / ${e(phase)}`:''}</p>
      <h4 tabindex="-1">${e(event.title)}</h4>
      <span class="tc-detail__status">${e(statusLabel(session))}</span>
      <dl class="tc-detail__facts">
        <div><dt>TIME</dt><dd>${e(time)}</dd></div>
        <div><dt>LOCATION</dt><dd>${e(venueText(venue))}</dd></div>
      </dl>
      <div class="tc-detail__description"><span>EVENT BRIEF / VERIFIED COPY</span><p>${e(description)}</p></div>
      <div class="tc-detail__links"><a href="${e(eventUrl)}">FULL EVENT DETAILS <span aria-hidden="true">↗</span></a>${venueIsKnown(venue)?`<a href="${e(mapUrl)}">FIND THE VENUE <span aria-hidden="true">↗</span></a>`:''}</div>
    </div>`;
    if(gsap&&!reduced.matches){
      const panel=detail.querySelector('.tc-detail__panel');
      gsap.killTweensOf(panel);
      gsap.fromTo(panel,{opacity:0,y:12,clipPath:'inset(0 0 0 100%)'},{opacity:1,y:0,clipPath:'inset(0 0 0 0)',duration:.4,ease:'power3.out',clearProps:'all'});
    }
  }

  function updateMarkerState(){
    root.querySelectorAll('[data-occurrence]').forEach(button=>{
      const isSelected=button.dataset.occurrence===selectedKey;
      button.setAttribute('aria-expanded',String(isSelected));
      const item=button.closest('[data-occurrence-item]');
      item?.classList.toggle('is-selected',isSelected);
    });
  }

  function updateActiveState(){
    const now=Date.now();
    root.querySelectorAll('[data-occurrence-item]').forEach(item=>{
      const row=rowByKey.get(item.dataset.occurrenceItem);
      const active=!!row&&isConfirmedSessionActive(row.session,now);
      item.classList.toggle('is-active',active);
      if(active)item.setAttribute('aria-current','time');
      else item.removeAttribute('aria-current');
      const flag=item.querySelector('[data-active-flag]');
      if(flag)flag.hidden=!active;
    });
  }

  function updateCounts(){
    for(const button of dayButtons){
      const key=button.dataset.day;
      const matching=rows.filter(row=>key==='all'||row.session.dayId===key);
      button.querySelector('[data-day-count]').textContent=String(matching.length).padStart(2,'0');
    }
    const timed=rows.filter(row=>offsetTimestamp(row.session.start)).length;
    const pending=rows.length-timed;
    const status=document.querySelector('[data-schedule-status]');
    if(status)status.textContent=`${rows.length} LISTINGS / ${timed} WITH A TIME / ${pending} AWAITING TIME`;
  }

  function renderResults(){
    const visible=filteredRows();
    if(selectedKey&&!visible.some(row=>row.key===selectedKey))selectedKey=null;
    const grouped=groupScheduleRows(visible,timezone);
    count.textContent=`${visible.length} ${visible.length===1?'listing':'listings'} / ${day==='all'?'both days':dayLabel(data,day)} / all unconfirmed details stay pending.`;
    const currentDay=day==='all'?'BOTH DAYS / RUNNING ORDER':`${dayLabel(data,day).toUpperCase()} / RUNNING ORDER`;
    dayHeading.textContent=currentDay;
    root.querySelectorAll('[data-day]').forEach(button=>{
      const selected=button.dataset.day===day;
      button.setAttribute('aria-pressed',String(selected));
      button.classList.toggle('is-selected',selected);
    });
    root.querySelectorAll('[data-category]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.category===category)));
    if(!grouped.length){
      track.innerHTML='<div class="tc-empty"><span>NO MATCH / 00</span><h4>NOTHING IN THIS WINDOW.</h4><p>Change the day, category or search to see matching programme entries.</p></div>';
    }else{
      track.innerHTML=grouped.map(group=>`<section class="tc-time-group tc-time-group--${group.type}">
        <header class="tc-time-group__header"><span class="tc-time-group__axis" aria-hidden="true">${group.type==='time'?'◷':'··'}</span><div><p>${group.type==='time'?'TIME GROUP / LOCAL TO PROGRAMME':'PENDING ANNOUNCEMENT / '+e(dayLabel(data,group.dayId).toUpperCase())}</p><h4>${e(group.label)}</h4></div><span class="tc-time-group__size">${String(group.rows.length).padStart(2,'0')} ${group.rows.length===1?'ENTRY':'ENTRIES'}</span></header>
        <div class="tc-time-group__entries">${group.rows.map(row=>{
          const {event,session}=row;
          const time=offsetTimestamp(session.start)?formatSession(session,timezone):'TIME / TO BE ANNOUNCED';
          const venue=session.venue||event.venue;
          const phase=phaseLabel(event,session);
          const active=isConfirmedSessionActive(session);
          return `<article class="tc-event${active?' is-active':''}" data-occurrence-item="${e(row.key)}"${active?' aria-current="time"':''}>
            <div class="tc-event__axis"><span class="tc-event__time-label">${e(time)}</span><button type="button" class="tc-event__marker${active?' is-live':''}" data-occurrence="${e(row.key)}" aria-expanded="${row.key===selectedKey}" aria-controls="event-detail" aria-label="Show details for ${e(event.title)}"><span aria-hidden="true"></span></button></div>
            <div class="tc-event__content"><div class="tc-event__meta"><span>${e(categoryLabel(data,event))}</span>${phase?`<span>${e(phase)}</span>`:''}</div><button type="button" class="tc-event__title" data-occurrence="${e(row.key)}" aria-expanded="${row.key===selectedKey}" aria-controls="event-detail">${e(event.title)}</button><p class="tc-event__location">${e(venueText(venue))}</p><div class="tc-event__foot"><span class="tc-event__status">${e(statusLabel(session))}</span><span data-active-flag ${active?'':'hidden'}>HAPPENING NOW</span></div></div>
          </article>`;
        }).join('')}</div>
        ${group.type==='pending'?'<p class="tc-time-group__note">No clock position assigned. Time and venue details will appear when officially announced.</p>':''}
      </section>`).join('');
    }
    renderDetail();
    updateMarkerState();
    updateActiveState();
  }

  function transitionResults(){
    if(!gsap||reduced.matches||disposed){renderResults();return;}
    const revision=++renderRevision;
    gsap.killTweensOf(track);
    gsap.set(track,{autoAlpha:1,y:0});
    gsap.to(track,{autoAlpha:0,y:8,duration:.16,ease:'power2.in',onComplete:()=>{
      if(disposed||revision!==renderRevision)return;
      renderResults();
      gsap.fromTo(track.querySelectorAll('.tc-time-group'),{opacity:0,y:12},{opacity:1,y:0,duration:.34,ease:'power3.out',stagger:.045,clearProps:'all'});
      gsap.to(track,{autoAlpha:1,y:0,duration:.2,overwrite:'auto'});
    }});
  }

  function closeDetails(){
    const previous=selectedKey;
    selectedKey=null;
    renderDetail();
    updateMarkerState();
    if(previous){
      const marker=[...root.querySelectorAll('[data-occurrence]')].find(button=>button.dataset.occurrence===previous);
      marker?.focus({preventScroll:true});
    }
  }

  root.addEventListener('input',event=>{
    if(event.target===search){query=search.value.trim();transitionResults();}
  },options);
  root.addEventListener('click',event=>{
    const dayButton=event.target.closest('[data-day]');
    if(dayButton&&root.contains(dayButton)){
      day=dayButton.dataset.day;
      transitionResults();
      return;
    }
    const categoryButton=event.target.closest('[data-category]');
    if(categoryButton&&root.contains(categoryButton)){
      category=categoryButton.dataset.category;
      transitionResults();
      return;
    }
    if(event.target.closest('[data-clear-filters]')){
      day='all';category='all';query='';search.value='';
      transitionResults();
      return;
    }
    if(event.target.closest('[data-close-detail]')){closeDetails();return;}
    const marker=event.target.closest('[data-occurrence]');
    if(marker&&root.contains(marker)){
      selectedKey=selectedKey===marker.dataset.occurrence?null:marker.dataset.occurrence;
      renderDetail();
      updateMarkerState();
      if(selectedKey&&matchMedia('(max-width: 900px)').matches)detail.scrollIntoView({block:'nearest',behavior:'smooth'});
    }
  },options);
  root.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&selectedKey){event.preventDefault();closeDetails();}
  },options);

  updateCounts();
  renderResults();
  const updateClock=()=>updateActiveState();
  activeTimer=setInterval(updateClock,15000);
  document.addEventListener('visibilitychange',updateClock,options);
  const dispose=()=>{
    if(disposed)return;
    disposed=true;
    clearInterval(activeTimer);
    context?.revert();
    if(gsap)gsap.killTweensOf(motionTargets());
  };
  if(signal){
    if(signal.aborted)dispose();
    else signal.addEventListener('abort',dispose,{once:true});
  }

  if(!reduced.matches){
    void import('https://cdn.jsdelivr.net/npm/gsap@3.12.5/+esm').then(module=>{
      if(disposed||signal?.aborted||reduced.matches)return;
      gsap=module.gsap||module.default||null;
      if(!gsap)return;
      context=gsap.context(()=>{
        gsap.fromTo(root.closest('main').querySelectorAll('[data-collapse-word]'),{yPercent:110,opacity:0},{yPercent:0,opacity:1,duration:.9,ease:'power4.out',stagger:.12,clearProps:'all'});
        gsap.fromTo(root.closest('main').querySelectorAll('.time-collapse-hero__eyebrow,.time-collapse-hero__lede,.time-collapse-hero__link'),{y:15,opacity:0},{y:0,opacity:1,duration:.65,ease:'power3.out',stagger:.1,delay:.2,clearProps:'all'});
        gsap.to(root.closest('main').querySelector('.time-instrument__rotor'),{rotation:360,duration:28,repeat:-1,ease:'none'});
        gsap.to(root.closest('main').querySelector('.time-instrument__ring--middle'),{rotation:-360,duration:48,repeat:-1,ease:'none'});
      },root.closest('main'));
      gsap.fromTo(track.querySelectorAll('.tc-time-group'),{opacity:0,y:12},{opacity:1,y:0,duration:.38,ease:'power3.out',stagger:.05,clearProps:'all'});
      updateActiveState();
    }).catch(error=>console.warn('Schedule motion is unavailable; showing the static timeline.',error));
  }
  reduced.addEventListener('change',event=>{
    if(!event.matches||disposed)return;
    context?.revert();
    context=null;
    if(gsap){
      gsap.killTweensOf(motionTargets());
      gsap.set(motionTargets(),{clearProps:'all'});
    }
  },options);
}
