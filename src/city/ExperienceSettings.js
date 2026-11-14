import { reducedMotion } from './MotionPreference.js';
const KEY='envision.experience-settings.v1';
export class ExperienceSettings {
  constructor({onChange=()=>{},onOpen=()=>{}}={}){
    this.onChange=onChange;this.onOpen=onOpen;this.abort=new AbortController();this.media=matchMedia('(prefers-reduced-motion: reduce)');
    let saved={};try{saved=JSON.parse(localStorage.getItem(KEY)||'{}');}catch{/* storage is optional */}
    this.quality=['auto','low','medium','high'].includes(saved.quality)?saved.quality:'auto';this.motion=saved.motion==='reduce'?'reduce':'system';this.apply();
    const signal=this.abort.signal;this.qualityInput=document.querySelector('#graphics-quality');this.motionInput=document.querySelector('#motion-setting');
    this.qualityInput.value=this.quality;this.motionInput.value=this.motion;
    this.qualityInput.addEventListener('change',()=>{this.quality=this.qualityInput.value;this.change();},{signal});
    this.motionInput.addEventListener('change',()=>{this.motion=this.motionInput.value;this.change();},{signal});
    this.openButton=document.querySelector('#settings-open');this.ownsButton=!this.openButton;
    if(!this.openButton){this.openButton=document.createElement('button');this.openButton.id='settings-open';this.openButton.textContent='Graphics & accessibility ↗';document.querySelector('#help').append(this.openButton);}
    this.openButton.addEventListener('click',()=>this.onOpen(),{signal});
    this.mediaListener=()=>this.change(false);this.media.addEventListener?.('change',this.mediaListener);
  }
  apply(){document.documentElement.dataset.motion=this.motion;}
  get value(){return {quality:this.quality,motion:this.motion,reduced:reducedMotion()};}
  change(save=true){this.apply();if(save)try{localStorage.setItem(KEY,JSON.stringify({quality:this.quality,motion:this.motion}));}catch{}this.onChange(this.value);}
  dispose(){this.abort.abort();this.media.removeEventListener?.('change',this.mediaListener);if(this.ownsButton)this.openButton.remove();}
}
