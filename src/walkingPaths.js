// 用与玩家相同的水面、台阶、实体边界校正既有步行路线。只在建场时寻找绕行段。
export function walkingPaths(physics) {
  const height=(x,z)=>physics.terrain.getWalkHeight(x,z);
  function safe(x,z) {
    const y=height(x,z);
    if(y<.12)return false;
    const [u,v]=physics._resolveHardBoxes(x,y+.86,z);
    return Math.abs(u-x)+Math.abs(v-z)<.001;
  }
  function clear([x,z],[u,v]){
    const steps=Math.max(1,Math.ceil(Math.hypot(u-x,v-z)/.3));
    let y=height(x,z);
    for(let i=1;i<=steps;i++){
      const a=x+(u-x)*i/steps,b=z+(v-z)*i/steps,h=height(a,b);
      if(Math.abs(y-h)>.3||!safe(a,b))return false;
      y=h;
    }
    return true;
  }
  function snap(p){
    if(safe(...p))return p;
    for(let r=.6;r<=6;r+=.6)for(let j=0;j<20;j++){
      const q=[p[0]+r*Math.sin(j*.31416),p[1]+r*Math.cos(j*.31416)];
      if(safe(...q))return q;
    }
    return null;
  }
  function join(a,b){
    if(clear(a,b))return [b];
    const start={i:0,j:0,pos:a,g:0,score:0},open=[start],visited=new Set();
    while(open.length&&visited.size<1600){
      let best=0;
      for(let i=1;i<open.length;i++)if(open[i].score<open[best].score)best=i;
      const node=open[best];
      open[best]=open.at(-1);open.pop();
      const key=node.i*10000+node.j;
      if(visited.has(key))continue;
      visited.add(key);
      if(clear(node.pos,b)){
        const path=[b];
        for(let n=node;n.prev;n=n.prev){
          if(!clear(n.prev.pos,path[0]))path.unshift(n.pos);
        }
        return path;
      }
      for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
        const i=node.i+dx,j=node.j+dz;
        if(visited.has(i*10000+j))continue;
        const pos=[a[0]+.9*i,a[1]+.9*j];
        if(!clear(node.pos,pos))continue;
        const g=node.g+.9*Math.hypot(dx,dz);
        open.push({i,j,pos,g,score:g+1.18*Math.hypot(pos[0]-b[0],pos[1]-b[1]),prev:node});
      }
    }
    return null;
  }
  function circuit(points){
    const stops=points.map(snap).filter(Boolean);
    if(!stops.length)return [];
    const path=[stops[0]];
    for(const p of stops.slice(1)){
      const leg=join(path.at(-1),p);
      if(leg)path.push(...leg);
    }
    const back=join(path.at(-1),path[0]);
    return path.concat(back?back.slice(0,-1):path.slice(1,-1).reverse());
  }
  // 离散验路可能擦过花池的圆角，避让和原路点都受阻时沿实体边缘滑行。
  function slide(x,z){
    const [u,v]=physics._resolveHardBoxes(x,height(x,z)+.86,z);
    return safe(u,v)?[u,v]:snap([x,z]);
  }
  return {safe,circuit,slide};
}
