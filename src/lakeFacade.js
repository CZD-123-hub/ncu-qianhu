import * as THREE from 'three';

// 湖侧端墙局部 -X 面朝南，世界 X 对应建筑局部 Z。按现有五跨白框分三扇。
export const lakeFace={left:-16.25,width:28.5,bottom:14.165,height:54.95,columns:15,rows:16};
let shared;
export function lakeWindows(){
  if(shared)return shared;
  const {columns,rows}=lakeFace;
  const w=columns*16,h=rows*24;
  const day=new Uint8Array(w*h*4),night=new Uint8Array(w*h*4);
  let seed=234821;
  for(let j=0;j<rows;j++)for(let i=0;i<columns;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const shade=.85+(seed&31)*.004+.04*Math.sin(j*.67);
    const blind=seed%7===0?12:19+(seed>>>12)%4;
    const lit=(seed>>>16)%10<4;
    for(let y=0;y<24;y++)for(let x=0;x<16;x++){
      const k=((24*j+y)*w+16*i+x)*4;
      const frame=x===0||y<3||y===17;
      // 以跨为单位控制卷帘开度。沿边渐暗，灯光窗格与白天遮挡共用随机种子。
      const seam=Math.min(x,16-x,y,24-y);
      const curtain=y>=blind;
      const fold=curtain?.08*Math.cos(x*1.42+seed%9):0;
      const v=frame?.23:shade*(curtain?1.08+fold:.89+.14*y/24)*(seam<2?.72:1);
      day.set([(75+17*j/rows)*v,(111+24*j/rows)*v,(137+27*j/rows)*v,255],k);
      const glow=lit&&!frame?(y>=blind ? .22 : .36+.6*y/24):0;
      night.set([225*glow,195*glow,(seed%3?142:244)*glow,255],k);
    }
  }
  function texture(data){
    const t=new THREE.DataTexture(data,w,h);
    t.colorSpace=THREE.SRGBColorSpace;
    t.generateMipmaps=true;
    t.minFilter=THREE.LinearMipmapLinearFilter;
    t.magFilter=THREE.LinearFilter;
    t.needsUpdate=true;
    return t;
  }
  shared={map:texture(day),emissiveMap:texture(night)};
  return shared;
}

// 一次性生成林带高度图。两米一个采样，树冠估算为椭球，空白区保持透光。
export function canopyField(groups){
  const size=256,data=new Uint8Array(size*size);
  for(const group of groups)for(const {x,y,z,scale} of group){
    const u=(x+320)*.5-.5,v=(z+448)*.5-.5,r=2.1*scale;
    if(u+r<0||v+r<0||u-r>=size||v-r>=size)continue;
    for(let j=Math.max(0,Math.ceil(v-r));j<=Math.min(size-1,v+r);j++)
      for(let i=Math.max(0,Math.ceil(u-r));i<=Math.min(size-1,u+r);i++){
        const cap=1-((i-u)**2+(j-v)**2)/(r*r);
        if(cap<=0)continue;
        const top=y+scale*(5+4.5*Math.sqrt(cap));
        data[j*size+i]=Math.min(255,Math.max(data[j*size+i],Math.round(top*8)));
      }
  }
  const map=new THREE.DataTexture(data,size,size,THREE.RedFormat);
  map.magFilter=map.minFilter=THREE.LinearFilter;
  map.needsUpdate=true;
  return map;
}
