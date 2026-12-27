let revision=0;
// Commit real filtering once; native snapshots animate the outgoing/incoming wall.
export function swapFilter(render){
 if(!document.startViewTransition||matchMedia('(prefers-reduced-motion: reduce)').matches){render();return;}
 const ticket=++revision;document.documentElement.dataset.networkFilter='true';
 try{const transition=document.startViewTransition(render);void transition.finished.catch(()=>{}).finally(()=>{if(ticket===revision)delete document.documentElement.dataset.networkFilter;});}
 catch{delete document.documentElement.dataset.networkFilter;render();}
}
