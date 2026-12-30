import fs from 'node:fs';
import {campusWings,coreBlocks,coreBlock,coreTrim} from '../../src/corePlan.js';
import {forecourt,islandShrubs,wallProfile,gateRadius,gateAnchor,guardZ,gateAngle,gatePoint,whiteTop,redTop,isRedBay,wingBays,redDepth} from '../../src/entranceProfile.js';
import {runxiHeight} from '../../src/roadApproaches.js';
const {buildings}=JSON.parse(fs.readFileSync(new URL('../../public/world/world.json',import.meta.url)));
const blocks=coreBlocks.map(p=>{
  const b=buildings.find(b=>coreBlock(b)===p);
  if(!b)throw Error(p.id);
  return {...p,wing:campusWings.some(([id])=>id===p.id),w:b.w,d:b.d,poly:b.poly?.map(([x,z])=>[x-b.cx,z-b.cz])};
});
// 门楼两侧白廊与红廊首两跨。复用场景弧线，避免柱网与装饰脱开。
const bays=[];
for(const side of [-1,1])for(let i=0;i<Math.min(4,wingBays(side));i++){
  const red=isRedBay(side,i),a=gateAngle(side,i),b=gateAngle(side,i+1);
  for(const r of red?[gateRadius+2.5,gateRadius+2.5+redDepth]:[gateRadius]){
    const p=i?gatePoint(a,r):{x:side*15.1,z:-gateRadius},q=gatePoint(b,r);
    bays.push({p,q,b,red,top:red?redTop:whiteTop,width:i<=2?2.75:1.85});
  }
}
console.log(JSON.stringify({forecourt,islandShrubs,bays,blocks,trim:Object.values(coreTrim).flat().filter(name=>name!=='guard-kit'),wallProfile,
  guard:guardZ-gateAnchor.z,gateRadius,bridge:Array.from({length:33},(_,i)=>runxiHeight(i-16))}));
