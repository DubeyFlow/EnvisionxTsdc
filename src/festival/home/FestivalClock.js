const dayMs=86400000;
const dayTime=new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',year:'numeric'});

function dayStart(date) {
  if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date))return null;
  const utc=Date.parse(date+'T00:00:00Z');
  if(!Number.isFinite(utc)||new Date(utc).toISOString().slice(0,10)!==date)return null;
  return Date.parse(date+'T00:00:00+05:30');
}

export function festivalClock(days=[],now=Date.now()) {
  if(!days.length)return {state:'pending'};
  const starts=days.map(day=>dayStart(day.date));
  if(starts[0]===null)return {state:'pending'};
  const known=starts.filter(Number.isFinite).sort((a,b)=>a-b);
  const today=known.find(date=>now>=date&&now<date+dayMs);
  if(today!==undefined)return {state:'underway',label:dayTime.format(today)};
  const next=known.find(date=>date>now);
  if(next!==undefined) {
    const seconds=Math.floor((next-now)/1000);
    return {state:'upcoming',label:dayTime.format(next),digits:[
      Math.floor(seconds/86400),Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60,
    ]};
  }
  return {state:starts.some(date=>date===null)?'pending':'completed'};
}
