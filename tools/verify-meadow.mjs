import assert from 'node:assert/strict';
import * as T from 'three';
import {createMeadow} from '../src/meadow.js';

// 无遮挡连续草坪，检查已进入可见距离的草根在跨格前后是否仍在同一位置。
const terrain={flatDecks:[],meadowBlocked:()=>false,lawnHeight:()=>2,street:{height:()=>-Infinity}};
const loader={loadAsync:async()=>({scene:new T.Mesh(new T.BoxGeometry())})};
for(const low of [false,true]){
  const meadow=createMeadow(terrain,{buildings:[],fields:[]},loader,low);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(meadow.group.children.length,5);
  let previous,first,checks=0;
  const peaks=[0,0,0,0,0];
  for(let n=0;n<=96;n++){
    const p={x:1401+Math.min(n,96-n)*.5,z:1301+Math.min(n,96-n)*.25};
    for(let i=0;i<(n===0?160:1);i++)meadow.update(n+i*.02,p,n<48?.016:.09);
    const roots=new Map();
    meadow.group.children.forEach((mesh,j)=>{
      assert(mesh.count<mesh.instanceMatrix.count,mesh.name+' full');
      peaks[j]=Math.max(peaks[j],mesh.count);
      const a=mesh.instanceMatrix.array;
      for(let i=0;i<mesh.count;i++){
        const x=a[i*16+12],z=a[i*16+14],reach=mesh.geometry.attributes.aReach.getX(i);
        roots.set([j,x,z].join(','),{x,z,reach});
      }
    });
    if(!n)first=roots;
    if(previous){
      for(const [from,to] of [[previous,roots],[roots,previous]]){
        for(const [key,{x,z,reach}] of from){
          if(Math.hypot(x-p.x,z-p.z)<reach-.6){
            assert(to.has(key),'visible root changed '+key+' step '+n);
            checks++;
          }
        }
      }
    }
    previous=roots;
  }
  assert(peaks.every(x=>x>0));
  assert(checks>10000);
  for(const [key,{x,z,reach}] of first)if(Math.hypot(x-1401,z-1301)<reach)assert(previous.has(key));
  console.log({low,checks,peaks});
}
