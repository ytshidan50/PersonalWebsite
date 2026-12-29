// A single temporary canvas for the reference's 16 x 16 charge and expanding smoke.
const root = document.documentElement, button = document.querySelector('#theme-toggle');
const canvas = document.querySelector('#fx');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let busy = false;
const delay = ms => new Promise(resolve=>setTimeout(resolve,ms));
const event = (name, detail) => window.dispatchEvent(new CustomEvent('avatar-tnt-'+name,{detail}));
function sync(){
  const d = root.dataset.theme==='dark';
  button.setAttribute('aria-label',d?'Switch to light theme':'Switch to dark theme');
  button.setAttribute('aria-pressed',String(d));
}
sync();
function face(){
  const img=document.createElement('canvas');img.width=img.height=16;
  const c=img.getContext('2d');
  const red=[['#dc574d','#eb5145','#e33631','#be2426'],['#dd4c40','#f44534','#e32d25','#b21d1d'],['#d73a2e','#f53528','#cf1b14','#a21919']];
  for(let y=0;y<16;y++)for(let x=0;x<16;x++){
    c.fillStyle=red[y===0?0:y===11?2:1][x%4];c.fillRect(x,y,1,1);
  }
  c.fillStyle='#d4d4d4';c.fillRect(0,5,16,6);
  c.fillStyle='#b5b3b5';for(let i=0;i<16;i++)c.fillRect(i,[0,3].includes(i%4)?10:9,1,1);
  c.fillStyle='#050505';
  ['111010010111','010011010010','010010110010','010010010010'].forEach((s,y)=>{
    [...s].forEach((b,x)=>{if(b==='1')c.fillRect(x+2,y+6,1,1)});
  });
  return img;
}
const block=face();
function view(){
  const w=innerWidth,h=innerHeight;
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.clearRect(0,0,w,h);return ctx;
}
function tween(ms,paint){
  return new Promise(resolve=>{
    let start;
    function next(t){
      start??=t;
      const f=Math.min(1,(t-start)/ms);
      paint(f);
      if(f<1)requestAnimationFrame(next);else resolve();
    }
    requestAnimationFrame(next);
  })
}
async function drop(){
  let at;
  const box=button.getBoundingClientRect(),startX=box.left+box.width/2,sy=box.bottom+20;
  await tween(1780,f=>{
    const ctx=view(), t=f*1.78, sz=innerWidth<600?48:64;
    const c=Math.min(t/.95,1),b=Math.min(1,Math.max(0,(t-.95)/.23));
    const endX=Math.min(innerWidth-sz*.65,Math.max(sz*.65,startX-Math.min(68,innerWidth*.112)));
    const x=Math.round(startX+(endX-startX)*c);
    const impulse=Math.min(251,innerHeight*.45);
    const spring=t<1.17?1:1+.056*Math.sin((t-1.17)*26)+.21*Math.pow((t-1.17)/.61,4);
    const side=Math.round(sz*spring);
    // Ballistic arc and one short rebound, always pinned to the live viewport.
    const y=Math.round(sy+(innerHeight-side/2-sy)*c*c-impulse*c*(1-c)-76*b*(1-b));
    const left=Math.round(x-side/2),top=Math.round(y-side/2);
    ctx.drawImage(block,left,top,side,side);
    if(Math.floor(t/.203)%2===1){ctx.fillStyle='rgba(255,255,255,.79)';ctx.fillRect(left,top,side,side)}
    at={x,y};
  });
  return at;
}
// Rasterized lobes change from solid smoke to cracked shells to thin crescents.
// Keep silhouettes and tones restricted to the incoming theme.
function smoke({x,y},light){
  const colors=root.dataset.palette!=="lime"?(light?["#f3eadb","#fff6e8","#efe3d0","#dfd6c6","#cec9b9"]:["#101f1a","#172a22","#23392e","#2d493b","#3b584b"]):light?['#f7faf4','#edf4e8','#dfe9d9','#c8d4c4','#aab9a8']:['#080f06','#11180e','#1d251a','#2b3526','#445040'];
  const k=Math.min(1,innerWidth/590),dots=[];
  for(let i=0;i<20;i++){
    const theta=Math.PI*(.035+.93*((i*.61803)%1)),spread=k*(i<8?45+Math.random()*94:115+Math.random()*171);
    dots.push({a:theta,r:spread,s:(i<8?72+Math.random()*53:36+Math.random()*46)*k,
       delay:i<2?0:Math.random()*.21,life:.48+Math.random()*.29,c:i%4,tilt:Math.random()*6.28});
  }
  const cell=innerWidth<550?4:6;
  return tween(895,f=>{
    const ctx=view();
    for(const d of dots){
      const age=(f-d.delay)/d.life;if(age<0||age>=1)continue;
      const t=Math.floor(age*13)/13,travel=1-(1-t)**3;
      const cx=x+d.r*Math.cos(d.a)*travel, cy=y-(d.r*Math.sin(d.a)+26)*travel-33*k*t;
      const R=Math.round(d.s*(.34+1.1*t-.39*t*t)/cell),inner=Math.max(0,(t-.14)*1.51);
      ctx.globalAlpha=Math.min(1,(1-age)*4);
      for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){
        const u=i/R,v=j/R,dist=u*u+v*v;
        if(dist>1.03+.061*Math.sin(i*24+j*67+d.tilt))continue;
        if(inner>0&&(u-.245*Math.sin(d.tilt))**2+(v-.245*Math.cos(d.tilt))**2<inner**2)continue;
        ctx.fillStyle=colors[Math.min(4,d.c+(dist>.8?1:0))];
        ctx.fillRect((Math.round(cx/cell)+i)*cell,(Math.round(cy/cell)+j)*cell,cell,cell);
      }
    }
    ctx.globalAlpha=1;
  });
}
async function reveal(pos,next){
  const commit=()=>{
    root.dataset.theme=next;sync();
    try{localStorage.setItem('shidan-refined-lime-theme',next)}catch{}
  };
  if(reduced.matches){commit();return}
  const {x,y}=pos, radius=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y))+3;
  const clipPath=['circle(0px at '+x+'px '+y+'px)','circle('+radius+'px at '+x+'px '+y+'px)'];
  if(document.startViewTransition){
    const tr=document.startViewTransition(commit);
    try{
      await tr.ready;
      root.animate({clipPath},{duration:710,easing:'cubic-bezier(.19,.65,.26,1)',pseudoElement:'::view-transition-new(root)'});
    }catch{}
    await tr.finished.catch(()=>{});
  }else{
    const layer=document.createElement('div');layer.className='theme-wash';
    layer.style.background=root.dataset.palette==="lime"?(next==="dark"?"#080F06":"#EFF6EB"):(next==="dark"?"#101f1a":"#f3eadb");document.body.append(layer);
    try{await layer.animate({clipPath},{duration:600,fill:'both',easing:'ease-out'}).finished;commit();
      await layer.animate([{opacity:1},{opacity:0}],170).finished;
    }finally{layer.remove()}
  }
}
export async function toggleTheme(){
  if(busy)return;
  busy=true;button.setAttribute('aria-busy','true');
  const next=root.dataset.theme==='dark'?'light':'dark';
  try{
    if(reduced.matches){await reveal({},next);return}
    button.classList.add('firing');canvas.hidden=false;
    event('start');await delay(112);
    const pos=await drop();event('explode',{...pos,nextTheme:next});
    const plume=smoke(pos,next==='light');
    await delay(155);
    await Promise.all([plume,reveal(pos,next)]);
  }finally{
    canvas.hidden=true;canvas.width=canvas.height=1;
    event('end');button.classList.remove('firing');button.removeAttribute('aria-busy');busy=false;
  }
}
button.addEventListener('click',toggleTheme);
