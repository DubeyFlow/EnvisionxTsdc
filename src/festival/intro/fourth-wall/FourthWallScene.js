import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {disposeTree} from '../EscapeScene.js';
import {ESCAPE} from '../config.js';
import {SprayParticles} from '../SprayParticles.js';
import {FilmActor} from './FilmActor.js';
import {FilmCamera} from './FilmCamera.js';
import {LivingGraffiti} from './LivingGraffiti.js';
import {studioLane} from './StudioLane.js';

export class FourthWallScene {
  constructor(host, {signal, onFailure = () => {}}) {
    this.host = host;
    this.signal = signal;
    this.pendingModels = [];
    this.mobile = matchMedia('(pointer: coarse)').matches || innerWidth < 700;
    this.renderer = new THREE.WebGLRenderer({antialias: !this.mobile, powerPreference: 'high-performance'});
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, this.mobile ? 1.14 : 1.65));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.13;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.canvas = this.renderer.domElement;
    this.canvas.setAttribute('aria-hidden', 'true');
    host.append(this.canvas);
    this.canvas.addEventListener('webglcontextlost', event => {
      event.preventDefault();
      onFailure();
    }, {signal});

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#101827');
    this.scene.fog = new THREE.FogExp2('#141c2d', .063);
    this.camera = new THREE.PerspectiveCamera(40, 1, .08, 65);
    this.director = new FilmCamera(this.camera);
    this.ambient = new THREE.HemisphereLight('#819ec9', '#312518', .52);
    this.rim = new THREE.DirectionalLight('#a3c6fa', .67);
    this.rim.position.set(-5, 3, 3);
    this.scene.add(this.ambient, this.rim);
    this.aim = new THREE.Vector3();
    this.contact = new THREE.Vector3();
    this.resize();
  }
  resize() {
    const {width, height} = this.host.getBoundingClientRect();
    this.width = Math.max(1, Math.round(width));
    this.height = Math.max(1, Math.round(height));
    this.renderer.setSize(this.width, this.height, false);
    this.camera.aspect = this.width / this.height;
  }
  async load() {
    const loader = new GLTFLoader();
    const getModel = async url => {
      const response = await fetch(url, {signal: this.signal});
      if (!response.ok) throw Error('Cinematic model unavailable');
      const model = await loader.parseAsync(await response.arrayBuffer(), '');
      if (this.disposed || this.signal.aborted) {
        disposeTree(model.scene);
        throw new DOMException('Cinematic stopped', 'AbortError');
      }
      this.pendingModels.push(model.scene);
      return model;
    };
    const [rosie, can] = await Promise.all([getModel(ESCAPE.character), getModel(ESCAPE.can)]);
    const logo = document.querySelector('.brand img');
    await logo.decode();
    if (this.signal.aborted || this.disposed) return;
    this.actor = new FilmActor(rosie, can);
    this.scene.add(this.actor.root);
    this.pendingModels.length = 0;
    this.set = studioLane(this.scene, logo, this.mobile);
    this.paint = new LivingGraffiti(this.scene, this.mobile);
    this.aerosol = new SprayParticles(this.scene, this.mobile);
    this.spraySettings = {color: '#fbbc3c', size: .105, density: .4};
    this.nozzle = new THREE.Vector3();
  }
  render({state, time, elapsed = time, pose, stroke = 0, growth = 0, lift = 0, breakage = 0, lamp = 1, spray = false}, dt = 1 / 60) {
    if (this.disposed || !this.actor) return;
    this.director.frame(state, time, pose.tension || 0);
    this.paint.strokeAt(stroke, this.aim);
    this.actor.applyPose(pose, this.aim, elapsed, dt, this.camera);
    this.set.lighting.update('APPROACH_WALL', 0);
    this.set.lighting.light.intensity = lamp * 83;
    this.set.lighting.beam.material.uniforms.strength.value = lamp * .014;
    this.set.lighting.panel.material.emissiveIntensity = lamp * 1.7;
    this.ambient.intensity = .05 + .47 * lamp;
    this.rim.intensity = .12 + lamp * .55;
    this.set.key.intensity = (pose.reach || 0) * .64;
    this.paint.draw(stroke, growth);
    this.paint.lift(lift, elapsed, pose.tension || 0, breakage);
    const nozzle = this.actor.nozzle.getWorldPosition(this.nozzle);
    this.aerosol.update(dt, spray, nozzle, this.aim, this.spraySettings);
    this.renderer.render(this.scene, this.camera);
  }
  handOnFilm() {
    this.contact.copy(this.actor.contactPoint).project(this.camera);
    return {x: (this.contact.x + 1) / 2, y: (1 - this.contact.y) / 2};
  }
  dispose() {
    if (this.disposed) return this.disposal;
    this.disposed = true;
    this.actor?.dispose();
    for (const model of this.pendingModels) disposeTree(model);
    this.pendingModels.length = 0;
    this.scene.traverse(object => object.shadow?.map?.dispose());
    const resources = disposeTree(this.scene);
    this.scene.clear();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.canvas.remove();
    this.disposal = {...resources, canvases: this.host.querySelectorAll('canvas').length};
    return this.disposal;
  }
}
