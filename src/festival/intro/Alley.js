import * as THREE from 'three';
import {smooth} from './config.js';
import {createSecuritySpotlight} from './SpotlightDirector.js';

const C={blue:0x0866f5,navy:0x071d45,yellow:0xffc43d,paper:0xf5f7fc,brick:0xb77652,stone:0xc6bb9e};
function canvasTexture(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;}
function surface(brick=false){return canvasTexture(512,512,(ctx,w,h)=>{
 ctx.fillStyle=brick?'#b48062':'#d5cdbb';ctx.fillRect(0,0,w,h);let seed=2026;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<9000;i++){ctx.fillStyle=rand()>.5?'#ffffff0c':'#071d4509';ctx.fillRect(rand()*w,rand()*h,rand()*4+1,rand()*3+1);}
 if(brick){ctx.strokeStyle='#534e474a';ctx.lineWidth=5;for(let y=0;y<512;y+=64){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(512,y);ctx.stroke();for(let x=(y/64%2)*64;x<512;x+=128){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y+64);ctx.stroke();}}}
 });}
export function buildAlley(scene,logoImage,mobile){
 const group=new THREE.Group();scene.add(group);
 const mats={},material=(name,color,roughness=.85)=>mats[name]||(mats[name]=new THREE.MeshStandardMaterial({color,roughness}));
 const boxGeo=new THREE.BoxGeometry(1,1,1),cylGeo=new THREE.CylinderGeometry(1,1,1,12),planeGeo=new THREE.PlaneGeometry(1,1);
 const box=(x,y,z,w,h,d,mat)=>{const m=new THREE.Mesh(boxGeo,mat);m.position.set(x,y,z);m.scale.set(w,h,d);m.castShadow=true;m.receiveShadow=true;group.add(m);return m;};
 const cylinder=(x,y,z,r,h,mat)=>{const m=new THREE.Mesh(cylGeo,mat);m.position.set(x,y,z);m.scale.set(r,h,r);m.castShadow=true;group.add(m);return m;};
 const brick=surface(true);brick.wrapS=brick.wrapT=THREE.RepeatWrapping;brick.repeat.set(6,2.6);
 const wallmat=new THREE.MeshStandardMaterial({map:brick,roughness:.98});
 const plaster=surface();plaster.wrapS=plaster.wrapT=THREE.RepeatWrapping;plaster.repeat.set(2,1);
 const pale=new THREE.MeshStandardMaterial({map:plaster,roughness:.98});
 const navy=material('navy',C.navy),blue=material('blue',C.blue),yellow=material('yellow',C.yellow),paper=material('paper',C.paper),metal=material('metal',0x5a7183,.45),road=material('road',0x696c71,.98);
 const asphalt=surface();asphalt.wrapS=asphalt.wrapT=THREE.RepeatWrapping;asphalt.repeat.set(14,5);road.map=asphalt;road.bumpMap=asphalt;road.bumpScale=.014;
 box(3,-.16,4,40,.3,13,road);box(3,-.015,.65,40,.12,1.4,material('pavement',0xc5c6be));
 box(3,.08,1.4,40,.17,.13,paper);
 box(2,4,-.35,38,8,.65,wallmat);
 const plasterPanel=box(0,2.55,.005,6.8,3.3,.1,pale);
 box(0,4.35,.12,7.1,.16,.45,navy);
 box(-10,5.5,.0,5,11,.8,pale);box(13,5.3,.0,9,10.6,.9,material('ochre',0xba9979));
 box(-8,4,10.5,5,8,2,blue);box(10,5,10.8,6,10,2,pale);
 // Rooflines, pilasters and stepped parapets give the compact set its silhouette.
 for(const x of[-12,-8,8,14,19]){box(x,8.2,-.05,.25,1,.9,paper);box(x,7.8,.15,3.8,.22,1.1,navy);}
 box(-5.9,2.0,.1,2.1,4,.28,navy);box(-5.9,1.8,.27,1.7,3.4,.1,blue);
 for(let i=0;i<4;i++)box(-6.65+i*.5,1.8,.34,.04,3.4,.08,metal);
 box(-5.9,3.6,.36,1.8,.16,.4,yellow);cylinder(-5.3,1.7,.45,.05,.28,yellow);
 const windows=new THREE.InstancedMesh(boxGeo,material('glass',0x28516e,.25),28),frames=new THREE.InstancedMesh(boxGeo,paper,28),matrix=new THREE.Matrix4();
 for(let i=0;i<28;i++){const x=-12+(i%14)*2.6,y=5.1+Math.floor(i/14)*1.9;matrix.compose(new THREE.Vector3(x,y,.52),new THREE.Quaternion(),new THREE.Vector3(1.17,1.42,.17));frames.setMatrixAt(i,matrix);matrix.compose(new THREE.Vector3(x,y,.65),new THREE.Quaternion(),new THREE.Vector3(.96,1.2,.1));windows.setMatrixAt(i,matrix);}group.add(frames,windows);
 const trim=new THREE.InstancedMesh(boxGeo,paper,84);for(let i=0;i<28;i++){const x=-12+(i%14)*2.6,y=5.1+Math.floor(i/14)*1.9;for(let j=0;j<3;j++){matrix.compose(new THREE.Vector3(x,y+(j===2?-.76:0),j===2?.69:.76),new THREE.Quaternion(),new THREE.Vector3(j===0?.045:j===1?1:1.35,j===0?1.25:.055,j===2?.38:.08));trim.setMatrixAt(i*3+j,matrix);}}group.add(trim);
 // Drain channels and a recessed access cover interrupt the otherwise clean road plane.
 box(3,.005,1.62,36,.012,.18,navy);for(let i=0;i<12;i++)box(-1+i*.10,.015,1.62,.035,.015,.19,metal);
 box(5,.012,4,1.1,.02,.8,navy);for(let i=0;i<7;i++)box(4.55+i*.14,.026,4,.03,.012,.65,metal);
 for(const x of[-10,5.3,17]){cylinder(x,2.4,.24,.07,4.8,metal);box(x,1.1,.3,.35,.6,.3,navy);}
 for(const x of[-8.3,7.5,15.3]){box(x,4.25,.38,1.3,.8,.7,paper);cylinder(x,4.25,.79,.27,.06,navy).rotation.x=Math.PI/2;for(let n=0;n<4;n++)box(x-.4,4+n*.12,.78,.2,.035,.04,metal);}
 // Louvered utility cabinet, wheels, bin lid and refuge bollards.
 box(5.4,.8,.64,1.2,1.5,.8,metal);for(let n=0;n<6;n++)box(5.4,.45+n*.14,1.06,.85,.035,.03,navy);
 box(-8.5,.72,1.15,2,1.2,1.1,blue);const lid=box(-8.5,1.35,1.15,2.12,.14,1.2,navy);lid.rotation.z=-.05;
 for(const x of[-9.2,-7.8])cylinder(x,.14,1.45,.15,.15,navy).rotation.x=Math.PI/2;
 for(const x of[-4.5,4.6,11]){cylinder(x,.42,1.7,.09,.84,navy);cylinder(x,.54,1.7,.095,.12,yellow);}
 const seams=new THREE.InstancedMesh(boxGeo,material('seam',0x494e56),54);
 for(let i=0;i<54;i++){matrix.compose(new THREE.Vector3(-15+i%27*1.4,.052,.15+Math.floor(i/27)*.9),new THREE.Quaternion(),new THREE.Vector3(.015,.005,.78));seams.setMatrixAt(i,matrix);}group.add(seams);
 for(let x=-15;x<22;x+=3.4)box(x,.003,5.2,1.1,.008,.09,yellow);
 function sign(text,x,y,z,w,h,bg,fg){const tex=canvasTexture(512,256,(ctx)=>{ctx.fillStyle=bg;ctx.fillRect(0,0,512,256);ctx.strokeStyle=fg;ctx.lineWidth=6;ctx.strokeRect(12,12,488,232);ctx.fillStyle=fg;ctx.font='bold 51px Arial';ctx.textAlign='center';text.split('|').forEach((line,i)=>ctx.fillText(line,256,100+i*65));});const m=new THREE.Mesh(planeGeo,new THREE.MeshBasicMaterial({map:tex,toneMapped:false}));m.position.set(x,y,z);m.scale.set(w,h,1);group.add(m);return m;}
 sign('MAKE|YOUR MARK',-3.95,2.1,.18,1.1,1.45,'#0866f5','#f5f7fc').rotation.z=.06;
 sign('NO|SIDELINES',4.0,2.3,.17,1.05,1.5,'#ffc43d','#071d45').rotation.z=-.05;
 sign('STUDIO|LANE  ↗',-5.9,4.05,.45,1.8,.65,'#071d45','#ffc43d');
 sign('CREATE|SOMETHING',11.5,2.7,.48,2.5,2,'#0866f5','#f5f7fc');
 for(const x of[-3.8,3.9])sign('ENV / 01',x,1.14,.18,.6,.24,'#f5f7fc','#071d45');
 for(let i=0;i<3;i++){const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(-13,7+i*.25,0),new THREE.Vector3(0,6+i*.3,4),new THREE.Vector3(13,8+i*.25,10)]);const cable=new THREE.Mesh(new THREE.TubeGeometry(curve,24,.018,4,false),navy);group.add(cable);}
 const pennants=[];for(let i=0;i<8;i++){const m=new THREE.Mesh(new THREE.ConeGeometry(.15,.38,3),i%2?yellow:blue);m.position.set(-4+i*1.2,5.5-Math.sin(i/7*Math.PI)*.4,3.5);m.rotation.z=Math.PI;group.add(m);pennants.push(m);}
 // Rear silhouettes have windows and roof plant, but consume very few draw calls.
 for(let i=0;i<7;i++){const x=20+i*3.5,z=-3-i%2*3;box(x,4.5+i%3,z,3,9+i%3*2,3,material('distant'+i,0x8ba1b5+i*0x020201));box(x,9+i%3*2,z,2,.15,3.2,paper);}
 const logoTexture=canvasTexture(2048,Math.round(2048*logoImage.naturalHeight/logoImage.naturalWidth),(ctx,w,h)=>ctx.drawImage(logoImage,0,0,w,h));logoTexture.anisotropy=4;
 const paint={value:0},handoff={value:0},muralMaterial=new THREE.MeshStandardMaterial({map:logoTexture,transparent:true,depthWrite:false,roughness:.95,metalness:0});
 muralMaterial.onBeforeCompile=shader=>{shader.uniforms.uPaint=paint;shader.uniforms.uHandoff=handoff;shader.fragmentShader='uniform float uPaint;uniform float uHandoff;\n'+shader.fragmentShader;shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 float band=floor(vMapUv.y*7.0);float edge=uPaint*1.28-mod(band,2.0)*.12;float grain=sin(vMapUv.y*370.0)*.012;if(vMapUv.x>edge+grain)discard;`);shader.fragmentShader=shader.fragmentShader.replace('#include <colorspace_fragment>','#include <colorspace_fragment>\n gl_FragColor.rgb=mix(gl_FragColor.rgb,sRGBTransferOETF(vec4(diffuseColor.rgb,1.)).rgb,uHandoff);');};
 const mural=new THREE.Mesh(new THREE.PlaneGeometry(5.8,5.8*logoImage.naturalHeight/logoImage.naturalWidth),muralMaterial);mural.position.set(0,2.55,.075);group.add(mural);
 const drips=[];for(let i=0;i<3;i++){const m=box([-2.2,-.9,1.75][i],1.43-i*.015,.09,.012,.04+i*.018,.005,blue);m.visible=false;drips.push(m);}
 // Keep every original alley mesh; add only practical lamp/neon strips.
 const glow=new THREE.MeshStandardMaterial({color:0xffd38b,emissive:0xffbd59,emissiveIntensity:3});box(-5.9,3.64,.61,1.7,.045,.04,glow);box(7.5,4.74,.75,1.05,.035,.04,glow);
 const accent=new THREE.MeshStandardMaterial({color:C.blue,emissive:C.blue,emissiveIntensity:2});box(-6.75,2,.42,.025,3.2,.035,accent);
 const security=createSecuritySpotlight(scene);
 const update=(t,actor)=>{paint.value=smooth(.1,3.12,t);handoff.value=smooth(9.9,10.8,t);drips.forEach((m,i)=>m.visible=t>1.7+i*.07);pennants.forEach((p,i)=>p.rotation.x=Math.sin(t*1.5+i)*.09);security.update(t,actor);};
 return {group,mural,update,paint,handoff,security,plasterPanel};
}
