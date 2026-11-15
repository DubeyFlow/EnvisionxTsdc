import * as THREE from 'three';
export function fitScale(mediaAspect,screenAspect,fit='contain'){
  if(!(mediaAspect>0&&screenAspect>0))return[1,1];
  const ratio=screenAspect/mediaAspect;
  return fit==='cover'?(ratio>1?[1,1/ratio]:[ratio,1]):(ratio>1?[ratio,1]:[1,1/ratio]);
}
export function screenMaterial(texture,width,height){
  const uniforms={uBoardScale:{value:new THREE.Vector2(1,1)},uBoardTime:{value:0}};
  // Black metallic base has no diffuse/specular contribution: local facade
  // spots cannot wash out the display. The screen is lit by its emission only.
  const material=new THREE.MeshStandardMaterial({color:0x000000,emissive:0xffffff,emissiveIntensity:1.05,emissiveMap:texture,roughness:1,metalness:1});
  material.userData.environmentGraphic=true;material.userData.digitalBillboard=true;
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms);
    shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_pars_fragment>','#include <emissivemap_pars_fragment>\nuniform vec2 uBoardScale;\nuniform float uBoardTime;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      #ifdef USE_EMISSIVEMAP
        vec2 boardUv=(vEmissiveMapUv-0.5)*uBoardScale+0.5;
        if(any(lessThan(boardUv,vec2(0.0)))||any(greaterThan(boardUv,vec2(1.0)))) totalEmissiveRadiance=vec3(0.004,0.008,0.014);
        else {
          vec4 boardColor=texture2D(emissiveMap,boardUv);
          #ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
            boardColor=sRGBTransferEOTF(boardColor);
          #endif
          totalEmissiveRadiance*=boardColor.rgb*(0.994-0.006*sin(vEmissiveMapUv.y*410.0+uBoardTime));
        }
      #endif`);
  };
  material.customProgramCacheKey=()=> 'envision-screen-fit-v1';
  return{material,uniforms,aspect:width/height};
}
