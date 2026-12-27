import {STORES} from './config.js';
const routes={hq:'/about/',events:'/events/',registration:'/register/',campus:'/campus-map/',schedule:'/schedule/',media:'/gallery/',arcade:'/arcade/',tsdc:'/college/'};
const descriptions={hq:'Meet the movement.',events:'Discover your next challenge.',registration:'Prepare your festival pass.',campus:'Find verified event locations when published.',schedule:'Plan your festival.',media:'Explore the memory archive.',arcade:'Play an original browser game.',tsdc:'Meet the college behind ENVISION.'};
export const STORE_REGISTRY=STORES.map(store=>({...store,route:routes[store.id],description:descriptions[store.id]}));
export const storeRoute=id=>STORE_REGISTRY.find(s=>s.id===id)?.route;
