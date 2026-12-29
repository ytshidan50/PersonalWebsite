import fs from 'node:fs';
import {projects,skills,recordInfo} from './records.mjs';
import {inline,esc,anchor,plain,rich,safeURL} from './format.mjs';
import {scenes,stops} from './scenes.mjs';
const examples={
 map:[
  ['Clinic','The booking link leads to a missing page'],
  ['Café','The menu is hard to read on a phone'],
  ['Studio','The contact page has no enquiry form']
 ],
 bike:[
  ['Temperature','How does a warmer day affect rentals at the same humidity and wind speed?'],
  ['Humidity','Compare days with similar temperatures but different humidity levels'],
  ['Wind','Check whether strong headwinds change the number of riders']
 ]
};
function controls(type){
 if(type==='map')return stops.map(([x,y],i)=>`<button type="button" class="location-pin" data-choice="${i}" aria-label="${examples.map[i][0]} sample website" aria-pressed="${!i}" style="left:${x/6.4}%;top:${y/4.3}%"><span>${i+1}</span></button>`).join('');
 if(type==='water')return '<label class="water-slider">Water level<input aria-label="Water level" type="range" min="0" max="100" value="45" step="1"></label>';
 return ({lights:['House lights','Garden lights'],bike:examples.bike.map(([name])=>name),store:['Forest','Coral','Rearrange']})[type].map((name,i)=>
  `<button type="button" data-choice="${i}" ${type==='store'&&i===2?'':'aria-pressed="'+(!i)+'"'}>${name}</button>`).join('')
}
function scene(type){
 if(!Object.hasOwn(scenes,type))return '';
 const statuses=examples[type]?.map(([name,text])=>type==='map'?name+' · '+text:text)||
 ({water:['45% full · Pump running'],lights:['House on · Garden off'],store:['Forest · T-shirt first']})[type];
 const html=controls(type);
 return `<figure class="work-demo" data-demo="${type}" data-selected="0">
  <div class="model">${scenes[type]()}${type==='map'?html:''}</div>
  <figcaption>${type==='map'?'<span class="try-pins">Choose a pin to check a sample website</span>':'<div class="demo-controls">'+html+'</div>'}
   <output aria-live="polite" data-labels="${esc(JSON.stringify(statuses))}">${esc(statuses[0])}</output>
  </figcaption>
 </figure>`
}
const items=[...projects].sort((a,b)=>Number(!!b.showcase?.current)-Number(!!a.showcase?.current));
const count=n=>String(n).padStart(2,'0');
const pictograms={
 directory:'<path d="M2 19V6q0-2 2-2h5l3 3h8q2 0 2 2v10q0 1-1 1H3q-1 0-1-1Z"/><path d="M2 10h20"/>',
 prev:'<path d="m15 5-7 7 7 7"/>',next:'<path d="m9 5 7 7-7 7"/>',
 down:'<path d="m5 9 7 7 7-7"/>', arrow:'<path d="M5 12h14m-6-6 6 6-6 6"/>',
 view:'<rect x="2" y="4" width="20" height="14" rx="2"/><path d="M8 21h8m-4-3v3"/>',
 note:'<path d="M14 2H6q-2 0-2 2v16q0 2 2 2h12q2 0 2-2V8Zm0 0v6h6M8 12h8m-8 4h6"/>'
};
const icon=key=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8">'+pictograms[key]+'</svg>';
const names=new Map(skills.map(s=>[s._id,s.name]));
const title=p=>esc(plain(p.name));
const domain=p=>esc(recordInfo(p,'projects').field?.name);
function file(p,i){
 const label=title(p),id=esc(p.slug);
 const art=fs.existsSync('client/assets/projects/'+id+'.svg')?'<img alt="" width="60" height="44" src="/assets/projects/'+id+'.svg">':icon('note');
 return '<a class="work-file" href="#'+id+'" data-file="'+id+'" aria-controls="'+id+'"'+(i?'':' aria-current="true"')+'><span class="file-thumbnail">'+art+'</span><span><strong>'+label+'</strong><small>'+domain(p)+'</small></span></a>'
}
function chapter(p,i){
 const info=p.showcase||{},demo=scene(info.demo),name=title(p),id=esc(p.slug);
 const links=(p.links||[]).filter(l=>safeURL(l.link)).map(l=>anchor(l.link,l.title==='Live'?'Live demo':l.title)).join('');
 const tools=(p.skills||[]).map(k=>names.get(k)).filter(Boolean);
 const notes=rich(p.description||info.body||p.summary||'');
 const subtitle=info.title&&plain(info.title)!==plain(p.name)?'<h3>'+esc(plain(info.title))+'</h3>':'';
 const blurb=rich(info.body||p.summary||p.description||'');
 return `<article class="work-file-page" id="${id}" aria-label="${name}" tabindex="-1" ${i?'hidden':''}>
  <div class="work-preview${demo?'':' text-only'}" data-view="preview">
   <div class="work-copy">
    <div class="project-type">${info.current?'<span>Current work</span>':''}${domain(p)}</div>
    <h2>${inline(p.name)}</h2>
    ${subtitle}${blurb}
   </div>
   ${demo}
  </div>
  <div class="work-notes" data-view="notes" hidden>
   <div class="project-type">${domain(p)}</div>
   <h2>${inline(p.name)}</h2>${notes}
   ${tools.length?'<h3>Skills used</h3><ul>'+tools.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul>':''}
  </div>
  <div class="work-actions">
    <a class="btn primary glass" data-discuss="${name}" href="#contact">Discuss this work ${icon('arrow')}</a>
    <a class="text-link" href="/portfolio/projects/${id}">Project details</a>${links}
  </div>
 </article>`
}
export const showcase=`<section id="works" class="work-library" data-mood="Think">
 <h1 class="section-title"><a class="anchor" href="#works">Works</a></h1>
 <div class="explorer">
  <div class="directory-tab">${icon('directory')} Projects <span>${count(items.length)}</span></div>
  <div class="workbench">
   <nav class="work-directory" aria-label="Project files">
    <button class="file-menu" type="button" aria-expanded="false" aria-controls="work-files">${icon('directory')}<span>${items.length?title(items[0]):"Projects"}</span>${icon('down')}</button>
    <div id="work-files">${items.map(file).join('')}</div>
   </nav>
   <div class="work-document">
    <div class="work-tools">
     <div class="page-modes" role="group" aria-label="Project view">
      <button type="button" data-show="preview" aria-pressed="true">${icon('view')}Preview</button>
      <button type="button" data-show="notes" aria-pressed="false">${icon('note')}Build notes</button>
     </div>
     <div class="page-turn">
      <button type="button" data-step-work="-1" aria-label="Previous project">${icon('prev')}</button>
      <span aria-live="polite"><b>01</b> / ${count(items.length)}</span>
      <button type="button" data-step-work="1" aria-label="Next project">${icon('next')}</button>
     </div>
    </div>
    ${items.map(chapter).join('')}
   </div>
  </div>
 </div>
</section>`;
