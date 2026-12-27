import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

// Original ENVISION sculpture. Four machined corners; no city models or intro assets.
export class FrameScene {
  constructor(host,{compact=false,onFailure=()=>{}}={}) {
    this.host=host;this.compact=compact;this.disposed=false;this.frames=0;this.onFailure=onFailure;
    this.renderer=new THREE.WebGLRenderer({antialias:!compact,alpha:true,powerPreference:'low-power'});
    this.renderer.setPixelRatio(Math.min(devicePixelRatio,compact?1.15:1.65));
    this.renderer.setClearColor(0x000000,0);this.renderer.outputColorSpace=THREE.SRGBColorSpace;
    this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.35;
    this.canvas=this.renderer.domElement;this.canvas.setAttribute('aria-hidden','true');host.append(this.canvas);
    this.loss=e=>{e.preventDefault();onFailure();};this.canvas.addEventListener('webglcontextlost',this.loss);
    this.scene=new THREE.Scene();this.camera=new THREE.PerspectiveCamera(36,1,.1,60);this.camera.position.set(0,0,11);
    const studio=new RoomEnvironment(),pmrem=new THREE.PMREMGenerator(this.renderer);this.environment=pmrem.fromScene(studio,.06, .1,30);this.scene.environment=this.environment.texture;studio.dispose();pmrem.dispose();
    this.scene.add(new THREE.HemisphereLight(0xf5f5ff,0x263c61,2.6));
    const key=new THREE.DirectionalLight(0xffffff,4.5);key.position.set(-4,6,8);this.scene.add(key);
    const rim=new THREE.DirectionalLight(0xb0cbff,3);rim.position.set(5,-3,2);this.scene.add(rim);
    this.root=new THREE.Group();this.scene.add(this.root);this.corners=[];
    const blue=new THREE.MeshStandardMaterial({color:0x075aee,roughness:.24,metalness:.7});
    const yellow=new THREE.MeshStandardMaterial({color:0xffc92d,roughness:.3,metalness:.5});
    const chrome=new THREE.MeshStandardMaterial({color:0xe3e9f3,roughness:.2,metalness:1});
    const shape=new THREE.Shape();shape.moveTo(.14,.14);shape.lineTo(1.9,.14);shape.lineTo(1.9,.65);shape.lineTo(.65,.65);shape.lineTo(.65,1.9);shape.lineTo(.14,1.9);shape.closePath();
    const corner=new THREE.ExtrudeGeometry(shape,{depth:.38,bevelEnabled:true,bevelSegments:compact?2:4,steps:1,bevelSize:.055,bevelThickness:.055,curveSegments:1});
    corner.translate(-1.98,-1.98,-.19);
    const boltGeometry=new THREE.CylinderGeometry(.044,.044,.02,8);boltGeometry.rotateX(Math.PI/2);
    for(let i=0;i<4;i++){
      const pivot=new THREE.Group();pivot.rotation.z=i*Math.PI/2;this.root.add(pivot);
      const piece=new THREE.Group(),mesh=new THREE.Mesh(corner,i===2?yellow:blue);piece.add(mesh);
      const bolts=new THREE.InstancedMesh(boltGeometry,chrome,3),matrix=new THREE.Matrix4();
      [[-1.58,-1.58],[-.42,-1.58],[-1.58,-.42]].forEach(([x,y],index)=>bolts.setMatrixAt(index,matrix.makeTranslation(x,y,.255)));bolts.instanceMatrix.needsUpdate=true;piece.add(bolts);
      pivot.add(piece);this.corners.push(piece);
    }
    // Fine registration outlines echo the physical frame through each chapter.
    this.echoes=[];const points=[[-1.98,-1.98,0],[1.98,-1.98,0],[1.98,1.98,0],[-1.98,1.98,0],[-1.98,-1.98,0]].map(p=>new THREE.Vector3(...p));
    const lineGeometry=new THREE.BufferGeometry().setFromPoints(points);
    for(let i=0;i<4;i++){const line=new THREE.Line(lineGeometry,new THREE.LineBasicMaterial({color:0x075aee,transparent:true,opacity:.12-i*.022}));line.position.z=-.6-i*.48;line.scale.setScalar(1+i*.09);this.root.add(line);this.echoes.push(line);}
    this.portalMaterial=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{image:{value:null},cover:{value:new THREE.Vector2(1,1)},reveal:{value:0},pointer:{value:new THREE.Vector2()},velocity:{value:0}},vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`uniform sampler2D image;uniform vec2 cover;uniform float reveal;uniform vec2 pointer;uniform float velocity;varying vec2 vUv;void main(){vec2 uv=(vUv-.5)*cover+.5;float edge=sin(vUv.y*3.14159)*sin(vUv.x*3.14159);uv+=pointer*.012*edge+vec2(sin(uv.y*15.)*velocity*.003,0.);vec4 c=texture2D(image,clamp(uv,0.,1.));gl_FragColor=vec4(c.rgb,reveal);#include <tonemapping_fragment>\n#include <colorspace_fragment>}`.replace(';#include',';\n#include')});
    this.portal=new THREE.Mesh(new THREE.PlaneGeometry(2.5,2.5),this.portalMaterial);this.portal.position.z=-.1;this.root.add(this.portal);
    this.texture=null;
  }
  async load(){
    try{const texture=await new THREE.TextureLoader().loadAsync('/assets/site/world-preview.webp');if(this.disposed){texture.dispose();return;}texture.colorSpace=THREE.SRGBColorSpace;texture.minFilter=THREE.LinearFilter;texture.generateMipmaps=false;this.texture=texture;this.portalMaterial.uniforms.image.value=texture;const aspect=texture.image.width/texture.image.height;this.portalMaterial.uniforms.cover.value.set(aspect>1?1/aspect:1,aspect<1?aspect:1);}catch{/* HTML World link and artwork remain available. */}
  }
  resize(width,height){this.width=width;this.height=height;this.compact=width<760;this.renderer.setSize(width,height);this.camera.aspect=width/height;this.camera.updateProjectionMatrix();}
  render(score,{pointer={x:0,y:0},breakAmount=0,velocity=0,challenge=0}={}){
    if(this.disposed)return;
    const mobile=this.width<760,tablet=!mobile&&this.width<1100;
    this.root.position.set(mobile?.1:score.x*(tablet?.58:1),mobile?.05:score.y,0);
    this.root.scale.setScalar(score.scale*(mobile?.6:tablet?.64:1));
    this.root.rotation.set(.12+pointer.y*.1,score.turn+pointer.x*.17,score.twist+pointer.x*.025);
    for(let i=0;i<4;i++){
      const part=this.corners[i],spread=score.spread+breakAmount*.55;
      part.position.set(-spread,-spread,(i%2?.18:-.12)*spread);
      part.rotation.set((i%2?1:-1)*spread*.12,spread*.15,spread*(i%2?.16:-.1)+challenge*.018);
    }
    this.echoes.forEach((line,i)=>{line.rotation.z=-score.spread*.14*(i+1);line.material.opacity=(.12-i*.022)*(1-score.t*.12);});
    const portalAmount=score.a===4?1-score.t:score.b===4?score.t:0;
    this.portalMaterial.uniforms.reveal.value=this.texture?portalAmount:0;this.portalMaterial.uniforms.pointer.value.set(pointer.x,pointer.y);this.portalMaterial.uniforms.velocity.value=velocity;
    this.renderer.render(this.scene,this.camera);this.frames++;
  }
  lowerQuality(){const ratio=this.renderer.getPixelRatio();if(ratio>1){this.renderer.setPixelRatio(1);this.renderer.setSize(this.width,this.height);return true;}return false;}
  dispose(){
    if(this.disposed)return this.disposal;this.disposed=true;
    const geometries=new Set(),materials=new Set();this.scene.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)materials.add(o.material);if(o.isInstancedMesh)o.dispose();});
    for(const g of geometries)g.dispose();for(const m of materials)m.dispose();this.texture?.dispose();this.environment.dispose();this.scene.clear();
    this.canvas.removeEventListener('webglcontextlost',this.loss);this.renderer.renderLists.dispose();this.renderer.dispose();this.renderer.forceContextLoss();this.canvas.remove();
    return this.disposal={geometries:geometries.size,materials:materials.size,textures:this.texture?2:1,canvasRemoved:!this.canvas.isConnected};
  }
}
