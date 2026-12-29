// Open the visible volumes in order, then bring the next part of the shelf into view.
export function mountBooks(shelf,dialog,reduced,signal){
 const books=[...shelf.querySelectorAll('.book')],view=shelf.parentElement;
 if(!books.length)return;
 let timer,frame,hover,focus,active,last=-1,inView=false,moving=false,expected=view.scrollLeft;
 let press=null,blocked=false,pinned=null;
 const on=(target,type,cb,opts={})=>target.addEventListener(type,cb,{signal,...opts});
 const allowed=()=>inView&&!document.hidden&&!dialog.open&&!signal.aborted;
 function close(){
  pinned=null;
  if(!active)return;
  active.classList.remove('peeking');delete active.dataset.peek;active=null
 }
 function show(book){
  if(active===book)return;
  close();active=book;last=books.indexOf(book);
  active.classList.add('peeking');active.dataset.peek='true'
 }
 function cancel(){
  clearTimeout(timer);cancelAnimationFrame(frame);moving=false
 }
 function schedule(ms=2700){
  cancel();
  if(press)return;
  if(!allowed()){close();return}
  if(focus||hover){show(focus||hover);return}
  if(!reduced.matches)timer=setTimeout(next,ms)
 }
 function go(book,manualPreview=false){
  const v=view.getBoundingClientRect(),r=book.getBoundingClientRect();
  const max=view.scrollWidth-view.clientWidth,start=view.scrollLeft;
  const visible=r.left>=v.left+2&&r.right<=v.right-2;
  const center=manualPreview&&max>0&&v.width<book.offsetWidth*2;
  const centeredLeft=Math.max(0,Math.min(max,start+(r.left+r.right-v.left-v.right)/2));
  const end=book===books[0]?0:visible&&!center?start:centeredLeft;
  const finish=()=>{moving=false;show(book);schedule(manualPreview?5300:2700)};
  if(Math.abs(end-start)<2||reduced.matches){view.scrollLeft=end;expected=view.scrollLeft;finish();return}
  moving=true;
  const startTime=performance.now(),duration=manualPreview?280:Math.min(1400,450+Math.abs(start-end)*.8);
  function pan(t){
   const f=Math.min(1,Math.max(0,(t-startTime)/duration));
   view.scrollLeft=start+(end-start)*f*f*(3-2*f);expected=view.scrollLeft;
   if(f<1){frame=requestAnimationFrame(pan);return}
   if(manualPreview)finish();else timer=setTimeout(finish,560)
  }
  frame=requestAnimationFrame(pan)
 }
 function next(){
  if(!allowed()||focus||hover||press||reduced.matches)return;
  const book=books[(last+1)%books.length];
  if(active===book){close();schedule();return}
  close();go(book)
 }
 function nearest(){
  const center=view.getBoundingClientRect().left+view.clientWidth/2;
  const distance=b=>Math.abs(b.getBoundingClientRect().left+b.offsetWidth/2-center);
  return books.reduce((a,b)=>distance(a)<distance(b)?a:b);
 }
 function manual(){
  if(press)return;
  cancel();close();
  last=books.indexOf(nearest())-1;
  schedule(3400)
 }
 const observer=new IntersectionObserver(([it])=>{
  inView=it.isIntersecting&&it.intersectionRatio>=.25;
  if(!inView)hover=null
  schedule()
 },{threshold:[0,.25]});
 observer.observe(view);
 const modal=new MutationObserver(()=>{hover=null;schedule()});
 modal.observe(dialog,{attributes:true,attributeFilter:['open']});
 for(const book of books){
  const point=e=>{
   if(e.pointerType!=='mouse'||dialog.open||hover===book||press)return;
   if(moving&&e.type==='pointerenter')return;
   hover=book;schedule()
  };
  const leave=()=>{if(hover===book){hover=null;close();schedule()}};
  on(book,'pointerenter',point);on(book,'pointermove',point);
  on(book,'pointerleave',leave);on(book,'pointercancel',leave);
  on(book,'focus',()=>{if(!press&&book.matches(':focus-visible')){focus=book;schedule()}});
  on(book,'blur',()=>{if(focus===book){focus=null;close();schedule()}});
  on(book,'keydown',e=>{if(e.code==='Space'){e.preventDefault();book.click()}})
 }
 // Pointer capture keeps the original cover open even when a finger leaves
 // the link. A tap previews it first. Only a second tap activates the link.
 on(view,'dragstart',e=>e.preventDefault());
 on(view,'pointerdown',e=>{
  if(!e.isPrimary||e.button!==0||dialog.open||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return;
  const book=e.target.closest('.book');
  const touch=e.pointerType==='touch'||e.pointerType==='pen';
  if(!book&&!touch)return;
  press={id:e.pointerId,book,touch,again:!!book&&pinned===book&&active===book,
    x:e.clientX,y:e.clientY,left:view.scrollLeft,dragged:false};
  blocked=false;hover=focus=null;cancel();
  if(book)show(book);
  (book||view).setPointerCapture(e.pointerId)
 });
 on(view,'pointermove',e=>{
  if(press?.id!==e.pointerId)return;
  const dx=press.x-e.clientX,dy=press.y-e.clientY;
  if(!press.dragged&&Math.hypot(dx,dy)<7)return;
  press.dragged=true;
  if(Math.abs(dx)>Math.abs(dy))press.horizontal=true;
  if(!press.horizontal||view.scrollWidth<=view.clientWidth)return;
  view.classList.add('dragging');
  view.scrollLeft=press.left+dx;expected=view.scrollLeft
 });
 function release(e){
  if(press?.id!==e.pointerId)return;
  const {book,touch,again,dragged,horizontal}=press;
  press=null;view.classList.remove('dragging');
  const cancelled=e.type!=='pointerup';
  blocked=cancelled||dragged||(touch&&!again);
  if(cancelled){pinned=null;schedule();return}
  if(!touch&&!dragged){hover=book;schedule();return}
  const shifted=horizontal&&view.scrollWidth>view.clientWidth;
  const selected=shifted?nearest():book;
  if(!selected){schedule();return}
  show(selected);pinned=selected;
  go(selected,true)
 }
 on(view,'pointerup',release);on(view,'pointercancel',release);on(view,'lostpointercapture',release);
 on(view,'click',e=>{
  if((!e.detail&&!e.pointerType)||e.metaKey||e.altKey||e.ctrlKey||e.shiftKey)return;
  if(blocked){e.preventDefault();e.stopPropagation()}
  blocked=false
 },{capture:true});
 on(view,'wheel',e=>{if(e.deltaX||e.shiftKey){hover=null;manual()}},{passive:true});
 on(view,'scroll',()=>{
  if(Math.abs(expected-view.scrollLeft)<1)return;
  expected=view.scrollLeft;if(!focus){hover=null;manual()}
 },{passive:true});
 on(document,'visibilitychange',()=>schedule());
 on(reduced,'change',()=>{close();schedule()});
 signal.addEventListener('abort',()=>{cancel();close();modal.disconnect();observer.disconnect()},{once:true})
}
