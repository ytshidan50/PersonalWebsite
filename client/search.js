const trigger=document.getElementById('find-toggle'),dialog=document.getElementById('finder');
const input=dialog.querySelector('input'),list=document.getElementById('matches'),status=document.getElementById('finder-status');
const norm=s=>s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
let entries,selected;
function select(i){
 const n=list.childElementCount;
 if(!n)return;
 selected=(i+n)%n;
 [...list.children].forEach((row,j)=>row.setAttribute('aria-selected',j===selected));
 input.setAttribute('aria-activedescendant',list.children[selected].id);
 list.children[selected].scrollIntoView({block:'nearest',behavior:'instant'})
}
function results(){
 if(!entries)return;
 const q=norm(input.value),terms=q.split(' ');
 const rows=entries.map(row=>{
  const [name,kind,,body]=row,label=norm(name),attributes=norm(kind+' '+body);
  const score=terms.every(term=>label.includes(term)||attributes.includes(term))?
    (label===q?100:label.startsWith(q)?60:label.includes(q)?40:terms.filter(t=>label.includes(t)).length*10+1):0;
  return {row,score}
 }).filter(v=>v.score).sort((a,b)=>b.score-a.score);
 const chosen=q?rows:rows.filter(v=>v.row[1]==='Page'||v.row[1]==='Section');
 input.removeAttribute('aria-activedescendant');list.replaceChildren();
 chosen.forEach(({row:[label,kind,url]},i)=>{
  const a=document.createElement('a'),tag=document.createElement('span');
  a.id='choice-'+i;a.setAttribute('role','option');a.href=url;a.tabIndex=-1;
  a.textContent=label;tag.textContent=kind;a.append(tag);list.append(a)
 });
 status.textContent=chosen.length?'':'No matches. Try another name or skill.';
 list.scrollTop=0;select(0)
}
async function open(){
 if(document.querySelector('dialog[open]')||document.documentElement.classList.contains('turning'))return;
 dialog.showModal();input.value='';input.focus();
 if(!entries){
  status.textContent='Searching…';
  try{const res=await fetch('/assets/site-search.json');if(!res.ok)throw Error();entries=await res.json()}
  catch{status.textContent='Search is unavailable. Please reopen it to retry.';return}
 }
 results()
}
trigger.onclick=()=>{
 // Native dialog focus returns to the guide when its transient menu closes.
 document.getElementById('avatar').focus({preventScroll:true});
 open()
};
dialog.querySelector('button').onclick=()=>dialog.close();
dialog.addEventListener('click',e=>{if(e.target===dialog||e.target.closest('a'))dialog.close()});
input.oninput=results;
input.onkeydown=e=>{
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();select(selected+(e.key==='ArrowDown'?1:-1))}
 if(e.key==='Enter'){e.preventDefault();list.children[selected]?.click()}
};
document.addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.altKey||e.target.closest('input,textarea,[contenteditable=true]'))return;
 if(e.key==='/'||((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k')){e.preventDefault();open()}
});
