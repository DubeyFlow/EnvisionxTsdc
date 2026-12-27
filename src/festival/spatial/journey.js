// World-space dimensions, independent of the DOM and renderer.
export const JOURNEY = Object.freeze({startZ:18,endZ:-59,smoothTime:.32,maxSpeed:.48,sceneBoundary:.32});
export const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
export const smooth=(a,b,n)=>{const t=clamp((n-a)/(b-a));return t*t*(3-2*t);};
export const cameraZ=(progress,extend=false)=>JOURNEY.startZ+(JOURNEY.endZ-JOURNEY.startZ)*(extend?Math.max(0,progress):clamp(progress));

// Critically damped motion with a bounded speed and an overshoot guard.
export function advanceJourney(current,velocity,target,dt,maxProgress=1){
  if(!Number.isFinite(dt)||dt<=0)return{progress:current,velocity};
  dt=Math.min(dt,.05);target=clamp(target,0,maxProgress);
  const omega=2/JOURNEY.smoothTime,x=omega*dt,decay=1/(1+x+.48*x*x+.235*x*x*x);
  const change=clamp(current-target,-JOURNEY.maxSpeed*JOURNEY.smoothTime,JOURNEY.maxSpeed*JOURNEY.smoothTime);
  const adjustedTarget=current-change,temp=(velocity+omega*change)*dt;
  let next=adjustedTarget+(change+temp)*decay,nextVelocity=(velocity-omega*temp)*decay;
  if((target-current>0)===(next>target)){next=target;nextVelocity=0;}
  return{progress:clamp(next,0,maxProgress),velocity:nextVelocity};
}
export function openingSeparation(z){return smooth(13,1, z);}
export function frameSeparation(camera,frame){return 1-smooth(4,19,camera-frame);}
