const icon=path=>'<svg aria-hidden="true" class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>';
const file=icon('M6 2h8l5 5v14a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1Z M14 2v6h5 M9 12h6 M9 16h4');
export const cvLink='<a href="/cv" data-cv aria-haspopup="dialog">'+file+'<span>View CV</span></a>';
const viewer=popup=>'<div class="cv-bar">'+
 '<strong id="cv-title">Shidan V <span> / CV</span></strong>'+
 '<a class="btn primary" href="/cv/download" download="ShidanCV.pdf">'+icon('M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5')+'Download</a>'+
 (popup?'<a class="cv-icon" href="/cv" title="Open CV in a new tab" aria-label="Open CV in a new tab" target="_blank" rel="noopener">'+icon('M14 3h7v7M21 3 10 14M9 4H4v16h16v-5')+'</a>'+
 '<button class="cv-icon" type="button" aria-label="Close CV" autofocus>'+icon('M6 6l12 12M6 18 18 6')+'</button>':
 '<a class="cv-icon" href="/" aria-label="Home" title="Home">'+icon('M3 11 12 3l9 8M5 10v11h5v-7h4v7h5V10')+'</a>')+
 '</div><div class="cv-body" role="region" aria-label="CV pages" tabindex="0"><p role="status">Loading CV…</p></div>';
export const cvDialog='<dialog id="cv-dialog" aria-labelledby="cv-title">'+viewer(true)+'</dialog>';
export const cvPage='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>CV | Shidan V</title>'+
 '<script>try{document.documentElement.dataset.theme=localStorage.getItem("shidan-refined-lime-theme")==="dark"?"dark":"light"}catch{}</script>'+
 '<link rel="stylesheet" href="/style.css"><script type="module" src="/cv.js"></script></head>'+
 '<body class="cv-standalone"><main id="cv-page" aria-labelledby="cv-title">'+viewer(false)+
 '<noscript><a href="/ShidanCV.pdf">Open PDF</a></noscript></main></body></html>';
