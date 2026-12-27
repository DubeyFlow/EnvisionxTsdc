import {escapeHTML} from './EventData.js';

const e=escapeHTML;
const postPath=/^\/(?:p|reel)\/([A-Za-z0-9_-]+)\/?$/;
const validDate=value=>{
  if(typeof value!=='string'||!(/^\d{4}-\d{2}-\d{2}$/).test(value))return false;
  const date=new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===value;
};
const parseInstagramUrl=value=>{
  if(typeof value!=='string')return null;
  try{
    const url=new URL(value);
    const match=postPath.exec(url.pathname);
    return url.protocol==='https:'&&url.hostname==='www.instagram.com'&&!url.search&&!url.hash&&match
      ?{url,shortcode:match[1]}
      :null;
  }catch{return null;}
};

export function validateMemoryFragments(manifest){
  if(!manifest||!Array.isArray(manifest.items))throw new TypeError('Memory Fragments requires an items array.');
  const ids=new Set();
  const items=manifest.items.map(item=>{
    const parsed=parseInstagramUrl(item.postUrl);
    const localPath=item.imagePath===null||item.imagePath===undefined||
      (typeof item.imagePath==='string'&&/^\/?assets\/gallery\/[A-Za-z0-9._/-]+\.(?:avif|jpe?g|png|webp)$/i.test(item.imagePath)&&!item.imagePath.includes('..'));
    const dates=['eventDate','publishedDate'].every(key=>item[key]===null||item[key]===undefined||validDate(item[key]));
    const valid=item&&/^[a-z0-9-]+$/.test(item.id||'')&&!ids.has(item.id)&&parsed&&
      ['photo','film'].includes(item.mediaType)&&localPath&&
      typeof item.caption==='string'&&item.caption.trim()&&
      typeof item.alt==='string'&&item.alt.trim()&&
      (item.eventName===null||item.eventName===undefined||typeof item.eventName==='string')&&
      Array.isArray(item.categories)&&item.categories.length>0&&item.categories.every(value=>typeof value==='string'&&value.trim())&&
      dates&&typeof item.attribution==='string'&&item.attribution.trim();
    if(!valid)throw new TypeError(`Invalid Memory Fragments item: ${item?.id||'unknown'}.`);
    ids.add(item.id);
    return {...item,categories:[...item.categories],postUrl:parsed.url.href,shortcode:parsed.shortcode};
  });
  let featuredSource=null;
  if(manifest.featuredSource){
    const {title,label,url,attribution}=manifest.featuredSource;
    let parsed;
    try{parsed=new URL(url);}catch{}
    if(!title||!label||!attribution||!parsed||parsed.protocol!=='https:'||parsed.hostname!=='www.instagram.com'||!/^\/stories\/highlights\/\d+\/?$/.test(parsed.pathname))
      throw new TypeError('Invalid Memory Fragments featured source.');
    featuredSource={title,label,url:parsed.href,attribution};
  }
  return {items,featuredSource};
}

export function memoryFragmentYear(item){
  return (item.eventDate||item.publishedDate||'').slice(0,4);
}

export function filterMemoryFragments(items,{category='all',year='all',mediaType='all'}={}){
  return items.filter(item=>
    (category==='all'||item.categories.includes(category))&&
    (year==='all'||memoryFragmentYear(item)===year)&&
    (mediaType==='all'||item.mediaType===mediaType)
  );
}

export function instagramEmbedUrl(postUrl){
  const parsed=parseInstagramUrl(postUrl);
  if(!parsed)throw new TypeError('Instagram embeds must use a canonical post or reel URL.');
  return `${parsed.url.origin}${parsed.url.pathname.replace(/\/?$/,'/')}embed/`;
}

function formatDate(value){
  if(!validDate(value))return 'DATE NOT STATED';
  return new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(`${value}T00:00:00Z`));
}

function mediaMarkup(item,{large=false}={}){
  const title=`${item.attribution}: ${item.caption}`;
  if(item.imagePath){
    const src=`/${item.imagePath.replace(/^\/+/,'')}`;
    return `<img class="memory-media__image" src="${e(src)}" alt="${e(item.alt)}" loading="${large?'eager':'lazy'}" decoding="async">`;
  }
  return `<iframe class="memory-media__embed" src="${e(instagramEmbedUrl(item.postUrl))}" title="${e(title)}" loading="${large?'eager':'lazy'}" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`;
}

function cardMarkup(item,index,observe){
  const category=item.categories.map(value=>`<span>${e(value)}</span>`).join('');
  return `<article class="memory-fragment${observe?' is-pending-reveal':''}" data-fragment-card="${e(item.id)}">
    <div class="memory-fragment__frame">
      <span class="memory-fragment__index">${String(index+1).padStart(2,'0')} / CSI</span>
      <div class="memory-media">${mediaMarkup(item)}</div>
      <span class="memory-fragment__edge" aria-hidden="true"></span>
    </div>
    <div class="memory-fragment__caption">
      <div class="memory-fragment__metadata"><span>${category}</span><span>${e(formatDate(item.publishedDate))}</span></div>
      <p>${e(item.caption)}</p>
      <div class="memory-fragment__actions">
        <button type="button" data-open-fragment="${e(item.id)}">OPEN FRAGMENT <span aria-hidden="true">↗</span></button>
        <a href="${e(item.postUrl)}" target="_blank" rel="noopener noreferrer">ORIGINAL POST <span aria-hidden="true">↗</span></a>
      </div>
    </div>
  </article>`;
}

