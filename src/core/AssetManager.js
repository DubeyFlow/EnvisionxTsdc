import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/**
 * Asset registry for GLB/GLTF models.
 * - exists(): cheap availability check (HEAD, falls back to ranged GET)
 * - load(): on-demand, cached, de-duplicated while in flight, reports progress
 * - release(): disposes GPU resources and evicts from cache
 */
export class AssetManager {
  constructor() {
    this.loader = new GLTFLoader();
    this.cache = new Map();     // url -> gltf
    this.inflight = new Map();  // url -> Promise<gltf>
  }

  async exists(url) {
    if (!url) return false;
    if (this.cache.has(url)) return true;
    try {
      const res = await fetch(url, { method: 'HEAD', cache: 'no-store' });
      if (res.ok) return true;
      if (res.status === 405 || res.status === 501) {
        // Host doesn't support HEAD: request one byte instead.
        const r = await fetch(url, { headers: { Range: 'bytes=0-0' }, cache: 'no-store' });
        return r.ok;
      }
      return false;
    } catch {
      return false;
    }
  }

  /** @param {(fraction:number|null, loaded:number)=>void} [onProgress] fraction is null when size is unknown */
  load(url, onProgress) {
    if (this.cache.has(url)) {
      onProgress?.(1, 0);
      return Promise.resolve(this.cache.get(url));
    }
    if (this.inflight.has(url)) return this.inflight.get(url);

    const p = new Promise((resolve, reject) => {
      this.loader.load(
        url,
        (gltf) => {
          this.cache.set(url, gltf);
          this.inflight.delete(url);
          onProgress?.(1, 0);
          resolve(gltf);
        },
        (e) => onProgress?.(e.lengthComputable && e.total ? e.loaded / e.total : null, e.loaded),
        (err) => {
          this.inflight.delete(url);
          reject(new Error(`Could not load ${url}: ${err?.message || err}`));
        }
      );
    });
    this.inflight.set(url, p);
    return p;
  }

  /** Parse an in-memory GLB (local drag-and-drop preview). Not cached. */
  parse(arrayBuffer) {
    return new Promise((resolve, reject) => this.loader.parse(arrayBuffer, '', resolve, reject));
  }

  release(url) {
    const gltf = this.cache.get(url);
    if (!gltf) return;
    disposeObject(gltf.scene);
    this.cache.delete(url);
  }
}

export function disposeObject(root) {
  root.traverse((obj) => {
    obj.geometry?.dispose();
    const mats = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : [];
    for (const m of mats) {
      for (const key in m) {
        const v = m[key];
        if (v && v.isTexture) v.dispose();
      }
      m.dispose();
    }
  });
}
