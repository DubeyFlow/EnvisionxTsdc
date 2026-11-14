import { mkdir, writeFile } from 'node:fs/promises';
import { launchBrowser, localContext, openCity, disposeCity } from './browser-harness.mjs';
const out=process.argv.find(a=>a.startsWith('--out='))?.slice(6)||'artifacts/milestone-c/c1';await mkdir(out,{recursive:true});
const browser=await launchBrowser();
try {
  const {context,requests}=await localContext(browser,{viewport:{width:1440,height:900}}),{page,errors,warnings}=await openCity(context);
  await page.evaluate(async()=>{const s=window.__cityQA.app.scene;await s.hqPromise;await s.contextPromise;await s.effectsModule;});
  const shots=[
    ['arrival',{position:{x:18,y:28,z:95},target:{x:0,y:1,z:38},fov:50}],
    ['third-person',null],
    ['hq-entrance',{position:{x:-38,y:3.2,z:65},target:{x:-38,y:2.6,z:72},fov:50}],
    ['wide-city',{position:{x:-5,y:23,z:28},target:{x:-38,y:10,z:80},fov:50}],
    ['hero-facade',{position:{x:-12,y:7,z:46},target:{x:-38,y:12,z:80},fov:50}],
    ['night-closeup',{position:{x:-56,y:8,z:59},target:{x:-42,y:8,z:79},fov:45}],
  ];
  for(const[name,view]of shots){await page.evaluate(({view,name})=>{const a=window.__cityQA.app;a.pause();a.car.state={...a.car.state,...(name==='arrival'?{x:0,z:68,yaw:0}:{x:-38,z:60,yaw:Math.PI}),speed:0};a.car.previous={...a.car.state};a.scene.rig.firstPerson=false;a.scene.rig.initial=true;a.scene.rig.scripted=view;a.startLoop();}, {view,name});await page.waitForTimeout(600);await page.waitForFunction(()=>document.querySelector('#enter-prompt').hidden||getComputedStyle(document.querySelector('#enter-prompt')).opacity==='1');await page.screenshot({path:`${out}/${name}.png`});if(name==='hero-facade'){const style=await page.addStyleTag({content:'#city-shell > :not(#city){visibility:hidden!important}'});await page.screenshot({path:`${out}/hero-clean.png`});await style.evaluate(s=>s.remove());}}
  const data=await page.evaluate(()=>{const a=window.__cityQA.app;return{hero:a.scene.heroStatus,asset:a.scene.hq.root.userData.asset,sharedContextTextures:a.scene.sharedContextTextures,stats:a.scene.stats(),hqChildren:a.scene.hq.root.children.map(o=>o.name),rendererCount:document.querySelectorAll('#city canvas').length,shotMethod:'arrival uses the existing intro establishing camera and spawn pose; third-person uses a valid stationary HQ pose facing its entrance; other shots are explicit QA art cameras; hero-clean temporarily hides HUD only'};});
  const cleanup=await disposeCity(page);await writeFile(`${out}/capture.json`,JSON.stringify({...data,errors,warnings,cleanup,requests:requests.filter(u=>u.endsWith('.glb'))},null,2));console.log(JSON.stringify({...data,errors,warnings,cleanup},null,2));await context.close();
}finally{await browser.close();}
