import fs from 'node:fs';
const read=p=>fs.readFileSync(p,'utf8'),write=(p,s)=>fs.writeFileSync('client/'+p,s)
write('site.js',read('base.js').replace('/* motion */',read('motion.txt')));
let model=read('model-base.js')
 .replace('scene.add(new THREE.HemisphereLight(0xfffdf9,0xa8b2ae,1.75));','const sky=new THREE.HemisphereLight(0xfffaf5,0x929390,1.12);scene.add(sky);')
 .replace('light(0xfff4eb,2.04,-2,3,4);light(0xf1f4ff,.66,3,.5,3);','const key=light(0xfff5ed,1.62,-2,3,4),fill=light(0xfff5ed,.4,3,.5,3);')
 .replace(/const lime=light.*;/,"const rimR=light(0xffffff,.82,2,.9,-1.3),rimL=light(0xffffff,.48,-2,.6,-1.25);\n  const sampled=new THREE.Color(),neutral=new THREE.Color(0xfff9f4);\n  const bounce=c=>sampled.setRGB(c[0]/255,c[1]/255,c[2]/255,THREE.SRGBColorSpace);")
 .replace('function resize(w,h,small){','let aspect=1;function resize(w,h,small){\n    aspect=w/h;')
 .replace('const next=actions[clip];',`const {lighting:L,zoomIn}=state;
    if(small){
      const z=2.08-.737*zoomIn;
      camera.position.y=2.025-.025*zoomIn-z/2;
      camera.top=z*.5;camera.bottom=-z*.5;camera.right=z*.5*aspect;camera.left=-camera.right;
      camera.updateProjectionMatrix()
    }
    const next=actions[clip];`)
 .replace(/    lime.intensity=[\s\S]*?    if\(grip\|\|clip/, `    sky.intensity=dark?.73:1.12;key.intensity=dark?1.26:1.74;fill.intensity=dark?.27:.43;
    sky.color.copy(neutral).lerp(bounce(L.sky),.22);sky.groundColor.set(0x797574).lerp(bounce(L.left),.18);
    key.position.set(-2+.9*L.px,2.3-.7*L.py,4);
    fill.color.copy(neutral).lerp(bounce(L.right),.35);
    rimR.color.copy(bounce(L.right));rimL.color.copy(bounce(L.left));
    rimR.intensity=dark?3.7:1.03;rimL.intensity=dark?3.45:.91;
    if(grip||clip`)
write('model.js',model);
let frames=read('frames-base.js').replace('cache.size>6','cache.size>9')
.replace("s!=='Nod'","s!=='Nod'&&s!=='Return'")
.replace('small,grip})','small,grip,lighting:L,zoomIn,yaw,dark})')
.replace("let name=clip,pos=phase;","let name=clip,pos=phase;\n   if(small&&clip==='Walk'&&yaw>0)name='Return';")
.replace("name==='ArrivalWave'?6:4","name==='ArrivalWave'?6:name.startsWith('Hero')||['Jump','Phone','TurnPage'].includes(name)?5:4")
.replace('cols===6?28:12','cols===6?28:cols===5?24:12')
.replace('!!grip+small','!!grip+small+dark+zoomIn+L.left.map(v=>v>>3)+L.right.map(v=>v>>3)')
.replace('cols===6?h*(1.395/1.343):h','cols===6?h*(1.395/1.343):small?h*2.08/(2.08-.737*zoomIn):h')
.replace('dy=cols===6?-h*.0056:0','dy=cols===6?-h*.0056:small?-.025*zoomIn*dh/2.08:0')
.replace('   if(grip){',`   ctx.save();ctx.globalCompositeOperation='source-atop';
   const env=ctx.createLinearGradient(dx,dy+h*.8,dx+dw,dy+h*.2);
   const gloss=(c,a)=>'rgba('+c.join(',')+','+a+')';
   env.addColorStop(0,gloss(L.left,dark?.32:.2));env.addColorStop(.41,gloss(L.left,.008));
   env.addColorStop(.57,gloss(L.right,.009));env.addColorStop(1,gloss(L.right,dark?.32:.18));
   ctx.fillStyle=env;ctx.fillRect(0,0,w,h);
   ctx.fillStyle=dark?'rgba(12,19,15,.135)':'rgba(29,18,8,.054)';ctx.fillRect(0,0,w,h);ctx.restore();
   if(grip){`)
.replace("return {draw,resize,kind:", "function prepare(returning=false){if(returning){for(const k of ['Jump','Return','ArrivalWave'])load(k).decode().catch(()=>{});return}for(const n of ['Return','Walk','Nod','Land','MiniCoverEars','Phone','TurnPage'])load(n)}\n return {draw,resize,prepare,prepareHero,kind:")
write('fallback.js',frames)
