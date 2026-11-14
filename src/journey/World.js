import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Building } from './Building.js';
import { Campus } from './Campus.js';
import { People } from './People.js';

const HORIZON = new THREE.Color('#c98d6c');

/** Renderer + the dusk site: sky, clouds, plinth, trees, walking people and the building. */
export class World {
  constructor(container, spec, campusSpec = {}, event = {}) {
    const probe = document.createElement('canvas');
    if (!(probe.getContext('webgl2') || probe.getContext('webgl'))) throw new Error('WEBGL_UNAVAILABLE');

    this.isTouch = matchMedia('(pointer: coarse)').matches;
    const r = (this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }));
    r.setPixelRatio(Math.min(devicePixelRatio, this.isTouch ? 1.5 : 1.75));
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.05;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(r.domElement);
    this.container = container;

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(HORIZON, 0.0042);
    const pmrem = new THREE.PMREMGenerator(r);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.35;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(38, 1, 0.3, 1500);
    this.camera.position.set(0, 160, 40);

    this.#sky();
    this.#lights();
    this.#site(spec);
    this.campus = new Campus(campusSpec);
    this.scene.add(this.campus.group);
    this.cloudAmount = 1;
    this.building = new Building(spec);
    this.scene.add(this.building.group);
    this.people = new People({ spec, campusSpec, event, isTouch: this.isTouch });
    this.scene.add(this.people.group);
    this.#clouds();

    this.clock = new THREE.Clock();
    this.time = 0;
    this.perf = { t: 0, n: 0, level: 0 };
    this.onFrame = null;
    this.#resize();
    new ResizeObserver(() => this.#resize()).observe(container);
    r.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.onContextLost?.(); });
    r.setAnimationLoop(() => this.#tick());
  }

  #sky() {
    const geo = new THREE.SphereGeometry(900, 32, 16);
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: {
        top: { value: new THREE.Color('#141c2b') },
        mid: { value: new THREE.Color('#46506a') },
        horizon: { value: HORIZON },
        glow: { value: new THREE.Color('#ffb36b') },
        sunDir: { value: new THREE.Vector3(0.75, 0.18, -0.64).normalize() },
      },
      vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `uniform vec3 top, mid, horizon, glow, sunDir; varying vec3 vDir;
        void main(){
          float h = vDir.y;
          vec3 c = mix(horizon, mid, smoothstep(-0.02, 0.22, h));
          c = mix(c, top, smoothstep(0.22, 0.75, h));
          float s = pow(max(dot(vDir, sunDir), 0.0), 18.0);
          c += glow * s * 0.9 + glow * pow(max(dot(vDir, sunDir), 0.0), 3.0) * 0.18 * (1.0 - smoothstep(0.0, 0.4, h));
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.scene.add(new THREE.Mesh(geo, mat));
  }

  #lights() {
    this.scene.add(new THREE.HemisphereLight('#7d8db0', '#3b2f27', 0.75));
    const sun = (this.sun = new THREE.DirectionalLight('#ffc48a', 2.6));
    sun.position.set(90, 40, -75);
    sun.castShadow = true;
    const s = this.isTouch ? 1024 : 2048;
    sun.shadow.mapSize.set(s, s);
    Object.assign(sun.shadow.camera, { left: -75, right: 75, top: 75, bottom: -75, near: 1, far: 320 });
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.04;
    this.scene.add(sun);
  }

  #site(spec) {
    const W = spec.footprint.width + 48, D = spec.footprint.depth + 60;
    this.siteW = W; this.siteD = D;

    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(700, 64).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: '#3b332d', roughness: 1 })
    );
    ground.position.y = -0.62;
    ground.receiveShadow = true;
    this.scene.add(ground);

    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(W, 0.6, D),
      new THREE.MeshStandardMaterial({ map: brickTexture(W, D), roughness: 0.95 })
    );
    plinth.position.set(0, -0.3, 8); // deeper on the entrance side: the brick plaza
    plinth.receiveShadow = true;
    this.scene.add(plinth);

    // Trees around the plinth edge: site dressing, not a claim about the real campus.
    const trees = [];
    const ring = (n, inset) => {
      for (let i = 0; i < n; i++) {
        const t = i / n;
        const per = 2 * (W + D);
        let d = t * per, x, z;
        if (d < W) { x = -W / 2 + d; z = -D / 2 + 8 + inset; }
        else if ((d -= W) < D) { x = W / 2 - inset; z = -D / 2 + 8 + d; }
        else if ((d -= D) < W) { x = W / 2 - d; z = D / 2 + 8 - inset; }
        else { d -= W; x = -W / 2 + inset; z = D / 2 + 8 - d; }
        trees.push([x, z, 0.8 + Math.random() * 0.5]);
      }
    };
    ring(34, 3);
    const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.26, 2.4, 6), new THREE.MeshStandardMaterial({ color: '#4a3a2c' }), trees.length);
    const crown = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.9, 1), new THREE.MeshStandardMaterial({ color: '#5f7752', roughness: 0.9, flatShading: true }), trees.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3();
    trees.forEach(([x, z, s], i) => {
      trunk.setMatrixAt(i, m.compose(p.set(x, 1.2 * s, z), q.identity(), sc.setScalar(s)));
      crown.setMatrixAt(i, m.compose(p.set(x, 3.4 * s, z), q.setFromEuler(new THREE.Euler(0, i, 0)), sc.set(s, s * 1.15, s)));
      crown.setColorAt(i, new THREE.Color().setHSL(0.27 + Math.random() * 0.06, 0.25, 0.32 + Math.random() * 0.08));
    });
    trunk.castShadow = crown.castShadow = true;
    this.scene.add(trunk, crown);
  }

  #clouds() {
    const tex = cloudTexture();
    this.clouds = new THREE.Group();
    const n = this.isTouch ? 40 : 70;
    for (let i = 0; i < n; i++) {
      const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, color: new THREE.Color().setHSL(0.06, 0.35, 0.78 + Math.random() * 0.12), opacity: 0.85 });
      const s = new THREE.Sprite(mat);
      const a = Math.random() * Math.PI * 2, rad = 25 + Math.random() * 170;
      s.position.set(Math.cos(a) * rad, 78 + Math.random() * 40, Math.sin(a) * rad);
      const k = 40 + Math.random() * 55;
      s.scale.set(k, k * 0.6, 1);
      s.material.rotation = Math.random() * Math.PI;
      s.userData.drift = 0.6 + Math.random() * 1.2;
      this.clouds.add(s);
    }
    this.scene.add(this.clouds);
  }

  #updateClouds(dt) {
    const camY = this.camera.position.y;
    // Clouds thin out once you're below them so they never block the campus.
    const fade = THREE.MathUtils.clamp((camY - 58) / 30, 0, 1) * this.cloudAmount;
    for (const c of this.clouds.children) {
      c.position.x += c.userData.drift * dt;
      if (c.position.x > 200) c.position.x = -200;
      // Thin out sprites right at the lens so passing through never whites out the frame.
      const near = THREE.MathUtils.smoothstep(c.position.distanceTo(this.camera.position), 18, 70);
      c.material.opacity = 0.85 * fade * near;
    }
    this.clouds.visible = fade > 0.01;
  }

  /** Aerial views need thinner fog and no clouds between the lens and the campus. */
  setAtmosphere(fog, clouds) {
    this.scene.fog.density = fog;
    this.cloudAmount = clouds;
  }

  #adapt(dt) {
    const p = this.perf;
    if (p.level >= 2 || dt <= 0 || dt > 2) return;
    p.t += dt; p.n++;
    if (p.t < 1.5) return;
    const ms = (p.t / p.n) * 1000;
    p.t = 0; p.n = 0;
    if (ms < 45) return;
    p.level++;
    if (p.level === 1) { this.renderer.setPixelRatio(1); this.#resize(); }
    else {
      this.renderer.shadowMap.enabled = false;
      this.scene.traverse((o) => { if (o.material) [].concat(o.material).forEach((mm) => (mm.needsUpdate = true)); });
    }
    console.info(`[ENVISION] Slow frames (${ms.toFixed(0)} ms) — quality level ${p.level}.`);
  }

  #resize() {
    const w = this.container.clientWidth || innerWidth, h = this.container.clientHeight || innerHeight;
    this.camera.aspect = w / h;
    // Portrait screens: widen the lens a little so the building still fits.
    this.camera.fov = w < h ? 52 : 38;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  #tick() {
    const dt = Math.min(this.clock.getDelta(), 0.1);
    if (this.paused) return; // an opaque overlay (the opening) is covering the canvas
    this.time += dt;
    this.#adapt(dt);
    this.onFrame?.(dt, this.time);
    this.building.update(dt, this.time);
    this.campus.update(dt, this.time, this.camera.position);
    this.people.update(dt, this.time, this.camera.position);
    this.#updateClouds(dt);
    this.renderer.render(this.scene, this.camera);
  }
}

/** Tan brick herringbone, like the plaza in the reference axonometric. */
function brickTexture(W, D) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#b89a7c';
  g.fillRect(0, 0, 256, 256);
  const bw = 32, bh = 16;
  for (let y = -256; y < 512; y += bh) {
    for (let x = -256; x < 512; x += bw) {
      g.save();
      g.translate(x + (y / bh) * bh, y);
      g.rotate(((((x + y) / bh) | 0) % 2) * Math.PI / 2);
      const l = 62 + Math.random() * 10;
      g.fillStyle = `hsl(${24 + Math.random() * 8}, ${26 + Math.random() * 10}%, ${l}%)`;
      g.fillRect(1, 1, bw - 2, bh - 2);
      g.restore();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(W / 4, D / 4); // 4 m per tile, bricks ~0.5 m
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function cloudTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  for (let i = 0; i < 18; i++) {
    const x = 60 + Math.random() * 136, y = 90 + Math.random() * 76, r = 30 + Math.random() * 60;
    const grd = g.createRadialGradient(x, y, 0, x, y, r);
    grd.addColorStop(0, 'rgba(255,255,255,0.55)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 256, 256);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
