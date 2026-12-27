import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {FrameLoop} from '../../city/FrameLoop.js';
import {disposeTree} from './EscapeScene.js';
import {InteractiveCharacter} from './InteractiveCharacter.js';
import {buildAlley} from './Alley.js';
import {CinematicTimeline, blocking} from './CinematicTimeline.js';
import {GraffitiTexture} from './GraffitiTexture.js';
import {MarkCamera} from './MarkCamera.js';
import {WallLighting} from './WallLighting.js';
import {SprayController} from './SprayController.js';
import {SprayParticles} from './SprayParticles.js';
import {SpraySound} from './SpraySound.js';
import {ESCAPE, clamp, smooth} from './config.js';

export class MarkScene {
  constructor(host, {signal, onProgress, onState, onDone, onFailure, onMark, onSize}) {
    this.host = host;
    this.signal = signal;
    this.onProgress = onProgress;
    this.onDone = onDone;
    this.timeline = new CinematicTimeline(state => {
      this.spray.active = state === 'USER_CONTROL';
      if (!this.spray.active) this.stopSpray();
      onState(state);
    });
    this.inputOptions = {signal, onMark, onSize};
    this.pending = [];
    this.mobile = matchMedia('(pointer: coarse)').matches || innerWidth < 700;
    this.renderer = new THREE.WebGLRenderer({antialias: true, powerPreference: 'high-performance'});
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, this.mobile ? 1.15 : 1.5));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.canvas = this.renderer.domElement;
    this.canvas.setAttribute('aria-hidden', 'true');
    host.append(this.canvas);
    this.canvas.addEventListener('webglcontextlost', event => {
      event.preventDefault();
      onFailure();
    }, {signal});

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#061123');
    this.scene.fog = new THREE.Fog('#061123', 12, 39);
    this.camera = new THREE.PerspectiveCamera(43, 1, .06, 85);
    this.cameraDirector = new MarkCamera(this.camera);
    this.ambient = new THREE.HemisphereLight('#779bdb', '#282034', .64);
    const edge = new THREE.DirectionalLight('#518aff', 1.45);
    edge.position.set(1, 6, 4);
    const returnLight = new THREE.DirectionalLight('#aabfff', .42);
    returnLight.position.set(-6, 3, -1);
    this.scene.add(this.ambient, edge, returnLight);
    for (const x of [-5.5, 7.4]) {
      const practical = new THREE.PointLight('#ffd398', 16, 10, 2);
      practical.position.set(x, 4, 1.1);
      this.scene.add(practical);
    }
    this.sound = new SpraySound();
    this.loop = new FrameLoop(now => {
      const delta = now - this.last;
      this.last = now;
      this.frame(clamp(delta / 1000, 0, .1));
      if (this.timeline.state === 'COMPLETE') {
        this.loop.stop();
        this.onDone();
      }
      if (delta > 0 && this.sampleCount < 90) {
        this.sampleCount++;
        this.sampleTotal += delta;
        if (this.sampleCount === 90 && this.sampleTotal / 90 > 33) {
          this.renderer.setPixelRatio(1);
          this.renderer.shadowMap.enabled = false;
          this.resize();
        }
      }
    });
    this.sampleCount = this.sampleTotal = 0;
    this.resize = () => {
      const {width, height} = host.getBoundingClientRect();
      this.renderer.setSize(Math.max(1, width), Math.max(1, height));
      this.camera.aspect = width / Math.max(1, height);
      if (this.actor) this.frame(0);
    };
    window.addEventListener('resize', this.resize, {signal});
    this.resize();
  }
  async load() {
    const loader = new GLTFLoader();
    const getModel = async (url, label) => {
      const response = await fetch(url, {signal: this.signal});
      if (!response.ok) throw Error('Cinematic asset unavailable');
      const model = await loader.parseAsync(await response.arrayBuffer(), '');
      if (this.disposed || this.signal.aborted) {
        disposeTree(model.scene);
        throw new DOMException('Intro stopped', 'AbortError');
      }
      this.pending.push(model.scene);
      this.onProgress(this.pending.length, label);
      return model;
    };
    const [rosie, can] = await Promise.all([
      getModel(ESCAPE.character, 'Rosie ready'), getModel(ESCAPE.can, 'Spray can ready'),
    ]);
    const logo = document.querySelector('.brand img');
    await logo.decode();
    if (this.disposed || this.signal.aborted) return;
    this.actor = new InteractiveCharacter(rosie, can);
    this.scene.add(this.actor.root);
    this.pending.length = 0;
    this.alley = buildAlley(this.scene, logo, this.mobile);
    // Reserve the upper area for the identity and keep an open band for user paint.
    this.alley.mural.scale.set(.79, .79, 1);
    this.alley.mural.position.y = 3.06;
    this.alley.mural.renderOrder = 3;
    this.alley.mural.material.toneMapped = false;
    this.alley.mural.visible = false;
    this.light = new WallLighting(this.scene, this.alley.security, this.mobile);
    this.graffiti = new GraffitiTexture(this.alley.group, this.mobile);
    this.spray = new SprayController(this.canvas, this.camera, this.graffiti, this.inputOptions);
    this.particles = new SprayParticles(this.scene, this.mobile);
    this.frame(0);
  }
  get elapsed() { return this.timeline.elapsed; }
  frame(dt) {
    if (this.disposed || !this.actor) return;
    this.timeline.step(dt);
    const {state, time, elapsed} = this.timeline;
    const block = blocking(state, time);
    this.actor.pose(block, this.spray.aim, elapsed, dt || .016);
    const level = this.light.update(state, time);
    const reveal = ['LOGO_REVEAL', 'WEBSITE_TRANSITION', 'COMPLETE'].includes(state);
    this.alley.mural.visible = reveal;
    this.alley.paint.value = state === 'LOGO_REVEAL' ? smooth(.43, 1.43, time) * 1.09 : reveal ? 1.09 : 0;
    this.alley.handoff.value = reveal ? smooth(.16, .94, this.alley.paint.value) : 0;
    this.ambient.intensity = state === 'DARKNESS' ? .14 + .49 * smooth(0, .65, time) : .63;
    this.cameraDirector.update(state, time, this.actor.root.position, this.mobile);
    this.scene.updateMatrixWorld(true);
    this.spray.step(dt);
    const spraying = this.spray.spraying;
    this.particles.update(dt, spraying, this.actor.nozzle.getWorldPosition(this.actor.muzzle), this.spray.aim, this.spray.settings);
    this.sound.spray(spraying);
    this.sound.cue(state, time, block, level);
    this.renderer.render(this.scene, this.camera);
  }
  finishPainting() { return this.timeline.finishPainting(); }
  stopSpray() { this.spray?.stop(); this.sound.spray(false); }
  play() {
    if (this.disposed || this.loop.running || this.timeline.state === 'COMPLETE') return;
    this.last = performance.now();
    this.sound.resume();
    this.loop.start();
  }
  pause() {
    this.loop.stop();
    this.stopSpray();
    this.sound.suspend();
  }
  dispose() {
    if (this.disposed) return this.disposal;
    this.disposed = true;
    this.pause();
    this.loop.dispose();
    this.sound.dispose();
    this.actor?.dispose();
    for (const model of this.pending) disposeTree(model);
    this.pending.length = 0;
    this.scene.traverse(object => object.shadow?.map?.dispose());
    const resources = disposeTree(this.scene);
    this.scene.clear();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.canvas.remove();
    this.disposal = {...resources, pending: this.loop.pending, canvases: this.host.querySelectorAll('canvas').length};
    return this.disposal;
  }
}
