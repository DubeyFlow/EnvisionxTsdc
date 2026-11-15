// Queries the union of the same swept ribbons/caps used by buildStreet.
const CELL=12,RIM=Array.from({length:32},(_,i)=>[Math.cos(i*Math.PI/16),Math.sin(i*Math.PI/16)]);
export class RoadSurfaceQuery {
  constructor(paths){
    this.segments=[];this.grid=new Map();
    for(const path of paths){const points=[];for(const p of path.points){while(points.length>1){const a=points.at(-2),b=points.at(-1);if(Math.abs((b.x-a.x)*(p.z-b.z)-(b.z-a.z)*(p.x-b.x))>1e-6)break;points.pop();}points.push(p);}
      for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],s={a,b,width:path.halfWidth,kind:path.kind,dx:b.x-a.x,dz:b.z-a.z};s.length2=s.dx*s.dx+s.dz*s.dz;this.segments.push(s);for(let x=Math.floor((Math.min(a.x,b.x)-s.width)/CELL);x<=Math.floor((Math.max(a.x,b.x)+s.width)/CELL);x++)for(let z=Math.floor((Math.min(a.z,b.z)-s.width)/CELL);z<=Math.floor((Math.max(a.z,b.z)+s.width)/CELL);z++){const key=x+','+z;if(!this.grid.has(key))this.grid.set(key,[]);this.grid.get(key).push(s);}}
    }
  }
  nearby(x,z){return this.grid.get(Math.floor(x/CELL)+','+Math.floor(z/CELL))||[];}
  distance2(x,z,s){const t=Math.max(0,Math.min(1,((x-s.a.x)*s.dx+(z-s.a.z)*s.dz)/(s.length2||1)));return(x-s.a.x-s.dx*t)**2+(z-s.a.z-s.dz*t)**2;}
  point(x,z){for(const s of this.nearby(x,z))if(this.distance2(x,z,s)<=s.width*s.width+1e-9)return true;return false;}
  contains(x,z,r=0){
    if(![x,z,r].every(Number.isFinite)||r<0)return false;
    if(!r)return this.point(x,z);
    // Single-capsule containment is sufficient, not necessary at intersections.
    for(const s of this.nearby(x,z))if(s.width>=r&&this.distance2(x,z,s)<=(s.width-r)**2+1e-9)return true;
    if(!this.point(x,z))return false;
    // Radius padding exceeds the 32-sample chord sagitta (<.005r). Include the
    // inner ring and centre. This district has no sub-car holes in its road union.
    for(const scale of[.5,1.0052])for(const[c,s]of RIM)if(!this.point(x+c*r*scale,z+s*r*scale))return false;
    return true;
  }
  contact(x,z,r){
    let px=x,pz=z;for(const[c,s]of RIM)if(!this.point(x+c*r,z+s*r)){px=x+c*r;pz=z+s*r;break;}
    let best=Infinity,result={x:0,z:0};for(const s of this.segments){const t=Math.max(0,Math.min(1,((px-s.a.x)*s.dx+(pz-s.a.z)*s.dz)/(s.length2||1))),dx=s.a.x+s.dx*t-px,dz=s.a.z+s.dz*t-pz,d=Math.hypot(dx,dz),gap=d-s.width;if(gap<best){best=gap;result={x:dx/(d||1),z:dz/(d||1)};}}return{category:'road-boundary',normal:result,point:{x:px,z:pz}};
  }
}
