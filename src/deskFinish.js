import * as THREE from 'three';

// 家具共用细纹木饰面，去掉栈道板缝。色差与凹凸来自同一份确定性木纹。
let maps;
export function deskFinish(color){
  if(!maps){
    const width=512,height=256;
    const data=new Uint8Array(width*height*4);
    let seed=109;
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const u=2*Math.PI*x/width,v=2*Math.PI*y/height;
      const grain=v+.075*Math.sin(u+.7*Math.sin(v))+.026*Math.sin(2*u+3*v);
      const tone=216+7*Math.sin(17*grain)+5*Math.sin(57*grain)+
        6*Math.sin(4*v+Math.sin(u))+16*(seed/4294967296-.5);
      const k=4*(y*width+x);
      data[k]=data[k+1]=data[k+2]=tone;data[k+3]=255;
    }
    const map=new THREE.DataTexture(data,width,height);
    map.wrapS=map.wrapT=THREE.RepeatWrapping;
    map.generateMipmaps=true;
    map.magFilter=THREE.LinearFilter;
    map.minFilter=THREE.LinearMipmapLinearFilter;
    map.anisotropy=4;
    map.needsUpdate=true;
    maps=map;
  }
  return new THREE.MeshStandardMaterial({map:maps,color,roughness:.56,bumpMap:maps,bumpScale:.0016});
}
