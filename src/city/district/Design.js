import * as THREE from 'three';

export const BRAND = '#046af8';
export const SITE_BLUE = '#0866f5';
export const OBSERVATION = Object.freeze({ x: -92, z: 1.65, radius: 3.1, towerZ: 12 });
export const PLAZA = Object.freeze({ x: -101, z: 14 });
export const GUARDIAN = Object.freeze({ x: -38, z: 22 });
export const SIGNALS = Object.freeze({
  hq: 'THE FRAME / EVERY SIGNAL HAS A SOURCE',
  events: 'COMPETITION FLOOR / EVENT PROGRAMME',
  registration: 'REGISTRATION / CHECK CURRENT ACCESS',
  campus: 'LEVEL 06 / CAMPUS COMMAND',
  schedule: 'TIME TOWER / FESTIVAL PROGRAMME',
  media: 'MEMORY VAULT / FESTIVAL ARCHIVE',
  arcade: 'GAME ARCADE / PLAY THE SIGNAL',
  tsdc: 'TSDC / THAKUR SHYAMNARAYAN DEGREE COLLEGE',
});

const textureRoot = '/district-zero-assets/optimized/textures/';

export function materials(assets) {
  const standard = (color, metalness, roughness, extra) => assets.material(new THREE.MeshStandardMaterial({color, metalness, roughness, ...extra}));
  const light = (color, intensity) => standard(color,.27,.38,{emissive:color,emissiveIntensity:intensity});
  const palette = {
    road:standard('#a2abb2',.08,.78), tile:standard('#97a1a5',.06,.87), concrete:standard('#b5c4d0',.13,.71),
    ink:standard('#182838',.37,.63), panel:standard('#798a99',.42,.43), frost:standard('#c0cad5',.44,.37),
    blue:standard('#235287',.32,.52), deep:standard('#183d63',.48,.39), glass:standard('#344b61',.54,.31),
    glassTeal:standard('#2c5264',.46,.38), stone:standard('#959a99',.06,.8),
    cladding:standard('#607685',.26,.5), trim:standard('#9ca6ac',.45,.41), roof:standard('#45525c',.16,.85),
    curb:standard('#a9a5a1',.02,.78), seam:standard('#242c33',.02,.91), deckPaving:standard('#6a7a85',.05,.8),
    windowGlow:light('#dfc195',.34), windowCool:light('#9ebed0',.23),
    glassLit:standard('#275570',.62,.23,{emissive:'#12384f',emissiveIntensity:.45}),
    rail:standard('#728da3',.66,.37), white:light('#dceeff',.77), cyan:light('#65d9ff',1.05),
    signal:light(SITE_BLUE,1.12), marking:standard('#a0bbca',.12,.63,{emissive:'#56768d',emissiveIntensity:.25}),
    dim:light('#265ca9',.37), sky1:standard('#354d65',.12,.82), sky2:standard('#2b4162',.23,.77),
    sky3:standard('#4b6072',.12,.8), hazeGlass:light('#87c7ee',.32),
  };
  palette.road.normalScale.setScalar(.48);
  palette.tile.normalScale.setScalar(.63);
  palette.road.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vAsphaltPosition;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvAsphaltPosition=(modelMatrix * vec4(transformed,1.0)).xz;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vAsphaltPosition;')
      .replace('#include <color_fragment>',`#include <color_fragment>
        float laneDistance=abs(vAsphaltPosition.y);
        float traffic=1.0-smoothstep(.11,.38,abs(abs(laneDistance-2.12)-.66));
        float repair=(1.0-smoothstep(.05,.13,abs(vAsphaltPosition.y+2.9))) * smoothstep(.24,.52,sin(vAsphaltPosition.x*.19));
        float variation=sin(vAsphaltPosition.x*.21+sin(vAsphaltPosition.y*1.9))*sin(vAsphaltPosition.x*.085-vAsphaltPosition.y*3.6);
        diffuseColor.rgb*=.99+variation*.125-repair*.23-traffic*.12;`)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        roughnessFactor=mix(.54,.94,clamp(roughnessFactor,0.0,1.0))-traffic*.13;`);
  };
  palette.panel.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vDistrictPosition;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvDistrictPosition=(modelMatrix * vec4(transformed,1.0)).xyz;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vDistrictPosition;')
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec2 inkCoordinates=vDistrictPosition.xy+vDistrictPosition.zy*.41;
        float inkBand=1.0-step(.26,fract(inkCoordinates.y*.37));
        float stipple=1.0-smoothstep(.19,.35,length(fract(inkCoordinates*12.0)-.5));
        diffuseColor.rgb*=1.0-inkBand*stipple*.21;`);
  };
  const loader=new THREE.TextureLoader();
  function apply(name,filename,slot,color=false) {
    const texture=loader.load(textureRoot+filename,loaded=>{
      if(assets.disposed)loaded.dispose();
      else for(const key of [].concat(slot)){palette[name][key]=loaded;palette[name].needsUpdate=true;}
    },undefined,()=>texture.dispose());
    texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.anisotropy=4;
    if(color)texture.colorSpace=THREE.SRGBColorSpace;
    return texture;
  }
  return {palette,apply};
}

