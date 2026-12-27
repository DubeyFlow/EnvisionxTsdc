import * as THREE from 'three';
import { batch } from '../StaticBatch.js';
import { beam, block, box, subset } from './Design.js';

// Each tower has a different section and silhouette. The skins stay on the
// building side of the existing pavement, independently of the road colliders.
const profiles=[
  {height:.77,step:3.3,curve:.83,shoulder:.63,crown:.58,lean:-.12,skin:'stone',rhythm:2},
  {height:.60,step:3.7,curve:.98,shoulder:.88,crown:.47,lean:.1,skin:'cladding',rhythm:3},
  {height:.65,step:3.45,curve:.55,shoulder:.62,crown:.82,lean:-.02,skin:'cladding',rhythm:2},
  {height:.48,step:3.65,curve:.85,shoulder:.81,crown:.72,lean:.13,skin:'stone',rhythm:4},
  {height:.55,step:4.35,curve:.62,shoulder:.75,crown:.56,lean:-.10,skin:'cladding',rhythm:2},
  {height:.59,step:3.55,curve:.82,shoulder:.82,crown:.48,lean:.06,skin:'stone',rhythm:3},
];

function section(y,w,d,curve,offset=0) {
  const cutX=w*curve*.23,cutZ=d*curve*.23;
  // Chamfer transitions use two additional facets to catch grazing light.
  const corners=[[-1,-1],[-1,1],[1,1],[1,-1]];
  return corners.flatMap(([sx,sz],i)=>{
    const points=[[sx*(w-cutX),sz*d],[sx*(w-cutX*.28),sz*(d-cutZ*.28)],[sx*w,sz*(d-cutZ)]];
    if(i%2)points.reverse();
    return points.map(([x,z])=>new THREE.Vector3(x+offset,y,z));
  });
}

function band(root,mat,bottom,top,cap=false) {
  const vertices=[],uv=[];
  const push=(p,u,v)=>{vertices.push(p.x,p.y,p.z);uv.push(u,v);};
  for(let i=0;i<bottom.length;i++) {
    const j=(i+1)%bottom.length,a=bottom[i],b=bottom[j],c=top[j],d=top[i],w=a.distanceTo(b)/3,h=a.distanceTo(d)/3;
    push(a,0,0);push(b,w,0);push(d,0,h);push(b,w,0);push(c,w,h);push(d,0,h);
  }
  if(cap){
    const centre=top.reduce((sum,p)=>sum.add(p),new THREE.Vector3()).multiplyScalar(1/top.length);
    for(let i=0;i<top.length;i++)for(const p of [centre,top[i],top[(i+1)%top.length]])push(p,p.x/4,p.z/4);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.computeVertexNormals();
  const mesh=new THREE.Mesh(geometry,mat);mesh.receiveShadow=true;root.add(mesh);
}

function glazing(shell,m,outline,upper,level,index) {
  for(const side of [2,5,8,11]) {
    const end=(side+1)%outline.length,a=outline[side],b=outline[end];
    const out=new THREE.Vector3(a.z-b.z,0,b.x-a.x).normalize().multiplyScalar(.045);
    const columns=Math.max(3,Math.round(a.distanceTo(b)/2.15));
    const lower=(t,y)=>outline[side].clone().lerp(b,t).add(out).add(new THREE.Vector3(0,y,0));
    for(let i=0;i<=columns;i++) {
      const t=i/columns,base=lower(t,0),head=upper[side].clone().lerp(upper[end],t).add(out);
      beam(shell,m.trim,base.toArray(),head.toArray(),i%3===0?.12:.055,.16);
      if(i===columns || (i*7+level*3+side+index)%11>3)continue;
      const left=lower((i+.13)/columns,.38),right=lower((i+.86)/columns,.38);
      beam(shell,(i+level+index)%3?m.windowGlow:m.windowCool,left.toArray(),right.toArray(),.21,.055);
    }
  }
}

export function buildTower(root,b,index,m) {
  const design=profiles[index%profiles.length],shell=subset(root,`Curtain wall ${index+1}`,b.x,0,b.z);
  const height=b.height*design.height,w=b.width/2,d=b.depth/2;
  const at=(y,lip=0)=>{
    const rise=y/height,shoulder=THREE.MathUtils.smoothstep(rise,.41,.66),roof=THREE.MathUtils.smoothstep(rise,.77,1);
    const width=w*(.91-shoulder*(1-design.shoulder)*.63-roof*(1-design.crown)*.69),depth=d*(.92-shoulder*.12-roof*.14);
    return section(y,width+lip,depth+lip,design.curve,w*design.lean*rise);
  };
  const base=5.8,top=height-2.2,walls=m[design.skin];
  band(shell,m.stone,section(0,w,d,design.curve),section(3.9,w,d,design.curve));
  band(shell,m.trim,section(3.9,w,d,design.curve),at(base),true);
  const floors=Math.ceil((top-base)/design.step),step=(top-base)/floors;
  for(let floor=0;floor<floors;floor++) {
    const y=base+floor*step,belts=floor%design.rhythm===0;
    const glassLow=at(y+.45,-.2),glassHigh=at(y+step-.42,-.2);
    band(shell,walls,at(y,.02),at(y+.45,-.2));
    band(shell,floor%3===1?m.glassTeal:m.glass,glassLow,glassHigh);
    band(shell,belts?m.trim:walls,glassHigh,at(y+step,belts?.18:.02));
    glazing(shell,m,glassLow,glassHigh,floor,index);
  }
  band(shell,m.trim,at(top,.22),at(top+.32,.22));
  band(shell,walls,at(top+.32,.22),at(height,-.35),true);
  block(shell,m.roof,w*.88,d*.77,1.25,.48,0,height,-.65);
  for(const side of [-1,1]) {
    const x=side*w*.25;
    box(shell,m.trim,.44,.72,d*.52,x,height+1.23,0);
    beam(shell,m.rail,[x,height+.8,-d*.13],[x+.34,height+3.5,-d*.13],.095);
    box(shell,m.windowCool,.16,.2,.16,x+.34,height+3.54,-d*.13);
  }
  batch(shell);
}
