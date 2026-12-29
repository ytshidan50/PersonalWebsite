import assert from 'node:assert/strict';
import {database} from './local-db.mjs';
import worker from './dist/server/index.js';
import {paths,bookshelf,education,certDetail} from './records.mjs';
import {ride,manualStop,rideTime,cleared,HOLD_MS,IDLE_MS} from './client/rail.js';
import fs from 'node:fs';
const data=JSON.parse(fs.readFileSync('content.json','utf8'));
const site='https://local.test',env={INBOX_OWNER:'owner@example.org',DB:database()};
const read=(path,headers={})=>worker.fetch(new Request(site+path,{headers}),env);
const send=(d={},origin=site)=>worker.fetch(new Request(site+'/api/contact',{method:'POST',headers:{'content-type':'application/json',origin},body:JSON.stringify({email:'test@example.org',subject:'Hello',message:'<b>Message</b>',...d})}),env);
const inbox=addr=>read('/inbox',addr?{'oai-authenticated-user-email':addr}:{});
for(const part of ['','portfolio',...paths])assert.equal((await read('/'+part)).status,200,part);
assert.equal((await read('/socials')).status,200);
assert.equal((await read('/portfolio/education/ef-set-english')).headers.get('location'),site+'/portfolio#certifications');
assert.equal((await read('/api/contact')).status,405);
assert.equal((await send({},'https://elsewhere.test')).status,403);
for(const body of [{email:'broken'},{email:'foo@example.org\r\nbcc:foo@fake.com'},{subject:'hey\nhello'},{subject:' '},{subject:'x'.repeat(141)},{message:[]},{message:'x'.repeat(3001)},{website:'bot'},{to:'somebody@example.org'}]){
 assert.equal((await send(body)).status,422)
}
assert.equal((await send({message:'x'.repeat(17000)})).status,400);
assert.equal((await inbox()).status,404);
assert.equal((await inbox('another@example.org')).status,404);
assert.match(await (await inbox(env.INBOX_OWNER)).text(),/No messages yet/);
const receipt=await send({subject:undefined});
assert.equal(receipt.status,201);
assert.deepEqual(await receipt.json(),{received:true});
assert.equal((await send({subject:undefined})).status,429);
const result=await inbox(env.INBOX_OWNER);
assert.match(result.headers.get('cache-control'),/no-store/);
const html=await result.text();
assert(html.includes('Website enquiry'));
assert(html.includes('&lt;b&gt;Message&lt;/b&gt;')&&html.includes('Inbox only')&&!html.includes('<b>Message</b>'));
const realFetch=globalThis.fetch;
try{
 Object.assign(env,{CF_ACCOUNT_ID:'id',CF_EMAIL_TOKEN:'test',CONTACT_FROM:'web@example.org',CONTACT_TO:'admin@example.org'});
 let sent;
 globalThis.fetch=async(url,options)=>{
  sent=JSON.parse(options.body);
  return Response.json({success:true,result:{delivered:[env.CONTACT_TO]}})
 };
 assert.equal((await send({subject:'Forward'})).status,201);
 assert.equal(sent.to,env.CONTACT_TO);
 assert.equal(sent.from,env.CONTACT_FROM);
 assert.equal(sent.reply_to,'test@example.org');
 assert.match(await (await inbox(env.INBOX_OWNER)).text(),/Email delivered/);
 globalThis.fetch=async()=>{throw Error('Offline')};
 assert.equal((await send({subject:'Still visible'})).status,201);
 assert.match(await (await inbox(env.INBOX_OWNER)).text(),/Email unconfirmed/);
 assert.equal((await send({subject:'Number four'})).status,201);
 assert.equal((await send({subject:'Number five'})).status,429);
}finally{globalThis.fetch=realFetch}
assert.equal(HOLD_MS,3000);assert.equal(IDLE_MS,4000);
for(const screen of [375,806,1280,3100]){
 const line={gate:2700,stop:183,width:56,screen,max:Math.max(0,2810-screen)};
 let previous=ride(0,line);
 assert.equal(previous.camera,line.max);
 assert.equal(previous.emerge,0);
 for(let i=1;i<=500;i++){
  const current=ride(i/500,line);
  assert(current.camera<=previous.camera&&current.x<=previous.x&&current.emerge>=previous.emerge);
  previous=current
 }
 assert.equal(previous.camera,0);assert.equal(previous.x,line.stop)
}
const portfolio=await (await read('/portfolio')).text();
const order=['education','skills','certifications'].map(id=>portfolio.indexOf('id="'+id+'"'));
assert(order[0]>0&&order[1]>order[0]&&order[2]>order[1]);
for(const c of data.certifications)assert(portfolio.includes(c.name.replaceAll('&','&amp;')));
const inside=[...bookshelf(()=>'<svg></svg>').matchAll(/class="pages">(.+?)<\/span>\s*<span class="hinge"/g)];
assert.equal(inside.length,education.length);
for(const [i,entry] of inside.entries())assert(!entry[1].includes(education[i].standard));
console.log('Passed train movement, course interiors, awards, routing, form validation, inbox privacy, limits and simulated forwarding')
import {idleRotation,heroClips} from './client/idle.js';
for(const pick of [0,.35,.61,.9999]){
 const idle=idleRotation(()=>pick);
 idle.stop(0);idle.activity(2800);
 assert.equal(idle.sample(6800),undefined);
 const first=idle.sample(6900);
 assert(first&&first.clip!=='Phone');
 assert(idle.sample(7500).phase>0);
 assert.equal(idle.sample(10150),undefined);
 let history=[first.clip],clock=10150;
 for(let i=0;i<19;i++){
  clock+=10500;
  const next=idle.sample(clock);
  assert(next&&next.phase===0&&next.clip!==history.at(-1));
  history.push(next.clip);
  assert(idle.sample(clock+550).phase>0);
  if(next.clip==='Phone'){
   idle.activity(clock+900);
   assert(idle.sample(clock+1200).phase<.55)
  }else if(i%2)idle.stop(clock+600);
  assert.equal(idle.sample(clock+3400),undefined);
  clock+=3400
 }
 for(let k=0;k<history.length;k+=4)assert.deepEqual(new Set(history.slice(k,k+4)),new Set(heroClips))
}
const rig=fs.readFileSync("dist/client/assets/Shidan-Portfolio.glb");
const info=JSON.parse(rig.subarray(20,20+rig.readUInt32LE(12)).toString());
for(const clip of heroClips){
 assert(info.animations.some(a=>a.name===clip));
 assert(fs.statSync('dist/client/assets/Hero'+clip+'.webp').size>10000)
}
for(const screen of [320,375,540,840,1280,1660,2560]){
 const line={gate:2747,stop:screen<740?178:262,width:56,screen,max:2810-screen};
 let x=Infinity;
 for(let frame=0;frame<=1000;frame++){
  const v=ride(frame/1000,line),screenX=v.x-v.camera;
  assert(screenX<=x+.00001,'camera moved too fast');
  assert(screenX>=0&&screenX<=screen);
  x=screenX;
 }
 assert.equal(x,line.stop)
}
console.log('Passed shuffle, interruptions, fallback sheets and seven viewport sizes')
const route={gate:2700,stop:192,width:56,screen:850,max:1950,duration:16600,stops:[192,615,1041,1415,1810,2165,2585]};
for(let i=0;i<40;i++){
 const p=ride(i/40,route);
 assert(Math.abs(rideTime(p.x,route)-i/40*route.duration)<.01);
}
let position=route.gate;
for(let left=route.max;left>=0;left-=5){
 const target=manualStop(position,left,route);
 assert(target<=position);
 if(left<route.max)assert(position>target&&position-target<7,'Smooth scrolling between stations');
 assert(target>=left&&target<=left+route.screen);
 position=target;
}
assert.equal(position,route.stop);
assert.equal(manualStop(1415,route.max,route),1415);
for(const count of [0,1,2,4]){
 const images=Array.from({length:count},(_,i)=>i%2?{src:'/assets/rest.webp',alt:'<Second>'}:'/assets/rest.webp');
 const rendered=certDetail({...data.certifications[0],images,source:education[0]._id});
 assert.equal((rendered.match(/<img /g)||[]).length,count);
 assert.equal(rendered.includes('class="page-controls"'),count>1);
 assert.equal(rendered.includes('data-page="-1" disabled'),count>1);
 assert(rendered.includes('data-item="education-')&&!rendered.includes('<Second>'));
}
console.log('Passed forward-only continuous tracking, resume timing, source links and zero to four certificate pages')

