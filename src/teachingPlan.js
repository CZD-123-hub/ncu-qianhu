// 占地沿用正射描图。两处楼名待确认，外观证据与估计见 CAMPUS_REFERENCE.md。
export const courts=[
  {id:'teaching_1',x:-217,z:-880.5,width:90,bays:15,style:0},
  {id:'teaching_2',x:-373,z:-432,width:60,bays:10,style:1},
];
export const rise=3.6,depth=18,floors=5;
export function courtTrees(p){
  const out=[];
  for(let side of [-1,1])for(let i=0;i<Math.floor(p.width/16);i++){
    const x=side*(p.style?10.2+i*9.4:7.6+i*8.3+.85*Math.sin(i*3+side));
    out.push({x:p.x+x,z:p.z+14.5+1.2*Math.cos(i*4+side),scale:.90+.16*Math.cos(i*2+side)});
  }
  return out;
}
