// Match the phone screen up to 3x, while bounding the number of samples
// on tablets, large monitors and devices with a high pixel density.
export function renderSize(width,height,density){
 const ratio=Math.min(Math.max(1,density||1),3,Math.sqrt(820000/(width*height)));
 return [Math.max(1,Math.round(width*ratio)),Math.max(1,Math.round(height*ratio))]
}
