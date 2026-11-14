import * as THREE from 'three';

// Original deterministic material artwork. Tile dimensions are in metres.
export function surfaceTexture(kind,{data=false}={}){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const c=canvas.getContext('2d');
  const base={asphalt:'#3c4140',concrete:'#d5cfc0',plaster:'#f1eee5',brick:'#9d6e59',roof:'#9b9f95',fabric:'#d7dfd4'}[kind]||'#eeeeea';
  c.fillStyle=data?'#b8b8b8':base;c.fillRect(0,0,256,256);let seed=173;
  const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  for(let i=0;i<12000;i++){const value=Math.round(90+rand()*130);c.fillStyle=data?`rgba(${value},${value},${value},.10)`:`rgba(${i%2?255:0},${i%2?255:0},${i%2?255:0},${kind==='asphalt'?'.025':'.018'})`;c.fillRect(rand()*256,rand()*256,1,1);}
  if(kind==='brick')for(let row=0;row<24;row++){c.strokeStyle=data?'#4d4d4d':'#c3b4a0';c.lineWidth=1;c.beginPath();c.moveTo(0,row*256/24);c.lineTo(256,row*256/24);c.stroke();for(let col=-1;col<9;col++){const x=col*32+(row%2)*16;c.beginPath();c.moveTo(x,row*256/24);c.lineTo(x,(row+1)*256/24);c.stroke();}}
  if(kind==='concrete'){c.strokeStyle=data?'#8a8a8a':'#beb9aa';c.lineWidth=1.5;c.strokeRect(1,1,254,254);}
  if(kind==='roof'||kind==='fabric'){c.strokeStyle=data?'#8b8b8b':'#777e7440';c.lineWidth=kind==='roof'?2:1;for(let x=0;x<256;x+=kind==='roof'?16:4){c.beginPath();c.moveTo(x,0);c.lineTo(x,256);c.stroke();}}
  const texture=new THREE.CanvasTexture(canvas);texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(kind==='fabric'?2:.5,kind==='fabric'?2:.5);texture.colorSpace=data?THREE.NoColorSpace:THREE.SRGBColorSpace;texture.anisotropy=4;return texture;
}