assert(!cleared(500,526,56));assert(!cleared(500,537,56));assert(cleared(500,540,56));
console.log('Passed partial engine visibility, two-field contact form and site search destinations');
import {liftFrame,durationMs} from './client/lift.js';
for(const docked of [true,false]){
 for(const [height,size] of [[568,69],[780,82],[960,100],[1390,100]]){
  const duration=durationMs(docked);
  const sample=t=>liftFrame(duration*t,docked,height,size);
  assert.equal(sample(0).offset,0);
  let last=sample(0);
  for(let i=1;i<=180;i++){
   const frame=sample(i/180);
   assert(frame.offset>=last.offset && frame.offset<=height);
   assert(frame.pose>=last.pose&&frame.shine>=last.shine);
   assert.equal(frame.done,i===180);
   last=frame
  }
  assert.equal(sample(1).offset,height);
  assert.deepEqual(sample(1),sample(Infinity));
  assert(sample(.15).offset<sample(.65).offset-sample(.5).offset);
  if(docked){
   assert(sample(.41).offset<=size*.27+4);
   assert.equal(sample(.41).shine,0);
   assert(sample(.7).shine>0);
  }
 }
}
const landing=await (await read('/')).text();
const about=landing.split('<section id="about"')[1].split('</section>')[0];
assert.match(landing,/<img class="real-me" src="\/assets\/shidan-hoodie\.png"/);
const hoodie=fs.readFileSync('dist/client/assets/shidan-hoodie.png');
assert.equal(hoodie.toString('hex',0,8),'89504e470d0a1a0a');
assert.equal(hoodie[25],6,'The hero portrait must have an alpha channel');
assert.match(landing,new RegExp('class="real-me"[^>]+width="'+hoodie.readUInt32BE(16)+'" height="'+hoodie.readUInt32BE(20)+'"'));
assert.match(fs.readFileSync('dist/client/style.css','utf8'),/#portrait \.real-me\{[^}]*object-fit:contain/);
console.log('Passed the transparent hoodie portrait and uncropped frame checks');
assert.equal(about.split('shidan-speaking.webp').length,2);
assert(about.includes('class="about-scene" aria-hidden="true"><img alt=""'));
assert(!about.includes('about-speaker'));
console.log('Passed container-width About background and synchronized glass lift checks')

import {panEngine,trackEngine} from './client/rail.js';
import {moveTab,restoreWindows} from './client/skills.js';
import {rich,inline,plain} from './format.mjs';
import {experienceTemplate as detailExample} from './records.mjs';
for(const [fromX,fromLeft] of [[1612,1178],[659,475],[225,18]]){
 let engine=fromX;
 for(let k=0;k<=120;k++){
  const destination=manualStop(engine,fromLeft*(1-k/120),route,fromLeft,fromX);
  const current=trackEngine(engine,destination,k===25?240:16);
  assert(current<=engine&&current>=destination&&engine-current<48);
  engine=current
 }
 for(let i=0;i<130;i++)engine=trackEngine(engine,route.stop,16);
 assert.equal(engine,route.stop)
}
const ids=['a','b','c','d'];
let layout=restoreWindows(null,ids);
assert.deepEqual(layout.map(g=>g.tabs),[ids]);
layout=moveTab(layout,'b',-1);
layout=moveTab(layout,'c',1,'b');
layout=moveTab(layout,'d',0,'a');
assert.deepEqual(layout.map(g=>g.tabs),[['d','a'],['c','b']]);
assert.deepEqual(restoreWindows(JSON.parse(JSON.stringify(layout)),ids).map(g=>g.tabs),layout.map(g=>g.tabs));
layout=moveTab(moveTab(layout,'b',0),'c',0,'b');
assert.deepEqual(layout.map(g=>g.tabs),[['d','a','c','b']]);
assert.deepEqual(restoreWindows([{tabs:['a','d','a','old']},null,{tabs:['d','c']}],ids).map(g=>g.tabs),[['a','d','b'],['c']]);
assert.equal(rich('First\n- One\n  * Inside\n- Two\nLast'),'<div class="prose"><p>First</p><ul><li>One<ul><li>Inside</li></ul></li><li>Two</li></ul><p>Last</p></div>');
assert.equal(plain('[Label](https://example.org/)'),'Label');
assert(!inline('[bad](javascript:alert(1)) <script>').includes('<a'));
assert(!inline('[bad](data:text/html,evil)').includes('<a'));
assert(inline('[Read](https://example.org/a_(b))').includes('href="https://example.org/a_(b)"'));
const sample=detailExample({slug:'demo',specialization:'[Engineer](https://example.org/)',company:'Employer',type:'Full-time',mode:'Remote',location:'Kochi',description:'Line\n- First\n  * Nested',links:[{title:'Live',link:'https://example.org/live'},{title:'GitHub',link:'https://github.com/'},{title:'Unsafe',link:'javascript:foo'},{title:'No URL',link:''}],medias:[
 {title:'[Results](/portfolio)',images:['/assets/rest.webp',{src:'/assets/rest.webp',alt:'Another view'}]},
 {description:'- One more',images:['/assets/rest.webp','/assets/rest.webp']},{}
]});
assert(sample.includes('Kochi · Remote')&&sample.includes('>Engineer</a>')&&sample.includes('>Results</a>')&&sample.includes('First<ul><li>Nested'));
assert.equal(sample.match(/class="photo-controls"/g).length,2);
assert.equal(sample.match(/class="attachment"/g).length,2);
assert(sample.indexOf('Nested')<sample.indexOf('class="attachment"'));
console.log('Passed tab detaching, order, restore, merge, compact rich text, attachment rows and manual rail damping')

for(const distance of [1,20,60,420,1050,route.max]){
 const old=route.stops.at(-1),left=route.max-distance;
 const target=manualStop(old,left,route);
 const x=panEngine(old,target,-distance);
 assert(x>=target&&x<=old);
 assert.equal(x-left,old-route.max);
 assert.equal(panEngine(x,x,distance),x)
}
console.log('Passed camera compensation for slow scrolling and fast swipes')
assert.equal(plain('[Text]\\(url)'),'Text');

import {credential} from './records.mjs';
for(let i=0;i<11;i++){
 const row=credential({...data.certifications[0],images:[{src:'/assets/rest.webp'},'/assets/station.webp']},i,11);
 assert(row.includes('--priority:'+(11-i)+';'));
 assert.equal((row.match(/class="print-scan"/g)||[]).length,1);
 assert(!row.includes('station.webp'))
}
console.log('Passed display order and first-page thumbnails for eleven certificates')

assert(sample.indexOf('data-copy')<sample.indexOf('post-title'));
assert(sample.indexOf('record-links')>sample.lastIndexOf('class="attachment"'));
assert(sample.includes('>Live</a>')&&sample.includes('>GitHub</a>')&&!/Unsafe|No URL/.test(sample));
import {fitsHero} from './client/hero.js';
const ready={ready:true,inFrame:true,turning:false,barBottom:90,copyTop:150,bubbleTop:106,shown:false};
assert(fitsHero(ready));
for(const blocked of [{ready:false},{inFrame:false},{turning:true},{copyTop:105},{bubbleTop:104},{shown:true,bubbleTop:99}]){
 assert(!fitsHero({...ready,...blocked}))
}
assert(fitsHero({...ready,shown:true,bubbleTop:101}));
assert((await (await read('/')).text()).includes('id="hero-nav" inert'));
const work=await (await read('/portfolio')).text();
assert(work.includes('class="story-toggle"')&&work.includes('aria-controls="service-1"')&&work.includes('class="service-art"'));
console.log('Passed hero readiness and clearance, story controls and record link placement')

import {checkBookInput} from './books.test.mjs';
checkBookInput();
const sheet=fs.readFileSync('client/style.css','utf8');
import {lensProfile} from './client/lens.js';
import {recordInfo} from './records.mjs';
assert(!sheet.includes('var(--reflection)')&&sheet.includes('var(--bend,)'));
assert(sheet.includes('-webkit-tap-highlight-color:transparent')&&sheet.includes('a:focus-visible,button:focus-visible'));
for(const [w,h,r] of [[200,110,18],[150,50,99],[760,540,26]]){
 const map=lensProfile(w,h,r);
 const sample=(x,y,c)=>map.displacement[(Math.floor(y*map.h)*map.w+Math.floor(x*map.w))*4+c];
 for(const c of [0,1])assert(Math.abs(sample(.5,.5,c)-128)<=1);
 assert(sample(0,.5,0)>175&&sample(.999,.5,0)<80);
 assert(sample(.5,0,1)>175&&sample(.5,.999,1)<80);
 assert(Math.abs(sample(.5,0,0)-128)<2);
 const x=Math.min(r,h/2)*.31/w,y=Math.min(r,h/2)*.31/h;
 assert(sample(x,y,0)>150&&sample(x,y,1)>150);
 assert.equal(sample(.5,.5,2),0);
 for(const [x,y] of [[0,.5],[.999,.5],[.5,0],[.5,.999]])assert(sample(x,y,2)>15);
}
for(const kind of ['projects','experience','education'])for(const entry of data[kind]){
 const {field}=recordInfo(entry,kind);
 const key=kind+'-'+entry.slug;
 const link=work.split('data-item="'+key+'"')[1].split('</a>')[0];
 const popup=work.split('<template id="'+key+'">')[1].split('</template>')[0];
 if(field){
  const name=inline(field.name);
  assert(link.includes('class="field-label"')&&link.includes(name),key+' missing caption');
  assert(popup.split('class="byline">')[1].split('</div>')[0].includes(name),key+' missing field in detail');
 }else assert(!link.includes('class="field-label"'));
 if(kind==='projects'){
  const file='/assets/projects/'+entry.slug+'.svg';
  assert(link.includes('class="flap"')&&link.includes('class="paper p3"'));
  assert.equal(link.includes('src="'+file+'"'),Boolean(entry.illustrated&&fs.existsSync('client'+file)))
 }
}
console.log('Passed touch, drag, keyboard, curved glass geometry, folder previews and record fields')

for(const [side,sibling] of Object.entries({t:'b',b:'t',l:'r',r:'l'})){
 const base=restoreWindows(null,ids);
 const pair=moveTab(base,'b',0,null,side);
 assert.equal(pair.find(g=>g.active==='b').slot,side);
 assert.equal(pair.find(g=>g.active==='a').slot,sibling);
 const target=pair.findIndex(g=>g.active==='a');
 const three=moveTab(pair,'c',target,null,'t');
 assert.equal(three.find(g=>g.active==='c').slot,sibling+'t');
 three[0].minimized=true;
 assert.deepEqual(restoreWindows(JSON.parse(JSON.stringify(three)),ids),three);
 const two=moveTab(three,'c',three.findIndex(g=>g.active==='b'));
 assert.deepEqual(two.map(g=>g.slot),pair.map(g=>g.slot));
 const swapped=moveTab(two,'a',two.findIndex(g=>g.active==='b'),null,'l');
 assert.deepEqual(swapped.flatMap(g=>g.tabs).sort(),ids);
 assert.deepEqual(base[0].tabs,ids)
}
assert.deepEqual(restoreWindows([{tabs:['a'],slot:'l'},{tabs:['b'],slot:'l'}],ids).map(g=>g.slot),['l','r']);
for(const logo of ['signos','ncc']){
 const path='/assets/brand/'+logo+'.svg';
 assert(work.includes(path));
 const svg=fs.readFileSync('client'+path,'utf8');
 assert(svg.includes('<path')&&!/<image|<text\b/.test(svg))
}
console.log('Passed four-sided docking, nested splits, compact restore, legacy migration and vector logos')

assert(!/\.story\[data-open=true\] \.service-art|\.story:hover \.service-art/.test(sheet));
assert(sheet.includes('#skill-index,.skill-split{display:flex;align-items:stretch;'));
assert(!sheet.includes('#portrait.loading')&&!sheet.includes('@keyframes loading'));
assert(!fs.readFileSync('client/index.html','utf8').includes('id="portrait" class="glass loading"'));

import {renderSize} from './client/resolution.js';

assert.deepEqual(renderSize(330,210,3),[990,630]);
assert.deepEqual(renderSize(82,82,4),[246,246]);
assert.deepEqual(renderSize(320,220,1),[320,220]);
for(const size of [[470,330,3],[1600,1200,4]]){
 const [w,h]=renderSize(...size);
 assert(w*h<822000 && Math.abs(w/h-size[0]/size[1])<.005);
}
// WebGL transfer must restore the exact original mesh, textures and clips.
const packedRig=fs.readFileSync('dist/client/assets/shidan-model.bin');
assert(packedRig.length<rig.length);
const decoded=await new Response(new Response(packedRig).body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
assert.equal(Buffer.compare(Buffer.from(decoded),rig),0);
console.log('Avatar model verified byte for byte, '+rig.length+' to '+packedRig.length+' bytes');

// Direct entries only request their own interactive features.
for(const [route,page] of [['/','home'],['/portfolio','portfolio'],['/works','works'],['/socials','socials']]){
 const pageText=await (await read(route)).text();
 assert.equal((pageText.match(/id="field"/g)||[]).length,1);
 assert(!pageText.includes('ambient.js'));
 for(const module of ['rail','skills','books','portfolio','gallery','attachments','works']){
  assert.equal(pageText.includes('href="/'+module+'.js"'),module==='works'?page==='works':page==='portfolio')
 }
}
const routing=fs.readFileSync('client/pages.js','utf8');
assert(!/from ['"]\.\/(?:gallery|portfolio|works)\.js['"]/.test(routing));
assert(routing.includes("import('./portfolio.js')")&&routing.includes("import('./works.js')"));

// No card may chase scrolling with a previous frame's pixels.
const ambientSource=fs.readFileSync('client/glass.js','utf8');
const lensSource=fs.readFileSync('client/lens.js','utf8');
const movement=ambientSource.split('export function optics(')[1].split('const watcher=')[0];
assert(!/getImageData|putImageData|getBoundingClientRect|drawImage|clearRect|fillRect/.test(movement));
assert(!/ambient\.js|paintNetwork|paintCircuit|light-optics/.test(ambientSource+sheet));
assert(movement.includes('if(!moving||')&&movement.includes('field.style.translate'));
assert(!lensSource.includes('subtree:true'));
assert(!/getImageData|getBoundingClientRect|requestAnimationFrame/.test(lensSource));
assert.equal(lensSource.match(/svg\('feDisplacementMap'/g)?.length,1);
assert(lensSource.includes("'flood-color':'#808000'")&&lensSource.includes("in2:'neutral'"));
assert(!sheet.includes('.glass-rim'));
const lensSelector=lensSource.match(/const selector='([^']+)'/)[1];
assert(!/(^|,)\.glass\b|skill|sign/.test(lensSelector));
assert(!lensSource.includes('setTimeout'));
assert(sheet.includes('animation-timeline:scroll(root)'));
assert(sheet.includes('#skill-index .skill-chips .glass{'));
assert(!/canvas\.(circuit|neural|depth)|line-travel/.test(sheet));
const skillsSource=fs.readFileSync('client/skills.js','utf8');
assert(!skillsSource.includes('ghost.offsetWidth'));
assert(skillsSource.includes('if(!frame)frame=requestAnimationFrame(dragFrame)'));
assert(sheet.includes('colour-travel')&&sheet.includes('var(--bend,')&&sheet.includes('var(--front-bend,'));
// Opposite edges should bend equally, even on fractional-pixel layouts
// and scaled-down maps. Unused pixels must have a neutral offset.
for(const [w,h,r] of [[83,33,13],[328,183,16],[377,121,20],[1220,492,23]]){
 const a=lensProfile(w,h,r),d=a.displacement;
 assert(a.w*a.h<181000);
 for(let i=0;i<d.length;i+=4){
  const j=d.length-4-i;
  assert(Math.abs(d[i]+d[j]-255)<=1&&Math.abs(d[i+1]+d[j+1]-255)<=1);
  assert.equal(d[i+3],255);
  assert.equal(d[i+2],d[j+2]);
 }
 const mid=4*(Math.floor(a.h/2)*a.w+Math.floor(a.w/2));
 assert.deepEqual([...d.subarray(mid,mid+4)],[128,128,0,255])
}
const socials=await (await read('/socials')).text();
assert.equal((socials.match(/class="social-face glass"/g)||[]).length,socials.match(/class="social-piece"/g).length);

assert(work.includes('<summary class="glass">'));
for(const m of work.matchAll(/<span data-skill="[^"]+"[^>]*>/g))assert(m[0].includes('class="glass"'));
console.log('Passed live backdrop, neutral padding, single displacement and skill glass checks');
import {discussion,pumpState} from './client/works.js';
const showcaseHTML=await (await read('/works')).text();
assert.equal(showcaseHTML,await (await read('/works/')).text());
assert.equal((await worker.fetch(new Request(site+'/works',{method:'HEAD'}),env)).status,200);
assert(showcaseHTML.includes('class="explorer"'));
assert.equal((showcaseHTML.match(/data-file=/g)||[]).length,data.projects.length);
assert.equal((showcaseHTML.match(/class="work-file-page"/g)||[]).length,data.projects.length);
assert.equal((showcaseHTML.match(/class="work-file-page"[^>]*hidden/g)||[]).length,data.projects.length-1);
assert(showcaseHTML.includes('data-show="notes"')&&showcaseHTML.includes('data-show="preview"'));
assert.equal((showcaseHTML.match(/data-step-work=/g)||[]).length,2);
assert.equal((showcaseHTML.match(/data-discuss=/g)||[]).length,data.projects.length);
const catalog=JSON.parse(fs.readFileSync('client/assets/site-search.json','utf8'));
for(const project of data.projects){
 const chapter=showcaseHTML.split('id="'+project.slug+'"')[1].split('</article>')[0];
 assert(showcaseHTML.includes('href="#'+project.slug+'" data-file="'+project.slug+'"'));
 assert(chapter.includes('data-view="notes"')&&chapter.includes('data-view="preview"'));
 assert(chapter.includes('Skills used')&&chapter.includes('class="work-actions"'));
 assert(chapter.includes('href="/portfolio/projects/'+project.slug+'"'));
 assert(chapter.includes('data-discuss="'+project.name+'" href="#contact"'));
 if(project.showcase?.demo)assert(chapter.includes('data-demo="'+project.showcase.demo+'"'));
 assert(catalog.some(([,kind,url])=>kind==='Work'&&url==='/works#'+project.slug))
}
const enquiry=discussion('A small shop','', 'ScoutLead');
assert(enquiry.endsWith('A small shop')&&enquiry.includes('ScoutLead'));
assert.equal(discussion(enquiry,'ScoutLead','ScoutLead'),enquiry);
const changed=discussion(enquiry,'ScoutLead','Borewell Automation');
assert(changed.includes('Borewell Automation')&&!changed.includes('ScoutLead')&&changed.endsWith('A small shop'));
assert.equal(discussion('x'.repeat(3000),'','ScoutLead'),'x'.repeat(3000));
assert(pumpState(25,false)&&pumpState(89,true)&&!pumpState(90,true)&&!pumpState(26,false));
for(const [i,c] of data.community.entries()){
 const article=portfolio.split('id="membership-'+i+'"')[1].split('</article>')[0];
 assert(article.split('class="story-more"')[0].includes(inline(c.summary)));
 assert(article.split('class="story-more"')[1].includes(inline(c.description)))
}
console.log('Passed visible volunteering summaries, Works routes, all project links, pump cutoffs and draft preservation')
