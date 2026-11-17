import * as THREE from 'three';
import {box} from '../MeshPrimitives.js';
import {STREET_ENDS} from './DenseLayout.js';
import {DESTINATIONS} from '../config.js';
import {batch} from '../StaticBatch.js';
// Source roads/paving are rendered by the GLB. Only gameplay wayfinding is added.
export function denseStreetFittings(scene,collision,m){
  const root=new THREE.Group();root.name='SourceStreetWayfinding';scene.add(root);
  for(const barrier of STREET_ENDS){
    box(root,m.yellow,barrier.width,.65,barrier.depth,barrier.x,.45,barrier.z);
    collision.addBox(barrier.x,barrier.z,barrier.width,barrier.depth,.9,0,barrier);
  }
  for(const d of DESTINATIONS){const z=Math.sign(d.bay.z)*2.9;
    for(const x of[d.bay.x-3.1,d.bay.x+3.1])box(root,m.paper,.1,.015,1.8,x,.055,z-Math.sign(z)*.7).castShadow=false;
    box(root,m.yellow,6.2,.015,.08,d.bay.x,.055,z).castShadow=false;
  }
  batch(root);return root;
}
