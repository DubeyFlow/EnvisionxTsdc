import {blue} from '../../../../signalverse/Palette.js';
import {AUTHORITY} from './BroadcastProgram.js';
import {BREAK_CUE,RULE_BARRIERS} from './CameraTiming.js';

const layers = [blue.midnight,'#153558',blue.cobalt,blue.brand,blue.logoIce,blue.ice];
const unit=n=>Math.min(1,Math.max(0,n));
const smooth=n=>{n=unit(n);return n*n*(3-2*n);};
const point=(x,y)=>[x,y];

function polygon(ctx, points, fill) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);
  ctx.closePath();
  ctx.fillStyle=fill;ctx.fill();
}

function buildPlate(lines,climax) {
  const canvas=document.createElement('canvas');
  canvas.width=840;canvas.height=316;
  const ctx=canvas.getContext('2d');
  polygon(ctx,[[42,0],[840,0],[840,234],[784,316],[0,316],[0,68]],climax?blue.brand:blue.cobalt);
  polygon(ctx,[[32,17],[814,17],[814,226],[768,297],[17,297],[17,70]],blue.midnight);
  polygon(ctx,[[41,31],[794,31],[794,220],[756,284],[32,284],[32,74]],'#0e254a');
  ctx.fillStyle='#518ce225';
  for(let x=47;x<800;x+=8)for(let y=41;y<275;y+=8) {
    ctx.beginPath();ctx.arc(x,y,.55+x/780,0,Math.PI*2);ctx.fill();
  }
  ctx.fillStyle=climax?blue.ice:blue.logoIce;
  ctx.font='600 16px monospace';
  ctx.fillText(climax?'ENVISION / BOUNDARY BREACH':'SIGNAL 06 / ACCESS CONTROL',54,65);
  ctx.fillRect(55,252,110,2);ctx.fillRect(736,84,34,3);
  ctx.font=climax?'122px EnvisionDisplay, Impact, sans-serif':'94px EnvisionDisplay, Impact, sans-serif';
  ctx.textAlign='center';ctx.textBaseline='middle';
  for(const [i,line] of lines.entries()){
    const y=lines.length===1?161:121+90*i;
    ctx.fillStyle=blue.mark;ctx.fillText(line,425,y+4,705);
    ctx.fillStyle=blue.ice;ctx.fillText(line,420,y,705);
  }
  return canvas;
}

export class SignalTunnel {
  constructor(canvas) {
    this.canvas=canvas;
    this.context=canvas.getContext('2d',{alpha:false});
    this.plates=null;
    this.pattern=document.createElement('canvas');
    this.pattern.width=8;this.pattern.height=8;
    const dots=this.pattern.getContext('2d');
    dots.fillStyle='#86b6ff68';dots.beginPath();dots.arc(2,2,1.05,0,Math.PI*2);dots.fill();
  }

