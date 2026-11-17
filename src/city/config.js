// Fictional imported city. This is not a measured TSDC campus.
import {CROSS_STREETS,SOURCE_FRONTAGES} from './neon/DenseLayout.js';
export const CITY = Object.freeze({layout:'dense',width:250,depth:140,roadWidth:8.4,cornerRadius:4,step:1/60,spawn:{x:-113,z:0,yaw:Math.PI/2}});
const physical=data=>{
  const direction=data.front==='S'?1:-1,entrance={x:data.x,y:.08,z:data.z};
  const bay={x:data.x,z:direction===1?-1.6:1.6,yaw:Math.PI/2};
  return {...data,width:10,depth:1,height:7,inWorld:true,pageId:data.view,model:'assets/models/cyber-district/district.glb',sourceArchitecture:SOURCE_FRONTAGES[data.id],artStatus:'source-frontage-with-authored-entrance',bay,parkingPose:bay,autoWaypoint:bay,entrance,
    entranceCamera:{position:{x:data.x,y:3.2,z:data.z+direction*5},target:{x:data.x,y:2.3,z:data.z}},
    driveway:[{x:snapJunction(bay.x-9),z:0},{x:bay.x-3,z:bay.z},{...bay},{x:bay.x+3,z:bay.z},{x:snapJunction(bay.x+9),z:0}],
    interactionZone:{x:bay.x,z:bay.z,halfWidth:2.4,halfDepth:.8,maxSpeed:.22}};
};
// Avoid centimetre-long graph edges turning a geometric junction into a U-turn.
const snapJunction=x=>CROSS_STREETS.find(j=>Math.abs(j-x)<.3)??x;
// Each identity is attached to a separate original source frontage. No shell duplication.
export const STORES=[
 physical({id:'hq',view:'about',title:'ENVISION HQ',sign:'ENVISION HQ',section:'ABOUT ENVISION',subtitle:'DISTRICT HEADQUARTERS',front:'S',architecture:'source-printworks',x:-100,z:-6.5,accent:'#39d9ef'}),
 physical({id:'events',view:'events',title:'Event Arena',sign:'EVENT ARENA',section:'EVENTS',subtitle:'THE ASSEMBLY',front:'S',architecture:'source-arena',x:-54,z:-7.2,accent:'#f16aaf'}),
 physical({id:'registration',view:'registration',title:'Registration Hub',sign:'REGISTRATION',section:'REGISTRATION',subtitle:'THE TICKET OFFICE',front:'S',architecture:'source-ticket-office',x:-18,z:-6.3,accent:'#ffc66d'}),
 physical({id:'campus',view:'campus',title:'Campus Navigation Center',sign:'CAMPUS MAP',section:'CAMPUS MAP',subtitle:'THE SURVEY STUDIO',front:'S',architecture:'source-navigation',x:28,z:-5.8,accent:'#8dae9b'}),
 physical({id:'schedule',view:'schedule',title:'Schedule Station',sign:'SCHEDULE',section:'SCHEDULE',subtitle:'THE TIMETABLE',front:'N',architecture:'source-station',x:-18,z:15.3,accent:'#f2d44b'}),
 physical({id:'media',view:'gallery',title:'Media Garage',sign:'MEDIA GARAGE',section:'GALLERY',subtitle:'THE CONTACT SHEET',front:'N',architecture:'source-media',x:28,z:6.7,accent:'#f16aaf'}),
 physical({id:'arcade',view:'games',title:'Game Arcade',sign:'GAME ARCADE',section:'GAMES',subtitle:'THE PLAY ROOM',front:'N',architecture:'source-arcade',x:62,z:6.1,accent:'#39d9ef'}),
 physical({id:'tsdc',view:'college',title:'TSDC Building',sign:'TSDC',section:'COLLEGE INFORMATION',subtitle:'COLLEGE INFORMATION / FICTIONAL EXTERIOR',front:'N',architecture:'source-college',x:105,z:5.2,accent:'#ffc66d'}),
];
export const DESTINATIONS = STORES.filter(s => s.inWorld);
export const getStore = id => STORES.find(s => s.id === id) || null;
export function insideZone(car, store, includeSpeed = true) {
  const zone = store?.interactionZone;
  return !!zone && Math.abs(car.x - zone.x) <= zone.halfWidth && Math.abs(car.z - zone.z) <= zone.halfDepth && (!includeSpeed || Math.abs(car.speed) <= zone.maxSpeed);
}
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const angleDelta = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
