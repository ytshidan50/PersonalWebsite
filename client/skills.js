const storageKey='shidan.skillWindows.v1';
const opposite={l:'r',r:'l',t:'b',b:'t'};
const sides={t:'above',r:'right',b:'below',l:'left'};

// Each window owns a leaf in a nested layout. A split affects only the
// target pane. Removing a leaf pulls its sibling into the vacated space.
function split(groups,join,leaf,depth=0){
 if(groups.length===1)return leaf(groups[0]);
 const axis=groups[0].slot[depth];
 const first=axis==='l'||axis==='r'?'l':'t',second=opposite[first];
 const a=groups.filter(g=>g.slot[depth]===first);
 const b=groups.filter(g=>g.slot[depth]===second);
 if(a.length+b.length!==groups.length)throw new Error('Invalid window layout');
 const branch=items=>split(items,join,leaf,depth+1);
 if(!a.length||!b.length)return branch(a.length?a:b);
 return join(first,branch(a),branch(b))
}
function compact(groups){
 if(!groups.length)return groups;
 return split(groups,(side,a,b)=>{
  for(const g of a)g.slot=side+g.slot;
  for(const g of b)g.slot=opposite[side]+g.slot;
  return a.concat(b)
 },g=>{g.slot='';return [g]})
}
function defaultSlots(groups,prefix='',axis='t'){
 if(groups.length<=1){if(groups.length)groups[0].slot=prefix;return}
 const i=axis==='t'?2:1;
 defaultSlots(groups.slice(0,i),prefix+axis,'l');
 defaultSlots(groups.slice(i),prefix+opposite[axis],'t')
}

// Migrate older layouts without dropping their existing tab order.
export function restoreWindows(saved,ids){
 const remaining=new Set(ids),groups=[];
 if(Array.isArray(saved))for(const win of saved){
  if(!Array.isArray(win?.tabs))continue;
  const tabs=win.tabs.filter(id=>remaining.delete(id));
  if(tabs.length)groups.push({tabs,active:tabs.includes(win.active)?win.active:tabs[0],
   slot:win.slot,minimized:win.minimized===true})
 }
 if(!groups.length)return ids.length?[{tabs:ids.slice(),active:ids[0],slot:'',minimized:false}]:[];
 groups[0].tabs.push(...remaining);
 if(groups.every(g=>typeof g.slot==='string'&&g.slot.length<=64&&/^[lrtb]*$/.test(g.slot))){
  try{return compact(groups)}catch{/* Discard invalid splits, keeping the tabs. */}
 }
 defaultSlots(groups);
 return compact(groups)
}

// A strip drop reorders or merges. An edge drop splits the target pane.
export function moveTab(layout,id,destination,before,side){
 const groups=layout.map(g=>({...g,tabs:g.tabs.slice()}));
 const from=groups.find(g=>g.tabs.includes(id));
 if(!from||before===id)return groups;
 let to=groups[destination];
 if(!to){to=from;side='r'}
 if(side){
  if(!Object.hasOwn(opposite,side)||(from===to&&from.tabs.length===1))return groups;
  const slot=to.slot;
  to.slot=slot+opposite[side];
  to={tabs:[],slot:slot+side};groups.push(to)
 }
 const i=from.tabs.indexOf(id);
 from.tabs.splice(i,1);
 if(from.active===id)from.active=from.tabs[i]||from.tabs.at(-1);
 const j=to.tabs.indexOf(before);
 to.tabs.splice(j<0?to.tabs.length:j,0,id);
 to.active=id;to.minimized=false;
 return compact(groups.filter(g=>g.tabs.length))
}

