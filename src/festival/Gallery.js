import {mountGallery,verifiedMedia} from '../city/content/MediaGallery.js';
export function mountContactSheet(root,manifest,{signal}){
  mountGallery(root,manifest,{signal});
  root.querySelector('.section-banner').remove();
  const scanner=new MutationObserver(()=>{for(const button of root.querySelectorAll('.media-thumbnail')){const img=button.querySelector('img:not(.scanner-color)');if(img&&!button.querySelector('.scanner-color')){const color=img.cloneNode();color.className='scanner-color';color.alt='';color.setAttribute('aria-hidden','true');button.append(color);}}});scanner.observe(root.querySelector('[data-media-grid]'),{childList:true,subtree:true});
  root.addEventListener('pointermove',event=>{const button=event.target.closest('.media-thumbnail');if(button){const r=button.getBoundingClientRect();button.style.setProperty('--scan-x',((event.clientX-r.left)/r.width*100)+'%');button.style.setProperty('--scan-y',((event.clientY-r.top)/r.height*100)+'%');}},{signal,passive:true});
  const stage=root.querySelector('[data-media-stage]');let start;
  stage.addEventListener('pointerdown',event=>{if(event.pointerType==='touch'&&event.isPrimary&&!event.target.closest('video,button'))start={x:event.clientX,y:event.clientY,id:event.pointerId};},{signal,passive:true});
  stage.addEventListener('pointerup',event=>{if(!start||start.id!==event.pointerId)return;const dx=event.clientX-start.x,dy=event.clientY-start.y;start=null;if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.5)root.querySelector(dx<0?'[data-media-next]':'[data-media-prev]').click();},{signal,passive:true});
  stage.addEventListener('pointercancel',()=>start=null,{signal,passive:true});
  signal.addEventListener('abort',()=>scanner.disconnect(),{once:true});
  root.querySelectorAll('.media-thumbnail img').forEach(img=>{const clone=img.cloneNode();clone.className='scanner-color';clone.alt='';clone.setAttribute('aria-hidden','true');img.parentElement.append(clone);});
  if(!verifiedMedia(manifest).length){
    const grid=root.querySelector('[data-media-grid]');
    const draw=(type='all')=>{if(grid.querySelector('figure'))return;grid.innerHTML=`<div class="archive-note"><p class="eyebrow">THE ARCHIVE IS STILL DEVELOPING</p><h2>YOU HAD<br>TO BE THERE.</h2><p>Approved photographs and films are on their way. These printed spaces are placeholders, not photographs of ENVISION.</p><a href="https://www.instagram.com/csixtsdc/" target="_blank" rel="noopener">Visit CSI × TSDC on Instagram ↗</a></div>${type!=='video'?'<div class="archive-placeholder frame-one"><span>01 / PHOTOGRAPHS</span><strong>THE<br>PEOPLE.</strong><small>PLACEHOLDER / MEDIA PENDING</small></div>':''}${type!=='image'?'<div class="archive-placeholder frame-two"><span>02 / FILMS</span><strong>THE<br>ENERGY.</strong><small>PLACEHOLDER / MEDIA PENDING</small></div>':''}${type!=='video'?'<div class="archive-placeholder frame-three"><span>03 / MOMENTS</span><strong>THE<br>AFTER.</strong><small>PLACEHOLDER / MEDIA PENDING</small></div>':''}`;};
    draw();root.addEventListener('click',ev=>{const filter=ev.target.closest('[data-media-filter]');if(filter)draw(filter.dataset.mediaFilter);},{signal});
  }
}
