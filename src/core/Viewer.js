import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { gsap } from 'gsap';
import { disposeObject } from './AssetManager.js';

/**
 * Coordinate + scale convention for every GLB in ENVISION:
 *   - 1 unit = 1 metre, Y-up (glTF standard), authored at real-world scale.
 *   - On load, a room is re-centred so its footprint centre sits at the origin
 *     and its lowest point sits on y = 0. Models are NEVER rescaled to "fit";
 *     their measured size is reported so wrong units are caught, not hidden.
 */
const BG = new THREE.Color('#ece8e1');
const ISO_DIR = new THREE.Vector3(1, 0.95, 1.25).normalize();

export class Viewer {
  constructor(container) {
    this.container = container;
    this.isTouch = matchMedia('(pointer: coarse)').matches;

    this.renderer = createRenderer(); // throws if WebGL unavailable
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.isTouch ? 1.5 : 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = BG;
    this.scene.fog = new THREE.Fog(BG, 60, 200);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.55;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(40, 1, 0.05, 500);
    this.camera.position.set(20, 18, 24);

    this.#setupLights();
    this.#setupGround();
    this.#setupControls();

    this.content = null;          // current room root
    this.bounds = new THREE.Box3();
    this.home = null;             // { position, target }
    this.clock = new THREE.Clock();

    this.#onResize();
    this.resizeObserver = new ResizeObserver(() => this.#onResize());
    this.resizeObserver.observe(container);

    const canvas = this.renderer.domElement;
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.onContextLost?.();
    });
    canvas.addEventListener('webglcontextrestored', () => this.onContextRestored?.());

    this.renderer.setAnimationLoop(() => this.#tick());
  }

  #setupLights() {
    this.hemi = new THREE.HemisphereLight('#fff6ea', '#b9b2a6', 0.9);
    this.scene.add(this.hemi);

