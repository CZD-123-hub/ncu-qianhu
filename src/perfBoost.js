// 只错开非交互环境更新。首次进入、传送和重返室外立即补齐。
const cadence={shoreDetails:[4,0],grassField:[2,1],meadow:[3,2],worldBuilt:[4,2]};
export class PerformanceBoost {
  frameCount=0;
  meadowDt=0;
  tick(dt,pos,economy,inside){
    this.frameCount++;
    this.force=!economy||this.x===undefined||(pos.x-this.x)**2+(pos.z-this.z)**2>16;
    this.x=inside?undefined:pos.x;
    this.z=pos.z;
    this.meadowDt=inside?0:this.meadowDt+dt;
  }
  shouldUpdate(key){
    const [interval,phase]=cadence[key];
    return this.force||this.frameCount%interval===phase;
  }
  takeMeadowDt(){
    const elapsed=this.meadowDt;
    this.meadowDt=0;
    return elapsed;
  }
}
