import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import {FrameLoop} from '../../city/FrameLoop.js';
import {buildArchitecture} from './architecture.js';
import {LevelCamera} from './camera.js';
import {rooms, roomCenter, roomSize} from './layout.js';

export const statusColors = {
  upcoming:'#6d8cbd', gathering:'#eaa434', scheduled:'#258a91', live:'#0866d9',
  completed:'#69846f', delayed:'#c56636', cancelled:'#a84854', tentative:'#8a7498',
};

export function createLevelScene(stage,{onSelect=()=>{},onFrame=()=>{},simulation=null,motion=true}={}) {
  const renderer = new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});
  const controller = new AbortController(), {signal}=controller;
  const canvas = renderer.domElement;
  canvas.tabIndex = 0;
  canvas.setAttribute('aria-label','Interactive Level 06 map. Drag to pan, pinch or use plus and minus to zoom. Press zero to reset.');
  renderer.setClearColor('#eef0e9',0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.13;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-35,35,35,-35,.1,180);
  const sun = new THREE.DirectionalLight('#fff2d9',2.65);
  sun.position.set(-17,36,-19);
  sun.castShadow = true;
  const coarse = matchMedia('(pointer:coarse)').matches;
  sun.shadow.mapSize.setScalar(coarse?1024:2048);
  Object.assign(sun.shadow.camera,{left:-37,right:37,top:37,bottom:-37,near:12,far:88});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = .058;
  sun.shadow.bias = -.00014;
  const fill = new THREE.DirectionalLight('#dae9ff',.55);
  fill.position.set(7,11,22);
  scene.add(new THREE.HemisphereLight('#eff6ff','#a3947d',2),sun,fill);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(180,180),new THREE.ShadowMaterial({opacity:.24}));
  ground.rotation.x = -Math.PI/2;
  ground.position.y = -.84;
  ground.receiveShadow = true;
  scene.add(ground);
  const architecture = buildArchitecture(scene);
  const students = simulation?.attach(scene);
  stage.prepend(canvas);
  const layer = document.createElement('div');
  layer.className = 'level06-labels';
  layer.setAttribute('aria-hidden','true');
  stage.append(layer);

  const labels = rooms.filter(room=>room.kind==='classroom'||room.kind==='hall').map(room=>{
    const label = document.createElement('span');
    label.className = 'level06-label '+(room.kind==='hall'?'hall-label':'');
    label.textContent = room.label;
    const [x,z] = roomCenter(room);
    layer.append(label);
    return {room,label,point:new THREE.Vector3(x,1.54,z)};
  });
  const indicatorGeometry = new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  const pickables = rooms.filter(room=>room.label).map(room=>{
    const [x,z]=roomCenter(room), [w,d]=roomSize(room);
    const material=new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false});
    const mesh=new THREE.Mesh(indicatorGeometry,material);
    mesh.position.set(x,.067,z);
    mesh.scale.set(w-.21,1,d-.21);
    mesh.userData.room=room;
    scene.add(mesh);
    return mesh;
  });
  const boundary = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-.5,0,-.5),new THREE.Vector3(-.5,0,.5),new THREE.Vector3(.5,0,.5),new THREE.Vector3(.5,0,-.5),
  ]),new THREE.LineBasicMaterial({color:'#075abe',transparent:true,opacity:.94}));
  boundary.visible=false;
  scene.add(boundary);
  const routeGroup = new THREE.Group();
  routeGroup.visible = false;
  scene.add(routeGroup);
  const routeGeometry = new THREE.BufferGeometry();
  const routeMaterial = new THREE.MeshBasicMaterial({color:'#095ccb',side:THREE.DoubleSide,transparent:true,opacity:.88});
  routeGroup.add(new THREE.Mesh(routeGeometry,routeMaterial));

  let selected=null,hover=null,states=new Map(),disposed=false,visible=true,last=0,frames=0;
  let accumulator=0, ratioCap=coarse?1.25:1.6, shadows=true, automatic=true, loadTime=0, samples=0;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = new THREE.Vector2(), ray=new THREE.Raycaster(), projected=new THREE.Vector3();
  function pick(event) {
    if (!event) return null;
    const r=canvas.getBoundingClientRect();
    pointer.set((event.clientX-r.left)*2/r.width-1,1-(event.clientY-r.top)*2/r.height);
    ray.setFromCamera(pointer,camera);
    return ray.intersectObjects(pickables)[0]?.object.userData.room??null;
  }
  const rig=new LevelCamera(camera,canvas,{signal,reduced:reduced.matches,
    onTap:e=>{const room=pick(e);if(room)onSelect(room.id);},
    onHover:e=>{hover=pick(e)?.id??null;canvas.style.cursor=hover?'pointer':'grab';}});
  function resize() {
    const w=stage.clientWidth,h=stage.clientHeight;
    if (!w||!h||disposed) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,ratioCap));
    renderer.setSize(w,h,false);
    rig.resize(w,h);
  }
  function refresh() {
    if (disposed) return;
    if (!stage.hidden&&visible&&!document.hidden&&!document.body.classList.contains('menu-is-open')) {
      if (!loop.running) {last=performance.now();loop.start();}
    } else loop.stop();
  }
  function draw(now) {
    const elapsed=Math.max(0,(now-last)/1000),dt=Math.min(.064,elapsed);
    last=now;
    if (elapsed<.4&&frames>6&&samples<100) {
      loadTime+=elapsed; samples++;
      if (automatic&&samples===100&&loadTime/samples>.032) {ratioCap=1;resize();}
    }
    frames++;
    rig.update(dt);
    onFrame(dt);
    if (motion&&students) {
      accumulator+=dt;
      while (accumulator>=1/30) {simulation.step(1/30);accumulator-=1/30;}
      students.update(now/1000,true);
    }
    if(architecture.section(selected,camera)&&shadows)renderer.shadowMap.needsUpdate=true;
    for (const mesh of pickables) {
      const id=mesh.userData.room.id,state=states.get(id);
      mesh.material.color.set(statusColors[state]??'#167ec5');
      mesh.material.opacity=id===selected?.34:id===hover?.22:statusColors[state]?(reduced.matches?.14:.12+.04*Math.sin(now/590)):0;
      mesh.material.visible=mesh.material.opacity>0;
    }
    boundary.visible=!!selected;
    if (selected) {
      const mesh=pickables.find(m=>m.userData.room.id===selected);
      boundary.position.copy(mesh.position);
      boundary.position.y=.089;
      boundary.scale.copy(mesh.scale);
    }
    routeMaterial.opacity=reduced.matches?.86:.78+Math.sin(now/450)*.11;
    renderer.render(scene,camera);
    for (const {label,point,room} of labels) {
      projected.copy(point).project(camera);
      label.hidden=Math.abs(projected.x)>.97||Math.abs(projected.y)>.97;
      label.style.left=(50+50*projected.x)+'%';
      label.style.top=(50-50*projected.y)+'%';
      label.dataset.state=states.get(room.id)??'unallocated';
      label.classList.toggle('is-selected',selected===room.id);
    }
  }
  const loop=new FrameLoop(draw);
  const observed=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;refresh();});
  observed.observe(stage);
  const size=new ResizeObserver(()=>{resize();refresh();});
  size.observe(stage);
  const body=new MutationObserver(refresh);
  body.observe(document.body,{attributes:true,attributeFilter:['class']});
  document.addEventListener('visibilitychange',refresh,{signal});
  window.addEventListener('pageshow',refresh,{signal});
  window.addEventListener('pagehide',()=>loop.stop(),{signal});
  reduced.addEventListener('change',e=>{rig.reduced=e.matches;},{signal});
  renderer.shadowMap.needsUpdate = true;
  resize();
  refresh();

  return {
    canvas,refresh,
    focus(id) {selected=id;if(id)rig.focus(rooms.find(room=>room.id===id));else rig.reset();},
    rotate:()=>rig.rotate(),
    zoom:factor=>rig.zoomBy(factor),
    setStates(value,entries) {states=value;architecture.setActivity(entries);},
    setMotion(value) {motion=value;},
    quality(value) {
      automatic=value==='auto';
      shadows=value!=='low';
      renderer.shadowMap.enabled=shadows;
      renderer.shadowMap.needsUpdate=shadows;
      ratioCap=value==='low'||automatic&&samples>=100&&loadTime/samples>.032?1:coarse?1.25:1.6;
      resize();
    },
    route(points) {
      const vertices=[];
      for (let i=1;i<points.length;++i) {
        const a=points[i-1],b=points[i],length=Math.hypot(b.x-a.x,b.z-a.z);
        if(length<.01)continue;
        const dx=(b.x-a.x)/length,dz=(b.z-a.z)/length,y=.099;
        const line=.073, nx=-dz*line,nz=dx*line;
        vertices.push(a.x+nx,y,a.z+nz,a.x-nx,y,a.z-nz,b.x-nx,y,b.z-nz,
          a.x+nx,y,a.z+nz,b.x-nx,y,b.z-nz,b.x+nx,y,b.z+nz);
        if(length>.46) {
          const x=a.x+dx*length*.58,z=a.z+dz*length*.58;
          vertices.push(x+dx*.26,y,z+dz*.26,x-nx*3,y,z-nz*3,x+nx*3,y,z+nz*3);
        }
      }
      routeGeometry.dispose();
      routeGeometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
      routeGeometry.computeBoundingSphere();
      routeGroup.visible=vertices.length>0;
    },
    stats:()=>({drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,
      pixelRatio:renderer.getPixelRatio(),orthographic:camera.isOrthographicCamera,frames,
      sampledFps:samples?Math.round(samples/loadTime):null,samples,shadows,zoom:rig.zoom,
      center:rig.center.toArray(),angle:rig.angle,selected,active:loop.running,route:routeGroup.visible}),
    dispose() {
      if(disposed)return;
      disposed=true;
      controller.abort();loop.dispose();size.disconnect();observed.disconnect();body.disconnect();
      architecture.dispose();students?.dispose();
      for (const mesh of pickables) mesh.material.dispose();
      for (const value of [indicatorGeometry,boundary.geometry,boundary.material,routeGeometry,routeMaterial,ground.geometry,ground.material]) value.dispose();
      sun.shadow.dispose();
      renderer.dispose();
      canvas.remove();layer.remove();
    },
  };
}
