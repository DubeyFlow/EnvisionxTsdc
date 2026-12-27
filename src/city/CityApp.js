import { RoadNetwork } from './RoadNetwork.js';
import { CollisionWorld } from './CollisionWorld.js';
import { CarController } from './CarController.js';
import { InputManager } from './InputManager.js';
import { AutoNavigator } from './AutoNavigator.js';
import { CityHUD } from './CityHUD.js';
import { CityScene } from './CityScene.js';
import { StoreFlow, STATES } from './StoreFlow.js';
import { CITY, DESTINATIONS, getStore, distance, insideZone } from './config.js';
import {WorldExperience} from './WorldExperience.js';
import {storeRoute} from './StoreRegistry.js';
import { FrameLoop } from './FrameLoop.js';
import { CityIntroTour } from './intro/CityIntroTour.js';
import { CityAudio } from './CityAudio.js';
import { PerformanceManager } from './PerformanceManager.js';
import { reducedMotion } from './MotionPreference.js';
import { DistrictControls } from './district/DistrictControls.js';

export class CityApp {
  constructor(destinations, intro = null, settings = null, createExperience = app => new WorldExperience(app)) {
    this.destinations = destinations; this.intro = intro; this.audio = new CityAudio(intro?.audio); this.disposed = false; this.suspended = false; this.accumulator = 0;
    this.abort = new AbortController(); this.loop = new FrameLoop(t => this.frame(t)); const signal = this.abort.signal;
    try {
      this.performance=new PerformanceManager({preset:settings?.quality||'auto',initialLevel:'medium',coarse:matchMedia('(pointer:coarse)').matches,deviceDpr:globalThis.devicePixelRatio||1,onChange:quality=>this.scene?.setQuality?.(quality)});
      this.roads = new RoadNetwork(); this.collision = new CollisionWorld(this.roads);
      this.car = new CarController(this.collision); this.auto = new AutoNavigator(this.roads, this.collision); this.hud = new CityHUD(this.roads);
      this.scene = new CityScene(document.querySelector('#city'), this.roads, this.collision, () => this.fail('Graphics context lost. Quick Browse remains available; reload to restore graphics.'), { onProgress: text => this.intro?.stage(text) });
      this.scene.cityPromise?.then(()=>{
        if(this.disposed||this.suspended||this.scene.disposed)return;
        if(this.scene.cityStatus==='asset-unavailable'){this.fail('The city asset could not load. Quick Browse remains available; reload to retry.');return;}
        document.querySelector('#loading-notice').hidden=true;
        for(const id of['camera','reset'])document.getElementById(id).disabled=false;
        document.querySelectorAll('[data-auto]').forEach(b=>b.disabled=false);
      });
      this.scene.setQuality?.(this.performance.snapshot());this.scene.render(this.car.pose(1), 0, false);
      this.flow = new StoreFlow({
        reduced: reducedMotion(),
        capture: () => ({ vehicle: { ...this.car.state }, camera: this.scene.rig.capture() }),
        lock: () => this.stopMotion(),
        restore: saved => {
          this.car.state = { ...saved.vehicle, speed: 0, acceleration: 0, braking: false };
          this.car.previous = { ...this.car.state }; this.scene.rig.release(saved.camera); this.input.clear(); this.accumulator = 0;
        },
        onTransition: ({ store, snapshot, duration, direct }) => {
          destinations.beginTransition();
          this.scene.rig.transitionTo(!direct && store.entranceCamera ? store.entranceCamera : snapshot.camera, duration);
        },
        onPage: store => {destinations.displayStore(store);this.audio.update(this.car.state,{state:STATES.PAGE});this.performance.resetClock();this.scene.suspendMedia?.(true);this.loop.stop();},
        onReturn: ({ snapshot, duration }) => { destinations.hideStore(); this.scene.rig.transitionTo(snapshot.camera, duration);this.startLoop(); },
        onResume: () => { destinations.finishReturn(); this.syncCameraButton(); this.intro?.showTutorial(); },
        onState: state => { document.body.dataset.appState = state; },
      });
      this.unsubscribeAudio=intro?.audio?.subscribe?.(()=>{if(this.suspended)this.audio.stop();else if(!this.disposed)this.audio.update(this.car.state,{state:this.flow.state,paused:destinations.paused});});
      this.input = new InputManager({ enabled: () => this.scene.cityStatus==='ready' && this.flow.canDrive && !destinations.paused && destinations.page.hidden && !this.suspended && !this.districtControls?.active && !this.experience?.navigating, onAction: key => this.action(key) });
      destinations.attach({ enter: (id, direct) => this.enterStore(id, direct), exit: () => this.flow.exit(), auto: id => this.driveTo(id),pause:()=>{this.pause();this.pauseLoop();},resume:()=>this.startLoop() });
      document.querySelector('#camera').addEventListener('click', () => this.action('c'), { signal });
      document.querySelector('#reset').addEventListener('click', () => this.action('r'), { signal });
      document.querySelector('#enter').addEventListener('click', () => this.action('e'), { signal });
      document.querySelector('#cancel-auto').addEventListener('click', () => this.action('escape'), { signal });
      document.querySelector('#map-toggle').addEventListener('click', () => this.experience?.open('map'), { signal });
      document.addEventListener('visibilitychange', () => { this.input.clear(); this.audio.suspend(document.hidden);this.intro?.suspend(document.hidden); if (this.flow.canDrive) this.pause(); if (document.hidden) this.pauseLoop(); else this.startLoop(); }, { signal });
      window.addEventListener('pagehide', e => { if (e.persisted) this.pauseLoop(); else this.dispose(); }, { signal });
      window.addEventListener('blur', () => { this.audio.suspend(true);this.intro?.suspend(true); if (this.flow.canDrive) this.pause();this.pauseLoop(); }, { signal });
      window.addEventListener('focus', () => { this.audio.suspend(document.hidden);this.intro?.suspend(document.hidden); this.startLoop(); }, { signal });
      for (const id of ['camera', 'reset']) document.getElementById(id).disabled = this.scene.cityStatus!=='ready';
      document.querySelectorAll('[data-auto]').forEach(b => b.disabled = this.scene.cityStatus!=='ready');
      document.querySelector('#load-status').textContent = 'Loading the district architecture. Quick Browse is available while it loads.';
      document.querySelector('#loading-notice').hidden = this.scene.cityStatus==='ready';
      if (this.intro) this.intro.attach({
        onBegin: () => this.beginIntro(), onFrame: time => { if (this.tour) this.scene.rig.scripted = this.tour.sample(time); },
        onFinish: () => this.finishIntro(), onNavigator: () => destinations.show('navigator'),
        canTutorial: () => this.flow.canDrive && destinations.page.hidden && !destinations.paused && !document.hidden,
      });
      else { this.flow.start(); document.body.classList.add('is-driving'); if (!destinations.page.hidden) this.flow.adoptPage(destinations.page.dataset.store); else destinations.route(); }
      this.experience=createExperience(this);
      if(document.querySelector('#district-view-tools'))this.districtControls=new DistrictControls(this);
      this.startLoop();
    } catch (error) { this.dispose(); throw error; }
  }
  configure({quality,reduced}){this.performance.setPreset(quality);this.scene.setMotion?.(reduced);this.flow.reduced=reduced;this.flow.duration=reduced?0:.85;}
  beginIntro() {
    this.stopMotion(); if (this.flow.canDrive) this.flow.replayIntro();
    this.introSnapshot = this.scene.rig.drivingView(this.car.state); this.tour = new CityIntroTour(this.roads, this.collision, this.car.state, this.introSnapshot);
    this.scene.rig.cinematic = null; this.scene.rig.scripted = this.tour.sample(0); document.body.classList.remove('is-driving');
  }
  finishIntro() {
    if (this.disposed || this.suspended) return;
    this.scene.rig.release(this.introSnapshot || this.scene.rig.capture()); this.introSnapshot = null; this.tour = null;
    this.input.clear(); this.accumulator = 0; this.flow.start(); document.body.classList.add('is-driving');
    const directEntry=new URLSearchParams(location.search).get('return')!=='1';
    if(directEntry&&this.destinations.page.hidden&&!location.hash)this.scene.arrive?.(this.car.state);
    document.querySelector('#city-shell').inert = !this.destinations.page.hidden;
    if (!this.destinations.page.hidden) this.flow.adoptPage(this.destinations.page.dataset.store);
    else if (!this.destinations.paused) document.querySelector('#city').focus({ preventScroll: true });
    this.syncCameraButton(); void this.scene.loadOptionalAssets();
  }
  replayIntro() {
    if (!this.flow.canDrive || !this.destinations.page.hidden || this.suspended || this.disposed) return false;
    this.destinations.closeAll(); this.pause();const accepted=this.intro?.play({ replay: true })||false;if(accepted)this.startLoop();return accepted;
  }
  syncCameraButton() { document.querySelector('#camera').textContent = 'Camera · ' + (this.scene.rig.firstPerson ? 'first person' : 'chase'); }
  enterStore(id, direct = false) {
    if(this.experience){if(!this.flow.canDrive||(!direct&&!insideZone(this.car.state,getStore(id))))return false;return this.experience.visitStore(id,!direct);}
    if (this.suspended && !direct) return false;
    const accepted = this.flow.enter(id, this.car.state, { direct }); if (accepted){this.intro?.hideTutorial();this.startLoop();} return accepted;
  }
  driveTo(id) {
    if (!this.flow.canDrive || this.suspended || this.scene.cityStatus!=='ready') return;
    const target = getStore(id); if (!target?.inWorld) return;
    if(this.experience){this.experience.selected=target;this.experience.marker.position.set(target.bay.x,.15,target.bay.z);this.experience.marker.visible=true;}
    this.pause(); this.destinations.closeAll();
    this.intro?.hideTutorial();
    if (this.auto.start(this.car.state, target)) { this.flow.auto(true); this.message('Auto Drive to ' + target.title + '. Arrival offers entry; it never opens the store.'); }
    else this.message(this.auto.error);
    document.querySelector('#city').focus({ preventScroll: true });
    this.startLoop();
  }
  message(text) { document.querySelector('#message').textContent = text; clearTimeout(this.messageTimer); this.messageTimer = setTimeout(() => { document.querySelector('#message').textContent = ''; }, 5500); }
  action(key) {
    if (!this.flow.canDrive || this.destinations.paused || !this.destinations.page.hidden || this.suspended || this.districtControls?.active || this.experience?.navigating) return;
    if (key === 'c') { this.scene.rig.toggle(); this.syncCameraButton(); }
    if (key === 'r') { this.pause(); this.car.reset(); this.scene.rig.initial = true; this.message('Car reset to the nearest safe position.'); }
    if (key === 'escape') { this.auto.cancel();this.flow.auto(false);if(this.experience){this.experience.selected=null;this.experience.marker.visible=false;}this.message('Navigation cancelled. You have the wheel.'); }
    if (key === 'm') this.destinations.show('navigator');
    if (key === 'e' || key === 'enter') {
      // Re-evaluate the actual simulation state, not a stale UI label.
      this.flow.proximity(this.car.state, this.auto.active);
      if (this.flow.nearby) this.enterStore(this.flow.nearby.id);
    }
  }
  stopMotion() {
    this.car.stop(); this.auto.cancel(); this.input?.clear(); this.accumulator = 0;
  }
  pause() {
    if (this.disposed) return;
    this.stopMotion();
    if (this.flow?.canDrive) this.flow.auto(false);
  }
  startLoop() { if (this.disposed || this.loop.running || document.hidden || this.suspended||this.destinations.paused||this.flow?.state===STATES.PAGE) return; this.last = performance.now();this.performance?.resetClock(); this.scene.suspendMedia?.(false);this.loop.start(); }
  pauseLoop() { this.scene.suspendMedia?.(true);this.loop.stop();this.audio.stop();this.performance?.resetClock(); this.accumulator = 0; }
  frame(now) {
    if (this.disposed || document.hidden || this.suspended) return;
    const dt = Math.min((now - this.last) / 1000, .08); this.last = now;
    this.performance.frame(now,this.flow.canDrive&&!this.destinations.paused);
    this.intro?.update(dt);
    if (this.scene.cityStatus==='ready' && this.flow.canDrive && !this.destinations.paused && !this.districtControls?.active && !this.experience?.navigating) {
      this.accumulator += dt;
      const controls = this.input.read();
      if (this.auto.manualOverride(controls)) { this.flow.auto(false); this.message('Free Drive. You have the wheel.'); }
      while (this.accumulator >= CITY.step) {
        const nav = this.auto.update(this.car.state, CITY.step, this.car.blocked);
        if (nav?.arrived || nav?.error) { this.car.stop(); this.flow.auto(false); this.message(nav.error || 'Parked. Press E to enter, or W to continue driving.'); }
        else this.car.update(CITY.step, nav || controls);
        this.accumulator -= CITY.step;
      }
    } else this.accumulator = 0;
    this.flow.proximity(this.car.state, this.auto.active);
    this.flow.update(dt);
    const outgoing=this.experience?.outgoing;
    this.audio.update(this.car.state,{state:outgoing?'STORE_TRANSITION':this.flow.state,paused:this.destinations.paused||!!this.districtControls?.active,nearby:this.flow.nearby?.id});
    this.scene.interaction?.(outgoing||this.flow.store?.id,outgoing?'STORE_TRANSITION':this.flow.state);
    const renderDt=this.flow.state===STATES.PAGE?null:this.performance.renderDelta(now);
    if(renderDt!==null)this.scene.render(this.car.pose(this.accumulator / CITY.step),renderDt,false);
    if(this.flow.state!==STATES.PAGE)this.hud.draw(this.car.state, this.auto, this.flow.nearby, now, this.flow.canDrive && !this.destinations.paused);
    const approached = this.flow.canDrive && DESTINATIONS.find(d => distance(this.car.state, d.bay) < 18);
    const label = document.querySelector('#approach-label');
    label.hidden = !approached || !!this.flow.nearby;
    if (approached) label.textContent = approached.title + ' / ' + approached.section;
    this.scene.highlight(approached?.id || null);
    this.experience?.update(dt);this.districtControls?.update();
  }
  fail(text) {
    this.intro?.fail();
    this.suspended = true; this.pause(); this.pauseLoop(); document.querySelector('#loading-notice').hidden = false;
    this.audio.suspend(true);this.experience?.dispose();this.scene?.dispose();document.body.dataset.graphics='unavailable';
    document.querySelector('#city').setAttribute('aria-label','ENVISION. 3D unavailable. Use Quick Browse to access all sections.');
    document.querySelector('#load-status').textContent = text;
    for (const id of ['camera', 'reset']) document.getElementById(id).disabled = true;
    document.querySelectorAll('[data-auto]').forEach(b => b.disabled = true);
    // Full-screen accessible views still open without starting another renderer.
    this.destinations.attach({ enter: id => { if(this.experience)location.assign(storeRoute(id)+'?fromWorld=1');else this.destinations.displayStore(getStore(id));return true; }, exit: () => { this.destinations.hideStore(); this.destinations.finishReturn(); } });
  }
  dispose() { if (this.disposed) return; this.disposed = true;this.experience?.dispose();this.districtControls?.dispose();this.unsubscribeAudio?.();this.audio.dispose(); this.loop.dispose(); clearTimeout(this.messageTimer); this.abort.abort(); this.input?.dispose(); this.scene?.dispose(); }
}
