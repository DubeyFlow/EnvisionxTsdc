import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

// A single local shader over the captured city frame. The route and image
// underneath remain ordinary DOM, including on devices without WebGL.
export class WarpSurface {
  constructor(host) {
    this.host=host;
    const image=host.querySelector('img');
    if(!image.complete||!image.naturalWidth)throw new Error('City preview image is not ready.');
    const canvas=document.createElement('canvas');
    const context=canvas.getContext('webgl2',{alpha:true,antialias:false,powerPreference:'low-power'});
    if(!context)throw new Error('WebGL 2 unavailable.');
    this.canvas=canvas;
    this.renderer=new THREE.WebGLRenderer({canvas,context,alpha:true,antialias:false});
    this.renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.25));
    this.scene=new THREE.Scene();
    this.camera=new THREE.OrthographicCamera(-1,1,1,-1,0,2);
    this.camera.position.z=1;
    this.texture=new THREE.Texture(image);
    this.texture.colorSpace=THREE.SRGBColorSpace;
    this.texture.minFilter=THREE.LinearFilter;
    this.texture.generateMipmaps=false;
    this.texture.needsUpdate=true;
    const point=new THREE.Vector2(.5,.5);
    this.goal=point.clone();
    this.material=new THREE.ShaderMaterial({
      uniforms:{art:{value:this.texture},point:{value:point},strength:{value:0},cover:{value:new THREE.Vector2(1,1)}},
      vertexShader:'varying vec2 uvPoint; void main(){uvPoint=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:`
        uniform sampler2D art;
        uniform vec2 point,cover;
        uniform float strength;
        varying vec2 uvPoint;
        void main(){
          vec2 ray=uvPoint-point;
          float influence=exp(-dot(ray,ray)*18.);
          vec2 uv=uvPoint+ray*influence*strength*.19;
          uv+=vec2(sin(ray.y*21.),sin(ray.x*18.))*influence*strength*.015;
          uv=(uv-.5)*cover+.5;
          vec3 color=texture2D(art,clamp(uv,0.,1.)).rgb;
          color+=vec3(.018,.064,.13)*influence*strength;
          gl_FragColor=vec4(color,1.);
          #include <colorspace_fragment>
        }`,
    });
    this.geometry=new THREE.PlaneGeometry(2,2);
    this.scene.add(new THREE.Mesh(this.geometry,this.material));
    this.frame=0;this.power=0;this.desired=0;
    canvas.setAttribute('aria-hidden','true');
    canvas.dataset.gatewayShader='';
    canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();this.dispose();},{once:true});
    this.resize=new ResizeObserver(()=>{
      const w=host.clientWidth||1,h=host.clientHeight||1;
      this.renderer.setSize(w,h,false);
      const imageRatio=image.naturalWidth/image.naturalHeight,ratio=w/h;
      this.material.uniforms.cover.value.set(imageRatio>ratio?ratio/imageRatio:1,imageRatio<ratio?imageRatio/ratio:1);
      this.wake();
    });
    this.resize.observe(host);
  }
  move([x,y]) {
    if(this.disposed)return;
    if(!this.canvas.isConnected)this.host.append(this.canvas);
    this.goal.set(.5+.5*x,.5-.5*y);
    this.desired=.56;
    this.wake();
  }
  rest() {
    this.desired=0;
    this.wake();
  }
  wake() {
    if(this.frame||this.disposed||!this.canvas.isConnected||document.hidden)return;
    this.frame=requestAnimationFrame(()=>this.draw());
  }
  draw() {
    this.frame=0;
    if(this.disposed||document.hidden)return;
    const point=this.material.uniforms.point.value;
    point.lerp(this.goal,.22);
    this.power+=(this.desired-this.power)*.21;
    this.material.uniforms.strength.value=this.power;
    this.renderer.render(this.scene,this.camera);
    if(Math.abs(this.desired-this.power)>.005||point.distanceTo(this.goal)>.005)this.wake();
    else if(this.desired===0)this.canvas.remove();
  }
  dispose() {
    if(this.disposed)return;
    this.disposed=true;cancelAnimationFrame(this.frame);this.resize.disconnect();
    this.texture.dispose();this.geometry.dispose();this.material.dispose();this.scene.clear();
    this.renderer.dispose();this.renderer.forceContextLoss();this.canvas.remove();
  }
}
