// 从正门出发，沿当前导航箭头用实际碰撞器行走。只在起点定位一次。
export async function axisRoute(page){
  const result=await page.evaluate(()=>{
    __setPaused(true);
    const {ui,player:p,physics}=__gta;
    __setCam('axis_walk');
    ui.guide.startAxis();
    const hint=document.getElementById('walk-hint');
    let meters=0,stall=0;
    const track=[];
    for(let i=0;i<12000;i++){
      ui.guide.update();
      const cue=hint.textContent;
      if(cue.includes('自动门')||cue.includes('未找到')||stall>50)
        return {cue,meters,track,end:[p.pos.x,p.pos.z]};
      const line=ui.guide.points,target=line[1]||line[0];
      if(!target)continue;
      if(!track.length||meters>track.at(-1)[0]+12)track.push([meters,p.pos.x,p.pos.z,cue]);
      const dx=target[0]-p.pos.x,dz=target[1]-p.pos.z,k=.125/Math.max(.125,Math.hypot(dx,dz));
      const pos=physics.movePlayer(dx*k,-.04,dz*k);
      const delta=Math.hypot(pos.x-p.pos.x,pos.z-p.pos.z);
      stall=delta<.005?stall+1:0;
      meters+=delta;p.pos.copy(pos);
    }
    return {cue:hint.textContent,meters,track,end:[p.pos.x,p.pos.z]};
  });
  console.log('axis',JSON.stringify(result));
  if(!result.cue.includes('自动门')||result.meters<450)throw Error('中轴线未到达门厅');
}
