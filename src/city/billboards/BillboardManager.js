import * as THREE from 'three';
import {screenMaterial,fitScale} from './ScreenMaterial.js';
import {billboards as defaults} from './config.js';

function url(value){if(typeof value!=='string'||!value.trim())return null;try{const u=new URL(value,document.baseURI);return['http:','https:'].includes(u.protocol)&&!u.username&&!u.password?u.href:null;}catch{return null;}}
function fallback(title){const c=document.createElement('canvas');c.width=512;c.height=128;const g=c.getContext('2d');g.fillStyle='#102238';g.fillRect(0,0,512,128);g.fillStyle='#39d9ef';g.font='bold 36px sans-serif';g.fillText(title.toUpperCase(),20,62,470);g.font='12px monospace';g.fillText('ENVISION / TEMPORARY ART',20,105);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;}
export class BillboardManager {
  constructor({configs=defaults}={}){
    this.configs=configs;this.records=new Map();this.blobs=new Map();this.images=new Map();this.abort=new AbortController();this.quality='medium';this.size=512;this.time=0;this.refresh=1;this.selected=null;this.suspended=false;this.reduced=false;this.disposed=false;this.frustum=new THREE.Frustum();this.matrix=new THREE.Matrix4();this.eye=new THREE.Vector3();this.normal=new THREE.Vector3();
    this.posterRequests=0;const signal=this.abort.signal;for(const event of['pointerdown','keydown'])window.addEventListener(event,()=>{const r=[...this.records.values()].filter(r=>r.blocked&&r.eligible).sort((a,b)=>a.distance-b.distance)[0];if(r&&!this.suspended&&!this.reduced&&this.quality!=='low'){for(const other of this.records.values())this.releaseVideo(other);r.blocked=false;this.selected=r.id;this.startVideo(r);}},{signal});
    document.addEventListener('visibilitychange',()=>{if(document.hidden)this.suspend(true);},{signal});
  }
  add(id,title,width,height){
    if(this.records.has(id))throw Error('Duplicate billboard '+id);const preview=fallback(title),screen=screenMaterial(preview,width,height),r={id,title,width,height,...screen,preview,posterTexture:null,status:'placeholder',version:0,eligible:false,mesh:null,video:null,videoTexture:null,blocked:false,failedVideo:false};r.material.userData.text=title;this.records.set(id,r);this.configure(id,this.configs[id]||{});return r;
  }
  attach(id,mesh){const r=this.records.get(id);if(!r)throw Error('Unknown billboard '+id);r.mesh=mesh;mesh.material=r.material;mesh.name='StoreSign';mesh.userData.dynamic=true;mesh.userData.billboardId=id;mesh.castShadow=mesh.receiveShadow=false;}
  configure(id,config){const r=this.records.get(id);if(!r)return;this.releaseVideo(r);r.version++;r.config={fit:'contain',muted:true,loop:true,autoplay:true,...config};r.blocked=r.failedVideo=false;r.requestKey='';r.error=null;r.status='placeholder';this.apply(r,r.posterTexture||r.preview);this.refresh=1;}
  apply(r,texture){const previous=r.material.emissiveMap;r.material.emissiveMap=texture;if(!!previous?.isVideoTexture!==!!texture?.isVideoTexture)r.material.needsUpdate=true;const image=texture.image,aspect=(image?.videoWidth||image?.width||4)/(image?.videoHeight||image?.height||1);r.uniforms.uBoardScale.value.fromArray(fitScale(aspect,r.aspect,r.config.fit));}
  async image(source){
    const address=url(source);if(!address)throw Error('Invalid image URL');const key=address+'|'+this.size;
    if(this.images.has(key))return this.images.get(key).promise;
    const entry={key,address,texture:null};this.images.set(key,entry);const limit=this.size;
    entry.promise=(async()=>{
      if(!this.blobs.has(address))this.blobs.set(address,(async()=>{const response=await fetch(address,{signal:this.abort.signal,credentials:'same-origin'});if(!response.ok)throw Error('Image HTTP '+response.status);const blob=await response.blob();if(blob.size>8*1024*1024)throw Error('Poster exceeds 8 MiB limit');return blob;})().catch(error=>{this.blobs.delete(address);throw error;}));
      const blob=await this.blobs.get(address);let bitmap;
      if(typeof createImageBitmap==='function'){const original=await createImageBitmap(blob,{imageOrientation:'flipY'});const ratio=Math.min(1,limit/original.width);if(ratio<1){bitmap=await createImageBitmap(original,{resizeWidth:Math.round(original.width*ratio),resizeHeight:Math.max(1,Math.round(original.height*ratio)),resizeQuality:'high'});original.close();}else bitmap=original;}
      else{const objectUrl=URL.createObjectURL(blob);try{const image=new Image();image.src=objectUrl;await image.decode();const c=document.createElement('canvas'),ratio=Math.min(1,limit/image.width);c.width=Math.round(image.width*ratio);c.height=Math.max(1,Math.round(image.height*ratio));c.getContext('2d').drawImage(image,0,0,c.width,c.height);bitmap=c;}finally{URL.revokeObjectURL(objectUrl);}}
      if(this.disposed){bitmap.close?.();throw Error('Billboard session closed');}const texture=new THREE.Texture(bitmap);texture.colorSpace=THREE.SRGBColorSpace;texture.needsUpdate=true;entry.texture=texture;return texture;
    })().catch(error=>{if(this.images.get(key)===entry)this.images.delete(key);throw error;});return entry.promise;
  }
  async requestPoster(r){
    if(r.config.type==='dynamic')return;
    const source=r.config.type==='video'?r.config.poster:r.config.src;if(!source)return;const requestKey=source+'|'+this.size;if(r.requestKey===requestKey)return;r.requestKey=requestKey;const version=r.version;r.status='image-loading';this.posterRequests++;
    try{const texture=await this.image(source);if(this.disposed||version!==r.version||r.requestKey!==requestKey)return;r.posterTexture=texture;if(!r.videoTexture||r.video?.paused)this.apply(r,texture);r.status=r.video&&!r.video.paused?'video':r.config.type==='video'?'poster':'image';}
    catch(error){if(!this.disposed&&version===r.version&&r.requestKey===requestKey){r.error=error.message;r.status='image-error';if(!r.videoTexture)this.apply(r,r.preview);}}
    finally{this.posterRequests--;if(!this.posterRequests)this.collectImages();}
  }
  collectImages(){const used=new Set();for(const r of this.records.values()){if(r.posterTexture)used.add(r.posterTexture);used.add(r.material.emissiveMap);}for(const[key,e]of this.images)if(e.texture&&!used.has(e.texture)){e.texture.dispose();e.texture.image?.close?.();this.images.delete(key);}}
  setQuality(quality){this.quality=quality.level;const size=quality.level==='high'?1024:512;if(this.size!==size){this.size=size;for(const r of this.records.values())if(r.eligible||r.posterTexture)void this.requestPoster(r);}if(this.quality==='low')for(const r of this.records.values())this.releaseVideo(r);this.refresh=1;}
  setReduced(reduced){this.reduced=reduced;if(reduced){for(const r of this.records.values())this.releaseVideo(r);for(const r of this.records.values())r.uniforms.uBoardTime.value=0;}this.refresh=1;}
  suspend(value){this.suspended=value;if(value){for(const r of this.records.values())this.releaseVideo(r);this.selected=null;}else this.refresh=1;}
  update(camera,dt){
    if(this.disposed||this.suspended||document.hidden)return;this.time=(this.time+dt)%600;const tick=Math.floor(this.time*8);if(tick!==this.tick){this.tick=tick;for(const r of this.records.values())if(r.eligible)r.uniforms.uBoardTime.value=this.reduced?0:this.time*.5;}
    this.refresh+=dt;if(this.refresh<.15)return;this.refresh=0;camera.updateMatrixWorld();this.matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);this.frustum.setFromProjectionMatrix(this.matrix);camera.getWorldPosition(this.eye);const videos=[];
    for(const r of this.records.values()){
      if(!r.mesh)continue;r.mesh.updateWorldMatrix(true,false);let visible=true;for(let p=r.mesh;p;p=p.parent)visible&&=p.visible;const position=r.mesh.getWorldPosition(new THREE.Vector3()),distance=position.distanceTo(this.eye);this.normal.set(0,0,1).transformDirection(r.mesh.matrixWorld);const facing=this.normal.dot(this.eye.clone().sub(position))>0;r.distance=distance;r.eligible=visible&&facing&&distance<150&&this.frustum.intersectsObject(r.mesh);
      if(r.eligible)void this.requestPoster(r);
      if(r.eligible&&r.config.type==='video'&&distance<(this.quality==='high'?75:55)&&!this.reduced&&this.quality!=='low'&&r.config.autoplay!==false&&!r.blocked&&!r.failedVideo)videos.push(r);
    }
    videos.sort((a,b)=>a.distance-b.distance);let candidate=videos[0];const current=videos.find(r=>r.id===this.selected);if(current&&candidate&&current.distance<candidate.distance+10)candidate=current;
    this.selected=candidate?.id||null;for(const r of this.records.values())if(r.id!==this.selected&&r.video)this.releaseVideo(r);if(candidate&&!candidate.video)this.startVideo(candidate);
  }
  startVideo(r){
    if(this.disposed||this.suspended||this.reduced||this.quality==='low'||!r.eligible||r.video)return;const source=url(r.config.src);if(!source){r.status='video-error';r.failedVideo=true;return;}
    const video=document.createElement('video');r.video=video;video.muted=true;video.defaultMuted=true;video.loop=r.config.loop!==false;video.playsInline=true;video.preload='metadata';video.crossOrigin='anonymous';video.setAttribute('playsinline','');r.status='video-loading';r.videoAbort=new AbortController();
    // Three r170 VideoTexture doesn't cancel its own recurring video callback.
    // Track native callback IDs so unloading cannot leave the callback chain alive.
    r.videoFrames=new Set();if(video.requestVideoFrameCallback){const request=video.requestVideoFrameCallback.bind(video);video.requestVideoFrameCallback=callback=>{let id;id=request((time,meta)=>{r.videoFrames?.delete(id);callback(time,meta);});r.videoFrames.add(id);return id;};}
    const ready=()=>{if(this.disposed||r.video!==video||this.suspended)return;if(video.videoWidth>1920||video.videoHeight>1080){r.error='Use a billboard video at or below 1920×1080';r.failedVideo=true;this.releaseVideo(r);r.status='video-error';return;}if(!r.videoTexture){r.videoTexture=new THREE.VideoTexture(video);r.videoTexture.colorSpace=THREE.SRGBColorSpace;}this.apply(r,r.videoTexture);r.status='video';};
    video.addEventListener('loadeddata',ready,{signal:r.videoAbort.signal});video.addEventListener('error',()=>{if(r.video!==video)return;r.failedVideo=true;r.error='Video unavailable or unsupported';this.releaseVideo(r);r.status='video-error';},{signal:r.videoAbort.signal});
    video.src=source;const attempt=video.play();attempt?.then(()=>{if(r.video===video&&video.readyState>=2)ready();}).catch(error=>{if(r.video!==video)return;r.blocked=error.name==='NotAllowedError';r.failedVideo=!r.blocked;r.error=error.message;this.releaseVideo(r);r.status=r.blocked?'autoplay-blocked':'video-error';});
  }
  releaseVideo(r){if(!r.video)return;const video=r.video;r.videoAbort?.abort();video.pause();for(const id of r.videoFrames||[])video.cancelVideoFrameCallback?.(id);r.videoFrames?.clear();r.videoTexture?.dispose();r.videoTexture=null;r.video=null;video.removeAttribute('src');video.load();video.remove();this.apply(r,r.posterTexture||r.preview);r.status=r.posterTexture?'poster':'placeholder';}
  snapshot(){return{activeVideos:[...this.records.values()].filter(r=>r.video&&!r.video.paused).length,retainedVideos:[...this.records.values()].filter(r=>r.video).length,cachedImages:this.images.size,suspended:this.suspended,records:[...this.records.values()].map(r=>({id:r.id,type:r.config.type,status:r.status,eligible:r.eligible,error:r.error||null,videoTime:r.video?.currentTime||0,fit:r.config.fit,imageSize:r.posterTexture?[r.posterTexture.image.width,r.posterTexture.image.height]:null}))};}
  dispose(){if(this.disposed)return;this.disposed=true;this.abort.abort();for(const r of this.records.values()){this.releaseVideo(r);r.mesh?.geometry.dispose();r.mesh?.removeFromParent();r.material.emissiveMap=null;r.material.dispose();r.preview.dispose();}for(const e of this.images.values())if(e.texture){e.texture.dispose();e.texture.image?.close?.();}this.records.clear();this.images.clear();this.blobs.clear();}
}
