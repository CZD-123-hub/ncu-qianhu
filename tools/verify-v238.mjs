import assert from 'node:assert/strict';
import {libraryFleet} from '../src/crossFloorReader.js';

// 只替换人物动画，使用正式调度逻辑；从十七层返程，在运行中追加九层请求。
for(const mode of ['同向','反向','已越过','玩家同乘']){
  const fleet=libraryFleet({link:{level:1,elapsed:0}});
  const {car}=fleet;
  const passenger=(level,stop,state)=>({
    level,stop,state,inst:{root:{position:{}}},arrive(n){this.level=n;}
  });
  const first=passenger(17,5,'乘梯');
  const waiting=passenger(9,mode==='反向'?13:5,'候梯');
  car.level=17;car.aboard.push(first);
  if(mode==='玩家同乘')assert.ok(car.join(17,5));
  const until=fn=>{
    for(let j=0;j<260;j++){
      if(fn())return;
      fleet.update(.05);
    }
    assert.fail(mode+' 调度超时');
  };
  until(()=>car.level<(mode==='已越过'?8:16));
  car.queue.push(waiting);
  if(mode==='反向'||mode==='已越过'){
    until(()=>first.level===5);
    assert.equal(car.queue[0],waiting);assert.equal(car.pickups,0);
    continue;
  }
  until(()=>first.level===9);
  if(car.guest){
    assert.equal(car.guest.arrival,9);
    car.guest.from=9;car.guest.arrival=0;
  }
  until(()=>car.aboard.includes(waiting));
  for(let j=0;j<30;j++)fleet.update(.05);
  assert.equal(car.level,9);assert.equal(car.inMotion,false);
  assert.equal(car.pickups,1);assert.equal(car.queue.length,0);
  waiting.state='乘梯';
  until(()=>first.level===5);
  assert.equal(waiting.level,5);
  if(car.guest)assert.equal(car.guest.arrival,5);
}
console.log('PASS v238 返程调度');

// 空梯回送期间不能在尚未到达的候梯层接入玩家，停稳后才允许合乘。
for(const [from,to] of [[17,5],[5,13]]){
  const fleet=libraryFleet({link:{level:to,elapsed:0}});
  const {car}=fleet;
  car.level=from;
  const stop=to===5?17:5;
  car.queue.push({level:to,stop,state:'候梯',inst:{root:{position:{}}}});
  fleet.update(.05);
  assert.ok(car.inMotion&&car.level!==from&&car.level!==to);
  assert.equal(car.join(to,stop),false);
  while(car.delay>0){
    const before=car.level;
    fleet.update(.05);
    assert.ok(Math.abs(car.level-before)<.21);
    assert.ok(Math.abs(car.level-to)<=Math.abs(before-to));
  }
  assert.equal(car.level,to);
  assert.equal(car.inMotion,false);
  assert.equal(car.join(to,stop),true);
}
console.log('PASS v239 空梯上下行');
