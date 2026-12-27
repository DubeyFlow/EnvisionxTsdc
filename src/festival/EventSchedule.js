export const eventDays=event=>event.days||[...new Set((event.sessions||[]).map(s=>s.dayId).filter(Boolean))];
export const matchesDay=(event,day)=>day==='all'||eventDays(event).includes(day);
export const matchesCategory=(event,category)=>category==='all'||event.categoryId===category||event.filterGroups?.includes(category);
export function occurrences(data,day='all'){
 return data.events.flatMap(event=>(event.sessions?.length?event.sessions:[{dayId:null,status:'pending'}]).filter(session=>day==='all'||day===session.dayId).map(session=>({event,session}))).sort((a,b)=>{
  const d=(data.days||[]).findIndex(d=>d.id===a.session.dayId)-(data.days||[]).findIndex(d=>d.id===b.session.dayId);if(d)return d;
  const x=Date.parse(a.session.start),y=Date.parse(b.session.start);if(Number.isFinite(x)||Number.isFinite(y))return (Number.isFinite(x)?x:Infinity)-(Number.isFinite(y)?y:Infinity);
  return (a.session.listingOrder??999)-(b.session.listingOrder??999);
 });
}
export const phaseLabel=(ev,session)=>ev.phases?.find(p=>p.id===session.phaseId)?.label||'';
export const dayLabel=(data,id)=>data.days?.find(d=>d.id===id)?.label||'Day TBA';
