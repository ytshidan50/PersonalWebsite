// Small interactive illustrations for Works. A single orthographic projection
// keeps the HTML controls aligned with the drawings at any screen width.
const fmt=n=>Math.round(n*10)/10;
const point=(x,y,z=0)=>[fmt(320+.95*(x-y)),fmt(110+.45*(x+y)-z)];
const list=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('');
const face=(points,colour,extra='')=>`<polygon points="${points.map(p=>point(...p)).join(' ')}" fill="${colour}" ${extra}/>`;
const top=(x,y,w,d,z,c,extra='')=>face([[x,y,z],[x+w,y,z],[x+w,y+d,z],[x,y+d,z]],c,extra);
const slab=(x,y,w,d,z,h,up,left,right)=>face([[x,y+d,z],[x+w,y+d,z],[x+w,y+d,z+h],[x,y+d,z+h]],left)+
 face([[x+w,y,z],[x+w,y+d,z],[x+w,y+d,z+h],[x+w,y,z+h]],right)+top(x,y,w,d,z+h,up);
const group=(x,y,z,s,art)=>`<g transform="translate(${point(x,y,z).join(' ')}) scale(${s})">${art}</g>`;
const tree=(x,y,s=1)=>group(x,y,0,s,`<ellipse cx="6" cy="0" rx="15" ry="5" fill="#124936" opacity=".25"/>
 <path d="M0 0v-24" stroke="#714533" stroke-width="4"/>
 <path d="M0-50Q5-50 12-23C17-4-17-4-12-23Q-5-50 0-50" fill="#1c664f"/>
 <path d="M0-50Q-5-50-12-23Q-14-13-4-11C-2-30 9-35 0-50" fill="#4e9b6e"/>`);
