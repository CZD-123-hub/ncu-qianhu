// 门槛一次只由一名通勤者使用。到达次序跨帧保存，队首通行后主动释放。
// 室内外切换时由调用者保留通勤对象，不依赖场景中临时的模型编号。
export function doorQueue(){
  const lines=new Map(),destinations=new Map();
  function release(actor){
    const key=destinations.get(actor);
    if(key===undefined)return;
    const queue=lines.get(key);
    const head=queue[0]===actor;
    queue.splice(queue.indexOf(actor),1);
    // 同一方向最多连续放行三人。仅在上一人完全离开时轮换，禁止抢占门槛。
    if(head&&actor.transfer&&queue.length){
      const direction=actor.transfer.enter;
      queue.run=queue.direction===direction?(queue.run||0)+1:1;
      queue.direction=direction;
      if(queue.run>=3&&queue[0].transfer?.enter===direction){
        const next=queue.findIndex(a=>a.transfer&&a.transfer.enter!==direction);
        if(next>0)queue.unshift(queue.splice(next,1)[0]);
      }
    }
    if(!queue.length)lines.delete(key);
    destinations.delete(actor);
  }
  function request(actor,id){
    if(destinations.get(actor)!==id){
      release(actor);
      if(!lines.has(id))lines.set(id,[]);
      lines.get(id).push(actor);
      destinations.set(actor,id);
    }
    return lines.get(id)[0]===actor;
  }
  return {request,release,waiting:id=>lines.get(id)?.length??0};
}
