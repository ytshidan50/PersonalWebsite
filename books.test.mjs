// Exercise the shelf's actual input handlers with a narrow three-book layout.
import assert from 'node:assert/strict';
import {mountBooks} from './client/books.js';

export function checkBookInput(){
 const screen=new EventTarget(),dialog={open:false},reduced=Object.assign(new EventTarget(),{matches:true});
 const lifecycle=new AbortController();
 const prior=new Map();
 function use(key,value){prior.set(key,Object.getOwnPropertyDescriptor(globalThis,key));globalThis[key]=value}
 const observer=class {
  constructor(callback){this.notify=callback}
  observe(element){if(element===screen)this.notify([{isIntersecting:true,intersectionRatio:1}])}
  disconnect(){}
 };
 use('document',new EventTarget());use('IntersectionObserver',observer);use('MutationObserver',observer);
 use('cancelAnimationFrame',()=>{});
 Object.assign(screen,{
  classList:{add(){},remove(){}},clientWidth:375,scrollWidth:835,scrollLeft:0,
  getBoundingClientRect:()=>({left:0,right:375,width:375})
 });
 const books=[0,1,2].map(i=>Object.assign(new EventTarget(),{
  dataset:{},offsetWidth:202,classList:{add(){},remove(){}},setPointerCapture(){},
  closest(){return this},
  getBoundingClientRect(){const left=86.5+230*i-screen.scrollLeft;return {left,right:left+202}}
 }));
 const preview=()=>books.findIndex(book=>book.dataset.peek==='true');
 function input(type,book,x=180,device='touch',detail=1){
  const event=Object.assign(new Event(type,{cancelable:true}),{detail,isPrimary:true,pointerId:4,pointerType:device,button:0,clientX:x,clientY:160});
  Object.defineProperty(event,'target',{value:books[book]});
  return screen.dispatchEvent(event)
 }
 function tap(book,device='touch'){
  input('pointerdown',book,180,device);assert.equal(preview(),book);
  input('pointerup',book,180,device);
  return input('click',book,180,device)
 }
 try{
  mountBooks({parentElement:screen,querySelectorAll:()=>books},dialog,reduced,lifecycle.signal);
  assert.equal(tap(0),false,'first tap should only preview');
  assert.equal(tap(0),true,'second tap should follow the book link');
  assert.equal(tap(1),false,'changing books should preview the new selection');
  input('pointerdown',1,290);input('pointermove',1,72);
  assert.equal(preview(),1,'keep the pressed book open during drag');
  input('pointerup',1,72);
  assert.equal(input('click',1),false,'suppress the click from a swipe');
  assert.equal(preview(),2);assert.equal(screen.scrollLeft,460);
  assert.equal(tap(2),true,'the newly centered volume can now be opened');
  input('pointerdown',2);input('pointercancel',2);
  assert.equal(input('click',2),false);
  assert.equal(input('click',2,0,'',0),true,'keyboard activation is independent of a touch gesture');
  assert.equal(tap(1,'mouse'),true,'mouse clicks should open details directly');
  assert.equal(tap(0,'pen'),false);assert.equal(tap(0,'pen'),true)
 }finally{
  lifecycle.abort();
  for(const [key,descriptor] of prior){
   if(descriptor)Object.defineProperty(globalThis,key,descriptor);
   else delete globalThis[key]
  }
 }
}
