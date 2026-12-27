import * as THREE from 'three';
import {categoryLabel} from '../EventData.js';
import {smooth} from './journey.js';

export const eventLayout=data=>data.events.map((event,i)=>({event,category:categoryLabel(data,event),z:-136-i*38,stop:-116-i*38,side:i%2?1:-1,width:i%2?8.8:7.6,height:i%2?10:11.4}));
export class EventDimension{
 constructor(owner,data,gsap){
  this.owner=owner;this.data=data;this.layout=eventLayout(data);this.gsap=gsap;this.root=new THREE.Group();owner.scene.add(this.root);this.records=[];this.hover=-1;this.hoverAmount=0;this.ray=new THREE.Raycaster();this.pointer=new THREE.Vector2();
  this.exitZ=-146-this.layout.length*38;this.endProgress=(18-(this.exitZ+18))/77;
  this.entrance=owner.type.word('CHOOSE YOUR',11);this.entrance.position.set(0,1.7,-99);this.root.add(this.entrance);
  this.challenge=owner.type.word('CHALLENGE.',12);this.challenge.position.set(0,-1.6,-99);this.root.add(this.challenge);
  this.exit=owner.type.word("THERE'S MORE",15);this.exit.position.set(0,2,this.exitZ);this.root.add(this.exit);
  this.beyond=owner.type.word('BEYOND THE FRAME.',19,{display:false});this.beyond.position.set(0,-1,this.exitZ);this.root.add(this.beyond);
  for(const t of[this.entrance,this.challenge,this.exit,this.beyond])t.userData.material.depthWrite=true;
  const material=owner.material,geo=owner.beamGeometry;
  this.gate=new THREE.Group();this.gate.position.z=-101;this.root.add(this.gate);this.gateParts=[];
  for(const side of[-1,1]){const mesh=new THREE.Mesh(geo,material);mesh.scale.set(8,15,1.5);mesh.position.x=side*4.3;this.gate.add(mesh);this.gateParts.push(mesh);}
  this.gateScore={open:0};this.gateTimeline=gsap.timeline({paused:true}).to(this.gateScore,{open:1,duration:1,ease:'power2.inOut'});
  this.layout.forEach((entry,i)=>{
   const group=new THREE.Group();this.root.add(group);const texture=this.poster(entry,i),uniforms={map:{value:texture},hover:{value:0},opacity:{value:0}};
   const mat=new THREE.ShaderMaterial({transparent:true,uniforms,vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`uniform sampler2D map;uniform float hover;uniform float opacity;varying vec2 vUv;void main(){vec2 uv=vUv;uv.x+=sin(uv.y*15.)*.003*hover*sin(uv.x*3.14159);gl_FragColor=texture2D(map,uv);gl_FragColor.a*=opacity;
#include <colorspace_fragment>
}`,toneMapped:false});
   const geometry=new THREE.PlaneGeometry(entry.width,entry.height,1,1),poster=new THREE.Mesh(geometry,mat);poster.userData.eventIndex=i;group.add(poster);
   const parts=[];for(const[x,y,w,h]of[[-entry.width/2-.2,0,.22,entry.height+.6],[entry.width/2+.2,0,.22,entry.height+.6],[0,entry.height/2+.2,entry.width+.6,.22],[0,-entry.height/2-.2,entry.width+.6,.22]]){const m=new THREE.Mesh(geo,material);m.position.set(x,y,-.2);m.scale.set(w,h,.65);group.add(m);parts.push({mesh:m,x,y});}
   const score={open:0},timeline=gsap.timeline({paused:true}).to(score,{open:1,duration:1,ease:'power3.inOut'});
   this.records.push({entry,group,poster,texture,mat,geometry,parts,score,timeline});
  });
  this.light=new THREE.PointLight(0xc42c35,0,35,2);this.root.add(this.light);
 }
 poster(entry,index){
  const c=document.createElement('canvas');c.width=this.owner.compact?768:1024;c.height=Math.round(c.width*entry.height/entry.width);const x=c.getContext('2d'),w=c.width,h=c.height,s=w/1024;
  x.scale(s,s);const H=h/s;x.fillStyle=index%2?'#b52932':'#11151b';x.fillRect(0,0,1024,H);x.strokeStyle=index%2?'#efb9b6':'#cf3943';x.lineWidth=3;
  if(index%2){x.save();x.translate(400,H*.43);x.rotate(-.5);x.fillStyle='#101216';for(let j=0;j<3;j++)x.fillRect(j*170,-320,90,640);x.restore();}else{for(const r of[170,245,310]){x.beginPath();x.arc(520,H*.43,r,0,Math.PI*2);x.stroke();}x.beginPath();x.moveTo(150,H*.43);x.lineTo(880,H*.43);x.moveTo(520,H*.43-365);x.lineTo(520,H*.43+365);x.stroke();}
  x.fillStyle='#f4f2ed';x.font='500 24px SpaceGrotesk';x.fillText('ENVISION / '+String(index+1).padStart(2,'0'),65,85);x.fillText(entry.category.toUpperCase(),65,135);
  let size=entry.event.title.length>6?172:245;x.font=size+'px EnvisionDisplay';while(x.measureText(entry.event.title).width>900){size-=4;x.font=size+'px EnvisionDisplay';}x.fillText(entry.event.title,60,H-290);
  x.font='500 27px SpaceGrotesk';x.fillText(entry.event.detailsStatus==='verified'?'EXPLORE THE EVENT':'DETAILS COMING SOON',65,H-200);
  x.fillRect(65,H-153,894,2);x.font='600 28px SpaceGrotesk';x.fillText('EXPLORE EVENT',65,H-90);x.font='52px SpaceGrotesk';x.fillText('↗',900,H-80);
  const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;texture.minFilter=THREE.LinearFilter;texture.generateMipmaps=false;return texture;
 }
 resize(width){this.mobile=width<760;const scale=this.mobile?.43:width<1000?.7:1;this.scale=scale;for(const t of[this.entrance,this.challenge,this.exit,this.beyond])t.scale.setScalar(scale);this.gate.scale.x=this.mobile?.48:1;}
 update(z,dt){
  const active=z<-80;this.root.visible=active;if(!active){this.focus=-1;return false;}
  const gateOpen=1-smooth(7,28,z+103);this.gateTimeline.progress(gateOpen);this.gateParts.forEach((m,i)=>{const sign=i?1:-1;m.position.x=sign*(4.3+this.gateScore.open*9);m.rotation.y=sign*this.gateScore.open*.24;});
  for(const t of[this.entrance,this.challenge]){t.userData.material.opacity=smooth(2,12,z+99);t.visible=t.userData.material.opacity>.001;}
  this.hoverAmount+=((this.hover>=0?1:0)-this.hoverAmount)*(1-Math.exp(-dt*12));let focused=-1,best=Infinity;
  this.records.forEach((r,i)=>{
   const distance=z-r.entry.z,focus=1-smooth(18,36,Math.abs(distance-20));if(distance>7&&distance<42&&Math.abs(distance-20)<best){focused=i;best=Math.abs(distance-20);}
   r.timeline.progress(focus);const x=this.mobile?0:r.entry.side*4.4;
   r.group.position.set(x,0,r.entry.z+(this.hover===i?this.hoverAmount*.65:0));r.group.scale.setScalar(this.mobile?.7:this.scale);r.group.rotation.y=this.mobile?0:-r.entry.side*.12+(this.hover===i?this.hoverAmount*.035:0);r.group.visible=distance>1&&distance<68;
   r.parts.forEach(p=>{p.mesh.position.x=p.x+Math.sign(p.x)*r.score.open*1.2;p.mesh.position.y=p.y+Math.sign(p.y)*r.score.open*.9;p.mesh.rotation.z=(p.x?Math.sign(p.x):Math.sign(p.y))*r.score.open*.12;});r.mat.uniforms.opacity.value=smooth(1,8,distance)*(1-smooth(42,68,distance));r.mat.uniforms.hover.value=this.hover===i?this.hoverAmount:0;
  });if(this.mobile&&focused>=0)this.records.forEach((r,i)=>r.group.visible=i===focused);this.focus=focused;if(this.hover>=0&&this.hover!==focused)this.hover=-1;this.light.intensity=focused>=0?45:6;this.light.position.set(focused>=0?this.records[focused].group.position.x:0,4,z-15);
  return Math.abs(this.hoverAmount-(this.hover>=0?1:0))>.001;
 }
 hit(clientX,clientY){if(this.focus<0||!this.root.visible)return-1;this.pointer.set(clientX/this.owner.width*2-1,1-clientY/this.owner.height*2);this.ray.setFromCamera(this.pointer,this.owner.camera);const hit=this.ray.intersectObject(this.records[this.focus].poster,false)[0];return hit?this.focus:-1;}
 dispose(){this.gateTimeline.kill();for(const r of this.records){r.timeline.kill();r.texture.dispose();r.mat.dispose();r.geometry.dispose();}this.root.removeFromParent();}
}
