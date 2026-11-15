// Owns resources for exactly one city session. Null slots never trigger requests.
export class AssetRegistry {
  constructor({getLoader=null}={}) { this.pending = new Map(); this.roots = new Set(); this.materials = new Set(); this.scopes=new Set();this.getLoader=getLoader;this.disposed = false; this.abort=new AbortController(); }
  configure(renderer){this.renderer=renderer;}
  material(value) { this.materials.add(value); return value; }
  own(root) { this.roots.add(root); return root; }
  async loader(){
    if(this.getLoader)return this.getLoader();
    if(!this.loaderPromise)this.loaderPromise=(async()=>{
      const [{GLTFLoader},{MeshoptDecoder}]=await Promise.all([import('three/addons/loaders/GLTFLoader.js'),import('../../assets/vendor/meshopt/meshopt_decoder.module.js')]);
      await MeshoptDecoder.ready;const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
      if(this.renderer){const {KTX2Loader}=await import('three/addons/loaders/KTX2Loader.js');if(this.disposed)throw Error('Session ended');this.ktx2=new KTX2Loader().setTranscoderPath(new URL('../../assets/vendor/basis/',import.meta.url).href).setWorkerLimit(2).detectSupport(this.renderer);loader.setKTX2Loader(this.ktx2);}
      return loader;
    })();return this.loaderPromise;
  }
  interiorScope(signal){
    const child=new AssetRegistry({getLoader:()=>this.loader()}),scope={
      load:async descriptor=>{if(child.disposed||this.disposed||descriptor?.status!=='verified'||descriptor.alignment!=='verified')return null;const src=mediaUrl(descriptor.src);return src&&/\.glb(?:\?|$)/i.test(src)?child.model(src):null;},
      dispose:()=>{signal?.removeEventListener('abort',scope.dispose);for(const root of child.roots)root.removeFromParent?.();child.dispose();this.scopes.delete(scope);},
    };this.scopes.add(scope);if(this.disposed||signal?.aborted)scope.dispose();else signal?.addEventListener('abort',scope.dispose,{once:true});return scope;
  }
  releaseGeometry(root){
    root.removeFromParent?.();this.roots.delete(root);const retained=new Set();for(const other of this.roots)other.traverse(o=>{if(o.geometry)retained.add(o.geometry);});
    const released=new Set();root.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.geometry&&!retained.has(o.geometry)&&!released.has(o.geometry)){released.add(o.geometry);o.geometry.dispose();}});
  }
  async model(url) {
    if (!url || this.disposed) return null;
    if (!this.pending.has(url)) this.pending.set(url, (async () => {
      try {
        const loader=await this.loader();if(this.disposed)return null;
        const resolved=new URL(url,globalThis.document?.baseURI||import.meta.url),response=await fetch(resolved,{signal:this.abort.signal});if(!response.ok)throw Error(`Model HTTP ${response.status}`);
        const bytes=await response.arrayBuffer();if(this.disposed)return null;
        const gltf = await loader.parseAsync(bytes,new URL('.',resolved).href);
        if (this.disposed) { disposeResources([gltf.scene]); return null; }
        gltf.scene.animations=gltf.animations||[];return this.own(gltf.scene);
      } catch (error) { if(!this.disposed)console.warn('[City] Optional model unavailable; temporary geometry remains.', url, error); return null; }
    })());
    return this.pending.get(url);
  }
  dispose() { if (this.disposed) return; this.disposed = true;this.abort.abort();for(const scope of [...this.scopes])scope.dispose();this.ktx2?.dispose(); disposeResources(this.roots, this.materials); this.roots.clear(); this.materials.clear(); this.pending.clear(); }
}
function disposeResources(roots, extra = []) {
  const geometries = new Set(), materials = new Set(extra), textures = new Set();
  const instances=new Set();for (const root of roots) root.traverse(o => { if(o.isInstancedMesh)instances.add(o);if (o.geometry) geometries.add(o.geometry); for (const m of [].concat(o.material || [])) materials.add(m); });
  instances.forEach(o=>o.dispose());
  for (const m of materials) for (const v of Object.values(m)) if (v?.isTexture) textures.add(v);
  const bitmaps=new Set();for(const t of textures)if(t.image?.close)bitmaps.add(t.image);
  textures.forEach(t => t.dispose()); materials.forEach(m => m.dispose()); geometries.forEach(g => g.dispose());bitmaps.forEach(image=>image.close());
}
import { mediaUrl } from './content/Html.js';
