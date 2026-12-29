import {recordInfo} from './records.mjs';
import {plain} from './format.mjs';
import fs from 'node:fs';
import {profiles} from './profiles.mjs';
const data=JSON.parse(fs.readFileSync('content.json','utf8'));
const links=[];
const add=(name,kind,path,words=[])=>links.push([plain(name),kind,path,words.flat().filter(v=>typeof v==='string').map(plain).join(' ')]);
add('Home','Section','/#home',['Shidan V AI machine learning automation engineer']);
add('About','Section','/#about',['Shidan V background diploma electronics introduction']);
add('Hobbies','Section','/#hobbies',data.interests);
add('Connect with me','Section','/#contact',['email send message contact get in touch']);
add('Works','Page','/works',['current work showcase examples collaboration']);
for(const p of data.projects)add(p.name,'Work','/works#'+p.slug,[p.showcase?.title,p.showcase?.body,p.summary]);
add('View CV','Page','/cv',['curriculum vitae resume résumé PDF download Shidan']);
add('Portfolio','Page','/portfolio');
add('Socials','Page','/socials',['social media profiles']);
for(const [id,label] of Object.entries({projects:'Projects',experience:'Experience',education:'Education & Courses',skills:'Skills',certifications:'Certifications & Achievements',publications:'Publications',community:'Volunteering & organizations',languages:'Languages',interests:'Interests & hobbies'})){
 add(label,'Section','/portfolio#'+id,id==='languages'?data.languages.map(l=>l.name):id==='interests'?data.interests:[])
}
for(const [key,kind] of [['projects','Project'],['experience','Experience'],['education','Education']]){
 for(const e of data[key]){
  const {name,heading,field,related}=recordInfo(e,key);
  const media=(e.medias||[]).flatMap(a=>[a.title,a.description]);
  const title=key==='experience'&&name!==heading?[heading,name].join(' · '):heading;
  const relation=related?.item;
  add(title,kind,'/portfolio/'+key+'/'+e.slug,[name,e.mode,e.type,e.location,e.standard,e.description,e.summary,e.stack,field?.name,relation?.company||relation?.institute||relation?.name,media,(e.links||[]).map(a=>a.title)])
 }
}
for(const s of data.skills)add(s.name,'Skill','/portfolio#skill-'+s._id);
for(const c of data.certifications)add(c.name,'Certificate','/portfolio#certificate-'+c._id,[c.type,c.organization,c.description]);
data.community.forEach((c,i)=>add(c.name,'Community','/portfolio#membership-'+i,[c.organization,c.role,c.summary,c.description]));
data.publications.forEach((p,i)=>add(p.title,'Publication','/portfolio#publication-'+i,[p.topic,p.summary]));
for(const [id,label,,name,handle] of profiles)add(label,'Profile','/socials#profile-'+id,[handle,name]);
fs.writeFileSync('client/assets/site-search.json',JSON.stringify(links));
export const searchButton='<button id="find-toggle" type="button" aria-label="Search site" aria-controls="finder" aria-haspopup="dialog" aria-keyshortcuts="Control+k Meta+k /">Search</button>';
export const finder=`<dialog id="finder" aria-label="Search site"><div class="finder-bar"><input type="search" autofocus autocomplete="off" spellcheck="false" aria-label="Search everything" placeholder="Search projects, skills, people…" aria-controls="matches" role="combobox" aria-autocomplete="list" aria-expanded="true"><button type="button" aria-label="Close search">×</button></div>
<div id="matches" role="listbox" aria-label="Results"></div><p id="finder-status" role="status"></p></dialog>`;
