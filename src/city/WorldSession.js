export const SESSION_KEY='envision.world-session.v1';
export function validPose(p,collision){return p&&[p.x,p.z,p.yaw].every(Number.isFinite)&&collision.valid(p.x,p.z,p.yaw,.05);}
export function readSession(storage){try{const data=JSON.parse(storage.getItem(SESSION_KEY));return data?.version===1?data:null;}catch{return null;}}
export function saveSession(storage,car,camera,progress){try{storage.setItem(SESSION_KEY,JSON.stringify({version:1,vehicle:{...car},camera,progress}));return true;}catch{return false;}}
