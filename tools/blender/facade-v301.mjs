// 以教学楼 Blender 草稿的分翼和五层结构为起点。所有尺寸单位为米。
// 按材质一次合批；近远两档共用楼层标高、入口、窗洞、檐口和碰撞边界。
import {Document,NodeIO,Accessor} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {meshopt,weld} from '@gltf-transform/functions';
import {MeshoptEncoder} from 'meshoptimizer';
import {BoxGeometry,Color} from 'three';
import {roomIndex} from '../../src/roomFronts.js';
import {courts,rise,floors,depth} from '../../src/teachingPlan.js';
await MeshoptEncoder.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder});
const cube=new BoxGeometry(),{position,normal,uv}=cube.attributes;
for(const p of courts)for(const low of [true,false]){
  const doc=new Document(),buf=doc.createBuffer(),scene=doc.createScene(),groups=new Map();
  const W=p.width,D=depth/2,red='Masonry',stone='CastStone',metal='Metal',glass='Room';
  const white='#dedbd1',brick=p.style?'#a14c38':'#974538',dark='#384143';
  function box(kind,tint,x,y,z,w,h,d,index){
    if(!groups.has(kind))groups.set(kind,{P:[],N:[],C:[],U:[],I:[]});
    const {P,N,C,U,I}=groups.get(kind),base=P.length/3,c=new Color(tint);
    for(let i=0;i<24;i++){
      const X=x+w*position.getX(i),Y=y+h*position.getY(i),Z=z+d*position.getZ(i);
      const nx=normal.getX(i),ny=normal.getY(i),nz=normal.getZ(i);
      P.push(X,Y,Z);N.push(nx,ny,nz);
      // 窗洞背部、板底和近地转角的环境遮蔽随几何烘焙，阴天与手机档仍保留。
      const ao=(ny<0?.46:1)*(Y<.5?.66:1)*(Math.abs(Z)<8.58&&nz?.66:1);
      C.push(c.r*ao,c.g*ao,c.b*ao);
      if(kind===glass){
        const u=nz<0?1-uv.getX(i):uv.getX(i);
        U.push(((index%8)*96+2+92*u)/768,((7-Math.floor(index/8))*64+2+60*uv.getY(i))/512);
      }else U.push((nx?Z:X)/96+.5,(ny?Z:Y)/96+.5);
    }
    for(const k of cube.index.array)I.push(base+k);
  }
  box(stone,'#aaa79f',0,9,0,W,18,16.64);
  box(stone,white,0,18.27,0,W+.32,.66,18.38);
  box(stone,'#85817b',0,.45,0,W+.12,.9,18.08);
  // 端墙有实厚转角和狭长楼梯间窗。
  for(const side of [-1,1]){
    box(red,brick,side*(W/2-.36),9.28,0,.72,17.5,18);
    for(let j=0;j<5;j++){
      box(metal,dark,side*(W/2+.022),2.1+j*rise,0,.06,2.37,4.5);
      for(let k=-2;k<=2;k++)box(stone,white,side*(W/2+.065),2.1+j*rise,k*.88,.14,2.48,.07);
    }
    const panel=(m,c,x,y,z,w,h,d,idx)=>box(m,c,x,y,side*z,w,h,d,idx);
    for(let i=0;i<p.bays;i++){
      const x=6*(i+.5)-W/2,band=i%5===0;
      const pier=x-3;
      if(i)panel(band?red:stone,band?brick:white,pier,9.25,8.68,band?1.32:.62,17.6,.65);
      for(let j=0;j<floors;j++){
        const y=j*rise+.36;
        if(!j&&Math.abs(x)<=3)continue;
        const width=band||i%5===4?4.54:4.94;
        panel(red,brick,x,y+.53,8.63,6,1.08,.53);
        panel(stone,white,x,y+3.46,8.91,6,.28,.64);
        panel(stone,'#bcb8ac',x,y+1.06,8.8,width+.36,.13,.61);
        const idx=roomIndex('class',x,y,side);
        panel(glass,'#ffffff',x,y+2.21,8.42,width,2.14,.06,idx);
        for(const dx of [-1,1])panel(red,brick,x+dx*(width/2+.27),y+2.21,8.56,.54,2.32,.47);
        for(const dx of [-.5,-.25,0,.25,.5])panel(metal,dark,x+dx*width,y+2.18,8.49,.071,2.27,.1);
        panel(metal,dark,x,y+2.71,8.49,width,.075,.12);
        // 分窗百叶、部分放下的卷帘与金属护栏，远档保留轮廓。
        if(idx%4===1)panel(stone,'#b9b2a0',x,y+2.86,8.46,width-.08,.76,.025);
        if(!low){
          for(const dx of [-1,1])panel(metal,'#818480',x+dx*width*.49,y+2.21,8.52,.04,2.15,.08);
          for(const h of [1.29,1.44,1.62])panel(metal,dark,x,y+h,8.92,width,.038,.04);
          for(const dx of [-.45,0,.45])panel(metal,dark,x+dx*width,y+1.35,8.92,.05,.62,.05);
        }
      }
    }
    const entry=p.bays%2?6:12;
    panel(metal,'#283237',0,2,8.45,entry,3.3,.24);
    for(let i=0;i<entry;i++){
      const x=i-entry/2+.5;
      panel(glass,white,x,1.9,8.62,.94,2.94,.07,roomIndex('class',x,1,side));
      panel(metal,'#a3a39c',x+.47,1.9,8.7,.054,3,.1);
      if(Math.abs(x)<2)panel(metal,'#d2c5ac',x-Math.sign(x)*.39,1.54,8.78,.055,.91,.07);
    }
    panel(metal,dark,0,2.92,8.72,entry,.09,.09);
    panel(stone,white,0,3.75,10.05,entry+2.4,.32,3.28);
    panel(metal,'#413c36',0,3.56,10.05,entry+2,.08,3.14);
    for(let i=0;i<entry;i++)panel(metal,'#8b7962',i-entry/2+.5,3.5,10.05,.065,.12,3.1);
    for(const s of [-1,1])panel(red,brick,s*(entry/2+.38),2.08,8.77,.69,3.54,.6);
  }
  for(const [name,g] of groups){
    const mat=doc.createMaterial(name).setMetallicFactor(name===metal?.42:0).setRoughnessFactor(name===metal?.43:.82);
    function attr(type,data,A=Float32Array){return doc.createAccessor().setBuffer(buf).setType(Accessor.Type[type]).setArray(new A(data))}
    const prim=doc.createPrimitive().setMaterial(mat).setIndices(attr('SCALAR',g.I,Uint32Array))
      .setAttribute('POSITION',attr('VEC3',g.P)).setAttribute('NORMAL',attr('VEC3',g.N))
      .setAttribute('COLOR_0',attr('VEC3',g.C));
    if(name!==metal)prim.setAttribute('TEXCOORD_0',attr('VEC2',g.U));
    scene.addChild(doc.createNode(name).setMesh(doc.createMesh().addPrimitive(prim)));
  }
  await doc.transform(weld(),meshopt({encoder:MeshoptEncoder,level:'medium',quantizePosition:16}));
  const file=low?(p.style?'teaching.lod':'teaching_1.lod'):p.id;
  await io.write('public/models/'+file+'.glb',doc);
}
