import { webUrl } from './Html.js';

export function verifiedEvents(programme) {
  const ids = new Set();
  return (Array.isArray(programme.events) ? programme.events : []).filter(event => {
    if (!event.id || ids.has(event.id) || event.status !== 'verified' || !event.title || !webUrl(event.sourceUrl)) return false;
    ids.add(event.id); return true;
  });
}
export function categories(programme, events = verifiedEvents(programme)) {
  return (programme.categories || []).filter(c => c.id && c.label && events.some(e => e.categoryId === c.id));
}
export function filterEvents(events, { category = 'all', query = '' } = {}) {
  const q = query.trim().toLocaleLowerCase();
  return events.filter(e => (category === 'all' || e.categoryId === category) && `${e.title} ${e.description || ''}`.toLocaleLowerCase().includes(q));
}
export function sessions(events) {
  return events.flatMap(event => (event.sessions || []).filter(s => typeof s.start === 'string' && /(?:Z|[+-]\d\d:\d\d)$/.test(s.start) && Number.isFinite(Date.parse(s.start))).map(session => ({ ...session, event }))).sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
}
export function dayKey(start, timezone = 'Asia/Kolkata') {
  return new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(start));
}
export function formatSession(session, timezone = 'Asia/Kolkata') {
  const start = new Intl.DateTimeFormat('en-IN', { timeZone: timezone, day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(session.start));
  return session.end && /(?:Z|[+-]\d\d:\d\d)$/.test(session.end) && Date.parse(session.end) > Date.parse(session.start) ? `${start} – ${new Intl.DateTimeFormat('en-IN', { timeZone: timezone, hour: '2-digit', minute: '2-digit' }).format(new Date(session.end))}` : start;
}
export function venueText(venue) { return typeof venue === 'string' ? venue : venue?.label || 'Venue awaiting confirmation'; }
export function openEvents(programme) { return verifiedEvents(programme).filter(e => e.registration?.status === 'open'); }
