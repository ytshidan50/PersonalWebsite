import {createHeroBar,introduction} from './hero.js';
import {startPages} from './pages.js';
import {optics,illumination} from './glass.js';
import './theme.js';
import {idleRotation} from './idle.js';
const $=id=>document.getElementById(id);
const avatar=$('avatar'),stage=$('stage'),nav=$('links'),hit=$('palm'),speech=$('speech');
let portrait=$('portrait');
const heroBar=createHeroBar();heroBar.attach(portrait);
let sections=[...document.querySelectorAll('main section'),$('contact')];
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const now=()=>performance.now(),limit=x=>Math.min(1,Math.max(0,x));
const clips={Jump:1.2,Idle:3,ArrivalWave:2.8,FarewellWave:2,Land:1,Walk:.71,Nod:1.6,Think:3,Celebrate:2.4,Listen:2,CoverEars:.74,Recover:.7,OfferHandshake:.68,ReleaseHandshake:.67,Handshake:1};
let player,mode='Idle',since=now(),layout='hero',moved=0,choice='',section=sections[0],departing=false;
let menu=false,busy=false,drag=null,grip=null,over=false,delay,sayTimer;
let size=0,walkTime=0,fromX=0,restX=0,ground=0,last=0,needsResize=true;
let stageWidth=0,stageHeight=0,active=true,frameId;
const notify=name=>window.dispatchEvent(new CustomEvent('avatar-handshake-'+name));
const rest=idleRotation();
function payAttention(){if(layout==='hero'||layout==='dock')rest.activity(now())}
for(const type of ['pointermove','pointerdown','wheel','scroll','keydown']){
 window.addEventListener(type,payAttention,{passive:true})
}
reduced.addEventListener('change',()=>rest.stop(now()));
function play(name,t=now()){rest.stop(t);mode=name;since=t;avatar.dataset.motion=name}
function say(text='',ms=0){
  clearTimeout(sayTimer);speech.textContent=text;speech.hidden=!text;
  if(ms)sayTimer=setTimeout(()=>say(),ms);
}
let flipDelay,flipBack,automatic=false;
function hidePhoto(){
 clearTimeout(flipDelay);clearTimeout(flipBack);
 portrait.classList.remove('flipped')
}
function endInput(){
  hidePhoto();
  clearTimeout(delay);say();hit.hidden=true;
  const id=drag?.id;drag=null;
  if(grip)notify('end');grip=null;
  if(id!=null&&hit.hasPointerCapture(id))hit.releasePointerCapture(id);
}
function offer(){
  if(turning||busy||portrait.classList.contains('flipped')||layout!=='hero'||departing||!player||!['Idle','ArrivalWave','ReleaseHandshake'].includes(mode))return;
  say('Shake hands?');play('OfferHandshake');
}
function release(completed=true){
  if(!['OfferHandshake','Handshake'].includes(mode))return;
  const greeted=completed&&!!grip;
  endInput();play('ReleaseHandshake');
  if(greeted&&(over||automatic)){
   say('Nice to meet you!',1500);
   const photo=portrait.querySelector('.real-me');
   flipDelay=setTimeout(async()=>{
    try{await photo.decode()}catch{return}
    if(!photo.isConnected||mode==='Handshake')return;
    if((!over&&!automatic)||busy||turning||layout!=='hero'||departing)return;
    portrait.classList.add('flipped');
    if(automatic)flipBack=setTimeout(hidePhoto,3100)
   },250)
  }
}
function shake(e){
  if(hit.hidden||busy||drag||layout!=='hero')return;
  automatic=!e||e.pointerType!=='mouse';
  if(e){e.preventDefault();hit.setPointerCapture(e.pointerId);drag={id:e.pointerId,y:e.clientY,phase:.5}}
  grip={size:.95+.1*Math.random(),tint:['#ffe8d9','#c59170','#ebbc91','#996951','#e1bda9'][Math.floor(Math.random()*5)]};
  play('Handshake');notify('start');say(introduction);
}
// Observe the entire frame, including the transparent edge around the mesh.
document.addEventListener('pointerover',e=>{
 if(e.pointerType!=='mouse'||layout!=='hero'||!portrait.contains(e.target)||portrait.contains(e.relatedTarget))return;
 over=true;clearTimeout(delay);delay=setTimeout(offer,120)
});
document.addEventListener('pointerout',e=>{
 if(e.pointerType!=='mouse'||!portrait.contains(e.target)||portrait.contains(e.relatedTarget))return;
 over=false;hidePhoto();clearTimeout(delay);
 if(!grip)delay=setTimeout(()=>{if(!over&&!grip)release(false)},120)
});
hit.onpointerdown=e=>{if(e.button===0)shake(e)};
hit.onpointermove=e=>{if(drag?.id===e.pointerId)drag.phase=limit(.5+(drag.y-e.clientY)/120)};
hit.onpointerup=hit.onpointercancel=hit.onlostpointercapture=e=>{if(drag?.id===e.pointerId)release(e.type==='pointerup')};
hit.onclick=e=>{if(e.detail===0&&!grip)shake()};
const tour=$('tour');
let tourDelay;
tour.textContent='Curious?';
function dismissTour(){
  clearTimeout(tourDelay);
  tour.hidden=true;
}
function avoidTrack(){
  if(tour.hidden||!detail||tour.matches(':focus,:hover'))return;
  const track=document.querySelector('main .rail-scroll')?.getBoundingClientRect();
  if(!track)return;
  const top=innerHeight-size-33;
  if(track.top<top+28&&track.bottom>top-tour.offsetHeight)dismissTour()
}
function promptTour(){
  if(layout!=='dock'||menu||busy||wantsHome||turning||isReading()||section?.id==='contact')return;
  clearTimeout(tourDelay);
  tour.hidden=false;avoidTrack();if(tour.hidden)return;
  tourDelay=setTimeout(()=>{
    if(!tour.matches(':focus,:hover')&&!avatar.matches(':hover,:focus-visible'))dismissTour()
  },8000);
}
tour.onclick=e=>{showMenu(true,!e.detail)};
tour.onpointerleave=()=>{if(!tour.hidden)promptTour()};
tour.onblur=()=>{if(!tour.hidden)promptTour()};
avatar.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')promptTour()});
avatar.addEventListener('focus',()=>{if(avatar.matches(':focus-visible'))promptTour()});
avatar.addEventListener('pointerleave',()=>{if(!tour.hidden)promptTour()});
function showMenu(open,keyboard=false){
  dismissTour();
  menu=open&&layout==='dock'&&!turning&&!busy;nav.inert=!menu;
  if(layout==='hero'){
    avatar.setAttribute('aria-label','Offer a handshake');avatar.removeAttribute('aria-controls');avatar.removeAttribute('aria-expanded');
  }else{
    avatar.setAttribute('aria-label',menu?'Close navigation':'Open navigation');
    avatar.setAttribute('aria-controls','links');avatar.setAttribute('aria-expanded',String(menu));
    if(menu){
     nav.querySelector('.guide-sections').scrollTop=0;
     if(keyboard)$('find-toggle').focus({preventScroll:true})
    }
  }
}
avatar.onclick=e=>{
  if(layout!=='hero'){showMenu(!menu,!e.detail);return}
  if(portrait.classList.contains('flipped')){hidePhoto();return}
  if(mode==='OfferHandshake'&&!hit.hidden)shake();else offer();
};
nav.onclick=e=>{
  if(e.target.closest('a')&&layout!=='hero'){
    const target=$(e.target.closest('a').hash.slice(1));
    showMenu(false);if(!target)return;target.tabIndex=-1;target.focus({preventScroll:true});
  }
};
document.addEventListener('pointerdown',e=>{if(menu&&!nav.contains(e.target)&&!stage.contains(e.target))showMenu(false)});
document.addEventListener('focusin',e=>{if(menu&&!nav.contains(e.target)&&!stage.contains(e.target))showMenu(false)});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){dismissTour();if(menu){showMenu(false);avatar.focus({preventScroll:true})}else release()}
 if(menu&&e.key==='Tab'&&((e.shiftKey&&document.activeElement===$('find-toggle'))||(!e.shiftKey&&document.activeElement===nav.querySelector("a:last-of-type")))){
   e.preventDefault();showMenu(false);avatar.focus({preventScroll:true});
 }
});
/* motion */
function tick(time){
 if(!active)return;
 frameId=requestAnimationFrame(tick);optics(time);
 if(detail&&layout==="hero")return;
 if(!player&&layout==='hero')return;
 // Do not walk the DOM on frames the renderer will skip.
 if(layout==='dock'&&turnPose<0&&!needsResize&&time-last<1000/30-1)return;
 const reading=layout==='dock'&&!busy&&!turning&&!menu&&!phone&&isReading();
 const override=layout==='dock'&&!busy&&(turning||phone>0||menu||reading);
 const still=!override&&!rest.running&&(mode==='Idle'||(mode==='CoverEars'&&time-since>800)||(mode==='OfferHandshake'&&!hit.hidden));
 const fps=turnPose>=0?60:still?(player?.kind==='frames'?6:layout==='hero'?18:10):layout==='dock'?30:48;
 if(time-last<1000/fps-1&&!needsResize&&!['walk','drop','jump'].includes(layout))return;
 const dt=Math.min(.15,Math.max(.001,(time-last)*.001));last=time;
 const yaw=onMove(time,reading),small=layout!=='hero';
 if(!player)return;
 if(needsResize){
   stageWidth=stage.clientWidth;stageHeight=stage.clientHeight;
   if(!stageWidth||!stageHeight)return;
   player.resize(stageWidth,stageHeight,small);needsResize=false;
 }
 const age=Math.max(0,(time-since)/1000),u=age/clips[mode];
 let phase=limit(u);
 if(mode==='Idle'||mode==='Walk')phase=u%1;
 else if(mode==='Handshake'){
   phase=drag?drag.phase:.5+.39*Math.sin(u*2*Math.PI*1.6);
   if(!drag&&age>2.3)release();
 }else if(mode==='OfferHandshake'){if(u>=1)hit.hidden=false}
 else if(mode!=='CoverEars'&&mode!=='Jump'&&u>=1){
   const incoming=mode==='ArrivalWave';play('Idle',time);phase=0;
   if(incoming&&over&&!departing)offer();
 }
 const fear=mode==='CoverEars'?limit((phase-.38)*2.4):mode==='Recover'?1-limit(2*phase):0;
 const lighting=illumination(layout==='dock'?{left:restX,top:ground,width:size,height:size}:stage.getBoundingClientRect());
 let clip=mode;
 if(!small&&mode==='Idle'){
  if(reduced.matches||departing||busy||turning||over||grip||speech.textContent||document.querySelector('dialog[open]')){
   rest.stop(time)
  }else{
   const action=rest.sample(time,player.prepareHero);
   if(action){clip=action.clip;phase=action.phase}
  }
  if(avatar.dataset.motion!==clip)avatar.dataset.motion=clip
 }
 if(small&&layout==='dock'&&!busy){
  const open=menu;
  if(open)dismissTour();
  if(!turning||turnPose<0)phone=reduced.matches?Number(open):limit(phone+dt*(open?.91:-1.56));
  if(turnPose>=0&&!reduced.matches){clip='TurnPage';phase=turnPose}
  else if(phone>0){clip='Phone';phase=phone}
  else if(mode==='Idle'&&!turning&&!reduced.matches&&!wantsHome&&!reading){
    const gesture=rest.sample(time);
    if(gesture){clip=gesture.clip;phase=gesture.phase}
  }
  if(avatar.dataset.motion!==clip)avatar.dataset.motion=clip
 }else phone=0;
 const pos=player.draw({resting:!reduced.matches&&!busy&&!turning&&clip==='Idle',lighting,zoomIn,clip,phase,small,fear,grip,yaw,dt,time,dark:document.documentElement.dataset.theme==='dark'});
 if(layout==='hero')heroBar.draw(turning);
 if(!hit.hidden){hit.style.left=pos[0]*100+'%';hit.style.top=pos[1]*100+'%'}
}
// Load the model alongside Three.js after WebGL is available. Fallback
// sprites never need either download. Older browsers can use the plain GLB.
async function packedRig(){
 if(typeof DecompressionStream!=='function')return null;
 try{
  const response=await fetch('/assets/shidan-model.bin');
  if(!response.ok||!response.body)return null;
  const stream=response.body.pipeThrough(new DecompressionStream('gzip'));
  return await new Response(stream).arrayBuffer()
 }catch{return null}
}
let starting;
function ensureAvatar(){return starting??=init()}
async function init(){
 let canvas=document.createElement('canvas');
 try{
   const gl=canvas.getContext('webgl2',{antialias:true,alpha:true,powerPreference:'low-power'});
   if(!gl)throw Error('WebGL2 unavailable');
   const [mod,rig]=await Promise.all([import('./model.js'),packedRig()]);
   player=await mod.init(canvas,gl,rig);
 }catch(e){
   canvas=document.createElement('canvas');
   const mod=await import('./fallback.js');player=await mod.init(canvas);
 }
 canvas.setAttribute('aria-hidden','true');avatar.replaceChildren(canvas);
 avatar.dataset.renderer=player.kind;if(layout!=='hero')player.prepare?.();
 if(layout==='hero'&&!detail&&!departing&&!busy&&!reduced.matches)play('ArrivalWave');
 if(over&&layout==='hero')offer();
 needsResize=true;
}
window.addEventListener('resize',()=>{heroBar.resize();viewport();scrollState()});
window.addEventListener('scroll',scrollState,{passive:true});
window.addEventListener('pageshow',scrollState);
new ResizeObserver(()=>needsResize=true).observe(stage);
function watchDensity(){
 const media=matchMedia('(resolution: '+devicePixelRatio+'dppx)');
 media.addEventListener('change',()=>{needsResize=true;watchDensity()},{once:true})
}
watchDensity();
document.addEventListener('visibilitychange',()=>{
 rest.stop(now());
 if(document.hidden){active=false;cancelAnimationFrame(frameId)}
 else if(!active){active=true;scrollState();frameId=requestAnimationFrame(tick)}
});
let phone=0,turnPose=-1,turning=false;
function isReading(){
 if(document.querySelector('dialog[open]'))return true;
 if(!detail)return false;
 const opened=document.querySelector('.book[data-peek="true"]');
 if(!opened)return false;
 const rect=opened.getBoundingClientRect();
 return rect.bottom>0&&rect.top<innerHeight
}
function enter(){
 endInput();layout='enter';wantsHome=false;choice='';departing=false;over=false;
 document.body.classList.add('away');stage.className='mini arriving is-moving';
 document.body.insertBefore(stage,document.querySelector('footer'));showMenu(false);viewport();left=-size;move(left,ground);
 ensureAvatar().then(()=>{
   if(layout!=='enter')return;
   player.prepare?.();stage.classList.remove('arriving');moved=now();
   if(reduced.matches)settle(moved);else if(!busy)play('Walk',moved)
 })
}
const host={
 docked:()=>layout==='dock',
 relax(){
  turning=true;heroBar.scroll(true);dismissTour();showMenu(false);
  if(layout==='hero')endInput();
  phone=0;
 },
 pose(p){turnPose=p},
 detach(){
  if(layout==='hero'){
   const frozen=document.createElement('canvas'),photo=avatar.querySelector('canvas,img');
   frozen.width=photo.width;frozen.height=photo.height;
   frozen.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:contain';
   // Refresh the WebGL buffer immediately before copying this frame.
   player?.redraw?.();
   if(photo.width&&photo.height)frozen.getContext('2d').drawImage(photo,0,0);
   portrait.append(frozen)
  }
  document.body.insertBefore(stage,document.querySelector('footer'));stage.inert=false;
 },
 attach(main,stay){
  detail=document.body.classList.contains('detail');sections=[...main.querySelectorAll('section'),$('contact')];
  portrait=main.querySelector('#portrait');section=sections[0];choice='';departing=false;wantsHome=false;over=false;
  heroBar.attach(portrait);
  if(stay){
    document.body.classList.add('away');layout='dock';stage.className='mini';viewport();move(restX,ground);showMenu(false);play('Idle')
  }else if(detail)enter();
  else{stage.className='';restore(now());viewport();ensureAvatar()}
 },
 scroll:scrollState,
 finish(){
  turning=false;turnPose=-1;viewport();scrollState();
  if(layout==='dock'&&!wantsHome)promptTour()
 }
};
viewport();if(detail)enter();else ensureAvatar();
startPages(host);scrollState();frameId=requestAnimationFrame(tick);
