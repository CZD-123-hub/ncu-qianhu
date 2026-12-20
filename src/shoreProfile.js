// 水域来自项目卫星描绘。只在两段近岸融合原 DEM，避免误改桥台和广场。
// 位置为世界坐标，坡度和绿化退距是景观估计。
const reaches=[[-99,75,-216,-15],[297,445,-1270,-1168]];
const smooth=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)};
function weight(x,z){
  for(const [l,r,n,s] of reaches){
    const margin=Math.min(x-l,r-x,z-n,s-z);
    if(margin<=0)continue;
    const bridge=z<-1000?smooth((Math.abs(z+1218)-9)/7):1;
    return smooth(margin/14)*bridge;
  }
  return 0;
}
function inside(x,z,ring){
  let hit=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [a,b]=ring[i],[c,d]=ring[j];
    if((b>z)!==(d>z)&&x<a+(z-b)*(c-a)/(d-b))hit=!hit;
  }
  return hit;
}
export function shoreProfile(polygons){
  const lines=[];
  for(const polygon of polygons)for(const ring of [polygon.outer,...polygon.holes]){
    ring.forEach(([x,z],i)=>{
      const [u,v]=ring[(i+1)%ring.length],dx=u-x,dz=v-z,len2=dx*dx+dz*dz;
      if(len2<.001||!reaches.some(([l,r,n,s])=>Math.max(x,u)>l-18&&Math.min(x,u)<r+18&&
          Math.max(z,v)>n-18&&Math.min(z,v)<s+18))return;
      lines.push({x,z,dx,dz,len2,polygon});
    });
  }
  return (x,z,h)=>{
    const blend=weight(x,z);
    if(!blend)return h;
    let best=18*18,water;
    for(const line of lines){
      const {dx,dz,len2}=line,a=x-line.x,b=z-line.z;
      const t=Math.max(0,Math.min(1,(a*dx+b*dz)/len2));
      const distance=(a-t*dx)**2+(b-t*dz)**2;
      if(distance<best){best=distance;water=line.polygon}
    }
    if(!water)return h;
    const lake=inside(x,z,water.outer)&&!water.holes.some(r=>inside(x,z,r));
    const d=Math.sqrt(best);
    // 水线内留极浅的收口，水线外由湿滩逐渐过渡到缓坡，坡顶回接原高程。
    const roll=.19*Math.sin(x*.27+z*.1)+.13*Math.sin(z*.42-x*.19);
    const bank=lake?Math.max(-1.65,.08-d*.41):
      .08+1.18*(1-Math.exp(-.32*d))+(1.02+roll)*smooth(d/11)+.065*Math.sin(x*.8+z*.7)*smooth(d/2)*(1-smooth(d/8));
    return h+(bank-h)*blend*(1-smooth((d-9)/9));
  };
}

// 将近岸网格细分为约 2 米。相邻粗网格边界仍在线性边上，地块间共用世界坐标。
export function refineBanks(geo,segX,segZ,height,uvSize,x0,z0,compact=false){
  const pos=geo.attributes.position;
  // 校训墙东侧原有大三角形盖住弯道。只增加地面几何采样，不套用岸线高程。
  const near=(x,z)=>(x>179&&x<334&&z> -392&&z< -291)||reaches.some(([l,r,n,s])=>x>l-26&&x<r+26&&z>n-26&&z<s+26);
  const dx=pos.getX(1)-pos.getX(0),dz=pos.getZ(segX+1)-pos.getZ(0);
  const cells=[];
  for(let j=0;j<segZ;j++)for(let i=0;i<segX;i++){
    const k=j*(segX+1)+i;
    const x=pos.getX(k)+dx/2,z=pos.getZ(k)+dz/2;
    if(near(x,z))cells.push({k,x,z});
  }
  if(!cells.length)return;
  const xyz=Array.from(pos.array),uv=Array.from(geo.attributes.uv.array);
  const replaced=new Set(cells.map(c=>c.k)),indices=[],lookup=new Map();
  const quad=(a,b,c,d)=>indices.push(a,c,b,c,d,b);
  for(let j=0;j<segZ;j++)for(let i=0;i<segX;i++){
    const k=j*(segX+1)+i;
    if(!replaced.has(k))quad(k,k+1,k+segX+1,k+segX+2);
  }
  const N=10;
  for(const {k,x,z} of cells){
    const a=k,b=k+1,c=k+segX+1,d=c+1,rows=[];
    const lerp=(p,q,t)=>pos.getY(p)*(1-t)+pos.getY(q)*t;
    for(let j=0;j<=N;j++){
      const row=[];
      for(let i=0;i<=N;i++){
        const u=i/N,v=j/N;
        if((i===0||i===N)&&(j===0||j===N)){
          row.push(j===0?(i===0?a:b):(i===0?c:d));
          continue;
        }
        const key=(Math.floor(k/(segX+1))*N+j)*(segX*N+1)+k%(segX+1)*N+i;
        if(!lookup.has(key)){
          const px=pos.getX(a)*(1-u)+pos.getX(b)*u,pz=pos.getZ(a)*(1-v)+pos.getZ(c)*v;
          let y=height(px,pz);
          if(i===0&&!near(x-dx,z))y=lerp(a,c,v);
          if(i===N&&!near(x+dx,z))y=lerp(b,d,v);
          if(j===0&&!near(x,z-dz))y=lerp(a,b,u);
          if(j===N&&!near(x,z+dz))y=lerp(c,d,u);
          lookup.set(key,xyz.length/3);
          xyz.push(px,y,pz);
          uv.push((px-x0)/uvSize,(pz-z0)/uvSize);
        }
        row.push(lookup.get(key));
      }
      rows.push(row);
    }
    // 低档只简化完全平坦的细分块。保留每个边缘采样点，与相邻斜坡共享顶点。
    const flat=compact&&rows.every(row=>row.every(index=>Math.abs(xyz[index*3+1]-xyz[a*3+1])<.0001));
    if(flat){
      const center=rows[N/2][N/2];
      for(let i=0;i<N;i++){
        indices.push(center,rows[0][i+1],rows[0][i],center,rows[N][i],rows[N][i+1],
          center,rows[i][0],rows[i+1][0],center,rows[i+1][N],rows[i][N]);
      }
    }else for(let j=1;j<=N;j++)for(let i=1;i<=N;i++)
      quad(rows[j-1][i-1],rows[j-1][i],rows[j][i-1],rows[j][i]);
  }
  for(const [name,data] of [['position',xyz],['uv',uv],['normal',new Float32Array(xyz.length)]]){
    const old=geo.attributes[name];
    geo.setAttribute(name,new old.constructor(new Float32Array(data),old.itemSize));
  }
  geo.setIndex(indices);
}
