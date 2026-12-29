import {liftFrame} from './lift.js';
import './search.js';
import './contact.js';
import './cv.js';
import {refreshGlass,captureScene} from './glass.js';
const root=document.documentElement;
const media=matchMedia('(prefers-reduced-motion: reduce)');
const route=url=>url.pathname.startsWith('/works')?'works':url.pathname.startsWith('/portfolio')?'portfolio':url.pathname.startsWith('/socials')?'socials':'home';
const kind=()=>document.body.matches('.works-page')?'works':document.body.matches('.social-page')?'socials':document.body.matches('.detail')?'portfolio':'home';
const normalPath=u=>u.pathname.replace(/\/$/,'')||'/';
const nav=document.querySelector('#links');
const footer=document.querySelector('footer');
const lever=document.querySelector('#theme-toggle');
const palette=root.dataset.palette==='lime'?'?palette=lime':'';
const el=cls=>{const e=document.createElement('div');e.className=cls;return e};

const baseURL=()=>kind()==='home'?'/':'/'+kind();
// Keep the portfolio widgets off Home, Socials and Works. Direct loads
// start the matching module in the head, transitions load it with the HTML.
function loadFeatures(page){
 if(page==='portfolio')return import('./portfolio.js').then(m=>m.mountPortfolio);
 if(page==='works')return import('./works.js').then(m=>m.mountWorks);
 return null
}
const initial=await loadFeatures(kind());

function scatter(){
 const deck=document.querySelector('main .social-table');
 if(!deck)return;
 const pieces=[...deck.children];
 for(let i=pieces.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1));
  [pieces[j],pieces[i]]=[pieces[i],pieces[j]]
 }
 pieces.forEach((card,i)=>{
  card.style.setProperty('--i',i);
  card.style.setProperty('--angle',((i%2?1:-1)*(1.5+Math.random()*4.8))+'deg');
  card.style.setProperty('--offset',(Math.random()*10-5)+'%');
  card.style.setProperty('--shift',(Math.random()*8-4)+'%');
  deck.append(card)
 })
}

