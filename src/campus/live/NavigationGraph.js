export class NavigationGraph{
 constructor(config){this.config=config;this.nodes=config.waypoints;this.links=new Map(this.nodes.map(n=>[n.id,[]]));for(const[a,b]of config.edges){this.links.get(a).push(b);if(!config.directed)this.links.get(b).push(a);}}
 nearest(p){return [...this.nodes].sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0];}
 forward(p){let best=this.nearest(p),minimum=Infinity;for(const[from,to]of this.config.edges){const a=this.nodes.find(n=>n.id===from),b=this.nodes.find(n=>n.id===to),dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1))),d=Math.hypot(p.x-(a.x+t*dx),p.z-(a.z+t*dz));if(d<minimum){minimum=d;best=b;}}return best;}
 contains(p){return this.config.walkableAreas.some(a=>p.x>=a.minX&&p.x<=a.maxX&&p.z>=a.minZ&&p.z<=a.maxZ);}
 route(from,to){const start=this.config.directed?this.forward(from):this.nearest(from),end=this.nearest(to),queue=[start.id],prior=new Map([[start.id,null]]);for(let i=0;i<queue.length;i++){for(const n of this.links.get(queue[i]))if(!prior.has(n)){prior.set(n,queue[i]);queue.push(n);}}if(!prior.has(end.id))return[];const ids=[];for(let id=end.id;id;id=prior.get(id))ids.unshift(id);return [start,...ids.slice(1).map(id=>this.nodes.find(n=>n.id===id)),...(Math.abs(to.z)>.7?[{x:end.x,z:to.z}]:[]),{...to}].filter(p=>this.contains(p));}
}
