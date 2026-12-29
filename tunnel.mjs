import fs from 'node:fs';
// The opening is foreshortened along the rail. The side of the near stone jamb starts at 75%.
const stones=['#d0aa79','#bb9567','#dfbb88','#c69f72'];
const point=(a,w,h)=>[27+w*Math.cos(a),38+h*Math.sin(a)].map(x=>x.toFixed(2)).join(' ');
let arch='';
for(let i=0;i<11;i++){
 const a=Math.PI*(1+i/11),b=Math.PI*(1+(i+1)/11);
 arch+='<path d="M'+point(a,24,35)+' A24 35 0 0 1 '+point(b,24,35)+' L'+point(b,18,27)+' A18 27 0 0 0 '+point(a,18,27)+'Z" fill="'+stones[i%4]+'"/>'
}
fs.writeFileSync('client/assets/arched-tunnel.svg',`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 44 89">
<path d="M19 3H28C38 3 43 18 43 38V87H32V38C32 18 27 4 19 3" fill="#8c6846"/>
<path d="M20 3H28Q32 3 35 9L25 9Z" fill="#c69f72"/>
<path d="M26 10h9m-5 11h10m-8 14h11m-11 6h11m-11 10h11m-11 10h11m-11 10h11M32 81h11" fill="none" stroke="#5d442f" stroke-width="1.2"/>
<path d="M33 36h11v5H33zm-1 45h12v7H32" fill="#a67b52"/>
<g transform="scale(.7333 1)">
<path d="M8 87V38a18.5 27 0 0 1 37 0v49" fill="#181610"/>
<path d="M9 87V38q0-27 18-27-12 6-12 27v49" fill="#49382a"/>
<g stroke="#795c3d" stroke-width=".85" stroke-linejoin="round">
<path d="M3 38h6v48H3zm42 0h6v48h-6z" fill="#d1ac7b"/>${arch}
<path d="M1 81h10v7H1zm42 0h11v7H43zM2 36h9v5H2zm41 0h10v5H43z" fill="#dcb785"/>
<path d="M3 51h6m-6 10h6m-6 10h6M45 51h6M45 61h6M45 71h6" fill="none"/>
</g></g></svg>`);
fs.writeFileSync('client/assets/end-stop.svg',`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 72 48">
<path d="M9 43 49 9V43M5 43H66" fill="none" stroke="#67402d" stroke-width="7" stroke-linejoin="round"/>
<path d="m8 41 39-33M51 10v32" fill="none" stroke="#ba8050" stroke-width="3"/>
<rect x="40" y="3" width="20" height="11" rx="2" fill="#813624"/>
<path d="M60 9h8" stroke="#766553" stroke-width="6"/><path d="M68 3v12" stroke="#47382b" stroke-width="5"/>
<rect x="41" y="3" width="18" height="4" fill="#de7653"/><circle cx="47" cy="10" r="2" fill="#edd2a0"/>
</svg>`);
