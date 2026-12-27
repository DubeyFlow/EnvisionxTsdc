import {loadEvents,readJSON} from '../EventData.js';
import {registrationMode} from '../../city/content/RegistrationService.js';
import {mountPosterExhibit} from './Posters.js';
import {festivalClock} from './FestivalClock.js';
import {mountInteractions} from './Interactions.js';

function mountCountdown(days,signal) {
  const title=document.querySelector('[data-count-title]'),values=document.querySelector('[data-count-digits]');
  const caption=document.querySelector('[data-count-caption]');
  const labels=['Days','Hours','Mins','Secs'];
  const numbers=labels.map(label=>{
    const span=document.createElement('span'),amount=document.createElement('b'),unit=document.createElement('small');
    unit.textContent=label;amount.textContent='00';span.append(amount,unit);values.append(span);return amount;
  });
  let previous;
  function tick() {
    if(document.hidden)return;
    const clock=festivalClock(days);
    if(clock.state!==previous) {
      previous=clock.state;
      title.textContent={upcoming:'TIME UNTIL ENVISION',underway:'FESTIVAL DAY',completed:'FESTIVAL COMPLETED',pending:'DATE ANNOUNCEMENT PENDING'}[clock.state];
      values.hidden=clock.state!=='upcoming';
    }
    const copy={upcoming:`Scheduled for ${clock.label} · India Standard Time`,underway:`Scheduled festival day · ${clock.label}`,
      completed:'Check the programme and gallery for festival information.',pending:'Confirmed dates will appear with the official programme.'};
    if(caption.textContent!==copy[clock.state])caption.textContent=copy[clock.state];
    clock.digits?.forEach((value,i)=>{const formatted=String(value).padStart(2,'0');if(numbers[i].textContent!==formatted)numbers[i].textContent=formatted;});
  }
  tick();
  if(!days.some(day=>day.date))return;
  let timer=setInterval(tick,1000);
  document.addEventListener('visibilitychange',()=>{
    clearInterval(timer);
    if(!document.hidden){tick();timer=setInterval(tick,1000);}
  },{signal});
  signal.addEventListener('abort',()=>clearInterval(timer),{once:true});
}

export function mountHome({signal}) {
  const events=document.querySelector('[data-home-events]');
  const status=document.querySelector('[data-register-status]');
  let enable;
  const content=loadEvents(signal).then(data=>{
    if(signal.aborted)return;
    mountPosterExhibit(events,data,{signal});
    mountCountdown(data.days??[],signal);
    return data;
  }).catch(()=>undefined);
  void Promise.all([content,readJSON('registration.json',signal).catch(()=>null)]).then(([data,config])=>{
    if(signal.aborted||!config||!data)return;
    const mode=registrationMode(config);
    if(mode==='external')status.textContent='Official registration service';
    else if(mode==='api'&&data.events.some(event=>event.registration?.status==='open'))status.textContent='Registration desk open';
  });
  return ()=>enable??=mountInteractions({signal});
}
