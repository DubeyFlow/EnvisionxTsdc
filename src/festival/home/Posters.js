import {categoryLabel,escapeHTML as e} from '../EventData.js';
import {occurrences,dayLabel,phaseLabel} from '../EventSchedule.js';
import {artwork} from '../EventArtwork.js';

export function mountPosterExhibit(root,data,{signal}) {
  const requested=new URLSearchParams(location.search).get('day');
  let day=data.days?.find(value=>value.id===requested)?.id??data.days?.[0]?.id;
  if(!day||!data.events.length)return;
  root.innerHTML=`<div class="bd-filterbar"><div role="group" aria-label="Filter events by festival day">
    ${data.days.map(d=>`<button type="button" data-poster-day="${e(d.id)}" aria-pressed="${d.id===day}">${e(d.label)}</button>`).join('')}
    </div><output aria-live="polite"></output></div><div class="bd-poster-grid"></div>`;
  const grid=root.querySelector('.bd-poster-grid');
  function draw(animate=false) {
    const rows=occurrences(data,day);
    root.querySelector('output').textContent=rows.length+' programme listings';
    grid.innerHTML=rows.map(({event,session},i)=>`<a href="/events/?event=${encodeURIComponent(event.slug??event.id)}"
      class="bd-poster ${animate?'bd-filter-appear':''}" data-event="${e(event.id)}" data-family="${e(event.filterGroups?.[0]??event.categoryId)}"
      style="--poster-index:${i}">
      <span class="bd-poster-meta"><span>${e(categoryLabel(data,event))}</span><span>${e(dayLabel(data,session.dayId))}</span></span>
      <div class="bd-poster-art" aria-hidden="true">${artwork(event.art)}</div>
      <div><strong>${e(event.title)}</strong>
      <span class="bd-poster-foot"><span>${e(phaseLabel(event,session)||({tentative:'Tentative',cancelled:'Cancelled',delayed:'Delayed'})[session.status]||'Event details')}</span><span aria-hidden="true">↗</span></span></div></a>`).join('')
      ||'<p>No programme listings for this day.</p>';
  }
  root.addEventListener('click',event=>{
    const button=event.target.closest('[data-poster-day]');
    if(!button||button.dataset.posterDay===day)return;
    day=button.dataset.posterDay;
    const url=new URL(location.href);
    url.searchParams.set('day',day);
    history.replaceState(history.state,'',url);
    for(const option of root.querySelectorAll('[data-poster-day]'))option.setAttribute('aria-pressed',String(option===button));
    draw(true);
  },{signal});
  draw();
}
