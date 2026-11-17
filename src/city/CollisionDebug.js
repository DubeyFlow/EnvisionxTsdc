import * as THREE from 'three';
import {VEHICLE_FOOTPRINT as F} from './VehicleFootprint.js';
// Loaded only for ?debug=collision. F8 toggles helpers; no second render loop.
export class CollisionDebug {
  constructor(scene,roads,collision,npcs,assets){
    this.assets=assets;this.collision=collision;this.npcs=npcs;this.root=assets.own(new THREE.Group());this.root.name='DeveloperCollisionHelpers';scene.add(this.root);this.abort=new AbortController();
    const colors={vehicle:0x63ec95,building:0xff5364,prop:0xffba5c,road:0x48c9ff,sidewalk:0xffe25a,npc:0xcf8eff,parking:0xffffff};this.materials={};for(const[k,v]of Object.entries(colors))this.materials[k]=assets.material(new THREE.LineBasicMaterial({color:v,depthTest:false,transparent:true,opacity:.85}));
    const lines=(points,category,parent=this.root)=>{const g=new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(points,3)),o=new THREE.LineSegments(g,this.materials[category]);o.renderOrder=1000;parent.add(o);return o;};
    const circle=(x,z,r,y=.2)=>{const p=[];for(let i=0;i<48;i++){const a=i*Math.PI/24,b=(i+1)*Math.PI/24;p.push(x+Math.cos(a)*r,y,z+Math.sin(a)*r,x+Math.cos(b)*r,y,z+Math.sin(b)*r);}return p;};
    this.vehicle=new THREE.Group();this.root.add(this.vehicle);for(const o of F.offsets)lines(circle(0,-o,F.radius),'vehicle',this.vehicle);
    this.obstacles=new THREE.Group();this.root.add(this.obstacles);this.syncBoxes();
    const road=[],walk=[];for(const s of roads.surface().segments||[]){const len=Math.sqrt(s.length2),nx=-s.dz/len,nz=s.dx/len,steps=Math.ceil(len/.3);
      for(const side of[-1,1])for(let i=0;i<steps;i++){const t=(i+.5)/steps,x=s.a.x+s.dx*t+nx*s.width*side,z=s.a.z+s.dz*t+nz*s.width*side;if(roads.contains(x+nx*.025*side,z+nz*.025*side))continue;
        const line=[s.a.x+s.dx*i/steps+nx*s.width*side,.12,s.a.z+s.dz*i/steps+nz*s.width*side,s.a.x+s.dx*(i+1)/steps+nx*s.width*side,.12,s.a.z+s.dz*(i+1)/steps+nz*s.width*side];road.push(...line);if(s.kind!=='bay')walk.push(...line.map((n,j)=>j%3===1?.23:n+(j%3===0?nx:nz)*3*side));
      }
      for(const p of[s.a,s.b])for(let i=0;i<48;i++){const a=i*Math.PI/24,b=(i+1)*Math.PI/24,m=(a+b)/2;if(roads.contains(p.x+Math.cos(m)*(s.width+.025),p.z+Math.sin(m)*(s.width+.025)))continue;road.push(p.x+Math.cos(a)*s.width,.12,p.z+Math.sin(a)*s.width,p.x+Math.cos(b)*s.width,.12,p.z+Math.sin(b)*s.width);}
    }
    if(roads.surface().triangles){for(const t of roads.surface().triangles)for(let i=0;i<3;i++){const a=t[i],b=t[(i+1)%3],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);if(!len)continue;const x=(a.x+b.x)/2,z=(a.z+b.z)/2,nx=-dz/len*.025,nz=dx/len*.025;if(roads.contains(x+nx,z+nz)&&roads.contains(x-nx,z-nz))continue;road.push(a.x,.12,a.z,b.x,.12,b.z);}}
    lines(road,'road');lines(walk,'sidewalk');
    this.npcCircles=[];for(let i=0;i<16;i++){const o=lines(circle(0,0,.32,.2),'npc');this.npcCircles.push(o);}
    for(const path of roads.paths.filter(p=>p.kind==='bay')){const p=[];for(let i=1;i<path.points.length;i++)p.push(path.points[i-1].x,.25,path.points[i-1].z,path.points[i].x,.25,path.points[i].z);lines(p,'parking');}
    const panel=this.panel=document.createElement('aside');panel.id='collision-debug';panel.style.cssText='position:fixed;top:90px;left:16px;max-width:300px;padding:12px;background:#101820;color:white;font:12px/1.6 monospace;z-index:80';panel.innerHTML='<button type="button" aria-pressed="true">Collision helpers · F8</button><p>Green: car · Red: buildings<br>Orange: solid props · Blue: road limits<br>Yellow: sidewalk guide · Purple: NPCs<br>White: parking graph</p><p>Sidewalks use the blue road limit; yellow is a guide. NPC zones yield to cars, never block them.</p><output></output>';document.body.append(panel);this.output=panel.querySelector('output');panel.querySelector('button').style.color='#242729';
    this.toggle=()=>{this.root.visible=!this.root.visible;panel.querySelector('button').setAttribute('aria-pressed',String(this.root.visible));};panel.querySelector('button').addEventListener('click',this.toggle,{signal:this.abort.signal});window.addEventListener('keydown',e=>{if(e.key==='F8'&&!e.target.closest('input,textarea,select,[contenteditable]')){e.preventDefault();this.toggle();}},{signal:this.abort.signal});
  }
  syncBoxes(){if(this.boxRevision===this.collision.revision)return;this.boxRevision=this.collision.revision;this.obstacles.traverse(o=>o.geometry?.dispose());this.obstacles.clear();for(const b of this.collision.boxes){const geometry=new THREE.BoxGeometry(b.width,b.height,b.depth),o=new THREE.LineSegments(new THREE.EdgesGeometry(geometry),this.materials[b.category==='prop'?'prop':'building']);geometry.dispose();o.position.set(b.x,b.base+b.height/2,b.z);o.renderOrder=1000;this.obstacles.add(o);}}
  update(pose){this.syncBoxes();this.vehicle.position.set(pose.x,0,pose.z);this.vehicle.rotation.y=-pose.yaw;this.npcCircles.forEach((o,i)=>{const a=this.npcs.actors[i];o.visible=!!a?.enabled;if(a)o.position.set(a.position.x,0,a.position.z);});const hit=this.collision.lastContact;this.output.textContent=`Contact: ${hit?.category||'clear'} ${hit?.box?.id||''}`;}
  dispose(){this.abort.abort();this.panel.remove();this.assets.releaseGeometry(this.root);}
}
