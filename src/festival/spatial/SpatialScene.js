import {EventDimension} from './EventDimension.js';
import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {SpatialType} from './TextAtlas.js';
import {cameraZ,openingSeparation,frameSeparation,smooth} from './journey.js';

export class SpatialScene {
  constructor(host,{onFailure=()=>{},eventData={events:[],categories:[]},gsap}={}){
    this.host=host;this.compact=innerWidth<760;this.disposed=false;this.frames=0;this.elapsed=0;
    try{
    this.renderer=new THREE.WebGLRenderer({alpha:false,antialias:!this.compact,powerPreference:'low-power'});
    this.renderer.setPixelRatio(Math.min(devicePixelRatio,this.compact?1.15:1.6));this.renderer.setClearColor(0x040506);
    this.renderer.outputColorSpace=THREE.SRGBColorSpace;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.05;
    this.canvas=this.renderer.domElement;this.canvas.setAttribute('aria-hidden','true');host.append(this.canvas);
    this.loss=event=>{event.preventDefault();onFailure();};this.canvas.addEventListener('webglcontextlost',this.loss);
    this.scene=new THREE.Scene();this.scene.background=new THREE.Color(0x040506);this.scene.fog=new THREE.Fog(0x040506,22,135);
    this.camera=new THREE.PerspectiveCamera(44,1,.12,230);
    const room=new RoomEnvironment(),pmrem=new THREE.PMREMGenerator(this.renderer);this.environment=pmrem.fromScene(room,.06);this.scene.environment=this.environment.texture;room.dispose();pmrem.dispose();this.scene.environmentIntensity=.5;
    this.scene.add(new THREE.HemisphereLight(0xcbd1d9,0x050506,1.1));
    const key=new THREE.DirectionalLight(0xe6edf4,3.6);key.position.set(-8,15,12);this.scene.add(key);
    const side=new THREE.DirectionalLight(0x8995a6,1.8);side.position.set(12,1,-40);this.scene.add(side);
    this.material=new THREE.MeshStandardMaterial({color:0x24272b,roughness:.4,metalness:.72});
    this.material.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec3 vSurface;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvSurface=position;');
      shader.fragmentShader='varying vec3 vSurface;\nfloat surfaceNoise(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+(surfaceNoise(vSurface*170.)-.5)*.03,.1,1.);');
    };this.material.customProgramCacheKey=()=> 'envision-machined-metal-v1';
    this.red=new THREE.MeshStandardMaterial({color:0x8e181b,emissive:0xc9232b,emissiveIntensity:.7,roughness:.55,metalness:.3});
    this.beamGeometry=new THREE.BoxGeometry(1,1,1);this.frameConfigs=Array.from({length:17},(_,i)=>({z:4-i*12,width:[22,25,20,23][i%4],height:[14,16,15][i%3],offset:i%3===0?.65:i%3===1?-.6:0,gate:i===3||i===4||i===6}));
    this.beams=new THREE.InstancedMesh(this.beamGeometry,this.material,this.frameConfigs.length*4);this.beams.instanceMatrix.setUsage(THREE.DynamicDrawUsage);this.beams.frustumCulled=false;this.scene.add(this.beams);
    this.accents=new THREE.InstancedMesh(this.beamGeometry,this.red,7);this.accents.frustumCulled=false;this.scene.add(this.accents);
    this.matrix=new THREE.Matrix4();this.dummy=new THREE.Object3D();
    const floor=new THREE.Mesh(new THREE.PlaneGeometry(90,270),new THREE.MeshStandardMaterial({color:0x0c0e11,roughness:.78,metalness:.36}));floor.rotation.x=-Math.PI/2;floor.position.set(0,-10.5,-100);this.scene.add(floor);
    const lines=[];for(let x=-30;x<=30;x+=6)lines.push(x,-10.48,15,x,-10.48,-220);for(let z=12;z>-220;z-=12)lines.push(-30,-10.48,z,30,-10.48,z);
    const lineGeometry=new THREE.BufferGeometry();lineGeometry.setAttribute('position',new THREE.Float32BufferAttribute(lines,3));this.scene.add(new THREE.LineSegments(lineGeometry,new THREE.LineBasicMaterial({color:0x25282e,transparent:true,opacity:.32,fog:true})));
    for(const z of[-26,-70]){const light=new THREE.PointLight(0xbf1825,32,24,2);light.position.set(-7,-2,z);this.scene.add(light);}
    this.type=new SpatialType({compact:this.compact});
    this.opening=new THREE.Group();this.scene.add(this.opening);
    this.identity=this.type.word('ENVISION',19,{split:true});this.identity.position.y=.6;this.opening.add(this.identity);
    this.subtitle=this.type.word('BREAK THE FRAME',7.5,{display:false});this.subtitle.position.set(0,-2.7,-.12);this.opening.add(this.subtitle);
    this.scrollHint=this.type.word('SCROLL TO ENTER',4.7,{display:false});this.scrollHint.position.set(0,-4.5,-.15);this.opening.add(this.scrollHint);
    this.words=[['BREAK',-30,-1.6,4,11],['THE',-46,2.1,.8,6],['FRAME',-76,0,-4.5,11]].map(([text,z,x,y,width])=>{const group=this.type.word(text,width);group.position.set(x,y,z);group.userData.baseX=x;group.userData.baseY=y;this.scene.add(group);return group;});
    this.makeDust();
    this.events=new EventDimension(this,eventData,gsap);
    }catch(error){this.dispose();throw error;}
  }
  makeDust(){
    const count=this.compact?65:160,positions=[],seeds=[];let seed=1907;const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
    for(let i=0;i<count;i++){positions.push((random()-.5)*40,(random()-.5)*15,8-random()*190);seeds.push(random()*6.28);}
    const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('seed',new THREE.Float32BufferAttribute(seeds,1));
    this.dustMaterial=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:{value:0},ratio:{value:1}},vertexShader:`attribute float seed;uniform float time;uniform float ratio;varying float fade;void main(){vec3 p=position+vec3(sin(time*.13+seed)*.12,cos(time*.11+seed)*.1,0.);vec4 view=modelViewMatrix*vec4(p,1.);fade=(1.-smoothstep(25.,105.,-view.z))*.17;gl_Position=projectionMatrix*view;gl_PointSize=clamp(23./max(1.,-view.z),.7,1.8)*ratio;}`,fragmentShader:`varying float fade;void main(){vec2 p=gl_PointCoord-.5;float a=max(0.,exp(-dot(p,p)*18.)-.015)*fade;gl_FragColor=vec4(.72,.72,.73,a);}`});
    this.dust=new THREE.Points(geometry,this.dustMaterial);this.dust.frustumCulled=false;this.scene.add(this.dust);
  }
  resize(width,height){
    this.width=width;this.height=height;this.camera.aspect=width/height;this.camera.fov=width<760?50:44;this.camera.updateProjectionMatrix();this.renderer.setSize(width,height);
    const ratio=Math.min(devicePixelRatio,this.adaptiveLow?1:width<760?1.15:1.6);if(this.renderer.getPixelRatio()!==ratio){this.renderer.setPixelRatio(ratio);this.renderer.setSize(width,height);}
    const visibleWidth=2*18*Math.tan(THREE.MathUtils.degToRad(this.camera.fov/2))*this.camera.aspect;
    this.typeScale=Math.min(1,visibleWidth*.87/19);this.opening.scale.setScalar(this.typeScale);this.words.forEach(w=>w.scale.setScalar(this.typeScale));
    this.subtitle.scale.setScalar(width<760?2:1);this.scrollHint.scale.setScalar(width<760?2.3:1);
    this.archScale=width<760?.42:width<1000?.66:1;
    this.dustMaterial.uniforms.ratio.value=this.renderer.getPixelRatio();this.events?.resize(width);
  }
  updateArchitecture(z){
    let index=0,accent=0;const d=this.dummy;
    this.frameConfigs.forEach((frame,i)=>{
      const separation=frame.gate?frameSeparation(z,frame.z):0,w=frame.width*this.archScale,h=frame.height;
      const pieces=[[-w/2,0,.7,h],[w/2,0,.7,h],[0,h/2,w,.7],[0,-h/2,w,.7]];
      pieces.forEach(([x,y,sx,sy],j)=>{d.position.set(x+frame.offset*this.archScale+Math.sign(x)*separation*4*this.archScale,y+Math.sign(y)*separation*2.5,frame.z+(j%2?-1:1)*separation*.65);d.rotation.set(0,(j%2?1:-1)*separation*.28,(j%2?1:-1)*separation*.12);d.scale.set(sx,sy,1.35);d.updateMatrix();this.beams.setMatrixAt(index++,d.matrix);});
      if(i%2===0&&accent<7){d.position.set(-w/2+.38,1.9,frame.z+.69);d.rotation.set(0,0,0);d.scale.set(.045,2.6,.025);d.updateMatrix();this.accents.setMatrixAt(accent++,d.matrix);}
    });this.beams.instanceMatrix.needsUpdate=true;this.accents.instanceMatrix.needsUpdate=true;
  }
  render(progress,pointer,dt=0){
    if(this.disposed)return;this.elapsed+=dt;const z=cameraZ(progress,true),parallax=this.width<760?.12:.42;
    this.camera.position.set(pointer.x*parallax,pointer.y*parallax*.55,z);this.camera.rotation.set(0,0,0);
    const split=openingSeparation(z);
    this.identity.children.forEach((glyph,i)=>{const side=i<4?-1:1;glyph.position.x=glyph.userData.baseX+side*split*(8+Math.abs(i-3.5)*1.1);glyph.position.z=-split*Math.abs(i-3.5)*.15;glyph.rotation.y=-side*split*.26;});
    this.identity.userData.material.opacity=smooth(.4,3,z);this.subtitle.userData.material.opacity=smooth(2,9,z);this.scrollHint.userData.material.opacity=smooth(9,16,z);
    [this.identity,this.subtitle,this.scrollHint].forEach(type=>type.visible=type.userData.material.opacity>.001);
    this.words.forEach((word,i)=>{const distance=z-word.position.z,approach=1-smooth(4,13,distance),side=i%2?1:-1;word.position.x=word.userData.baseX*this.typeScale+side*approach*11*this.typeScale;word.position.y=word.userData.baseY*this.typeScale*(i===2?smooth(17,38,distance):1-approach);word.scale.setScalar(this.typeScale*(i===2?1+.2*(1-smooth(17,30,distance)):1));word.rotation.y=-side*approach*.15;word.userData.material.opacity=smooth(0,5,distance)*smooth(14,-2,z);word.visible=word.userData.material.opacity>.001;});
    this.updateArchitecture(z);this.dustMaterial.uniforms.time.value=this.elapsed;this.eventsMoving=this.events.update(z,dt);this.renderer.render(this.scene,this.camera);this.frames++;
  }
  lowerQuality(){if(this.renderer.getPixelRatio()>1){this.adaptiveLow=true;this.resize(this.width,this.height);return true;}return false;}
  dispose(){
    if(this.disposed)return this.disposal;this.disposed=true;this.canvas?.removeEventListener('webglcontextlost',this.loss);
    this.events?.dispose();
    const type=this.type?.dispose()||{geometries:0,materials:0,textures:0},geometry=new Set(),materials=new Set();
    if(this.beamGeometry)geometry.add(this.beamGeometry);if(this.material)materials.add(this.material);if(this.red)materials.add(this.red);
    this.scene?.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.geometry&&!this.type?.geometries.includes(o.geometry))geometry.add(o.geometry);if(o.material&&!this.type?.materials.includes(o.material))materials.add(o.material);});for(const g of geometry)g.dispose();for(const m of materials)m.dispose();this.environment?.dispose();this.scene?.clear();
    this.renderer?.renderLists.dispose();this.renderer?.dispose();this.renderer?.forceContextLoss();this.canvas?.remove();return this.disposal={geometries:geometry.size+type.geometries,materials:materials.size+type.materials,textures:type.textures+(this.environment?1:0),canvasRemoved:!this.canvas?.isConnected};
  }
}