export function box(parent,material,w,h,d,x,y,z) {
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
  mesh.position.set(x,y,z);mesh.receiveShadow=true;parent.add(mesh);return mesh;
}

export function block(parent,material,width,depth,height,cut,x,y,z) {
  const w=width/2,d=depth/2,c=Math.min(cut,w*.8,d*.8);
  const shape=new THREE.Shape();
  const points=[[-w+c,-d],[w-c,-d],[w,-d+c],[w,d-c],[w-c,d],[-w+c,d],[-w,d-c],[-w,-d+c]];
  points.forEach(([a,b],i)=>i?shape.lineTo(a,b):shape.moveTo(a,b));
  const geometry=new THREE.ExtrudeGeometry(shape,{depth:height,bevelEnabled:false});
  geometry.rotateX(Math.PI/2);
  const uv=geometry.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/4,uv.getY(i)/4);
  const mesh=new THREE.Mesh(geometry,material);mesh.position.set(x,y+height,z);
  mesh.receiveShadow=true;parent.add(mesh);return mesh;
}

export function profile(parent,material,points,depth,x,y,z) {
  const shape=new THREE.Shape();points.forEach(([a,b],i)=>i?shape.lineTo(a,b):shape.moveTo(a,b));
  const geometry=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false});
  const uv=geometry.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/4,uv.getY(i)/4);
  const mesh=new THREE.Mesh(geometry,material);mesh.position.set(x,y,z);mesh.receiveShadow=true;parent.add(mesh);return mesh;
}

export function beam(parent,material,a,b,w,d=w) {
  const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),mid=start.clone().lerp(end,.5);
  const member=box(parent,material,w,start.distanceTo(end),d,mid.x,mid.y,mid.z);
  member.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),end.sub(start).normalize());return member;
}

export function dial(parent,material,radius,tube,x,y,z,sides=32,arc=Math.PI*2) {
  const mesh=new THREE.Mesh(new THREE.TorusGeometry(radius,tube,5,sides,arc),material);
  mesh.position.set(x,y,z);parent.add(mesh);return mesh;
}

export function board(root,mat,w,h,x,y,z) {
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat);mesh.position.set(x,y,z);root.add(mesh);return mesh;
}

export function graphic(assets,w,h,draw,{lit=false}={}) {
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  draw(canvas.getContext('2d'),w,h);
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
  return assets.material(new THREE.MeshBasicMaterial({map,toneMapped:!lit,transparent:true,alphaTest:.07}));
}

export function signage(assets,title,caption='',index='') {
  return graphic(assets,1024,236,(g,w,h)=>{
    g.fillStyle='#071629';g.fillRect(0,0,w,h);
    g.fillStyle=BRAND;g.fillRect(0,0,17,h);g.fillRect(w-165,h-11,165,11);
    g.fillStyle='#163151';
    for(let x=0;x<170;x+=18){g.beginPath();g.moveTo(w-x,0);g.lineTo(w-x-100,h);g.strokeStyle='#193b5c';g.lineWidth=2;g.stroke();}
    g.textBaseline='middle';g.fillStyle='#e5f2ff';g.font='bold 102px EnvisionDisplay, sans-serif';g.fillText(title,50,94,924);
    g.fillStyle='#81c3ed';g.font='bold 24px monospace';g.fillText(caption,54,187,780);
    g.fillStyle='#e5f2ff';g.textAlign='right';g.fillText(index,w-38,187);
  },{lit:true});
}

export function logoMaterial(assets) {
  const result=graphic(assets,512,208,()=>{},{lit:true});
  const img=new Image();img.onload=()=>{
    if(assets.disposed)return;
    const canvas=result.map.image;canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);result.map.needsUpdate=true;
  };img.src='/logo.png';return result;
}

export function subset(parent,name,x=0,y=0,z=0,yaw=0) {
  const group=new THREE.Group();group.name=name;group.position.set(x,y,z);group.rotation.y=yaw;parent.add(group);return group;
}
