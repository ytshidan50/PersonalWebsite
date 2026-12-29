import {bindAttachments} from './attachments.js';
import {mountSkills} from './skills.js';
export function mountGallery(signal,low){
 const $=s=>document.querySelector('main '+s);
 const on=(el,type,handler,options={})=>el?.addEventListener(type,handler,{...options,signal});
 mountSkills(signal,low);
 const stories=[...document.querySelectorAll('main .story')];
 // Closing a previous card above the tapped one would pull it out from
 // under the visitor's finger. Keep stacked disclosures independent.
 const sideBySide=matchMedia('(min-width:800px)');
 let lastStory=stories.find(s=>s.dataset.open==='true');
 function setStory(story,open){
  story.dataset.open=String(open);
  story.querySelector('.story-toggle').setAttribute('aria-expanded',String(open));
  story.querySelector('.story-more').inert=!open
 }
 function openStory(story,open=true){
  if(open){
   lastStory=story;
   if(sideBySide.matches)for(const other of stories)if(other!==story)setStory(other,false)
  }
  setStory(story,open)
 }
 for(const story of stories){
  on(story.querySelector('.story-toggle'),'click',()=>openStory(story,story.dataset.open!=='true'));
  on(story,'show-story',()=>openStory(story));
  if(location.hash==='#'+story.id)openStory(story)
 }
 on(sideBySide,'change',()=>{
  if(sideBySide.matches&&lastStory?.dataset.open==='true')openStory(lastStory)
 });
 const deck=$('.print-grid'),surface=deck.parentElement,items=[...deck.querySelectorAll('.print-slot')];
 const dialog=$('#award');
 let index=-1,active=null,inside=false,hover,focused,timer,panning,touching=false;
 function highlight(next,manual=false){
  if(active!==next)active?.classList.remove('peek','lift');
  active=next;
  deck.classList.toggle('browsing',!!active&&manual);
  if(!next)return;
  index=items.indexOf(next);
  next.classList.toggle('peek',!manual);next.classList.toggle('lift',manual)
 }
 const inView=new Set();
 for(const img of deck.querySelectorAll('.print-scan')){
  const ready=()=>img.closest('.print-slot').classList.toggle('scanned',img.naturalWidth>0);
  on(img,'load',ready);on(img,'error',ready);if(img.complete)ready()
 }
 function nextVisible(){
  for(let step=1;step<=items.length;step++){
   const candidate=items[(index+step)%items.length];
   if(inView.has(candidate))return candidate
  }
 }
 function cycle(){
  clearTimeout(timer);
  if(!inside||document.hidden||dialog.open||document.querySelector('dialog[open]')||touching){
   highlight(null);return
  }
  if(hover||focused){highlight(hover||focused,true);return}
  if(active?.classList.contains('lift')||low.matches)highlight(null);
  if(low.matches||!items.length)return;
  if(!active||!inView.has(active))highlight(nextVisible());
  timer=setTimeout(()=>{highlight(nextVisible());cycle()},2900)
 }
 const watcher=new IntersectionObserver(entries=>{
  for(const entry of entries){
   if(entry.isIntersecting&&entry.intersectionRatio>=.35)inView.add(entry.target);
   else inView.delete(entry.target)
  }
  inside=inView.size>0;
  if(!inside){hover=null;index=-1}
  cycle()
 },{threshold:[0,.35]});
 items.forEach(item=>watcher.observe(item));
 const modalWatch=new MutationObserver(cycle);
 for(const el of document.querySelectorAll('dialog'))modalWatch.observe(el,{attributes:true,attributeFilter:['open']});
 signal.addEventListener('abort',()=>{
  clearTimeout(timer);clearTimeout(panning);watcher.disconnect();modalWatch.disconnect();
  if(dialog.open)dialog.close()
 },{once:true});
 for(const item of items){
  on(item,'pointerenter',e=>{if(e.pointerType==='mouse'){hover=item;cycle()}});
  on(item,'pointerleave',()=>{if(hover===item){hover=null;cycle()}});
  on(item,'focus',()=>{if(item.matches(':focus-visible')){focused=item;cycle()}});
  on(item,'blur',()=>{if(focused===item){focused=null;cycle()}});
 }
 on(surface,'pointerdown',e=>{if(e.pointerType==='touch'){touching=true;cycle()}});
 function release(){
  clearTimeout(panning);
  panning=setTimeout(()=>{touching=false;cycle()},700)
 }
 on(surface,'pointerup',()=>{if(touching)release()});on(surface,'pointercancel',release);
 on(surface,'wheel',e=>{if(e.deltaX||e.shiftKey){touching=true;cycle();release()}},{passive:true});
 on(document,'visibilitychange',cycle);on(low,'change',cycle);

 function inspect(trigger){
  const id=trigger.dataset.cert,template=$('#award-'+id);
  if(!template)return;
  const rect=trigger.getBoundingClientRect();
  hover=focused=null;
  dialog.replaceChildren(template.content.cloneNode(true));
  const art=dialog.querySelector('.cert-visual'),original=items.find(item=>item.dataset.cert===id);
  const pages=[...art.querySelectorAll('img')],prev=dialog.querySelector('[data-page="-1"]'),next=dialog.querySelector('[data-page="1"]');
  let page=0;
  function draw(){
   if(!pages.length){
    art.append(original.querySelector('.credential').cloneNode(true));
    return
   }
   pages.forEach((p,i)=>p.hidden=i!==page);
   if(prev){
    const count=dialog.querySelector('.page-controls');
    count.hidden=pages.length<2;
    prev.disabled=page===0;next.disabled=page>=pages.length-1;
    count.querySelector('span').textContent=(page+1)+' / '+pages.length
   }
  }
  function go(delta){
   if(page+delta<0||page+delta>=pages.length)return;
   page+=delta;draw()
  }
  for(const image of pages.slice())image.onerror=()=>{
   if(!art.isConnected)return;
   const i=pages.indexOf(image);if(i===-1)return;
   pages.splice(i,1);image.remove();
   if(i<page)page--;
   page=Math.max(0,Math.min(page,pages.length-1));
   if(!pages.length&&prev)prev.parentElement.hidden=true;
   draw()
  };
  draw();
  if(prev){prev.onclick=()=>go(-1);next.onclick=()=>go(1)}
  dialog.onkeydown=e=>{
   if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();go(e.key==='ArrowRight'?1:-1)}
  };
  dialog.querySelector('.close-award').onclick=()=>dialog.close();
  const link=dialog.querySelector('[data-item]');
  if(link)link.onclick=e=>{
   if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
   e.preventDefault();dialog.close();
   const original=document.querySelector('main [data-item="'+link.dataset.item+'"]');
   original?.click()
  };
  dialog.showModal();bindAttachments(dialog,low);dialog.scrollTop=0;
  const target=dialog.getBoundingClientRect();
  if(!low.matches)dialog.animate([
   {transform:'translate('+(rect.left+rect.width/2-target.left-target.width/2)+'px,'+(rect.top+rect.height/2-target.top-target.height/2)+'px) scale(.46)',opacity:.12},
   {transform:'none',opacity:1}
  ],{duration:390,easing:'cubic-bezier(.2,.75,.21,1)'})
 }
 on(dialog,'click',e=>{if(e.target===dialog)dialog.close()});
 on(dialog,'close',()=>{dialog.replaceChildren();cycle()});
 on(document,'click',e=>{
  const item=e.target.closest('[data-cert]');if(item&&!dialog.open)inspect(item)
 });
 // Rotate about the centre so the corner under the pointer moves away from the viewer.
 let current,raf=0;
 function clear(){
  cancelAnimationFrame(raf);
  if(current)for(const v of ['--rx','--ry','--weight-x','--weight-y'])current.style.removeProperty(v);
  current=null
 }
 function press(e){
  const panel=e.target.closest('.cert-visual');
  if(!panel||low.matches){if(current)clear();return}
  const face=panel;
  if(current!==face)clear();
  current=face;
  const {clientX,clientY}=e;
  cancelAnimationFrame(raf);
  raf=requestAnimationFrame(()=>{
   const rect=panel.getBoundingClientRect();
   const dx=Math.max(-1,Math.min(1,(clientX-rect.left)/rect.width*2-1));
   const dy=Math.max(-1,Math.min(1,(clientY-rect.top)/rect.height*2-1));
   const degrees=6;
   face.style.setProperty('--rx',-dy*degrees+'deg');face.style.setProperty('--ry',dx*degrees+'deg');
   face.style.setProperty('--weight-x',50+dx*50+'%');face.style.setProperty('--weight-y',50+dy*50+'%')
  })
 }
 on(document,'pointermove',press,{passive:true});on(document,'pointerdown',press,{passive:true});
 on(document,'pointerup',e=>{if(e.pointerType!=='mouse')clear()});
 on(document,'pointercancel',clear);on(document.documentElement,'pointerleave',clear);
 signal.addEventListener('abort',clear,{once:true})
}
