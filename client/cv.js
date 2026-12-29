// No PDF request or reader download until a visitor opens the CV.
const dialog=document.getElementById('cv-dialog');
const page=document.getElementById('cv-page');
const area=(dialog||page).querySelector('.cv-body');
let controller;
function status(text) {
 const p=document.createElement('p');
 p.setAttribute('role','status');p.textContent=text;area.replaceChildren(p);
 return p
}
async function display(){
 controller?.abort();
 controller=new AbortController();
 const {signal}=controller;
 status('Loading CV…');
 try {
  const {render}=await import('./cv-reader.js');
  if(!signal.aborted)await render(area,signal)
 } catch {
  if(signal.aborted)return;
  controller.abort();
  const p=status('Couldn’t display the preview. ');
  const link=document.createElement('a');
  link.href='/ShidanCV.pdf';link.textContent='Open the PDF';p.append(link)
 }
}
if(page)display();
else{
 document.addEventListener('click',event=>{
  const link=event.target.closest('a[data-cv]');
  if(!link||event.defaultPrevented||event.button||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||!dialog.showModal)return;
  event.preventDefault();
  dialog.showModal();
  display()
 });
 dialog.querySelector('button').onclick=()=>dialog.close();
 dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close()});
 window.addEventListener('popstate',()=>{if(dialog.open)dialog.close()});
 dialog.addEventListener('close',()=>{
  controller?.abort();
  area.replaceChildren()
 })
}
