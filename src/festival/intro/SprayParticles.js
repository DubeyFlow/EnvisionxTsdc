import * as THREE from 'three';

export class SprayParticles {
  constructor(scene, mobile) {
    this.count = mobile ? 80 : 144;
    this.positions = new Float32Array(this.count * 3);
    this.alphas = new Float32Array(this.count);
    this.colors = new Float32Array(this.count * 3);
    this.pool = Array.from({length: this.count}, () => ({
      from: new THREE.Vector3(), to: new THREE.Vector3(), color: new THREE.Color(), age: 1, life: .2,
    }));
    this.index = 0;
    this.carry = 0;
    const geometry = new THREE.BufferGeometry();
    for (const [key, array, size] of [['position', this.positions, 3], ['alpha', this.alphas, 1], ['paintColor', this.colors, 3]]) {
      geometry.setAttribute(key, new THREE.BufferAttribute(array, size).setUsage(THREE.DynamicDrawUsage));
    }
    const material = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      vertexShader: 'attribute float alpha; attribute vec3 paintColor; varying float vAlpha; varying vec3 vColor; void main(){ vAlpha=alpha; vColor=paintColor; vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; gl_PointSize=clamp(28./max(.5,-p.z),2.,10.); }',
      fragmentShader: 'varying float vAlpha; varying vec3 vColor; void main(){float edge=1.-smoothstep(.08,.5,length(gl_PointCoord-.5)); gl_FragColor=vec4(vColor,vAlpha*edge); #include <colorspace_fragment>\n}'.replace('; #include', ';\n#include'),
    });
    this.mesh = new THREE.Points(geometry, material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 4;
    scene.add(this.mesh);
  }
  update(dt, spray, origin, target, settings) {
    this.carry = spray ? this.carry + dt * (100 + settings.density * 106) : 0;
    while (this.carry >= 1) {
      this.carry--;
      const p = this.pool[this.index++ % this.count];
      p.from.copy(origin);
      p.to.copy(target);
      p.to.x += (Math.random() - .5) * settings.size * 1.5;
      p.to.y += (Math.random() - .5) * settings.size * 1.5;
      p.age = 0;
      p.life = .16 + Math.random() * .12;
      p.color.set(settings.color);
    }
    const attributes = this.mesh.geometry.attributes;
    this.pool.forEach((p, i) => {
      p.age += dt;
      const t = p.age / p.life;
      this.alphas[i] = t < 1 ? (1 - t) * .47 : 0;
      if (t >= 1) return;
      attributes.position.setXYZ(i, p.from.x + (p.to.x - p.from.x) * t,
        p.from.y + (p.to.y - p.from.y) * t, p.from.z + (p.to.z - p.from.z) * t);
      attributes.paintColor.setXYZ(i, p.color.r, p.color.g, p.color.b);
    });
    this.mesh.visible = this.alphas.some(a => a > 0);
    if (this.mesh.visible) for (const a of Object.values(attributes)) a.needsUpdate = true;
  }
}
