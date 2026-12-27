import {verifiedEvents} from '../city/content/ProgrammeData.js';
import {artwork} from './EventArtwork.js';
export const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export async function readJSON(name, signal) {
  const response = await fetch('/data/' + name, {signal});
  if (!response.ok) throw new Error('Information could not load');
  return response.json();
}
export function combineEvents(programme, supplement) {
  const official = verifiedEvents(programme), known = new Set(official.map(e => e.id));
  const events = [...official.map(e => ({...e,detailsStatus:'verified',titleStatus:'confirmed'})), ...(supplement.events || []).filter(e => e.titleStatus === 'confirmed' && !known.has(e.id))];
  const categories = [...new Map([...(programme.categories || []), ...(supplement.categories || [])].map(c => [c.id,c])).values()];
  return {...supplement,events, categories, timezone:programme.timezone || supplement.timezone || 'Asia/Kolkata'};
}
export async function loadEvents(signal,{requireCampus=false}={}) {
  const campusRequest=readJSON('campus-level06.json',signal);
  const [programme,campus]=await Promise.all([
    readJSON('festival-events.json',signal),
    requireCampus?campusRequest:campusRequest.catch(()=>null),
  ]);
  const events=combineEvents({events:[],categories:[],timezone:programme.timezone},programme);
  if(!campus?.sessions?.length&&!Object.keys(campus?.days??{}).length)return events;
  const {mergeCampusSchedule}=await import('../campus/level06/organizer.js');
  return mergeCampusSchedule(events,campus);
}
export const categoryLabel = (data,event) => data.categories.find(c => c.id === event.categoryId)?.label || 'Programme';
export function poster(event,data,index=0) {
    const e=escapeHTML;
  return `<a class="event-poster art-${e(event.art||'tactical')}" href="/events/?event=${encodeURIComponent(event.slug||event.id)}" data-event="${e(event.id)}"><span class="poster-meta"><span>${e(categoryLabel(data,event))}</span><span>${String(index+1).padStart(2,'0')} / ENV</span></span><span class="poster-symbol" aria-hidden="true">${artwork(event.art)}</span><strong>${e(event.title)}</strong><span class="poster-day">${(event.days||[]).map(d=>e(data.days?.find(day=>day.id===d)?.label||d)).join(' / ')}${event.id==='escape-room-genjutsu'?' / DAY 2 TENTATIVE':''}</span><span class="poster-foot"><span>EXPLORE THE EVENT</span><span aria-hidden="true">↗</span></span></a>`;
}
