import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {buildChamber} from './Chamber.js';
import {loadReceivers} from './Receivers.js';
import {chamberCamera} from './Camera.js';
import {PREVIEW_CUE, GRAB_CONTACT, GRAB_END} from './CameraTiming.js';
import {BroadcastController} from './BroadcastController.js';
import {createStranger} from './Stranger.js';
import {GrabSequenceController} from './GrabSequenceController.js';
import {random} from './Surfaces.js';
import {styleSignalverse} from '../../../../signalverse/ArtDirection.js';
import {makeAnomalies} from './SignalAccents.js';
import {impactAt} from './ImpactPlate.js';

function chamberLights(scene, low) {
  const ambient = new THREE.HemisphereLight(0xd7d9ce, 0x5c5550, .72);
  scene.add(ambient);
  const practicals = [[ambient, .72]];
  const point = (color, power, range, x, y, z) => {
    const light = new THREE.PointLight(color, power, range, 2);
    light.position.set(x, y, z);
    scene.add(light);
    return light;
  };
  const spot = (color, power, range, angle, position, target) => {
    const light = new THREE.SpotLight(color, power, range, angle, .66, 2);
    light.position.set(...position);
    light.target.position.set(...target);
    scene.add(light, light.target);
    practicals.push([light, power]);
    return light;
  };
  const key = spot(0xffead0, 123, 15, .89, [-2.76, 4.60, -.85], [-.71, .15, -3.36]);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(low ? 768 : 1536);
  key.shadow.normalBias = .028;
  key.shadow.bias = -.0003;
  key.shadow.camera.near = .22;
  key.shadow.camera.far = 14;
  key.shadow.radius = 3;
  spot(0xf0e9da, 118, 14, .79, [2.87, 4.69, 2.4], [.4, .37, -.6]);
  spot(0xd5d7cd, 51, 16, .84, [-.48, 4.3, 6.46], [-.9, 1.9, -4.8]);
  spot(0xbb3121, 91, 11, .74, [4.63, 3.22, -5.30], [3.2, 1.17, -3.53]);
  const spill = [
    [point(0xb9412b, 0, 5.2, 4.74, 2.92, -4.67), 68],
    [point(0xeccfa1, 0, 7.2, -3.50, 2.63, -2.71), 67],
    [point(0xdfddd1, 0, 6.0, 3.01, 2.39, -3.03), 45],
    [point(0x9e3021, 0, 5, -5.23, 1.98, -.30), 56],
    [point(0xffe9c5, 0, 8, .18, 1.79, -3.29), 37, true],
  ];
  return {practicals, spill};
}

function createDust() {
  const rng = random(1016);
  const position = new Float32Array(102 * 3);
  for (let i = 0; i < position.length; i += 3) {
    position[i] = (rng() - .5) * 10.2;
    position[i + 1] = .7 + rng() * 4.0;
    position[i + 2] = -5 + rng() * 10.2;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: {clock: {value: 0}, pixelScale: {value: 1}},
    vertexShader: `
      uniform float clock, pixelScale;
      varying float density;
      void main() {
        vec3 p = position + vec3(.05 * sin(clock * .23 + position.z), .025 * sin(clock * .31 + position.x), .036 * cos(clock * .28 + position.y));
        float beam = exp(-distance(p, vec3(-1.8, 3.1, -1.25)) * .54);
        vec4 projected = modelViewMatrix * vec4(p, 1.);
        gl_Position = projectionMatrix * projected;
        gl_PointSize = clamp(13.0 / max(-projected.z, .25), .7, 2.4) * pixelScale;
        density = beam * .11 * smoothstep(.35, 1.2, -projected.z);
      }`,
    fragmentShader: `
      varying float density;
      void main() {
        gl_FragColor = vec4(.44,.66,.90, (1.0 - smoothstep(.0, .5, distance(gl_PointCoord, vec2(.5)))) * density);
        #include <colorspace_fragment>
      }`,
  });
  return new THREE.Points(geometry, material);
}

function disposeResources(scene) {
  const resources = new Set();
  const images = new Set();
  scene.traverse(node => {
    if (node.geometry) resources.add(node.geometry);
    if (node.isSkinnedMesh) resources.add(node.skeleton);
    if (node.isLight && node.shadow) node.shadow.dispose();
    if (node.isInstancedMesh) node.dispose();
    if (!node.material) return;
    for (const material of [node.material].flat()) {
      resources.add(material);
      for (const value of Object.values(material)) if (value?.isTexture) resources.add(value);
      for (const uniform of Object.values(material.uniforms ?? {})) {
        if (uniform.value?.isTexture) resources.add(uniform.value);
      }
    }
  });
  for (const resource of resources) {
    if (resource.isTexture && resource.image?.close) images.add(resource.image);
    resource.dispose();
  }
  for (const image of images) image.close();
  scene.clear();
}

