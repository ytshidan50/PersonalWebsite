export default {
 async fetch(request,env){
  const url=new URL(request.url);
  const path=url.pathname.replace(/\/index\.html$|\/$/,'')||'/';
  if(path==='/cv'||path==='/cv/download'||path==='/ShidanCV.pdf'||path==='/cv.js'||path==='/cv-reader.js'||path.startsWith('/vendor/pdf/')){
   if(!['GET','HEAD'].includes(request.method))return answer(405);
   const file=path==='/cv'?'/cv/index.html':path==='/cv/download'?'/ShidanCV.pdf':path;
   const res=await env.ASSETS.fetch(new Request(new URL(file,url)));
   const headers=new Headers(res.headers);
   if(file==='/ShidanCV.pdf'&&res.ok){
    headers.set('Content-Disposition',(path==='/cv/download'?'attachment':'inline')+'; filename="ShidanCV.pdf"');
    headers.set('Content-Type','application/pdf');headers.set('Cache-Control','no-cache')
   }
   return new Response(request.method==='HEAD'?null:res.body,{status:res.status,headers})
  }
  if(path==='/api/contact')return contact(request,env);
  if(path==='/inbox')return inbox(request,env);
  if(!['GET','HEAD'].includes(request.method))return answer(405);
  if(path==='/portfolio/education/ef-set-english')return Response.redirect(url.origin+'/portfolio#certifications',302);
  if(path==='/'||path==='/socials'||path==='/works'||pages.has(path)){
   const content=path==='/'?home:path==='/socials'?social:path==='/works'?works:portfolio;
   return new Response(request.method==='HEAD'?null:content,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin'}})
  }
  if(env.ASSETS&&(/^\/(assets|vendor)\//.test(path)||/^\/[a-z-]+\.(css|js)$/.test(path)))return env.ASSETS.fetch(request);
  return new Response('Page not found',{status:404})
 }
}
