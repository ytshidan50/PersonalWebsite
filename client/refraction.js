// A rounded rectangle with a clear centre and a tangent join at the
// shoulder. Precompute the surface normal and ray lengths.
export function glassShape(width,height,radius){
 const r=Math.max(0,Math.min(radius,width/2,height/2));
 const lip=Math.min(19,r*.86,Math.min(width,height)*.23);
 const thickness=Math.min(2.25*lip,Math.min(width,height)*.39);
 return {cx:width/2-r,cy:height/2-r,r,lip,thickness}
}

// Compute once on resize. The ray travels from air into glass (n=1.5).
// Snell's law gives the direction inside it. Schlick's approximation
// mixes in the reflected ray only at grazing incidence.
export function eachRay(width,height,w,h,shape,store){
 const {cx,cy,r,lip,thickness}=shape;
 if(!lip)return;
 const eta=1/1.5,F0=((1-eta)/(1+eta))**2;
 for(let j=0;j<h;j++){
  const py=(j+.5)*height/h,y=py-height/2;
  const vy=Math.max(0,Math.abs(y)-cy)*Math.sign(y);
  const middle=Math.abs(y)<height/2-lip;
  for(let i=0;i<w;i++){
   const px=(i+.5)*width/w,x=px-width/2;
   if(middle&&px>r&&px<width-r){
    i=Math.ceil((width-r)*w/width)-1;
    continue
   }
   const vx=Math.max(0,Math.abs(x)-cx)*Math.sign(x);
   const length=Math.sqrt(vx*vx+vy*vy);
   const depth=r-length;
   if(depth>=lip||depth< -1||!length)continue;
   const u=Math.max(0,depth/lip);
   const slope=(1-u)*(1-u);
   const inv=1/Math.sqrt(slope*slope+u*u);
   const sinI=slope*inv,cosI=u*inv;
   const cosT=Math.sqrt(1-eta*eta*sinI*sinI);
   const sinDelta=sinI*(cosT-eta*cosI);
   const bend=thickness*sinDelta/Math.sqrt(1-sinDelta*sinDelta);
   const reflection=(F0+(1-F0)*(1-cosI)**5)*sinI;
   store(j*w+i,vx/length,vy/length,bend,reflection)
  }
 }
}
