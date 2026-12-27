import{escapeHTML as e}from'./EventData.js';
import{webUrl}from'../city/content/Html.js';
function appendVerifiedLinks(box,event){
 const registration=event?.registration;
 for(const[url,label,allowed]of[[registration?.url,'Open official event registration',registration?.verified&&registration?.status==='open'],[registration?.preSubmission?.url,'Open official pre-event submission form',registration?.preSubmission?.verified]]){
  if(!allowed||!webUrl(url))continue;const p=document.createElement('p'),a=document.createElement('a');a.href=webUrl(url);a.target='_blank';a.rel='noopener';a.textContent=label+' ↗';p.append(a);box.append(p);
 }
}
export function registrationContext(form,data,config){
 const box=document.createElement('section');box.className='team-fields';form.querySelector('fieldset').after(box);let selected;
 return {update(id){if(id===selected)return;selected=id;const ev=data.events.find(ev=>ev.id===id);box.innerHTML=ev?.participationFormat?`<h3>${e(ev.participationFormat)} / TEAM DRAFT</h3><p>${ev.id==='bgmi'?'Squad participation is confirmed. Squad size and roster requirements are To Be Announced.':'5v5 participation is confirmed. Prepare a five-player team draft.'} Draft fields below are preparation tools, not published submission requirements.</p><label>Team name (draft)<input name="teamName" maxlength="100"></label>${ev.id==='valorant'?Array.from({length:5},(_,i)=>`<label>Player ${i+1} name (draft)<input name="player${i+1}" maxlength="100"></label>`).join(''):''}<p>Live team submission requires an explicitly configured team-registration contract.</p>`:ev?.id==='csi-got-latent'?`<h3>CSI GOT LATENT / BEFORE THE EVENT</h3><p>Advance ENVISION registration and the required pre-event submission form must both be completed.</p><ol><li>Event registration — Opening Soon.</li><li>Pre-event submission — official form fields, URL and requirements pending.</li></ol><p>Confirmed judges: ${ev.judges.map(e).join(', ')}. No faculty judges.</p>`:'';appendVerifiedLinks(box,ev);},
 blocked(id){const ev=data.events.find(ev=>ev.id===id);return !!ev?.participationFormat&&config.teamPayloadSchema!=='envision-team-v1';},
 payload(){const values=new FormData(form);return {name:values.get('teamName')||'',members:Array.from({length:5},(_,i)=>values.get('player'+(i+1))).filter(v=>v!==null)};}
 };
}
