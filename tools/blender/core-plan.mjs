import fs from 'node:fs';
import {coreBlocks,coreBlock,coreTrim} from '../../src/corePlan.js';
import {wallProfile,gateRadius,gateAnchor,guardZ} from '../../src/entranceProfile.js';
import {runxiHeight} from '../../src/roadApproaches.js';
const {buildings}=JSON.parse(fs.readFileSync(new URL('../../public/world/world.json',import.meta.url)));
const blocks=coreBlocks.map(p=>{
  const b=buildings.find(b=>coreBlock(b)===p);
  if(!b)throw Error(p.id);
  return {...p,w:b.w,d:b.d,poly:b.poly?.map(([x,z])=>[x-b.cx,z-b.cz])};
});
console.log(JSON.stringify({blocks,trim:Object.values(coreTrim).flat(),wallProfile,
  guard:guardZ-gateAnchor.z,gateRadius,bridge:Array.from({length:33},(_,i)=>runxiHeight(i-16))}));
