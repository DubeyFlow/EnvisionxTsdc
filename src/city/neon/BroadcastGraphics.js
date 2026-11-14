import * as THREE from 'three';
// Original ENVISION artwork. All copy is identity/wayfinding, never a fabricated programme.
export class BroadcastGraphics {
  constructor(assets) {
    this.canvas=document.createElement('canvas');this.canvas.width=1024;this.canvas.height=256;this.context=this.canvas.getContext('2d');this.texture=new THREE.CanvasTexture(this.canvas);this.texture.colorSpace=THREE.SRGBColorSpace;
    this.material=assets.material(new THREE.MeshBasicMaterial({map:this.texture,toneMapped:false}));this.material.userData.environmentGraphic=true;this.tick=-1;this.paint(0);
  }
  paint(time) {
    const g=this.context;g.fillStyle='#0c1e2b';g.fillRect(0,0,1024,256);
    g.fillStyle='#39d9ef';g.fillRect(28,22,8,158);g.fillStyle='#ed5b57';g.fillRect(28,187,8,42);
    g.fillStyle='#edf4ed';g.font='400 172px EnvisionDisplay,Arial,sans-serif';g.textBaseline='alphabetic';g.fillText('ENVISION',53,171,886);
    g.fillStyle='#39d9ef';g.font='bold 19px monospace';g.fillText('NEON REBELLION',55,218);g.fillStyle='#b9cbd3';g.fillText('01 / TSDC · MUMBAI',403,218);
    g.strokeStyle='#344e5a';g.lineWidth=1;g.beginPath();g.moveTo(53,188);g.lineTo(970,188);g.stroke();
    g.strokeStyle='#245366';g.lineWidth=5;g.strokeRect(771,34,124,121);g.fillStyle='#39d9ef';for(const[y,w]of[[44,91],[88,67],[132,91]])g.fillRect(782,y,w,9);g.fillStyle='#f16aaf';g.fillRect(782,44,8,97);
    // A slow segmented transmission line, not flashing text or animated body copy.
    const phase=Math.floor(time*.8)%12;for(let i=0;i<12;i++){g.fillStyle=i===phase?'#f16aaf':'#315363';g.fillRect(943,25+i*11,29,4);}
    this.texture.needsUpdate=true;
  }
  update(time,reduced,visible=true) { const tick=reduced?0:Math.floor(time*8);if(visible&&tick!==this.tick){this.tick=tick;this.paint(reduced?0:time);} }
  setQuality(quality){this.texture.anisotropy=quality.anisotropy;}
}
