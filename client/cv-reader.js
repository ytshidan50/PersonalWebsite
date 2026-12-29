import {getDocument,GlobalWorkerOptions} from '/vendor/pdf/pdf.min.mjs';
GlobalWorkerOptions.workerSrc='/vendor/pdf/pdf.worker.min.mjs';
export async function render(area,signal){
 const task=getDocument({url:'/ShidanCV.pdf',isEvalSupported:false,standardFontDataUrl:'/vendor/pdf/standard_fonts/',cMapUrl:'/vendor/pdf/cmaps/',cMapPacked:true,wasmUrl:'/vendor/pdf/wasm/'});
 signal.addEventListener('abort',()=>task.destroy().catch(()=>{}),{once:true});
 const pdf=await task.promise;
 signal.throwIfAborted();
 const width=Math.min(area.clientWidth*.96,900);
 for(let i=1;i<=pdf.numPages;i++){
  const page=await pdf.getPage(i);
  signal.throwIfAborted();
  const base=page.getViewport({scale:1});
  const scale=Math.min(2800/Math.max(base.width,base.height),width*Math.max(2,devicePixelRatio)/base.width);
  const viewport=page.getViewport({scale});
  const canvas=document.createElement('canvas'),sheet=document.createElement('div');
  canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
  const text=await page.getTextContent();
  canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label','Page '+i+' of '+pdf.numPages+'. '+text.items.map(t=>t.str).join(' '));
  sheet.className='cv-sheet';sheet.append(canvas);
  sheet.style.aspectRatio=canvas.width+' / '+canvas.height;
  await page.render({canvasContext:canvas.getContext('2d'),viewport}).promise;
  for(const a of await page.getAnnotations()){
   if(a.subtype!=='Link'||!a.url||! /^(https?:|mailto:|tel:)/i.test(a.url))continue;
   const link=document.createElement('a');
   link.href=a.url;link.target='_blank';link.rel='noopener noreferrer';
   link.setAttribute('aria-label',a.titleObj?.str||a.url);
   const [x,y,u,v]=viewport.convertToViewportRectangle(a.rect);
   Object.assign(link.style,{left:Math.min(x,u)/canvas.width*100+'%',top:Math.min(y,v)/canvas.height*100+'%',
    width:Math.abs(u-x)/canvas.width*100+'%',height:Math.abs(v-y)/canvas.height*100+'%'});
   sheet.append(link)
  }
  signal.throwIfAborted();
  if(i===1)area.replaceChildren(sheet);else area.append(sheet);
  page.cleanup()
 }
}
