export const HOLD_MS=3000, IDLE_MS=4000;
const clamp=n=>Math.max(0,Math.min(1,n));
const smooth=t=>t*t*(3-2*t);
const blend=(a,b,t)=>a+(b-a)*t;
// The engine is already moving when it clears the arch. Brake at the last station.
function distance(t){
 const exit=.055,brake=.096,scale=1-exit*.25-brake*.5;
 if(t<exit)return (.5*t+.25*t*t/exit)/scale;
 if(t>1-brake)return 1-(1-t)**2/(2*brake*scale);
 return (t-exit*.25)/scale
}
// The camera eases into its pan and rolls to a stop before the engine.
function follow(x,line){
 if(!line.max)return 0;
 const left=Math.max(line.stop,line.screen*.34);
 const right=Math.min(line.gate,line.max+line.screen*.66);
 const span=right-left;
 const p=clamp((x-left)/span);
 const ramp=Math.min(.12,Math.max(0,(1-line.max/span)*.34));
 if(ramp===0)return p*line.max;
 const a=Math.min(p,1-p);
 const y=(a<ramp?a*a/(2*ramp):a-ramp/2)/(1-ramp);
 return (p<.5?y:1-y)*line.max
}
export function ride(t,line){
 const x=blend(line.gate,line.stop,distance(clamp(t)));
 const emerge=clamp((line.gate-x)/line.width);
 return {x,camera:follow(x,line),emerge}
}
// Anchor the remaining distance when the visitor takes over. No nearest-stop thresholds.
export function manualStop(x,left,line,fromLeft=line.max,fromX=line.stops.at(-1)){
 const t=fromLeft>0?clamp(left/fromLeft):0;
 return Math.min(x,blend(line.stop,fromX,t))
}
// Keep the wheels fixed on screen for the portion of travel supplied by the
// viewport. Only the extra forward travel is damped, even on a fast touch fling.
export const panEngine=(x,target,delta)=>Math.min(x,Math.max(target,x+Math.min(0,delta)));
export function trackEngine(x,target,dt,emerging=false){
 const step=Math.min(34,Math.max(0,dt)),gap=Math.max(0,x-target);
 if(gap<.1)return Math.min(x,target);
 return x-Math.min(step*(emerging?.29:1.38),gap*(1-Math.exp(-step/115)))
}
export function rideTime(x,line){
 let lo=0,hi=1;
 for(let i=0;i<24;i++){
  const mid=(lo+hi)*.5;
  if(ride(mid,line).x>x)lo=mid;else hi=mid
 }
 return hi*line.duration
}
// A partially visible wheel, coupling or wisp of steam still belongs to this train.
export function cleared(x,left,width){
 return x+width/2+10<=left
}
export function mountRail(signal){
 const view=document.querySelector('.rail-scroll');
 const rail=view.querySelector('.rail'),portal=rail.querySelector('.portal');
 const stations=[...rail.querySelectorAll('.station')];
 if(!stations.length){view.hidden=true;return}
 const calm=matchMedia('(prefers-reduced-motion: reduce)');
 const dialog=document.getElementById('post');
 let train=rail.querySelector('.engine'),line,visible=false,frame=0,lastFrame=0;
 let phase='sleep',time=0,delay=0,expected=0,panFrom=0,panTime=0,x=0;
 let held=false,hovering=false,drag,dragged=false,touch=null;
 let originLeft=0,originX=0;
 let target=0,catchup=0,manualLeft=0,restartAtGate=false,afterReset=false;
 let clock=0,scrollFrame=0,wheelGoal=0,wheelTime=0;
 const belowLeft=()=>cleared(x,view.scrollLeft,line.width);
 function activeAt(e){
  const top=stations[0].getBoundingClientRect().top;
  const bottom=rail.querySelector('.when')?.getBoundingClientRect().bottom||view.getBoundingClientRect().bottom;
  return e.clientY>=top&&e.clientY<=bottom
 }
 function stopWheel(){cancelAnimationFrame(scrollFrame);scrollFrame=0}
 function glide(now){
  const d=wheelGoal-view.scrollLeft,dt=Math.min(75,Math.max(1,now-wheelTime));wheelTime=now;
  const settle=Math.abs(d)<1.5;
  view.scrollLeft=settle?wheelGoal:view.scrollLeft+Math.sign(d)*Math.max(1,Math.abs(d)*(1-Math.exp(-dt/68)));
  edges();userScroll();
  scrollFrame=settle?0:requestAnimationFrame(glide)
 }
 function hasInput(){return held||hovering||drag||touch}
 const on=(el,name,fn,options={})=>el.addEventListener(name,fn,{signal,...options});
 function enter(state){
  phase=state;time=0;rail.dataset.phase=state
 }
 function measure(){
  const mid=e=>e.offsetLeft+e.offsetWidth/2;
  const stop=mid(stations[0]),width=train.offsetWidth;
  const mouth=portal.offsetLeft+portal.offsetWidth*.75;
  const gate=mouth+width/2;
  const screen=view.clientWidth,max=Math.max(0,view.scrollWidth-screen);
  return {stop,gate,screen,max,stops:stations.map(mid),width,
    duration:Math.max(5500,(gate-stop)*1000/(screen<650?125:152))}
 }
 function edges(){
  view.classList.toggle('at-start',view.scrollLeft<2);
  view.classList.toggle('at-end',line.max-view.scrollLeft<2)
 }
 function camera(left){
  expected=Math.max(0,Math.min(line.max,Math.round(left)));
  view.scrollLeft=expected;
  expected=view.scrollLeft;edges()
 }
 function draw(pos,emerge=1,opacity=1){
  x=pos;
  // Reveal the train from the opening at its full scale. Wheels stay on the rail.
  train.style.transform='translate3d('+(pos-line.width/2)+'px,0,0)';
  const concealed=line.width*(1-emerge);
  train.style.clipPath=concealed>.01?'inset(-64px '+concealed+'px -4px -5px)':'none';
  train.style.setProperty('--sun',String(.56+.44*emerge));
  train.style.setProperty('--steam',String(clamp((emerge-.32)*2.2)));
  train.style.opacity=String(emerge>0?opacity:0)
 }
 function spawn(manual=false){
  // A fresh locomotive resets the steam without ever running the old engine backwards.
  const fresh=train.cloneNode(true);
  train.replaceWith(fresh);train=fresh;restartAtGate=false;
  enter(manual?'manual':'ride');
  if(!manual)camera(line.max);
  draw(line.gate,0);
  target=manual?manualStop(x,view.scrollLeft,line):x;
  originLeft=manualLeft=view.scrollLeft;originX=target;afterReset=manual;catchup=0
 }
 function returnView(){
  panFrom=view.scrollLeft;panTime=panFrom===line.max?380:Math.min(4600,1250+Math.abs(line.max-panFrom)*1.5);
  enter('return')
 }
 function advance(pos){
  draw(pos,clamp((line.gate-pos)/line.width))
 }
 function resume(){
  if(restartAtGate&&belowLeft()){returnView();return}
  restartAtGate=false;
  if(x<=line.stop+.1&&view.scrollLeft<2){enter('hold');return}
  panFrom=view.scrollLeft;catchup=950;
  enter('ride');time=rideTime(x,line)
 }
 function awake(){return visible&&!document.hidden&&!calm.matches&&!signal.aborted&&!dialog?.open}
 function wake(){
  if(awake()&&!frame){lastFrame=performance.now();frame=requestAnimationFrame(step)}
 }
 function freeze(){clearTimeout(clock);stopWheel();
  cancelAnimationFrame(frame);frame=0
 }
 function step(now){
  frame=0;
  if(!awake())return;
  const dt=Math.max(0,now-lastFrame);lastFrame=now;
  time+=phase==='hold'?dt:Math.min(100,dt);
  if(phase==='ready'){
   if(time>=230)spawn()
  }else if(phase==='ride'){
   const point=ride(clamp(time/line.duration),line);
   if(catchup){
    catchup=Math.max(0,catchup-dt);
    camera(blend(panFrom,point.camera,smooth(1-catchup/950)))
   }else camera(point.camera);
   draw(point.x,point.emerge);
   if(time>=line.duration&&!catchup)enter('hold')
  }else if(phase==='hold'){
   if(time>=HOLD_MS)returnView()
  }else if(phase==='return'){
   const t=clamp(time/panTime);
   camera(blend(panFrom,line.max,smooth(t)));
   if(t>=1){
    if(belowLeft())spawn();
    else if(x>line.stop+.1){restartAtGate=false;resume()}
    else{enter('hold');return}
   }
  }else if(phase==='manual'){
   if(target<x-.15){
    // Damped forward-only tracking keeps the wheels attached as cards are dragged.
    advance(trackEngine(x,target,dt,afterReset))
   }else{
    advance(Math.min(target,x));afterReset=false;
    if(hasInput())return;
    if(now<delay){clearTimeout(clock);clock=setTimeout(wake,Math.ceil(delay-now));return}
    resume()
   }
  }
  frame=requestAnimationFrame(step)
 }
 function interrupt(){
  if(calm.matches)return;
  clearTimeout(clock);
  if(phase!=='manual'){
   restartAtGate=phase==='return';
   const inTunnel=x>=line.gate-.1;
   enter('manual');manualLeft=expected;afterReset=inTunnel;
   originX=target=inTunnel?line.stops.at(-1):x;originLeft=manualLeft;
   advance(x)
  }
  delay=performance.now()+IDLE_MS;wake()
 }
 function userScroll(){
  const left=Math.min(line.max,Math.max(0,view.scrollLeft));
  if(calm.matches){expected=left;return}
  interrupt();
  const delta=left-manualLeft;
  if(delta>0){
   originX=target=x;originLeft=left;
   if(left>=line.max-.1&&manualLeft<line.max-.1&&belowLeft())spawn(true);
   else restartAtGate=belowLeft()
  }else if(delta<0){
   target=manualStop(x,left,line,originLeft,originX);
   advance(panEngine(x,target,delta));
   restartAtGate=false;afterReset=false
  }
  manualLeft=expected=left
 }
 function reset(){
  freeze();line=measure();hovering=held=restartAtGate=afterReset=false;catchup=0;
  if(calm.matches){enter('still');camera(0);draw(line.stop);return}
  enter('ready');camera(line.max);draw(line.gate,0);wake()
 }
 const resize=new ResizeObserver(()=>{
  const next=measure();
  if(line&&line.screen===next.screen&&line.max===next.max&&line.stop===next.stop&&line.gate===next.gate)return;
  if(phase==='manual'){
   const remaining=clamp((x-line.stop)/(line.gate-line.stop));
   line=next;target=blend(line.stop,line.gate,remaining);advance(target);
   originLeft=expected=manualLeft=view.scrollLeft;originX=target;edges()
  }
  else if(phase==='ride'){
   const ratio=clamp(time/line.duration);
   line=next;time=ratio*line.duration;
   const point=ride(ratio,line);camera(point.camera);draw(point.x,point.emerge)
  }else if(phase==='hold'){line=next;camera(0);draw(line.stop)}
  else if(phase==='return'){line=next;returnView()}
  else reset()
 });
 reset();resize.observe(view);resize.observe(rail);
 const observer=new IntersectionObserver(([item])=>{
  visible=item.isIntersecting&&item.intersectionRatio>=.32;
  if(visible)wake();
  else{
   freeze();
   if(!item.isIntersecting&&!held&&!drag&&!touch&&phase!=='ready'&&!calm.matches)reset()
  }
 },{threshold:[0,.32]});
 observer.observe(view);
 const modal=new MutationObserver(()=>{
  if(dialog.open)freeze();
  else{
   if(phase==='manual'){hovering=view.matches(':hover')&&matchMedia('(hover:hover)').matches;interrupt()}
   wake()
  }
 });
 if(dialog)modal.observe(dialog,{attributes:true,attributeFilter:['open']});
 on(document,'visibilitychange',()=>document.hidden?freeze():wake());
 on(calm,'change',reset);
 on(view,'scroll',()=>{
  edges();
  if(Math.abs(view.scrollLeft-expected)>.1){
   userScroll()
  }
 },{passive:true});
 on(view,'pointerenter',e=>{
  if(e.pointerType==='mouse'&&visible&&activeAt(e)&&(e.movementX||e.movementY)){
   hovering=true;interrupt()
  }
 });
 on(view,'pointerleave',e=>{
  if(e.pointerType==='mouse'&&hovering){hovering=false;if(phase==='manual')interrupt()}
 });
 on(view,'wheel',e=>{
  if(e.ctrlKey||!activeAt(e)||drag)return;
  // Wheel down travels to newer work. Native horizontal gestures keep their direction.
  const pixels=e.deltaMode===1?22:e.deltaMode===2?line.screen:1;
  const dx=(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.shiftKey?e.deltaY:-e.deltaY)*pixels;
  if(!dx||!line.max)return;
  const next=Math.max(0,Math.min(line.max,(scrollFrame?wheelGoal:view.scrollLeft)+dx));
  if(next===view.scrollLeft&&!scrollFrame)return;
  e.preventDefault();interrupt();wheelGoal=next;
  if(calm.matches){camera(next);return}
  if(!scrollFrame){wheelTime=performance.now();scrollFrame=requestAnimationFrame(glide)}
 },{passive:false});
 on(view,'pointerdown',e=>{
  if(!e.isPrimary||e.button!==0||!activeAt(e))return;
  stopWheel();
  dragged=false;
  if(e.pointerType==='touch'){
   touch={id:e.pointerId,x:e.clientX,y:e.clientY};return
  }
  interrupt();
  drag={id:e.pointerId,start:e.clientX,left:view.scrollLeft}
 });
 on(view,'pointermove',e=>{
  if(e.pointerType==='touch'){
   if(touch?.id===e.pointerId){
    const x=Math.abs(touch.x-e.clientX),y=Math.abs(touch.y-e.clientY);
    if(x>5&&x>y){touch.panning=true;interrupt()}
   }
   return
  }
  if(!drag){
   if(e.pointerType==='mouse'){const inside=activeAt(e);if(inside||hovering){hovering=inside;interrupt()}}
   return
  }
  if(e.pointerId!==drag.id)return;
  interrupt();
  const delta=e.clientX-drag.start;
  if(!dragged&&Math.abs(delta)>5){
   dragged=true;view.setPointerCapture(e.pointerId);view.classList.add('dragging')
  }
  if(dragged){e.preventDefault();view.scrollLeft=drag.left-delta;edges();userScroll()}
 });
 function release(e){
  if(touch?.id===e.pointerId){
   const wasPanning=touch.panning;touch=null;
   if(wasPanning)interrupt();else wake();
   return
  }
  if(!drag||drag.id!==e.pointerId)return;
  hovering=view.matches(':hover');drag=null;view.classList.remove('dragging');interrupt()
 }
 on(window,'pointerup',release);on(window,'pointercancel',release);
 on(view,'lostpointercapture',release);
 on(view,'dragstart',e=>e.preventDefault());
 on(view,'click',e=>{
  if(dragged&&e.detail){e.preventDefault();e.stopImmediatePropagation();dragged=false;return}
  interrupt()
 },{capture:true});
 on(view,'focusin',e=>{if(e.target.matches(':focus-visible'))interrupt()});
 on(view,'keydown',e=>{
  if(e.altKey||e.metaKey||e.ctrlKey)return;
  if(e.key===' '){
   if(!calm.matches){e.preventDefault();held=!held;interrupt();if(!held){delay=0;hovering=false}}
   return
  }
  stopWheel();const keys=['ArrowLeft','ArrowRight','Home','End'];
  if(!keys.includes(e.key))return;
  e.preventDefault();interrupt();
  const i=stations.indexOf(document.activeElement);
  const near=stations.reduce((a,b)=>Math.abs(a.offsetLeft+a.offsetWidth/2-view.scrollLeft-line.screen/2)<Math.abs(b.offsetLeft+b.offsetWidth/2-view.scrollLeft-line.screen/2)?a:b);
  const from=i<0?stations.indexOf(near):i;
  const j=e.key==='Home'?0:e.key==='End'?stations.length-1:from+(e.key==='ArrowLeft'?-1:1);
  const target=stations[Math.max(0,Math.min(j,stations.length-1))];
  target.focus({preventScroll:true});
  view.scrollTo({left:target.offsetLeft+target.offsetWidth/2-line.screen/2,behavior:calm.matches?'instant':'smooth'})
 });
 signal.addEventListener('abort',()=>{freeze();resize.disconnect();observer.disconnect();modal.disconnect()},{once:true})
}
