import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'meshoptimizer';
import * as THREE from 'three';
import { parseCharacter, selectCharacter, skinSamples } from '../scripts/neon/character-pipeline.mjs';
import { inspectGltf, sha256 } from '../scripts/neon/inspect-gltf.mjs';
const report = JSON.parse(await readFile('artifacts/phase12/asset-build.json', 'utf8'));

test('all six validation GLBs are self-contained, Meshopt encoded, hash tracked and excluded from the production registry', async () => {
  assert.equal(report.builds.length, 6);
  for (const built of report.builds) {
    const result = await inspectGltf(built.file); assert.equal(result.sha256, built.sha256); assert.deepEqual(result.dependencies, []); assert.ok(result.extensions.includes('EXT_meshopt_compression'));
  }
  const config = await readFile('src/city/config.js', 'utf8'), scene = await readFile('src/city/CityScene.js', 'utf8');
  assert.ok(!config.includes('neon-validation')); assert.ok(!scene.includes('neon-validation'));
  for (const source of report.provenance) assert.equal(sha256(await readFile(source.snapshot)), source.sha256);
});

test('source pack texture dependencies are resolved without changing the original model or data texture encoding', () => {
  assert.equal(report.textureReport.length, 19);
  for (const texture of report.textureReport) { assert.ok(texture.width <= 512 && texture.height <= 512); assert.ok(texture.afterBytes > 0); assert.ok(texture.source.endsWith('_Normal.png') || texture.source.endsWith('_ORM.png') ? texture.target.endsWith('.png') : texture.target.endsWith('.webp')); }
  assert.match(report.car.metadata.extras.license, /^CC-BY-4.0/); assert.equal(report.car.triangles, 11424);
  assert.equal(report.car.metadata.extras.source, 'https://sketchfab.com/3d-models/cyberpunk-car-b4301ff99d214d16a7a43708a5866bf0');
});

for (const character of report.characters) {
  test(`${character.id}: canonical joint consolidation preserves source Walk deformation and exports only one character`, async () => {
    const bytes = await readFile(`assets/characters/${character.source}`), parsed = parseCharacter(bytes), original = parsed.root;
    original.scale.setScalar(.01);
    const names = ['Head', 'Body', 'Legs', 'Feet'].map(p => `Punk_${p}`), before = skinSamples(original, 'Walk', [0, .23, .61], names);
    // Restore bind transforms before converting, including source armature animation.
    const selected = selectCharacter(original), after = skinSamples(selected.root, 'Walk');
    assert.equal(parsed.report.clips.length, 24); assert.equal(selected.parts.length, 4); assert.equal(selected.joints, 62); assert.equal(before.length, after.length);
    let worst = 0;
    for (let n = 0; n < before.length; n++) for (let axis = 0; axis < 3; axis++) worst = Math.max(worst, Math.abs(before[n][axis] - after[n][axis]));
    assert.ok(worst < .00001, `Source rig changed by ${worst} m`);
  });
  test(`${character.id}: optimized GLB keeps all five real clips and deformed surface samples within 2 mm`, async () => {
    await MeshoptDecoder.ready;
    const bytes = await readFile(`assets/models/neon-validation/${character.id}.glb`), loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const gltf = await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
    assert.deepEqual(gltf.animations.map(c => c.name).sort(), ['Walk', 'Idle', 'Idle_Neutral', 'Interact', 'Wave'].sort());
    const mixer = new THREE.AnimationMixer(gltf.scene), meshes = []; gltf.scene.traverse(o => { if (o.isSkinnedMesh) meshes.push(o); });
    assert.equal(meshes.length, 4); assert.equal(new Set(meshes.flatMap(m => m.skeleton.bones)).size, 62);
    const point = new THREE.Vector3(); let worst = 0;
    for (const clip of gltf.animations) {
      mixer.stopAllAction(); mixer.clipAction(clip).play();
      const expected = character.skinSamplesMetres[clip.name];
      for (const [step, time] of [0, .23, .61].entries()) {
        mixer.setTime(time); gltf.scene.updateMatrixWorld(true); const vertices = [];
        for (const mesh of meshes) { mesh.skeleton.update(); const weights = mesh.geometry.attributes.skinWeight; for (let i = 0; i < mesh.geometry.attributes.position.count; i++) { mesh.getVertexPosition(i, point).applyMatrix4(mesh.matrixWorld); assert.ok(point.toArray().every(Number.isFinite)); vertices.push(point.clone()); assert.ok(Math.abs(weights.getX(i) + weights.getY(i) + weights.getZ(i) + weights.getW(i) - 1) < .001); } }
        for (const value of expected.slice(step * 12, step * 12 + 12)) { point.fromArray(value); worst = Math.max(worst, Math.min(...vertices.map(v => v.distanceTo(point)))); }
      }
    }
    assert.ok(worst < .002, `Quantized skin differs by ${worst} m`); mixer.stopAllAction(); mixer.uncacheRoot(gltf.scene);
  });
}