export async function createBroadcast(stage, {signal, low, quality, onLoss, previewSequence = true, art = 'signalverse'}) {
  const budget=quality??(low?'medium':'high');
  low=budget!=='high';
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', {antialias: !low, powerPreference: 'high-performance', alpha: false});
  if (!context) throw new Error('The interactive cinematic requires WebGL 2.');
  const renderer = new THREE.WebGLRenderer({canvas, context, antialias: !low, alpha: false});
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#26221e');
  scene.fog = new THREE.FogExp2('#211f1c', .067);
  renderer.setClearColor(scene.background);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  renderer.localClippingEnabled = true;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.info.autoReset = false;
  const camera = new THREE.PerspectiveCamera(45, 1, .12, 32);
  canvas.setAttribute('aria-hidden', 'true');
  canvas.addEventListener('webglcontextlost', onLoss, {signal});
  let composer, bloom, output, disposed = false, receivers, dust, chamber, lights, broadcast, spillUpdates, stranger, grab, dpr;
  let lightArt;
  let accents,quiet=false;
  const impact={value:0};
  const anchor=new THREE.Vector3();
  let lastShadow = -Infinity;
  let throttled = false;
  function resize(reduce = false) {
    if (reduce && throttled) return;
    throttled ||= reduce;
    const width = Math.max(1, stage.clientWidth), height = Math.max(1, stage.clientHeight);
    dpr = Math.min(devicePixelRatio || 1, throttled||budget==='low' ? .85 : low ? 1.15 : 1.5);
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    if (composer) {
      bloom.enabled = !throttled&&!quiet;
      composer.setPixelRatio(dpr);
      composer.setSize(width, height);
    }
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    stranger?.setCastShadow(!low && !throttled);
    if(grab){
      grab.signal.hand.castShadow=!low&&!throttled;
      grab.signal.arm.castShadow=!low&&!throttled;
    }
    renderer.shadowMap.needsUpdate = true;
    if (dust) dust.material.uniforms.pixelScale.value = dpr;
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    stranger?.dispose();
    disposeResources(scene);
    bloom?.dispose();
    output?.dispose();
    composer?.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  }
  try {
    const font = document.fonts.load('48px EnvisionDisplay').catch(() => {});
    chamber = buildChamber(scene);
    lights = chamberLights(scene, low);
    dust = createDust();
    scene.add(dust);
    const [tvResult, actorResult] = await Promise.allSettled([
      loadReceivers(scene, chamber.sets, signal, {low, font}),
      previewSequence ? createStranger(scene, signal, chamber.contact) : null,
    ]);
    if (actorResult.status === 'fulfilled') stranger = actorResult.value;
    for (const result of [tvResult, actorResult]) if (result.status === 'rejected') throw result.reason;
    receivers = tvResult.value;
    if (signal.aborted) throw signal.reason;
    broadcast = new BroadcastController(receivers.displays);
    spillUpdates = lights.spill.map(args => broadcast.linkSpill(...args));
    if (stranger) grab = new GrabSequenceController(scene, stranger, broadcast.main.mesh, impact);
    if (art !== 'original') lightArt = styleSignalverse({broadcast, stranger}, {complete: art !== 'proof', impact});
    if(grab&&art==='signalverse'&&budget!=='low') accents=makeAnomalies(scene,grab);
    if (!low) {
      composer = new EffectComposer(renderer);
      bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), .23, .44, .78);
      output = new OutputPass();
      composer.addPass(new RenderPass(scene, camera));
      composer.addPass(bloom);
      composer.addPass(output);
    }
    stage.append(canvas);
    resize();
    renderer.shadowMap.needsUpdate = true;
  } catch (error) {
    dispose();
    throw error;
  }
  function frame(time) {
    impact.value=art==='signalverse'&&!quiet ? impactAt(time)*.94 : 0;
    const actor = time <= GRAB_END ? stranger?.pose(time, time >= GRAB_CONTACT, art==='signalverse'&&!quiet) : undefined;
    grab?.frame(time);
    const shot = grab?.camera(camera, time, camera.aspect) ?? chamberCamera(camera, time, camera.aspect, actor);
    camera.updateMatrixWorld();
    grab?.signal.attachment.getWorldPosition(anchor).project(camera);
    accents?.(time,quiet);
    if (stranger && (time < lastShadow || (stranger.root.visible && !low && !throttled && time - lastShadow > .075))) {
      renderer.shadowMap.needsUpdate = true;
      lastShadow = time;
    }
    if (previewSequence && time >= PREVIEW_CUE && broadcast.sequenceStart === Infinity) broadcast.beginSequence(PREVIEW_CUE);
    if (previewSequence && time < PREVIEW_CUE && broadcast.sequenceStart !== Infinity) broadcast.reset();
    broadcast.update(time);
    for (const update of spillUpdates) update();
    lights.spill.at(-1)[0].intensity *= 1 + (grab?.pulse ?? 0);
    for (const [light, base] of lights.practicals) light.intensity = base * broadcast.roomPower;
    chamber.pilot.emissiveIntensity = 2.1 * broadcast.roomPower;
    chamber.practical.emissiveIntensity = 3.1 * broadcast.roomPower;
    const signalFound=broadcast.main.state===6;
    lightArt?.(broadcast.roomPower,signalFound?.9:(grab?.pulse??0)*.6);
    dust.material.uniforms.clock.value = time;
    renderer.info.reset();
    if (composer && !throttled) composer.render();
    else renderer.render(scene, camera);
    return shot;
  }
  function setQuiet(value){
    quiet=value;
    if(bloom)bloom.enabled=!value&&!throttled;
    for(const screen of broadcast.screens.values())screen.material.uniforms.quiet.value=Number(value);
  }
  return {frame, resize, dispose, setQuiet, anchor, canvas, broadcast, stranger, grab, count: receivers.count, info: renderer.info, get dpr() { return dpr; }};
}
