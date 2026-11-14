import * as THREE from 'three';
import { box, rounded, cylinder } from '../MeshPrimitives.js';
import { batch } from '../StaticBatch.js';
import { HQ_PROPS, HQ_CONTEXT } from './district-config.js';

// World-space reservations are inspectable independently of the art meshes.
// Full drivable/bay clearance + one metre, and the central entrance path, stay clear.
function cable(root,mat,points,radius=.035){const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));const mesh=new THREE.Mesh(new THREE.TubeGeometry(curve,24,radius,5,false),mat);root.add(mesh);return mesh;}
function graphic(root,m,text,sub,w,h,x,y,z,color='#39d9ef') { const mat=m.sign(text,{subtitle:sub,color,background:'#12232f'});mat.toneMapped=false;mat.userData.environmentGraphic=true;const face=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat);face.position.set(x,y,z);root.add(face); }

export class HQStreetscape {
  constructor(scene, facade, materials) {
    this.root=new THREE.Group();this.root.name='HQStreetDetails';scene.add(this.root);const root=this.root,n=facade.n,m=materials,leaves=m.assets.material(m.sage.clone());leaves.side=THREE.DoubleSide;
    for(const prop of HQ_PROPS){
      const g=new THREE.Group();g.position.set(prop.x,0,prop.z);g.rotation.y=Math.PI;g.userData.prop=prop.id;root.add(g);
      if(prop.type==='bench'){
        for(const x of[-1.35,1.35]){rounded(g,n.metal,.12,.48,.8,.025,x,.32,0);rounded(g,n.metal,.12,1.05,.10,.02,x,.64,-.32);}
        for(let i=0;i<6;i++)rounded(g,n.concrete,3.4,.08,.1,.02,0,.59,-.3+i*.12);
        for(let i=0;i<3;i++)rounded(g,n.dark,3.4,.10,.10,.02,0,.9+i*.16,-.33);
        box(g,n.cyan,3.0,.025,.035,0,.5,.36).castShadow=false;
      }else if(prop.type==='planter'){
        rounded(g,n.metal,1.25,.65,1.25,.07,0,.34,0);box(g,n.dark,1.1,.06,1.1,0,.68,0);
        for(let i=0;i<7;i++){const angle=i*2.4,shape=new THREE.Shape();shape.moveTo(-.09,0);shape.quadraticCurveTo(-.20,.7,0,1.3+(i%3)*.15);shape.quadraticCurveTo(.18,.65,.09,0);const mesh=new THREE.Mesh(new THREE.ShapeGeometry(shape),leaves);mesh.position.set(Math.cos(angle)*.25,.66,Math.sin(angle)*.25);mesh.rotation.y=angle;mesh.rotation.z=Math.cos(angle)*.25;g.add(mesh);}
      }else if(prop.type==='vending'){
        rounded(g,n.metal,1.05,2.25,.8,.06,0,1.18,0);rounded(g,n.dark,.87,1.5,.06,.02,0,1.38,.43);
        box(g,n.cyan,.025,1.5,.04,-.45,1.4,.49).castShadow=false;
        graphic(g,m,'ENVISION','COLLECT IDEAS',.78,.35,0,2.0,.48);
        for(let y=.94;y<1.75;y+=.3)for(let x=-.26;x<.3;x+=.26){rounded(g,n.concrete,.15,.20,.12,.02,x,y,.46);box(g,n.magenta,.1,.03,.13,x,y+.04,.48).castShadow=false;}
        box(g,n.dark,.63,.18,.09,0,.48,.43);graphic(g,m,'01','BROADCAST HOUSE',.56,.18,0,.28,.43,'#ffc66d');
      }else if(prop.type==='bin'){
        rounded(g,n.dark,.5,.85,.5,.06,0,.49,0);rounded(g,n.metal,.53,.06,.53,.025,0,.96,0);box(g,n.dark,.25,.02,.18,0,1.0,.05);
      }else if(prop.type==='barrier'){
        for(const side of[-1,1])cylinder(g,n.metal,.055,.82,side*.45,.45,0,10);rounded(g,n.metal,1.0,.11,.12,.04,0,.86,0);box(g,n.amber,.6,.03,.04,0,.87,.08).castShadow=false;
      }else if(prop.type==='lamp'){
        rounded(g,n.metal,.28,.14,.28,.03,0,.1,0);cylinder(g,n.metal,.075,7.0,0,3.6,0,10);box(g,n.metal,1.2,.10,.16,.45,7.1,0);rounded(g,n.metal,.76,.12,.42,.03,.9,7.04,0);box(g,n.amber,.62,.035,.30,.9,6.96,0).castShadow=false;
        box(g,n.cyan,.03,.9,.04,0,3.7,.09).castShadow=false;
      }
    }
    // Physical service infrastructure follows the building, not the roadway.
    cable(root,n.dark,[[-52.4,6.9,68],[-46,6.6,68],[-38,6.4,68],[-30,6.6,68],[-23.6,6.9,68]]);
    const roof=new THREE.Group();roof.position.copy(facade.root.position);roof.rotation.copy(facade.root.rotation);root.add(roof);
    for(const [x,y,z]of[[-8.6,17.6,0.5],[8.6,14.8,2.1]]){
      rounded(roof,n.metal,2.6,1.1,2,.08,x,y,z);for(let i=0;i<8;i++)box(roof,n.dark,2.2,.055,.06,x,y+.1+i*.08,z+1.03);
      for(const dx of[-.72,.72]){const fan=new THREE.Mesh(new THREE.TorusGeometry(.43,.035,5,16),n.dark);fan.rotation.x=-Math.PI/2;fan.position.set(x+dx,y+.6,z);roof.add(fan);}
      cylinder(roof,n.metal,.17,1.9,x+1.8,y+.35,z,10);cylinder(roof,n.dark,.23,.1,x+1.8,y+1.3,z,10);
    }
    cable(roof,n.dark,[[-12.5,19.4,3],[-7,17.9,1],[0,15.2,1],[8.6,15.5,2]],.05);
    // A ground-level civic direction marker is part of the environment only.
    const way=new THREE.Group();way.position.set(-21.5,0,67.8);way.rotation.y=Math.PI;root.add(way);cylinder(way,n.metal,.06,3.0,0,1.5,0,10);rounded(way,n.dark,2.4,.78,.15,.04,0,2.6,0);graphic(way,m,'HQ ←','01 / CITY LOOP',2.2,.55,0,2.65,.1);
    batch(root);
  }
  installContext(source,placements=HQ_CONTEXT) {
    source.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(source,true),center=bounds.getCenter(new THREE.Vector3()),translation=new THREE.Matrix4().makeTranslation(-center.x,-bounds.min.y,-center.z),matrix=new THREE.Matrix4(),rotation=new THREE.Quaternion(),scale=new THREE.Vector3();
    source.traverse(o=>{if(!o.isMesh)return;const instances=new THREE.InstancedMesh(o.geometry,o.material,placements.length);instances.name='HQContextInstances';instances.castShadow=false;instances.receiveShadow=false;
      placements.forEach((p,i)=>{rotation.setFromAxisAngle(new THREE.Vector3(0,1,0),p.yaw);scale.setScalar(p.scale);matrix.compose(new THREE.Vector3(p.x,0,p.z),rotation,scale).multiply(translation).multiply(o.matrixWorld);instances.setMatrixAt(i,matrix);});instances.computeBoundingSphere();this.root.add(instances);
    });
  }
}
