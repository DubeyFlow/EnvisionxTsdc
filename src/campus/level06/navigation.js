import {circulation, rooms, walls, wallSegments, world, roomCenter, roomSize} from './layout.js';
import {furnishClassroom,furnishHall} from './interiors.js';

const STEP=.38, RADIUS=.21, MIN_X=-25, MIN_Z=-25, COLUMNS=132, ROWS=132;
const diagonal=Math.SQRT2;
const directions=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]];
const trace = bounds => {
  const [x,z]=world(bounds), [r,b]=world(bounds.slice(2));
  return {x,z,r,b};
};
const point = (x,z)=>({x,z});
const mapped = p=>point(...world(p));
const distance = (a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const inv = p=>[Math.round((p.x-MIN_X)/STEP),Math.round((p.z-MIN_Z)/STEP)];
const key = (x,z)=>z*COLUMNS+x;

export const starts = {
  lifts:{label:'Lift lobby',point:mapped([488,726])},
  upper:{label:'Upper staircase landing',point:mapped([493,437])},
  lower:{label:'Lower staircase landing',point:mapped([489,872])},
};

function furniture(room) {
  const [x,z]=roomCenter(room), [width,depth]=roomSize(room), blocks=[], seats=[];
  const box=(kind,px,y,pz,w,h,d,yaw=0)=>{
    const chair=kind==='seat'&&y===.46;
    if (!(chair||kind==='desk'||kind==='slate'&&y<.5||kind==='wood'&&y===.21)) return;
    const cos=Math.cos(yaw),sin=Math.sin(yaw);
    const u=(Math.abs(cos)*w+Math.abs(sin)*d)/2,v=(Math.abs(sin)*w+Math.abs(cos)*d)/2;
    blocks.push({x:px-u,z:pz-v,r:px+u,b:pz+v});
    if(chair) {
      // Move to the aisle behind the seat before blending into it.
      seats.push({point:point(px,pz),approaches:[point(px+sin*.62,pz+cos*.62),
        point(px+cos*.58,pz-sin*.58),point(px-cos*.58,pz+sin*.58)],yaw});
    }
  };
  const m=Object.fromEntries(['desk','seat','wood','slate'].map(id=>[id,id]));
  if(room.kind==='classroom')furnishClassroom(box,m,room,x,z,width,depth);
  if(room.kind==='hall')furnishHall(box,m,x,z,width,depth);
  return {blocks,seats};
}

function structure() {
  const blocks=[], doors=[];
  for(const wall of walls) for(const part of wallSegments(wall)) {
    const horizontal=wall.axis==='x';
    const [ax,az]=world(horizontal?[part.start,wall.position]:[wall.position,part.start]);
    const [bx,bz]=world(horizontal?[part.end,wall.position]:[wall.position,part.end]);
    const rad=wall.exterior?.14:.10;
    if(part.type!=='door') {
      blocks.push({x:ax-(horizontal?0:rad),z:az-(horizontal?rad:0),r:bx+(horizontal?0:rad),b:bz+(horizontal?rad:0)});
      continue;
    }
    const x=(ax+bx)/2,z=(az+bz)/2,d=part.direction;
    const len=Math.hypot(bx-ax,bz-az), yaw=horizontal?0:Math.PI*.5;
    const entrance=point(x+(horizontal?0:.68*d),z+(horizontal?.68*d:0));
    const outside=point(x-(horizontal?0:.73*d),z-(horizontal?.73*d:0));
    doors.push({entrance,outside,center:point(x,z),horizontal,d});
    const hx=x+Math.cos(yaw)*len*.42*d,hz=z-Math.sin(yaw)*len*.42*d;
    const tx=hx+(horizontal?0:d*len*.915),tz=hz+(horizontal?d*len*.915:0);
    // The door leaf is open. Its frame and swept leaf remain physical obstacles.
    blocks.push({x:Math.min(hx,tx)-.04,z:Math.min(hz,tz)-.04,r:Math.max(hx,tx)+.04,b:Math.max(hz,tz)+.04});
  }
  return {blocks,doors};
}

class MinQueue {
  items=[];
  add(value,score) {
    const node=[value,score],a=this.items;
    let i=a.length;
    a.push(node);
    while(i>0) {
      const p=(i-1)>>1;
      if(a[p][1]<=score)break;
      a[i]=a[p];i=p;
    }
    a[i]=node;
  }
  take() {
    const a=this.items,first=a[0],last=a.pop();
    if(a.length) {
      let i=0;
      while(i*2+1<a.length) {
        let j=i*2+1;
        if(j+1<a.length&&a[j+1][1]<a[j][1])j++;
        if(a[j][1]>=last[1])break;
        a[i]=a[j];i=j;
      }
      a[i]=last;
    }
    return first[0];
  }
}

export class CampusNavigation {
  constructor() {
    this.walkAreas=[...circulation,...rooms.filter(r=>['classroom','hall'].includes(r.kind)).map(r=>r.bounds)].map(trace);
    this.corridors=circulation.map(trace);
    const architecture=structure();
    this.blocks=architecture.blocks;
    const furnitureByRoom=new Map();
    for(const room of rooms) {
      const items=furniture(room);
      furnitureByRoom.set(room.id,items.seats);
      this.blocks.push(...items.blocks);
    }
    this.buckets=new Map();
    for (const item of this.blocks) {
      for(let z=Math.floor(item.z-RADIUS);z<=Math.floor(item.b+RADIUS);z++)
        for(let x=Math.floor(item.x-RADIUS);x<=Math.floor(item.r+RADIUS);x++){
          const id=x+z*128, bucket=this.buckets.get(id)??[];
          bucket.push(item);this.buckets.set(id,bucket);
        }
    }
    this.nodes=new Array(COLUMNS*ROWS);
    this.links=new Map();
    for(let z=0;z<ROWS;z++) for(let x=0;x<COLUMNS;x++){
      const p=point(MIN_X+x*STEP,MIN_Z+z*STEP);
      if(this.clear(p))this.nodes[key(x,z)]={...p,xIndex:x,zIndex:z,id:key(x,z)};
    }
    const hub=this.nearest(starts.lifts.point);
    const network=[hub],visited=new Set([hub.id]);
    for(let i=0;i<network.length;i++){
      for(const neighbor of this.edges(network[i]))if(!visited.has(neighbor.id)){
        visited.add(neighbor.id);network.push(neighbor);
      }
    }
    this.reachable=visited;
    this.rooms=new Map();
    const contains=(a,p)=>p.x>a.x&&p.x<a.r&&p.z>a.z&&p.z<a.b;
    for (const room of rooms.filter(r=>['classroom','hall'].includes(r.kind))) {
      const area=trace(room.bounds);
      const entrances=architecture.doors.filter(d=>contains(area,d.entrance)).map(d=>({...d,node:this.nearest(d.entrance,1.1)})).filter(d=>d.node);
      const seats=furnitureByRoom.get(room.id).map(seat=>{
        const options=seat.approaches.map(p=>this.nearest(p,.44)).filter(p=>p&&contains(area,p)&&distance(p,seat.point)<.97);
        return options.length?{...seat,node:options[0]}:null;
      }).filter(Boolean);
      const waiting=[];
      for (const door of entrances) {
        for(const offset of [1.1,-1.1,1.85,-1.85]) {
          const p=point(door.outside.x+(door.horizontal?offset:0),door.outside.z+(door.horizontal?0:offset));
          const safe=this.nearest(p,.46);
          if(safe&&this.corridors.some(area=>contains(area,safe))&&architecture.doors.every(other=>distance(safe,other.center)>.92)) {
            if(waiting.every(item=>distance(item.node,safe)>.49))waiting.push({node:safe,yaw:door.horizontal?0:Math.PI*.5});
          }
        }
      }
      const standing=this.nodes.filter(p=>p&&contains(area,p)&&this.clear(p,.38)&&
        p.x>area.x+.64&&p.x<area.r-.64&&p.z>area.z+.64&&p.z<area.b-.64)
        .filter((_,i)=>i%5===0).map(node=>({node,yaw:0}));
      const [rx,rz]=roomCenter(room),[rw,rd]=roomSize(room);
      const teaching={
        north:point(rx,rz-rd*.33),south:point(rx,rz+rd*.33),
        east:point(rx+rw*.33,rz),west:point(rx-rw*.33,rz),
      };
      const preferred=room.kind==='hall'?point(rx+rw*.20,rz):teaching[room.board];
      const presenter=[...standing].sort((a,b)=>distance(a.node,preferred)-distance(b.node,preferred))[0];
      this.rooms.set(room.id,{entrances,seats,waiting,standing,presenter});
    }
    this.ambient=[
      [469,485],[513,565],[476,623],[496,692],[477,772],[160,820],[241,839],[312,823],[383,835],
      [459,823],[551,835],[607,823],[661,840],[713,827],[773,838],[827,825],[894,839],
    ].map(p=>this.nearest(mapped(p),1)).filter(Boolean);
    this.pathCache=new Map();
  }
  clear({x,z},radius=RADIUS) {
    const inside=(a,px,pz)=>px>=a.x&&px<=a.r&&pz>=a.z&&pz<=a.b;
    if(![[x,z],[x-radius,z],[x+radius,z],[x,z-radius],[x,z+radius]]
      .every(([px,pz])=>this.walkAreas.some(a=>inside(a,px,pz))))return false;
    // Large-clearance sampling touches adjacent metre buckets as well.
    for(let bz=Math.floor(z-radius);bz<=Math.floor(z+radius);bz++)
      for(let bx=Math.floor(x-radius);bx<=Math.floor(x+radius);bx++)
        if(this.buckets.get(bx+bz*128)?.some(a=>x+radius>a.x&&x-radius<a.r&&z+radius>a.z&&z-radius<a.b))return false;
    return true;
  }
  segment(a,b) {
    const steps=Math.ceil(distance(a,b)/.16);
    for(let n=0;n<=steps;n++) {
      const t=steps?n/steps:0;
      if(!this.clear(point(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t)))return false;
    }
    return true;
  }
  nearest(p,limit=1.25,connected=false) {
    const [cx,cz]=inv(p), spread=Math.ceil(limit/STEP);
    let best=null,minimum=limit;
    for(let z=Math.max(0,cz-spread);z<=Math.min(ROWS-1,cz+spread);z++)
      for(let x=Math.max(0,cx-spread);x<=Math.min(COLUMNS-1,cx+spread);x++) {
        const n=this.nodes[key(x,z)];
        if(n&&(!this.reachable||this.reachable.has(n.id))&&distance(p,n)<minimum&&(!connected||this.segment(p,n))){best=n;minimum=distance(p,n);}
      }
    return best;
  }
  edges(a) {
    if(this.links.has(a.id))return this.links.get(a.id);
    const list=[];
    for(const [dx,dz] of directions) {
      const x=a.xIndex+dx,z=a.zIndex+dz;
      if(x<0||z<0||x>=COLUMNS||z>=ROWS)continue;
      const b=this.nodes[key(x,z)];
      if(b&&this.segment(a,b))list.push(b);
    }
    this.links.set(a.id,list);
    return list;
  }
  route(from,to) {
    const start=from?.xIndex!=null?from:from&&this.nearest(from,1.2,true),goal=to?.xIndex!=null?to:to&&this.nearest(to);
    if(!start||!goal)return [];
    const id=start.id+':'+goal.id;
    if(this.pathCache.has(id))return this.pathCache.get(id);
    const open=new MinQueue(), previous=new Map(), cost=new Map([[start.id,0]]), popped=new Set();
    open.add(start.id,distance(start,goal));
    while(open.items.length) {
      const current=open.take();
      if(popped.has(current))continue;
      if(current===goal.id) {
        const raw=[];
        for(let k=current;k!==undefined;k=previous.get(k))raw.unshift(this.nodes[k]);
        // Keep bends wherever the direct segment would cross an obstacle.
        const result=[raw[0]];
        for(let i=0;i<raw.length-1;) {
          let next=Math.min(raw.length-1,i+7);
          while(next>i+1&&!this.segment(raw[i],raw[next]))next--;
          result.push(raw[next]);i=next;
        }
        if(this.pathCache.size>=384)this.pathCache.delete(this.pathCache.keys().next().value);
        this.pathCache.set(id,result);return result;
      }
      popped.add(current);
      const a=this.nodes[current],g=cost.get(current);
      for(const b of this.edges(a)) {
        const newCost=g+(a.xIndex!==b.xIndex&&a.zIndex!==b.zIndex?diagonal:1)*STEP;
        if(newCost>=(cost.get(b.id)??Infinity))continue;
        cost.set(b.id,newCost);previous.set(b.id,current);open.add(b.id,newCost+distance(b,goal));
      }
    }
    return [];
  }
  wayfind(origin,id) {
    const candidates=this.rooms.get(id)?.entrances??[];
    const originNode=starts[origin]&&this.nearest(starts[origin].point);
    return candidates.map(d=>this.route(originNode,d.node)).filter(path=>path.length)
      .sort((a,b)=>length(a)-length(b))[0]??[];
    function length(path){return path.reduce((total,p,i)=>total+(i?distance(path[i-1],p):0),0);}
  }
}
