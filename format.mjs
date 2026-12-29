// Only inline links, paragraphs and indented lists are interpreted. Content is never HTML.
export const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const link=/\[([^\]\n]+)\]\\?\(((?:[^()\s]|\([^()\s]*\))+)\)/g;
export const plain=text=>String(text??'').replace(link,'$1');
export function safeURL(value){
 if(typeof value!=='string'||!value||/[\s\\\u0000-\u001f]/.test(value)||value.startsWith('//'))return false;
 try{return ['http:','https:'].includes(new URL(value,'https://portfolio.example/').protocol)}
 catch{return false}
}
export function anchor(url,label){
 if(!safeURL(url))return esc(label);
 const external=/^https?:/i.test(url)?' target="_blank" rel="noopener noreferrer"':'';
 return '<a class="text-link" href="'+esc(url)+'"'+external+'>'+esc(label)+'</a>'
}
export function inline(text){
 const s=String(text??'');
 let offset=0,html='';
 for(const m of s.matchAll(link)){
  html+=esc(s.slice(offset,m.index))+anchor(m[2],m[1]);
  offset=m.index+m[0].length
 }
 return html+esc(s.slice(offset))
}
export function rich(text){
 const levels=[];
 let html='';
 function closeTo(indent){
  while(levels.length&&levels.at(-1)>indent){html+='</li></ul>';levels.pop()}
 }
 for(const line of String(text??'').replaceAll('\\n','\n').split(/\r?\n/)){
  if(!line.trim())continue;
  const bullet=line.match(/^([ \t]*)[-*]\s+(.+)$/);
  if(!bullet){closeTo(-1);html+='<p>'+inline(line.trim())+'</p>';continue}
  const indent=bullet[1].replaceAll('\t','  ').length;
  closeTo(indent);
  if(levels.at(-1)===indent)html+='</li>';
  else{html+='<ul>';levels.push(indent)}
  html+='<li>'+inline(bullet[2].trim())
 }
 closeTo(-1);
 return html?'<div class="prose">'+html+'</div>':''
}
