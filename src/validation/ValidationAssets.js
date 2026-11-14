import { AssetRegistry } from '../city/AssetRegistry.js';
function disposeEntry(entry) {
  const skeletons = new Set(), images = new Set();
  entry.gltf?.scene.traverse(o => { if (o.skeleton) skeletons.add(o.skeleton); for (const m of [].concat(o.material || [])) for (const v of Object.values(m)) if (v?.isTexture && v.image?.close) images.add(v.image); });
  skeletons.forEach(s => s.dispose()); entry.owner.dispose(); images.forEach(image => image.close());
}
// At most two completed models remain cached. The city registry and session are
// never instantiated here. Its existing codecs/ownership implementation is reused.
export class ValidationAssets {
  constructor(renderer) { this.shared = new AssetRegistry(); this.shared.configure(renderer); this.entries = new Map(); this.disposed = false; this.loads = new Map(); }
  async load(url) {
    if (this.disposed) throw Error('Validation session closed');
    let entry = this.entries.get(url);
    if (!entry) {
      const owner = new AssetRegistry({ getLoader: () => this.shared.loader() });
      entry = { owner, url }; this.entries.set(url, entry); this.loads.set(url, (this.loads.get(url) || 0) + 1);
      entry.promise = (async () => {
        const response = await fetch(new URL(url, document.baseURI), { signal: owner.abort.signal }); if (!response.ok) throw Error(`Asset HTTP ${response.status}`);
        const bytes = await response.arrayBuffer(), loader = await owner.loader();
        const gltf = await loader.parseAsync(bytes, new URL('.', new URL(url, document.baseURI)).href);
        if (this.disposed || owner.disposed) { const late = new AssetRegistry(); late.own(gltf.scene); disposeEntry({ owner: late, gltf }); throw Error('Validation session closed'); }
        owner.own(gltf.scene); entry.gltf = gltf;
        entry.bytes = bytes.byteLength; return entry;
      })().catch(error => { owner.dispose(); if (this.entries.get(url) === entry) this.entries.delete(url); throw error; });
    }
    this.entries.delete(url); this.entries.set(url, entry); return entry.promise;
  }
  trim(active) { for (const [url, entry] of this.entries) if (this.entries.size > 2 && entry.gltf && url !== active) { disposeEntry(entry); this.entries.delete(url); } }
  dispose() { if (this.disposed) return; this.disposed = true; for (const e of this.entries.values()) disposeEntry(e); this.entries.clear(); this.shared.dispose(); }
}