const grove=items=>items.map(p=>tree(...p)).join('');
const cream='#fff0cb',mint='#91cdb2',pine='#144c41';
function ground(tile='#bad6a3'){
 return slab(0,0,300,300,-20,16,'#699584','#376653','#204b45')+slab(0,0,300,300,-4,4,tile,'#83ad86','#598b76')
}
const svg=(art,label)=>`<svg viewBox="0 0 640 430" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg" stroke-linejoin="round" stroke-linecap="round">${art}</svg>`;
function building(x,y,w,d,h,roof,rows=2,window='#255868'){
 const columns=Math.floor((w-6)/12),sides=Math.floor((d-5)/12);
 return top(x+5,y+5,w+6,d+5,0,'#164d3d33')+slab(x,y,w,d,0,h,cream,'#f2d499','#d09e67')+
 list(rows,i=>{
  const z=6+i*(h-4)/rows;
  return list(columns,j=>face([[x+5+j*12,y+d,z],[x+12+j*12,y+d,z],[x+12+j*12,y+d,z+10],[x+5+j*12,y+d,z+10]],window))+
  list(sides,j=>face([[x+w,y+6+j*12,z],[x+w,y+13+j*12,z],[x+w,y+13+j*12,z+10],[x+w,y+6+j*12,z+10]],window))
 })+slab(x-2,y-2,w+4,d+4,h,5,roof,'#276553','#164637')+top(x+5,y+5,w-10,d-10,h+5,'#0c32231c')+
 slab(x+8,y+6,12,12,h+5,5,cream,'#c49062','#a8784f')
}
function road(start,vertical){
 const strip=(pos,off,len,w,col)=>vertical?top(pos,off,w,len,0,col):top(off,pos,len,w,0,col);
 return strip(start-3,0,300,27,cream)+strip(start,0,300,21,'#54796e')+
 list(19,i=>strip(start+10,i*16,10,1.5,cream))
}
function town(){
 const river='M0 148Q35 142 80 188T181 239Q225 241 232 300L197 300Q198 267 154 265T62 215Q31 1790 185Z';
 return ground()+list(11,i=>top(i*27,0,2,300,0,'#d6e7ba')+top(0,i*27,300,2,0,'#d6e7ba'))+
 `<g transform="matrix(.95 .45 -.95 .45 320 110)"><path d="${river}" fill="#64c5c6" stroke="#82aa7f" stroke-width="5"/>
 <path d="M0 155Q32 155 73 192T170 244Q216 249 224 300" stroke="#319798" stroke-width="5" fill="none"/>
 <path d="M45 183l9 6m4 4 4 3m64 49 6 2m6 2 18 3m40 13 7 6" stroke="#b0e6d0" stroke-width="3"/></g>`+
 road(98,true)+road(120,false)+road(197,true)+road(210,false)+
 list(2,i=>list(5,j=>top(93+i*101,120+j*4.6,3,2.5,0,cream)))+
 grove([[12,26,.82],[26,16,.7],[4,42,.6],[139,12,.79],[151,14,.64],[245,11,.76],[256,19,1]])+
 building(33,32,43,39,46,'#73b2a3')+building(32,84,52,23,24,'#f78e60',1)+
 building(142,35,35,32,55,'#86c3ab',3)+building(230,38,48,55,45,'#eda26a')+
 grove([[20,105,.7],[76,96,.8],[136,97,1],[151,105,.6],[267,103,.77],[288,72,.95],[279,98,.54]])+
 building(134,77,50,29,24,'#df8152',1)+list(6,i=>slab(134+i*8,106,8,6,16,4,i%2?cream:'#ed754b','#bd6343','#b65745'))+
 grove([[18,201,.6],[33,205,.69],[148,152,.7],[161,163,.86],[173,175,.6],[290,170,1]])+
 building(53,149,36,26,28,'#68aa97',1)+building(237,151,39,42,33,'#e9996c')+
 building(37,235,48,37,30,'#77b9a3',1)+building(134,242,38,29,24,'#de875d',1)+
 building(236,242,42,36,30,'#65af96',1)+
 grove([[12,240,.83],[25,261,.7],[44,282,.72],[62,287,.54],[142,289,.72],[179,280,.68],[225,285,.66],[287,259,.84],[286,278,.65]])+
 slab(101,191,13,13,0,5,'#c24d39','#953e33','#794433')+slab(103,193,9,8,5,4,'#fe9863',pine,pine)+
 slab(220,123,15,9,0,7,cream,pine,pine)
}
function pump(){
 return ground()+top(24,22,210,210,0,'#88b594')+grove([[19,56,1.4],[49,41,.9],[66,20,1],[204,18,1.6],[223,18,.88],[234,53,1.18],[270,42,1]])+
 slab(39,89,125,126,0,13,'#e8dcbe','#beac86','#a28e74')+
 `<g transform="translate(272 205)">
 <path d="M-91-105V0a91 34 0 0 0 182 0v-105" fill="#236455"/>
 <ellipse cy="-105" rx="91" ry="34" fill="#153d3a" stroke="#aad2b8" stroke-width="8"/>
 <path d="M-91-105C-91-60 91-60 91-105V0C91 46-91 46-91 0Z" fill="#e2fff1" opacity=".65"/>
 <ellipse rx="91" ry="34" fill="#238f99"/><rect class="volume" x="-91" y="-105" width="182" height="105" fill="#238f99"/><g class="tank-level"><ellipse rx="91" ry="34" fill="#73e0d5"/>
 <path d="M-37-5q20-7 40 0t35 0M-17 10q12-3 26 0" stroke="#c4f4dd" stroke-width="3" fill="none"/></g>
 <path fill="#fff7de" opacity=".27" d="M-73-84v105l20 7V-77Z"/>
 <path d="M-91 0C-91 45 91 45 91 0M-91-105V0m182 0v-105" stroke="#e5ecd2" stroke-width="6" fill="none"/>
 <path d="M60-60h12M60-45h12M60-30h12M60-15h12M60 0h12" stroke="#fff6ce" stroke-width="4"/>
 </g>`+
 slab(218,93,63,73,0,9,cream,'#d39767','#9e735a')+
 `<path d="M301 104V70L454 142V219" fill="none" stroke="#1f574e" stroke-width="20"/>
 <path d="M301 104V70L454 142V248" fill="none" stroke="#a0c3a5" stroke-width="10"/>
 <path class="pumping" d="M454 219V142L301 70V105" fill="none" stroke="#d4fff9" stroke-dasharray="10 12" stroke-width="6"/>`+
 slab(224,111,46,41,10,34,'#ffb777','#e87a4f','#bb593e')+
 `<circle cx="407" cy="240" r="19" fill="#163c34"/><circle cx="407" cy="240" r="14" fill="#f5e7c5"/>
 <path class="needle" d="M407 240l8-7" stroke="#b85238" stroke-width="4"/>`+
 grove([[30,237,.91],[50,259,.7],[75,266,.6],[250,197,1.06],[263,211,.84],[187,276,.75],[201,267,.95]])
}
function home(){
 return ground('#81ae8a')+grove([[32,32,1.6],[15,46,1.1],[226,13,1.4],[242,26,1],[273,46,1.85],[294,68,1.05]])+
 slab(56,54,187,183,0,14,cream,'#9d8262','#885d42')+
 building(71,67,155,151,99,'#29695c',2,'var(--lamps)')+
 slab(62,59,174,167,104,7,'#356e61','#1b4e44','#103c33')+
 list(18,i=>slab(62+i*4.7,59+i*4.4,174-i*9.4,167-i*8.8,111+i*3.1,3.1,'#ef915e','#dc7246','#b65337'))+
 slab(105,89,22,21,137,34,'#526461','#f5dea5','#ce9b64')+slab(102,86,28,27,171,5,cream,'#eee3c5','#a89366')+
 face([[142,219,14],[177,219,14],[177,219,66],[142,219,66]],pine)+
 slab(135,215,50,20,67,5,'#fc9e66','#c16e4b','#aa4a35')+
 list(4,i=>slab(141,232+i*10,34,10,0,14-i*3,cream,'#bead89','#978465'))+
 grove([[24,150,1.44],[36,165,.8],[27,190,1.06],[253,138,.92],[278,161,1.32],[64,269,1],[99,266,.91],[113,282,.73],[262,247,1],[274,266,.74]])+
 [[127,224],[196,224],[127,265],[196,265]].map(([x,y])=>group(x,y,0,1,'<path d="M0 0v-25" stroke="#205446" stroke-width="5"/><circle cy="-29" r="8" fill="var(--porch)"/><circle cy="-29" r="20" fill="var(--porch)" opacity=".18"/>')).join('')
}
function cycle(){
 return `<circle cx="321" cy="200" r="186" fill="var(--sky)"/>
 <circle cx="272" cy="120" r="57" fill="#ffedab"/>
 <path fill="#82b492" d="M69 287 202 130 302 227 407 78 553 287Z"/>
 <path fill="#f9efce" d="m361 143 46-65 43 63-32-18-10 12-21-9Z"/>
 <path fill="#447f6a" d="M66 298q109-152 271-38Q477 142 585 298Z"/>
 <g class="cloud" fill="#fffbeb"><path d="M260 92a21 21 0 0 1 22-22 38 38 0 0 1 72 4q37-6 39 18ZM129 151a14 14 0 0 1 17-14 25 25 0 0 1 48 4q28-4 30 10Z"/></g>
 <g class="wind" stroke="#fff7db" stroke-width="6" fill="none"><path d="M97 115h100a13 13 0 1 0-13-13M61 131h112M444 169h102a14 14 0 1 0-14-14M455 188h38"/></g>`+
 [[92,305,1.7],[119,304,1.24],[558,305,2],[531,303,1.35],[468,302,1]].map(([x,y,s])=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0v-20" stroke="#765343" stroke-width="6"/><path d="M-16-15 0-59l16 44H7L0-43l-7 28Z M-22-7 0-42 22-7Z" fill="#205949"/></g>`).join('')+`
 <path d="M60 298h520l-58 26H120Z" fill="#9bcb94"/><ellipse cx="320" cy="352" rx="204" ry="12" fill="#193d32" opacity=".21"/>
 <g fill="none" stroke="#f2e4bd" stroke-width="2">${[200,440].map(x=>`<g transform="translate(${x} 274)">${list(10,i=>`<path d="M0-72V72" transform="rotate(${i*18})"/>`)}
 <circle r="77" stroke="#142f2f" stroke-width="14"/><circle r="71" stroke-width="4"/></g>`).join('')}</g>
 <g fill="none" stroke-width="12"><path d="M263 160l47 119m89-112-7-26 37-11" stroke="#263a30"/>
 <path d="M200 274l85-85h119l-94 90zM282 189l28 90m86-109 44 104" stroke="#fa7949"/>
 <path d="M235 157h51m138-27 14-4M310 279l22 28h15" stroke="#142f2f"/><circle cx="310" cy="279" r="24" stroke="#29493c" stroke-width="7"/></g>`
}
function shop(){
 const awning=list(10,i=>`<g transform="translate(${89+46*i} 105)" fill="${i%2?'#fff0cb':'var(--fabric)'}"><path d="M0 0l${15-i*3}-53h43L46 0v15a23 23 0 0 1-46 0Z"/><path d="M0 0H46v15a23 23 0 0 1-46 0Z" fill="#0d37271c"/></g>`);
 const products=[`<path d="M-27-38l-22 18 14 22 9-7v46h52V-5l9 7 14-22-22-18-12-5q-13 18-30 0Z" fill="var(--fabric)"/>`,
 `<path d="M-18-1v-18a18 18 0 1 1 36 0v18" stroke="#372f26" fill="none" stroke-width="6"/><path d="M-34-11h68l5 49h-78Z" fill="var(--fabric)"/><path d="M-10 10h21" stroke="#fff4db" stroke-width="5"/>`,
 `<path d="M-36 9a36 36 0 0 1 72 0L-2 22Z" fill="var(--fabric)"/><path d="M-36 7h73l13 13H-5Z" fill="#204738"/><circle cy="-9" r="5" fill="#f1dfbe"/>`];
 return `<ellipse cx="320" cy="363" rx="234" ry="14" fill="#152e27" opacity=".18"/>
 <rect x="99" y="72" width="442" height="290" rx="13" fill="#ba8b5b"/><rect x="99" y="72" width="442" height="279" rx="13" fill="#f1d7a1"/>
 <rect x="116" y="130" width="408" height="194" rx="4" fill="#fff2d0"/><path d="M116 139h408v31l-408 9Z" fill="#583227" opacity=".13"/>${awning}
 ${products.map((art,i)=>`<g class="product product-${i}"><g transform="translate(${190+i*130} 223)">${art}<rect x="-24" y="62" width="48" height="7" rx="3" fill="#a58654"/></g></g>`).join('')}
 <path d="M103 326h433" stroke="#dba96d" stroke-width="9"/>`
}
export const scenes={
 map:()=>svg(town(),'Three example businesses in a riverside neighbourhood'),
 water:()=>svg(pump(),'Water level sensor and a pump connected to a tank'),
 lights:()=>svg(home(),'A house with separately controlled windows and garden lamps'),
 bike:()=>svg(cycle(),'Bicycle and changing weather conditions'),
 store:()=>svg(shop(),'A shop window with a T-shirt, bag and cap')
};
export const stops=[[71,162,42],[159,92,36],[256,263,42]].map(([x,y,z])=>point(x,y,z));
