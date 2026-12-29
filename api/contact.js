// Vercel does not have the native D1 binding. Reuse the validated handler
// and keep its atomic rate-limit query in D1. Never expose the owner inbox.
import {contact} from '../worker/contact.mjs';
function database({CF_ACCOUNT_ID:account,CF_D1_DATABASE_ID:id,CF_D1_TOKEN:token}){
 if(!account||!id||!token)return null;
 const url='https://api.cloudflare.com/client/v4/accounts/'+encodeURIComponent(account)+'/d1/database/'+encodeURIComponent(id)+'/query';
 return {prepare(sql){
  return {bind(...params){
   async function run(){
    const response=await fetch(url,{
     method:'POST',redirect:'error',signal:AbortSignal.timeout(5000),
     headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},
     body:JSON.stringify({sql,params})
    });
    const data=await response.json();
    if(!response.ok||!data.success||!data.result?.[0]?.success)throw Error('Inbox unavailable');
    return data.result[0]
   }
   return {run,first:async()=>(await run()).results[0]}
  }}
 }}
}
export default {
 async fetch(request){
  const env=process.env;
  const headers=new Headers(request.headers);
  headers.delete('oai-authenticated-user-id');
  headers.delete('cf-connecting-ip');
  const ip=headers.get('x-vercel-forwarded-for')?.split(',')[0];
  if(ip)headers.set('cf-connecting-ip',ip);
  return contact(new Request(request,{headers}),{...env,DB:database(env)})
 }
}
