import { esc, empty, mediaUrl } from './Html.js';

export function verifiedMedia(manifest) {
  const ids = new Set();
  return [...(manifest.slots || []).map(p => ({ ...p, type: p.type || 'image' })), ...(manifest.videos || []).map(p => ({ ...p, type: 'video' }))].filter(item => {
    if (!item.id || ids.has(item.id) || !['image', 'video'].includes(item.type) || item.status !== 'verified' || !mediaUrl(item.src) || !item.credit || !item.rights) return false;
    ids.add(item.id); return true;
  });
}
function image(item, thumbnail = false) {
  const src = mediaUrl(thumbnail ? item.thumbnail : item.src) || mediaUrl(item.src);
  const variants = Array.isArray(item.variants) ? item.variants.filter(v => mediaUrl(v.src) && Number.isFinite(v.width) && v.width > 0).map(v => `${esc(mediaUrl(v.src))} ${Math.round(v.width)}w`).join(', ') : '';
  return `<img src="${esc(src)}" alt="${esc(item.alt || item.caption || '')}" ${thumbnail ? 'loading="lazy"' : ''} decoding="async" ${Number.isFinite(item.width) && Number.isFinite(item.height) ? `width="${item.width}" height="${item.height}"` : ''} ${variants ? `srcset="${variants}" sizes="(max-width:760px) 100vw, ${thumbnail ? '50vw' : '90vw'}"` : ''}>`;
}
export function mountGallery(root, manifest, { signal }) {
  const media = verifiedMedia(manifest); let visible = media, index = 0, opener;
  root.innerHTML = `<div class="section-banner" data-reveal><p class="eyebrow">06 / THE CONTACT WORKSHOP</p><p class="store-lede">A moment.<br>A whole story.</p><p>Photographs and films from the people who were there.</p></div><div class="media-filters" role="group" aria-label="Filter gallery"><button data-media-filter="all" aria-pressed="true">All media</button><button data-media-filter="image" aria-pressed="false">Photographs</button><button data-media-filter="video" aria-pressed="false">Films</button></div><p data-media-count role="status" class="source-line"></p><div class="contact-sheet" data-media-grid></div><dialog class="media-lightbox" data-store-modal aria-label="Full-screen media viewer"><header><span data-media-position></span><button data-close-media aria-label="Close media viewer">Close ×</button></header><div data-media-stage></div><footer><button data-media-prev aria-label="Previous media">← Previous</button><p data-media-caption></p><button data-media-next aria-label="Next media">Next →</button></footer></dialog>`;
  const grid = root.querySelector('[data-media-grid]'), modal = root.querySelector('dialog'), stage = root.querySelector('[data-media-stage]');
  const release = () => { stage.querySelectorAll('video').forEach(video => { video.pause(); video.removeAttribute('src'); video.load(); }); stage.innerHTML = ''; };
  const close = () => { release(); if (modal.open) modal.close(); if (opener?.isConnected && !signal.aborted) opener.focus({ preventScroll: true }); };
  const draw = type => {
    visible = type === 'all' ? media : media.filter(m => m.type === type);
    root.querySelectorAll('[data-media-filter]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mediaFilter === type)));
    root.querySelector('[data-media-count]').textContent = `${visible.length} verified ${type === 'video' ? 'films' : type === 'image' ? 'photographs' : 'items'}`;
    grid.innerHTML = visible.length ? visible.map((m, i) => `<figure data-reveal><button class="media-thumbnail" data-open-media="${i}" aria-label="View ${esc(m.caption || m.id)}">${m.type === 'image' ? image(m, true) : mediaUrl(m.poster) ? `<img src="${esc(mediaUrl(m.poster))}" alt="" loading="lazy" decoding="async">` : '<span class="film-slate" aria-hidden="true">▶<small>FILM</small></span>'}<span class="media-kind">${m.type === 'video' ? 'PLAY FILM' : 'VIEW PHOTO'} ↗</span></button><figcaption><span>${String(i + 1).padStart(2, '0')}</span><div>${esc(m.caption || '')}<small>${esc(m.credit)}</small></div></figcaption></figure>`).join('') : empty('—', type === 'video' ? 'Films are on their way.' : 'A wall waiting for real moments.', 'Approved ENVISION photographs and films have not been supplied for this selection. Only verified media with usage rights and credits will appear here.');
  };
  const show = next => {
    if (!visible.length) return; index = (next + visible.length) % visible.length; const item = visible[index]; release();
    stage.innerHTML = item.type === 'image' ? image(item) : `<video controls playsinline preload="metadata" src="${esc(mediaUrl(item.src))}" ${mediaUrl(item.poster) ? `poster="${esc(mediaUrl(item.poster))}"` : ''} aria-label="${esc(item.caption || 'Gallery film')}">${(item.captions || []).filter(c => mediaUrl(c.src) && c.language).map(c => `<track kind="captions" src="${esc(mediaUrl(c.src))}" srclang="${esc(c.language)}" label="${esc(c.label || c.language)}">`).join('')}Your browser cannot play this film.</video>`;
    root.querySelector('[data-media-position]').textContent = `${index + 1} / ${visible.length}`;
    root.querySelector('[data-media-caption]').textContent = `${item.caption || ''} — ${item.credit}`;
    for (const selector of ['[data-media-prev]', '[data-media-next]']) root.querySelector(selector).disabled = visible.length < 2;
  };
  root.addEventListener('click', event => {
    const filter = event.target.closest('[data-media-filter]'), open = event.target.closest('[data-open-media]');
    if (filter) draw(filter.dataset.mediaFilter);
    if (open) { opener = open; show(Number(open.dataset.openMedia)); modal.showModal(); root.querySelector('[data-close-media]').focus(); }
    if (event.target.closest('[data-close-media]')) close();
    if (event.target.closest('[data-media-prev]')) show(index - 1);
    if (event.target.closest('[data-media-next]')) show(index + 1);
  }, { signal });
  modal.addEventListener('keydown', event => {
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(); }
    if (['ArrowLeft','ArrowRight'].includes(event.key) && !event.target.closest('video')) { event.preventDefault(); show(index + (event.key === 'ArrowLeft' ? -1 : 1)); }
  }, { signal });
  modal.addEventListener('cancel', event => { event.preventDefault(); close(); }, { signal });
  modal.addEventListener('close', release, { signal });
  stage.addEventListener('error', event => { if (['IMG','VIDEO'].includes(event.target.tagName)) { release(); stage.innerHTML = '<p role="status">This media could not load. Try another item or close the viewer.</p>'; } }, { signal, capture: true });
  signal.addEventListener('abort', close, { once: true }); draw('all');
}
