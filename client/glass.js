// One shared surface for the colour wash, live glass and avatar lighting.
import {installLenses} from './lens.js';
const root=document.documentElement;
const field=document.getElementById('field');
const baseCtx=field.getContext('2d',{alpha:false});
const still=matchMedia('(prefers-reduced-motion: reduce)');
const fine=matchMedia('(pointer:fine)');
const nativeScroll=CSS.supports('animation-timeline','scroll(root)');
const clamp=(v,lo=0,hi=1)=>Math.min(hi,Math.max(lo,v));
const rgb=s=>s.match(/[0-9a-f]{2}/ig).map(x=>parseInt(x,16));
const mix=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*t));
let px=0,py=0,focusX=0,focusY=0,moving=false,previous=-Infinity;
installLenses();

// Preserve the current scroll and pointer position in the outgoing page.
export function captureScene(){
 const shot=document.createElement('canvas');
 shot.width=field.width;shot.height=field.height;
 const g=shot.getContext('2d'),r=field.getBoundingClientRect();
 g.scale(shot.width/field.clientWidth,shot.height/field.clientHeight);
 g.drawImage(field,r.left,r.top,r.width,r.height);
 return shot
}

// Both canvases use the same normalized colours. Only the small CPU
// sampler is read back. The screen surface stays available for compositing.
const light=document.createElement('canvas');
light.width=48;light.height=32;
const lightCtx=light.getContext('2d',{alpha:false,willReadFrequently:true});
let data,sx,sy,paletteKey='';
function drawWash(g,w,h,mobile){
 const css=getComputedStyle(root),bg=rgb(css.getPropertyValue('--bg')),leaf=rgb(css.getPropertyValue('--leaf'));
 const accent=rgb(css.getPropertyValue('--accent')),coral=rgb(css.getPropertyValue('--coral'));
 const dark=root.dataset.theme==='dark',lime=root.dataset.palette==='lime';
 g.fillStyle=css.getPropertyValue('--bg');g.fillRect(0,0,w,h);
 const tint=(c,a)=>'rgba('+c.join(',')+','+a+')';
 const foliage=dark?mix(leaf,accent,.24):mix(leaf,bg,.19);
 function pool(x,y,rx,ry,color,amount){
  g.save();g.translate(x*w,y*h);g.scale(rx*w,ry*h);
  const gradient=g.createRadialGradient(0,0,0,0,0,1);
  gradient.addColorStop(0,tint(color,amount));
  gradient.addColorStop(.52,tint(color,amount*.42));
  gradient.addColorStop(1,tint(color,0));
  g.fillStyle=gradient;g.fillRect(-1,-1,2,2);g.restore()
 }
 // Broad pools of light are part of the scene itself. They continue
 // uninterrupted underneath all panes and are also used by the avatar.
 pool(.79,mobile?.42:.32,mobile?.7:.43,.59,foliage,lime?.25:dark?.61:.39);
 pool(.15,.85,.44,.52,foliage,lime?.14:dark?.51:.29);
 pool(.93,.78,mobile?.57:.32,.42,coral,lime?.055:dark?.14:.19);
 // Local colour changes give curved edges something to reflect.
 pool(.31,.28,.275,.34,accent,lime?.055:dark?.115:.099);
 pool(.63,.7,.255,.26,foliage,lime?.11:dark?.43:.26);
 pool(.76,.31,.21,.24,accent,lime?.07:dark?.105:.094);
}
function sheets(){
 const width=Math.max(1,root.clientWidth),height=Math.max(1,innerHeight),mobile=width<800;
 const ratio=Math.min(devicePixelRatio||1,1.6,1350/width,1120/height);
 const w=Math.max(1,Math.round(width*ratio)),h=Math.max(1,Math.round(height*ratio));
 const key=[root.dataset.theme,root.dataset.palette,mobile].join(':');
 if(key!==paletteKey||field.width!==w||field.height!==h){
  if(field.width!==w)field.width=w;
  if(field.height!==h)field.height=h;
  drawWash(baseCtx,w,h,mobile)
 }
 if(key!==paletteKey){
  drawWash(lightCtx,48,32,mobile);
  data=lightCtx.getImageData(0,0,48,32).data;
  paletteKey=key
 }
 sx=48/width;sy=32/height;
 if(!nativeScroll)updateDepth();
 if(still.matches){moving=false;focusX=focusY=px=py=0;field.style.removeProperty('translate')}
}
// On older browsers the fallback reads page height on resize only.
let distance=1,scheduled=0;
function applyDepth(){
 scheduled=0;
 const progress=still.matches?0:clamp(scrollY/distance);
 field.style.setProperty('--travel',(-14*progress).toFixed(3)+'vh')
}
function updateDepth(){distance=Math.max(1,document.documentElement.scrollHeight-innerHeight);applyDepth()}
if(!nativeScroll){
 new ResizeObserver(updateDepth).observe(document.body);
 window.addEventListener('scroll',()=>{if(!scheduled&&!still.matches)scheduled=requestAnimationFrame(applyDepth)},{passive:true})
}
function sample(x,y){
 const i=4*(clamp(Math.floor(y*sy),0,31)*48+clamp(Math.floor(x*sx),0,47));
 return [data[i],data[i+1],data[i+2]]
}
export function illumination(rect){
 const mid=rect.left+rect.width*.5;
 return {left:sample(mid-rect.width*.41,rect.top+rect.height*.76),right:sample(mid+rect.width*.41,rect.top+rect.height*.27),sky:sample(mid,rect.top+rect.height*.1),px,py}
}
// The existing avatar clock only needs to move the background while the
// pointer is in motion. No canvas paint or DOM measurements during idle.
export function optics(t){
 if(!moving||t-previous<1000/30-1)return;
 previous=t;
 px+=(focusX-px)*.18;py+=(focusY-py)*.18;
 if(Math.abs(px-focusX)+Math.abs(py-focusY)<=.002){px=focusX;py=focusY;moving=false}
 field.style.translate=(-px*18).toFixed(2)+'px '+(-py*18).toFixed(2)+'px'
}
const watcher=new IntersectionObserver(entries=>{
 for(const e of entries)if(e.isIntersecting){
   e.target.classList.add('revealed');watcher.unobserve(e.target);
 }
},{threshold:.08});
export function refreshGlass(){
 watcher.disconnect();
 for(const c of document.querySelector('main').querySelectorAll('section.content')){
   if(!still.matches){c.classList.add('reveal');watcher.observe(c)}
 }
}
let tilt=null,tiltFrame=0;
function updateTilt(){
 tiltFrame=0;
 if(!tilt||!tilt.el.isConnected||still.matches)return;
 const {el,x,y}=tilt,r=el.getBoundingClientRect();
 if(!r.width||!r.height)return;
 const dx=(x-r.left)/r.width-.5,dy=(y-r.top)/r.height-.5;
 el.style.setProperty('--a',(-dy*7)+'deg');el.style.setProperty('--b',(dx*7)+'deg')
}
document.addEventListener('pointermove',e=>{
 if(still.matches||!fine.matches||e.buttons)return;
 focusX=e.clientX/innerWidth*2-1;focusY=e.clientY/innerHeight*2-1;moving=true;
 const el=e.target.closest('.tile,.btn,.browser');
 if(!el)return;
 tilt={el,x:e.clientX,y:e.clientY};
 if(!tiltFrame)tiltFrame=requestAnimationFrame(updateTilt)
},{passive:true});
document.addEventListener('pointerout',e=>{
 const el=e.target.closest?.('.tile,.btn,.browser');
 if(!el||el.contains(e.relatedTarget))return;
 if(tilt?.el===el)tilt=null;
 el.style.removeProperty('--a');el.style.removeProperty('--b')
});
let pending=0;
function rebuild(){
 if(!pending)pending=requestAnimationFrame(()=>{pending=0;sheets()})
}
window.addEventListener('resize',rebuild);
still.addEventListener('change',rebuild);
new MutationObserver(rebuild).observe(root,{attributes:true,attributeFilter:['data-theme','data-palette']});
sheets();refreshGlass();
