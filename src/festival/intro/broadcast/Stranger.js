import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {WALK_START, WALK_END, REACTION_CUE, steppedPoseTime} from './CameraTiming.js';

const source = '/assets/characters/teen-in-streetwear-base.glb';
const ENTRY_Z = 5.45;
const STOP_Z = -1.79;
const DISTANCE = ENTRY_Z - STOP_Z;
// A planted toe travels about 0.58 m over half a source cycle.
const STRIDE = 1.16;
const START_PHASE = .80;
const settle = .66;
const smooth = THREE.MathUtils.smoothstep;
const clothing = {
  'garment-hoodie': [.32, .42, .54], 'garment-trousers': [.59, .65, .74],
  'garment-hat': [.41, .48, .52], 'garment-drawstrings': [.48, .52, .58],
  'garment-tee': [.67, .65, .61], 'garment-shoes': [.64, .65, .65],
  'garment-socks': [.42, .46, .51], 'garment-hair': [.55, .48, .46],
};

function rampIntegral(time, width) {
  const f = THREE.MathUtils.clamp(time / width, 0, 1);
  return width * (f * f * f - .5 * f * f * f * f);
}

// Integrates an eased speed so the stride clock and translation use the same distance.
function travel(time, start, stop, distance, easeIn, easeOut) {
  const duration = stop - start;
  const at = THREE.MathUtils.clamp(time - start, 0, duration);
  const prefix = Math.min(at, easeIn);
  const linear = THREE.MathUtils.clamp(at - easeIn, 0, duration - easeIn - easeOut);
  const tail = THREE.MathUtils.clamp(at - duration + easeOut, 0, easeOut);
  const integral = rampIntegral(prefix, easeIn) + linear + tail - rampIntegral(tail, easeOut);
  return distance * integral / (duration - .5 * (easeIn + easeOut));
}

export function strangerBlocking(time) {
  const distance = travel(time, WALK_START, WALK_END, DISTANCE, .31, settle);
  const retreat = travel(time, REACTION_CUE + .24, REACTION_CUE + 1.57, .51, .29, .39);
  return {x: .21, z: ENTRY_Z - distance + retreat, distance, retreat};
}

function worldCorrection(bone, from, to) {
  const world = bone.getWorldQuaternion(new THREE.Quaternion());
  const parent = bone.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
  const delta = new THREE.Quaternion().setFromUnitVectors(from.normalize(), to.normalize());
  bone.quaternion.copy(parent.multiply(delta).multiply(world));
  bone.updateMatrixWorld(true);
}

function setSole(leg, desired, weight) {
  const upper = leg.upper.getWorldPosition(new THREE.Vector3());
  const knee = leg.knee.getWorldPosition(new THREE.Vector3());
  const foot = leg.foot.getWorldPosition(new THREE.Vector3());
  const toe = leg.toe.getWorldPosition(new THREE.Vector3());
  const orientation = leg.foot.getWorldQuaternion(new THREE.Quaternion());
  const target = foot.clone().add(desired.sub(toe).multiplyScalar(weight));
  const a = upper.distanceTo(knee), b = knee.distanceTo(foot);
  const dir = target.clone().sub(upper).normalize();
  const d = THREE.MathUtils.clamp(target.distanceTo(upper), Math.abs(a - b) + .001, a + b - .002);
  const projected = (d * d + a * a - b * b) / (2 * d);
  const bend = knee.clone().sub(upper);
  bend.addScaledVector(dir, -bend.dot(dir)).normalize();
  const nextKnee = upper.clone().addScaledVector(dir, projected)
    .addScaledVector(bend, Math.sqrt(Math.max(0, a * a - projected * projected)));
  worldCorrection(leg.upper, knee.clone().sub(upper), nextKnee.clone().sub(upper));
  const newFoot = leg.foot.getWorldPosition(new THREE.Vector3());
  const nextFoot = upper.clone().addScaledVector(dir, d);
  worldCorrection(leg.knee, newFoot.sub(nextKnee), nextFoot.sub(nextKnee));
  const parent = leg.foot.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
  leg.foot.quaternion.copy(parent.multiply(orientation));
  leg.foot.updateMatrixWorld(true);
}

