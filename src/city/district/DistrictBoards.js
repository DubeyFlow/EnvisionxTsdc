import * as THREE from 'three';
import { artwork } from '../../festival/EventArtwork.js';
import { readJSON } from '../../festival/EventData.js';
import { dayLabel, occurrences } from '../../festival/EventSchedule.js';
import { verifiedMedia } from '../content/MediaGallery.js';
import { registrationMode } from '../content/RegistrationService.js';
import { BRAND } from './Design.js';

const timeLabel=new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit'});
const dateLabel=new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short'});

export class DistrictBoards {
  constructor(app,signal,logo) {
    this.app=app;this.signal=signal;this.logo=logo;this.images=new Map();
    Promise.all([readJSON('media.json',signal).catch(()=>null),readJSON('registration.json',signal).catch(()=>null)]).then(([media,registration])=>{
      if(signal.aborted)return;
      this.photos=media?verifiedMedia(media).filter(p=>p.type==='image'):[];
      this.registration=registration;this.key=null;
    });
  }
  image(key,url) {
    if(!this.images.has(key)) {
      const image=new Image();
      image.onload=()=>{if(!this.signal.aborted)this.key=null;};
      image.src=url;this.images.set(key,image);
    }
    return this.images.get(key);
  }
  mount(record,id) {
    if(record.districtCanvas)return record.districtCanvas;
    const canvas=document.createElement('canvas');canvas.width=768;canvas.height=192;
    this.app.scene.billboards.configure(id,{type:'dynamic'});
    record.preview.dispose();record.districtCanvas=canvas;
    record.preview=new THREE.CanvasTexture(canvas);record.preview.colorSpace=THREE.SRGBColorSpace;
    this.app.scene.billboards.apply(record,record.preview);
    return canvas;
  }
  update(programme,seconds) {
    if(!programme?.events.length||this.signal.aborted||this.app.scene.disposed)return;
    const index=this.app.scene.reduced?0:Math.floor(seconds/8),key=index+'/'+this.app.scene.reduced;
    if(this.key===key)return;
    this.key=key;
    this.rows??=occurrences(programme);
    const {event,session}=this.rows[index%this.rows.length];
    const photo=this.photos?.[index%(this.photos?.length||1)],mode=registrationMode(this.registration);
    const day=programme.days.find(d=>d.id===session.dayId);
    const date=day?.date?Date.parse(day.date+'T00:00:00+05:30'):NaN;
    const time=Date.parse(session.start);
    const dayText=dayLabel(programme,session.dayId)+(Number.isFinite(date)?` / ${dateLabel.format(date)}`:'');
    const timing=Number.isFinite(time)?`${timeLabel.format(time)} IST`:'TIME TBA';
    const symbol=this.image(event.id,'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(artwork(event.art).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" color="#a8d9f8" ')));
    const image=photo?this.image(photo.id,photo.thumbnail??photo.src):null;
    const open=mode==='api'&&programme.events.some(e=>e.registration?.status==='open');
    const content={
      hq:['ENVISION','BREAK THE FRAME / DISTRICT ZERO'],
      events:[event.title,dayText+' / '+(session.status==='tentative'?'TENTATIVE':'EXPLORE THE EVENT')],
      registration:[mode==='external'?'OFFICIAL REGISTRATION':open?'REGISTRATION OPEN':'REGISTRATION OPENING SOON','ENTER FOR FESTIVAL PASSES'],
      schedule:[event.title,dayText+' / '+timing],
      media:['MEMORY VAULT',photo?(photo.caption??'APPROVED FESTIVAL PHOTOGRAPH'):'APPROVED MEDIA PENDING'],
      campus:['LEVEL 06','TSDC CAMPUS / EVENT WAYFINDING'],
      arcade:['GAME ARCADE','PLAY ORIGINAL BROWSER GAMES'],
      tsdc:['TSDC','THAKUR SHYAMNARAYAN DEGREE COLLEGE'],
    };
    for(const [id,[title,detail]] of Object.entries(content)) {
      const record=this.app.scene.billboards.records.get(id);if(!record)continue;
      const g=this.mount(record,id).getContext('2d');
      g.fillStyle='#081d36';g.fillRect(0,0,768,192);
      g.fillStyle=BRAND;g.fillRect(0,0,12,192);
      g.fillStyle='#143958';g.beginPath();g.moveTo(516,0);g.lineTo(768,0);g.lineTo(768,192);g.lineTo(434,192);g.fill();
      if(id==='media'&&image?.complete&&image.naturalWidth)g.drawImage(image,527,2,241,188);
      if(['events','schedule'].includes(id)&&symbol.complete&&symbol.naturalWidth)g.drawImage(symbol,570,4,166,166);
      g.fillStyle='#e9f5ff';g.font='58px EnvisionDisplay, Impact, sans-serif';g.fillText(title.toUpperCase(),27,78,505);
      g.fillStyle='#a9d6f3';g.font='bold 21px monospace';g.fillText(detail.toUpperCase(),29,118,502);
      if(this.logo.complete&&this.logo.naturalWidth)g.drawImage(this.logo,28,137,101,38);
      g.fillText('DISTRICT ZERO',147,165,345);record.preview.needsUpdate=true;
    }
  }
}
