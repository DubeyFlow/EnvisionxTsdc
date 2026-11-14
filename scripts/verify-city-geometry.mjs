// Offline CPU geometry check using the same pinned Three.js as the browser.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import assert from 'node:assert/strict';
import { DESTINATIONS } from '../src/city/config.js';
{
  assert.equal(THREE.REVISION, '170');
  const { buildLandmark } = await import('../src/city/Landmarks.js');
  const { buildStreet, buildCar } = await import('../src/city/Geometry.js');
  const { RoadNetwork } = await import('../src/city/RoadNetwork.js');
  const m = {}; for (const name of ['paper', 'ink', 'yellow', 'red', 'sage', 'concrete', 'glass', 'roof', 'steel', 'road', 'lawn', 'rubber', 'white']) m[name] = new THREE.MeshStandardMaterial();
  m.assets = { material: value => value };
  m.sign = text => { const material = new THREE.MeshBasicMaterial(); material.userData.text = text; return material; };
  const report = [];
  for (const store of DESTINATIONS) {
    const root = buildLandmark(store, m); root.updateMatrixWorld(true);
    const entrance = root.getObjectByName('Entrance').getWorldPosition(new THREE.Vector3());
    assert.ok(entrance.distanceTo(new THREE.Vector3(store.entrance.x, store.entrance.y, store.entrance.z)) < 1e-6, `${store.id} entrance alignment`);
    assert.equal(root.getObjectByName('StoreSign').material.userData.text, store.sign);
    const buckets = new Map(); let triangles = 0;
    root.traverse(o => { if (!o.isMesh) return; triangles += (o.geometry.index?.count || o.geometry.attributes.position.count) / 3; assert.ok(o.geometry.attributes.position.array.every(Number.isFinite)); if (!buckets.has(o.material)) buckets.set(o.material, []); buckets.get(o.material).push(o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()); });
    for (const geometries of buckets.values()) { const merged = mergeGeometries(geometries); assert.ok(merged, `${store.id} batching`); merged.dispose(); geometries.forEach(g => g.dispose()); }
    const box = new THREE.Box3().setFromObject(root), size = box.getSize(new THREE.Vector3());
    assert.ok(size.x <= store.width + 1 && size.z <= store.depth + 1, `${store.id} declared footprint`);
    report.push({ id: store.id, architecture: store.architecture, triangles, materialBatches: buckets.size, entranceAligned: true });
    root.traverse(o => o.geometry?.dispose());
  }
  const street = new THREE.Group(); buildStreet(street, new RoadNetwork(), m); street.updateMatrixWorld(true);
  const roadBuckets = new Map(); street.traverse(o => { if (!o.isMesh) return; assert.ok(o.geometry.attributes.position.array.every(Number.isFinite)); if (!roadBuckets.has(o.material)) roadBuckets.set(o.material, []); roadBuckets.get(o.material).push(o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()); });
  for (const parts of roadBuckets.values()) { const merged = mergeGeometries(parts); assert.ok(merged, 'Street batching'); merged.dispose(); parts.forEach(g => g.dispose()); }
  globalThis.matchMedia = () => ({ matches: false });
  const car = buildCar(m); for (const firstPerson of [true, false]) car.update({ x: 0, z: 68, yaw: 1, speed: 3, steer: .2, wheel: 20, acceleration: 1, braking: true }, firstPerson, 1 / 60);
  const { DrivingCamera } = await import('../src/city/DrivingCamera.js');
  const { CollisionWorld } = await import('../src/city/CollisionWorld.js');
  const { CityIntroTour,INTRO_DURATION } = await import('../src/city/intro/CityIntroTour.js');
  const collision = new CollisionWorld(new RoadNetwork()); for (const d of DESTINATIONS) collision.addBox(d.x,d.z,d.width,d.depth,d.height+3);
  const camera = new THREE.PerspectiveCamera(50,1,.08,500), rig = new DrivingCamera(camera,false,collision), pose = {x:0,z:68,yaw:0,speed:0};
  rig.update(pose,0); const end = rig.drivingView(pose), tour = new CityIntroTour(collision.roads,collision,pose,end);
  for (let i=0;i<=INTRO_DURATION*60;i++) { rig.scripted=tour.sample(i/60); rig.update(pose,1/60); assert.ok(camera.position.toArray().every(Number.isFinite)); }
  rig.release(end); rig.update(pose,1/60); assert.ok(camera.position.distanceTo(new THREE.Vector3(end.position.x,end.position.y,end.position.z))<1e-8);
  console.log(`Intro: ${INTRO_DURATION*60+1} scripted camera samples and exact driving handoff verified with Three.js r170 (CPU only).`);
  assert.equal(car.root.position.z, 68); street.traverse(o => o.geometry?.dispose()); car.root.traverse(o => o.geometry?.dispose());
  assert.equal(report.length, 8); console.log(JSON.stringify({ engine: 'Three.js r170 (CPU only)', landmarks: report, totalLandmarkTriangles: report.reduce((n, s) => n + s.triangles, 0), streetMaterialBatches: roadBuckets.size, carConstructedAndUpdatedInBothModes: true, renderedPixelTest: false }, null, 2));
}
