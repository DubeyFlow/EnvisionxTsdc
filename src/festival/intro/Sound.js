/** Original synthesis only; no third-party soundtrack or autoplay permission assumption. */
export class EscapeSound{
  constructor(){this.enabled=false;this.nodes=[];this.previous=0;}
  async toggle(){
    if(this.enabled){this.enabled=false;await this.context?.suspend();return false;}
    const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return false;
    this.context??=new Audio();try{await this.context.resume();}catch{return false;}
    this.enabled=true;return true;
  }
  tone(frequency,duration=.1,type='sine',volume=.025){if(!this.enabled)return;const ctx=this.context,o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(frequency,ctx.currentTime);g.gain.setValueAtTime(0,ctx.currentTime);g.gain.linearRampToValueAtTime(volume,ctx.currentTime+.015);g.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+duration);o.connect(g).connect(ctx.destination);o.start();o.stop(ctx.currentTime+duration+.02);this.nodes.push(o);o.onended=()=>{o.disconnect();g.disconnect();this.nodes=this.nodes.filter(n=>n!==o);};}
  tick(t){if(t<this.previous)this.previous=0;const crosses=x=>this.previous<x&&t>=x;if(crosses(3.18))this.tone(1350,.24,'sine',.018);if(crosses(5.05))this.tone(180,.12,'triangle',.025);if(crosses(8.55)){this.tone(330,.45,'sine',.018);this.tone(495,.6,'sine',.01);}if(t<3.05&&Math.floor(t*12)!==Math.floor(this.previous*12))this.tone(2200+Math.sin(t*30)*600,.065,'triangle',.003);if(t>4.5&&t<7.5&&Math.floor(t*6)!==Math.floor(this.previous*6))this.tone(75,.06,'triangle',.03);this.previous=t;}
  suspend(){this.context?.suspend();}
  resume(){if(this.enabled)this.context?.resume().catch(()=>{});}
  dispose(){this.enabled=false;for(const n of this.nodes){try{n.stop();n.disconnect();}catch{}}this.nodes=[];this.context?.close().catch(()=>{});}
}
