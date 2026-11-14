import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Metre-based UVs prevent a small brick/trim texture stretching across a facade.
export function metricUV(geometry) {
  const p=geometry.attributes.position,n=geometry.attributes.normal,uv=[];
  for(let i=0;i<p.count;i++){const x=Math.abs(n.getX(i)),y=Math.abs(n.getY(i)),z=Math.abs(n.getZ(i));uv.push(y>=x&&y>=z?p.getX(i):x>=z?p.getZ(i):p.getX(i),y>=x&&y>=z?p.getZ(i):p.getY(i));}
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));return geometry;
}
export function box(parent,material,w,h,d,x=0,y=0,z=0){const mesh=new THREE.Mesh(metricUV(new THREE.BoxGeometry(w,h,d)),material);mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);return mesh;}
export function rounded(parent,material,w,h,d,r=.03,x=0,y=0,z=0){const mesh=new THREE.Mesh(metricUV(new RoundedBoxGeometry(w,h,d,1,Math.min(r,w/3,h/3,d/3))),material);mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);return mesh;}
export function cylinder(parent,material,radius,height,x,y,z,sides=16){const mesh=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,height,sides),material);mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);return mesh;}
