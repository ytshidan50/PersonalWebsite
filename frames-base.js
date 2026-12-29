import {renderSize} from './resolution.js';
import {heroClips} from './idle.js';
// Non-WebGL clients use a frame atlas rendered from the same GLB.
export async function init(canvas){
 const compactOnly=document.body.classList.contains('detail');
 const ctx=canvas.getContext('2d'),cache=new Map(),portrait=new Image();
 portrait.src='./assets/rest.webp';await portrait.decode();
 function prepareHero(clip){
   const next='Hero'+clip;
   // Only retain one full portrait sheet on memory-constrained devices.
   for(const key of cache.keys())if(key.startsWith('Hero')&&key!==next)cache.delete(key);
   load(next).decode().catch(()=>{})
 }
 function load(key){
   if(!cache.has(key)){
     const img=new Image();img.src='./assets/'+key+'.webp';cache.set(key,img);
     if(cache.size>6){const k=[...cache.keys()].find(s=>s!=='ArrivalWave'&&s!=='CoverEars'&&s!=='Nod');cache.delete(k)}
   }
   return cache.get(key);
 }
 if(compactOnly)await load('Nod').decode();
 else await Promise.allSettled([load('ArrivalWave').decode(),load('Nod').decode()]);
 let last='';
 function resize(w,h,small){
  const [width,height]=renderSize(w,h,devicePixelRatio);
  if(canvas.width!==width||canvas.height!==height){
   canvas.width=width;canvas.height=height;
   ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high'
  }
  last='';
 }
 function draw({clip,phase,small,grip}){
   let name=clip,pos=phase;
   if(!small&&heroClips.includes(clip))name='Hero'+clip;
   if(clip==='FarewellWave')name='ArrivalWave';
   if(clip==='Recover'){name='CoverEars';pos=1-phase}
   if(clip==='ReleaseHandshake'){name='OfferHandshake';pos=1-phase}
   if(small&&name==='CoverEars')name='MiniCoverEars';
   if(small&&name==='Idle'){name='Nod';pos=0}
   let im=name==='Idle'?portrait:load(name);
   if(!im.naturalWidth){if(small){im=load('Nod');name='Nod'}else{im=portrait;name='Idle'}pos=0}
   const cols=im===portrait?1:name==='ArrivalWave'?6:4;
   const idx=cols===1?0:Math.round(pos*(cols===6?28:12));
   const stamp=name+':'+idx+':'+!!grip+small;
   const w=canvas.width,h=canvas.height;
   const hit=[.5-.109*h/w,.555-(grip?(phase-.5)*.19:0)];
   if(!im.naturalWidth||stamp===last)return hit;
   last=stamp;ctx.clearRect(0,0,w,h);
   const sw=im.naturalWidth/cols,sh=im.naturalHeight/(cols===6?5:cols);
   const dh=cols===6?h*(1.395/1.343):h;
   const dw=dh*sw/sh;
   const dx=(w-dw)*.5-(cols===6?dw*.067:0),dy=cols===6?-h*.0056:0;
   ctx.drawImage(im,(idx%cols)*sw,Math.floor(idx/cols)*sh,sw,sh,dx,dy,dw,dh);
   if(grip){
     ctx.save();ctx.translate(hit[0]*w,hit[1]*h);ctx.rotate(-.5);
     ctx.fillStyle=grip.tint;ctx.beginPath();ctx.roundRect(-.028*h,-.034*h,.063*h,.22*h,.025*h);ctx.fill();
     ctx.fillStyle='#28312c';ctx.fillRect(-.031*h,.1*h,.074*h,.5*h);ctx.restore();
   }
   return hit;
 }
 return {draw,resize,kind:'frames'};
}
