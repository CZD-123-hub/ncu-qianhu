// Estimated from ref/sat-z16.jpg. Local metres, positive Z south.
// Keep the accessible strip distinct from the much wider planted forecourt.
export const walks = [
  {id:'causeway', x:191,z:-167,length:130,width:9.2,angle:0,level:0.195},
  {id:'century', x:71,z:-254,length:170,width:9.6,angle:Math.PI/2,level:0.205}
].map(w=>({...w,rx:(w.angle?w.length:w.width)/2,rz:(w.angle?w.width:w.length)/2}));
export function onWalk(x,z,padding=0) {
  return walks.some(w=>Math.abs(x-w.x)<=w.rx+padding && Math.abs(z-w.z)<=w.rz+padding);
}
export function mapArrival(x,z,landmarks,yaw) {
  let distance=33, arrival={x,z,yaw};
  for (const lm of landmarks) {
    const d=Math.hypot(lm.x-x,lm.z-z);
    if(lm.spawn && d<distance) { arrival=lm.spawn; distance=d; }
  }
  return arrival;
}
