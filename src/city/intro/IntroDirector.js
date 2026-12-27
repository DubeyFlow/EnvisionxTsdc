import { INTRO_DURATION, introPhase } from './CityIntroTour.js';
import { IntroGraphics } from './IntroGraphics.js';
import { IntroAudio } from './IntroAudio.js';
import { reducedMotion } from '../MotionPreference.js';

const SEEN='envision.city-intro.seen.v1';
export function directContent(hash){return /^#store\//.test(hash)||['#manifesto','#campus','#programme','#frequencies','#arcade','#wall'].includes(hash);}
export class IntroDirector {
  constructor({ onBrowse=()=>{}, onReplay=()=>{}, audio=new IntroAudio(), graphics, storage, reduced=reducedMotion(), directEntry=false }={}) {
    this.root=document.querySelector('#city-intro');this.shell=document.querySelector('#city-shell');this.audio=audio;this.graphics=graphics||new IntroGraphics(this.root);this.storage=storage;this.reduced=reduced;
    this.abort=new AbortController();this.state='loading';this.elapsed=0;this.bridgeCompleted=false;this.tutorialPending=true;
    let seen=false;try{this.storage=storage===undefined?globalThis.sessionStorage:storage;seen=this.storage?.getItem(SEEN)==='1';}catch{this.storage=null;}
    this.directEntry=directEntry;this.bypassed=directEntry||seen||directContent(location.hash);if(this.bypassed){this.state='complete';this.root.hidden=true;this.tutorialPending=false;}else{this.root.hidden=false;this.shell.inert=true;}
    this.root.dataset.phase='identity';this.root.dataset.reduced=String(reduced);this.root.querySelector('[data-intro-motion]').textContent=reduced?'REDUCED MOTION / DIRECT CITY ENTRY':'AN ORIGINAL DISTRICT IN MOTION';
    const signal=this.abort.signal;
    this.root.querySelector('#intro-play').addEventListener('click',()=>this.play(),{signal});
    this.root.querySelector('#intro-skip').addEventListener('click',()=>this.skip(),{signal});
    this.root.querySelector('#intro-browse').addEventListener('click',()=>{this.skip();onBrowse();},{signal});
    for(const button of document.querySelectorAll('[data-intro-sound]'))button.addEventListener('click',()=>void this.toggleSound(),{signal});
    document.querySelector('#replay-intro').addEventListener('click',()=>onReplay(),{signal});
    document.querySelector('#tutorial-dismiss').addEventListener('click',()=>this.hideTutorial(),{signal});
    document.querySelector('#tutorial-destinations').addEventListener('click',()=>{this.hideTutorial();this.bridge?.onNavigator?.();},{signal});
    this.root.addEventListener('keydown',event=>{
      if(event.key==='Escape'){event.preventDefault();event.stopPropagation();this.skip();}
      if(event.key==='Tab'){const buttons=[...this.root.querySelectorAll('button:not(:disabled)')].filter(b=>!b.hidden),first=buttons[0],last=buttons.at(-1);
        if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}}
    },{signal});
    this.syncSound();if(!this.bypassed)this.root.querySelector('#intro-skip').focus({preventScroll:true});
  }
  get active(){return ['loading','ready','playing'].includes(this.state);}
  setReducedMotion(value){this.reduced=value;this.root.dataset.reduced=String(value);this.root.querySelector('[data-intro-motion]').textContent=value?'REDUCED MOTION / DIRECT CITY ENTRY':'AN ORIGINAL DISTRICT IN MOTION';if(value&&this.state==='playing')this.finish();}
  stage(text){if(!this.disposed&&this.state!=='failed')this.root.querySelector('#intro-status').textContent=text;}
  attach(bridge){if(this.disposed)return;this.bridge=bridge;this.ready=true;document.querySelector('#replay-intro').disabled=this.directEntry;
    if(this.state==='complete'){this.finishBridge();return;}this.state='ready';this.stage('District ready. Choose your entrance.');
    this.root.querySelector('#intro-play').disabled=false;this.root.querySelector('#intro-play').textContent=this.reduced?'Start exploring ↗':'Enter the district ↗';
    if(!document.querySelector('dialog[open]'))this.root.querySelector('#intro-play').focus({preventScroll:true});
  }
  play({replay=false}={}){
    if(this.directEntry||!this.ready||this.disposed||this.state==='playing'||this.state==='failed')return false;
    if(this.state==='complete'&&!replay)return false;
    this.hideTutorial();this.tutorialPending=true;this.elapsed=0;this.bridgeCompleted=false;this.state='playing';this.root.hidden=false;this.shell.inert=true;
    this.root.dataset.phase='identity';this.root.dataset.playing='true';this.root.querySelector('#intro-play').hidden=true;
    this.root.querySelector('#intro-progress').hidden=false;this.stage('A short tour of the district. Skip whenever you’re ready to drive.');
    this.bridge.onBegin?.({replay});this.root.querySelector('#intro-skip').focus({preventScroll:true});
    if(this.reduced){this.finish();return true;}
    void this.graphics.start();this.audio.begin();this.update(0);return true;
  }
  update(dt){
    if(this.disposed||this.suspended)return;
    if(this.state!=='playing'){if(!document.querySelector('#driving-tutorial').hidden&&this.bridge?.canTutorial?.()){this.tutorialTime=(this.tutorialTime||0)+dt;if(this.tutorialTime>12)this.hideTutorial();}return;}
    this.elapsed=Math.min(INTRO_DURATION,this.elapsed+Math.max(0,Math.min(dt,.08)));
    const phase=introPhase(this.elapsed);this.root.dataset.phase=phase;this.graphics.seek(this.elapsed);this.audio.update(this.elapsed);
    this.root.querySelector('[data-intro-cut]').style.opacity=String(Math.max(0,...[2.8,3.5,6.6].map(cut=>1-Math.abs(this.elapsed-cut)/.13)));
    this.root.querySelector('#intro-progress').value=this.elapsed/INTRO_DURATION;
    this.root.querySelector('[data-intro-chapter]').textContent=({identity:'01 / ENVISION',type:'02 / GET CURIOUS',arena:'03 / EVENT ARENA',hq:'04 / ENVISION HQ',street:'05 / FOLLOW THE STREET',car:'06 / YOUR NEXT MOVE',handoff:'07 / YOU HAVE THE WHEEL'})[phase];
    this.bridge?.onFrame?.(this.elapsed);if(this.elapsed>=INTRO_DURATION)this.finish();
  }
  skip(){if(this.disposed||this.state==='failed')return;this.finish();}
  finish(){
    const first=this.state!=='complete';this.state='complete';this.root.hidden=true;this.graphics.stop();this.audio.stop();this.root.dataset.playing='false';this.root.querySelector('#intro-progress').hidden=true;
    if(document.querySelector('#store-page').hidden&&document.querySelector('#transition-status').hidden)this.shell.inert=false;
    if(first)try{this.storage?.setItem(SEEN,'1');}catch{/* optional session memory */}
    this.finishBridge();
  }
  finishBridge(){if(!this.bridge||this.bridgeCompleted||this.disposed)return;this.bridgeCompleted=true;this.bridge.onFinish?.();this.showTutorial();}
  showTutorial(){if(!this.tutorialPending||this.state!=='complete'||!this.ready||!this.bridge?.canTutorial?.())return;
    this.tutorialPending=false;this.tutorialTime=0;document.querySelector('#driving-tutorial').hidden=false;}
  hideTutorial(){document.querySelector('#driving-tutorial').hidden=true;this.tutorialPending=false;}
  async toggleSound(){if(this.disposed)return;if(!this.audio.muted||this.audio.enabling){this.audio.mute();}else{const pending=this.audio.enable();this.syncSound();await pending;if(this.disposed)return;if(this.state==='playing'&&!this.audio.muted)this.audio.begin(this.elapsed);}
    this.syncSound();if(this.audio.unavailable)this.stage('Sound is unavailable here. Continue with the silent sequence.');}
  syncSound(){for(const b of document.querySelectorAll('[data-intro-sound]')){b.setAttribute('aria-pressed',String(!this.audio.muted));b.setAttribute('aria-label',this.audio.enabling?'Cancel sound request':this.audio.muted?'Enable city and intro sound':'Mute all sound');b.querySelector('span').textContent=this.audio.enabling?'Enabling sound…':this.audio.muted?'Sound off':'Sound enabled';}}
  suspend(hidden){this.suspended=hidden;if(hidden)this.audio.stop();else if(this.state==='playing')this.audio.begin(this.elapsed);}
  fail(){if(this.disposed)return;this.state='failed';this.root.hidden=true;this.graphics.stop();this.audio.stop();this.hideTutorial();document.querySelector('#replay-intro').disabled=true;if(document.querySelector('#store-page').hidden)this.shell.inert=false;}
  dispose(){if(this.disposed)return;this.disposed=true;this.abort.abort();this.graphics.stop();this.audio.dispose();this.root.hidden=true;this.hideTutorial();}
}
