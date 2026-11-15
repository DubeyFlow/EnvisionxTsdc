import * as THREE from 'three';
import {box,rounded,cylinder} from '../MeshPrimitives.js';
import {batch} from '../StaticBatch.js';
import {createNeonMaterials} from './NeonMaterials.js';

// Street dressing only: the road graph, parking and collision proxies stay put.
export class CityEnvironment {
  constructor(scene,materials,destinations){
    const root=this.root=new THREE.Group(),n=createNeonMaterials(materials);root.name='CityWideStreetDetails';scene.add(root);
    // Connected precinct paving joins the inner blocks to the existing walkways.
    for(const[x,z,w,d]of[[-39,26,38,21],[43,26,42,21],[-38,-27,52,23],[35,-27,50,23]]){
      box(root,n.concrete,w,.12,d,x,0,z);for(let i=-Math.floor(w/2)+2;i<w/2;i+=3)box(root,n.dark,.025,.012,d,x+i,.068,z).castShadow=false;
      box(root,n.cyan,w-2,.025,.045,x,.08,z+(z>0?-1:1)*(d/2-.4)).castShadow=false;
    }
    // The arrival plaza becomes a civic signal court, within its existing slab.
    for(const x of[-18,18]){box(root,n.dark,.5,.18,22,x,.16,29);box(root,n.cyan,.06,.025,21,x,.27,29).castShadow=false;}
    for(const z of[19,23,27,31,35,39])box(root,n.dark,36,.012,.035,0,.098,z).castShadow=false;
    for(const x of[-15,15]){cylinder(root,n.metal,.065,7,x,3.5,20,10);box(root,n.metal,3,.15,.6,x,7,20);box(root,n.amber,2.8,.04,.5,x,6.9,20).castShadow=false;}
    // Existing roadside tree trunks now carry narrow, layered night planting.
    const leaf=materials.assets.material(n.concrete.clone());leaf.color.set('#3c756e');leaf.side=THREE.DoubleSide;
    for(const [x,z]of[[-58,25],[58,25],[-58,-25],[58,-25],[-16,-26],[16,-26],[20,30],[-20,30]]){
      rounded(root,n.metal,1.6,.45,1.6,.04,x,.25,z);box(root,n.dark,1.4,.05,1.4,x,.5,z);
      for(let i=0;i<9;i++){const angle=i*2.4,shape=new THREE.Shape();shape.moveTo(0,0);shape.quadraticCurveTo(-1,1.1,-.1,2.8);shape.quadraticCurveTo(.7,1.5,0,0);const mesh=new THREE.Mesh(new THREE.ShapeGeometry(shape),leaf);mesh.position.set(x,2.9+(i%3)*.15,z);mesh.rotation.y=angle;mesh.rotation.z=Math.sin(angle)*.5;root.add(mesh);}
    }
    for(const d of destinations){
      if(d.id==='hq')continue;const g=new THREE.Group(),side=['E','W'].includes(d.front),w=side?d.depth:d.width,f=((side?d.width:d.depth)-4)/2;g.position.set(d.x,0,d.z);g.rotation.y={N:Math.PI,S:0,E:Math.PI/2,W:-Math.PI/2}[d.front];root.add(g);
      const accent=d.id==='tsdc'||d.id==='schedule'?n.amber:d.id==='events'||d.id==='media'?n.magenta:n.cyan;
      for(const s of[-1,1]){const x=s*(w/2-1.4);rounded(g,n.metal,.55,.14,.55,.04,x,.1,f+.65);cylinder(g,n.metal,.065,6,x,3,f+.65,10);box(g,n.metal,.9,.1,.5,x,6,f+.65);box(g,accent,.75,.035,.4,x,5.93,f+.65).castShadow=false;box(g,accent,.035,.7,.04,x,2.3,f+.73).castShadow=false;}
      // Street terminal, ventilation and a sheltered notice board beside the entry.
      rounded(g,n.metal,.75,1.9,.6,.07,-4.3,1.0,f-.1);box(g,n.dark,.58,.9,.05,-4.3,1.25,f+.23);box(g,accent,.48,.06,.06,-4.3,1.5,f+.27).castShadow=false;
      for(let y=.5;y<1;y+=.13)box(g,n.dark,.5,.04,.06,-4.3,y,f+.23);
      for(const s of[-1,1])for(let i=0;i<3;i++)box(g,n.metal,.18,.07,.8,s*(w/2-3)+i*.4,.18,f+.8);
    }
    batch(root);root.traverse(o=>{if(o.isMesh)o.castShadow=false;});
  }
}
