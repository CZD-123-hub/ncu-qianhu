import assert from 'node:assert/strict';
import {Group} from 'three';
import {registerTrim} from '../src/coreModels.js';
import './verify-v281.mjs';

// 只模拟网络和解码结果。保留真实的距离判定、挂载、去重及重试逻辑。
for(const low of [true,false]){
  for(const missing of [false,true]){
    const root=new Group(), loads=new Set(),updates=[],urls=[];
    const loader={async loadAsync(url){
      urls.push(url.split('?')[0]);
      url=url.split('?')[0];
      if(url.endsWith('gate-verge.glb')||(missing&&url.endsWith('gate-verge.lod.glb')))throw Error('模拟断连');
      return {scene:new Group()};
    }};
    registerTrim({id:'main_gate',x:191,z:-20},root,loader,low,updates,loads);
    const tick=z=>updates.forEach(f=>f({x:191,z}));
    tick(450);
    assert.equal(urls.length,0);
    tick(-141);
    tick(-141);
    await Promise.all([...loads]);
    assert.equal(loads.size,0);
    tick(-141);
    const requests=urls.filter(u=>u.includes('gate-verge'));
    assert.deepEqual(requests,low?['./models/gate-verge.lod.glb']:['./models/gate-verge.glb','./models/gate-verge.lod.glb']);
    assert.equal(!!root.getObjectByName('detail-gate-verge')?.visible,!missing);
    assert.equal(loads.size,0);
    tick(450);
    assert.ok(!root.getObjectByName('detail-gate-verge')?.visible);
  }
}
console.log('门区双档回退、失败冷却、请求去重及离场隐藏通过');
