export class FestivalClock{
 constructor(config){this.config=config;this.day=config.initialDay;this.time=config.initialTime;this.speed=1;this.playing=false;this.mode='prototype';}
 setDay(day){this.day=day;}
 setTime(minutes){this.time=Math.max(this.config.start,Math.min(this.config.end,Number(minutes)||0));}
 update(dt){if(this.mode==='prototype'&&this.playing){this.time=Math.min(this.config.end,this.time+Math.max(0,dt)*this.speed);if(this.time===this.config.end)this.playing=false;}}
 reset(){this.day=this.config.initialDay;this.time=this.config.initialTime;this.speed=1;this.playing=false;}
 get label(){if(this.mode==='official')return new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit'}).format(new Date());return formatMinutes(this.time);}
}
export const formatMinutes=n=>`${String(Math.floor(n/60)).padStart(2,'0')}:${String(Math.floor(n%60)).padStart(2,'0')}`;
