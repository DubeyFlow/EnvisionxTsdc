import * as THREE from 'three';
import {smooth} from '../config.js';

// Separate portrait blocking. The first shot reserves the upper-right of the
// wall for the anomaly, while the contact shot crops in on Rosie's face and hand.
const LANDSCAPE = {
  SILENCE: [[-3.12, 2.87, 7.03], [-.02, 2.37, .16], 41],
  GRAFFITI_ANOMALY: [[-2.10, 2.76, 5.24], [.17, 2.27, .06], 44],
  REALITY_TRANSFORMATION: [[2.18, 2.56, 5.85], [.28, 2.18, .52], 43],
  CHARACTER_ACKNOWLEDGMENT: [[1.12, 2.49, 4.22], [-.48, 1.94, 1.21], 36],
  INTERACTION_READY: [[.49, 2.24, 3.96], [-.37, 1.95, 1.35], 39],
};
const PORTRAIT = {
  SILENCE: [[-2.4, 2.9, 7.2], [-.86, 2.49, .3], 47],
  GRAFFITI_ANOMALY: [[-1.51, 2.85, 6.55], [-.44, 2.48, .17], 47],
  REALITY_TRANSFORMATION: [[.68, 2.69, 7.02], [-.32, 2.47, .41], 45],
  CHARACTER_ACKNOWLEDGMENT: [[.45, 2.46, 4.65], [-.70, 1.97, 1.18], 43],
  INTERACTION_READY: [[.31, 2.38, 4.34], [-.69, 1.98, 1.31], 43],
};

export class FilmCamera {
  constructor(camera) {
    this.camera = camera;
    this.target = new THREE.Vector3();
    this.end = new THREE.Vector3();
  }
  frame(state, time, tension = 0) {
    const table = this.camera.aspect < .89 ? PORTRAIT : LANDSCAPE;
    const shot = table[state] || table.INTERACTION_READY;
    const [eye, look, fov] = shot;
    this.camera.position.fromArray(eye);
    this.target.fromArray(look);
    this.camera.fov = fov;
    if (state === 'SILENCE') {
      this.camera.position.z -= .24 * smooth(0, 2.8, time);
    } else if (state === 'REALITY_TRANSFORMATION') {
      this.camera.position.x -= .33 * smooth(0, 2.65, time);
    } else if (state === 'CHARACTER_ACKNOWLEDGMENT') {
      const amount = smooth(.2, 2.5, time);
      const [nextEye, nextLook, nextFov] = table.INTERACTION_READY;
      this.camera.position.lerp(this.end.fromArray(nextEye), amount);
      this.target.lerp(this.end.fromArray(nextLook), amount);
      this.camera.fov = THREE.MathUtils.lerp(fov, nextFov, amount);
    }
    this.camera.position.x += tension * .07;
    this.camera.lookAt(this.target);
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
  }
}
