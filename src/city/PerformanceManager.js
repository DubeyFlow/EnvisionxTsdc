export const GRAPHICS = Object.freeze({
  low: { maxDpr: 1, minDpr: .75, shadowSize: 0, shadowHz: 0, detailDistance: 70, signSize: 512, anisotropy: 1 },
  medium: { maxDpr: 1.25, minDpr: .75, shadowSize: 1024, shadowHz: 20, detailDistance: 125, signSize: 512, anisotropy: 2 },
  high: { maxDpr: 1.75, minDpr: 1, shadowSize: 2048, shadowHz: 30, detailDistance: 190, signSize: 1024, anisotropy: 4 },
});
export const percentile = (values,p) => { if(!values.length)return 0;const sorted=[...values].sort((a,b)=>a-b);return sorted[Math.min(sorted.length-1,Math.ceil(sorted.length*p)-1)]; };

// Pure, bounded metrics and adaptation. It never owns an animation callback.
export class PerformanceManager {
  constructor({preset='auto',coarse=false,deviceDpr=1,initialLevel=coarse?'medium':'high',onChange=()=>{}}={}) {
    Object.assign(this,{coarse,deviceDpr,initialLevel,onChange});this.resetMetrics();this.setPreset(preset);
  }
  setPreset(value){
    this.preset=['auto',...Object.keys(GRAPHICS)].includes(value)?value:'auto';
    this.level=this.preset==='auto'?this.initialLevel:this.preset;
    this.config=GRAPHICS[this.level];this.dpr=Math.min(this.deviceDpr,this.config.maxDpr);this.window=[];this.slow=0;this.fast=0;this.cooldown=0;this.last=null;
    this.resetClock();this.onChange(this.snapshot());
  }
  resetMetrics(){this.samples=[];this.renderSamples=[];this.totalFrames=0;this.totalMs=0;this.stalls=0;this.renderIntervals=0;this.renderMs=0;this.resetClock();}
  resetClock(){this.last=null;this.window=[];this.windowMs=0;this.renderTick=null;this.actualRender=null;this.renderBudget=0;}
  renderDelta(now){
    if(this.renderTick===null){this.renderTick=this.actualRender=now;return 0;}
    const budget=1000/(this.coarse?30:60);this.renderBudget+=Math.max(0,now-this.renderTick);this.renderTick=now;
    if(this.renderBudget+.25<budget)return null;
    this.renderBudget=Math.max(0,this.renderBudget-budget);if(this.renderBudget>budget)this.renderBudget=0;
    const elapsed=now-this.actualRender;this.actualRender=now;
    if(elapsed>0){this.renderSamples.push(elapsed);if(this.renderSamples.length>600)this.renderSamples.shift();this.renderIntervals++;this.renderMs+=elapsed;}
    return Math.min(elapsed/1000,.12);
  }
  frame(now,eligible=true){
    if(!eligible){this.last=null;this.window=[];this.windowMs=0;return;}
    const elapsed=this.last===null?0:now-this.last;this.last=now;if(elapsed<=0)return;
    this.samples.push(elapsed);if(this.samples.length>600)this.samples.shift();this.totalFrames++;this.totalMs+=elapsed;if(elapsed>100)this.stalls++;
    if(this.preset!=='auto')return;
    this.window.push(elapsed);this.windowMs=(this.windowMs||0)+elapsed;this.cooldown=Math.max(0,this.cooldown-elapsed);
    if(this.windowMs<2000)return;
    const target=this.coarse?1000/30:1000/60,p80=percentile(this.window,.8);
    this.slow=p80>target*1.25?this.slow+1:0;this.fast=p80<target*1.06?this.fast+1:0;this.window=[];this.windowMs=0;
    if(this.cooldown)return;
    const min=Math.min(this.deviceDpr,this.config.minDpr),max=Math.min(this.deviceDpr,this.config.maxDpr);
    const next=this.slow>=2?Math.max(min,this.dpr-.125):this.fast>=8?Math.min(max,this.dpr+.125):this.dpr;
    if(next!==this.dpr){this.dpr=next;this.slow=this.fast=0;this.cooldown=4000;this.onChange(this.snapshot());}
    else if(this.slow>=2&&this.dpr<=min&&this.level!=='low'){this.level=this.level==='high'?'medium':'low';this.config=GRAPHICS[this.level];this.dpr=Math.min(this.dpr,this.config.maxDpr);this.slow=this.fast=0;this.cooldown=6000;this.onChange(this.snapshot());}
  }
  snapshot(){return {preset:this.preset,level:this.level,dpr:this.dpr,...this.config};}
  report(){return {...this.snapshot(),rafSamples:this.samples.length,renderSamples:this.renderSamples.length,renderIntervals:this.renderIntervals,meanRafFps:this.totalMs?1000*this.totalFrames/this.totalMs:0,meanRenderFps:this.renderMs?1000*this.renderIntervals/this.renderMs:0,p50RenderMs:percentile(this.renderSamples,.5),p95RenderMs:percentile(this.renderSamples,.95),p95RafMs:percentile(this.samples,.95),stallsOver100Ms:this.stalls};}
}
