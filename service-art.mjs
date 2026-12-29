// Hand-drawn illustrations for association work and field training.
function circuit(){
 const lines=['M122 99H83L60 76H9','M122 117H61L46 102H18','M122 135H74L38 171H9','M122 153H95L61 187H26',
  'M145 80V54L117 26H51','M163 80V36L146 19','M181 80V22','M199 80V48L220 27H254',
  'M219 99H244L275 68H316','M219 117H278L305 90H340','M219 135H259L279 155H329','M219 153H244L299 208H340',
  'M145 171V190L112 223H64','M163 171V222','M181 171V207L200 226','M199 171V189L231 221H281'];
 const pads=lines.map(d=>`<path d="${d}"/>`).join('');
 const points=[[9,76],[18,102],[9,171],[26,187],[51,26],[146,19],[181,22],[254,27],[316,68],[340,90],[329,155],[340,208],[64,223],[163,222],[200,226],[281,221]];
 return `<g transform="translate(0 -16)">
 <g opacity=".55">${pads}</g>
 <g fill="var(--bg)">${points.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="4"/>`).join('')}</g>
 <g class="signal" stroke="var(--coral)" stroke-width="3">${lines.filter((_,i)=>i%3===1).map(d=>`<path d="${d}"/>`).join('')}</g>
 <rect x="121" y="78" rx="12" width="100" height="96" fill="var(--leaf)" fill-opacity=".12"/>
 <rect x="130" y="87" rx="7" width="82" height="78"/>
 <circle cx="142" cy="99" r="3" fill="var(--coral)" stroke="none"/>
 <path d="M139 129h14l8-22 12 39 10-26 6 9h13" stroke-width="3.5"/>
 <path d="M82 44h21l12 12v16m115 5V56h22m-141 145H85m144-34 24 24h14" opacity=".55"/></g>`
}
function camp(){
 const tree=(x,y,k)=>`<g transform="translate(${x} ${y}) scale(${k})"><path d="M0 0v-117m-8 111h16M0-118l-17 34h9l-20 32h14l-24 33h76L14-52h14L8-84h9Z" fill="var(--leaf)" fill-opacity=".12"/><path d="M0-28l13-15M0-51l-13-16M0-72l6-8"/></g>`;
 return `<g opacity=".65">${tree(54,178,.74)}${tree(278,176,1.23)}${tree(317,177,.79)}${tree(22,178,.48)}</g>
 <path d="M3 178h327m-277 14h65m19 9h115m16-11h25" opacity=".6"/>
 <path d="M174 95V16"/><circle cx="174" cy="14" r="3"/>
 <path class="pennant" d="M175 19c21-8 35 16 65 5l-14 14 11 15c-24 11-43-14-62-3Z" fill="var(--coral)" stroke="none"/>
 <path d="M125 89h82l61 89H66Z" fill="var(--bg)" fill-opacity=".77"/>
 <path d="M125 89l58 89h85L207 89Z" fill="var(--leaf)" fill-opacity=".18"/>
 <path d="M86 178l39-89 40 89M125 89v89m20-60-24-34m-70 94 74-89m82 0 74 89M43 173v11m244-11v11"/>
 <path d="M125 114q-2 40-21 64h43q-19-25-22-64Z" fill="currentColor" fill-opacity=".54"/>
 <path d="M170 114h31l21 31h-31Z M185 114l21 31m-25-15h30" stroke-width="1.8"/>
 <g stroke="var(--coral)" opacity=".87"><path d="M67 42h16m-8-8v16m25 4h9m-4.5-4.5v9"/></g>
 <path d="M263 30q7-5 13 2 1-10 12-10M307 51q6-5 11 0 0-7 8-9" opacity=".6"/>`
}
export function scene(kind){
 return `<svg class="service-art" viewBox="-4 -6 354 230" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${kind==='circuit'?circuit():camp()}</svg>`
}
