import assert from 'node:assert/strict';
import {launchBrowser,localContext} from './browser-harness.mjs';

const browser=await launchBrowser();
try{
 for(const[width,height,name]of[[1440,1000,'desktop-full'],[390,844,'mobile']]){
  const{context}=await localContext(browser,{viewport:{width,height},reducedMotion:'reduce'});
  const page=await context.newPage();
  await page.goto('http://127.0.0.1:8000/?intro=0');
  await page.waitForSelector('[data-network-events] .event-poster');
  await page.evaluate(()=>document.fonts.ready);
  if(width<760){
   const gap=await page.evaluate(()=>document.querySelector('.network-tag').getBoundingClientRect().top-document.querySelector('.wall-title').getBoundingClientRect().bottom);
   assert.ok(gap>=0,`Mobile tag overlaps title by ${-gap}px`);
  }
  await page.screenshot({path:`artifacts/hack/final-${name}.png`,fullPage:true});
  if(width===390)await page.screenshot({path:'artifacts/hack/final-mobile-hero.png'});
  await context.close();
 }
 console.log('Final static desktop/mobile captures passed; mobile tag clears headline.');
}finally{await browser.close();}
