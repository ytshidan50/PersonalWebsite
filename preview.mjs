// Local preview only. No production owner identity or outbound mail credentials.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import worker from './dist/server/index.js';
import {database} from './local-db.mjs';
const root=path.resolve('dist/client');
const mime={'.mjs':'text/javascript','.pdf':'application/pdf','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.glb':'model/gltf-binary','.html':'text/html'};
const env={DB:database(),ASSETS:{async fetch(r){
 const file=path.resolve(root,'.'+new URL(r.url).pathname);
 if(!file.startsWith(root+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile())return new Response('',{status:404});
 return new Response(fs.readFileSync(file),{headers:{'Content-Type':mime[path.extname(file)]||'application/octet-stream'}})
}}};
const port=Number(process.argv[process.argv.indexOf('--port')+1])||Number(process.env.PORT)||5173;
http.createServer(async(req,res)=>{
 try{
  const url='http://'+req.headers.host+req.url;
  const options={headers:req.headers,method:req.method};
  if(req.method==='POST')Object.assign(options,{body:req,duplex:'half'});
  const answer=await worker.fetch(new Request(url,options),env);
  res.writeHead(answer.status,Object.fromEntries(answer.headers));res.end(Buffer.from(await answer.arrayBuffer()))
 }catch{res.writeHead(500);res.end()}
}).listen(port,'0.0.0.0',()=>console.log('Local preview on port '+port))
