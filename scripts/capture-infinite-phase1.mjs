import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {launchBrowser,localContext} from './browser-harness.mjs';
const browser=await launchBrowser(),report={checks:[],errors:[]};
try{
 for(const[width,height,label]of[[1440,1000,'desktop'],[390,844,'mobile']]){
  const{context}=await localContext(browser,{viewport:{width,height},hasTouch:width<760}),page=await context.newPage();page.on('pageerror',e=>report.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});
  await page.goto('http://127.0.0.1:8000/?intro=0');await page.waitForFunction(()=>document.querySelector('[data-dimension]')?.experience?.scene);
  assert.equal(await page.locator('.dimension-semantic a').evaluateAll(links=>links.every(a=>a.tabIndex===-1)),true);
  for(const[t,name]of[[0,'opening'],[.38,'depth'],[1,'final']]){await page.evaluate(t=>document.querySelector('[data-dimension]').experience.jump(t),t);await page.waitForFunction(()=>{const e=document.querySelector('[data-dimension]').experience;return Math.abs(e.progress-e.target)<.00005;});await page.screenshot({path:`artifacts/infinite-phase1/${name}-${label}.png`});}
  await page.locator('[data-spatial-motion]').click();assert.equal(await page.locator('.dimension-semantic a').evaluateAll(links=>links.every(a=>a.tabIndex===0)),true);await page.locator('[data-spatial-motion]').click();await page.waitForSelector('canvas');assert.equal(await page.locator('canvas').count(),1);report.checks.push(`${label}: final compositions render; hidden fallback links leave the tab order and return in static mode`);await context.close();
 }
 assert.deepEqual(report.errors,[]);
}finally{await writeFile('artifacts/infinite-phase1/final-polish-report.json',JSON.stringify(report,null,2));await browser.close();}
console.log(report);
