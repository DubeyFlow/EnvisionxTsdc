import * as THREE from 'three';
export class NightLighting {
  constructor(scene, hq) {
    this.scene = scene; scene.background = new THREE.Color('#111e32'); scene.fog = new THREE.FogExp2('#182e44', .0038);
    scene.add(new THREE.HemisphereLight('#bdc9df', '#455567', 2.2),new THREE.AmbientLight('#b0bfdb',.35));
    this.moon = new THREE.DirectionalLight('#a2bcf1', 2.0); this.moon.position.set(-65, 95, -45); this.moon.castShadow = true;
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
  update(time, reduced, camera, landmarks) {
    this.magenta.intensity = reduced ? 580 : 580 + Math.sin(time * .7) * 12;
    if(!camera||!landmarks)return;
    let nearest=null,distance=Infinity;for(const root of landmarks.values()){const d=root.position.distanceToSquared(camera.position);if(d<distance){distance=d;nearest=root;}}
    if(!nearest||nearest===this.nearest)return;this.nearest=nearest;nearest.updateMatrixWorld(true);
    const side=['E','W'].includes(nearest.userData.front),f=(nearest.userData.depth||22)/2-2;
    const local=(x,y,z)=>new THREE.Vector3(x,y,z).applyMatrix4(nearest.matrixWorld);
    for(const [light,p,t]of[[this.cyan,[8,8,f+4],[5,7,f-5]],[this.magenta,[-10,12,f+3],[-7,9,f-4]],[this.entrance,[0,4.8,f+.5],[0,0,f+5]]]){light.position.copy(local(...p));light.target.position.copy(local(...t));light.target.updateMatrixWorld();}
  }
}
