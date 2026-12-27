import {mountSprayExhibition} from './spray-events.js';
import {mountTimeCollapse} from './ScheduleTimeline.js';

export function mountEvents(root,data,{signal,schedule=false}={}){
  if(schedule){
    mountTimeCollapse(root,data,{signal});
    return;
  }
  mountSprayExhibition(root,data,{signal});
}
