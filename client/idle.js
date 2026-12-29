// Resting gestures use the existing rig. Leave the wave, handshake and travel
// controller in charge of the avatar whenever a visitor interacts with it.
export const heroClips=['Phone','Think','Listen','Nod'];
const duration={Think:3000,Listen:2000,Nod:1600};
const reach=1150,read=2300,lower=960;
export function idleRotation(random=Math.random){
 let remaining=[],previous='',planned='',start=null,due=0,gap=4100,putAway;
 function reset(t){
  start=null;putAway=null;due=t+gap
 }
 function activity(t){
  due=t+gap;
  if(start!==null&&planned==='Phone'&&!putAway){
   const age=t-start;
   if(age<reach+read)putAway={t,from:phonePhase(age)}
  }
 }
 function phonePhase(age){
  if(age<reach)return Math.max(0,age/reach);
  if(age<reach+read)return 1-.05*Math.sin(Math.PI*(age-reach)/read)**2;
  return Math.max(0,1-(age-reach-read)/lower)
 }
 function choose(){
  if(!previous)return ['Listen','Think','Nod'][Math.floor(random()*3)];
  if(!remaining.length)remaining=heroClips.slice();
  const options=remaining.filter(name=>name!==previous);
  return options[Math.floor(random()*options.length)]
 }
 function sample(t,warm){
  if(start===null){
   if(t<due-1200)return;
   if(!planned){planned=choose();warm?.(planned)}
   if(t<due)return;
   if(!previous)remaining=heroClips.slice();
   remaining.splice(remaining.indexOf(planned),1);
   previous=planned;start=t;
  }
  const age=t-start;
  if(planned==='Phone'){
   const phase=putAway?putAway.from-(t-putAway.t)/700:phonePhase(age);
   if(phase>0||age===0)return {clip:planned,phase:Math.max(0,phase)}
  }else if(age<duration[planned])return {clip:planned,phase:age/duration[planned]};
  planned='';gap=3450+random()*2600;reset(t)
 }
 function stop(t){
  if(start!==null)planned='';
  reset(t)
 }
 return {stop,activity,sample,get running(){return start!==null}}
}
