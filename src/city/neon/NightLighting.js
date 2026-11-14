import * as THREE from 'three';
export class NightLighting {
  constructor(scene, hq) {
    this.scene = scene; scene.background = new THREE.Color('#081525'); scene.fog = new THREE.FogExp2('#10253b', .0047);
    scene.add(new THREE.HemisphereLight('#718fb8', '#17252e', 1.25));
    this.moon = new THREE.DirectionalLight('#a2bcf1', 1.65); this.moon.position.set(-65, 95, -45); this.moon.castShadow = true;
    Object.assign(this.moon.shadow.camera, { left: -125, right: 125, top: 125, bottom: -125, near: 1, far: 320 }); this.moon.shadow.normalBias = .08; this.moon.shadow.bias = -.00012; scene.add(this.moon);
    this.spots = [];
    const add = (color, intensity, position, target, angle, range) => {
      const light = new THREE.SpotLight(color, intensity, range, angle, .7, 2); light.position.copy(position); light.target.position.copy(target); scene.add(light, light.target); this.spots.push(light); return light;
    };
    const p = (x,y,z) => new THREE.Vector3(hq.x+x,y,hq.z+z);
    this.cyan = add('#39d9ef', 720, p(8,8,-14), p(6,7,-4), .8, 38);
    this.magenta = add('#f16aaf', 580, p(-13,12,-12), p(-8,10,-2), .75, 36);
    this.entrance = add('#ffc66d', 130, p(0,4.8,-10), p(0,0,-15), .85, 24);
    this.cyan.shadow.normalBias = .045; this.cyan.shadow.bias = -.00015; this.cyan.shadow.camera.near = .5; this.cyan.shadow.camera.far = 40;
  }
  setQuality(quality) {
    const enabled = quality.level === 'high' && quality.shadowSize > 0;
    if (this.cyan.castShadow !== enabled) { this.cyan.castShadow = enabled; this.scene.traverse(o => { for (const m of [].concat(o.material || [])) m.needsUpdate = true; }); }
    if (enabled) this.cyan.shadow.mapSize.set(1024, 1024);
    else if (this.cyan.shadow.map) { this.cyan.shadow.map.dispose(); this.cyan.shadow.map = null; }
  }
  update(time, reduced) { this.magenta.intensity = reduced ? 580 : 580 + Math.sin(time * .7) * 12; }
}