  draw(elapsed, age, settle, quiet=false) {
    const canvas=this.canvas,ctx=this.context;
    if(!ctx)return '';
    const w=canvas.clientWidth||1,h=canvas.clientHeight||1;
    const ratio=Math.min(devicePixelRatio||1,w<700||quiet?1:1.25);
    const width=Math.round(w*ratio),height=Math.round(h*ratio);
    if(canvas.width!==width||canvas.height!==height){
      canvas.width=width;canvas.height=height;this.gradient=null;
    }
    ctx.setTransform(ratio,0,0,ratio,0,0);
    if(!this.gradient) {
      this.gradient=ctx.createRadialGradient(w*.53,h*.49,4,w*.51,h*.48,Math.max(w,h)*.76);
      this.gradient.addColorStop(0,'#245fb6');
      this.gradient.addColorStop(.29,'#102e66');
      this.gradient.addColorStop(1,blue.ink);
    }
    ctx.globalAlpha=1;ctx.fillStyle=this.gradient;ctx.fillRect(0,0,w,h);
    const cx=w*(.51+.011*Math.sin(elapsed*1.8)),cy=h*.50;
    const speed=elapsed*(quiet?.39:.71);
    const count=quiet?6:9;
    const dotPattern=ctx.createPattern(this.pattern,'repeat');
    for(let i=count-1;i>=0;i--) {
      const z=((i/count-speed)%1+1)%1;
      const d=.14/(.14+z),x=w*d*.68,y=h*d*.62;
      const sway=(i%3-1)*w*.017*d;
      const a=point(cx-x+sway,cy-y*.82),b=point(cx+x+sway,cy-y*1.04);
      const c=point(cx+x*1.06+sway,cy+y*.78),e=point(cx-x*.84+sway,cy+y*1.04);
      ctx.globalAlpha=(1-settle*.84)*(.43+.42*(1-z));
      const left=[a,[cx-x*.78+sway,cy-y*.71],[cx-x*.54+sway,cy+y*.94],e,[cx-x*1.25+sway,cy+y*.34]];
      const right=[b,[cx+x*1.26+sway,cy-y*.27],c,[cx+x*.71+sway,cy+y*.70],[cx+x*.64+sway,cy-y*.63]];
      polygon(ctx,left,layers[(i+1)%4]);polygon(ctx,right,layers[(i+2)%5]);
      polygon(ctx,[a,b,[cx+x*.73+sway,cy-y*.79],[cx-x*.71+sway,cy-y*.62]],layers[(i+2)%5]);
      polygon(ctx,[e,[cx-x*.66+sway,cy+y*.78],[cx+x*.80+sway,cy+y*.55],c],layers[(i+3)%5]);
      if(i%3!==0&&dotPattern)polygon(ctx,i%2?left:right,dotPattern);
      ctx.strokeStyle=i%4===0?blue.ice:blue.logoIce;ctx.lineWidth=Math.max(.55,1.95*d);
      ctx.beginPath();ctx.moveTo(...e);ctx.lineTo(...a);ctx.lineTo(...b);ctx.lineTo(...c);ctx.stroke();
      if (i%3===0&&!quiet) {
        ctx.strokeStyle=blue.cyan;
        ctx.beginPath();ctx.moveTo(a[0]+x*.07,a[1]+4);ctx.lineTo(b[0]-x*.11,b[1]+4);ctx.stroke();
      }
    }

    if(!quiet){
      ctx.globalAlpha=.32*(1-settle);
      ctx.strokeStyle=blue.ice;
      for(let i=0;i<11;i++){
        const angle=(i*.68+.16)% (Math.PI*2);
        const x=Math.cos(angle)*w*.51,y=Math.sin(angle)*h*.54;
        const pulse=(elapsed*.78+i*.223)%1;
        ctx.lineWidth=1+(i%4===0?1.6:0);
        ctx.beginPath();
        ctx.moveTo(cx+x*(.31+pulse),cy+y*(.31+pulse));
        ctx.lineTo(cx+x*(.49+pulse),cy+y*(.49+pulse));ctx.stroke();
      }
      ctx.globalAlpha=.23*(1-settle);
      ctx.fillStyle=blue.logoIce;
      ctx.fillRect(w*.02,(elapsed*.72%1)*h,w*.96,1);
    }

    this.plates??=[...AUTHORITY.map(lines=>buildPlate(lines,false)),buildPlate(['BREAK THE FRAME'],true)];
    for(let i=0;i<RULE_BARRIERS.length;i++){
      const time=RULE_BARRIERS[i],local=age-time;
      if(local<-.47||local>.39)continue;
      this.paintWall(i,ctx,w,h,cx,cy,local,quiet);
    }
    const climax=age-BREAK_CUE;
    if(climax>=-.03&&climax<.69) {
      const force=smooth((climax+.03)/.28);
      this.climax(ctx,w,h,cx,cy,climax,force,quiet);
      ctx.globalAlpha=1;
      return 'BREAK THE FRAME.';
    }
    ctx.globalAlpha=1;
    return '';
  }

  paintWall(index,ctx,w,h,cx,cy,local,quiet) {
    const image=this.plates[index];
    const approach=smooth((local+.46)/.48);
    const scatter=smooth((local+.015)/.42);
    const width=Math.min(w*.81,h*1.58)*(.20+.78*approach);
    const height=width*.375;
    const x=cx-width/2+Math.sin(index*2.5)*(1-approach)*w*.12;
    const y=cy-height/2+((index%2?1:-1)*.075*h)*(1-approach);
    ctx.globalAlpha=(.53+.47*approach)*(1-scatter*.83);
    if(local<=-.018||quiet) {
      ctx.drawImage(image,x,y,width,height);
      return;
    }
    const cols=7,rows=3,tileW=image.width/cols,tileH=image.height/rows;
    for(let sy=0;sy<rows;sy++)for(let sx=0;sx<cols;sx++) {
      const dx=(sx+.5)/cols-.5,dy=(sy+.5)/rows-.5;
      const px=x+width/2+dx*width*(1+2.11*scatter),py=y+height/2+dy*height*(1+2.9*scatter);
      ctx.save();
      ctx.translate(px,py);
      ctx.rotate(scatter*(dx*.84+dy*.31));
      if((sx+sy)%5===0){
        ctx.fillStyle=(sx%2?blue.cyan:blue.mark);
        ctx.fillRect(-width/(2*cols)+scatter*12,-height/(2*rows),width/cols,height/rows);
      }
      ctx.drawImage(image,tileW*sx,tileH*sy,tileW,tileH,-width/(2*cols),-height/(2*rows),width/cols,height/rows);
      ctx.restore();
    }
  }

  climax(ctx,w,h,cx,cy,age,force,quiet) {
    const end=smooth((age-.39)/.28);
    const width=Math.min(w*.96,h*1.81)*(.59+.45*force),height=width*.38;
    if(!quiet)for(let i=0;i<12;i++){
      const sign=i%2?1:-1,j=i%6;
      const x=cx+sign*w*(.18+j*.06)*force;
      const y=cy+(j-2.5)*h*.12*(.3+force);
      ctx.globalAlpha=(1-end)*.88;
      polygon(ctx,[[x-sign*w*.12,y+h*.021],[x+sign*w*.18,y-h*.04],[x+sign*w*.088,y+h*.08]],
        [blue.ice,blue.brand,blue.cyan,blue.cobalt][i%4]);
    }
    ctx.globalAlpha=unit(force*1.7)*(1-end);
    ctx.save();
    ctx.translate(cx,cy-(1-force)*h*.13);
    ctx.rotate((1-force)*-.16-.024);
    ctx.drawImage(this.plates[3],-width/2,-height/2,width,height);
    ctx.restore();
  }
}
