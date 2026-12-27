import * as THREE from 'three';

// Local licensed fonts become physical, depth-tested text planes. No font service.
export class SpatialType {
  constructor({compact=false}={}){this.compact=compact;this.textures=[];this.geometries=[];this.materials=[];}
  texture(text,{display=true}={}){
    const canvas=document.createElement('canvas');canvas.width=this.compact?1024:2048;canvas.height=display?512:160;
    const ctx=canvas.getContext('2d'),family=display?'EnvisionDisplay':'SpaceGrotesk',weight=display?400:600;
    let size=canvas.height*.78;ctx.font=`${weight} ${size}px ${family}`;
    size*=Math.min(1,canvas.width*.95/ctx.measureText(text).width);ctx.font=`${weight} ${size}px ${family}`;
    const metrics=ctx.measureText(text),left=(canvas.width-metrics.width)/2;
    ctx.fillStyle='#f4f2ed';ctx.textBaseline='alphabetic';ctx.fillText(text,left,(canvas.height+metrics.actualBoundingBoxAscent-metrics.actualBoundingBoxDescent)/2);
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.generateMipmaps=false;texture.minFilter=THREE.LinearFilter;this.textures.push(texture);
    return{texture,canvas,ctx,left,width:metrics.width};
  }
  material(texture){const material=new THREE.MeshBasicMaterial({map:texture,color:0xf4f2ed,transparent:true,depthWrite:false,alphaTest:.015,fog:true,toneMapped:false});this.materials.push(material);return material;}
  word(text,width,{display=true,split=false}={}){
    const atlas=this.texture(text,{display}),height=width*atlas.canvas.height/atlas.canvas.width,material=this.material(atlas.texture),group=new THREE.Group();
    if(split){
      let advance=0;
      [...text].forEach((letter,i)=>{
        const next=atlas.ctx.measureText(text.slice(0,i+1)).width,w=next-advance,start=(atlas.left+advance)/atlas.canvas.width,end=(atlas.left+next)/atlas.canvas.width;
        const geometry=new THREE.PlaneGeometry(width*w/atlas.canvas.width,height),uv=geometry.attributes.uv;
        for(let j=0;j<uv.count;j++)uv.setX(j,start+uv.getX(j)*(end-start));this.geometries.push(geometry);
        const mesh=new THREE.Mesh(geometry,material);mesh.position.x=((start+end)/2-.5)*width;mesh.userData.baseX=mesh.position.x;group.add(mesh);advance=next;
      });
    }else{
      const geometry=new THREE.PlaneGeometry(width,display?width*atlas.canvas.height/atlas.width:height);
      if(display){const uv=geometry.attributes.uv;for(let j=0;j<uv.count;j++)uv.setX(j,(atlas.left+uv.getX(j)*atlas.width)/atlas.canvas.width);}
      this.geometries.push(geometry);group.add(new THREE.Mesh(geometry,material));
    }
    group.userData.material=material;return group;
  }
  dispose(){for(const g of this.geometries)g.dispose();for(const m of this.materials)m.dispose();for(const t of this.textures)t.dispose();return{geometries:this.geometries.length,materials:this.materials.length,textures:this.textures.length};}
}
