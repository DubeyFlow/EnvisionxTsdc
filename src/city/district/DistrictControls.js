import { OBSERVATION } from './Design.js';
import { clearCameraPosition } from '../CameraObstruction.js';

export class DistrictControls {
  constructor(app) {
    this.app=app;this.abort=new AbortController();this.angle=0;
    const signal=this.abort.signal;
    this.panel=document.querySelector('#district-view-tools');
    this.lift=document.querySelector('#district-lift');
    this.photo=document.querySelector('#district-photo');
    this.fullscreen=document.querySelector('#district-fullscreen');
    this.fov=this.panel.querySelector('input');
    const supportsFullscreen=!!document.fullscreenEnabled;
    this.fullscreen.hidden=!supportsFullscreen;
    this.fullscreen.addEventListener('click',()=>{
      const action=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
      void action.catch(()=>app.message('Fullscreen is unavailable.'));
    },{signal});
    document.addEventListener('fullscreenchange',()=>{this.fullscreen.textContent=document.fullscreenElement?'Exit fullscreen':'Fullscreen';},{signal});
    this.photo.addEventListener('click',()=>this.open('photo'),{signal});
    this.lift.addEventListener('click',()=>this.open('deck'),{signal});
    this.panel.addEventListener('click',event=>{
      const button=event.target.closest('button');if(!button)return;
      if(button.dataset.orbit){this.angle=Math.max(-.72,Math.min(.72,this.angle+Number(button.dataset.orbit)*.16));this.frame();}
      if(button.hasAttribute('data-view-done'))this.close();
      if(button.hasAttribute('data-capture'))this.capture();
    },{signal});
    this.fov.addEventListener('input',()=>this.frame(),{signal});
    window.addEventListener('keydown',event=>{
      if(this.active&&event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();this.close();}
      if(event.defaultPrevented||event.repeat||event.target.closest?.('button,a,input,select,textarea,[contenteditable]')||document.querySelector('dialog[open]'))return;
      if(event.key.toLowerCase()==='v')this.open('photo');
      if(event.key.toLowerCase()==='l'&&!this.lift.hidden)this.open('deck');
    },{signal,capture:true});
  }
  update() {
    const {app}=this,p=app.car.state;
    this.lift.hidden=!!this.active||!app.flow.canDrive||app.destinations.paused||app.auto.active||Math.abs(p.speed)>.27||Math.hypot(p.x-OBSERVATION.x,p.z-OBSERVATION.z)>OBSERVATION.radius;
  }
  open(mode) {
    const a=this.app;
    if(this.active||a.scene.cityStatus!=='ready'||!a.flow.canDrive||a.destinations.paused||a.experience?.navigating||document.querySelector('dialog[open]')||(mode==='deck'&&this.lift.hidden))return;
    this.savedCamera=a.scene.arrival?a.scene.rig.drivingView(a.car.state):a.scene.rig.capture();a.scene.cancelArrival();
    a.pause();a.intro?.hideTutorial();this.angle=0;this.active=mode;
    this.base=mode==='deck'?a.scene.district.observationView():a.scene.rig.drivingView(a.car.state);
    this.fov.value=this.base.fov;
    document.body.dataset.districtView=mode;
    this.panel.hidden=false;this.panel.querySelector('h2').textContent=mode==='deck'?'Observation deck':'Photo mode';
    this.frame();this.panel.querySelector('[data-view-done]').focus();
    a.audio.cue(mode==='deck'?192:296,.12);
  }
  frame() {
    if(!this.active)return;
    const {position,target}=this.base,deck=this.active==='deck',car=this.app.car.state;
    const anchor=deck?position:{x:car.x,y:1.25,z:car.z},cos=Math.cos(this.angle),sin=Math.sin(this.angle);
    const rotate=(p,origin)=>({x:origin.x+(p.x-origin.x)*cos+(p.z-origin.z)*sin,y:p.y,z:origin.z+(p.z-origin.z)*cos-(p.x-origin.x)*sin});
    const orbit=deck?position:clearCameraPosition(anchor,rotate(position,anchor),this.app.collision.boxes);
    this.app.scene.rig.scripted={position:orbit,target:rotate(target,anchor),fov:Number(this.fov.value)};
  }
  capture() {
    const {app}=this;
    if(!this.active||this.capturing)return;
    this.capturing=true;
    app.scene.render(app.car.pose(1),0,false);
    app.scene.renderer.domElement.toBlob(blob=>{
      this.capturing=false;
      if(this.abort.signal.aborted||!blob)return;
      const url=URL.createObjectURL(blob),link=document.createElement('a');
      link.download='envision-district-zero.png';link.href=url;link.click();
      setTimeout(()=>URL.revokeObjectURL(url),2000);
    },'image/png');
  }
  close() {
    if(!this.active)return;
    this.active=null;delete document.body.dataset.districtView;
    this.panel.hidden=true;this.app.scene.rig.release(this.savedCamera);this.savedCamera=null;
    this.app.syncCameraButton();this.app.input.clear();this.app.accumulator=0;
    document.querySelector('#city').focus({preventScroll:true});
  }
  dispose(){this.abort.abort();this.close();}
}