function wireLinks(){
 if(kind()==='socials')scatter();
 for(const a of document.querySelectorAll('body > main a,header nav a,body > footer a')){
  const raw=a.getAttribute('href');
  if(!raw)continue;
  if(a.closest('footer')&&a.classList.contains('anchor'))a.href=baseURL()+palette+'#contact';
  else if(raw.startsWith('#'))a.href=baseURL()+palette+raw;
  else if(raw.startsWith('/')&&palette&&!raw.includes('?'))a.href=raw.replace(/^([^#]*)/,'$1'+palette);
 }
}
function scrollToTarget(url,instant=false){
 const hash=url.hash.slice(1);
 const skill=hash.match(/^skill-([a-f0-9]{24})$/),award=hash.match(/^certificate-([a-f0-9]{24})$/);
 const id=skill?'skills':award?'certifications':hash;
 const target=id&&document.getElementById(id);
 const behavior=instant||media.matches?'instant':'smooth';
 if(!target){window.scrollTo({top:0,behavior});return}
 if(skill)document.getElementById('skill-index')?.dispatchEvent(new CustomEvent('show-skill',{detail:skill[1]}));
 if(target.matches('.story'))target.dispatchEvent(new Event('show-story'));
 const destination=skill?target.querySelector('.found')||target:target.closest('.work-library')||target;
 destination.scrollIntoView({block:skill||target.matches('.story,.guide,.social-piece')?'center':'start',behavior:award?'instant':behavior});
 if(award){
  const show=()=>document.querySelector('.print-slot[data-cert="'+award[1]+'"]')?.click();
  if(root.classList.contains('turning'))document.addEventListener('lift-end',show,{once:true});else show()
 }
}
function layer(){
 const film=el('shutter'),pane=el('outgoing'),view=el('old-view'),bar=el('lift-bar');
 const back=captureScene();
 view.style.setProperty('--scroll',-scrollY+'px');
 film.dataset.from=kind()==='home'?'landing':kind();
 film.inert=true;film.setAttribute('aria-hidden','true');
 pane.append(back,view);film.append(pane,bar);
 return {film,view}
}
function lift(film,pose,docked){
 const stage=document.getElementById('stage').getBoundingClientRect();
 const bar=film.querySelector('.lift-bar');
 const gripX=docked?stage.left+stage.width*.275:innerWidth*.5;
 // Update the pose and pane from the same clock, starting after the route has mounted.
 return new Promise(resolve=>{
  let start;
  function frame(now){
   start??=now;
   const state=liftFrame(media.matches?Infinity:now-start,docked,innerHeight+24,stage.height);
   if(docked)pose(state.pose);
   bar.style.setProperty('--glint',gripX+(innerWidth*1.15-gripX)*state.shine+'px');
   film.style.transform='translate3d(0,'+(-state.offset)+'px,0)';
   if(state.done)resolve();else requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
 })
}

export function startPages(host){
 let controller,sync,turning=false,queued=null;
 const mount=initialize=>{
  controller=new AbortController();const {signal}=controller;
  wireLinks();
  sync=initialize?.(signal)??null;
 };
 // While a visitor considers a link, prepare just the html of the next public-facing page.
 const cache=new Map();
 function loadPage(url){
  const path=baseURLFor(url)+palette,old=cache.get(path);
  if(old&&Date.now()-old.timestamp<60000)return old.promise;
  const promise=fetch(path,{signal:AbortSignal.timeout(9000)}).then(r=>r.ok?r.text():null).catch(()=>null);
  cache.set(path,{promise,timestamp:Date.now()});
  promise.then(text=>{if(!text&&cache.get(path)?.promise===promise)cache.delete(path)});
  return promise
 }
 function prepare(e){
  if(navigator.connection?.saveData)return;
  const link=e.target.closest('a[href]');
  if(!link||link.target)return;
  const url=new URL(link.href);
  if(url.origin===location.origin&&['/','/portfolio','/works','/socials'].includes(normalPath(url))&&kind()!==route(url))loadPage(url)
 }
 document.addEventListener('pointerover',prepare,{passive:true});
 document.addEventListener('focusin',prepare);
 mount(initial);
 if(/^#(skill|certificate)-/.test(location.hash))scrollToTarget(new URL(location.href),true);
 async function turn(url,push){
  if(turning){queued=[url,push];return}
  turning=true;
  const reduced=media.matches;
  const prepared=Promise.all([loadPage(url),loadFeatures(route(url))]).then(([text,initialize])=>{
    if(!text)throw Error('Page unavailable');
    const doc=new DOMParser().parseFromString(text,'text/html');
    if(!doc.querySelector('main #stage')||!doc.querySelector('#links'))throw Error('Missing page');
    return {doc,initialize}
  }).catch(()=>null);
  let film;
  lever.disabled=true;
  try{
   host.relax();
   const incoming=await prepared;
   if(!incoming)throw Error('Unable to prepare next page');
   const {doc:next,initialize}=incoming;
   const old=document.querySelector('body > main'),main=next.querySelector('main'),stay=host.docked();
   const sheet=reduced?null:layer();film=sheet?.film;
   controller.abort();
   host.detach();
   if(push)history.pushState(null,'',url.href);
   main.querySelector('#stage').remove();
   old.replaceWith(main);
   if(sheet){
    sheet.view.append(old,footer.cloneNode(true));document.body.append(film);
    root.classList.add('turning')
   }
   document.title=next.title;
   document.body.className=next.body.className;
   document.getElementById('hero-nav')?.remove();
   const bar=next.getElementById('hero-nav');
   if(bar){bar.inert=true;nav.before(bar)}
   nav.querySelector('.guide-sections').replaceChildren(...next.querySelectorAll('#links a'));
   host.attach(main,stay);
   mount(initialize);scrollToTarget(url,true);refreshGlass();host.scroll();
   if(sheet)await lift(film,host.pose,stay);
   const focus=url.hash?document.getElementById(url.hash.slice(1)):main;
   if(focus&&!document.querySelector('dialog[open]')){if(!focus.matches('a,button,[tabindex]'))focus.tabIndex=-1;focus.focus({preventScroll:true})}
  }catch(error){
   // A real document navigation remains available without the transition.
   location.assign(url.href)
  }finally{
   film?.remove();root.classList.remove('turning');host.finish();lever.disabled=false;turning=false;document.dispatchEvent(new Event('lift-end'));
   if(queued){const [next,go]=queued;queued=null;navigate(next,go)}
  }
 }
 function baseURLFor(url){return route(url)==='home'?'/':'/'+route(url)+'/'}
 function navigate(url,push,instant=false){
  if(route(url)!==kind()){turn(url,push);return}
  if(push&&location.href!==url.href)history.pushState(null,'',url.href);
  if(sync)sync();
  if(!document.querySelector('dialog[open]'))scrollToTarget(url,instant)
 }
 document.addEventListener('click',e=>{
  const a=e.target.closest('a[href]');
  if(!a||e.defaultPrevented||e.button||e.ctrlKey||e.altKey||e.shiftKey||e.metaKey||a.target||a.hasAttribute('download'))return;
  const url=new URL(a.href);
  if(a.closest('#finder')&&palette)url.search=palette;
  if(url.origin!==location.origin||!['/','/portfolio','/works','/socials'].includes(normalPath(url)))return;
  if(a.closest('#finder')&&url.hash==='#contact')url.pathname=baseURL();
  if(lever.hasAttribute('aria-busy'))return;
  if(a.closest('#award'))document.getElementById('award').close();
  e.preventDefault();if(!turning)navigate(url,true,a.classList.contains("anchor"))
 });
 window.addEventListener('popstate',()=>{
  const url=new URL(location.href);
  if(turning){queued=[url,false];return}
  if(route(url)!==kind()){turn(url,false);return}
  const reading=!!document.querySelector('dialog[open]');
  sync?.();
  if(!reading&&!document.querySelector('dialog[open]'))scrollToTarget(url)
 })
}
