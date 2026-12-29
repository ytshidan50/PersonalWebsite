export function bindAttachments(reader,low){
 for(const row of reader.querySelectorAll('.photo-roll'))setupRoll(row,low)
}
function setupRoll(row,low){
  const controls=row.parentElement.querySelector('.photo-controls');
  for(const img of row.querySelectorAll('img'))img.onerror=()=>{
    const figure=img.closest('figure');figure.remove();
    if(!row.childElementCount){
     const attachment=row.closest('.attachment');row.parentElement.remove();
     if(!attachment.textContent.trim())attachment.remove()
    }else update()
  };
  function update(){
    if(!controls)return;
    const len=row.childElementCount,idx=Math.min(len-1,Math.round(row.scrollLeft/Math.max(1,row.clientWidth)));
    controls.hidden=len<2;controls.firstElementChild.disabled=idx===0;controls.lastElementChild.disabled=idx>=len-1;
    controls.querySelector('span').textContent=(1+idx)+' / '+len
  }
  if(controls)controls.onclick=e=>{const btn=e.target.closest('[data-step]');if(btn)row.scrollBy({left:Number(btn.dataset.step)*row.clientWidth,behavior:low.matches?'instant':'smooth'})};
  row.addEventListener('scroll',update,{passive:true});update()
 }
