import {bindAttachments} from './attachments.js';
import {mountGallery} from './gallery.js';
import {mountBooks} from './books.js';
import {mountRail} from './rail.js';
// Bind only the current portfolio page. Global listeners are released on route changes.
export function mountPortfolio(signal){
 const all=s=>Array.from(document.querySelectorAll(s));
 const cards=all('.folder'),shelf=document.querySelector('.shelf');
 const box=document.querySelector('#post'),reader=box.querySelector('.reader');
 const stage=document.querySelector('#stage');
 const low=matchMedia('(prefers-reduced-motion: reduce)');
 let cursor=0,visible=false,timer=null,paused=false,selected=null;
 function select(card){
  if(!card)return;cursor=cards.indexOf(card);
  for(const c of cards)c.classList.toggle('open',c===card)
 }
 function cycle(){
  clearInterval(timer);
  if(signal.aborted||!visible||document.hidden||box.open||paused||low.matches)return;
  timer=setInterval(()=>{
   const candidates=cards.filter(c=>{let r=c.getBoundingClientRect();return r.top<innerHeight&&r.bottom>0});
   if(candidates.length)select(candidates[(candidates.indexOf(cards[cursor])+1)%candidates.length])
  },2700)
 }
 function stop(c){paused=true;select(c);cycle()}
 function resume(){paused=false;cycle()}
 const observer=new IntersectionObserver(([e])=>{visible=e.isIntersecting;cycle()});
 observer.observe(document.querySelector('.folders'));
 document.addEventListener('visibilitychange',cycle,{signal});
 if(!low.matches)select(cards[0]);
 for(const c of cards){
  c.addEventListener('pointerenter',()=>stop(c));c.addEventListener('focus',()=>stop(c));
  c.addEventListener('pointerleave',resume);c.addEventListener('blur',resume)
 }
 mountRail(signal);
 mountGallery(signal,low);
 function show(link){
  const template=document.getElementById(link.dataset.item);
  if(!template)return;
  const kind=link.dataset.item.split('-')[0];selected=link;
  if(link.matches('.folder'))select(link);
  reader.replaceChildren(template.content.cloneNode(true));
  box.dataset.kind=kind==='projects'?'project':kind;
  document.title=reader.querySelector('h2').textContent+' | Shidan V';
  reader.querySelector('[data-dismiss]').onclick=goBack;
  const copy=reader.querySelector('[data-copy]');
  copy.onclick=async()=>{
    try{await navigator.clipboard.writeText(location.href);copy.querySelector('span').textContent='Link copied'}
    catch{copy.querySelector('span').textContent=location.href}
  };
  if(!box.open){
   document.documentElement.classList.add('reading');box.showModal()
  }
  // Put the real avatar above the backdrop without duplicating the renderer.
  if(stage.classList.contains('mini')){stage.inert=true;box.append(stage)}
  reader.scrollTop=0;bindAttachments(reader,low);cycle()
 }
 function close(){
  if(!box.open)return;
  if(box.contains(stage)){document.body.insertBefore(stage,document.querySelector('footer'));stage.inert=false}
  box.close();document.documentElement.classList.remove('reading');
  reader.replaceChildren();document.title='Portfolio | Shidan V';
  selected?.focus({preventScroll:true});resume()
 }
 function goBack(){
  if(history.state?.lookup)history.back();
  else{
   const id=selected?.dataset.item.split('-')[0]||'projects';
   history.replaceState(null,'','/portfolio'+location.search+'#'+id);
   close();document.getElementById(id).scrollIntoView({behavior:'instant'});selected?.scrollIntoView({behavior:'instant',block:'nearest',inline:'center'})
  }
 }
 box.addEventListener('cancel',e=>{e.preventDefault();goBack()});
 box.addEventListener('click',e=>{if(e.target===box)goBack()});
 const links=all('[data-item]');
 for(const link of links)link.addEventListener('click',e=>{
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  e.preventDefault();history.pushState({lookup:true},'',link.href);show(link)
 });
 function sync(){
  const match=location.pathname.match(/^\/portfolio\/(projects|experience|education)\/([a-z0-9-]+)\/?$/);
  const link=match&&links.find(e=>e.dataset.item===match[1]+'-'+match[2]);
  if(link)show(link);else close()
 }
 mountBooks(shelf,box,low,signal);
 signal.addEventListener('abort',()=>{close();clearInterval(timer);observer.disconnect()},{once:true});
 sync();return sync
}
