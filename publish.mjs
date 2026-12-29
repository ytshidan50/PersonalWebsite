// Produce the same static output for local previews and Vercel. No visitor
// parameters ever select the CV source and the remote URL stays out of HTML.
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';

export function sourceUrl(value){
 const url=new URL(value);
 if(url.protocol!=='https:'||url.username||url.password)throw Error('Use an HTTPS link to a public PDF.');
 if(url.hostname==='drive.google.com'){
  const id=url.pathname.match(/^\/file\/d\/([\w-]+)/)?.[1]||url.searchParams.get('id');
  if(!id||!/^[-\w]+$/.test(id))throw Error('Use a Drive file link.');
  const direct=new URL('https://drive.usercontent.google.com/download');
  direct.search=new URLSearchParams({id,export:'download',confirm:'t'});
  if(url.searchParams.has('resourcekey'))direct.searchParams.set('resourcekey',url.searchParams.get('resourcekey'));
  return direct
 }
 return url
}

const maxBytes=20*1024*1024;
export async function getCV({url=process.env.CV_URL?.trim(),local='ShidanCV.pdf',fetchPDF=fetch}={}){
 let bytes;
 if(url){
  const response=await fetchPDF(sourceUrl(url),{signal:AbortSignal.timeout(20000)});
  if(!response.ok||!response.body)throw Error('CV_URL did not return a document. Check public access.');
  const parts=[];let length=0;
  for await(const chunk of response.body){
   length+=chunk.length;
   if(length>maxBytes)throw Error('CV exceeds 20 MB.');
   parts.push(chunk)
  }
  bytes=Buffer.concat(parts)
 }else{
  if(!fs.existsSync(local))throw Error('Provide a root ShidanCV.pdf or set CV_URL.');
  bytes=fs.readFileSync(local)
 }
 if(bytes.length>maxBytes||bytes.toString('ascii',0,5)!=='%PDF-'||!bytes.subarray(-4096).includes('%%EOF'))
  throw Error('Invalid CV. Use a public PDF, not an HTML viewer or login page.');
 return bytes
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const out='dist/client',assets=out+'/vendor/pdf';
 const src=path.dirname(createRequire(import.meta.url).resolve('pdfjs-dist/package.json'));
 // Preserve the public Drive link from the previous site until replaced.
 const previous='https://drive.google.com/file/d/1IOJ9f2uXFwvMy868OSnvs9v9pF-Uvzor/view';
 const url=process.env.CV_URL?.trim()||(fs.existsSync('ShidanCV.pdf')?'':previous);
 const pdf=await getCV({url});
 fs.writeFileSync(out+'/ShidanCV.pdf',pdf);
 fs.mkdirSync(assets,{recursive:true});
 for(const name of ['pdf.min.mjs','pdf.worker.min.mjs'])fs.copyFileSync(src+'/build/'+name,assets+'/'+name);
 for(const name of ['LICENSE','cmaps','standard_fonts','wasm'])fs.cpSync(src+'/'+name,assets+'/'+name,{recursive:true});
 for(const section of ['index.html','cv','works','socials','portfolio'])fs.cpSync('client/'+section,out+'/'+section,{recursive:true});
}
