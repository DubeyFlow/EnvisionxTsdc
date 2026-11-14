import { mediaUrl } from '../../city/content/Html.js';

// Loader injection keeps 2D navigation independent of Three.js and permits the
// existing city asset owner/renderer to host future approved scans.
export class CampusModels {
  constructor(index, { load, release = asset => asset?.dispose?.() } = {}) {
    this.index = index; this.loader = load; this.release = release; this.pending = new Map(); this.assets = new Set(); this.disposed = false;
  }
  descriptor(id) { return this.index.rooms.get(id)?.room.model || this.index.floors.get(id)?.floor.model || this.index.buildings.get(id)?.model || null; }
  available(id) { const d = this.descriptor(id); return !!(d?.status === 'verified' && d.alignment === 'verified' && mediaUrl(d.src) && /\.glb(?:\?|$)/i.test(d.src)); }
  async request(id, { signal } = {}) {
    if (this.disposed || signal?.aborted || !this.loader || !this.available(id)) return null;
    const descriptor = this.descriptor(id), url = mediaUrl(descriptor.src);
    if (!this.pending.has(url)) this.pending.set(url, Promise.resolve().then(() => this.loader(url, descriptor)).then(asset => {
      if (asset && this.disposed) { this.release(asset); return null; }
      if (asset) this.assets.add(asset); return asset;
    }).catch(() => { this.pending.delete(url); return null; }));
    const asset = await this.pending.get(url); return signal?.aborted || this.disposed ? null : asset;
  }
  dispose() { if (this.disposed) return; this.disposed = true; this.assets.forEach(asset => this.release(asset)); this.assets.clear(); this.pending.clear(); }
}
