export class InterfaceSound{
 constructor(){this.enabled=false;this.nodes=new Set();this.volume=.5;}
 async toggle(){if(this.disposed)return false;if(this.pending)return this.pending;this.pending=this.change();try{return await this.pending;}finally{this.pending=null;}}
 async change(){if(this.enabled){this.enabled=false;this.stop();return false;}const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return false;const context=this.context=new Audio();await context.resume();if(this.disposed||this.context!==context){await context.close().catch(()=>{});return false;}this.enabled=true;return true;}
 play(){if(!this.enabled||document.hidden||document.body.classList.contains('escape-is-playing'))return;const c=this.context;if(c.state!=='running')return;const o=c.createOscillator(),g=c.createGain();o.type='triangle';o.frequency.setValueAtTime(540,c.currentTime);o.frequency.exponentialRampToValueAtTime(240,c.currentTime+.055);g.gain.setValueAtTime(.024*this.volume,c.currentTime);g.gain.exponentialRampToValueAtTime(.0001,c.currentTime+.07);o.connect(g);g.connect(c.destination);this.nodes.add(o);o.onended=()=>{this.nodes.delete(o);o.disconnect();g.disconnect();};o.start();o.stop(c.currentTime+.08);}
 stop(){for(const o of this.nodes){try{o.stop();}catch{}}this.nodes.clear();void this.context?.close();this.context=null;}
 dispose(){this.disposed=true;this.enabled=false;this.stop();}
}
