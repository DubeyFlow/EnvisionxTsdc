import {demoScheduleConfig} from '../live/demoScheduleConfig.js';
import {formatMinutes} from '../live/FestivalClock.js';
import {rooms} from './layout.js';

export const statusText={
  unallocated:'No scheduled event', pending:'Time to be announced', upcoming:'Upcoming',
  gathering:'Gathering', scheduled:'Scheduled ongoing', live:'Confirmed live', completed:'Completed',
  delayed:'Delayed', cancelled:'Cancelled', tentative:'Tentative',
};
export const previewClock={...demoScheduleConfig,initialTime:585};
const roomsById=new Map(rooms.filter(r=>r.kind==='classroom'||r.kind==='hall').map(r=>[r.id,r]));
const timeFormat=new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
const dateFormat=new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',year:'numeric'});
export const campusTime=new Intl.DateTimeFormat('en-IN',{
  timeZone:'Asia/Kolkata',weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23',
});
const previewRooms = {
  'bgmi':'upper-west-2','fifa':'upper-east-1','inkspiration':'middle-west-1',
  'csi-got-latent':'exam-hall','life-size-ludo':'lower-west-3','qr-hunt':null,
};
const behaviorFor=event=>{
  if(event.id==='life-size-ludo')return 'activity';
  if(event.id==='escape-room-genjutsu')return 'puzzle';
  if(event.id==='qr-hunt')return 'walking';
  if(event.categoryId==='business-debate')return 'presentation';
  if(event.categoryId==='entertainment-talent')return 'performance';
  if(event.filterGroups?.includes('gaming'))return 'gaming';
  return 'creative';
};
export function compileActivities(data) {
  const live=data.events.flatMap(event=>(event.sessions??[]).map(session=>({
    ...session,event,roomId:roomsById.has(session.roomId)?session.roomId:null,
    start:Date.parse(session.start),end:Date.parse(session.end),
    behavior:session.behavior??behaviorFor(event),popularity:session.popularity??1,
  })));
  const preview=demoScheduleConfig.entries.flatMap(slot=>{
    const event=data.events.find(item=>item.id===slot.eventId);
    if(!event)return [];
    const roomId=Object.hasOwn(previewRooms,event.id)?previewRooms[event.id]:rooms.find(r=>r.label===slot.roomId.slice(5))?.id;
    const times=event.id==='csi-got-latent'?{start:610,end:670}:event.id==='inkspiration'?{start:600,end:655}:{};
    return [{...slot,...times,event,roomId,behavior:slot.behaviour,popularity:event.id==='csi-got-latent'?1.4:1}];
  });
  return {live,preview};
}
export function scheduleState(entry,now,preview=false) {
  const units=preview?1:60000,valid=Number.isFinite(entry.start)&&Number.isFinite(entry.end)&&entry.end>entry.start;
  const timing=!valid?'pending':now>=entry.end?'completed':now>=entry.start?'scheduled':now>=entry.start-15*units?'gathering':'upcoming';
  const trusted=preview||entry.organizerVerified;
  let state=timing,crowdState=timing;
  if(entry.status==='tentative')state=crowdState='tentative';
  if(trusted&&['cancelled','completed','live'].includes(entry.status))state=crowdState=entry.status;
  if(trusted&&!['cancelled','completed','live','tentative'].includes(entry.status)&&(entry.status==='delayed'||entry.delayMinutes>0)) {
    if(!valid||now<entry.start)state='delayed';
    if(!valid||entry.status==='delayed'&&!entry.delayMinutes&&!entry.revisedTiming) {
      state='delayed';crowdState='pending';
    }
  }
  return {...entry,state,crowdState};
}
const order=['live','scheduled','gathering','delayed','upcoming','tentative','pending','cancelled','completed'];
export function readActivity(compiled,clock,now=Date.now()) {
  const preview=clock.mode==='prototype';
  const events=(preview?compiled.preview.filter(s=>s.dayId===clock.day):compiled.live)
    .map(entry=>scheduleState(entry,preview?clock.time:now,preview));
  const rooms=new Map();
  for(const entry of events.filter(e=>e.roomId).sort((a,b)=>order.indexOf(a.state)-order.indexOf(b.state)||
    (a.state==='completed'?b.start-a.start:a.start-b.start))) {
    const entries=rooms.get(entry.roomId)??[];
    entries.push(entry);rooms.set(entry.roomId,entries);
  }
  return {events,rooms,preview,preEvent:!preview&&!events.some(e=>['scheduled','live','completed'].includes(e.state))};
}
export function sessionTime(entry,preview) {
  if(!Number.isFinite(entry.start)||!Number.isFinite(entry.end))return 'Time to be announced';
  if(preview)return formatMinutes(entry.start)+'–'+formatMinutes(entry.end)+' · Demo';
  const day=dateFormat.format(entry.start),endDay=dateFormat.format(entry.end);
  const end=(endDay===day?'':endDay+' · ')+timeFormat.format(entry.end);
  return day+' · '+timeFormat.format(entry.start)+'–'+end+' IST';
}
