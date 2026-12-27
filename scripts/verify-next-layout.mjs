import assert from 'node:assert/strict';
import {launchBrowser,localContext} from './browser-harness.mjs';
import {writeFile} from 'node:fs/promises';
const browser=await launchBrowser(),report=[];
try{
 for(const[width,height]of[[360,740],[768,1024],[1280,720],[844,390]]){
  const {context}=await localContext(browser,{viewport:{width,height},hasTouch:width<1000});await context.addInitScript(()=>sessionStorage.setItem('envision.great-escape.v1','1'));
  const page=await context.newPage();await page.goto('http://127.0.0.1:8000/?intro=0');await page.waitForFunction(()=>document.querySelector('[data-experience-stage]')?.experience?.root.dataset.render);
  if(await page.locator('.is-spatial').count()){
   for(let i=0;i<6;i++){
    await page.locator('[data-chapter-link]').nth(i).click();await page.waitForFunction(i=>{const e=document.querySelector('[data-experience-stage]').experience;return e.active===i&&Math.abs(e.target-e.progress)<.0003;},i);
    const result=await page.evaluate(()=>{const e=document.querySelector('[data-experience-stage]').experience,p=e.panels[e.active],utilities=e.stage.querySelector('.next-utilities').getBoundingClientRect();return{overflow:document.documentElement.scrollWidth-innerWidth,overlaps:[...p.querySelectorAll('a,button')].filter(el=>{const r=el.getBoundingClientRect();return r.height>0&&r.bottom>utilities.top-5;}).map(el=>el.textContent.trim())};});report.push({width,height,chapter:i,...result});assert.equal(result.overflow,0);assert.deepEqual(result.overlaps,[]);
    if(i===0||i===5)await page.screenshot({path:`artifacts/next/layout-${width}-${height}-${i}.png`});
   }
  }else{const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);report.push({width,height,static:true,overflow});assert.equal(overflow,0);}
  await context.close();
 }
}finally{await browser.close();await writeFile('artifacts/next/layout-report.json',JSON.stringify(report,null,2));}
console.log('PASS',report.length,'compact/tablet/mobile/landscape layouts without overflow or control overlap');
