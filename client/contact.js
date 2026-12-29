const form=document.querySelector('footer #compose');
const send=form.querySelector('button[type=submit]'),status=form.querySelector('[role=status]');
const {email,message}=form.elements;
form.addEventListener('input',e=>{e.target.setCustomValidity('');status.textContent=''});
form.addEventListener('submit',async e=>{
 e.preventDefault();
 if(send.disabled)return;
 message.setCustomValidity(message.value.trim()?'':'Please fill in this field');
 email.setCustomValidity(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())?'':'Enter a complete email address');
 if(!form.reportValidity())return;
 const body=JSON.stringify(Object.fromEntries(new FormData(form)));
 send.disabled=true;send.textContent='Sending…';status.textContent='';
 for(const field of [email,message])field.readOnly=true;
 try{
  const res=await fetch('/api/contact',{method:'POST',headers:{'Content-Type':'application/json'},body,signal:AbortSignal.timeout(15000)});
  if(res.status===400||res.status===422){status.textContent='Check your email address and message';return}
  if(res.status===429){status.textContent='Please wait a few minutes before sending another message';return}
  if(!res.ok||!(await res.json()).received)throw Error();
  form.reset();form.classList.add('sent');
  status.textContent='Thanks, your message is in my inbox';

 }catch{
  status.textContent='I couldn’t confirm receipt. Please try again or reach me on LinkedIn'
 }finally{
  send.disabled=false;send.textContent='Send';
  for(const field of [email,message])field.readOnly=false
 }
});