export function mountSkills(signal,low){
 const surface=document.getElementById('skill-index');
 const tabs=new Map([...surface.querySelectorAll('[role=tab]')].map(t=>[t.dataset.field,t]));
 if(!tabs.size)return;
 const ids=[...tabs.keys()],panels=new Map(ids.map(id=>[id,document.getElementById(tabs.get(id).getAttribute('aria-controls'))]));
 // Make one empty shell without copying the entire skills catalogue.
 const original=surface.querySelector('.skill-window');
 const shell=original.cloneNode(false),strip=original.querySelector('.tab-strip');
 const bar=strip.cloneNode(false);
 for(const part of strip.children)bar.append(part.cloneNode(!part.matches('.tab-scroll')));
 shell.append(bar,original.querySelector('.skill-rows').cloneNode(false));
 let saved;
 try{saved=JSON.parse(localStorage.getItem(storageKey))}catch{}
 let groups=restoreWindows(saved,ids),windows=[],zoom,drag,menu,timer,visible=false,hover=false,reading=false,focus=false;
 const on=(el,type,fn,opts={})=>el.addEventListener(type,fn,{...opts,signal});
 const pendingRows=new Map();
 let centerFrame;
 function centerTabs(){
  centerFrame=0;
  const moves=[];
  for(const [row,{tab,behavior}] of pendingRows){
   if(!row.isConnected||!tab.offsetWidth)continue;
   moves.push([row,{left:tab.offsetLeft+(tab.offsetWidth-row.clientWidth)/2,behavior}])
  }
  pendingRows.clear();
  for(const [row,options] of moves)row.scrollTo(options)
 }
 const index=el=>windows.indexOf(el.closest('.skill-window'));
 const name=id=>tabs.get(id).textContent;
 const persist=()=>{try{localStorage.setItem(storageKey,JSON.stringify(groups))}catch{}};
 function schedule(){
  clearTimeout(timer);
  if(!visible||signal.aborted||hover||focus||menu||drag||low.matches||document.hidden||document.querySelector('dialog[open]'))return;
  timer=setTimeout(()=>{
   reading=false;
   const bounds=windows.map(w=>w.getBoundingClientRect());
   groups.forEach((g,i)=>{
    const r=bounds[i];
    if(g.minimized||g.tabs.length<2||r.bottom<0||r.top>innerHeight)return;
    select(i,g.tabs[(g.tabs.indexOf(g.active)+1)%g.tabs.length])
   });
   schedule()
  },reading?8200:3700)
 }
 function expand(panel,show){
  const more=panel.querySelector('.more-skills');
  if(more){
   panel.classList.toggle('expanded',show);
   more.setAttribute('aria-expanded',show);more.textContent=show?'Show less':'More skills'
  }
  if(!show)panel.querySelectorAll('details[open]').forEach(d=>d.open=false)
 }
 function select(i,id,instant=false){
  const g=groups[i],win=windows[i],row=win.querySelector('.tab-scroll');
  const changed=g.active!==id;
  g.active=id;
  for(const key of g.tabs){
   const tab=tabs.get(key),panel=panels.get(key),selected=key===id;
   tab.setAttribute('aria-selected',selected);tab.tabIndex=selected?0:-1;
   if(!selected&&!panel.hidden)expand(panel,false);
   panel.hidden=!selected
  }
  if(changed&&!instant&&!low.matches)panels.get(id).animate([{opacity:.1,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:300,easing:'ease-out'});
  const tab=tabs.get(id);
  pendingRows.set(row,{tab,behavior:instant||low.matches?'instant':'smooth'});
  if(!centerFrame)centerFrame=requestAnimationFrame(centerTabs)
 }
 function fit(i){
  const win=windows[i],g=groups[i];
  win.classList.toggle('maximized',zoom===g);
  win.querySelector('.skill-rows').hidden=!!g.minimized;
  const labels={close:groups.length===1?'Reset layout':'Merge into another window',min:g.minimized?'Restore':'Minimize',zoom:zoom===g?'Restore size':'Expand'};
  for(const control of win.querySelectorAll('[data-win]')){
   control.title=labels[control.dataset.win];control.setAttribute('aria-label',control.title)
  }
 }
 function arrange(){
  const pane=g=>windows[groups.indexOf(g)];
  const join=(side,a,b)=>{
   const box=document.createElement('div');
   box.className='skill-split '+(side==='l'?'across':'stack');
   box.append(a,b);return box
  };
  // Keep the saved splits intact. Only visible panes share the remaining
  // space. A minimized header takes one compact row, never a full cell.
  const parts=groups.filter(g=>g.minimized).map(pane);
  if(zoom)parts.push(pane(zoom));
  const open=groups.filter(g=>!g.minimized&&g!==zoom);
  if(open.length)parts.push(split(open,join,pane));
  surface.replaceChildren(...parts);
  groups.forEach((g,i)=>{fit(i);select(i,g.active,true)})
 }
 function render(keyboardId){
  closeMenu();
  const reusable=windows.slice();
  if(!reusable.length&&original.isConnected)reusable.push(original);
  const next=groups.map((g,i)=>reusable[i]||shell.cloneNode(true));
  groups.forEach((g,i)=>{
   const win=next[i],row=win.querySelector('.tab-scroll'),body=win.querySelector('.skill-rows');
   row.setAttribute('aria-label','Skill categories '+(i+1));
   for(const id of g.tabs){
    const tab=tabs.get(id);
    tab.title='Drag along the tabs to reorder or to a window edge to split';
    row.append(tab);body.append(panels.get(id))
   }
  });
  windows=next;
  arrange();
  if(keyboardId)tabs.get(keyboardId)?.focus({preventScroll:true});
  schedule()
 }
 function move(id,i,before,keyboard,side){
  groups=moveTab(groups,id,i,before,side);zoom=null;persist();render(keyboard&&id);
  tabs.get(id).scrollIntoView({block:'nearest',inline:'nearest',behavior:low.matches?'instant':'smooth'})
 }
 function reset(){
  groups=restoreWindows(null,ids);zoom=null;
  try{localStorage.removeItem(storageKey)}catch{}
  render()
 }
 function control(i,action){
  const g=groups[i];
  if(action==='close'){
   if(groups.length===1){reset();return}
   const to=groups[i?0:1];
   to.tabs.push(...g.tabs);to.minimized=false;groups.splice(i,1);groups=compact(groups);zoom=null;persist();render();return
  }
  if(action==='min'){g.minimized=!g.minimized;if(g===zoom)zoom=null}
  else{zoom=zoom===g?null:g;g.minimized=false}
  arrange();persist();
  const win=windows[i];
  win.querySelector('[data-win="'+action+'"]').focus({preventScroll:true});
  if(!g.minimized)win.querySelector('.tab-strip').scrollIntoView({block:'nearest',behavior:'instant'})
 }
 function closeMenu(){
  if(!menu)return;
  menu.parentElement.querySelector('.tab-options').setAttribute('aria-expanded','false');
  menu.remove();menu=null;schedule()
 }
 function options(i,trigger){
  const wasOpen=trigger.getAttribute('aria-expanded')==='true';closeMenu();if(wasOpen)return;
  const g=groups[i],id=g.active,j=g.tabs.indexOf(id);
  menu=document.createElement('div');menu.className='tab-menu glass';
  trigger.setAttribute('aria-expanded','true');
  const button=(text,fn,selected=false)=>{
   const b=document.createElement('button');b.type='button';b.textContent=text;
   if(selected)b.setAttribute('aria-current','true');
   b.onclick=e=>{e.stopPropagation();closeMenu();fn()};
   menu.append(b)
  };
  if(g.tabs.length>1)for(const [side,label] of Object.entries(sides)){
   button('Split '+label,()=>move(id,i,null,true,side))
  }
  groups.forEach((to,k)=>{if(k!==i)button('Move to '+name(to.active)+' window',()=>move(id,k))});
  if(j>0)button('Move left',()=>move(id,i,g.tabs[j-1]));
  if(j<g.tabs.length-1)button('Move right',()=>move(id,i,g.tabs[j+2]));
  button('Reset layout',reset);menu.append(document.createElement('hr'));
  for(const key of g.tabs)button(name(key),()=>activate(i,key),key===id);
  windows[i].append(menu);menu.firstChild.focus({preventScroll:true});schedule()
 }
 function activate(i,key){
  if(groups[i].minimized){groups[i].minimized=false;arrange();tabs.get(key).scrollIntoView({block:'nearest'})}
  select(i,key);persist();reading=true;schedule()
 }
 on(document,'pointerdown',e=>{if(!e.target.closest('.tab-menu,.tab-options'))closeMenu()},{capture:true});
 on(document,'keydown',e=>{
  if(e.key==='Escape'){
   if(menu){const btn=menu.parentNode.querySelector('.tab-options');closeMenu();btn.focus({preventScroll:true})}
   cancel()
  }
 });
 on(surface,'click',e=>{
  const button=e.target.closest('button');if(!button)return;
  const i=index(button);if(i<0)return;
  if(button.matches('[role=tab]'))activate(i,button.dataset.field);
  else if(button.matches('.tab-options'))options(i,button);
  else if(button.dataset.win)control(i,button.dataset.win);
  else if(button.matches('.more-skills'))expand(button.closest('[role=tabpanel]'),button.getAttribute('aria-expanded')==='false');
  reading=true;schedule()
 });
 on(surface,'keydown',e=>{
  const tab=e.target.closest('[role=tab]');if(!tab)return;
  const key=e.key,i=index(tab),g=groups[i],id=tab.dataset.field,j=g.tabs.indexOf(id);
  if(e.altKey&&key.startsWith('Arrow')){
   e.preventDefault();
   if(e.shiftKey){move(id,i,null,true,{ArrowDown:'b',ArrowUp:'t',ArrowLeft:'l',ArrowRight:'r'}[key]);return}
   if(key==='ArrowDown')move(id,i,null,true,'b');
   if(key==='ArrowUp'&&groups.length>1)move(id,i?0:1,null,true);
   if(key==='ArrowLeft'&&j)move(id,i,g.tabs[j-1],true);
   if(key==='ArrowRight'&&j<g.tabs.length-1)move(id,i,g.tabs[j+2],true);
   return
  }
  if(!['ArrowLeft','ArrowRight','End','Home'].includes(key))return;
  e.preventDefault();
  const next=g.tabs[key==='End'?g.tabs.length-1:key==='Home'?0:(g.tabs.length+j+(key==='ArrowRight'?1:-1))%g.tabs.length];
  activate(i,next);tabs.get(next).focus({preventScroll:true})
 });
 // Keep capture on the original button. Changing the touch capture target
 // midway through a gesture also fires lostpointercapture on some phones.
 let frame=0;
 on(surface,'pointerdown',e=>{
  const tab=e.target.closest('[role=tab]');
  if(!tab||e.button!==0||!e.isPrimary||drag)return;
  tab.setPointerCapture(e.pointerId);
  drag={pointer:e.pointerId,tab,id:tab.dataset.field,x:e.clientX,y:e.clientY,source:index(tab),
   touch:e.pointerType==='touch',since:e.timeStamp,scrollLeft:tab.parentElement.scrollLeft};
  schedule()
 });
 function clearMarks(){
  surface.querySelectorAll('.insert-at,.insert-end').forEach(el=>el.classList.remove('insert-at','insert-end'))
 }
 function place(x,y){
  const {ghost,preview,source,id,touch}=drag;
  drag.px=x;drag.py=y;
  // Use the nearest pane even in the gaps or just beyond the workspace.
  const bounds=windows.map(w=>w.getBoundingClientRect());
  const distances=bounds.map(r=>Math.hypot(Math.max(0,r.left-x,x-r.right),Math.max(0,r.top-y,y-r.bottom)));
  const dest=distances.indexOf(Math.min(...distances));
  const win=windows[dest],r=bounds[dest],row=win.querySelector('.tab-scroll'),rect=row.getBoundingClientRect();
  const inStrip=distances[dest]===0&&y<=rect.bottom+5;
  drag.dest=dest;drag.before=undefined;drag.side=undefined;
  drag.scrollRow=null;drag.pan=0;drag.dy=0;
  const delta=y<56?-9:y>innerHeight-56?9:0;
  if(delta){
   const region=surface.getBoundingClientRect();
   if(delta<0?region.top<56&&scrollY>0:region.bottom>innerHeight-56)drag.dy=delta
  }
  let box,mark,atEnd=false;
  const u=(x-r.left)/r.width,v=(y-r.top)/r.height;
  let hint='';
  if(inStrip){
   drag.scrollRow=row;
   if(x<rect.left+26&&row.scrollLeft>0)drag.pan=-7;
   else if(x>rect.right-26&&row.scrollLeft+row.clientWidth<row.scrollWidth-1)drag.pan=7;
   const others=[...row.children].filter(tab=>tab!==drag.tab);
   const before=others.find(tab=>{const b=tab.getBoundingClientRect();return x<b.left+b.width/2});
   drag.before=before?.dataset.field;
   mark=before||others.at(-1);atEnd=!before;
   if(dest!==source)hint='Join tabs'
  }else{
   const nearest=Math.min(u,1-u,v,1-v);
   const edge=nearest===u?'l':nearest===1-u?'r':nearest===v?'t':'b';
   // Middle of the source also detaches below. Middle of a different
   // window joins it. The top strip remains available for reordering.
   const side=nearest<.29?edge:dest===source?'b':undefined;
   const canSplit=dest!==source||groups[source].tabs.length>1;
   if(canSplit){
    drag.side=side;
    hint=side?'Place '+sides[side]:'Join tabs';
    const horizontal=side==='l'||side==='r';
    const stacked=horizontal&&r.width<620;
    const wide=horizontal&&!stacked;
    const width=wide?r.width/2:r.width,height=side&&!wide?r.height/2:r.height;
    const left=r.left+(wide&&side==='r'?width:0);
    const top=r.top+(side==='b'||stacked&&side==='r'?height:0);
    box={left:left+4,top:top+4,width:width-8,height:height-8}
   }else drag.dest=null
  }
  // Perform all layout reads above, then write once for this frame.
  if(mark!==drag.mark||atEnd!==drag.atEnd){
   drag.mark?.classList.remove('insert-at','insert-end');
   mark?.classList.add(atEnd?'insert-end':'insert-at');
   drag.mark=mark;drag.atEnd=atEnd
  }
  const label=name(id)+(hint?' · '+hint:'');
  if(label!==drag.label){ghost.textContent=label;drag.label=label}
  if(preview.hidden!==!box)preview.hidden=!box;
  if(box){
   const key=[box.left,box.top,box.width,box.height].join('/');
   if(drag.box!==key){
    preview.style.transform='translate3d('+box.left+'px,'+box.top+'px,0)';
    if(box.width!==drag.width){preview.style.width=box.width+'px';drag.width=box.width}
    if(box.height!==drag.height){preview.style.height=box.height+'px';drag.height=box.height}
    drag.box=key
   }
  }
  const half=Math.min(140,innerWidth*.47);
  const cx=Math.max(half,Math.min(innerWidth-half,x));
  const cy=Math.max(26,Math.min(innerHeight-26,y-(touch?65:33)));
  ghost.style.transform='translate3d('+cx+'px,'+cy+'px,0) translate(-50%,-50%)'
 }
 // Coalesce stylus, touch and high-frequency mouse events. Only keep
 // requesting frames while the pointer is moving or the view scrolls.
 function dragFrame(){
  frame=0;
  if(!drag?.ghost)return;
  const {px:x,py:y}=drag;
  place(x,y);
  const row=drag.scrollRow;
  if(row&&drag.pan)row.scrollLeft+=drag.pan;
  if(drag.dy)window.scrollBy({top:drag.dy,behavior:'instant'});
  if(drag.pan||drag.dy)frame=requestAnimationFrame(dragFrame)
 }
 on(window,'pointermove',e=>{
  if(!drag||e.pointerId!==drag.pointer)return;
  if(!drag.ghost){
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
   if(Math.hypot(dx,dy)<7)return;
   const row=drag.tab.parentElement;
   if(drag.touch&&row.scrollWidth>row.clientWidth&&Math.abs(dy)<18&&
      (drag.swiping||e.timeStamp-drag.since<170&&Math.abs(dx)>2*Math.abs(dy))){
    drag.swiping=true;row.scrollLeft=drag.scrollLeft-dx;return
   }
   drag.tab.classList.add('moving');
   for(const type of ['ghost','preview']){
    const mark=document.createElement('div');
    mark.className='skill-'+type;mark.setAttribute('aria-hidden','true');
    document.body.append(mark);drag[type]=mark
   }
   surface.classList.add('docking')
  }
  drag.px=e.clientX;drag.py=e.clientY;
  if(!frame)frame=requestAnimationFrame(dragFrame)
 });
 function cancel(){
  if(!drag)return;
  const action=drag;drag=null;
  cancelAnimationFrame(frame);frame=0;surface.classList.remove('docking');
  action.tab.classList.remove('moving');action.ghost?.remove();action.preview?.remove();clearMarks();
  if(action.tab.hasPointerCapture(action.pointer))action.tab.releasePointerCapture(action.pointer);
  schedule()
 }
 on(window,'pointerup',e=>{
  if(e.pointerId!==drag?.pointer)return;
  if(!drag.ghost&&!drag.swiping){cancel();return}
  // Suppress only the compatibility click that follows this pointerup.
  const swallow=click=>{if(click.detail){click.preventDefault();click.stopImmediatePropagation()}};
  surface.addEventListener('click',swallow,{once:true,capture:true,signal});
  setTimeout(()=>surface.removeEventListener('click',swallow,true),0);
  if(!drag.ghost){cancel();return}
  place(e.clientX,e.clientY);
  const {id,dest,before,side}=drag;cancel();
  if(dest!==null)move(id,dest,before,false,side)
 });
 on(window,'storage',e=>{
  if(e.key&&e.key!==storageKey)return;
  let saved;
  try{saved=JSON.parse(e.newValue)}catch{}
  cancel();groups=restoreWindows(saved,ids);zoom=null;render()
 });
 on(window,'pointercancel',e=>{if(e.pointerId===drag?.pointer)cancel()});
 on(window,'blur',cancel);
 on(surface,'lostpointercapture',e=>{if(e.target===drag?.tab&&e.pointerId===drag.pointer)cancel()});
 on(surface,'toggle',e=>{
  if(e.target.open)for(const el of e.target.closest('.skill-line').querySelectorAll('details[open]'))if(el!==e.target)el.open=false
 },{capture:true});
 on(surface,'pointerenter',e=>{if(e.pointerType==='mouse'){hover=true;schedule()}});
 on(surface,'pointerleave',e=>{if(e.pointerType==='mouse'){hover=false;reading=false;focus=surface.matches(':focus-within')&&document.activeElement.matches(':focus-visible');schedule()}});
 on(surface,'focusin',e=>{focus=e.target.matches(':focus-visible');schedule()});
 on(surface,'focusout',e=>{if(!surface.contains(e.relatedTarget)){focus=false;schedule()}});
 on(document,'visibilitychange',schedule);on(low,'change',schedule);
 on(surface,'show-skill',e=>{
  const item=surface.querySelector('[data-skill="'+e.detail+'"]');
  if(!item)return;
  const panel=item.closest('[role=tabpanel]'),id=document.getElementById(panel.getAttribute('aria-labelledby')).dataset.field;
  const i=index(item);
  if(groups[i].minimized){groups[i].minimized=false;arrange()}
  select(i,id,true);
  if(!item.getClientRects().length)expand(panel,true);
  if(item.matches('details'))item.open=true;
  item.classList.add('found');reading=true;schedule();
  setTimeout(()=>item.classList.remove('found'),3200)
 });
 render();
 const watcher=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule()});
 watcher.observe(surface);
 const dialogs=new MutationObserver(schedule);
 document.querySelectorAll('dialog').forEach(d=>dialogs.observe(d,{attributes:true,attributeFilter:['open']}));
 signal.addEventListener('abort',()=>{cancel();cancelAnimationFrame(centerFrame);pendingRows.clear();closeMenu();clearTimeout(timer);watcher.disconnect();dialogs.disconnect()},{once:true})
}
