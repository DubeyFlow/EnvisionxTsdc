import * as THREE from 'three';
import {PREVIEW_CUE, REACTION_CUE} from './CameraTiming.js';
import {strangerBlocking} from './Stranger.js';

const screen = new THREE.Vector3(.18, 1.81, -3.55);
const ease = THREE.MathUtils.smoothstep;

function portraitCamera(camera, time, x, z) {
  let shot, fov, look;
  if (time < 4.9) {
    const pan = ease(time, 0, 3.55);
    shot = 1;
    camera.position.set(2.05 - 1.27 * pan, 1.82, 5.78);
    look = [-1.08 + 1.23 * pan, 1.82, -3.65];
    fov = 64;
  } else if (time < 8.03) {
    shot = 2;
    const t = ease(time, 5.12, 6.71);
    camera.position.set(-3.12, 1.45, z - 1.18);
    look = [x, 1.01 + .07 * t, z - .22];
    fov = 58;
  } else if (time < 12.30) {
    const t = ease(time, 10.55, 12.30);
    shot = 3;
    camera.position.set(x + 1.14 - t * .46, 1.72, z + 2.54);
    look = [x - .27, 1.30, z - 1.17];
    fov = 62;
  } else if (time < PREVIEW_CUE) {
    shot = 4;
    camera.position.set(-1.48, 1.54, -3.42);
    look = [.17, 1.32, z];
    fov = 48;
  } else {
    shot = 5;
    camera.position.set(x + 1.02, 1.76, z + 1.95);
    look = [.14, 1.78, -3.55];
    fov = 64;
  }
  camera.near = .12;
  camera.fov = fov;
  camera.updateProjectionMatrix();
  camera.lookAt(...look);
  return shot;
}

export function chamberCamera(camera, time, aspect, actor = strangerBlocking(time)) {
  if (aspect < .81) return portraitCamera(camera, time, actor.x, actor.z);
  const narrow = ease(1.17 - aspect, 0, .66);
  const target = new THREE.Vector3();
  let shot, fov;
  const {x, z} = actor;
  if (time < 4.9) {
    shot = 1;
    const t = ease(time, 0, 4.9);
    camera.position.set(3.62 - t * 1.74, 1.58 + t * .1, 6.55 - t * 1.16);
    camera.position.x *= 1 - narrow * .40;
    camera.position.z += narrow * .84;
    target.set(-1.18 + 1.81 * t, 1.97 - .03 * t, -3.5);
    fov = 46 + narrow * 22;
  } else if (time < 8.03) {
    shot = 2;
    const t = ease(time, 4.90, 8.03);
    camera.position.set(-3.53 + .49 * t - narrow * .12, 1.37 + t * .14, 2.13 - t * .76);
    target.set(.29, 1.03 + .07 * t, 3.74 - 1.57 * t);
    target.z += narrow * .48;
    fov = 53 + narrow * 13;
  } else if (time < 12.30) {
    shot = 3;
    const t = ease(time, 8.03, 12.30);
    camera.position.set(x - 3.98 + 2.55 * t + .64 * narrow, 1.53 + .13 * t, z + 3.07 - .72 * t + .55 * narrow);
    target.set(x + .1, 1.21 + .17 * t, z - 1.30);
    fov = 48 + narrow * 16;
  } else if (time < PREVIEW_CUE) {
    shot = 4;
    const t = ease(time, 12.30, PREVIEW_CUE);
    camera.position.set(-2.0 + .23 * t - .23 * narrow, 1.46 + .09 * t, -3.12 - .22 * t);
    target.set(.12, 1.23 + .08 * t, z);
    fov = 36 + narrow * 11;
  } else if (time < REACTION_CUE + 1.0) {
    shot = 5;
    const t = ease(time, PREVIEW_CUE, REACTION_CUE);
    camera.position.set(x + .83 + .33 * narrow - .04 * t, 1.59 + .08 * t, z + 1.54 + .35 * narrow - .18 * t);
    target.copy(screen).add(new THREE.Vector3(-.17 + .19 * narrow, -.055, 0));
    fov = 50 + narrow * 18;
  } else {
    shot = 6;
    const t = ease(time, REACTION_CUE, REACTION_CUE + 3.8);
    camera.position.set(2.83 - .55 * t - narrow * .91, 1.33 + .23 * t, .51 + .33 * t + narrow * .1);
    target.set(.11, 1.33 + .33 * t, -2.51 - .64 * t);
    fov = 52 + narrow * 16;
  }
  if (fov !== camera.fov || aspect !== camera.aspect) {
    camera.fov = fov;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
  }
  camera.lookAt(target);
  return shot;
}
