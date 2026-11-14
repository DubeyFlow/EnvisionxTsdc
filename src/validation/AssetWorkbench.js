import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { FrameLoop } from '../city/FrameLoop.js';
import { ValidationAssets } from './ValidationAssets.js';
import { inspectModel } from './inspectModel.js';

export class AssetWorkbench {
  constructor(container, catalog) {
    this.container = container; this.catalog = catalog; this.abort = new AbortController(); this.version = 0; this.frameTimes = []; this.cpuTimes = []; this.disposed = false;
    this.renderer = new THREE.WebGLRenderer({ antialias: true }); this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace; this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(45, 1, .02, 2000);
    this.scene.background = new THREE.Color('#dddeda');
    this.sky = new THREE.HemisphereLight('#f1f5ff', '#60564c', 2); this.key = new THREE.DirectionalLight('#fff1de', 3); this.key.position.set(-20, 30, 15); this.rim = new THREE.DirectionalLight('#18c8e4', 0); this.rim.position.set(20, 8, -10); this.scene.add(this.sky, this.key, this.rim);
    const generator = new THREE.PMREMGenerator(this.renderer), studio = new RoomEnvironment(); this.environment = generator.fromScene(studio); this.scene.environment = this.environment.texture; this.scene.environmentIntensity = .45; studio.dispose(); generator.dispose();
    this.grid = new THREE.GridHelper(200, 200, '#7d9395', '#b2bdb7'); this.axes = new THREE.AxesHelper(3); this.scene.add(this.grid, this.axes);
    this.assets = new ValidationAssets(this.renderer); container.append(this.renderer.domElement);
    const canvas = this.renderer.domElement; canvas.tabIndex = 0; canvas.setAttribute('aria-label', '3D model inspection'); canvas.setAttribute('aria-describedby', 'orbit-help');
    this.controls = new OrbitControls(this.camera, canvas); this.controls.enableDamping = !matchMedia('(prefers-reduced-motion:reduce)').matches; this.controls.listenToKeyEvents(canvas);
    this.loop = new FrameLoop(t => this.frame(t)); this.observer = new ResizeObserver(() => this.resize()); this.observer.observe(container); this.resize();
    const signal = this.abort.signal;
    document.addEventListener('visibilitychange', () => { this.last = null; if (document.hidden) this.loop.stop(); else this.loop.start(); }, { signal });
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); document.querySelector('#fallback').hidden = false; document.querySelector('#fallback').textContent = 'Graphics context lost. Reload this validation page to retry. The production city is unchanged.'; this.dispose(); }, { signal });
    window.addEventListener('pagehide', () => this.dispose(), { signal });
    this.loop.start();
  }
  async select(id) {
    const asset = this.catalog.find(a => a.id === id); if (!asset || this.disposed) return false;
    const version = ++this.version; document.querySelector('#asset-select').disabled = true; document.querySelector('#load-status').textContent = 'Loading the selected model only…';
    try {
      const entry = await this.assets.load(asset.src); if (this.disposed || version !== this.version) { this.assets.trim(this.active?.asset.src); return false; }
      this.detach(); this.active = { asset, entry }; this.root = entry.gltf.scene; this.root.scale.setScalar(asset.scale); this.scene.add(this.root);
      this.inspection = inspectModel(entry.gltf); this.mixer = new THREE.AnimationMixer(this.root); this.playing = false;
      this.box = new THREE.BoxHelper(this.root, '#c12c51'); this.skeleton = new THREE.SkeletonHelper(this.root); this.scene.add(this.box, this.skeleton);
      this.skeleton.visible = document.querySelector('#bones').checked; this.box.visible = document.querySelector('#bounds').checked;
      const clip = document.querySelector('#clip'); clip.replaceChildren(...entry.gltf.animations.map(c => new Option(`${c.name} · ${c.duration.toFixed(2)}s`, c.name))); if (!clip.length) clip.add(new Option('No animation', ''));
      clip.disabled = !entry.gltf.animations.length; document.querySelector('#play').disabled = clip.disabled; this.syncPlayback();
      document.querySelector('#model-title').textContent = asset.label; document.querySelector('#asset-note').textContent = asset.note;
      const source = document.querySelector('#source'); source.hidden = false; source.href = asset.source; source.textContent = `${asset.license} · original source ↗`;
      document.querySelector('#load-status').textContent = 'Loaded for inspection. Not connected to the production city.';
      document.querySelector('#city-scale').disabled = asset.kind !== 'car'; document.querySelector('#city-scale').checked = false;
      this.facts(); this.fit(); this.assets.trim(asset.src); this.frameTimes = []; this.cpuTimes = []; this.last = null; return true;
    } catch (error) { if (!this.disposed && version === this.version) document.querySelector('#load-status').textContent = `Could not load this candidate: ${error.message}. Select another model to retry.`; return false; }
    finally { if (!this.disposed && version === this.version) document.querySelector('#asset-select').disabled = false; }
  }
  detach() {
    this.mixer?.stopAllAction(); if (this.root) this.mixer?.uncacheRoot(this.root); this.root?.removeFromParent();
    for (const helper of [this.box, this.skeleton]) if (helper) { helper.removeFromParent(); helper.dispose(); }
    this.box = this.skeleton = this.mixer = null;
  }
  facts() {
    const r = this.inspection, car = this.active.asset.kind === 'car', rows = [[car ? 'Source XYZ / stored units' : 'Dimensions / XYZ', r.bounds.size.map(n => n.toFixed(2)).join(' × ') + (car ? '' : ' m')], ['Triangles', r.triangles.toLocaleString()], ['Meshes / materials', `${r.meshes} / ${r.materials}`], ['Skins / joints', `${r.skinnedMeshes} / ${r.joints}`], ['Embedded textures', String(r.images.length)], ['Actual clips', String(r.clips.length)], ['GLB transfer', (this.active.entry.bytes / 1048576).toFixed(2) + ' MiB'], ['Texture estimate', (r.estimatedTextureBytes / 1048576).toFixed(2) + ' MiB'], ['Source licence', this.active.asset.license]];
    if (car && document.querySelector('#city-scale').checked) rows.splice(1, 0, ['Preview XYZ / metres', r.bounds.size.map(n => (n * this.root.scale.x).toFixed(2)).join(' × ') + ' m']);
    const dl = document.querySelector('#facts'); dl.replaceChildren(); for (const [key, value] of rows) { const dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = key; dd.textContent = value; dl.append(dt, dd); }
  }
  scaleCar(enabled) { if (this.active?.asset.kind !== 'car') return; const size = this.inspection.bounds.size; this.root.scale.setScalar(enabled ? 4.2 / Math.max(size[0], size[2]) : this.active.asset.scale); this.facts(); this.fit(); }
  fit() {
    if (!this.root) return; this.root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(this.root, true), center = box.getCenter(new THREE.Vector3()), radius = box.getSize(new THREE.Vector3()).length() / 2;
    this.controls.target.copy(center); const distance = radius / Math.sin(THREE.MathUtils.degToRad(22.5)) * Math.max(1, 1 / this.camera.aspect) * 1.12;
    this.camera.position.copy(center).add(new THREE.Vector3(1, .48, 1.25).normalize().multiplyScalar(distance)); this.controls.maxDistance = distance * 5; this.controls.minDistance = Math.max(.1, radius * .15); this.camera.far = Math.max(500, distance * 8); this.camera.updateProjectionMatrix(); this.controls.update(); this.grid.position.y = box.min.y - .01; this.box?.update();
  }
  setClip(name, playing = this.playing) { this.mixer?.stopAllAction(); const clip = this.active?.entry.gltf.animations.find(c => c.name === name); this.action = clip ? this.mixer.clipAction(clip).play() : null; this.playing = !!clip && playing; if (this.action) { this.action.paused = !this.playing; this.mixer.update(0); } this.syncPlayback(); }
  syncPlayback() { const button = document.querySelector('#play'); button.textContent = this.playing ? 'Pause clip' : 'Play clip'; button.setAttribute('aria-pressed', String(this.playing)); }
  lighting(mode) { const night = mode === 'night'; this.scene.background.set(night ? '#101e32' : '#dddeda'); this.sky.intensity = night ? .9 : 2; this.key.color.set(night ? '#ff8db7' : '#fff1de'); this.key.intensity = night ? 1.8 : 3; this.rim.intensity = night ? 2 : 0; this.scene.environmentIntensity = night ? .2 : .45; }
  resize() { if (this.disposed) return; const w = this.container.clientWidth, h = this.container.clientHeight; this.renderer.setSize(w, h, false); this.camera.aspect = w / Math.max(1, h); this.camera.updateProjectionMatrix(); }
  frame(t) { if (this.disposed) return; const elapsed = this.last === null || this.last === undefined ? 0 : t - this.last; this.last = t; const dt = Math.min(.1, elapsed / 1000); if (this.playing) this.mixer?.update(dt); this.root?.updateMatrixWorld(true); this.controls.update(); if (this.box?.visible && this.playing) this.box.update(); if (elapsed > 0) { this.frameTimes.push(elapsed); if (this.frameTimes.length > 600) this.frameTimes.shift(); } const begin = performance.now(); this.renderer.render(this.scene, this.camera); this.cpuTimes.push(performance.now() - begin); if (this.cpuTimes.length > 600) this.cpuTimes.shift(); if (!this.statsAt || t - this.statsAt > 750) { this.statsAt = t; document.querySelector('#metrics').textContent = JSON.stringify(this.metrics(), null, 2); } }
  metrics() { const p95 = list => [...list].sort((a,b) => a-b)[Math.max(0, Math.ceil(list.length * .95) - 1)] || 0; return { samples: this.frameTimes.length, meanFps: this.frameTimes.length ? 1000 * this.frameTimes.length / this.frameTimes.reduce((a,b) => a+b,0) : 0, p95FrameMs: p95(this.frameTimes), p95RenderSubmitMs: p95(this.cpuTimes), draws: this.renderer.info.render.calls, triangles: this.renderer.info.render.triangles, resources: { ...this.renderer.info.memory }, cachedModels: this.assets.entries.size, pendingFrame: !!this.loop.pending, dpr: this.renderer.getPixelRatio() }; }
  dispose() { if (this.disposed) return; this.disposed = true; this.version++; this.abort.abort(); this.observer.disconnect(); this.loop.dispose(); this.detach(); this.controls.dispose(); this.assets.dispose(); this.grid.geometry.dispose(); this.grid.material.dispose(); this.axes.dispose(); this.environment.dispose(); this.renderer.dispose(); this.renderer.domElement.remove(); }
}
