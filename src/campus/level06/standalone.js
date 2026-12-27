import {mountCampusRoute} from './review.js';

const root=document.querySelector('main');
void mountCampusRoute(root).catch(()=>{
  root.textContent='Campus information could not load. Please reload to try again.';
});
