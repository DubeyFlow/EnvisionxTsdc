import * as THREE from 'three';
// Match the path data with an actual pedestrian surface; no vehicle road edits.
export function pedestrianPaving(network,material){
  const positions=[],normals=[],uvs=[],vertex=(x,z)=>{positions.push(x,.14,z);normals.push(0,1,0);uvs.push(x,z);};
  const side=(a,b)=>{const length=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=-(b[1]-a[1])/length,nz=(b[0]-a[0])/length,points=[[a[0],.14,a[1]],[a[0],-.06,a[1]],[b[0],-.06,b[1]],[b[0],.14,b[1]]];for(const i of[0,1,2,0,2,3]){positions.push(...points[i]);normals.push(nx,0,nz);uvs.push(points[i][0],points[i][2]);}};
  for(const{a,b,width}of network.edges){const length=Math.hypot(b.x-a.x,b.z-a.z),nx=-(b.z-a.z)/length*width/2,nz=(b.x-a.x)/length*width/2,points=[[a.x+nx,a.z+nz],[b.x+nx,b.z+nz],[b.x-nx,b.z-nz],[a.x-nx,a.z-nz]];for(const i of[0,1,2,0,2,3])vertex(...points[i]);side(points[0],points[1]);side(points[2],points[3]);}
  for(const node of network.nodes.values())for(let i=0;i<12;i++){const a=i/12*Math.PI*2,b=(i+1)/12*Math.PI*2,p=[node.x+Math.cos(b)*.9,node.z+Math.sin(b)*.9],q=[node.x+Math.cos(a)*.9,node.z+Math.sin(a)*.9];vertex(node.x,node.z);vertex(...p);vertex(...q);side(p,q);}
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));const mesh=new THREE.Mesh(geometry,material);mesh.name='PedestrianSidewalkConnections';mesh.receiveShadow=true;return mesh;
}
