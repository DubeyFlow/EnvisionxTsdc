import {GROUND} from './DenseGroundData.js';
import {toWorld} from './DenseLayout.js';
const RIM=Array.from({length:32},(_,i)=>[Math.cos(i*Math.PI/16),Math.sin(i*Math.PI/16)]),CELL=8;
// Exact lower-road / raised-pavement triangles from the original GLB ground.
// Collision proxies query this CPU data; no runtime mesh raycasts or giant collider.
export class DenseGroundQuery {
  constructor(kind='road'){
    this.grid=new Map();this.triangles=[];this.bounds={minX:Infinity,maxX:-Infinity,minZ:Infinity,maxZ:-Infinity};
    for(const raw of GROUND[kind]){const t=[toWorld(raw[0],raw[1]),toWorld(raw[2],raw[3]),toWorld(raw[4],raw[5])];
      const area=(t[1].x-t[0].x)*(t[2].z-t[0].z)-(t[2].x-t[0].x)*(t[1].z-t[0].z);if(Math.abs(area)<1e-7)continue;
      this.triangles.push(t);const vertices=area>0?t:[t[0],t[2],t[1]],edges=[];for(let i=0;i<3;i++){const a=vertices[i],b=vertices[(i+1)%3],dx=b.x-a.x,dz=b.z-a.z;edges.push(-dz,dx,dz*a.x-dx*a.z);}
      const minX=Math.min(...t.map(p=>p.x)),maxX=Math.max(...t.map(p=>p.x)),minZ=Math.min(...t.map(p=>p.z)),maxZ=Math.max(...t.map(p=>p.z));this.bounds.minX=Math.min(this.bounds.minX,minX);this.bounds.maxX=Math.max(this.bounds.maxX,maxX);this.bounds.minZ=Math.min(this.bounds.minZ,minZ);this.bounds.maxZ=Math.max(this.bounds.maxZ,maxZ);
      for(let x=Math.floor(minX/CELL);x<=Math.floor(maxX/CELL);x++)for(let z=Math.floor(minZ/CELL);z<=Math.floor(maxZ/CELL);z++){const key=x+z*64;if(!this.grid.has(key))this.grid.set(key,[]);this.grid.get(key).push(edges);}
    }
  }
  // Precomputed half-planes and numeric cells avoid temporary arrays/closures
  // in the fixed-step circle sweeps. Bounds also prevent numeric-key aliasing.
  point(x,z){const b=this.bounds;if(x<b.minX-.001||x>b.maxX+.001||z<b.minZ-.001||z>b.maxZ+.001)return false;const list=this.grid.get(Math.floor(x/CELL)+Math.floor(z/CELL)*64);if(!list)return false;for(const c of list)if(c[0]*x+c[1]*z+c[2]>=-1e-5&&c[3]*x+c[4]*z+c[5]>=-1e-5&&c[6]*x+c[7]*z+c[8]>=-1e-5)return true;return false;}
  contains(x,z,r=0){if(!Number.isFinite(x)||!Number.isFinite(z)||!Number.isFinite(r)||r<0||!this.point(x,z))return false;if(!r)return true;for(const[a,b]of RIM)if(!this.point(x+a*r*1.006,z+b*r*1.006))return false;return true;}
  contact(x,z,r){let nx=0,nz=0,px=x,pz=z;for(const[a,b]of RIM)if(!this.point(x+a*r,z+b*r)){nx-=a;nz-=b;px=x+a*r;pz=z+b*r;}const length=Math.hypot(nx,nz);return{category:'road-boundary',normal:{x:nx/(length||1),z:nz/(length||1)},point:{x:px,z:pz}};}
}
