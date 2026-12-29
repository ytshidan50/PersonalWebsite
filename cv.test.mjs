import assert from 'node:assert/strict';
import fs from 'node:fs';
import {getCV,sourceUrl} from './publish.mjs';
import worker from './dist/server/index.js';
const read=file=>fs.readFileSync('dist/client/'+file);
const pdf=read('ShidanCV.pdf');
assert.equal(pdf.subarray(0,5).toString(),'%PDF-');
assert((await getCV({url:'https://example.org/cv',local:'missing',fetchPDF:async()=>new Response(pdf)})).equals(pdf));
assert.equal(sourceUrl('https://drive.google.com/file/d/example-id/view?usp=sharing').searchParams.get('id'),'example-id');
assert.equal(sourceUrl('https://drive.google.com/open?id=example-id').hostname,'drive.usercontent.google.com');
assert.throws(()=>sourceUrl('http://example.org/plain'));
await assert.rejects(getCV({url:'https://example.org',fetchPDF:async()=>new Response('<html>Please sign in</html>')}));
const env={ASSETS:{fetch:req=>new Response(read(new URL(req.url).pathname.slice(1)))}};
const route=(s,method='GET')=>worker.fetch(new Request('https://example.org'+s,{method}),env);
for(const file of ['index.html','portfolio/index.html']){
 const html=read(file).toString();
 assert.match(html,/href="\/cv" data-cv/);
 assert.match(html,/href="\/cv\/download" download="ShidanCV.pdf"/);
 assert.equal(html.match(/id="cv-dialog"/g).length,1);
}
assert.match(await (await route('/cv')).text(),/id="cv-page"/);
for(const entry of ['/ShidanCV.pdf','/cv/download']){
 const result=await route(entry);
 assert.equal(result.status,200);
 assert.equal(result.headers.get('Content-Type'),'application/pdf');
 assert(result.headers.get('Content-Disposition').startsWith(entry.includes('download')?'attachment':'inline'));
 assert(pdf.equals(Buffer.from(await result.arrayBuffer())));
 assert.equal((await (await route(entry,'HEAD')).arrayBuffer()).byteLength,0);
 assert.equal((await route(entry,'POST')).status,405);
}
const config=JSON.parse(fs.readFileSync('vercel.json','utf8'));
assert(config.rewrites.some(r=>r.source==='/cv/download'&&r.destination==='/ShidanCV.pdf'));
assert(config.headers.find(r=>r.source==='/cv/download').headers.some(h=>h.key==='Content-Disposition'&&h.value.startsWith('attachment')));
console.log('Passed standalone CV, dual entry, PDF bytes, download headers and invalid link checks');
import handler from './api/contact.js';
const request=()=>new Request('https://example.org/api/contact',{method:'POST',headers:{origin:'https://example.org','content-type':'application/json'},body:JSON.stringify({email:'test@example.org',message:'Hello'})});
const original=globalThis.fetch;
try{
 globalThis.fetch=async()=>{throw Error('Offline')};
 delete process.env.CF_D1_TOKEN;
 assert.equal((await handler.fetch(request())).status,503);
 Object.assign(process.env,{CF_ACCOUNT_ID:'test',CF_D1_TOKEN:'test',CF_D1_DATABASE_ID:'test'});
 delete process.env.CF_EMAIL_TOKEN;
 globalThis.fetch=async(url,{body})=>{
  assert.match(url,/d1\/database\/test\/query$/);
  assert.equal(JSON.parse(body).params[1],'test@example.org');
  return Response.json({success:true,result:[{success:true,results:[{id:1}]}]})
 };
 assert.equal((await handler.fetch(request())).status,201)
}finally{globalThis.fetch=original}
console.log('Passed Vercel contact adapter checks with simulated storage');
