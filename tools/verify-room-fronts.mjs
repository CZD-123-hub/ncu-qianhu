import assert from 'node:assert/strict';
import {roomIndex,paneGeometry,finAxes} from '../src/roomFronts.js';

for(const [kind,start,count] of [['dorm',0,32],['class',32,16],['dining',48,16]]){
  const used=new Set();
  for(let x=-250;x<250;x++){
    const id=roomIndex(kind,x/10,3.06,-1);
    assert.equal(id,roomIndex(kind,x/10,3.06,-1));
    assert(id>=start&&id<start+count);
    used.add(id);
  }
  assert.equal(used.size,count);
  for(const id of used){
    const g=paneGeometry(2,1,id),uv=g.attributes.uv;
    assert.equal(g.index.count,6);
    for(let i=0;i<4;i++){
      assert.equal(Math.floor(uv.getX(i)*8),id%8);
      assert.equal(Math.floor((1-uv.getY(i))*8),Math.floor(id/8));
      assert.equal(g.attributes.normal.getZ(i),1);
    }
    g.dispose();
  }
}
for(const low of [true,false]){
  for(const w of [25,35,50,78]){
    const axes=finAxes(w,3.4,low);
    assert(axes.length>0);
    axes.forEach((x,i)=>{
      assert(Math.abs(x)<w/2-5);
      if(i)assert(x-axes[i-1]>8);
    });
  }
}
console.log('通过 64 个窗景分区、贴图坐标、朝向及两档遮阳翼间距检查');
