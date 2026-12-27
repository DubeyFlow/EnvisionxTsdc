import {rooms} from './layout.js';

const roomsById=new Map(rooms.filter(r=>r.kind==='classroom'||r.kind==='hall').map(r=>[r.id,r]));
const statuses=new Set(['confirmed','tentative','delayed','cancelled','completed','live']);
const behaviors=new Set(['gaming','creative','presentation','performance','walking','activity','puzzle']);
const validDate=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&
  Number.isFinite(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value;
const validTime=value=>typeof value==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(value);
const dateTime=(day,time)=>validDate(day)&&validTime(time)?day+'T'+time+':00+05:30':null;
const addMinutes=(value,minutes)=>new Date(Date.parse(value)+minutes*60000).toISOString();

export function mergeCampusSchedule(data,config={}) {
  if(config?.version!==1)return data;
  const overrides=new Map((Array.isArray(config.sessions)?config.sessions:[])
    .filter(row=>row?.verified===true&&typeof row.sessionId==='string').map(row=>[row.sessionId,row]));
  const days=(data.days??[]).map(day=>{
    const date=config.days?.[day.id];
    return validDate(date)?{...day,date}:day;
  });
  const events=data.events.map(event=>({...event,sessions:(event.sessions??[]).map(session=>{
    const edit=overrides.get(session.id);
    if(!edit)return session;
    const date=edit.date??days.find(day=>day.id===session.dayId)?.date;
    const start=dateTime(date,edit.start),end=dateTime(edit.endDate??date,edit.end);
    const hasTime=Boolean(start&&end&&Date.parse(end)>Date.parse(start));
    const room=roomsById.get(edit.roomId);
    const delayed=Number.isInteger(edit.delayMinutes)&&edit.delayMinutes>0&&edit.delayMinutes<=1440?edit.delayMinutes:0;
    const originalStart=hasTime?start:session.start,originalEnd=hasTime?end:session.end;
    const usableDelay=delayed&&Number.isFinite(Date.parse(originalStart))&&Number.isFinite(Date.parse(originalEnd));
    const status=statuses.has(edit.status)?edit.status:session.status;
    return {...session,
      ...(room?{floorId:'level-06',roomId:room.id,venue:room.kind==='hall'?'Examination Hall':'Room '+room.label}:{}),
      ...(edit.roomId===null?{roomId:null,venue:null,floorId:null}:{}),
      start:usableDelay?addMinutes(originalStart,delayed):originalStart,
      end:usableDelay?addMinutes(originalEnd,delayed):originalEnd,
      status,organizerVerified:true,
      revisedTiming:status==='delayed'&&hasTime,
      delayMinutes:usableDelay?delayed:0,
      popularity:typeof edit.popularity==='number'?Math.max(.1,Math.min(edit.popularity,10)):1,
      capacity:Number.isInteger(edit.capacity)&&edit.capacity>0?edit.capacity:null,
      behavior:behaviors.has(edit.behavior)?edit.behavior:null,
    };
  })}));
  return {...data,days,events};
}
