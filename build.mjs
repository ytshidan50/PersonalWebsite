import {cvLink,cvDialog,cvPage} from './cv.mjs';
import {showcase} from './works.mjs';
import {inline} from './format.mjs';
import {profilePage} from './profiles.mjs';
import {footer} from './footer.mjs';
import {makeFolders,railway,paths,lookups,bookshelf,skillGroups,interests} from './records.mjs';
import {publications,community,languages,certifications,certDialog} from './records.mjs';
import fs from 'node:fs';
import {searchButton,finder} from './catalog.mjs';
const original=fs.readFileSync('base.html','utf8');
const glyph={
 network:'M12 2 3 7v10l9 5 9-5V7ZM3 7l9 5 9-5m-9 5v10M7.5 4.5 16.5 10v9.5m0-15L7.5 10v9.5M12 2v5m-9 10 4.5-2.5m9 0L21 17',
 school:'M2 8l10-5 10 5-10 5ZM5 10v6q7 6 14 0v-6M22 8v8M12 13v3',
 tools:'M3 21V9l6 4V9l5 3 2-9h3l2 18ZM6 17h1m4 0h1m4 0h1',
 home:'M3 10 12 3l9 7v11h-6v-7H9v7H3Z',
 about:'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21a8 7 0 0 1 16 0',
 hobbies:'M12 21 4 13C-2 6 7 0 12 6 17 0 26 6 20 13Z',
 portfolio:'M3 5h7l3 3h8v12H3Z',
 projects:'M3 5h7l3 3h8v12H3Z',
 experience:'M8 7V4h8v3M2 7h20v14H2ZM2 11l10 3 10-3M12 13v3',
 education:'M2 5q5-2 10 1 5-3 10-1v15q-5-2-10 1-5-3-10-1ZM12 6v15',
 skills:'m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16',
 interests:'M12 21 4 13C-2 6 7 0 12 6 17 0 26 6 20 13Z',
 contact:'M2 5h20v14H2ZM2 6l10 8L22 6',
 arrow:'M4 12h16m-7-7 7 7-7 7',
 open:'M5 19 19 5M6 5h13v13',
 close:'M5 5l14 14M5 19 19 5',
 chain:'M10 13a4 4 0 0 0 6 0l4-4a4 4 0 0 0-6-6l-2 2m2 6a4 4 0 0 0-6 0l-4 4a4 4 0 1 0 6 6l2-2',
 circuit:'M5 5h14v14H5ZM9 9h6v6H9ZM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14 0h3m-3-6h3',
 lead:'M15 7a3 3 0 1 1-6 0 3 3 0 1 1 6 0Zm-9 13a6 6 0 0 1 12 0M5 7a3 3 0 0 0 0 6q-3 1-3 5M19 7a3 3 0 0 1 0 6q3 1 3 5',
 lens:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6M8 10h4m-2-2v4',
 bike:'M9 16a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0Zm13 0a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0ZM5.5 16 10 8l4 8H5.5M18 16 14 5h-3m-3 3h7',
 water:'M12 2C8 8 5 11 5 15a7 7 0 0 0 14 0c0-4-3-7-7-13ZM9 15q0 3 3 3',
};
const icon=name=>{const n=Object.hasOwn(glyph,name)?name:'skills';return '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+glyph[n]+'"/></svg>'};
const heading=s=>'<h2 class="section-title">'+s+'</h2>';
const hobbyList=()=>'<ul class="interests">'+interests.map(h=>'<li class="glass">'+inline(h)+'</li>').join('')+'</ul>';
const folders=makeFolders(icon),shelf=bookshelf(icon),skills=skillGroups(icon);
const presentation='<div class="about-scene" aria-hidden="true"><img alt="" src="/assets/shidan-speaking.webp" width="1024" height="1536" loading="lazy" decoding="async"></div>';
const stage=original.slice(original.indexOf('<div id="stage">'),original.indexOf('</div></div></section>'))+'</div>';
function build(detail=false,social=false,works=false){
 // The dock follows the current document. Only the home bar lists other pages.
 const sections=works?['Works']:social?['Socials']:detail?
  ['Projects','Experience','Education','Skills','Certifications','Publications','Community','Languages','Interests']:
  ['About','Hobbies'];
 const localLink=label=>'<a href="#'+label.toLowerCase()+'"><span>'+(label==='Education'?'Education &amp; Courses':label)+'</span></a>';
 const homeLink=detail?'<a href="/"><span>Home</span></a>':localLink('Home');
 const nav=homeLink+[...sections,'Contact'].map(localLink).join('');
 const bar=homeLink+'<a href="/portfolio"><span>Portfolio</span></a>'+cvLink;
 const modules=['pages','glass'];
 if(works)modules.push('works');
 else if(detail&&!social)modules.push('portfolio','rail','books','gallery','skills','attachments');
 const preload=modules.map(name=>'<link rel="modulepreload" href="/'+name+'.js">').join('');
 const head=original.slice(0,original.indexOf('<body>')).replace('</head>',preload+'</head>').replace('<head>','<head>\n<base href="/">').replace('Shidan V | Portfolio',works?'Works | Shidan V':social?'Socials | Shidan V':detail?'Portfolio | Shidan V':'Shidan V | Machine Learning & Automation').replace('<script>try','<script>const q=new URLSearchParams(location.search);document.documentElement.dataset.palette=q.get("palette")==="lime"?"lime":"forest";try').replace("localStorage.getItem('shidan-refined-lime-theme')","(q.get('theme')||localStorage.getItem('shidan-refined-lime-theme'))");
 const heroNav=detail?'':`<nav id="hero-nav" inert class="glass" aria-label="Home navigation">${bar}</nav>`;
 const header=`<body class="${works?'detail works-page':social?'detail social-page':detail?'detail':'landing'}"><canvas class="ambient" id="field" aria-hidden="true"></canvas><header>${heroNav}<nav id="links" inert class="glass" aria-label="Main navigation">${searchButton}<div class="guide-sections">${nav}</div></nav>`+original.slice(original.indexOf('<button class="switch"'),original.indexOf('<main')).replace('</header>',finder+'</header>');
 const hero=original.slice(original.indexOf('<section class="hero"'),original.indexOf('<section id="about"'));
 const home=hero.replace('<div id="stage">','<img class="real-me" src="/assets/shidan-hoodie.png" width="1254" height="1254" alt="Shidan V in a black hoodie" decoding="async" fetchpriority="low"><div id="stage">')+original.slice(original.indexOf('<section id="about"'),original.indexOf('<section id="skills"'))+`<section class="content" id="hobbies" data-mood="Think">${heading('Hobbies')}${hobbyList()}<div class="actions"><a class="btn glass secondary" href="/portfolio#interests">More about my interests ${icon('arrow')}</a></div></section>`;
 const folio=`<section id="projects" class="content" data-mood="Celebrate"><div class="portfolio-heading"><h1 class="section-title"><a class="anchor" href="#projects">Projects</a></h1>${cvLink}</div><div class="folders">${folders}</div></section>
 <section id="experience" class="content" data-mood="Nod">${heading('Experience')}${railway(icon)}</section>
 <section id="education" class="content" data-mood="Think">${heading('Education &amp; Courses')}<div class="library"><div class="shelf">${shelf}</div></div></section>
 <section id="skills" class="content" data-mood="Nod">${heading('Skills')}<div class="subjects" id="skill-index">${skills}</div></section>
 <section class="content" id="certifications" data-mood="Celebrate">${heading('Certifications &amp; Achievements')}${certifications}</section>
 <section class="content" id="publications" data-mood="Think">${heading('Publications')}${publications}</section>
 <section class="content" id="community" data-mood="Listen">${heading('Volunteering &amp; organizations')}${community}</section>
 <section class="content" id="languages" data-mood="Nod">${heading('Languages')}${languages}</section>
 <section class="content" id="interests" data-mood="Think">${heading('Interests &amp; hobbies')}${hobbyList()}</section>`;
 const content=(works?showcase:social?profilePage:detail?folio:home).replace('<h2 class="section-title">About</h2>','<h2 class="section-title"><a class="anchor" href="#about">About</a></h2>'+presentation).replace('Click me for a walkthrough','Curious?').replaceAll('.</p>','</p>')
 .replace(/(<(?:section|div) [^>]*?id="([a-z-]+)"[^>]*>)(<h[12] class="section-title">)([^<]+)(<\/h[12]>)/g,'$1$3<a class="anchor" href="#$2">$4</a>$5')
 .replace('<h1>SHIDAN <span class="accent">V</span></h1>','<h1><a class="anchor" href="#home">SHIDAN <span class="accent">V</span></a></h1>');
 const compact=detail?'<div id="portrait" hidden>'+stage.replace('Click me for a walkthrough','Curious?')+'</div>':'';
 const extra=detail&&!social&&!works?lookups(icon)+certDialog:'';
 return head+header+'<main class="shell">'+content+compact+extra+'</main>'+'<canvas id="fx" aria-hidden="true" hidden></canvas><script type="module" src="site.js"></script>'+footer+cvDialog+'</body></html>';
}
fs.mkdirSync('client/cv',{recursive:true});
fs.writeFileSync('client/cv/index.html',cvPage);
const folio=build(true).replace(/^ +$/gm,'');
fs.writeFileSync('client/index.html',build());
fs.mkdirSync('client/works',{recursive:true});
fs.writeFileSync('client/works/index.html',build(true,false,true));
fs.mkdirSync('client/socials',{recursive:true});
fs.writeFileSync('client/socials/index.html',build(true,true));
for(const path of ['portfolio',...paths]){
 fs.mkdirSync('client/'+path,{recursive:true});fs.writeFileSync('client/'+path+'/index.html',folio)
}
// Retain a working link in static exports as well as on the worker.
const formerExam='client/portfolio/education/ef-set-english';
fs.mkdirSync(formerExam,{recursive:true});
fs.writeFileSync(formerExam+'/index.html','<!doctype html><html lang="en"><meta charset="utf-8"><title>EF SET English Certificate</title><meta http-equiv="refresh" content="0;url=/portfolio#certifications"><a href="/portfolio#certifications">Certifications &amp; Achievements</a></html>\n');
