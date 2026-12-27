import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { AssetRegistry } from '../../src/city/AssetRegistry.js';

const byId=id=>document.getElementById(id);
const stage=byId('stage'),list=byId('model'),status=byId('status'),clips=byId('clip'),info=byId('details');
const loadModels=async()=>{
  const response=await fetch('../reports/models.json');
  if(!response.ok)throw Error('Model catalogue unavailable');
  return (await response.json()).map(item=>({...item,URL:'../'+item.file}));
};

try {
  const catalogue=await loadModels();
  catalogue.push({name:'Cyberpunk Car',URL:'/assets/models/supercar/supercar.glb',creator:'4d_Bob',license:'CC BY 4.0'},
    {name:'District pedestrian',URL:'/assets/models/npcs/man-punk.glb',creator:'Quaternius',license:'CC0-1.0'});
  const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;stage.append(renderer.domElement);
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(42,1,.01,150),control=new OrbitControls(camera,renderer.domElement);
  control.enableDamping=true;control.minDistance=.15;control.maxDistance=65;
  const sky=new THREE.HemisphereLight('#dce9f7','#7b8897',2.5),key=new THREE.DirectionalLight('#f0f6ff',2.9),rim=new THREE.DirectionalLight('#8294ad',1.3);
  key.position.set(5,7,5);rim.position.set(-5,2,-3);scene.add(sky,key,rim);
  function lighting() {
    const blue=byId('lighting').value==='blue';scene.background=new THREE.Color(blue?'#0a274b':'#627281');
    sky.color.set(blue?'#99beff':'#dce9f7');key.color.set(blue?'#d0edff':'#f0f6ff');rim.color.set(blue?'#247dff':'#8294ad');
  }
  function fit() {camera.position.set(2.8,1.6,3.4);control.target.set(0,.2,0);control.update();}
  function fields(values) {info.replaceChildren(...Object.entries(values).flatMap(([name,value])=>{
    const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=name;dd.textContent=String(value);return [dt,dd];
  }));}
  let scope,model,mixer,counter=0,disposed=false,frame,previous=0;
  function release(){mixer?.stopAllAction();mixer=null;model?.removeFromParent();model=null;scope?.dispose();scope=null;}
  function wireframe(){model?.traverse(node=>{if(node.material)for(const mat of [].concat(node.material))mat.wireframe=byId('wireframe').checked;});}
  async function choose(){
    const request=++counter,item=catalogue[Number(list.value)];release();clips.disabled=true;status.textContent='Loading '+item.name+'…';
    scope=new AssetRegistry();scope.configure(renderer);
    const result=await scope.model(item.URL);if(disposed||request!==counter)return;
    if(!result){status.textContent='This model could not be loaded.';return;}
    model=result;scene.add(model);model.updateMatrixWorld(true);
    const bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
    const s=2.6/Math.max(size.x,size.y,size.z,.05);model.scale.multiplyScalar(s);model.position.addScaledVector(center,-s);
    const surfaces=new Set(),textures=new Set();let tris=0;
    model.traverse(o=>{if(!o.isMesh)return;tris+=((o.geometry.index?.count??o.geometry.attributes.position.count)/3);for(const mat of [].concat(o.material)){surfaces.add(mat);for(const tex of Object.values(mat))if(tex?.isTexture&&tex.image)textures.add(tex);}});
    const animations=model.animations??[];clips.replaceChildren(new Option('Rest pose',''),...animations.map((c,i)=>new Option(c.name,String(i))));
    clips.disabled=!animations.length;mixer=new THREE.AnimationMixer(model);
    const bytes=item.bytes??await fetch(item.URL,{method:'HEAD'}).then(r=>Number(r.headers.get('content-length'))||null).catch(()=>null);
    if(request!==counter||disposed)return;
    fields({Creator:item.creator,License:item.license,Triangles:Math.round(tris).toLocaleString(),Bytes:bytes??'Response size unavailable',Materials:surfaces.size,
      Textures:[...textures].map(tex=>`${tex.image.width} × ${tex.image.height}`).join(', ')||'None',Animations:animations.map(c=>c.name).join(', ')||'None'});
    status.textContent=item.name;wireframe();fit();
  }
  const abort=new AbortController(),signal=abort.signal;
  clips.addEventListener('change',()=>{if(!mixer)return;mixer.stopAllAction();if(clips.value!=='')mixer.clipAction(model.animations[+clips.value]).reset().play();},{signal});
  catalogue.forEach((item,i)=>list.append(new Option(item.name,String(i))));
  list.addEventListener('change',()=>void choose(),{signal});byId('reset').addEventListener('click',fit,{signal});
  byId('lighting').addEventListener('change',lighting,{signal});byId('wireframe').addEventListener('change',wireframe,{signal});
  const observer=new ResizeObserver(()=>{renderer.setSize(stage.clientWidth,stage.clientHeight,false);camera.aspect=stage.clientWidth/Math.max(1,stage.clientHeight);camera.updateProjectionMatrix();});observer.observe(stage);
  function render(now){frame=0;if(disposed||document.hidden)return;const dt=previous?Math.min(.075,(now-previous)/1000):0;previous=now;mixer?.update(dt);control.update();renderer.render(scene,camera);frame=requestAnimationFrame(render);}
  document.addEventListener('visibilitychange',()=>{cancelAnimationFrame(frame);previous=0;if(!document.hidden&&!disposed)frame=requestAnimationFrame(render);},{signal});
  window.addEventListener('pagehide',e=>{if(e.persisted)return;disposed=true;abort.abort();observer.disconnect();release();control.dispose();cancelAnimationFrame(frame);renderer.dispose();},{signal});
  lighting();fit();void choose();frame=requestAnimationFrame(render);
} catch(error){status.textContent=error.message;}
