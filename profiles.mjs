const marks={
 github:'<path fill="currentColor" d="M12 .7a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2.14c-3.21.71-3.89-1.35-3.89-1.35-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.71.08-.71 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.71 1.26 3.37.96.1-.74.4-1.25.73-1.54-2.56-.29-5.26-1.28-5.26-5.7 0-1.26.45-2.29 1.19-3.1-.12-.29-.51-1.47.11-3.06 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.24 2.77.12 3.06a4.46 4.46 0 0 1 1.18 3.1c0 4.43-2.7 5.4-5.28 5.69.42.36.79 1.06.79 2.14v3.14c0 .31.21.67.79.56A11.5 11.5 0 0 0 12 .7Z"/>',
 linkedin:'<g fill="currentColor"><rect x="2" y="8" width="4.3" height="14"/><circle cx="4.15" cy="3.8" r="2.4"/><path d="M9 8h4.1v2C15 6 22 6.5 22 13.2V22h-4.3v-7.8c0-4.2-4.4-3.8-4.4.2V22H9Z"/></g>',
 instagram:'<g stroke="currentColor" stroke-width="2.2" fill="none"><rect x="2" y="2" width="20" height="20" rx="6"/><circle cx="12" cy="12" r="4.9"/></g><circle cx="17.95" cy="6.05" r="1.33" fill="currentColor"/>',
 x:'<path fill="currentColor" fill-rule="evenodd" d="M1 2h6.5l5.6 7.5L19.5 2h2.6l-7.7 9.2L23 22h-6.6l-6-8L3.6 22H1l8.2-9.55ZM4.5 3.65l12.7 16.7h2.25L6.75 3.65Z"/>',
 facebook:'<path fill="currentColor" d="M14 23v-9h3.4l.55-4H14V7c0-1.35.45-2.06 2.14-2.06H18V1.27A23 23 0 0014.8 1C11.4 1 9.5 3 9.5 6.7V10H6v4h3.5v9Z"/>',
 reddit:'<g stroke="currentColor" fill="none" stroke-width="1.5" stroke-linecap="round"><ellipse cx="12" cy="14.5" rx="9" ry="6.4"/><path d="M4 12C1 12 1 7.5 5 9.9M20 12c3 0 3-4.5-1-2.1M12 8l1.3-5 4.4.8M9 17q3 2 6 0"/><circle cx="19" cy="4" r="1.5"/></g><g fill="currentColor"><circle cx="8.5" cy="13" r="1.4"/><circle cx="15.5" cy="13" r="1.4"/></g>',
 steam:'<g fill="none" stroke="currentColor"><circle cx="16" cy="8" r="5.3" stroke-width="2"/><circle cx="16" cy="8" r="2.9"/><circle cx="8.4" cy="17" r="3.42" stroke-width="1.5"/><path d="M0 13.2 8.4 17M10 15l3.1-3.75" stroke-width="3.1"/></g>',
};
// Keep display names separate from public handles and vanity paths.
export const profiles=[
 ['linkedin','LinkedIn','www.linkedin.com/in/ytshidan50/','Shidan V','ytshidan50'],
 ['github','GitHub','github.com/ytshidan50','YT SHIDAN','@ytshidan50'],
 ['instagram','Instagram','www.instagram.com/ytshidan50/','Shidan V','@ytshidan50'],
 ['x','X','x.com/ytshidan50','Shidan V','@ytshidan50'],
 ['facebook','Facebook','www.facebook.com/ytshidan50/','Shidan V','@ytshidan50'],
 ['reddit','Reddit','www.reddit.com/user/ytshidan50/','Shidan V','u/ytshidan50'],
 ['steam','Steam','steamcommunity.com/id/ytshidan50/','Shidan V','ytshidan50'],
];
export const mark=key=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+marks[key]+'</svg>';
export const profilePage=`<section id="socials" class="content" data-mood="Nod">
<h1 class="section-title">Socials</h1>
<div class="social-table">${profiles.map(([key,label,path,name,handle],i)=>`
 <a class="social-piece" id="profile-${key}" data-brand="${key}" href="https://${path}" aria-label="${label}, ${name} ${handle||''}" target="_blank" rel="noopener noreferrer" style="--i:${i}">
  <span class="social-face glass">
   <span class="social-mark">${mark(key)}</span>
   <strong>${name}</strong>${handle?'<span>'+handle+'</span>':''}
  </span>
 </a>`).join('')}</div></section>`;
