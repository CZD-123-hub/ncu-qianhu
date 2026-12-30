import * as THREE from 'three';

// 共享两张 768×512 图集。位置决定窗景，日夜使用相同的帘布、书架及桌面轮廓。
export function roomIndex(kind,x,y,side=0){
  let hash=Math.imul(Math.round(x*10),179)+Math.imul(Math.round(y*10),37)+side*13;
  // 打散规则窗距，避免相邻楼层出现棋盘格亮灯。
  hash=Math.imul(hash^(hash>>>16),0x7feb352d);
  hash=Math.imul(hash^(hash>>>15),0x846ca68b);
  hash^=hash>>>16;
  return kind==='dorm'?hash&31: (kind==='class'?32:48)+(hash&15);
}
export function roomMaterial(env){
  function atlas(night){
    const canvas=document.createElement('canvas');
    canvas.width=768;canvas.height=512;
    const ctx=canvas.getContext('2d');
    const rect=(color,...args)=>{ctx.fillStyle=color;ctx.fillRect(...args)};
    for(let i=0;i<64;i++){
      ctx.save();
      ctx.translate(i%8*96,Math.floor(i/8)*64);
      ctx.beginPath();ctx.rect(0,0,96,64);ctx.clip();
      const dorm=i<32,teaching=i>=32&&i<48;
      const warm=dorm?i%4!==1:!teaching;
      const light=ctx.createLinearGradient(0,0,0,64);
      light.addColorStop(0,night?(warm?'#ffdda8':'#d5edff'):'#9bb1bd');
      light.addColorStop(.56,night?(warm?'#cb965a':'#91abba'):'#445967');
      light.addColorStop(1,night?'#664930':'#263e50');
      rect(light,0,0,96,64);
      for(const x of dorm?[39]:[12,58])rect(night?'#fff6da':'#bcc7bf',x,9,22,2);
      if(dorm){
        const offset=i%3*12;
        rect('#242f38',21+offset,45,39,3);
        for(let j=0;j<6;j++){
          const h=5+(i+j*3)%9;
          rect(['#593b37','#445566','#9c8861'][j%3],22+offset+j*3,45-h,2,h);
        }
        rect('#202736',44+offset,33,15,12);
        rect('#7193a0',45+offset,34,13,9);
        for(const side of [-1,1]){
          const width=6+((i*11+side*7+42)%34);
          for(let k=0;k<width;k++){
            ctx.globalAlpha=.72+.19*Math.cos(k*.88);
            rect(night?'#735744':['#8ba7b4','#bdac98','#7e9491','#a4999b'][i%4],side<0?k:95-k,3,1,58);
          }
          ctx.globalAlpha=1;
        }
      }else{
        if(teaching){
          const shade=(i*7)%5;
          rect(['#263d40','#35484a','#516262','#213136','#525957'][shade],17,19,62,16);
          rect('#7b7368',17,35,62,1);
        }
        for(const y of [41,53])for(let x=i%5;x<96;x+=21){
          rect('#26363f',x,y-4,8,6);
          rect('#4b413c',x-3,y,19,3);
          rect('#34424b',x,y,1,10);
        }
        if(teaching){
          // 同一房间的昼夜窗帘开度一致，按图集格变化。
          for(const side of [-1,1]){
            const width=(i*13+(side>0?19:5))%33;
            for(let k=0;k<width;k++){
              ctx.globalAlpha=.68+.16*Math.sin(k*1.8);
              rect(night?'#947a59':['#627475','#87928d','#95907e','#656960'][i%4],side<0?k:95-k,1,1,62);
            }
            ctx.globalAlpha=1;
          }
          if(i%3===1)rect(night?'#a79878':'#76827e',0,0,96,8+i%17);
        }
        rect('#223945',47,0,2,64);
        rect('#223945',0,15,96,2);
      }
      if(night&&(i*13%17)<(dorm?6:teaching?8:3))rect('#000',0,0,96,64);
      ctx.restore();
    }
    const tex=new THREE.CanvasTexture(canvas);
    tex.colorSpace=THREE.SRGBColorSpace;
    return tex;
  }
  const mat=new THREE.MeshStandardMaterial({map:atlas(false),emissiveMap:atlas(true),
    emissive:'#e4d9cb',metalness:.37,roughness:.24,envMapIntensity:1.15});
  env.registerBuildingMaterial(mat);
  return mat;
}

// 玻璃紧贴实体背板，单面四顶点即可。边缘内缩两像素避免图块串色。
export function paneGeometry(width,height,index){
  const g=new THREE.PlaneGeometry(width,height),uv=g.attributes.uv;
  for(let i=0;i<uv.count;i++){
    uv.setXY(i,((index%8)*96+2+92*uv.getX(i))/768,
      ((7-Math.floor(index/8))*64+2+60*uv.getY(i))/512);
  }
  return g;
}

// 与长立面的开间轴线共用，品质切换时外机与遮阳翼均不重叠。
export function finAxes(width,bayWidth,low){
  const n=Math.min(18,Math.floor((width-2.4)/bayWidth)),axes=[];
  for(let i=3;i<=n-3;i+=low?4:3)axes.push((i/n-.5)*(width-2.4));
  return axes;
}

// 外机正面共用一张小纹理，避免为每道格栅生成实体。
export function condenserMaterial(){
  const canvas=document.createElement('canvas');
  canvas.width=128;canvas.height=80;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#cbcabe';ctx.fillRect(0,0,128,80);
  ctx.translate(40,40);
  ctx.fillStyle='#414b50';ctx.strokeStyle='#a3ada9';
  for(let r=34;r>0;r-=4){
    ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);
    if(r===34)ctx.fill();
    ctx.stroke();
  }
  ctx.save();
  for(let i=0;i<12;i++){
    ctx.rotate(Math.PI/6);ctx.fillStyle='#969f9c';ctx.fillRect(-1,0,2,34);
  }
  ctx.restore();
  ctx.fillStyle='#477881';ctx.fillRect(44,-27,34,8);
  ctx.fillStyle='#818786';
  for(let y=-8;y<28;y+=5)ctx.fillRect(44,y,34,2);
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({map,roughness:.78});
}
