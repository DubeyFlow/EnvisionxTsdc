import {mountUniverse} from './universe.js';
import {mountWorldReturn} from './WorldReturn.js';
import {mountChrome} from './components.js';
import {loadEvents,readJSON} from './EventData.js';
const home=document.body.dataset.page==='home';
mountChrome({home});mountWorldReturn();
if(location.pathname==='/'&&(/^#store\//.test(location.hash)||['#city','#campus','#programme','#frequencies','#arcade','#wall'].includes(location.hash)))location.replace('/world/'+location.search+location.hash);
const abort=new AbortController(),{signal}=abort;
const universe=mountUniverse({signal});
if(!home)void import('./network/BreachMode.js').then(({mountBreachMode})=>{if(!signal.aborted)mountBreachMode(signal);});
window.addEventListener('pagehide',ev=>{if(!ev.persisted)abort.abort();});
const menu=document.querySelector('#site-menu'),opener=document.querySelector('#menu-open');
let menuReturnFocus=opener;
opener.addEventListener('click',()=>{menuReturnFocus=document.activeElement instanceof HTMLElement&&document.activeElement!==document.body?document.activeElement:opener;menu.showModal();opener.setAttribute('aria-expanded','true');document.body.classList.add('menu-is-open');},{signal});
document.querySelector('#menu-close').addEventListener('click',()=>menu.close(),{signal});
menu.addEventListener('close',()=>{document.body.classList.remove('menu-is-open');opener.setAttribute('aria-expanded','false');menuReturnFocus.focus({preventScroll:true});},{signal});
async function content(){
  const id=document.body.dataset.page,root=document.querySelector('#festival-content');
  try{
    if(id==='about'){const {mountAboutManifesto}=await import('./AboutManifesto.js');await mountAboutManifesto({signal});}else if(id==='campus-map'){const {mountCampusRoute}=await import('../campus/level06/review.js');await mountCampusRoute(root,{signal});}else if(id==='arcade'){const {mountArcade}=await import('../city/content/ArcadePage.js');mountArcade(root,{signal});}else if(id==='events'||id==='schedule'){
      const [{mountEvents},data]=await Promise.all([import('./Events.js'),loadEvents(signal)]);
      mountEvents(root,data,{signal,schedule:id==='schedule'});
    }else if(id==='register'){
      const [{mountRegistration},data]=await Promise.all([import('./Registration.js'),loadEvents(signal)]);
      await mountRegistration(root,data,{signal});
    }else if(id==='gallery'){
      const [{mountMemoryFragments},manifest]=await Promise.all([import('./MemoryFragments.js'),readJSON('memory-fragments.json',signal)]);
      mountMemoryFragments(root,manifest,{signal});
    }
  }catch(error){if(!signal.aborted)root?.replaceChildren(Object.assign(document.createElement('p'),{textContent:'Information could not load. Please reload to try again. No information has been sent.'}));}
}
if(home){
  const mounted=import('./home/Home.js').then(({mountHome})=>signal.aborted?null:mountHome({signal}));
  let prepared;
  const prepareHome=()=>prepared??=mounted.then(start=>{if(!signal.aborted)start?.();}).catch(error=>console.warn('Homepage interactions unavailable.',error));
  void import('./intro/IntroGate.js').then(({runEscape})=>runEscape({signal,prepareHome}))
    .catch(()=>{document.documentElement.classList.remove('escape-pending');})
    .then(prepareHome);
}else{
  void content().then(async()=>{
    universe.refresh();
    if(signal.aborted)return;
    const {startNetwork}=await import('./network/Network.js');
    if(!signal.aborted)await startNetwork({signal});
  });
}
