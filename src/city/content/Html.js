export const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export function webUrl(value) {
  try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password ? url.href : null; } catch { return null; }
}
export function mediaUrl(value) {
  if (typeof value !== 'string') return null;
  if (/^assets\/[a-z0-9_./-]+$/i.test(value) && !value.split('/').includes('..')) return value;
  return webUrl(value);
}
export const link = (url, text, className = '') => webUrl(url) ? `<a class="${esc(className)}" href="${esc(webUrl(url))}" target="_blank" rel="noopener noreferrer">${esc(text)} ↗</a>` : '';
export const empty = (number, title, text) => `<section class="content-empty" data-reveal><span class="issue-number" aria-hidden="true">${esc(number)}</span><div><p class="eyebrow">OFFICIAL INFORMATION / PENDING</p><h2>${esc(title)}</h2><p>${esc(text)}</p></div></section>`;
export const note = text => `<p class="information-note">${esc(text)}</p>`;
export async function readJson(url, signal) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw Error('This section is temporarily unavailable. Please retry.');
  return response.json();
}
