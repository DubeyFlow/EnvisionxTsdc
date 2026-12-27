import * as THREE from 'three';
import { batch } from '../StaticBatch.js';
import { DenseGroundQuery } from '../neon/DenseGroundQuery.js';
import { BUILDING_CORES, CROSS_STREETS } from '../neon/DenseLayout.js';
import { OBSERVATION, PLAZA, SIGNALS, beam, block, board, box, dial, graphic, profile, signage, subset } from './Design.js';
import { buildTower } from './Envelope.js';

function surface(parent, material, triangles, y, repeat) {
  const positions=[],uv=[];
  for(const tri of triangles) {
    const [a,b,c]=tri;
    const up=(b.z-a.z)*(c.x-a.x)-(b.x-a.x)*(c.z-a.z)>0;
    for(const p of up?tri:[a,c,b]){positions.push(p.x,y,p.z);uv.push(p.x/repeat,p.z/repeat);}
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.computeVertexNormals();
  const mesh=new THREE.Mesh(geometry,material);mesh.receiveShadow=true;parent.add(mesh);return mesh;
}

export function buildStreet(root,roads,m,assets) {
  const group=subset(root,'Zero Avenue and side streets');
  box(group,m.ink,340,.25,270,0,-.17,0);
  surface(group,m.road,roads.surface().triangles,.012,6);
  surface(group,m.tile,new DenseGroundQuery('pavement').triangles,.062,5);
  const furnishings=subset(group,'Street infrastructure');
  const lampPool=graphic(assets,128,128,g=>{
    const light=g.createRadialGradient(64,64,1,64,64,64);
    light.addColorStop(0,'rgba(178,158,119,.19)');
    light.addColorStop(.52,'rgba(151,133,105,.08)');
    light.addColorStop(1,'rgba(136,120,96,0)');
    g.fillStyle=light;g.fillRect(0,0,128,128);
  });
  lampPool.alphaTest=0;lampPool.depthWrite=false;
  for(let x=-112;x<116;x+=4) {
    if(CROSS_STREETS.some(j=>Math.abs(x-j)<4.5))continue;
    box(furnishings,m.marking,1.3,.012,.065,x,.031,0);
    for(const z of [-3.99,3.99]) {
      box(furnishings,m.marking,3.98,.012,.045,x,.031,z);
      if(roads.surface().point(x,z*1.29))continue;
      box(furnishings,m.curb,3.87,.13,.19,x,.085,z*1.29);
      box(furnishings,m.seam,3.92,.022,.052,x,.071,z*1.25);
    }
  }
  for(const x of CROSS_STREETS)for(const side of [-1,1]) {
    for(let i=-2;i<=2;i++)box(furnishings,m.marking,.24,.012,1.17,x+i*.59,.034,side*5.75);
    for(let z=9;z<56;z+=4)box(furnishings,m.marking,.05,.012,1.5,x,.034,z*side);
  }
  for(const x of [-112,-88,-72,-47,-31,-8,12,31,48,69,86,111])for(const z of [-5.18,5.18]){
    if(roads.surface().point(x,z)||CROSS_STREETS.some(j=>Math.abs(j-x)<4.5))continue;
    const inward=-Math.sign(z);
    box(furnishings,m.panel,.28,.42,.5,x,.27,z);
    box(furnishings,m.ink,.14,5.6,.24,x,2.92,z);
    beam(furnishings,m.rail,[x,4.6,z],[x,5.79,z+inward*.96],.14,.24);
    box(furnishings,m.panel,.34,.18,1.09,x,5.72,z+inward*1.38);
    box(furnishings,m.windowGlow,.2,.022,.93,x,5.62,z+inward*1.38);
    board(furnishings,lampPool,5.8,3.85,x,.027,z+inward*2.48).rotation.x=-Math.PI/2;
    box(furnishings,m.ink,.6,.022,.31,x-1.4,.077,z);
    for(let i=0;i<7;i++)box(furnishings,m.rail,.025,.014,.24,x-1.67+i*.087,.096,z);
    box(furnishings,m.blue,.75,.09,1.9,x+1.55,.12,z+Math.sign(z)*.71);
    box(furnishings,m.panel,.62,.5,1.8,x+1.55,.37,z+Math.sign(z)*.71);
    box(furnishings,m.frost,.7,.13,1.94,x+1.55,.7,z+Math.sign(z)*.71);
  }
  batch(furnishings);
  const arrow=graphic(assets,256,256,(g)=>{
    g.strokeStyle='#bedde9';g.lineWidth=13;g.beginPath();g.moveTo(128,218);g.lineTo(128,48);g.moveTo(72,107);g.lineTo(128,48);g.lineTo(184,107);g.stroke();
  });
  const markings=subset(group,'Traffic decals');
  for(const x of [-109,-70,-32,6,45,83,108]) {
    const decal=board(markings,arrow,1.24,1.24,x,.035,2.72);decal.rotation.set(-Math.PI/2,0,-Math.PI/2);
  }
  batch(markings);
  return group;
}

export function buildNeighborhood(root,m) {
  for(const [i,b] of BUILDING_CORES.entries())buildTower(root,b,i,m);
  // Above the driving envelope. Support structure lands behind the street façades.
  for(const [x1,x2,y,z] of [[-65,-27,25,-20],[-9,25,30,24],[38,75,32,-22],[-58,-58,19,0],[29,29,22,0],[74,74,26,0]]) {
    const along=x1!==x2,a=along?[x1,y,z]:[x1,y,-20],b=along?[x2,y,z]:[x2,y,20];
    const link=subset(root,'Elevated glazed connection');
    beam(link,m.panel,a,b,.61,3.05);
    beam(link,m.cyan,[a[0],y-.35,a[2]],[b[0],y-.35,b[2]],.055,3.02);
    beam(link,m.glass,[a[0],y+1.6,a[2]],[b[0],y+1.6,b[2]],2.4,2.7);
    for(let i=1;i<8;i++) {
      const x=a[0]+(b[0]-a[0])*i/8,z0=a[2]+(b[2]-a[2])*i/8;
      beam(link,m.rail,[x,y+.1,z0],[x+(along?.95:0),y+3.15,z0+(along?0:.95)],along?.19:3,along?3:.19);
    }
    batch(link);
  }
}

const stylers={
  hq(g,m){
    profile(g,m.frost,[[-11,0],[-7,15],[-2,21],[9,21],[12,15],[12,12],[-1,12],[-4,7],[-5,0]],4,-.5,0,-5.4);
    profile(g,m.blue,[[-10,4],[-5,15],[9,15],[11,18],[-1,18],[-7,11]],1.1,0,0,-.48);
    const upper=[[-8.1,0],[6.9,0],[8.4,1.6],[8,4.05],[-3.4,4.05],[-7.3,2.35]];
    profile(g,m.glassTeal,upper,.5,0,10.4,-.63);
    for(let i=0;i<9;i++){
      const x=-6.8+i*1.57;
      beam(g,m.trim,[x,10.42,-.08],[x+1.3,13.8,-.08],.12,.32);
    }
    for(const x of [-7.6,7.6]){
      profile(g,m.stone,[[-1.25,0],[1.25,0],[.89,4.4],[-.55,5.7],[-1.25,3.95]],.68,x,0,-.86);
      for(let y=.62;y<3.65;y+=.31)box(g,m.trim,1.48,.046,.15,x,y,-.13);
    }
    box(g,m.cyan,12,.1,.11,1,12.79,.07);
  },
  events(g,m){
    for(let i=0;i<7;i++) {
      const x=-10.5+i*3.5,h=12.5+(3-Math.abs(i-3))*.98;
      profile(g,i%2?m.frost:m.panel,[[-.55,0],[.5,0],[1.1,h*.49],[.75,h-1.2],[-.8,h],[-1.1,h*.48]],4.5,x,0,-5.6);
      profile(g,m.stone,[[-.5,.85],[.42,.54],[.76,4.4],[.32,5.42],[-.66,4.68]],.22,x,0,-1.08);
      for(const y of [1.08,2.45,3.82])beam(g,m.seam,[x-.46,y,-.84],[x+.49,y-.16,-.84],.035,.032);
      beam(g,m.white,[x-.42,6,-.85],[x-.55,h-1.1,-.88],.13,.12);
    }
    profile(g,m.cladding,[[-11.5,0],[-10,1.7],[-5.4,2.7],[5.4,2.7],[10,1.7],[11.5,0]],5.4,0,11.4,-6.25);
    profile(g,m.glassTeal,[[-10.2,0],[-8.3,2.9],[8.3,2.9],[10.2,0]],1.15,0,9.7,-2.1);
    for(let x=-8;x<=8;x+=1.6)beam(g,m.trim,[x,9.8,-.91],[x*.92,12.47,-.91],.073,.16);
    block(g,m.frost,13,5.4,.7,1.2,0,6.5,-2.2);
  },
  registration(g,m){
    for(const x of [-7,7]){
      profile(g,m.frost,[[-2.6,0],[2.6,0],[1.6,6],[1.3,11.8],[-2.7,11.3]],2.9,x,0,-3.6);
      profile(g,m.blue,[[-1.4,4],[1.5,4],[1,9.2],[-.65,10.3]],.22,x,0,-.64);
      for(let y=2;y<9;y+=.52) box(g,m.ink,2.4,.1,.23,x,y,-.45);
    }
    box(g,m.panel,16,3.7,5.2,0,10,-3.22);
    box(g,m.cyan,12,.075,.075,0,8.42,-.49);
    profile(g,m.ink,[[-5,5.3],[-4,7.7],[4,7.7],[5,5.3],[4.7,4.4],[-4.7,4.4]],1.8,0,0,-2.1);
  },
  campus(g,m){
    block(g,m.panel,23,12,6.8,2.8,0,0,-6.6);
    block(g,m.frost,21,12,1.05,3,0,6.8,-6);
    profile(g,m.glassTeal,[[-8.2,0],[-5.8,4.6],[5.8,4.6],[8.2,0]],6.8,0,7.75,-9.1);
    for(let i=-4;i<=4;i++)beam(g,m.trim,[i*1.78,7.8,-2.26],[i*1.33,12.26,-2.26],.105,.24);
    block(g,m.blue,17,8.8,.65,2.5,0,12.75,-6.4);
    for(const x of [-10,-7,7,10])beam(g,m.rail,[x,1,-.44],[x*.68,7.4,-2.3],.53,.46);
    for(const x of [-5.6,5.6])beam(g,m.cyan,[x,1.4,-.33],[x,4.7,-.33],.14,.1);
    const aerial=dial(g,m.frost,3,.13,0,14,-5);aerial.rotation.set(Math.PI/3,0,.22);
    beam(g,m.cyan,[0,13.4,-5],[0,17,-5],.15);
  },
  schedule(g,m){
    block(g,m.panel,12,7,9,1.7,0,0,-4.05);
    block(g,m.frost,10,6.5,17,2,0,9,-4.05);
    block(g,m.deep,7.2,6,17,1.4,0,26,-4.05);
    for(const x of [-3.2,3.2])beam(g,m.signal,[x,13,-.71],[x,39,-.9],.13,.11);
    for(const y of [10,22,29,41])block(g,m.rail,11,8.1,.45,1.2,0,y,-4.2);
    dial(g,m.ink,4.65,.53,0,17,-.29);dial(g,m.cyan,4.41,.075,0,17,.09);
    for(let i=0;i<12;i++){
      const angle=i*Math.PI/6;
      beam(g,m.white,[Math.cos(angle)*3.8,17+Math.sin(angle)*3.8,.04],[Math.cos(angle)*4.12,17+Math.sin(angle)*4.12,.04],.1);
    }
  },
  media(g,m){
    for(let i=0;i<4;i++){
      const x=-8.1+i*5.4,y=6.8+i*2.4;
      block(g,i%2?m.glassTeal:m.glass,6.6,5.1,y,1.7,x,0,-4.32-i*.5);
      block(g,m.frost,6.85,5.4,.5,1.25,x,y,-4.31-i*.5);
      beam(g,m.rail,[x-2.1,.4,-1.6-i*.53],[x+2.2,y-.37,-1.6-i*.53],.24,.29);
      for(const dx of [-2,-.73,.68,1.98])beam(g,m.trim,[x+dx,.8,-1.69-i*.5],[x+dx,y-.25,-1.69-i*.5],.07,.1);
      box(g,m.cyan,4.8,.09,.08,x,y-.18,-1.56-i*.5);
    }
    block(g,m.blue,13,4.6,.64,1.3,0,6.7,-2.1);
  },
  arcade(g,m){
    block(g,m.deep,15,7,11,1.7,0,0,-4.5);
    for(const x of [-5.4,5.4])for(let i=0;i<4;i++){
      box(g,m.blue,1.9-i*.22,.95,.65,x,5.4+i*1.15,-.42);
      box(g,m.cyan,.22,.25,.085,x,5.4+i*1.15,-.07);
    }
    block(g,m.rail,12.5,6.8,.88,1.2,0,10.1,-4.5);
  },
  tsdc(g,m){
    block(g,m.concrete,15,8,8.1,1.3,0,0,-5.6);
    block(g,m.frost,13,7.4,.66,1.2,0,8.1,-5.7);
    for(let x=-5.8;x<6;x+=2.9)box(g,m.rail,.26,7.7,.75,x,4,-1.3);
    box(g,m.glass,12.7,2.8,1,0,5.8,-2.5);
  },
};

export function buildDestination(facade,d,index,m,assets,logo,rotors) {
  const shell=subset(facade.root,`District Zero ${d.id}`);
  stylers[d.id](shell,m);
  const heading={hq:'ENVISION HQ',events:'THE ARENA',registration:'ACCESS CONTROL',campus:'CAMPUS COMMAND',schedule:'TIME TOWER',media:'MEMORY VAULT',arcade:'GAME ARCADE',tsdc:'TSDC'}[d.id];
  board(shell,signage(assets,heading,SIGNALS[d.id],String(index+1).padStart(2,'0')),d.id==='campus'?13:11,2.54,0,d.id==='schedule'?10.75:9.0,.28);
  if(d.id==='hq')board(shell,logo,9,3.66,3.2,16.3,.32);
  if(d.id==='campus') {
    const map=new THREE.TextureLoader().load('/assets/site/dimension-campus.webp');map.colorSpace=THREE.SRGBColorSpace;
    const display=assets.material(new THREE.MeshBasicMaterial({map,toneMapped:false}));
    for(const x of [-7.25,7.25])board(shell,display,4.55,2.68,x,3,.12);
  }
  if(d.id==='media')board(shell,signage(assets,'OPEN ARCHIVE','ENTER FOR THE FESTIVAL GALLERY'),6,1.4,-7.35,3.2,.12);
  if(d.id==='schedule') {
    const arm=subset(facade.root,'Animated mechanical dial',0,17,.18);arm.userData.dynamic=true;
    beam(arm,m.white,[0,-.35,0],[0,2.74,0],.17,.16);beam(arm,m.signal,[0,0,.08],[1.9,1,.08],.14,.14);
    rotors.push(arm);
  }
  const proximity=subset(facade.root,'Entrance signal',0,4.11,.49);
  const material=assets.material(m.cyan.clone());
  box(proximity,material,4.55,.065,.09,0,0,0);box(proximity,material,.044,2.96,.052,-2.38,-1.48,0);box(proximity,material,.044,2.96,.052,2.38,-1.48,0);
  batch(shell);batch(proximity);
  // Only the authored frame around the legal entry glows as the car approaches.
  return amount=>{material.emissiveIntensity=.18+amount*1.25;};
}

export function buildPlaza(root,m,assets,logo) {
  const base=subset(root,'The Frame Plaza',PLAZA.x,.055,PLAZA.z);
  block(base,m.stone,25,15,.075,2.4,0,0,.3);
  for(const z of [-6.6,-4.9,4.9,6.6])box(base,m.dim,22,.02,.055,0,.096,z);
  for(let x=-10;x<=10;x+=2.5)box(base,m.ink,.032,.012,12.6,x,.082,0);
  for(let z=-5;z<=5;z+=2.5)box(base,m.seam,21.5,.01,.03,0,.083,z);
  const monument=subset(base,'The Frame',0,0,-4.2,-Math.PI*.5);
  const pts=[[-8,0],[-8,9],[-4.1,15.9],[6,15.9],[8.4,12.8],[8.4,5.6],[5.7,2.5],[1,2.5]];
  for(let layer=0;layer<4;layer++)for(let i=1;i<pts.length;i++){
    const a=pts[i-1],b=pts[i],z=layer*1.1-1.65;
    beam(monument,layer%2?m.blue:m.frost,[a[0],a[1],z],[b[0],b[1],z],layer===0?1.14:.71,1.02);
    if(layer%2===0)beam(monument,m.signal,[a[0]*.97,a[1],z+.58],[b[0]*.97,b[1],z+.58],.08,.08);
  }
  beam(monument,m.ink,[-6.8,7.8,1.95],[7.4,7.8,1.95],.22,.32);
  board(monument,logo,13.4,5.45,.22,8.2,2.16);
  board(monument,signage(assets,'DISTRICT ZERO','THE FRAME / ZERO AVENUE','00'),8,1.85,0,3.94,2.08);
  // Crown bridge visible above the cockpit horizon as visitors arrive.
  const gantry=subset(root,'Arrival gantry',-87,0,0,-Math.PI/2);
  for(const x of [-9.3,9.3]) {
    beam(gantry,m.ink,[x,.1,1],[x*.81,12,-1],1.25,1.5);
    beam(gantry,m.frost,[x+.4,1.3,1.77],[x*.83,11.9,-.18],.3,.36);
  }
  beam(gantry,m.blue,[-7.8,12,-.91],[7.65,12,-.91],1.35,2.6);
  beam(gantry,m.cyan,[-7.95,11.42,.41],[7.73,11.42,.41],.11,.14);
  board(gantry,signage(assets,'ZERO AVENUE','THE FRAME   /   FESTIVAL DISTRICT','→'),13,3,0,12,.51);
  const lift=subset(root,'Observation lift',OBSERVATION.x,0,OBSERVATION.towerZ);
  for(const x of [-2.3,2.3])for(const z of [-2,2]){
    box(lift,m.rail,.56,46,.56,x,23,z);box(lift,m.dim,.08,43,.09,x+.24,23,z-.29);
  }
  for(let y=5;y<45;y+=6){
    beam(lift,m.panel,[-2.32,y,-2],[2.32,y+6,-2],.3,.31);
    beam(lift,m.rail,[-2.32,y,-2],[2.32,y,-2],.3,.3);
  }
  block(lift,m.glass,6.35,5.3,2.35,.68,0,0,0);
  board(lift,signage(assets,'OBSERVATION','STOP AT THE LIFT BAY','↑'),7,1.62,0,3,-2.01).rotation.y=Math.PI;
  block(lift,m.frost,9.5,7.2,.85,1.4,0,44.1,0);
  block(lift,m.panel,10.1,7.5,.32,1.4,0,45.01,0);
  for(const z of [-3.1,3.1]){
    beam(lift,m.dim,[-3.85,46,z],[3.85,46,z],.11,.16);
    for(let x=-3.7;x<=4;x+=1.83)box(lift,m.rail,.07,1.1,.08,x,45.49,z);
  }
  const deck=subset(root,'Cantilevered observation balcony',OBSERVATION.x-12,44.3,OBSERVATION.towerZ);
  block(deck,m.rail,23.4,7.4,.75,1.8,0,0,0);
  block(deck,m.deckPaving,22.9,6.7,.24,1.8,0,.75,0);
  for(let x=-10;x<=10;x+=2.5)box(deck,m.seam,.035,.015,6.12,x,1,0);
  for(const z of [-2.3,0,2.3])box(deck,m.seam,20.65,.015,.035,0,1,z);
  box(deck,m.windowGlow,21,.028,.14,0,1.001,-2.96);
  for(const z of [-3.4,3.4]){
    beam(deck,m.frost,[-10.1,1.65,z],[10.6,1.65,z],.13,.16);
    beam(deck,m.dim,[-10.2,.98,z],[10.8,.98,z],.07,.09);
    for(const x of [-10.2,-7.2,-4.2,-1.2,1.8,4.8,7.8,10.6])box(deck,m.rail,.08,.72,.08,x,1.3,z);
    beam(deck,m.panel,[-9.7,0,z],[10.4,-4.2,z],.41,.53);
  }
  for(const x of [-3.1,3.1])box(root,m.cyan,.14,.018,1.12,OBSERVATION.x+x,.047,2.4);
  batch(base);batch(gantry);batch(lift);batch(deck);
}