export function mountMemoryFragments(root,manifest,{signal}={}){
  const {items,featuredSource}=validateMemoryFragments(manifest);
  let category='all',year='all',mediaType='all',selectedIndex=-1,returnFocus=null;
  let revealObserver=null;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const categories=[...new Set(items.flatMap(item=>item.categories))].sort((a,b)=>a.localeCompare(b));
  const years=[...new Set(items.map(memoryFragmentYear).filter(Boolean))].sort((a,b)=>b.localeCompare(a));
  root.className='memory-gallery';
  root.innerHTML=`${featuredSource?`<a class="memory-feature" href="${e(featuredSource.url)}" target="_blank" rel="noopener noreferrer">
    <span class="memory-feature__index">ENVISION / SOURCE STORY</span>
    <span class="memory-feature__title">${e(featuredSource.title)}</span>
    <span class="memory-feature__caption">${e(featuredSource.label)} — media stays at its original source.</span>
    <span class="memory-feature__credit">${e(featuredSource.attribution)} <span aria-hidden="true">↗</span></span>
  </a>`:''}
  <div class="memory-controls">
    <div class="memory-control-group" role="group" aria-label="Filter photographs by event category">
      <span class="memory-control-label">EVENT / CATEGORY</span>
      <button type="button" data-category="all" aria-pressed="true">ALL</button>
      ${categories.map(value=>`<button type="button" data-category="${e(value)}" aria-pressed="false">${e(value)}</button>`).join('')}
    </div>
    <div class="memory-control-group memory-control-group--year" role="group" aria-label="Filter photographs by post year">
      <span class="memory-control-label">POST YEAR</span>
      <button type="button" data-year="all" aria-pressed="true">ALL YEARS</button>
      ${years.map(value=>`<button type="button" data-year="${e(value)}" aria-pressed="false">${e(value)}</button>`).join('')}
    </div>
    <div class="memory-control-group memory-control-group--format" role="group" aria-label="Filter gallery media type">
      <span class="memory-control-label">FORMAT</span>
      <button type="button" data-media-type="all" aria-pressed="true">ALL FRAGMENTS</button>
      <button type="button" data-media-type="photo" aria-pressed="false">PHOTOGRAPHS</button>
      <button type="button" data-media-type="film" aria-pressed="false">FILMS</button>
    </div>
    <button type="button" class="memory-reset" data-reset-filters>RESET FILTERS ↺</button>
  </div>
  <p class="memory-result-count" data-memory-count role="status" aria-live="polite"></p>
  <div class="memory-contact-sheet" data-memory-grid></div>
  <dialog class="memory-lightbox" aria-labelledby="memory-dialog-title">
    <div class="memory-lightbox__top">
      <span data-dialog-position></span>
      <button type="button" data-dialog-close aria-label="Close photograph viewer">CLOSE ×</button>
    </div>
    <div class="memory-lightbox__layout">
      <div class="memory-lightbox__media" data-dialog-media></div>
      <section class="memory-lightbox__details" aria-label="Photograph details">
        <p class="memory-kicker">CSI × TSDC / SOURCE RECORD</p>
        <h2 id="memory-dialog-title" data-dialog-caption></h2>
        <dl>
          <div><dt>EVENT</dt><dd data-dialog-event></dd></div>
          <div><dt>EVENT DATE</dt><dd data-dialog-event-date></dd></div>
          <div><dt>POSTED</dt><dd data-dialog-published></dd></div>
          <div><dt>CATEGORY</dt><dd data-dialog-category></dd></div>
          <div><dt>SOURCE / CREDIT</dt><dd data-dialog-credit></dd></div>
        </dl>
        <a data-dialog-source target="_blank" rel="noopener noreferrer">OPEN ORIGINAL INSTAGRAM POST ↗</a>
      </section>
    </div>
    <div class="memory-lightbox__bottom">
      <button type="button" data-dialog-prev aria-label="Previous photograph">← PREVIOUS</button>
      <span>LEFT / RIGHT TO MOVE</span>
      <button type="button" data-dialog-next aria-label="Next photograph">NEXT →</button>
    </div>
  </dialog>`;

  const grid=root.querySelector('[data-memory-grid]');
  const count=root.querySelector('[data-memory-count]');
  const dialog=root.querySelector('dialog');
  const dialogMedia=root.querySelector('[data-dialog-media]');
  const options=signal?{signal}:undefined;
  const visibleItems=()=>filterMemoryFragments(items,{category,year,mediaType});

  function render(){
    const visible=visibleItems();
    revealObserver?.disconnect();
    revealObserver=null;
    count.textContent=`${visible.length} ${visible.length===1?'fragment':'fragments'} / ${category==='all'?'all categories':category} / ${year==='all'?'all years':year}`;
    grid.innerHTML=visible.length
      ?visible.map((item,index)=>cardMarkup(item,index,!!window.IntersectionObserver&&!reduced.matches)).join('')
      :`<div class="memory-empty"><span>NO FRAME / ${year==='all'?'—':e(year)}</span><h3>NOTHING IN THIS FRAGMENT.</h3><p>No verified ${mediaType==='film'?'films':'photographs'} match these filters.</p><button type="button" data-reset-filters>RESET FILTERS ↺</button></div>`;
    root.querySelectorAll('[data-category]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.category===category)));
    root.querySelectorAll('[data-year]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.year===year)));
    root.querySelectorAll('[data-media-type]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.mediaType===mediaType)));
    if(window.IntersectionObserver&&!reduced.matches){
      revealObserver=new IntersectionObserver(entries=>{
        for(const entry of entries){
          if(!entry.isIntersecting)continue;
          entry.target.classList.add('is-revealed');
          entry.target.classList.remove('is-pending-reveal');
          revealObserver.unobserve(entry.target);
        }
      },{threshold:.14,rootMargin:'0px 0px -4% 0px'});
      root.querySelectorAll('.memory-fragment.is-pending-reveal').forEach(item=>revealObserver.observe(item));
    }
  }

  function renderSelected(){
    const visible=visibleItems();
    if(selectedIndex<0||!visible.length)return;
    selectedIndex=(selectedIndex+visible.length)%visible.length;
    const item=visible[selectedIndex];
    dialogMedia.innerHTML=mediaMarkup(item,{large:true});
    root.querySelector('[data-dialog-position]').textContent=`${String(selectedIndex+1).padStart(2,'0')} / ${String(visible.length).padStart(2,'0')}`;
    root.querySelector('[data-dialog-caption]').textContent=item.caption;
    root.querySelector('[data-dialog-event]').textContent=item.eventName||'Not named in the post';
    root.querySelector('[data-dialog-event-date]').textContent=item.eventDate?formatDate(item.eventDate):'Not stated in the post';
    root.querySelector('[data-dialog-published]').textContent=item.publishedDate?formatDate(item.publishedDate):'Not stated in the post';
    root.querySelector('[data-dialog-category]').textContent=item.categories.join(' / ');
    root.querySelector('[data-dialog-credit]').textContent=item.attribution;
    const source=root.querySelector('[data-dialog-source]');
    source.href=item.postUrl;
    root.querySelector('[data-dialog-prev]').disabled=visible.length<2;
    root.querySelector('[data-dialog-next]').disabled=visible.length<2;
  }

  function closeDialog(){
    if(dialog.open)dialog.close();
    dialogMedia.replaceChildren();
    selectedIndex=-1;
    if(returnFocus?.isConnected&&!signal?.aborted)returnFocus.focus({preventScroll:true});
    returnFocus=null;
  }

  function openDialog(id,trigger){
    const visible=visibleItems();
    selectedIndex=visible.findIndex(item=>item.id===id);
    if(selectedIndex<0)return;
    returnFocus=trigger;
    renderSelected();
    dialog.showModal();
    root.querySelector('[data-dialog-close]').focus();
  }

  root.addEventListener('click',event=>{
    const categoryButton=event.target.closest('[data-category]');
    if(categoryButton){category=categoryButton.dataset.category;render();return;}
    const yearButton=event.target.closest('[data-year]');
    if(yearButton){year=yearButton.dataset.year;render();return;}
    const typeButton=event.target.closest('[data-media-type]');
    if(typeButton){mediaType=typeButton.dataset.mediaType;render();return;}
    if(event.target.closest('[data-reset-filters]')){category='all';year='all';mediaType='all';render();return;}
    const openButton=event.target.closest('[data-open-fragment]');
    if(openButton){openDialog(openButton.dataset.openFragment,openButton);return;}
    if(event.target.closest('[data-dialog-close]')||event.target===dialog){closeDialog();return;}
    if(event.target.closest('[data-dialog-prev]')){selectedIndex--;renderSelected();return;}
    if(event.target.closest('[data-dialog-next]')){selectedIndex++;renderSelected();}
  },options);
  dialog.addEventListener('cancel',event=>{event.preventDefault();closeDialog();},options);
  dialog.addEventListener('close',()=>dialogMedia.replaceChildren(),options);
  dialog.addEventListener('keydown',event=>{
    if(event.key==='Escape'){event.preventDefault();closeDialog();return;}
    if(event.key==='ArrowLeft'&&!event.target.closest('iframe')){event.preventDefault();selectedIndex--;renderSelected();}
    if(event.key==='ArrowRight'&&!event.target.closest('iframe')){event.preventDefault();selectedIndex++;renderSelected();}
  },options);
  signal?.addEventListener('abort',()=>{
    revealObserver?.disconnect();
    if(dialog.open)dialog.close();
    dialogMedia.replaceChildren();
  },{once:true});
  render();
}
