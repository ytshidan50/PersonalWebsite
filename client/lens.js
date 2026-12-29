import {eachRay,glassShape} from './refraction.js';

// Above other DOM content the source must be the live browser backdrop.
// RG = refracted ray, B = Fresnel weight. No lighting is painted into it.
export function lensProfile(width,height,radius){
 const shape=glassShape(width,height,radius);
 const ratio=Math.min(1.25,800/Math.max(width,height),Math.sqrt(180000/(width*height)));
 const w=Math.max(1,Math.round(width*ratio)),h=Math.max(1,Math.round(height*ratio));
 const displacement=new Uint8ClampedArray(w*h*4);
 const scale=Math.max(1,shape.thickness*2.3);
 // Fill a neutral centre four channels at a time, independent of byte order.
 const pixels=new Uint32Array(displacement.buffer);
 displacement.set([128,128,0,255]);pixels.fill(pixels[0]);
 eachRay(width,height,w,h,shape,(idx,nx,ny,bend,k)=>{
  const i=idx*4;
  bend*=1-.23*k;
  displacement[i]=127.5-nx*bend*255/scale;
  displacement[i+1]=127.5-ny*bend*255/scale;
  displacement[i+2]=255*k
 });
 return {w,h,scale,displacement}
}

// Only a few independent, stable surfaces need a displacement texture.
// Repeated and resizing controls use the CSS material with no JS observer.
const selector='#portrait,.social-face.glass,.composer.glass,.guide.glass,.case .flap,.interests li.glass';
const ns='http://www.w3.org/2000/svg';
function svg(tag,attrs={}){
 const node=document.createElementNS(ns,tag);
 for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);
 return node
}
function image(w,h,buffer){
 const canvas=document.createElement('canvas');
 canvas.width=w;canvas.height=h;
 canvas.getContext('2d').putImageData(new ImageData(buffer,w,h),0,0);
 const png=canvas.toDataURL();
 canvas.width=canvas.height=1;
 return png
}

export function installLenses(){
 if(!CSS.supports('backdrop-filter','url("#refraction")')||matchMedia('(prefers-reduced-transparency:reduce)').matches)return;
 const defs=svg('defs'),svgRoot=svg('svg',{width:0,height:0,'aria-hidden':'true',focusable:'false'});
 svgRoot.style.cssText='position:absolute;top:0;left:0;pointer-events:none';
 svgRoot.append(defs);document.body.append(svgRoot);
 const cache=new Map(),current=new Map(),visible=new Set();
 let counter=0;
 function create(key,w,h,r,portrait){
  const map=lensProfile(w,h,r);
  const id='curved-pane-'+(++counter);
  const frame={x:0,y:0,width:w,height:h};
  const src=image(map.w,map.h,map.displacement);
  const filter=svg('filter',{id,x:-32,y:-32,width:w+64,height:h+64,filterUnits:'userSpaceOnUse','color-interpolation-filters':'sRGB'});
  // Fold the grazing ray into the geometry once. A single displacement
  // reads the current backdrop, with no per-frame JS or card snapshots.
  // Transparent pixels shift the image by -scale/2. Pad with neutral
  // displacement when the rotated capture is larger than the pane.
  filter.append(svg('feFlood',{'flood-color':'#808000',result:'neutral'}),
    svg('feImage',{...frame,preserveAspectRatio:'none',href:src,result:'shape'}),
    svg('feComposite',{in:'shape',in2:'neutral',operator:'over',result:'normals'}),
    svg('feDisplacementMap',{in:'SourceGraphic',in2:'normals',xChannelSelector:'R',yChannelSelector:'G',scale:map.scale}));
  defs.append(filter);
  let front;
  if(portrait){
   front=filter.cloneNode(true);front.id=id+'-front';
   // The bottom edge is in front of the legs, a shorter optical path.
   for(const ray of front.querySelectorAll('feDisplacementMap'))ray.setAttribute('scale',Number(ray.getAttribute('scale'))*.24);
   defs.append(front)
  }
  const entry={filter,id,key,w,h,users:0,front};
  cache.set(key,entry);
  return entry
 }
 function release(el){
  const item=current.get(el);
  if(!item)return;
  current.delete(el);item.users--;
  el.style.removeProperty('--bend');el.style.removeProperty('--front-bend');
  if(cache.size>20){
   for(const [key,map] of cache)if(!map.users){map.filter.remove();map.front?.remove();cache.delete(key);break}
  }
 }
 function measure(el){
  if(!visible.has(el)||!el.isConnected)return;
  const w=el.offsetWidth,h=el.offsetHeight;
  if(!w||!h)return;
  if(current.get(el)?.w===w&&current.get(el)?.h===h)return;
  const r=Math.min(Math.round(parseFloat(getComputedStyle(el).borderTopLeftRadius)||0),w/2,h/2);
  const portrait=el.id==='portrait';
  const key=[w,h,r,portrait].join('-');
  return {el,key,w,h,r,portrait}
 }
 function apply({el,key,w,h,r,portrait}){
  release(el);
  const map=cache.get(key)||create(key,w,h,r,portrait);
  current.set(el,map);map.users++;
  if(map.front)el.style.setProperty('--front-bend','url("#'+map.front.id+'")');
  el.style.setProperty('--bend','url("#'+map.id+'")')
 }
 // Batch geometry reads. Nothing is released and recreated on scrolling.
 function update(elements){
  const changes=elements.map(measure).filter(Boolean);
  for(const shape of changes)apply(shape)
 }
 const sizes=new ResizeObserver(entries=>update(entries.map(e=>e.target)));
 const vicinity=new IntersectionObserver(entries=>{
  const added=[];
  for(const {target:el,isIntersecting} of entries){
   if(isIntersecting){visible.add(el);added.push(el)}
   else visible.delete(el)
  }
  update(added)
 },{rootMargin:'380px'});
 function track(el){
  if(el.closest('.shutter'))return;
  sizes.observe(el);vicinity.observe(el)
 }
 function forget(el){
  sizes.unobserve(el);vicinity.unobserve(el);visible.delete(el);release(el)
 }
 function scan(node,handle){
  for(const el of node.querySelectorAll(selector))handle(el)
 }
 scan(document.body,track);
 // Lens hosts are fixed for the life of each route. Only react to page
 // replacement, keeping the outgoing lenses until the lift has finished.
 const dom=new MutationObserver(changes=>{
  for(const change of changes){
   for(const node of change.removedNodes){
    if(!node.isConnected&&node.matches?.('main,.shutter'))scan(node,forget)
   }
   for(const node of change.addedNodes){
    if(node.isConnected&&node.matches?.('main'))scan(node,track)
   }
  }
 });
 dom.observe(document.body,{childList:true})
}
