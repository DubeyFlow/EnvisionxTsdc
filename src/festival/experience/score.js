// One reversible score is shared by the HTML composition and the WebGL object.
export const CHAPTERS = [
  {id:'break', label:'Break the frame', background:'#F2F0E9', ink:'#102442', accent:'#075AEE', spread:0, twist:-.16, turn:-.28, scale:1, x:2.15, y:.12},
  {id:'idea', label:'The idea', background:'#075AEE', ink:'#F2F0E9', accent:'#FFD23F', spread:1.05, twist:.32, turn:.65, scale:.88, x:2.4, y:.1},
  {id:'challenge', label:'The challenges', background:'#F2F0E9', ink:'#102442', accent:'#075AEE', spread:.28, twist:-.28, turn:-.5, scale:1.03, x:2.35, y:0},
  {id:'feeling', label:'The feeling', background:'#102442', ink:'#F2F0E9', accent:'#FFD23F', spread:.62, twist:.65, turn:.32, scale:1.1, x:2.3, y:0},
  {id:'world', label:'Enter the world', background:'#E3E8DD', ink:'#102442', accent:'#075AEE', spread:0, twist:-.08, turn:-.12, scale:1.12, x:2.25, y:0},
  {id:'belong', label:'Your next move', background:'#FFD23F', ink:'#102442', accent:'#075AEE', spread:.08, twist:.16, turn:.24, scale:.9, x:2.1, y:0},
];
export const clamp = (v,min=0,max=1)=>Math.max(min,Math.min(max,v));
export function sampleScore(progress) {
  const p=clamp(progress,0,CHAPTERS.length-1),a=Math.floor(p),b=Math.min(a+1,CHAPTERS.length-1);
  // Hold each editorial composition, then move all layers together.
  const t=clamp((p-a-.36)/.64),ease=t*t*(3-2*t),out={a,b,t:ease};
  for(const key of ['spread','twist','turn','scale','x','y'])out[key]=CHAPTERS[a][key]+(CHAPTERS[b][key]-CHAPTERS[a][key])*ease;
  out.chapter=ease<.5?a:b;return out;
}
export function chapterOpacity(progress,index){
  const s=sampleScore(progress);return index===s.a?1-s.t:index===s.b?s.t:0;
}
