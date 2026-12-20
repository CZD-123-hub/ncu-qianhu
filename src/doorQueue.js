// 门槛一次只由一名通勤者使用。到达次序跨帧保存，队首通行后主动释放。
// 室内外切换时由调用者保留通勤对象，不依赖场景中临时的模型编号。
export function doorQueue(){
  const lines=new Map(),destinations=new Map();
  function release(actor){
    const key=destinations.get(actor);
    if(key===undefined)return;
    const queue=lines.get(key);
    queue.splice(queue.indexOf(actor),1);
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