    this.sun = new THREE.DirectionalLight('#fff1dc', 2.2);
    this.sun.castShadow = true;
    const size = this.isTouch ? 1024 : 2048;
    this.sun.shadow.mapSize.set(size, size);
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.02;
    this.sun.shadow.radius = 3;
    this.scene.add(this.sun, this.sun.target);
  }

  #setupGround() {
    const geo = new THREE.CircleGeometry(1, 96);
    geo.rotateX(-Math.PI / 2);
    this.ground = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({ color: '#e4dfd6', roughness: 1, metalness: 0 })
    );
    this.ground.receiveShadow = true;
    this.ground.position.y = -0.005;
    this.ground.name = '__ground';
    this.scene.add(this.ground);
  }

  #setupControls() {
    const c = new OrbitControls(this.camera, this.renderer.domElement);
    c.enableDamping = true;
    c.dampingFactor = 0.08;
    c.rotateSpeed = 0.7;
    c.zoomSpeed = 0.9;
    c.panSpeed = 0.8;
    c.screenSpacePanning = false;          // pan across the floor plane, not up into the sky
    c.maxPolarAngle = Math.PI * 0.47;      // never dip below the floor
    c.minPolarAngle = 0.08;
    c.mouseButtons = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN };
    c.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
    c.addEventListener('start', () => { this.atHome = false; });
    this.controls = c;
  }

  /** Replace the displayed room. Disposes the previous one unless it is cached by the AssetManager. */
  setContent(object, { disposePrevious = false } = {}) {
    if (this.content) {
      this.scene.remove(this.content);
      if (disposePrevious) disposeObject(this.content);
    }

    const root = new THREE.Group();
    root.name = 'room-root';
    root.add(object);

    // Normalise origin: footprint centre at (0,0), floor at y=0.
    const box = new THREE.Box3().setFromObject(object);
    if (box.isEmpty()) throw new Error('Model contains no visible geometry.');
    const center = box.getCenter(new THREE.Vector3());
    object.position.x -= center.x;
    object.position.z -= center.z;
    object.position.y -= box.min.y;

    object.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) if (m && 'envMapIntensity' in m) m.needsUpdate = true;
      }
    });

    this.scene.add(root);
    this.content = root;
    this.bounds.setFromObject(root);
    this.#fitEnvironmentToBounds();
    return this.measure();
  }

  /** Real-world size of the current content in metres. */
  measure() {
    const s = this.bounds.getSize(new THREE.Vector3());
    return { width: s.x, depth: s.z, height: s.y };
  }

  #fitEnvironmentToBounds() {
    const sphere = this.bounds.getBoundingSphere(new THREE.Sphere());
    const r = Math.max(sphere.radius, 1);
    this.radius = r;

    this.ground.scale.setScalar(r * 6);

    // Sun from the iso direction, slightly rotated, shadow frustum hugging the room.
    this.sun.position.set(r * 1.4, r * 2.2, r * 0.9);
    this.sun.target.position.set(0, 0, 0);
    const cam = this.sun.shadow.camera;
    cam.left = -r * 1.2; cam.right = r * 1.2; cam.top = r * 1.2; cam.bottom = -r * 1.2;
    cam.near = 0.1; cam.far = r * 6;
    cam.updateProjectionMatrix();

    const fitDist = this.#fitDistance(r);
    this.camera.near = Math.max(0.02, r * 0.002);
    this.camera.far = fitDist * 8;
    this.camera.updateProjectionMatrix();

    this.scene.fog.near = fitDist * 1.6;
    this.scene.fog.far = fitDist * 4.5;

    this.controls.minDistance = Math.max(0.6, r * 0.06);
    this.controls.maxDistance = fitDist * 2.2;

    const target = new THREE.Vector3(0, Math.min(this.bounds.max.y * 0.25, 1.2), 0);
    this.home = { position: target.clone().addScaledVector(ISO_DIR, fitDist), target };
  }

  #fitDistance(r) {
    const vFov = THREE.MathUtils.degToRad(this.camera.fov);
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * this.camera.aspect);
    const fov = Math.min(vFov, hFov);
    // Portrait screens get extra margin so the room's corners aren't clipped.
    return (r / Math.sin(fov / 2)) * (this.camera.aspect < 1 ? 1.08 : 0.92);
  }

  /** Smoothly frame the content from the isometric home angle. */
  frame({ duration = 1.4, from = null } = {}) {
    if (!this.home) return;
    this.atHome = true;
    if (from) this.camera.position.copy(from);
    gsap.killTweensOf(this.camera.position);
    gsap.killTweensOf(this.controls.target);
    if (duration === 0) {
      this.camera.position.copy(this.home.position);
      this.controls.target.copy(this.home.target);
      this.controls.update();
      return;
    }
    const ease = 'power3.inOut';
    gsap.to(this.camera.position, { ...xyz(this.home.position), duration, ease });
    gsap.to(this.controls.target, { ...xyz(this.home.target), duration, ease });
  }

  /** A starting pose further out, used for the entry flight-in. */
  introPose() {
    if (!this.home) return null;
    return this.home.target.clone().addScaledVector(
      new THREE.Vector3(ISO_DIR.x * 0.6, ISO_DIR.y * 1.6, ISO_DIR.z * 0.6).normalize(),
      this.#fitDistance(this.radius) * 1.9
    );
  }

  #clampTarget() {
    if (this.bounds.isEmpty()) return;
    const t = this.controls.target;
    const pad = this.radius * 0.15;
    t.x = THREE.MathUtils.clamp(t.x, this.bounds.min.x - pad, this.bounds.max.x + pad);
    t.z = THREE.MathUtils.clamp(t.z, this.bounds.min.z - pad, this.bounds.max.z + pad);
    t.y = THREE.MathUtils.clamp(t.y, 0, Math.max(this.bounds.max.y, 0.5));
  }

  #onResize() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    if (this.radius) {
      const d = this.#fitDistance(this.radius);
      this.controls.maxDistance = d * 2.2;
      this.home.position.copy(this.home.target).addScaledVector(ISO_DIR, d);
      // Keep the room framed after rotation/resize unless the visitor has taken over the camera.
      if (this.atHome) this.frame({ duration: 0.6 });
    }
  }

  /**
   * Adaptive quality: if frames stay slow (> 45 ms avg over ~1.5 s), step down once per
   * level — first pixel ratio, then shadows. Never steps back up mid-session.
   */
  #adapt(dt) {
    this.perf ??= { t: 0, n: 0, level: 0 };
    const p = this.perf;
    if (p.level >= 2 || dt <= 0 || dt > 2) return;
    p.t += dt; p.n++;
    if (p.t < 1.5) return;
    const avgMs = (p.t / p.n) * 1000;
    p.t = 0; p.n = 0;
    if (avgMs < 45) return;
    p.level++;
    if (p.level === 1) {
      this.renderer.setPixelRatio(1);
      this.#onResize();
    } else {
      this.renderer.shadowMap.enabled = false;
      this.scene.traverse((o) => { if (o.material) [].concat(o.material).forEach((m) => (m.needsUpdate = true)); });
    }
    this.onQualityChange?.(p.level, avgMs);
  }

  #tick() {
    const dt = this.clock.getDelta();
    this.#adapt(dt);
    this.controls.update(dt);
    this.#clampTarget();
    // Hard floor: the camera must never go under the room, whatever pan/zoom does.
    if (this.camera.position.y < 0.3) this.camera.position.y = 0.3;
    this.onFrame?.(dt);
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.renderer.setAnimationLoop(null);
    this.resizeObserver.disconnect();
    this.controls.dispose();
    if (this.content) disposeObject(this.content);
    this.renderer.dispose();
  }
}

function xyz(v) { return { x: v.x, y: v.y, z: v.z }; }

function createRenderer() {
  const probe = document.createElement('canvas');
  const gl = probe.getContext('webgl2') || probe.getContext('webgl');
  if (!gl) throw new Error('WEBGL_UNAVAILABLE');
  return new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
}
