import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {launchBrowser,localContext as baseContext} from './browser-harness.mjs';
async function localContext(browser,options){const result=await baseContext(browser,options);await result.context.addInitScript(()=>sessionStorage.setItem('envision.great-escape.v1','1'));return result;}
const browser=await launchBrowser(),report=[];
try{
 for(const device of [{name:'desktop-compact',width:1280,height:720,touch:false},{name:'tablet',width:768,height:1024,touch:true},{name:'tablet-landscape',width:1024,height:768,touch:true}]){
  const {context}=await localContext(browser,{viewport:{width:device.width,height:device.height},hasTouch:device.touch,isMobile:device.touch,deviceScaleFactor:1}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  for(const route of ['/','/about/','/events/','/register/','/schedule/','/gallery/']){
   await page.goto('http://127.0.0.1:8000'+route);await page.waitForTimeout(route==='/'?1900:300);await page.evaluate(()=>document.fonts.ready);
   const size=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,viewport:innerWidth}));assert.ok(size.scroll<=size.viewport+1,device.name+route+': '+JSON.stringify(size));
   if(route==='/'){
    const rect=await page.locator('.wall-footer .hero-actions').boundingBox();if(!device.touch)assert.ok(rect.y+rect.height<=device.height,'Desktop hero CTAs must fit the first viewport');
    if(device.touch)assert.equal(await page.locator('.wall-stage').evaluate(el=>getComputedStyle(el).position),'relative');
    await page.screenshot({path:`artifacts/frame2/${device.name}-home.png`});
    if(!device.touch){await page.evaluate(()=>scrollTo({top:1150,behavior:'instant'}));await page.waitForTimeout(150);await page.screenshot({path:`artifacts/frame2/${device.name}-manifesto.png`});}
   }
  }
  assert.deepEqual(errors,[]);report.push({device,routes:6,horizontalOverflow:false,pageErrors:errors});await context.close();
 }
 // Refresh the large desktop hero/manifesto stills after the final lettering refinement.
 const {context}=await localContext(browser,{viewport:{width:1440,height:1000}}),page=await context.newPage();await page.goto('http://127.0.0.1:8000/');await page.waitForSelector('.intro-complete');await page.screenshot({path:'artifacts/frame2/after-home.png'});await page.evaluate(()=>scrollTo({top:1150,behavior:'instant'}));await page.waitForTimeout(150);await page.screenshot({path:'artifacts/frame2/home-scroll.png'});await context.close();
}finally{await writeFile('artifacts/frame2/layout-report.json',JSON.stringify(report,null,2));await browser.close();}
console.log(JSON.stringify(report,null,2));
