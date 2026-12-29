import fs from 'node:fs';
import assert from 'node:assert/strict';
import {domains,education,educationTemplate,overlap,fields,skills,projects,jobs,projectTemplate,experienceTemplate,paths} from './records.mjs';
const read=p=>fs.readFileSync('client/'+p,'utf8');
const routes=['','works/','socials/','portfolio/',...paths.map(p=>p+'/')];
const local=new URL('https://portfolio.example/');
for(const route of routes){
 const source=read(route+'index.html');
 assert(!source.includes('Gallery test')&&!source.includes('qa-'));
 assert.equal(source.match(/id="stage"/g)?.length,1);
 assert.equal(source.match(/<footer>/g)?.length,1);
 assert(source.includes('<nav id="links" inert'));
 assert.equal(source.includes('id="hero-nav"'),route==='');
 if(!route){
  const bar=source.split('id="hero-nav"')[1].split('</nav>')[0];
  assert.deepEqual(Array.from(bar.matchAll(/href="([^"]+)"/g),m=>m[1]),['#home','/portfolio','/cv']);
  assert(source.includes('href="#contact">Get in touch</a>')&&!source.includes('Explore work'));
 }
 assert(source.includes('id="theme-toggle"'));
 for(const [,href] of source.matchAll(/(?:href|src)="([^"]+)"/g)){
  const url=new URL(href,local);
  if(url.origin!==local.origin)continue;
  const file=url.pathname.slice(1).replace(/\/$/,'');
  if(file==='cv/download'||file==='ShidanCV.pdf')continue;
  assert(fs.existsSync('client/'+file+'/index.html')||(file&&fs.existsSync('client/'+file)),route+' → '+href);
  if(url.hash){
   const html=href.startsWith('#')?source:read((file?file+'/':'')+'index.html');
   assert(html.includes('id="'+url.hash.slice(1)+'"'),route+' → '+href);
  }
 }
}
for(const [template,items,kind] of [[projectTemplate,projects,'projects'],[experienceTemplate,jobs,'experience'],[educationTemplate,education,'education']]){
 for(const item of items){
  const src=read('portfolio/'+kind+'/'+item.slug+'/index.html');
  const key=kind+'-'+item.slug;
  assert(src.includes('data-item="'+key+'"')&&src.includes('<template id="'+key+'"'));
 }
 if(!items.length)continue;
 for(const count of [0,1,2]){
  const photos=Array.from({length:count},()=>({src:'/assets/rest.webp',alt:'<alt>',caption:'<caption>'}));
  const card=template({...items[0],medias:[{images:photos}]},0,()=>'<svg></svg>');
  assert.equal(card.includes('photo-controls'),count>1);
  assert.equal(card.includes('class="photos"'),count>0);
  assert.equal(card.split('<figure>').length,count+1);
  assert(!card.includes('<caption>')&&!card.includes('<alt>'))
 }
}
assert(jobs.every((job,i)=>!i||(job.startAt||'')<=(jobs[i-1].startAt||'')));
const latest={startAt:'2025-02'};
assert.equal(overlap(latest,{startAt:'2024-06',endAt:'2025-01'}),false);
assert.equal(overlap(latest,{startAt:'2024-06',endAt:'2025-02'}),true);
assert.equal(overlap(latest,{startAt:'2024-06',endAt:'present'}),true);
const data=JSON.parse(fs.readFileSync('content.json','utf8'),(k,v)=>{
 assert.notEqual(v,null,'Omit missing key '+k);return v
});
const portfolio=read('portfolio/index.html');
assert.equal(portfolio.match(/class="book volume-/g)?.length||0,data.education.length);
assert.equal(portfolio.match(/class="station( near)?"/g)?.length||0,data.experience.length);
assert.equal(portfolio.match(/class="sign glass"/g)?.length||0,data.experience.length);
const entries=[...education,...jobs,...projects,...data.certifications],all=[...entries,...fields,...skills];
assert.equal(all.length,new Set(all.map(e=>e._id)).size);
for(const item of all){
 assert(/^[0-9a-f]{24}$/.test(item._id));
 assert(!Object.values(item).includes(null));
}
for(const entry of entries){
 assert(!('fields' in entry));
 const project=projects.includes(entry),job=jobs.includes(entry),course=education.includes(entry);
 if(job||course||project){
  for(const key of ['title','role','qualification','association','attachments','photos'])assert(!(key in entry),key+' in '+entry.slug);
  if(job)assert(entry.company&&entry.specialization&&!entry.name);
  if(course)assert(entry.institute&&entry.standard&&entry.specialization&&!entry.name);
  if(project)assert(entry.name&&!entry.field);
  const primary=project?entry.specialization:entry.field;
  if(primary){
   assert(fields.some(f=>f._id===primary));
   if(entry.skills?.length)assert(domains(entry).some(field=>field._id===primary),'Invalid field in '+entry.slug)
  }
  if(entry.relation)assert(project&&[...projects,...jobs,...education].some(r=>r!==entry&&r._id===entry.relation));
  if(entry.medias)for(const a of entry.medias)assert(!a.images||Array.isArray(a.images));
  if(entry.links)for(const a of entry.links)assert(a.title&&/^(?:https?:\/\/|\/(?!\/)|#)/i.test(a.link));
 }
 for(const id of entry.skills||[])assert(skills.find(s=>s._id===id)?.sources.includes(entry._id));
}
for(const skill of skills)for(const id of skill.sources)assert(entries.find(e=>e._id===id)?.skills.includes(skill._id));
for(const skill of skills){
 assert(Array.isArray(skill.fields)&&skill.fields.length>0&&new Set(skill.fields).size===skill.fields.length);
 for(const id of skill.fields)assert(fields.some(f=>f._id===id));
 for(const [,field,panel] of portfolio.matchAll(/role="tab" data-field="([^"]+)" [^>]*aria-controls="([^"]+)"/g)){
  const group=portfolio.split('id="'+panel+'"')[1].split('</article>')[0];
  assert.equal(group.includes('data-skill="'+skill._id+'"'),skill.fields.includes(field),skill.name+' in '+field)
 }
 assert(Array.isArray(skill.sources)&&new Set(skill.sources).size===skill.sources.length);
 const excerpts=portfolio.split('<summary>'+skill.name+'</summary>').slice(1);
 const names=new Set(skill.sources.map(id=>{
  const src=entries.find(e=>e._id===id);
  return (src.company||src.institute||src.organization||src.name).trim().toLowerCase()
 }));
 for(const excerpt of excerpts){
  const shown=[...excerpt.split('</details>')[0].matchAll(/<(?:a|button) [^>]*>([^<]+)</g)].map(m=>m[1].replaceAll('&amp;','&').toLowerCase());
  assert.equal(shown.length,names.size);assert.deepEqual(new Set(shown),names)
 }
}
for(const job of jobs){
 const row=portfolio.split('data-item="experience-'+job.slug+'"')[1].split('</a>')[0];
 const dialog=experienceTemplate(job,0,()=>'<svg></svg>');
 assert(!/<h3>|<svg|Responsibilities/.test(dialog));
 if(job.mode||job.location)assert(dialog.includes([job.location,job.mode].filter(Boolean).join(' · ')));
 if(job.type)assert(row.includes(job.type)&&dialog.includes(job.type))
}
assert(experienceTemplate({specialization:'Trainee',type:'Internship'},0,()=>'<svg></svg>').includes('Internship'));
assert(!experienceTemplate({company:'Test'},0,()=>'<svg></svg>').includes('class="employment"'));
const basic=educationTemplate({institute:'Course',slug:'test'},0,()=>'<svg></svg>');
assert(!/undefined|null|Attachments|<dl>|<h3>Skills/.test(basic));
const full=educationTemplate({...education[0],medias:[{src:'/assets/course.pdf',title:'Record',description:'Results'},{src:'/assets/rest.webp',alt:'Class photo'}]},0,()=>'<svg></svg>');
assert(full.includes('course.pdf')&&full.includes('Results')&&full.includes('Class photo'));
const model=fs.readFileSync('client/assets/Shidan-Portfolio.glb');
const info=JSON.parse(model.subarray(20,20+model.readUInt32LE(12)).toString());
for(const anim of ['Phone','TurnPage','Walk','Jump','ArrivalWave','CoverEars']){
 assert(info.animations.some(a=>a.name===anim),anim);
 assert(fs.existsSync('client/assets/'+anim+'.webp'),anim);
}
console.log(routes.length+' routes verified, '+paths.length+' records, photo variants and '+info.animations.length+' animation clips');
for(const route of routes){
 const markup=read(route+'index.html');
 assert(!/mailto:|shidan@|class="browser|Open email app/i.test(markup));
 assert(markup.includes('action="/api/contact"')&&markup.includes('id="compose"'))
}
for(const c of data.publications)assert(portfolio.includes('target="_blank" rel="noopener noreferrer" href="'+c.url+'"'));
for(const name of ['SIGNOS','National Cadet Corps','English','Malayalam','Tamil','Hindi','Duolingo score 105'])assert(portfolio.includes(name));
assert.equal(jobs[0].slug,'brototype');
assert.equal(jobs[0].endAt,'present');

const section=portfolio.split('id="skills"')[1].split('</section>')[0];
assert(!/\b20[12]\d\b/.test(section));
for(const skill of skills)assert(section.includes(skill.name.replaceAll('&','&amp;')),skill.name);
for(const c of data.certifications){
 assert(Array.isArray(c.images)&&Array.isArray(c.skills));
 assert(c.name&&c.type&&c.organization);
 if(c.source)assert(entries.some(e=>e._id===c.source));
 for(const skill of c.skills)assert(skills.some(s=>s._id===skill));
 assert(portfolio.includes('id="award-'+c._id+'"'));
}
assert(!education.some(e=>e.name==='EF SET'));
assert.equal((read('socials/index.html').match(/class="social-piece"/g)||[]).length,7);
assert(!/profile-bio|bio\.link|Bio Link/i.test(read('socials/index.html')+read('assets/site-search.json')));
for(const path of routes){
 const footer=read(path+'index.html').split('<footer>')[1];
 const contact=footer.split('<form')[0];
 assert(contact.includes('LinkedIn')&&contact.includes('View all socials'));
 assert.equal(contact.match(/https:/g).length,1);
 assert(!footer.includes('name="subject"'));
 assert(footer.includes('name="message"')&&footer.includes('name="email"'));
 const links=footer.split('aria-label="Footer"')[1].split('</nav>')[0];
 assert.equal(links.match(/class="route-column"/g).length,2);
 assert(links.includes('<h3><a href="/">Home</a></h3>'));
 assert(links.includes('<h3><a href="/portfolio">Portfolio</a></h3>'));
 assert(links.includes('href="/#about">About</a><a href="/socials">Socials</a>'));
 assert(!links.includes('profile-')&&!links.includes('data-page="socials"'));
 const doc=read(path+'index.html'),menu=doc.split('aria-label="Main navigation">')[1].split('</nav>')[0];
 assert(menu.startsWith('<button id="find-toggle"'));
 assert.equal(doc.split('id="find-toggle"').length,2);
 const sectionIds=[...doc.matchAll(/<section [^>]*?id="([^"]+)"/g)].map(m=>m[1]);
 const menuLinks=[...menu.matchAll(/<a href="([^"]+)"/g)].map(m=>m[1]);
 assert.deepEqual(menuLinks,[...(path?['/']:[]),...sectionIds.map(id=>'#'+id)],'Avatar links for /'+path);
 assert(menu.includes('</button><div class="guide-sections"><a ')&&menu.endsWith('</a></div>'));
 assert(links.includes('href="/works"')&&links.includes('href="/socials"'));
 if(!path){
  const hero=doc.split('id="hero-nav"')[1].split('</nav>')[0];
  assert(hero.includes('data-cv')&&!hero.includes('Contact'))
 }
 assert(!menu.includes('id="finder"')&&doc.includes('<dialog id="finder"'));
 assert(!doc.includes('shidan-about.png'));
 if(!path)assert(doc.includes('shidan-speaking.webp')&&doc.includes('href="#about">About</a>'))
}
assert(!portfolio.includes('id-photo'));
assert.equal(portfolio.match(/role="tab"/g).length,portfolio.match(/role="tabpanel"/g).length);
for(const [label,kind,path] of JSON.parse(read('assets/site-search.json'))){
 const url=new URL(path,local),file=url.pathname.slice(1);
 const page=read((file?file+'/':'')+'index.html');
 assert(label&&!label.includes('undefined'));
 if(kind==='Skill')assert(page.includes('data-skill="'+url.hash.slice(7)+'"'));
 else if(kind==='Certificate')assert(page.includes('data-cert="'+url.hash.slice(13)+'"'));
 else if(url.hash)assert(page.includes('id="'+url.hash.slice(1)+'"'),label+' missing destination')
}
