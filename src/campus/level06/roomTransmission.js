import {escapeHTML as e} from '../../festival/EventData.js';
import {sessionTime,statusText} from './activity.js';

// Presentation only. All allocation and timing decisions belong to activity.js.
const descriptions={
  classroom:'Classroom shown in the Level 06 reconstruction. Room numbering and interiors are provisional.',
  hall:'The Examination Hall on Level 06. The reference plan gives an interior size of 81 ft 6 in × 32 ft.',
  washroom:'Washroom shown on the Level 06 plan.',
  stairs:'Staircase landing connecting the floor to adjacent levels.',
  lift:'Lift lobby shown on the Level 06 plan.'
};
export function roomTransmission({room,event,primary,upcoming,title,preview,labelRoom}){
  const state=primary?.state??'unallocated';
  const roomName=labelRoom(room);
  const eventName=event?.title??primary?.event.title;
  const description=descriptions[room?.kind]??'';
  return `<button type="button" class="close-room" data-close-room aria-label="Close room or event details">×</button>
    <p class="overline">TRANSMISSION / ${preview?'PREVIEW':'SCHEDULE'}</p>
    <h3 tabindex="-1">${e(title)}</h3>
    <span class="room-status" data-state="${e(state)}">${e(primary?statusText[state]:event?'Location to be announced':'No scheduled event')}</span>
    ${event&&!roomName?'<p>Location to be announced</p>':''}
    ${roomName&&roomName!==title?`<p class="transmission-location">${e(roomName)}</p>`:''}
    ${eventName&&eventName!==title?`<h4>Event</h4><p>${e(eventName)}</p>`:''}
    <dl class="transmission-facts">
      <div><dt>Schedule</dt><dd>${e(primary?sessionTime(primary,preview):'Time to be announced')}</dd></div>
      <div><dt>Source</dt><dd>${preview?'Demonstration schedule':'Official programme'}</dd></div>
    </dl>
    ${description?`<p>${e(description)}</p>`:''}
    ${event?.description||primary?.event.description?`<p>${e(event?.description??primary.event.description)}</p>`:''}
    ${primary?`<a href="/events/?event=${encodeURIComponent(primary.event.id)}">Event details ↗</a>`:''}
    ${upcoming.length?`<h4>Upcoming in this room</h4><ul>${upcoming.slice(0,4).map(item=>`<li>${e(item.event.title)} · ${e(sessionTime(item,preview))}</li>`).join('')}</ul>`:''}
    <button type="button" data-camera="reset">Return to overview</button>`;
}