export async function createStranger(parent, signal, contactMaterial) {
  const response = await fetch(source, {signal});
  if (!response.ok) throw new Error('The Stranger asset could not load.');
  const gltf = await new GLTFLoader().parseAsync(await response.arrayBuffer(), '');
  const root = new THREE.Group();
  root.name = 'The Stranger';
  root.add(gltf.scene);
  parent.add(root);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(.83, 1.22), contactMaterial);
  shadow.rotation.x = -Math.PI / 2;
  shadow.renderOrder = 3;
  parent.add(shadow);
  const model = gltf.scene;
  const find = name => model.getObjectByName(name);
  for (const mesh of ['garment-hoodie', 'garment-trousers', 'garment-hat', 'garment-drawstrings',
    'garment-tee', 'garment-shoes', 'garment-socks', 'garment-hair']) {
    const part = find(mesh);
    if (part) {
      part.material = part.material.clone();
      part.material.color.setRGB(...clothing[mesh]);
    }
  }
  const meshes = [];
  model.traverse(part => {
    if (part.isSkinnedMesh) {
      meshes.push(part);
      part.receiveShadow = true;
      part.frustumCulled = false;
    }
  });
  const accessory = find('attach-righthand');
  if (accessory) accessory.visible = false;
  const walkClip = THREE.AnimationClip.findByName(gltf.animations, 'Walk');
  const idleClip = THREE.AnimationClip.findByName(gltf.animations, 'Idle');
  const head = find('Head'), chest = find('Spine2');
  const torso = new THREE.Object3D();
  torso.name = 'Upper torso grip target';
  torso.position.set(0, -.012, .139);
  chest?.add(torso);
  const legs = ['Left', 'Right'].map((side, index) => ({
    upper: find(side + 'UpLeg'), knee: find(side + 'Leg'), foot: find(side + 'Foot'),
    toe: find(side + 'ToeBase'), center: .31 + .5 * index, anchor: new THREE.Vector3(),
  }));
  if (!walkClip || !idleClip || !head || !chest || legs.some(leg => !leg.toe || !leg.foot || !leg.knee || !leg.upper)) {
    throw new Error('The supplied Stranger rig does not match the authored blocking.');
  }
  const mixer = new THREE.AnimationMixer(model);
  const walk = mixer.clipAction(walkClip).play();
  const idle = mixer.clipAction(idleClip).play();
  walk.setEffectiveWeight(1);
  idle.setEffectiveWeight(0);
  for (const leg of legs) {
    walk.time = walkClip.duration * leg.center;
    mixer.update(0);
    leg.toe.getWorldPosition(leg.anchor);
  }
  const mod = (value, size) => THREE.MathUtils.euclideanModulo(value, size);
  const axisX = new THREE.Vector3(1, 0, 0), axisY = new THREE.Vector3(0, 1, 0);
  const gesture = new THREE.Quaternion();
  const arms = ['Left', 'Right'].map(side => [find(side + 'Arm'), find(side + 'ForeArm')]);
  const corrected = [head, chest, ...legs.flatMap(leg => [leg.upper, leg.knee, leg.foot]), ...arms.flat()];
  const baseRotations = corrected.map(bone => bone.quaternion.clone());
  function pose(time, suspended = false, stepped = false) {
    const route = strangerBlocking(time);
    const reaction = time - REACTION_CUE;
    root.visible = time >= 4.72;
    shadow.visible = root.visible && !suspended;
    if (!root.visible) return route;
    shadow.position.set(route.x, .013, route.z);
    root.position.set(route.x, .002, route.z);
    root.rotation.set(0, Math.PI, 0);
    root.scale.setScalar(1);
    const rewind = reaction > .24;
    const phase = rewind ? .83 - route.retreat / STRIDE : START_PHASE + route.distance / STRIDE;
    const weight = rewind ? smooth(reaction, .24, .51) * (1 - smooth(reaction, 1.14, 1.62)) :
      smooth(time, WALK_START, WALK_START + .33) * (1 - smooth(time, WALK_END - .51, WALK_END));
    const sample=stepped&&!suspended?steppedPoseTime(time):time;
    const gait=sample===time?phase:START_PHASE+strangerBlocking(sample).distance/STRIDE;
    walk.time = mod(gait, 1) * walkClip.duration;
    idle.time = mod(time - WALK_END, idleClip.duration);
    walk.setEffectiveWeight(suspended ? 0 : weight);
    idle.setEffectiveWeight(suspended ? 1 : 1 - weight);
    corrected.forEach((bone, index) => bone.quaternion.copy(baseRotations[index]));
    mixer.update(0);
    corrected.forEach((bone, index) => baseRotations[index].copy(bone.quaternion));

    const attention = smooth(time, WALK_END - .15, WALK_END + .74);
    const recoil = smooth(reaction, 0, .20) * (1 - smooth(reaction, .25, .93));
    head.quaternion.multiply(gesture.setFromAxisAngle(axisY,
      attention * (.14 * Math.sin((time - WALK_END) * 1.44) + .045 * Math.sin(time * 3.1))));
    head.quaternion.multiply(gesture.setFromAxisAngle(axisX, attention * -.074 + recoil * -.10));
    chest.quaternion.multiply(gesture.setFromAxisAngle(axisX, recoil * -.13));
    root.updateMatrixWorld(true);
    for (const leg of legs) {
      const nearest = Math.round(phase - leg.center) + leg.center;
      const contact = 1 - smooth(Math.abs(phase - nearest), .091, .165);
      if (suspended || contact * weight < .015) continue;
      const origin = rewind ? STOP_Z + (.83 - nearest) * STRIDE : ENTRY_Z - (nearest - START_PHASE) * STRIDE;
      setSole(leg, new THREE.Vector3(route.x - leg.anchor.x, leg.anchor.y + .002, origin - leg.anchor.z), contact * weight);
    }
    return route;
  }
  function struggle(age, progress) {
    const blend = smooth(age, 0, .26);
    const fold = smooth(progress, .36, .8);
    for (const [i, leg] of legs.entries()) {
      const sway = Math.sin(age * 15.4 + i * 2.17);
      leg.upper.quaternion.multiply(gesture.setFromAxisAngle(axisX, blend * (.36 * sway - .88 * fold)));
      leg.knee.quaternion.multiply(gesture.setFromAxisAngle(axisX, blend * (.30 + .23 * sway + .83 * fold)));
      const [arm, elbow] = arms[i];
      arm.quaternion.multiply(gesture.setFromAxisAngle(axisX, -blend * (.67 + .32 * sway - .35 * fold)));
      arm.quaternion.multiply(gesture.setFromAxisAngle(axisY, (i ? -1 : 1) * blend * (.27 - .12 * fold)));
      elbow.quaternion.multiply(gesture.setFromAxisAngle(axisX, -blend * (.31 + .32 * Math.cos(age * 17 + i))));
    }
    root.updateMatrixWorld(true);
  }
  const clip = plane => {
    for (const material of new Set(meshes.map(mesh => mesh.material))) {
      material.clippingPlanes = [plane];
      material.clipShadows = true;
    }
  };
  return {
    root, torso, pose, struggle, clip,
    setCastShadow(enabled) {
      for (const mesh of meshes) mesh.castShadow = enabled;
    },
    dispose() {
      mixer.stopAllAction();
      mixer.uncacheRoot(model);
    },
  };
}
