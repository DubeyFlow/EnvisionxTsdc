const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const move=(a,b,t)=>({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t});
const active=new Set(['scheduled','live','gathering']);

export class CampusCrowd {
  constructor(graph,count) {
    this.graph=graph;
    this.actors=[];
    this.time=0;this.next=0;this.cursor=0;this.desired=[];
    for(let i=0;i<count;i++) {
      const p=graph.ambient[i%graph.ambient.length],ring=Math.floor(i/graph.ambient.length);
      const preferred={x:p.x+ring*.53,z:p.z+(i%2?-.44:.44)*ring};
      const start=graph.nearest(preferred,.96)??p;
      this.actors.push({id:i,x:start.x,z:start.z,y:.055,yaw:(i%7)*.9,phase:i*.73,speed:1.32+(i%7)*.082,
        role:'ambient',state:'waiting',path:[],priority:i,wait:(i%9)*.39,sitBlend:0});
    }
  }
  setActivity(entries) {
    const usable=entries.filter(e=>e.roomId&&active.has(e.state)&&e.behavior!=='walking'&&this.graph.rooms.has(e.roomId));
    const budgets=new Map();
    const available=Math.floor(this.actors.length*.72);
    for(let i=0;i<available;i++) {
      const event=usable.filter(e=>(budgets.get(e)??0)<Math.min(e.capacity??Infinity,this.actors.length))
        .sort((a,b)=>(budgets.get(a)??0)/this.weight(a)-(budgets.get(b)??0)/this.weight(b))[0];
      if(!event)break;
      budgets.set(event,(budgets.get(event)??0)+1);
    }
    const desired=[],owned=new Set();
    for(const [e,budget] of budgets) {
      const room=this.graph.rooms.get(e.roomId),gather=e.state==='gathering';
      const standing=['activity','puzzle'].includes(e.behavior);
      const leader=['presentation','performance'].includes(e.behavior);
      const participants=gather?[]:(standing?room.standing:room.seats).slice(0,Math.max(2,Math.floor(budget*.78)));
      const presenter=leader&&!gather?room.presenter:null;
      const slots=[
        ...(presenter?[{...presenter,pose:'performing'}]:[]),
        ...participants.map(s=>({...s,pose:standing?'standing':'seated'})),
        ...room.waiting.map(s=>({...s,pose:'waiting'})),
      ];
      let added=0;
      for(const slot of slots) {
        if(added>=budget)break;
        if(owned.has(slot.node.id)||desired.some(s=>distance(s.node,slot.node)<.48))continue;
        owned.add(slot.node.id);
        desired.push({...slot,id:e.id+'|'+e.roomId+'|'+slot.node.id+'|'+slot.pose,
          eventId:e.id,roomId:e.roomId,activity:e.behavior});
        added++;
      }
    }
    this.desired=desired;
    this.valid=new Set(desired.map(s=>s.id));
    this.walkingActivity=entries.some(e=>active.has(e.state)&&e.behavior==='walking');
  }
  weight(event) {return Math.max(.1,event.popularity??1)*(event.state==='gathering'?.44:1);}
  startPath(actor,slot) {
    const path=this.graph.route(actor,slot.node);
    if(!path.length)return false;
    actor.path=[...path];
    actor.destination=slot;
    actor.pose='standing';actor.role=slot.eventId?'approach':'ambient';
    actor.state=slot.eventId?'entering':actor.state==='waiting'?'walking':'leaving';
    actor.blocked=0;
    return true;
  }
  allocate() {
    const valid=this.valid??new Set();
    const occupied=new Set(this.actors.map(actor=>actor.destination?.id));
    // Withdraw changed and cancelled allocations before accepting new requests.
    const leaving=this.actors.find(a=>a.destination?.eventId&&!valid.has(a.destination.id)&&!a.transfer);
    if(leaving) {
      if(leaving.sitBlend>.01) {
        leaving.transfer={from:{x:leaving.x,z:leaving.z},to:leaving.destination.node,t:0,out:true};
      } else {
        leaving.destination=null;leaving.path=[];leaving.state='leaving';leaving.pose='standing';
        leaving.role='ambient';leaving.wait=0;
      }
      return;
    }
    for(const slot of this.desired) if(!occupied.has(slot.id)) {
      const people=this.actors.filter(a=>!a.transfer&&!a.destination?.eventId&&distance(a,slot.node)>.34)
        .sort((a,b)=>distance(a,slot.node)-distance(b,slot.node));
      for(const actor of people.slice(0,5))if(this.startPath(actor,slot))return;
    }
    for(let i=0;i<this.actors.length;i++) {
      const actor=this.actors[this.cursor++%this.actors.length];
      if(actor.wait>this.time||actor.path.length||actor.transfer||actor.destination?.eventId)continue;
      const nodes=this.graph.ambient;
      const n=(actor.id*7+Math.floor(this.time*.8))%nodes.length;
      const options=[nodes[n],nodes[(n+7)%nodes.length]];
      for(const node of options)if(distance(actor,node)>1&&this.startPath(actor,{node,pose:'ambient'}))return;
      actor.wait=this.time+2;
    }
  }
  arrive(actor) {
    const slot=actor.destination;
    actor.path=[];
    actor.wait=this.time+(this.walkingActivity?.75:1.7)+(actor.id%7)*.51;
    actor.state='waiting';
    actor.role=slot.eventId&&slot.pose!=='waiting'?'participant':'ambient';
    actor.pose=slot.pose;
    actor.activity=slot.activity;
    actor.active=Boolean(slot.eventId);
    if(slot.yaw!==undefined)actor.yaw=slot.yaw;
    if(slot.pose==='seated')actor.transfer={from:{x:actor.x,z:actor.z},to:slot.point,t:0,out:false};
  }
  canMove(actor,p) {
    return this.graph.clear(p)&&this.actors.every(other=>other===actor||
      distance(other,p)>.36||distance(actor,other)<distance(other,p));
  }
  step(dt) {
    this.time+=dt;
    if(this.time>=this.next){this.allocate();this.next=this.time+.135;}
    for(const a of this.actors) {
      a.phase+=dt*(.71+(a.id%7)*.061);
      if(a.transfer) {
        const t=a.transfer;
        t.t=Math.min(1,t.t+dt*2.9);
        const eased=t.t*t.t*(3-2*t.t),p=move(t.from,t.to,eased);
        a.x=p.x;a.z=p.z;a.sitBlend=t.out?1-eased:eased;
        if(t.t===1) {
          a.transfer=null;
          if(t.out){a.destination=null;a.role='ambient';a.pose='standing';a.state='leaving';a.wait=0;}
        }
        continue;
      }
      const p=a.path[0];
      if(!p) {
        if(a.role==='ambient'&&!a.destination?.eventId) {
          const partner=this.actors.find(b=>b!==a&&b.role==='ambient'&&!b.path.length&&
            !b.destination?.eventId&&distance(a,b)<1.12&&distance(a,b)>.42&&this.graph.segment(a,b));
          a.pose=partner?'conversing':'standing';
          if(partner) {
            const angle=Math.atan2(a.x-partner.x,a.z-partner.z);
            a.yaw+=Math.atan2(Math.sin(angle-a.yaw),Math.cos(angle-a.yaw))*Math.min(1,dt*2.5);
          }
        }
        continue;
      }
      const d=distance(a,p);
      if(d<.062){a.path.shift();if(!a.path.length)this.arrive(a);continue;}
      const step=Math.min(a.speed*dt,d), dx=(p.x-a.x)/d,dz=(p.z-a.z)/d;
      const next=move(a,p,step/d);
      const side=(a.id%2?1:-1);
      const candidates=[next,{x:next.x-dz*step*side,z:next.z+dx*step*side},
        {x:next.x+dz*step*side,z:next.z-dx*step*side}];
      const option=candidates.find(test=>this.canMove(a,test));
      if(option) {
        a.x=option.x;a.z=option.z;a.blocked=0;
        const yaw=Math.atan2(-dx,-dz);
        a.yaw+=Math.atan2(Math.sin(yaw-a.yaw),Math.cos(yaw-a.yaw))*Math.min(1,dt*11);
      } else {
        a.blocked+=dt;
        if(a.blocked>2.8&&a.id%2===Math.floor(this.time)%2) {
          a.path=[];a.destination=null;a.wait=this.time+.55;a.state='waiting';a.role='ambient';
        }
      }
    }
  }
  snapshot() {
    return this.actors.map(a=>({x:a.x,z:a.z,room:a.destination?.roomId??null,state:a.state,
      pose:a.pose,role:a.role,moving:a.path.length>0,transferring:!!a.transfer,event:a.destination?.eventId??null}));
  }
}
