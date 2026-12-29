export const introduction='Hi, I’m Shidan! I work with electronics, automation and machine learning';

// Check the longest message even before the visitor offers a hand. Keep a small
// hysteresis band so fractional scrolling near the threshold can't flash the bar.
export function fitsHero({ready,inFrame,turning,barBottom,copyTop,bubbleTop,shown}){
 return ready&&inFrame&&!turning&&Math.min(copyTop,bubbleTop)-barBottom>=(shown?10:16)
}
export function createHeroBar(){
 let bar,frame,copy,measure,painted=false,locked=false;
 function update(turning=false){
  if(!bar)return;
  const visible=fitsHero({
   ready:painted,inFrame:frame.contains(document.getElementById('stage')),turning,
   barBottom:bar.getBoundingClientRect().bottom,
   copyTop:copy.getBoundingClientRect().top,bubbleTop:measure.getBoundingClientRect().top,
   shown:!bar.inert
  });
  const hide=!visible;
  if(bar.inert!==hide)bar.inert=hide
 }
 const sizing=new ResizeObserver(()=>resize());
 function resize(){
  if(!bar)return;
  const hero=frame.closest('.hero');
  hero.style.setProperty('--speech-h',measure.offsetHeight+'px');
  hero.style.setProperty('--bar-end',Math.ceil(bar.getBoundingClientRect().bottom)+'px');
  update(locked)
 }
 return {
  attach(portrait){
   sizing.disconnect();painted=false;
   bar=document.getElementById('hero-nav');frame=portrait;
   if(!bar){copy=measure=null;return}
   bar.inert=true;
   copy=frame.closest('.hero').querySelector('.hero-copy');
   measure=document.createElement('span');
   measure.className='bubble speech-reserve';measure.setAttribute('aria-hidden','true');
   measure.textContent=introduction;frame.append(measure);
   for(const item of [bar,frame,measure,copy])sizing.observe(item);
   resize()
  },
  reset(){painted=false;if(bar)bar.inert=true},
  draw(turning){
   if(!bar||painted)return;
   painted=true;locked=turning;update(turning)
  },
  scroll(turning){locked=turning;update(turning)},
  resize
 }
}
