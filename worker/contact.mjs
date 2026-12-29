const privateHeaders={'Cache-Control':'no-store, private','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'};
const answer=(status,data={received:false})=>Response.json(data,{status,headers:privateHeaders});
const validMail=s=>s.length<=254&&s.split('@')[0].length<=64&&!s.startsWith('.')&&!s.includes('..')&&!s.includes('.@')&&/^[a-z0-9.!#$%&'*+/=?^_{}|~-]+@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/i.test(s);
const canSend=env=>!!(env.CF_ACCOUNT_ID&&env.CF_EMAIL_TOKEN&&env.CONTACT_FROM&&env.CONTACT_TO);
export async function deliver(env,sender,subject,body){
 if(!canSend(env))return 'inbox';
 try{
  const res=await fetch('https://api.cloudflare.com/client/v4/accounts/'+encodeURIComponent(env.CF_ACCOUNT_ID)+'/email/sending/send',{
   method:'POST',headers:{Authorization:'Bearer '+env.CF_EMAIL_TOKEN,'Content-Type':'application/json'},
   body:JSON.stringify({from:env.CONTACT_FROM,to:env.CONTACT_TO,reply_to:sender,subject:'Portfolio · '+subject,text:body+'\n\nFrom '+sender}),
   redirect:'error',signal:AbortSignal.timeout(7500)
  });
  if(res.ok){
   const {success,result}=await res.json();
   if(success&&result?.delivered?.includes(env.CONTACT_TO))return 'delivered';
   if(success&&result?.queued?.includes(env.CONTACT_TO))return 'queued'
  }
 }catch{}
 return 'unconfirmed'
}
async function readJson(request){
 if(!request.body||Number(request.headers.get('Content-Length')||0)>16000)throw Error();
 const reader=request.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});
 let size=0,text='';
 for(;;){
  const {value,done}=await reader.read();if(done)break;
  if((size+=value.byteLength)>16000){await reader.cancel();throw Error()}
  text+=decoder.decode(value,{stream:true})
 }
 return JSON.parse(text+decoder.decode())
}
export async function contact(req,env){
 if(req.method!=='POST')return answer(405);
 const origin=req.headers.get('Origin');
 if(!origin||origin!==new URL(req.url).origin)return answer(403);
 if(req.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase()!=='application/json')return answer(415);
 let payload;
 try{payload=await readJson(req)}catch{return answer(400)}
 if(!payload||payload.website||Object.keys(payload).some(k=>!['email','message','subject','website'].includes(k)))return answer(422);
 const {email,subject='Website enquiry',message}=payload;
 if(![email,subject,message].every(s=>typeof s==='string'&&s.trim()))return answer(422);
 if(!validMail(email)||/[\x00-\x1f\x7f\u2028\u2029]/.test(subject)||subject.length>140||message.length>3000||/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(message))return answer(422);
 const sender=email.trim(),title=subject.trim(),body=message.trim().replace(/\r\n?/g,'\n');
 const stamp=Date.now();
 const client=req.headers.get('cf-connecting-ip')||req.headers.get('oai-authenticated-user-id')||sender;
 const tag=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode([Math.floor(stamp/86400000),env.INBOX_OWNER,client].join('|'))));
 const key=Array.from(tag.slice(0,16),n=>n.toString(16).padStart(2,'0')).join('');
 // A single conditional write enforces both limits even with simultaneous submissions.
 let record;
 try{
  record=await env.DB.prepare(`INSERT INTO contact_messages(created_at,sender,subject,body,client_tag)
   SELECT ?,?,?,?,? WHERE
   (SELECT COUNT(*) FROM contact_messages WHERE created_at>? AND (client_tag=? OR sender=? COLLATE NOCASE))<4
   AND (SELECT COUNT(*) FROM contact_messages WHERE created_at>?)<100
   AND NOT EXISTS (SELECT 1 FROM contact_messages WHERE created_at>? AND sender=? AND subject=? AND body=?)
   RETURNING id`).bind(stamp,sender,title,body,key,stamp-600000,key,sender,stamp-3600000,stamp-120000,sender,title,body).first();
 }catch{return answer(503)}
 if(!record)return answer(429);
 const status=await deliver(env,sender,title,body);
 if(status!=='inbox'){
  try{await env.DB.prepare('UPDATE contact_messages SET delivery=? WHERE id=?').bind(status,record.id).run()}catch{}
 }
 return answer(201,{received:true})
}
const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export async function inbox(req,env){
 const identity=req.headers.get('oai-authenticated-user-email');
 if(req.method!=='GET'||!identity||!env.INBOX_OWNER||identity.toLowerCase()!==env.INBOX_OWNER.toLowerCase())return answer(404);
 const before=Number(new URL(req.url).searchParams.get('before'))||Number.MAX_SAFE_INTEGER;
 const page=await env.DB.prepare('SELECT id,created_at,sender,subject,body,delivery FROM contact_messages WHERE id<? ORDER BY id DESC LIMIT 31').bind(before).all();
 const rows=page.results.slice(0,30);
 const statuses={inbox:'Inbox only',queued:'Email queued',delivered:'Email delivered',unconfirmed:'Email unconfirmed'};
 const messages=rows.map(row=>{
  const time=new Date(row.created_at).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'});
  return `<article class="glass"><small>${escape(time)} IST · ${statuses[row.delivery]||'Inbox only'}</small><h2>${escape(row.subject)}</h2><strong>${escape(row.sender)}</strong><p>${escape(row.body)}</p></article>`
 }).join('');
 const html=`<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width,initial-scale=1"><meta charset="utf-8"><title>Inbox | Shidan V</title><link rel="stylesheet" href="/style.css"><style>main{width:min(88%,740px);margin:65px auto}h1{font-size:clamp(38px,5vw,64px);margin:32px 0 24px}article{padding:25px;border-radius:22px;overflow-wrap:anywhere;margin:26px 0}h2{margin:8px 0}small{font-size:.925rem}article p{white-space:pre-wrap;margin-top:19px}a{text-decoration:underline}</style></head>
 <body><main><a href="/">Portfolio</a><h1>Inbox</h1>${messages||'<p>No messages yet</p>'}
 ${page.results.length>30?'<a href="/inbox?before='+rows.at(-1).id+'">Earlier messages</a>':''}</main></body></html>`;
 return new Response(html,{headers:{...privateHeaders,'Content-Type':'text/html;charset=utf-8','X-Robots-Tag':'noindex, nofollow','Content-Security-Policy':"default-src 'none'; style-src 'self' 'unsafe-inline'; base-uri 'none'; form-action 'none'"}})
}
