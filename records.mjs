import fs from 'node:fs';
import {engine,depot,ends} from './railway.mjs';
const source=JSON.parse(fs.readFileSync('content.json','utf8'));
import {esc,rich,inline,plain,anchor,safeURL} from './format.mjs';
const date=s=>!s?'':s==='present'?'Present':/^\d{4}$/.test(s)?s:new Date(s.slice(0,7)+'-01T12:00Z').toLocaleDateString('en',{month:'short',year:'numeric',timeZone:'UTC'});
function period(x,years=false){
 const show=s=>years&&s!=='present'?s?.slice(0,4):date(s);
 if(!x.endAt&&x.startAt)return 'Started '+show(x.startAt);
 return [...new Set([show(x.startAt),show(x.endAt)].filter(Boolean))].join(' – ')
}
export const overlap=(a,b)=>Boolean(a?.startAt&&b?.startAt&&((b.endAt==='present'||b.endAt>=a.startAt)||a.startAt===b.startAt));
export const {projects,education,skills,fields,interests}=source;
export const jobs=source.experience.slice().sort((a,b)=>(b.startAt||'').localeCompare(a.startAt||''));
const collections={projects,experience:jobs,education};
const skillMap=new Map(skills.map(s=>[s._id,s]));
const fieldMap=new Map(fields.map(f=>[f._id,f]));
const origins=new Map();
export const paths=[];
for(const [kind,items] of Object.entries(collections)){
 for(const item of items){
  const path='portfolio/'+kind+'/'+item.slug;
  if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.slug)||paths.includes(path))throw Error('Each entry needs a unique URL');
  paths.push(path);origins.set(item._id,{item,kind,path:'/'+path});
 }
}
const safeFile=src=>safeURL(src)&&(/^(?:https:\/\/|\/(?!\/))/i.test(src));
const label=text=>esc(plain(text));
function imageList(images=[]){
 return images.map(o=>typeof o==='string'?{src:o}:o).filter(o=>safeFile(o?.src))
}
function attachment(m){
 const image=safeFile(m.src)&&(m.type==='image'||/\.(webp|avif|gif|png|jpe?g)(\?|$)/i.test(m.src));
 const images=imageList(m.images||(image?[m]:[]));
 const frames=images.map((o,i)=>`<figure><a href="${esc(o.src)}" target="_blank" rel="noopener noreferrer"><img src="${esc(o.src)}" alt="${label(o.alt||m.alt||m.title||'Image '+(i+1))}" loading="lazy" decoding="async"></a>${o.caption?'<figcaption>'+inline(o.caption)+'</figcaption>':''}</figure>`);
 const controls=frames.length>1?`<div class="photo-controls"><button data-step="-1" disabled>Previous</button><span aria-live="polite">1 / ${frames.length}</span><button data-step="1">Next</button></div>`:'';
 const photos=frames.length?`<div class="photos"><div class="photo-roll">${frames.join('')}</div>${controls}</div>`:'';
 const url=m.url||(!image&&m.src);
 const title=safeURL(url)&&plain(m.title)===String(m.title??'')?anchor(url,m.title||m.alt||url.split('/').pop()||'Open file'):inline(m.title);
 const copy=(title?'<strong>'+title+'</strong>':'')+rich(m.description)+(m.date?'<time>'+esc(m.date)+'</time>':'');
 if(!copy&&!photos)return '';
 return '<div class="attachment">'+photos+(copy?'<div class="attachment-copy">'+copy+'</div>':'')+'</div>'
}
export function recordInfo(entry,kind){
 const project=kind==='projects';
 const name=entry.company||entry.institute||entry.name;
 const field=fieldMap.get(project?entry.specialization:entry.field)??domains(entry)[0];
 const related=project&&entry.relation?origins.get(entry.relation):undefined;
 const heading=project?entry.name:entry.specialization||name;
 return {name,heading,field,related}
}
function linkButtons(links=[]){
 const buttons=links.filter(a=>a?.title?.trim()&&safeURL(a.link)&&/^(https?:\/\/|\/(?!\/)|#)/i.test(a.link)).map(({title,link})=>
  `<a class="btn glass secondary" href="${esc(link)}"${/^https?:/i.test(link)?' target="_blank" rel="noopener noreferrer"':''}>${label(title)}</a>`);
 return buttons.length?'<div class="record-links">'+buttons.join('')+'</div>':''
}
function detail(entry,kind){
 const {type,mode,location,standard,result,description,slug,medias=[],links}=entry;
 const {heading,name,field,related}=recordInfo(entry,kind);
 const meta=lines=>lines.filter(Boolean).map(inline).join(' · ');
 const reference=related?.path?anchor(related.path,sourceName(related)):'';
 const subline=meta([kind!=='projects'&&heading!==name&&name,standard,field?.name,type]);
 const summary=[subline,reference].filter(Boolean).join(' · ');
 const when=meta([period(entry),result]);
 const place=meta([location,mode]);
 return `<template id="${kind}-${slug}"><article class="post-view">
 <div class="post-head"><button type="button" data-copy><span>Copy link</span></button><button autofocus type="button" data-dismiss>Close</button></div>
 <div class="post-copy"><h2 id="post-title">${inline(heading)}</h2>
 ${summary?'<div class="byline">'+summary+'</div>':''}${when?'<div class="record-meta">'+when+'</div>':''}${place?'<div class="record-meta">'+place+'</div>':''}
 ${rich(description)}${medias.map(attachment).join('')}${linkButtons(links)}</div></article></template>`
}
export const projectTemplate=entry=>detail(entry,'projects');
export const educationTemplate=entry=>detail(entry,'education');
export const experienceTemplate=entry=>detail(entry,'experience');
function employer(job){
 const type=job.type?'<span class="employment">'+label(job.type)+'</span>':'';
 const company=job.specialization?job.company:'';
 return company||type?'<span class="employer'+(company?' has-company':'')+'">'+label(company)+type+'</span>':''
}
// Count direct links only. A frequently used field supplies the cover artwork.
export function domains(entry){
 const counts=new Map();
 for(const id of entry.skills||[])for(const f of skillMap.get(id)?.fields||[])counts.set(f,(counts.get(f)||0)+1);
 return [...counts].sort((a,b)=>b[1]-a[1]).map(([id])=>fieldMap.get(id)).filter(Boolean)
}
function fieldCaption(field,icon){
 return field?'<span class="field-label">'+icon(field.logo||'skills')+label(field.name)+'</span>':''
}
export function makeFolders(icon){
 return projects.map((item,i)=>{
  const {slug,name}=item,field=recordInfo(item,'projects').field;
  const stamp=icon(field?.logo||'skills'),art='/assets/projects/'+slug+'.svg';
  const preview=item.illustrated&&fs.existsSync('client'+art)?'<img src="'+art+'" alt="" draggable="false">':stamp;
  return `<a href="/portfolio/projects/${slug}" class="folder f${i%4}" data-item="projects-${slug}" aria-haspopup="dialog" aria-label="Open ${label(name)}${field?', '+label(field.name):''}">
   <span class="case" aria-hidden="true">
    <svg class="folder-back" viewBox="0 0 240 188" preserveAspectRatio="none"><path d="M0 15Q0 0 15 0H92Q99 0 106 7L114 15Q118 19 125 19H224Q240 19 240 35V172Q240 188 224 188H16Q0 188 0 172Z"/></svg>
    <span class="paper p1">${stamp}<b></b><b></b></span><span class="paper p2">${stamp}</span><span class="paper p3">${preview}</span>
    <span class="flap"><span>${label(name)}</span>${icon('open')}</span>
   </span>${fieldCaption(field,icon)}</a>`
 }).join('')
}
export const railway=icon=>`<span id="rail-help" hidden>Drag or swipe to explore. Use the arrow keys to move between stations. Press Space to pause or resume.</span><div class="rail-scroll" tabindex="0" role="region" aria-label="Experience timeline" aria-describedby="rail-help"><div class="rail">
<div class="tracks"></div>${ends}${jobs.map((job,i)=>`<a class="station${jobs.slice(0,i).some(newer=>overlap(newer,job))||jobs.slice(i+1).some(older=>overlap(job,older)&&overlap(jobs[i-1],older))?' near':''}" href="/portfolio/experience/${job.slug}" data-item="experience-${job.slug}" aria-haspopup="dialog">
 <span class="sign glass"><strong>${label(job.specialization||job.company)}</strong>${employer(job)}${fieldCaption(recordInfo(job,'experience').field,icon)}</span>
 <span class="platform" aria-hidden="true">${depot()}</span>${period(job)?'<span class="when">'+period(job)+'</span>':''}</a>`).join('')}${engine}</div></div>`;
export function bookshelf(icon){
 return education.map((b,i)=>{
 const {field}=recordInfo(b,'education');
 return `<a class="book volume-${i%3}" aria-haspopup="dialog" aria-label="Open ${label(b.specialization||b.institute)}${field?', '+label(field.name):''}" href="/portfolio/education/${b.slug}" data-item="education-${b.slug}">
 <span class="binding">
 <span class="pages">${b.institute?'<strong>'+label(b.institute)+'</strong>':''}${b.result?'<span>'+esc(b.result)+'</span>':''}${period(b,true)?'<b>'+period(b,true)+'</b>':''}</span>
 <span class="hinge"><span class="cover"><small>${label(b.standard)}</small>${icon(field?.logo||'school')}${b.specialization?'<strong>'+label(b.specialization)+'</strong>':''}</span><span class="endpaper"></span></span>
 </span>${fieldCaption(field,icon)}</a>`
 }).join('')
}
for(const c of source.certifications)origins.set(c._id,{item:c,kind:'certificate'});
function sourceName({item,kind}){
 return plain(kind==='certificate'?item.organization:item.company||item.institute||item.name)
}
function uniqueSources(refs){
 // Keep all IDs in the history, but expose only the most recent record for each name.
 return [...new Map(refs.map(r=>[sourceName(r).trim().toLowerCase(),r])).values()]
}
function sourceLink({item,kind,path}){
 if(kind==='certificate')return '<button type="button" data-cert="'+item._id+'" aria-haspopup="dialog">'+label(item.organization)+'</button>';
 const sourceLabel=sourceName({item,kind});
 return '<a href="'+path+'" data-item="'+kind+'-'+item.slug+'" aria-haspopup="dialog">'+esc(sourceLabel)+'</a>'
}
export function skillGroups(icon){
 const histories=skills.map(s=>[s,s.sources.map(id=>origins.get(id)).filter(Boolean)
  .sort((a,b)=>(a.item.startAt||a.item.date||'9999').localeCompare(b.item.startAt||b.item.date||'9999'))]);
 const groups=fields.map(f=>[f,histories.filter(([skill])=>skill.fields.includes(f._id))]);
 const tabs=groups.filter(([,entries])=>entries.length);
 const names=tabs.map(([f],i)=>`<button type="button" role="tab" data-field="${f._id}" id="field-${i}" aria-controls="topic-${i}" aria-selected="${!i}" tabindex="${i?-1:0}">${esc(f.name)}</button>`).join('');
 const rows=tabs.map(([f,entries],i)=>`<article class="skill-line" role="tabpanel" aria-labelledby="field-${i}" id="topic-${i}" ${i?'hidden':''}>
  <div class="topic-head">${icon(f.logo)}<h3>${esc(f.name)}</h3><span>${entries.length} ${entries.length===1?'skill':'skills'}</span></div>
  <div class="skill-chips" id="group-${i}">${entries.map(([s,refs])=>refs.length?`<details data-skill="${s._id}"><summary class="glass">${esc(s.name)}</summary><div>${uniqueSources(refs).map(sourceLink).join('')}</div></details>`:'<span data-skill="'+s._id+'" class="glass">'+esc(s.name)+'</span>').join('')}</div>
  ${entries.length>8?'<button type="button" class="more-skills" aria-controls="group-'+i+'" aria-expanded="false">More skills</button>':''}
 </article>`);
 return '<div class="skill-window glass"><div class="tab-strip"><div class="window-dots"><button type="button" data-win="close" aria-label="Reset layout" title="Reset layout"></button><button type="button" data-win="min" aria-label="Minimize" title="Minimize"></button><button type="button" data-win="zoom" aria-label="Expand" title="Expand"></button></div><div class="tab-scroll" role="tablist" aria-label="Skill categories">'+names+'</div><button class="tab-options" type="button" aria-label="Tab options" title="Tab options" aria-expanded="false"></button></div><div class="skill-rows">'+rows.join('')+'</div></div>'
}
export function lookups(){
 return '<dialog aria-labelledby="post-title" id="post"><div class="reader"></div></dialog>'+projects.map(projectTemplate).join('')+jobs.map(experienceTemplate).join('')+education.map(educationTemplate).join('')
}

// Vector linework keeps the two pocket editions sharp in both palettes.
function cover(art,label){
 const lines=Array.from({length:16},(_,i)=>art==='code'
   ?'<path d="M-5 '+(40+i*4)+' Q38 '+(10+i*6)+' 66 '+(52-i*.7)+' T126 '+(42+i*5)+'"/>'
   :'<ellipse cx="60" cy="69" rx="47" ry="20" transform="rotate('+i*11.25+' 60 69)"/>').join('');
 return '<span class="edition '+art+'" aria-hidden="true"><svg viewBox="0 0 120 150" stroke="currentColor" fill="none" stroke-width=".7">'+lines+'</svg><b>'+esc(label)+'</b></span>'
}
export const publications='<div class="guides">'+source.publications.map((p,i)=>{
 const dateLabel=p.ongoing?'Ongoing':new Date(p.publishedAt+'T12:00Z').toLocaleDateString('en-US',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
 return `<article id="publication-${i}" class="guide glass">${cover(p.art,p.topic)}
  <div><span class="pub-date${p.ongoing?' ongoing':''}">${esc(dateLabel)}</span><h3>${inline(p.title)}</h3>
  ${rich(p.description||p.summary)}<a class="pub-action" target="_blank" rel="noopener noreferrer" href="${esc(p.url)}">Read ${p.art==='code'?'guide':'syllabus'}</a></div></article>`
}).join('')+'</div>';
export const community='<div class="stories" id="organizations">'+source.community.map((c,i)=>`
 <article id="membership-${i}" class="story glass" data-open="${!i}">
  <div class="story-top"><time>${period(c)}</time>
   <button type="button" class="story-toggle" aria-label="${label(c.name)}" aria-expanded="${!i}" aria-controls="service-${i}"></button>
  </div>
  ${c.logo?`<div class="story-illustration"><img class="service-art" src="/assets/brand/${esc(c.logo)}.svg" alt="" loading="lazy" draggable="false"></div>`:''}
  <div class="story-title">
   <h3>${inline(c.name)}</h3>
   <strong>${inline(c.role)}</strong>
  </div>
  <div class="story-summary">${rich(c.summary||c.description)}</div>
  <div class="story-more" id="service-${i}" ${i?'inert':''}><div>
   ${c.organization&&!c.summary?.includes(c.organization)?'<div class="affiliation">'+inline(c.organization)+'</div>':''}
   ${c.description&&c.summary?rich(c.description):''}
  </div></div>
 </article>`).join('')+'</div>';
export const languages='<dl class="language-list">'+source.languages.map(l=>
 `<div><dt>${inline(l.name)}</dt><dd>${inline(l.level)}${l.credential?'<span>'+inline(l.credential)+' · '+date(l.date)+'</span>':''}</dd></div>`
).join('')+'</dl>';
// Portfolio summaries. Original images are optional and kept separate from this artwork.
const patterns=['sprig','loop','rays','bend','echo','weave'];
function seal(i){
 return `<svg class="seal" aria-hidden="true" viewBox="0 0 54 54" stroke="currentColor" stroke-width="1.25" fill="none">
 <circle cx="27" cy="27" r="16.5"/><circle cx="27" cy="27" r="13" stroke-width=".6"/>
 ${Array.from({length:36},(_,j)=>'<path transform="rotate('+10*j+' 27 27)" d="M27 8.5V'+(j%2?5:2.4)+'"/>').join('')}
 <g transform="translate(27 27)">${Array.from({length:5+i%4},(_,j)=>'<ellipse rx="2.8" ry="5.4" cy="-4" transform="rotate('+360*j/(5+i%4)+')"/>').join('')}</g></svg>`
}

export function credential(c,i,total=source.certifications.length){
 const when=c.endAt?period({startAt:c.date,endAt:c.endAt},true):date(c.date);
 const badge=seal(i);
 const first=imageList(c.images)[0];
 const scan=first?'<img class="print-scan" loading="lazy" alt="" src="'+esc(first.src)+'">':'';
 const shield=`<span class="credential pattern-${patterns[i%patterns.length]}">
  <span class="credential-inner">
   <span class="cert-kind">${esc(c.type)}</span>
   <strong>${label(c.name)}</strong>
   <span class="recipient">Shidan V</span>
   <span class="cert-caption"><span>${label(c.organization)}</span>${when?'<time>'+esc(when)+'</time>':''}</span>
   ${badge}
  </span>
 </span>`;
 return `<button type="button" class="print-slot" data-cert="${c._id}" aria-haspopup="dialog" aria-label="${label(c.name)} · ${label(c.organization)}" style="--priority:${total-i};--angle:${[-4,2,-3,3,-2,4][i%6]}deg;--stagger:${[-4,4,-2,2,-3,3][i%6]}%">
  ${shield}${scan}</button>`
}
export function certDetail(c){
 const pages=imageList(c.images);
 const names=(c.skills||[]).map(id=>skillMap.get(id)?.name).filter(Boolean);
 const origin=origins.get(c.source);
 const when=c.endAt?period({startAt:c.date,endAt:c.endAt}):date(c.date);
 const art=pages.map((o,i)=>`<img src="${esc(o.src)}" alt="${label(o.alt||c.name+' · '+(i+1))}" ${i?'hidden':''}>`).join('');
 return `<template id="award-${c._id}">
 <div class="cert-focus">
 <div class="cert-visual" data-weight>${art}</div>
 <div class="cert-reading">
 <button class="close-award" aria-label="Close certificate" type="button">×</button>
 <p class="award-type">${esc(c.type)}</p>
 <h2 id="award-name">${inline(c.name)}</h2><p class="issuer">${inline(c.organization)}</p>
 ${when?'<time>'+esc(when)+'</time>':''}
 ${rich(c.description)}${(c.medias||c.attachments||[]).map(attachment).join('')}${linkButtons(c.links)}
 ${origin?'<div class="award-link">'+sourceLink(origin)+'</div>':''}
 ${names.length?'<ul>'+names.map(n=>'<li>'+esc(n)+'</li>').join('')+'</ul>':''}
 ${pages.length>1?`<div class="page-controls"><button type="button" data-page="-1" disabled>Previous</button><span aria-live="polite">1 / ${pages.length}</span><button type="button" data-page="1">Next</button></div>`:''}
 </div></div></template>`
}
export const certifications='<div class="cert-surface"><div class="print-grid" style="--top:'+(source.certifications.length+1)+'">'+source.certifications.map((c,i)=>credential(c,i)).join('')+'</div></div>';
export const certDialog='<dialog id="award" aria-labelledby="award-name"></dialog>'+source.certifications.map(certDetail).join('');
