// Original, quiet synthesized ident. No audio file or network request. The
// context is constructed/resumed ONLY in enable(), called by a sound button.
export class IntroAudio {
  constructor({ createContext = () => new (globalThis.AudioContext || globalThis.webkitAudioContext)() } = {}) { this.createContext=createContext;this.muted=true;this.voices=new Set();this.listeners=new Set();this.lastBeat=-1;this.generation=0; }
  subscribe(listener){this.listeners.add(listener);return()=>this.listeners.delete(listener);}
  notify(){for(const listener of this.listeners)listener();}
  async enable() {
    if(this.disposed)return false;const generation=++this.generation;this.enabling=true;
    try {
      if(!this.context){this.context=this.createContext();this.master=this.context.createGain();this.master.gain.value=.055;this.master.connect(this.context.destination);this.introBus=this.context.createGain();this.introBus.connect(this.master);}
      await this.context.resume();if(this.disposed||generation!==this.generation)return false;
      this.muted=false;this.unavailable=false;this.master.gain.setTargetAtTime(.055,this.context.currentTime,.02);this.notify();return true;
    }catch{this.muted=true;this.unavailable=true;return false;}finally{if(generation===this.generation)this.enabling=false;}
  }
  begin(time=0) { this.active=true;this.lastBeat=Math.floor(time*2)-1;if(!this.muted&&this.context?.state==='running')this.introBus.gain.setTargetAtTime(1,this.context.currentTime,.02); }
  update(time) {
    if(!this.active||this.muted||this.context?.state!=='running')return;
    const beat=Math.floor(time*2);if(beat===this.lastBeat)return;this.lastBeat=beat;
    const notes=[146.83,220,293.66,220,329.63,293.66,440,220];this.note(notes[beat%notes.length],beat%4===0);
  }
  note(frequency,strong=false) {
    if(this.voices.size>=12)return;const c=this.context,osc=c.createOscillator(),gain=c.createGain(),now=c.currentTime;
    osc.type=strong?'triangle':'sine';osc.frequency.setValueAtTime(frequency,now);
    gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(strong?.5:.25,now+.015);gain.gain.exponentialRampToValueAtTime(.0001,now+.32);
    osc.connect(gain);gain.connect(this.introBus);const voice={osc,gain};this.voices.add(voice);
    osc.onended=()=>{osc.disconnect();gain.disconnect();this.voices.delete(voice);};osc.start(now);osc.stop(now+.35);
  }
  stop() {
    this.active=false;
    if(this.context&&this.introBus){this.introBus.gain.cancelScheduledValues(this.context.currentTime);this.introBus.gain.setTargetAtTime(0,this.context.currentTime,.015);}
    for(const {osc,gain} of this.voices){try{osc.stop();}catch{/* already ended */}osc.disconnect();gain.disconnect();osc.onended=null;}this.voices.clear();
  }
  mute() { this.generation++;this.enabling=false;this.muted=true;this.stop();if(this.master)this.master.gain.setTargetAtTime(0,this.context.currentTime,.015);this.notify(); }
  dispose() { if(this.disposed)return;this.disposed=true;this.mute();this.listeners.clear();void this.context?.close()?.catch?.(()=>{}); }
}
