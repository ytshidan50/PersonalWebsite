// Local examples are illustrative. No input leaves the page when a
// demo is used. Discussions use the same editable two-field contact form.
export function discussion(text,oldTopic,topic){
 const original=text;
 const prefix=name=>'Hi Shidan, I’d like to discuss '+name+'.\n\n';
 if(oldTopic&&text.startsWith(prefix(oldTopic)))text=text.slice(prefix(oldTopic).length);
 const next=prefix(topic);
 if(text.length+next.length>3000)return original;
 if(text.startsWith(next))return text;
 return next+text
}
export function pumpState(level,running){
 return level<=25||level<90&&running
}
export function mountWorks(signal){
 const listen=(el,name,handler)=>el.addEventListener(name,handler,{signal});
 const main=document.querySelector('body>main');
 const form=document.getElementById('compose');
 const library=main.querySelector('#works'),menu=library.querySelector('.file-menu');
 const files=[...library.querySelectorAll('[data-file]')];
 const pages=files.map(a=>main.querySelector('#'+CSS.escape(a.dataset.file)));
 const counter=library.querySelector('.page-turn b'),modes=library.querySelector('.page-modes');
 if(!files.length)return;
 // Retire the server-rendered first project when loading a different file directly.
 let current=pages.findIndex(page=>!page.hidden),mode='preview';
 function openMenu(open){
  menu.setAttribute('aria-expanded',String(open))
 }
 function showView(next){
  mode=next;
  for(const b of modes.children)b.setAttribute('aria-pressed',String(b.dataset.show===mode));
  for(const panel of pages[current].querySelectorAll('[data-view]'))panel.hidden=panel.dataset.view!==mode
 }
 function select(i){
  if(i<0||i>=files.length||i===current)return;
  if(current>=0){
   files[current].removeAttribute('aria-current');pages[current].hidden=true
  }
  current=i;
  const file=files[i],page=pages[i];
  page.hidden=false;file.setAttribute('aria-current','true');
  const title=file.querySelector('strong').textContent;
  menu.querySelector('span').textContent=title;
  counter.textContent=String(i+1).padStart(2,'0');
  library.querySelector('.page-turn span').setAttribute('aria-label',title);
  showView(mode)
 }
 function sync(){
  const slug=location.hash.slice(1);
  if(slug==='contact'&&current!==-1)return;
  const i=files.findIndex(f=>f.dataset.file===slug);
  select(i<0?0:i)
 }
 function choose(i){
  const wasOpen=menu.getAttribute('aria-expanded')==='true';
  openMenu(false);
  const dest=new URL(files[i].href);
  dest.search=location.search;
  if(dest.href!==location.href)history.pushState(null,'',dest);
  select(i);
  if(wasOpen)menu.focus({preventScroll:true})
 }
 listen(library,'click',e=>{
  if(e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  const file=e.target.closest('[data-file]'),step=e.target.closest('[data-step-work]'),tab=e.target.closest('[data-show]');
  if(file){e.preventDefault();choose(files.indexOf(file))}
  if(step)choose((current+Number(step.dataset.stepWork)+files.length)%files.length);
  if(tab)showView(tab.dataset.show)
 });
 listen(menu,'click',()=>openMenu(menu.getAttribute('aria-expanded')!=='true'));
 listen(document,'click',e=>{if(!e.target.closest('.work-directory'))openMenu(false)});
 listen(library,'keydown',e=>{
  if(e.key==='Escape'&&menu.getAttribute('aria-expanded')==='true'){
   openMenu(false);menu.focus();return
  }
  const file=e.target.closest('[data-file]');
  if(!file||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
  const i=files.indexOf(file);
  const index={ArrowDown:(i+1)%files.length,ArrowUp:(i+files.length-1)%files.length,Home:0,End:files.length-1}[e.key];
  if(index!==undefined){
   e.preventDefault();files[index].focus();
   if(menu.getAttribute('aria-expanded')!=='true')choose(index)
  }
 });
 listen(window,'hashchange',sync);
 sync();
 for(const link of main.querySelectorAll('[data-discuss]')){
  listen(link,'click',event=>{
   if(event.button||event.ctrlKey||event.shiftKey||event.metaKey||event.altKey)return;
   const {message,email}=form.elements;
   if(message.readOnly)return;
   const topic=link.dataset.discuss;
   message.value=discussion(message.value,message.dataset.topic,topic);
   message.dataset.topic=topic;
   message.dispatchEvent(new Event('input',{bubbles:true}));
   message.setSelectionRange(message.value.length,message.value.length);
   (email.value?message:email).focus({preventScroll:true})
  })
 }
 for(const demo of main.querySelectorAll('.work-demo')){
  const type=demo.dataset.demo,buttons=[...demo.querySelectorAll('button')];
  const out=demo.querySelector('output'),labels=JSON.parse(out.dataset.labels);
  const slider=demo.querySelector('input');
  if(slider){
   let running=true;
   const level=()=>{
    const value=slider.valueAsNumber;
    running=pumpState(value,running);
    demo.style.setProperty('--depth-ratio',value/100);
    demo.classList.toggle('stopped',!running);
    out.value=value+'% full · '+(running?'Pump running':'Pump off');
    slider.setAttribute('aria-valuetext',out.value)
   };
   level();listen(slider,'input',level)
  }
  let shift=0;
  buttons.forEach((button,i)=>listen(button,'click',()=>{
   if(type==='lights'){
    button.setAttribute('aria-pressed',button.getAttribute('aria-pressed')==='false');
    const [house,garden]=buttons.map(b=>b.getAttribute('aria-pressed')==='true');
    demo.classList.toggle('house-off',!house);demo.classList.toggle('garden-on',garden);
    out.value='House '+(house?'on':'off')+' · Garden '+(garden?'on':'off');
    return
   }
   if(type==='store'&&i===2){
    shift=(shift+1)%3;
    demo.querySelectorAll('.product').forEach((product,j)=>{
     product.style.transform='translateX('+(((j+3-shift)%3-j)*130)+'px)'
    })
   }else{
    demo.dataset.selected=i;
    buttons.forEach(b=>{
     if(b.hasAttribute('aria-pressed'))b.setAttribute('aria-pressed',String(button===b))
    })
   }
   out.value=type==='store'?(demo.dataset.selected==='0'?'Forest':'Coral')+' · '+['T-shirt','Bag','Cap'][shift]+' first':labels[i]
  }))
 }
 return sync
}
