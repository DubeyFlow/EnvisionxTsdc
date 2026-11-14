// Validated MegaKit atlases are shared across shells, including the higher
// resolution colour maps. Keep UV channel/transforms/colour spaces independent.
const key=t=>[t.name,t.colorSpace,t.channel,t.wrapS,t.wrapT,t.flipY,...t.offset.toArray(),...t.repeat.toArray(),t.rotation].join('|');
export function shareTextures(reference,incoming){
  const library=new Map(),removed=new Set(),retainedImages=new Set();
  reference.traverse(o=>{for(const m of [].concat(o.material||[]))for(const t of Object.values(m))if(t?.isTexture&&t.name)library.set(key(t),t);});
  let shared=0;
  incoming.traverse(o=>{for(const m of [].concat(o.material||[]))for(const[property,t]of Object.entries(m))if(t?.isTexture&&library.has(key(t))){const cached=library.get(key(t));if(t!==cached){m[property]=cached;removed.add(t);shared++;}}});
  for(const root of[reference,incoming])root.traverse(o=>{for(const m of [].concat(o.material||[]))for(const t of Object.values(m))if(t?.isTexture)retainedImages.add(t.image);});
  for(const t of removed){t.dispose();if(!retainedImages.has(t.image))t.image?.close?.();}
  return{sharedSlots:shared,removedTextures:removed.size};
}
