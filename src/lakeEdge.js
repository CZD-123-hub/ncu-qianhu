import {bankDistance} from './lakeGrove.js';
// 以图书馆湖景照片为植被层次参考。位置由现有水域折线和地形推定，非测量点。
export function lakeEdge(water, terrain){
  const lake=water.find(w=>w.outer.some(([x,z])=>Math.hypot(x+58.7,z+160.4)<1));
  const trees=[],stones=[],grass=[],shrubs=[];
  if(!lake)return {trees,stones,grass,shrubs};
  let seed=302;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  function sample(x,z){
    const y=terrain.getHeight(x,z);
    if(y<-.13||y>4.5||Math.abs(terrain.getWalkHeight(x,z)-y)>.025||
       Number.isFinite(terrain.street.height(x,z,-Infinity)))return null;
    return {x,y,z};
  }
  const ring=lake.outer;
  for(let i=0;i<ring.length;i++){
    const [x,z]=ring[i], [u,v]=ring[(i+1)%ring.length];
    const len=Math.hypot(u-x,v-z);
    if(len<.1)continue;
    const dx=(u-x)/len,dz=(v-z)/len,rot=Math.atan2(-dz,dx);
    const point=(d,r)=>sample(x+dx*d-dz*r,z+dz*d+dx*r);
    // 只处理北、西两段，保留南岸拍摄点、桥头和广场通行空间。
    for(let d=.29;d<len;d+=.57){
      const a=x+dx*d,b=z+dz*d;
      if(a>55||b> -58||a> -24&&b> -138)continue;
      const patch=Math.sin(.21*a+.04*b)+.75*Math.cos(.29*b-.06*a);
      for(let k=0;k<2;k++){
        const p=point(d,.1+k*.45+.33*rand());
        if(p&&p.y<.67)stones.push({...p,y:p.y-.035,width:.36+.39*rand(),rot:rot+.23*(rand()-.5)});
      }
      if(patch>-.65)for(let k=0;k<3;k++){
        const p=point(d+rand()*.45,.93+rand()*(2.6+patch));
        if(p&&p.y>.17)grass.push({...p,y:p.y-.06,rot:rand()*6.28,s:.45+.46*rand(),color:patch>.55?'#687839':'#8e934a'});
      }
      if(patch>.12&&rand()<.71){
        const p=point(d,3+rand()*3.4);
        if(p&&bankDistance(p.x,p.z)>1.9&&p.y>.82)shrubs.push({...p,y:p.y-.09,s:.55+.41*rand(),rot:rand()*6.28,color:rand()<.5?'#4a6328':'#637d39'});
      }
    }
    for(let row=0;row<2;row++)for(let d=rand()*4;d<len;d+=4.7+rand()*3.2){
      const p=point(d,5+row*8+rand()*3);
      if(!p||p.x>45||p.z> -61||p.x> -24&&p.z> -138||p.y<1.1||
         Math.hypot(p.x+54,p.z+170)<6||trees.some(t=>Math.hypot(p.x-t.x,p.z-t.z)<4.6))continue;
      // 湖东向西北观测的裙楼视线，留出低冠间隙。
      const gap=Math.abs(p.z+115-(p.x-92)*.57);
      const height=(.61+row*.23+rand()*.28)*(gap<36?.74:1);
      trees.push({...p,rot:rand()*6.28,scale:height,willow:!row&&rand()<.56});
    }
  }
  return {trees,stones,grass,shrubs};
}
