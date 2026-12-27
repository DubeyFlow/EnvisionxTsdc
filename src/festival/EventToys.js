export function mountExtraToy(detail,event){
 if(event.id!=='qr-hunt')return;
 const button=document.createElement('button'),output=document.createElement('output');button.dataset.fictionalFragment='';button.textContent='Recover a hidden art fragment';output.setAttribute('aria-live','polite');output.textContent='Optional fiction / decorative signal only. Not a competition clue.';
 try{if(localStorage.getItem('envision.qr-art-fragment.v1')){button.disabled=true;button.textContent='Art fragment recovered';}}catch{}
 button.onclick=()=>{try{localStorage.setItem('envision.qr-art-fragment.v1','1');}catch{}button.disabled=true;button.textContent='Art fragment recovered';output.textContent='FICTIONAL SIGNAL FOUND. No QR Hunt clue or qualification is unlocked.';};
 detail.querySelector('.detail-art').append(button,output);
}
