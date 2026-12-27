import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import {CameraController} from '../live/CameraController.js';
import {footprint, roomCenter, roomSize, world} from './layout.js';

export class LevelCamera extends CameraController {
  constructor(camera,canvas,options) {
    super(camera,canvas,{cameraBounds:{minX:-22,maxX:22,minZ:-22,maxZ:22},maxZoom:4},options);
    this.outline = footprint.flatMap(point=>{
      const [x,z]=world(point);
      return [new THREE.Vector3(x,-.82,z),new THREE.Vector3(x,1.65,z)];
    });
    this.rotationStep = Math.PI/4;
    this.defaultFit = true;
    this.rotated = false;
    this.point = new THREE.Vector3();
  }
  resize(width,height) {
    this.aspect = width/height;
    this.compact = width<570;
    this.defaultAngle = THREE.MathUtils.degToRad(this.compact?22:42);
    this.elevation = THREE.MathUtils.degToRad(this.compact?53:40);
    if (this.defaultFit && !this.rotated) this.angle = this.targetAngle = this.defaultAngle;
    this.span = Math.max(68/this.aspect,48);
    this.update(0,true);
  }
  pan(dx,dy) {
    if (dx||dy) this.defaultFit = false;
    super.pan(dx,dy);
  }
  focus(room) {
    const [x,z]=roomCenter(room), [w,d]=roomSize(room);
    this.defaultFit = false;
    this.target.set(x,.3,z);
    const visible = Math.max(10,Math.hypot(w,d)/Math.min(1,this.aspect)*1.22,Math.min(21,this.span*.25));
    this.targetZoom = Math.min(4.4,this.span/visible);
  }
  reset() {
    this.defaultFit = true;
    this.rotated = false;
    super.reset();
  }
  rotate() {
    this.rotated = true;
    super.rotate();
  }
  zoomBy(factor) {this.targetZoom=Math.max(.7,Math.min(4.4,this.targetZoom*factor));}
  update(dt,immediate=false) {
    super.update(dt,immediate);
    // At overview, fit the exact footprint in this camera's current orientation.
    // Keep its center offset while zooming into a visitor-selected space.
    const sin=Math.sin(this.angle), cos=Math.cos(this.angle);
    const tilt=Math.sin(this.elevation), up=Math.cos(this.elevation);
    let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
    for (const p of this.outline) {
      const x=p.x*cos-p.z*sin, y=p.y*up-tilt*(p.x*sin+p.z*cos);
      minX=Math.min(x,minX); maxX=Math.max(x,maxX);
      minY=Math.min(y,minY); maxY=Math.max(y,maxY);
    }
    this.span=Math.max((maxX-minX)/this.aspect,maxY-minY)*(this.compact?1.11:1.13);
    const defaultCenter = this.defaultFit ? 1 : 1/Math.max(1,this.zoom**3);
    const mx=(minX+maxX)/2*defaultCenter, my=(minY+maxY)/2*defaultCenter;
    const h=this.span/this.zoom/2, w=h*this.aspect;
    Object.assign(this.camera,{left:mx-w,right:mx+w,top:my+h,bottom:my-h});
    this.camera.updateProjectionMatrix();
  }
}
