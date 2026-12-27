import * as THREE from 'three';
import {inkSurface, printHull} from '../../../../signalverse/InkMaterials.js';

const fingers = [
  {name: 'Thumb', at: [-.234, .185, .018], lengths: [.19, .18, .135], radius: [.107, .095], spread: 1.03, curl: [1.10, .74, .46]},
  {name: 'Index', at: [-.195, .46, .005], lengths: [.22, .166, .124], radius: [.083, .085], spread: .28, curl: [1.44, .64, .47]},
  {name: 'Middle', at: [-.062, .53, -.005], lengths: [.246, .178, .133], radius: [.083, .087], spread: .09, curl: [1.35, .57, .52]},
  {name: 'Ring', at: [.079, .51, -.006], lengths: [.222, .164, .12], radius: [.078, .079], spread: -.10, curl: [1.47, .58, .48]},
  {name: 'Little', at: [.211, .43, .014], lengths: [.189, .129, .112], radius: [.071, .071], spread: -.32, curl: [1.38, .60, .68]},
];

function signalMaterial(plane,impact) {
  const material = inkSurface(new THREE.MeshStandardMaterial({
    color: 0x15203B, roughness: .64, metalness: .24,
    emissive: 0x071b45, emissiveIntensity: .22, clippingPlanes: [plane], clipShadows:true,
  }),{dots:.49,hatch:.34,density:42,rim:.59,impact});
  const time = {value: 0}, energy = {value: 0};
  const etch=material.onBeforeCompile;
  material.onBeforeCompile = shader => {
    etch(shader);
    shader.uniforms.signalTime = time;
    shader.uniforms.signalEnergy = energy;
    shader.vertexShader = 'varying vec3 signalPosition;\n' + shader.vertexShader.replace(
      '#include <project_vertex>', '#include <project_vertex>\nsignalPosition = (modelMatrix * vec4(transformed, 1.0)).xyz;'
    );
    shader.fragmentShader = 'varying vec3 signalPosition; uniform float signalTime, signalEnergy;\n' + shader.fragmentShader
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        vec2 chips = inkSurfacePoint.xy * vec2(9.0, 6.0);
        vec2 cell = floor(chips);
        float h = fract(sin(dot(cell,vec2(14.13,62.91))) * 1243.31);
        vec2 circuit = abs(fract(chips) - .5);
        float thin = max(fwidth(chips.x), .012);
        float track = (1. - smoothstep(.047-thin,.047+thin,circuit.y)) *
          step(.14,circuit.x) * step(circuit.x,.46) * step(.32,h);
        float via = 1.-smoothstep(.06,.10,length(fract(chips)-vec2(.18,.5)));
        float roll = .40 + .60 * pow(.5+.5*sin(signalPosition.z*14.+signalTime*5.+cell.y*.52),4.);
        totalEmissiveRadiance += mix(vec3(.006,.12,.62),vec3(.12,.64,.96),via) *
           (track*.52+via*.41)*roll*signalEnergy*(1.-smoothstep(.30,.68,thin));
      `)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float pores = sin(signalPosition.x * 68.0 + sin(signalPosition.y * 133.0)) * sin(signalPosition.z * 88.0);
        diffuseColor.rgb *= 0.93 + pores * 0.08;
      `);
  };
  material.customProgramCacheKey = () => 'signalverse-obsidian-circuit';
  return {material, time, energy};
}

function stream() {
  return {position: [], skinIndex: [], skinWeight: [], index: []};
}

function loft(mesh, rings, sides) {
  const offset = mesh.position.length / 3;
  for (const ring of rings) {
    for (let i = 0; i < sides; i++) {
      const theta = i / sides * Math.PI * 2;
      const edge = ring.point.clone().addScaledVector(ring.across, Math.cos(theta) * ring.rx)
        .addScaledVector(ring.depth, Math.sin(theta) * ring.rz);
      mesh.position.push(edge.x, edge.y, edge.z);
      mesh.skinIndex.push(ring.bone ?? 0, ring.next ?? 0, 0, 0);
      mesh.skinWeight.push(1 - (ring.mix ?? 0), ring.mix ?? 0, 0, 0);
    }
  }
  for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < sides; i++) {
    const a = offset + r * sides + i, b = offset + r * sides + (i + 1) % sides;
    mesh.index.push(a, a + sides, b, b, a + sides, b + sides);
  }
}

function makeGeometry(mesh, skinned = false) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(mesh.position, 3));
  geometry.setIndex(mesh.index);
  geometry.computeVertexNormals();
  if (skinned) {
    geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(mesh.skinIndex, 4));
    geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(mesh.skinWeight, 4));
  }
  return geometry;
}

