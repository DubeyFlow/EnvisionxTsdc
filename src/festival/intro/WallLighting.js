import * as THREE from 'three';
import {lampLevel} from './CinematicTimeline.js';

export class WallLighting {
  constructor(scene, security, mobile) {
    const {light, beam} = security;
    this.light = light;
    this.beam = beam;
    light.position.set(.1, 4.62, 1.18);
    light.target.position.set(-.1, 1.64, .1);
    light.angle = .83;
    light.penumbra = .66;
    light.distance = 12;
    light.shadow.camera.far = 13;
    light.shadow.mapSize.setScalar(mobile ? 512 : 1024);
    const length = light.position.distanceTo(light.target.position);
    beam.position.copy(light.position).lerp(light.target.position, .5);
    beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), light.position.clone().sub(light.target.position).normalize());
    const width = Math.tan(light.angle) * length;
    beam.scale.set(width, length, width);
    beam.renderOrder = 1;

    const housing = new THREE.Mesh(new THREE.BoxGeometry(1.45, .24, .5),
      new THREE.MeshStandardMaterial({color: '#273145', metalness: .55, roughness: .46}));
    housing.position.set(.1, 4.75, 1.16);
    housing.castShadow = true;
    scene.add(housing);
    for (const x of [-.48, .68]) {
      const bracket = new THREE.Mesh(new THREE.BoxGeometry(.085, .17, 1.2), housing.material);
      bracket.position.set(x, 4.77, .56);
      scene.add(bracket);
    }
    this.panel = new THREE.Mesh(new THREE.BoxGeometry(1.28, .04, .33),
      new THREE.MeshStandardMaterial({color: '#4f5360', emissive: '#ffe5b0'}));
    this.panel.position.set(.1, 4.61, 1.16);
    scene.add(this.panel);
  }
  update(state, time) {
    const level = lampLevel(state, time);
    this.light.intensity = level * 132;
    this.light.castShadow = level > .06;
    this.beam.visible = level > .03;
    this.beam.material.uniforms.strength.value = level * .031;
    this.panel.material.emissiveIntensity = level * 2.4;
    return level;
  }
}
