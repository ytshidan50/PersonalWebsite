import {profiles,mark} from './profiles.mjs';
const group=(page,title,url,links)=>`<div class="route-column" data-page="${page}">
  <h3><a href="${url}">${title}</a></h3>
  ${links.map(([path,text])=>'<a href="'+path+'">'+text+'</a>').join('')}
 </div>`;
const landing=group('landing','Home','/',[
 ['/#about','About'],['/socials','Socials'],['/works','Works'],['/#hobbies','Hobbies'],['/#contact','Connect with me']
]);
const work=group('portfolio','Portfolio','/portfolio',[
 ['projects','Projects'],['experience','Experience'],['education','Education &amp; Courses'],['skills','Skills'],
 ['certifications','Certifications &amp; Achievements'],['publications','Publications'],['community','Volunteering &amp; organizations'],
 ['languages','Languages'],['interests','Interests &amp; hobbies']
].map(([id,name])=>['/portfolio#'+id,name]).concat([['/works','Works'],['/socials','Socials']]));
const linkedin=profiles.find(([id])=>id==='linkedin')[2];
export const footer=`<footer>
 <section id="contact" class="correspondence" data-mood="Listen">
  <div class="invitation">
   <h2 class="section-title"><a class="anchor" href="#contact">Connect with me</a></h2>
   <div class="actions">
    <a class="btn primary glass" href="https://${linkedin}" target="_blank" rel="noopener noreferrer">${mark('linkedin')}LinkedIn</a>
    <a class="btn glass secondary" href="/socials">View all socials</a>
   </div>
  </div>
  <form class="composer glass" id="compose" method="post" action="/api/contact" aria-label="Send a message">
    <label>Your email<input type="email" name="email" placeholder="you@example.com" autocomplete="email" required maxlength="254"></label>
    <label class="body-field">Message<textarea name="message" rows="4" maxlength="3000" placeholder="What’s on your mind?" required></textarea></label>
    <input hidden aria-hidden="true" name="website" tabindex="-1" autocomplete="off">
    <div class="compose-actions"><p class="compose-status" role="status" aria-live="polite"></p><button class="btn primary" type="submit">Send</button></div>
  </form>
 </section>
 <div class="footnote">
  <div class="signoff"><strong>Shidan V</strong><span>Machine Learning &amp; Automation</span>
   <p>I’m glad you stopped by. I’d love to hear what you’re building.</p>
  </div>
  <nav aria-label="Footer">${landing}${work}</nav>
 </div>
</footer>`;