export function createSignalHand(scene, plane, aperture, impact) {
  const {material, time, energy} = signalMaterial(plane,impact);
  const root = new THREE.Group();
  root.name = 'Signal entity wrist';
  scene.add(root);
  const wrist = new THREE.Bone(), palm = new THREE.Bone();
  wrist.name = 'Wrist';
  palm.name = 'Palm';
  wrist.add(palm);
  const attachment = new THREE.Object3D();
  attachment.name = 'Palm grip attachment';
  attachment.position.set(.013, .318, .112);
  palm.add(attachment);
  const bones = [wrist, palm];
  const mesh = stream();
  const across = new THREE.Vector3(1, 0, 0), depth = new THREE.Vector3(0, 0, 1);
  loft(mesh, [
    [-.092, .113, .094, .012], [-.024, .145, .112, .005], [.063, .169, .109, 0],
    [.147, .227, .117, -.005], [.246, .277, .123, -.007], [.35, .288, .116, -.009],
    [.424, .272, .102, -.005], [.485, .221, .082, 0], [.527, .155, .049, 0],
    [.544, .037, .02, 0], [.547, .001, .001, 0],
  ].map(([y, rx, rz, x]) => ({point: new THREE.Vector3(x, y, 0), across, depth, rx, rz, bone: y < .04 ? 0 : 1})), 24);
  const digits = [];
  for (const finger of fingers) {
    const base = new THREE.Vector3(...finger.at);
    const direction = new THREE.Vector3(-Math.sin(finger.spread), Math.cos(finger.spread), 0);
    const side = new THREE.Vector3(Math.cos(finger.spread), Math.sin(finger.spread), 0);
    const joints = [];
    let distance = 0, parent = palm;
    for (const [i, length] of finger.lengths.entries()) {
      const joint = new THREE.Bone();
      joint.name = finger.name + ['Proximal', 'Middle', 'Distal'][i];
      joint.position.copy(i ? new THREE.Vector3(0, finger.lengths[i - 1], 0) : base);
      joint.rotation.z = i ? 0 : finger.spread;
      parent.add(joint);
      parent = joint;
      joints.push(joint);
      bones.push(joint);
      distance += length;
    }
    const first = bones.length - 3;
    const [a, b, c] = finger.lengths;
    const rings = [
      [-.034, .75, first, first, 0], [.024, 1.03, first, first, 0],
      [a * .56, .85, first, first, 0], [a - .036, .86, first, first + 1, .18],
      [a + .012, .90, first, first + 1, .66], [a + b * .50, .72, first + 1, first + 1, 0],
      [a + b - .026, .72, first + 1, first + 2, .22], [a + b + .022, .72, first + 1, first + 2, .84],
      [distance - c * .38, .62, first + 2, first + 2, 0],
      [distance - .013, .42, first + 2, first + 2, 0], [distance, .014, first + 2, first + 2, 0],
    ].map(([length, radius, bone, next, mix]) => ({
      point: base.clone().addScaledVector(direction, length), across: side, depth,
      rx: finger.radius[0] * radius, rz: finger.radius[1] * radius, bone, next, mix,
    }));
    loft(mesh, rings, 14);
    const tip = new THREE.Object3D();
    tip.name = finger.name + 'Tip';
    tip.position.y = c;
    joints[2].add(tip);
    digits.push({finger, joints, tip});
  }
  const hand = new THREE.SkinnedMesh(makeGeometry(mesh, true), material);
  hand.name = 'Articulated signal hand';
  hand.frustumCulled = false;
  hand.add(wrist);
  root.add(hand);
  scene.updateMatrixWorld(true);
  hand.bind(new THREE.Skeleton(bones));
  printHull(hand,.014,'#020615');

  const armData = stream();
  const stations = 19, sides = 20;
  const start = new THREE.Vector3(), end = new THREE.Vector3(), normal = new THREE.Vector3();
  const offset = new THREE.Vector3(0, -.064, 0);
  const up = new THREE.Vector3(0, 1, 0), right = new THREE.Vector3();
  const curve = new THREE.CubicBezierCurve3(new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3());
  loft(armData, Array.from({length: stations}, () => ({point: new THREE.Vector3(), across, depth, rx: .1, rz: .1})), sides);
  const arm = new THREE.Mesh(makeGeometry(armData), material);
  arm.name = 'Signal forearm';
  arm.frustumCulled = false;
  scene.add(arm);
  printHull(arm,.012,'#030714');

  const center = new THREE.Vector3(), tangent = new THREE.Vector3();
  function pose(t, curl, intensity) {
    time.value = t;
    energy.value = intensity;
    for (const [i, {finger, joints}] of digits.entries()) {
      for (const [j, joint] of joints.entries()) {
        joint.rotation.x = THREE.MathUtils.lerp(.05 + j * .035, finger.curl[j], curl)
          + .045 * (1 - curl) * Math.sin(t * 19.0 + i * 1.34 + j * .74);
        if (j === 0) joint.rotation.z = finger.spread * (1 - .24 * curl);
      }
    }
    root.updateMatrixWorld(true);
    start.copy(aperture).setZ(aperture.z - .72);
    end.copy(offset).applyMatrix4(root.matrixWorld);
    normal.set(0, -1, 0).applyQuaternion(root.quaternion);
    curve.v0.copy(start);
    curve.v1.set(aperture.x - .30, aperture.y - .08, Math.min(aperture.z + .48, end.z + .19));
    curve.v2.copy(end).addScaledVector(normal, .39);
    curve.v3.copy(end);
    const position = arm.geometry.attributes.position;
    for (let r = 0; r < stations; r++) {
      const ratio = r / (stations - 1);
      curve.getPoint(ratio, center);
      curve.getTangent(ratio, tangent);
      right.crossVectors(tangent, up).normalize();
      const forward = normal.crossVectors(right, tangent).normalize();
      const radius = THREE.MathUtils.lerp(.284, .139, ratio) * (.98 + .09 * Math.sin(ratio * Math.PI));
      for (let i = 0; i < sides; i++) {
        const theta = i / sides * 2 * Math.PI, x = Math.cos(theta) * radius, y = Math.sin(theta) * radius * .81;
        position.setXYZ(r * sides + i, center.x + right.x * x + forward.x * y,
          center.y + right.y * x + forward.y * y, center.z + right.z * x + forward.z * y);
      }
    }
    position.needsUpdate = true;
    arm.geometry.computeVertexNormals();
  }
  return {root, arm, hand, attachment, digits, pose};
}
