import * as THREE from 'three';
import {box,rounded,cylinder} from '../MeshPrimitives.js';
import {batch} from '../StaticBatch.js';
import {createNeonMaterials} from './NeonMaterials.js';

// These original modules follow the very same visibility/LOD as their GLB shell.
export function blockDetails(asset,variant,library,materials){
  const root=new THREE.Group(),n=createNeonMaterials(materials),bounds=new THREE.Box3().setFromObject(library.get(asset,'full'),true),size=bounds.getSize(new THREE.Vector3()),w=size.x,d=size.z,h=size.y,low=variant.startsWith('low-'),accent=asset==='medium'?n.magenta:n.cyan;
  box(root,accent,w*.72,.055,.065,0,h+.05,d*.43).castShadow=false;
  for(const s of[-1,1]){box(root,n.metal,.18,Math.min(h-4,12),.24,s*(w/2-.65),h*.53,d/2+.12);box(root,accent,.055,Math.min(h-5,10),.07,s*(w/2-.65),h*.53,d/2+.27).castShadow=false;}
  rounded(root,n.metal,w*.67,.24,1.8,.04,0,3.9,d/2-.2);box(root,n.amber,w*.6,.04,.09,0,3.76,d/2+.7).castShadow=false;
  if(!low){
    rounded(root,n.metal,2.1,.75,1.7,.03,-w*.2,h+.4,0);for(let i=0;i<5;i++)box(root,n.dark,1.7,.05,.08,-w*.2,h+.2+i*.1,.88);
    cylinder(root,n.metal,.04,2.8,w*.25,h+1.4,-d*.18,8);box(root,n.amber,.1,.22,.1,w*.25,h+2.8,-d*.18).castShadow=false;
    rounded(root,n.dark,1.1,4.4,.28,.04,w/2-.8,7.2,d/2+.30);for(let i=0;i<4;i++)box(root,accent,.65,.07,.06,w/2-.8,5.8+i*.85,d/2+.48).castShadow=false;
  }
  batch(root);materials.assets.own(root);return root;
}
