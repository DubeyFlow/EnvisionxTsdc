export function mountWorldReturn(){
 let active=new URLSearchParams(location.search).get('fromWorld')==='1';try{active||=!!sessionStorage.getItem('envision.world-session.v1');}catch{}
 if(!active)return;const a=document.createElement('a');a.className='world-return';a.href='/world/?return=1';a.textContent='← RETURN TO CITY / YOUR CAR IS WAITING';document.querySelector('main').before(a);
}
