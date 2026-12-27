import * as THREE from 'three';
import {InteractiveCharacter} from '../InteractiveCharacter.js';

const UP = new THREE.Vector3(0, 1, 0);

export class FilmActor extends InteractiveCharacter {
  constructor(...models) {
    super(...models);
    // Read the actual hierarchy for the elbow and upper arm in case the source
    // export renumbers the named twist bones.
    this.leftHand = this.model.getObjectByName('L_Hand_22');
    this.leftElbow = this.findAncestor(this.leftHand, /^L_Forearm_/);
    this.leftShoulder = this.findAncestor(this.leftElbow, /^L_Upperarm_/);
    this.contactPoint = new THREE.Vector3();
  }
  findAncestor(bone, pattern) {
    for (let parent = bone?.parent; parent; parent = parent.parent) {
      if (pattern.test(parent.name)) return parent;
    }
    return null;
  }
  applyPose(pose, target, elapsed, dt, camera) {
    this.pose(pose, target, elapsed, dt);
    const breath = Math.sin(elapsed * 2.04) * .024;
    this.rotateWorld(this.spine, UP, breath + (pose.tension || 0) * .10);
    if (pose.reach && this.leftShoulder && this.leftElbow && this.leftHand) {
      const shoulder = this.leftShoulder.getWorldPosition(new THREE.Vector3());
      const elbow = this.leftElbow.getWorldPosition(new THREE.Vector3());
      const hand = this.leftHand.getWorldPosition(new THREE.Vector3());
      const towardCamera = camera.position.clone().sub(shoulder).normalize();
      const side = new THREE.Vector3(towardCamera.z, 0, -towardCamera.x).normalize();
      const target = shoulder.clone().addScaledVector(towardCamera, .42)
        .addScaledVector(side, .44 + pose.tension * .06).addScaledVector(UP, -.065);
      target.lerp(hand, 1 - pose.reach);
      const direction = target.clone().sub(shoulder);
      const upper = shoulder.distanceTo(elbow), lower = elbow.distanceTo(hand);
      const reach = THREE.MathUtils.clamp(direction.length(), Math.abs(upper - lower) + .03, (upper + lower) * .96);
      direction.normalize();
      const along = (upper * upper - lower * lower + reach * reach) / (2 * reach);
      const drop = Math.sqrt(Math.max(0, upper * upper - along * along));
      const elbowHint = new THREE.Vector3(.2, -.96, .1);
      elbowHint.addScaledVector(direction, -elbowHint.dot(direction)).normalize();
      this.aim(this.leftShoulder, this.leftElbow, shoulder.clone().addScaledVector(direction, along).addScaledVector(elbowHint, drop));
      this.aim(this.leftElbow, this.leftHand, shoulder.clone().addScaledVector(direction, reach));
    }
    if (this.leftHand) this.leftHand.getWorldPosition(this.contactPoint);
  }
}
