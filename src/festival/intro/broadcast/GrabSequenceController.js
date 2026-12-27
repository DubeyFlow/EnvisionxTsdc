import * as THREE from 'three';
import {GRAB_START, GRAB_CONTACT, GRAB_END, SCREEN_CROSS} from './CameraTiming.js';
import {createSignalHand} from './SignalHand.js';

const {smoothstep, lerp, clamp} = THREE.MathUtils;
const aim = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ'));

export class GrabSequenceController {
  constructor(scene, stranger, display, impact) {
    this.stranger = stranger;
    this.display = display;
    display.updateWorldMatrix(true, false);
    const screen = new THREE.Box3().setFromObject(display);
    this.aperture = screen.getCenter(new THREE.Vector3()).setZ(screen.max.z + .012);
    this.plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -this.aperture.z);
    this.signal = createSignalHand(scene, this.plane, this.aperture, impact);
    stranger.clip(this.plane);
    const {root, attachment} = this.signal;

    // Bind from the precise contact pose so forward playback and seeking use
    // the same world-space offset, even when a frame falls across the cue.
    stranger.pose(GRAB_CONTACT);
    this.contactPoint = stranger.torso.getWorldPosition(new THREE.Vector3());
    this.contactOrientation = aim(-.055, -.12, -.095);
    this.contactWrist = this.contactPoint.clone().sub(attachment.position.clone().applyQuaternion(this.contactOrientation));
    root.position.copy(this.contactWrist);
    root.quaternion.copy(this.contactOrientation);
    root.updateMatrixWorld(true);
    this.bind = attachment.matrixWorld.clone().invert().multiply(stranger.root.matrixWorld);
    this.endWrist = new THREE.Vector3(this.aperture.x + .04, this.aperture.y - .17, this.aperture.z - 1.11);
    this.first = aim(1.13, -.13, -.24);
    this.second = aim(.63, -.16, -.27);
    this.retracted = aim(-.43, -.13, .19);
    this.carry = new THREE.Matrix4();
    this.position = new THREE.Vector3();
    this.attached = false;
    this.pulse = 0;
  }

  frame(time) {
    const {signal, stranger, aperture} = this;
    const {root, arm, attachment} = signal;
    const at = time - GRAB_START;
    this.attached = time >= GRAB_CONTACT && time <= GRAB_END;
    root.visible = arm.visible = at >= -.08 && time <= GRAB_END;
    const pressure = smoothstep(at, -.19, .29) * (1 - .54 * smoothstep(at, .54, 1.49));
    const entry = smoothstep(at, 1.68, 2.36) * (1 - .87 * smoothstep(at, 2.42, 2.72));
    const wave = Math.max(pressure * (1 - smoothstep(at, 2.13, 2.75)), entry);
    this.display.material.uniforms.pressure.value = wave;
    this.display.material.uniforms.crossing.value = entry;
    this.pulse = .38 * smoothstep(at, -.1, .26) * (1 - smoothstep(at, .26, .69)) + .32 * entry;
    if (!root.visible) {
      if (time > GRAB_END) stranger.root.visible = false;
      return;
    }
    if (!this.attached) {
      const emergence = smoothstep(at, .02, .64);
      const reach = smoothstep(at, .42, GRAB_CONTACT - GRAB_START);
      this.position.set(aperture.x - .24 + .15 * emergence, aperture.y - .62,
        aperture.z - 1.0 + .89 * emergence);
      root.position.copy(this.position).lerp(this.contactWrist, reach);
      root.quaternion.copy(this.first).slerp(this.second, emergence).slerp(this.contactOrientation, reach);
    } else {
      const pull = smoothstep(time, GRAB_CONTACT + .20, GRAB_END - .04);
      const dip = Math.sin(Math.PI * pull);
      root.position.copy(this.contactWrist).lerp(this.endWrist, pull);
      root.position.y += .14 * dip;
      root.quaternion.copy(this.contactOrientation).slerp(this.retracted, pull);
      root.updateMatrixWorld(true);
      this.carry.multiplyMatrices(attachment.matrixWorld, this.bind);
      this.carry.decompose(stranger.root.position, stranger.root.quaternion, stranger.root.scale);
      stranger.struggle(time - GRAB_CONTACT, pull);
    }
    // Closure begins just ahead of the impact and settles onto the chest.
    const curl = .12 + .88 * smoothstep(time, GRAB_CONTACT - .21, GRAB_CONTACT + .19);
    signal.pose(time, curl, .50 + .47 * wave);
  }

  camera(camera, time, aspect) {
    if (time < GRAB_START) return null;
    const at = time - GRAB_START, narrow = smoothstep(1.15 - aspect, 0, .68);
    const target = new THREE.Vector3();
    let fov, shot;
    if (time < GRAB_CONTACT - .13) {
      shot = 6;
      if (aspect < .81) {
        camera.position.set(2.34, 1.74, 1.15);
        target.set(.18, 1.40, -2.47);
        fov = 67;
      } else {
        camera.position.set(3.16 - narrow * .76, 1.61, .14 + narrow * .35);
        target.set(.19, 1.49, -2.41);
        fov = 51 + 18 * narrow;
      }
    } else if (at < 1.67) {
      shot = 7;
      if (aspect < .81) {
        camera.position.set(1.03, 1.80, .41);
        target.set(.19, 1.41, -2.21);
        fov = 61;
      } else {
        camera.position.set(1.96 - narrow * .31, 1.52 + .16 * narrow, -.22 + narrow * .50);
        target.set(.18, 1.32, -1.77 - .19 * narrow);
        fov = 45 + narrow * 15;
      }
    } else {
      shot = 8;
      const push = Math.pow(clamp((at - 1.70) / (SCREEN_CROSS - GRAB_START - 1.70), 0, 1), 2.15);
      camera.position.set(lerp(.77, this.aperture.x, push), lerp(1.52, this.aperture.y + .015, push),
        lerp(.55 + narrow * .41, this.aperture.z, push) - Math.max(0, time - SCREEN_CROSS) * 5.1);
      target.copy(this.aperture).z -= 1.6 * push;
      fov = lerp(55 + 14 * narrow, 59 + 8 * narrow, push);
    }
    camera.near = shot === 8 ? .025 : .12;
    camera.fov = fov;
    camera.updateProjectionMatrix();
    camera.lookAt(target);
    return shot;
  }
}
