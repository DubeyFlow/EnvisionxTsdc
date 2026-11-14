/* =========================================================================
   ENVISION / MODEL LOADER
   Optional GLB slots for the future LiDAR / photogrammetry TSDC twin.
   The config keeps geometry and interaction separate:

     building.shellModel   → whole-building exterior shell
     floor.model           → one floor envelope (floor-local origin)
     room.interiorModel    → one room interior (room-local origin)

   All slots are null in Prototype 01. If a file is missing or invalid the
   procedural campus remains in place; navigation never depends on a GLB.
   Units are metres and the GLB origin is the slot origin.
   ========================================================================= */

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const isSafePath = (path) => typeof path === 'string'
  && path.length > 0
  && !path.startsWith('javascript:', 0)
  && !path.includes('\0');

export class ModelLoader {
  constructor({ onStatus = () => {} } = {}) {
    this.onStatus = onStatus;
    this.loader = new GLTFLoader();
    this.cache = new Map();
    this.pending = new Map();
    this.failed = new Set();
    this.disposed = false;
  }

  /**
   * Load one slot. Returns a THREE.Group wrapper or null.
   * A missing path is a valid, silent "use the procedural fallback" state.
   */
  async load(path, label = 'model') {
    if (this.disposed || !isSafePath(path)) return null;
    if (this.cache.has(path)) return this.cache.get(path);
    if (this.failed.has(path)) return null;
    if (this.pending.has(path)) return this.pending.get(path);

    this.onStatus({ status: 'loading', path, label });

    const promise = new Promise((resolve) => {
      this.loader.load(
        path,
        (gltf) => {
          if (this.disposed) {
            disposeObject(gltf.scene);
            resolve(null);
            return;
          }
          const wrapper = new THREE.Group();
          wrapper.name = `scan:${label}`;
          wrapper.userData.modelPath = path;
          wrapper.userData.modelLabel = label;
          gltf.scene.name = `${label}:source`;
          gltf.scene.traverse((object) => {
            if (!object.isMesh) return;
            object.castShadow = true;
            object.receiveShadow = true;
            object.frustumCulled = true;
          });
          wrapper.add(gltf.scene);
          this.cache.set(path, wrapper);
          this.pending.delete(path);
          this.onStatus({ status: 'ready', path, label });
          resolve(wrapper);
        },
        (event) => {
          if (!event?.total) return;
          this.onStatus({
            status: 'progress',
            path,
            label,
            loaded: event.loaded,
            total: event.total,
            ratio: Math.min(1, event.loaded / event.total),
          });
        },
        (error) => {
          this.pending.delete(path);
          this.failed.add(path);
          this.onStatus({ status: 'error', path, label, error });
          console.warn(`[ENVISION] Model slot "${label}" failed to load; procedural geometry stays active.`, error);
          resolve(null);
        }
      );
    });

    this.pending.set(path, promise);
    return promise;
  }

  /** Whole-building shell, if the building config supplies one. */
  loadBuildingShell(building) {
    if (!building?.shellModel) return Promise.resolve(null);
    return this.load(building.shellModel, `shell:${building.id}`);
  }

  /** One floor envelope, if the floor config supplies one. */
  loadFloorModel(floor) {
    if (!floor?.model) return Promise.resolve(null);
    return this.load(floor.model, `floor:${floor.id}`);
  }

  /** One room interior, loaded lazily when the room is entered. */
  loadRoomInterior(room) {
    if (!room?.interiorModel) return Promise.resolve(null);
    return this.load(room.interiorModel, `interior:${room.id}`);
  }

  /** Preload only the slots that are actually configured. */
  async preloadShells(buildings = []) {
    const results = [];
    for (const building of buildings) {
      if (!building.shellModel) continue;
      const model = await this.loadBuildingShell(building);
      if (model) results.push({ building, model });
    }
    return results;
  }

  dispose() {
    this.disposed = true;
    this.pending.clear();
    for (const model of this.cache.values()) disposeObject(model);
    this.cache.clear();
    this.failed.clear();
  }
}

function disposeObject(root) {
  if (!root) return;
  root.traverse((object) => {
    object.geometry?.dispose?.();
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of materials) {
      if (!material) continue;
      material.map?.dispose?.();
      material.normalMap?.dispose?.();
      material.roughnessMap?.dispose?.();
      material.metalnessMap?.dispose?.();
      material.aoMap?.dispose?.();
      material.emissiveMap?.dispose?.();
      material.dispose?.();
    }
  });
}

export default ModelLoader;
