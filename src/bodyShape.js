const shapes=new WeakMap();
// 用躯干骨骼权重平滑调整服装和身体，四种截面共用原绑定、鞋底和动画。
export function torsoShape(mesh,index){
  const source=mesh.geometry,{skinIndex,skinWeight}=source.attributes;
  if(!skinIndex||!skinWeight||!index)return;
  if(!shapes.has(source))shapes.set(source,[]);
  const cache=shapes.get(source);
  if(!cache[index]){
    let geo;
    const [width,depth]=[[0,0],[.069,.052],[-.055,-.046],[.022,.103],[.084,-.016],[-.038,.057],[.041,.022],[-.071,-.008]][index];
    const mask=mesh.skeleton.bones.map(b=>/^Spine/.test(b.name)?1:b.name==='Hips'?.35:0);
    for(let i=0;i<skinWeight.count;i++){
      let f=0;
      for(let j=0;j<4;j++)f+=skinWeight.getComponent(i,j)*mask[skinIndex.getComponent(i,j)];
      if(!f)continue;
      // 角色 GLB 使用归一化短整型法线。直接在该缓冲上累加微小三角面会截断为零。
      // 只调整受躯干影响的顶点，按局部缩放的逆转置保留原模型的平滑法线。
      geo??=source.clone();
      const {position:p,normal:n}=geo.attributes;
      const sx=1+width*f,sz=1+depth*f;
      p.setXYZ(i,p.getX(i)*sx,p.getY(i),p.getZ(i)*sz);
      const x=n.getX(i)/sx,y=n.getY(i),z=n.getZ(i)/sz;
      const len=Math.hypot(x,y,z);
      if(len>0)n.setXYZ(i,x/len,y/len,z/len);
    }
    geo?.computeBoundingSphere();
    cache[index]=geo??source;
  }
  mesh.geometry=cache[index];
}
