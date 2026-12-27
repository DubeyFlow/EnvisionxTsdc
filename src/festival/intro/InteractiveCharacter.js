import * as THREE from 'three';
import {EscapeCharacter} from './Character.js';
import {clamp} from './config.js';

const Y = new THREE.Vector3(0, 1, 0);

export class InteractiveCharacter extends EscapeCharacter {
  constructor(...args) {
    super(...args);
    this.cap?.removeFromParent();
    this.aimPoint = new THREE.Vector3(0, 2, .06);
    this.gripWorld = new THREE.Vector3();
    this.up = new THREE.Vector3(0, 1, 0);
    this.canRotation = new THREE.Quaternion();
    this.wristTarget = new THREE.Vector3();
    this.wallDirection = new THREE.Vector3();
    this.lookMatrix = new THREE.Matrix4();
    this.muzzle = new THREE.Vector3();
  }
  pose(block, point, time, dt) {
    this.aimPoint.lerp(point, 1 - Math.exp(-dt * 22));
    this.root.position.set(block.x, 0, block.z);
    const yaw = block.yaw - clamp((this.aimPoint.x - block.x) * .12, -.38, .46) * block.arm;
    this.root.rotation.y = yaw;
    this.body.rotation.x = block.walk * .035;
    // The source cycle is a run. Reduce its rotational amplitude for a quieter,
    // shorter stride and drive its phase from travelled distance.
    const stride = this.strideSpeed * .64;
    const phase = ((block.stride / stride) % this.runClip.duration + this.runClip.duration) % this.runClip.duration;
    this.sampleActions(0, 0, 1, 0, 0, phase);
    const seam = clamp((phase - this.runClip.duration + .1) / .1);
    const weight = block.walk * .64;
    this.bones.forEach((bone, i) => {
      bone.quaternion.slerp(this.runStart[i], seam);
      bone.quaternion.slerp(this.base[i], 1 - weight);
    });
    this.groundFeet();
    this.rotateWorld(this.head, Y, block.notice + block.arm * clamp((this.aimPoint.x - block.x) * -.10, -.28, .21));
    this.can.visible = block.arm > .13 || block.showCan === true;
    if (block.arm > 0) {
      const shoulder = this.upper.getWorldPosition(this.gripWorld);
      this.wallDirection.copy(this.aimPoint).sub(shoulder).normalize();
      this.wristTarget.copy(shoulder).addScaledVector(this.wallDirection, .61);
      this.wristTarget.y = clamp(this.wristTarget.y, 1.27, 2.17);
      this.wristTarget.z = Math.max(.36, this.wristTarget.z);
      this.wristTarget.x += (block.shake || 0) * .035;
      this.wristTarget.y += (block.shake || 0) * .05 + Math.sin(time * 2.3) * .008;
      const start = this.hand.getWorldPosition(new THREE.Vector3());
      this.armIK(start.lerp(this.wristTarget, block.arm));
    }
    // Rotate the real wrist. The can's local +Z is its nozzle direction.
    const handPosition = this.hand.getWorldPosition(this.gripWorld);
    this.lookMatrix.lookAt(this.aimPoint, handPosition, this.up);
    this.canRotation.setFromRotationMatrix(this.lookMatrix);
    const parent = this.hand.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
    const wrist = parent.multiply(this.canRotation);
    if (block.arm > 0) this.hand.quaternion.slerp(wrist, block.arm * .94);
    this.root.updateMatrixWorld(true);
    this.nozzle.getWorldPosition(this.muzzle);
    if (block.arm > .1) {
      // Resolve the small nozzle offset while retaining the same bone parent.
      this.lookMatrix.lookAt(this.aimPoint, this.muzzle, this.up);
      this.canRotation.setFromRotationMatrix(this.lookMatrix);
      const handRotation = this.hand.getWorldQuaternion(new THREE.Quaternion()).invert();
      this.canMount.quaternion.identity().slerp(handRotation.multiply(this.canRotation), block.arm);
    } else this.canMount.quaternion.identity();
    this.root.updateMatrixWorld(true);
  }
}
