// The scene shares a single coordinate system. Each label sizes its own platform.
export const engine = `<div class="engine" aria-hidden="true"><span class="vapour">${Array.from({length:6},(_,i)=>'<i style="--i:'+i+'"></i>').join('')}</span><img src="/assets/loco.webp" alt=""></div>`;
export const depot = () => '<img class="depot" alt="" src="/assets/green-depot.svg">';
export const ends = '<img class="buffer" src="/assets/end-stop.svg" alt=""><img class="portal" src="/assets/arched-tunnel.svg" alt="">';
