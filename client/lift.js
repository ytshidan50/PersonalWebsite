// The low point of the hand in the 24-frame reach is around frame ten.
export const durationMs=docked=>docked?960:590;
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>x*x*(3-2*x);
export function liftFrame(elapsed,docked,height,size){
 const t=clamp(elapsed/durationMs(docked));
 const contact=docked?10/24:0;
 const reach=docked?ease(clamp(t/contact)):0;
 const pull=clamp((t-contact)/(1-contact));
 // Start with a gentle pull, accelerate on release and ease the edge out of view.
 const rise=pull**(docked?2.45:1.95);
 const travel=rise/(rise+(1-pull)**1.55);
 const grip=reach*(size*.265+4);
 return {offset:grip+(height-grip)*travel,pose:t,shine:travel,done:t>=1}
}
