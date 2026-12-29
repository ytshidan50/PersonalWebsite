import fs from 'node:fs';
import {gzipSync} from 'node:zlib';
import {paths} from '../records.mjs';
const read=p=>fs.readFileSync(p,'utf8');
fs.mkdirSync('dist/server',{recursive:true});
fs.mkdirSync('dist/client',{recursive:true});
for(const asset of fs.readdirSync('client')){
 if(asset==='assets'||asset==='vendor'||/\.(css|js)$/.test(asset))fs.cpSync('client/'+asset,'dist/client/'+asset,{recursive:true});
}
// Lossless transfer for WebGL. Keep the source GLB for clients without streaming decompression.
const rig=fs.readFileSync('client/assets/Shidan-Portfolio.glb');
fs.writeFileSync('dist/client/assets/shidan-model.bin',gzipSync(rig,{level:9}));
const code=read('worker/contact.mjs').replaceAll('export async function','async function')+'\nconst home='+JSON.stringify(read('client/index.html'))+
 ';\nconst portfolio='+JSON.stringify(read('client/portfolio/index.html'))+
 ';\nconst works='+JSON.stringify(read('client/works/index.html'))+
 ';\nconst social='+JSON.stringify(read('client/socials/index.html'))+
 ';\nconst pages=new Set('+JSON.stringify(['/portfolio',...paths.map(x=>'/'+x)])+');\n'+read('worker/routes.js');
fs.writeFileSync('dist/server/index.js',code);
