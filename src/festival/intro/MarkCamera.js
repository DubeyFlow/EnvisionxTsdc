import * as THREE from 'three';
import {smooth} from './config.js';

export class MarkCamera {
  constructor(camera) { this.camera = camera; }
  update(state, t, root, mobile) {
    const camera = this.camera;
    const portrait = camera.aspect < .9;
    const workZ = portrait ? Math.max(6.3, 6.95 / (2 * Math.tan(.44) * camera.aspect)) : 5.8;
    const wideZ = portrait ? workZ + .9 : 7.8;
    const workEye = new THREE.Vector3(portrait ? -.93 : -2.38, 2.62, workZ);
    const workLook = new THREE.Vector3(portrait ? -.18 : -.15, portrait ? 2.22 : 2.25, 0);
    const wideEye = new THREE.Vector3(.22, 2.77, wideZ);
    const wideLook = new THREE.Vector3(-.17, 2.45, 0);
    const tail = new THREE.Vector3(root.x - (portrait ? 2.15 : 2.85), 1.92, portrait ? 4.9 : 4.55);
    const walkLook = new THREE.Vector3(root.x + .47, 1.37, .83);
    let eye = tail, look = walkLook;
    if (state === 'CHARACTER_WALK') eye.y += Math.sin(t * 2.5) * .035;
    if (state === 'LIGHT_DISCOVERY') {
      const p = smooth(.06, 1.55, t);
      tail.lerp(new THREE.Vector3(-4.1, 2.35, portrait ? workZ : 6.8), p);
      walkLook.lerp(new THREE.Vector3(-1.8, 2.18, 0), p);
    }
    if (state === 'APPROACH_WALL') {
      const p = smooth(0, 1.8, t);
      eye = new THREE.Vector3(-4.1, 2.35, portrait ? workZ : 6.8).lerp(workEye, p);
      look = new THREE.Vector3(-1.8, 2.18, 0).lerp(workLook, p);
    }
    if (state === 'PREPARE_SPRAY' || state === 'USER_CONTROL') {
      eye = workEye;
      look = workLook;
      eye.y += .025 * Math.sin(t * .9) * (state === 'PREPARE_SPRAY' ? smooth(0, .3, t) : 1);
    }
    if (state === 'PAINT_COMPLETION') {
      const p = smooth(0, 1.25, t);
      eye = workEye.lerp(wideEye, p);
      look = workLook.lerp(wideLook, p);
    }
    if (state === 'LOGO_REVEAL' || state === 'WEBSITE_TRANSITION' || state === 'COMPLETE') {
      const p = state === 'LOGO_REVEAL' ? 0 : smooth(0, .85, t);
      eye = wideEye.lerp(new THREE.Vector3(0, 2.55, wideZ * .53), p);
      look = wideLook.lerp(new THREE.Vector3(0, 2.55, .07), p);
    }
    camera.fov = portrait || mobile ? 50 : 43;
    camera.position.copy(eye);
    camera.lookAt(look);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }
}
