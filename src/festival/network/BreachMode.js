export function mountBreachMode(signal){
 const mark=document.createElement('button');mark.className='breach-symbol';mark.textContent='⌁';mark.setAttribute('aria-label','Explore the signal mark');const reset=document.createElement('button');reset.textContent='Restore normal appearance';reset.hidden=true;document.querySelector('.site-footer').append(mark,reset);let count=0,last=0;
 const apply=on=>{document.body.classList.toggle('system-breach',on);reset.hidden=!on;try{sessionStorage.setItem('envision.system-breach',on?'1':'0');}catch{}};
 try{apply(sessionStorage.getItem('envision.system-breach')==='1');}catch{}
 mark.addEventListener('click',()=>{const now=performance.now();count=now-last<1500?count+1:1;last=now;if(count===4){apply(true);count=0;mark.setAttribute('aria-label','SYSTEM BREACH unlocked');}},{signal});reset.addEventListener('click',()=>apply(false),{signal});
}
