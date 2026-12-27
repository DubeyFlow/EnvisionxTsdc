// Original synthesized engine/road/air and short interaction foley. Shares the
// user-unlocked intro context; never requests audio or creates another context.
export class CityAudio {
  constructor(source){this.source=source;this.nodes=[];this.voices=new Set();}
  create(){
    const c=this.source.context;if(!c?.createBuffer)return false;
    this.context=c;this.bus=c.createGain();this.bus.gain.value=0;this.bus.connect(this.source.master);this.nodes.push(this.bus);
    this.engine=c.createGain();this.engine.gain.value=0;this.engine.connect(this.bus);this.nodes.push(this.engine);
    this.osc=c.createOscillator();this.osc.type='triangle';this.osc.frequency.value=46;
    const filter=c.createBiquadFilter();filter.type='lowpass';filter.frequency.value=250;filter.Q.value=.5;
    this.osc.connect(filter);filter.connect(this.engine);this.osc.start();this.nodes.push(this.osc,filter);
    const buffer=c.createBuffer(1,c.sampleRate*2,c.sampleRate),samples=buffer.getChannelData(0);let seed=913;
    for(let i=0;i<samples.length;i++){seed=(seed*1664525+1013904223)>>>0;samples[i]=(seed/4294967296)*2-1;}
    this.air=c.createBufferSource();this.air.buffer=buffer;this.air.loop=true;
    const low=c.createBiquadFilter();low.type='lowpass';low.frequency.value=550;
    this.airGain=c.createGain();this.airGain.gain.value=.15;this.air.connect(low);low.connect(this.airGain);this.airGain.connect(this.bus);this.air.start();this.nodes.push(this.air,low,this.airGain);
    this.grid=c.createOscillator();this.grid.type='sine';this.grid.frequency.value=62;
    this.gridGain=c.createGain();this.gridGain.gain.value=0;this.grid.connect(this.gridGain);this.gridGain.connect(this.bus);this.grid.start();
    this.nodes.push(this.grid,this.gridGain);return true;
  }
  update(car,{state,paused=false,nearby=null}={}){
    if(this.disposed)return;
    if(this.suspended||this.source?.muted||this.source?.context?.state!=='running'||state==='INTRO'){this.stop();this.lastState=state;this.lastNearby=nearby;return;}
    if(!this.bus&&!this.create())return;
    const c=this.context,now=c.currentTime,page=state==='STORE_PAGE',driving=['CITY_DRIVING','CITY_AUTODRIVE','STORE_INTERACTION'].includes(state)&&!paused;
    this.bus.gain.setTargetAtTime(page?.4:1,now,.18);
    this.osc.frequency.setTargetAtTime(46+Math.min(10,Math.abs(car.speed))*6+Math.max(0,car.acceleration||0)*2,now,.10);
    this.engine.gain.setTargetAtTime(driving?.14+Math.min(10,Math.abs(car.speed))*.014:0,now,.12);
    this.airGain.gain.setTargetAtTime(.12+(driving?Math.min(10,Math.abs(car.speed))*.008:0),now,.2);
    const machinery=Math.max(0,1-Math.hypot(car.x+42,car.z-13)/36),pass=Math.pow(Math.max(0,Math.sin(now*.29)),7);
    this.grid.frequency.setTargetAtTime(56+pass*34,now,.34);
    this.gridGain.gain.setTargetAtTime(page?0:.021+.046*machinery+.019*pass,now,.37);
    if(state!==this.lastState&&['STORE_TRANSITION','RETURN_TO_CITY'].includes(state))this.cue(state==='RETURN_TO_CITY'?130:180);
    if(nearby&&nearby!==this.lastNearby)this.cue(240,.08);
    this.lastState=state;this.lastNearby=nearby;
  }
  cue(frequency,duration=.16){
    if(!this.bus||this.voices.size>=3)return;const c=this.context,now=c.currentTime,osc=c.createOscillator(),gain=c.createGain();
    osc.type='sine';osc.frequency.setValueAtTime(frequency,now);osc.frequency.exponentialRampToValueAtTime(frequency*.72,now+duration);
    gain.gain.setValueAtTime(.0001,now);gain.gain.linearRampToValueAtTime(.3,now+.01);gain.gain.exponentialRampToValueAtTime(.0001,now+duration);osc.connect(gain);gain.connect(this.bus);
    const voice={osc,gain};this.voices.add(voice);osc.onended=()=>{osc.disconnect();gain.disconnect();this.voices.delete(voice);};osc.start();osc.stop(now+duration+.02);
  }
  suspend(value){this.suspended=value;if(value)this.stop();}
  stop(){for(const node of this.nodes){try{node.stop?.();}catch{/* already stopped */}node.disconnect();}for(const {osc,gain}of this.voices){osc.onended=null;try{osc.stop();}catch{}osc.disconnect();gain.disconnect();}this.voices.clear();this.nodes=[];this.bus=null;}
  dispose(){if(this.disposed)return;this.stop();this.disposed=true;}
}
