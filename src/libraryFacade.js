import {architecturalGlass} from './glassLight.js';
import {lakeFace} from './lakeFacade.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// 局部 +Z 为入口方向。门厅上方的板带必须退到门框之后，不能横穿玻璃。
export const libraryEntrance={width:11.4,height:4.1,z:15.2,y:1.5};
export function readingSlabs(level){
  const edge=libraryEntrance.width/2+.65;
  const parts=level===1
    ? [[-56.4,-edge,16.1],[-edge,edge,13.75],[edge,28.4,16.1]]
    : [[-56.4,28.4,16.1]];
  return parts.map(([left,right,front])=>({
    x:(left+right)/2,y:level*4.4,z:(front-20.1)/2,w:right-left,d:front+20.1
  }));
}

// 以实拍的六列窄窗和高处挑窗为依据，数值为现有塔身坐标系内的比例估算。
export const galleryOffset=-2.25;
export const plaqueX=19.85;
export const readingWindows=Array.from({length:42},(_,i)=>({
  x:1.89+i%6*1.36,y:26.8+Math.floor(i/6)*3.05
}));

// 04:42 西面：按白墙左右边缘归一化。西侧观察者画面向右为局部 -X。
export function eastReturn(box,stone,metal){
  // 侧廊柱间阴影只在转角窄槽内出现，保留上部楼梯洞和小窗控制点。
  box(stone,-4.28,45.32,13.6,9.56,54.36,.8,true);
  box(stone,-15.67,45.32,13.6,1.08,54.36,.8,true);
  for(const y of [18.5,32.1,45.7,59.3,71.96]){
    box(stone,-12.1,y,11.45,6.08,.58,5.1,true);
    box(metal,-12.1,y-.32,13.87,6.04,.065,.14);
  }
  for(const x of [-15.06,-9.13])box(stone,x,45.32,11.36,.19,54.36,5.28,true);
  for(let row=1;row<16;row++){
    box(metal,-4.28,18.2+row*3.4,14.003,9.54,.026,.016);
  }
}
export function westWindows(){
  const panes=[];
  for(let row=0;row<14;row++){
    // 04:42 西墙四角作平面透视校正，首末排窗心约为 66.8、24.2。
    const y=66.8-row*3.27;
    panes.push([14.82,y,2.25,2.77]);
    const small=row>=4&&row<10;
    if(small){
      for(let i=0;i<7;i++)panes.push([4.8-i*2.46,y,1.19,1.56]);
    }else{
      // 靠近左列的第一扇较窄，后面三扇宽窗在航拍中能看到双扇分格。
      for(const x of [4.62,.58,-4.09,-8.82])panes.push([x,y,x>4?2.55:4.15,2.61]);
    }
  }
  return panes;
}

// 西面与北面交界沿用塔楼局部坐标。玻璃放在窗台后，窗楣略挑出。
export function buildTowerReturn(box,stone,metal,glass,curtain=glass){
  box(stone,1.38,45.32,-18.66,40.2,54.36,.62,true);
  for(const [x,y,w,h] of westWindows()){
    box(glass,x,y,-19.02,w,h,.12);
    // 04:42 西立面窗格。分开密封条、上槛及窗台收边。
    box(metal,x,y+h/2-.032,-19.119,w,.064,.075);
    if(w>1.2){
      box(metal,x,y-h/2-.138,-19.326,w+.17,.029,.042);
      for(const edge of [-1,1])box(metal,x+edge*(w/2-.115),y-h/2+.054,-19.16,.086,.018,.032);
    }
    box(stone,x,y-h/2-.07,-19.12,w+.18,.14,.45,true);
    // 04:42 的白色窗洞侧壁和窗楣遮挡玻璃边缘，保留原窗心。
    for(const edge of [-1,1]){
      box(stone,x+edge*(w+.10)/2,y,-19.105,.10,h,.27,true);
      box(metal,x+edge*(w-.047)/2,y,-19.102,.047,h,.072);
    }
    box(stone,x,y+h/2+.05,-19.11,w+.2,.10,.28,true);
    box(metal,x,y-h/2+.032,-19.118,w,.064,.075);
    if(w>3){
      box(metal,x,y,-19.12,.078,h,.13);
      // 西侧双扇窗的上悬亮窗、窗台滴水唇。保留实拍校准的窗心与外框。
      box(metal,x,y+h*.29,-19.115,w,.044,.075);
      box(metal,x,y-h/2-.045,-19.347,w+.14,.032,.042);
    }
  }
  // 04:43 西侧架空层的梁底和柱后阴影。沿原有柱跨，保持通行净空。
  box(stone,1.38,18.04,-18.44,40.38,.32,1.62,true);
  box(metal,1.38,17.85,-19.08,40.06,.062,.075);
  for(let i=0;i<7;i++){
    const x=17.83-i*5.5;
    box(metal,x,15.95,-17.77,.093,3.72,.14);
    box(stone,x,17.62,-17.93,4.74,.17,.86,true);
  }
  // 屋顶收口沿白墙折回，深色压缝留在上沿以内。
  box(stone,1.38,72.51,-18.69,40.42,.24,.97,true);
  box(metal,1.38,72.31,-19.015,40.18,.065,.105);
  // 04:43 转角与 04:44 北面。柱廊上部是深色幕墙，层间横带仅在两边连续。
  box(curtain,21.68,44.78,-2.26,.28,53.12,32.65);
  for(const side of [-1,1]){
    box(stone,21.67,45.32,-2.26+side*16.61,.92,54.36,.75,true);
    for(let row=0;row<15;row++)
      box(stone,21.98,18.42+row*3.52,-2.26+side*14.65,.52,.42,3.21,true);
    box(metal,21.89,44.78,-2.26+side*12.98,.23,53.12,.17);
  }
  // 北侧大跨玻璃的竖缝与上下楼板保持独立进深，形成斜视遮挡。
  for(let col=1;col<10;col++)
    box(metal,21.93,44.78,-15.24+2.596*col,.235,52.96,col%2?.078:.12);
  for(let level=1;level<15;level++)
    box(metal,21.844,18.42+level*3.52,-2.26,.048,.075,25.92);
  // 04:44 北幕墙下缘偏中的通风百叶，尺寸按柱跨估计。
  for(const side of [-1,1])for(let i=0;i<15;i++){
    const y=18.42+i*3.52;
    box(stone,22.19,y-.19,-2.26+side*14.65,.29,.085,3.28,true);
  }
  box(metal,21.91,20.2,-2.26,.22,3.55,6.12);
  for(let i=0;i<8;i++)box(stone,22.06,18.78+i*.41,-2.26,.20,.105,5.92,true);
  for(const side of [-1,1])box(stone,22.05,20.2,-2.26+side*3.05,.23,3.65,.15,true);
  // 04:44 幕墙下方的横向挑檐及退后玻璃带。
  box(glass,19.76,16.02,-2.26,.16,4.16,31.5);
  box(stone,21.34,18.19,-2.26,1.44,.28,33.36,true);
  box(stone,21.64,71.96,-2.26,.97,1.08,33.95,true);
  for(let i=0;i<=7;i++){
    box(stone,20.95,16.02,13.5-i*4.5,1.18,4.16,.65,true);
    box(stone,20.58-i*5.5,16.02,-18.27,.77,4.16,1.2,true);
  }
}

export function buildLibraryEnvelope(group,addBox,stone,metal,glass,steel,glow,curtain=glass){
  const box=(mat,x,y,z,w,h,d,shadow=false)=>addBox(group,mat,x,y,z,w,h,d,shadow);
  // 右侧竖窗贯穿楼层，玻璃在白墙外侧、棱边内侧。顶部机房凸出女儿墙。
  for(const x of [10.99,13.65]){
    box(stone,x,43.3,14.61,.42,58.4,1.38,true);
    box(metal,x,43.3,15.32,.13,58.4,.065);
  }
  box(stone,12.32,74.38,13.82,3.19,4.36,3.78,true);
  for(let i=5;i<=20;i++)box(metal,12.32,i*3.4,14.91,2.29,.095,.1);
  box(metal,12.32,42.15,14.92,.085,55.8,.11);
  // 顶层突出方窗，向内退置深色玻璃，四面白色挑边形成真实遮挡。
  // 题字外墙与突出方窗同轴，底边止于裙房屋面。
  box(stone,18.96,42.2,11.91,5.08,56,4.18,true);
  box(stone,18.96,70.75,11.91,5.08,1.1,4.18,true);
  box(stone,plaqueX,61.4,14.95,4.25,5.66,2.05,true);
  box(glass,plaqueX,61.4,16.01,3.64,4.97,.13);
  for(const side of [-1,1]){
    box(stone,plaqueX+side*1.98,61.4,16.35,.3,5.65,1.06,true);
    box(stone,plaqueX,61.4+side*2.66,16.35,3.66,.33,1.06,true);
    box(metal,plaqueX+side*.6,61.4,16.1,.055,4.98,.08);
  }
  // 湖侧白色端框内为整面竖向深色幕墙，浅色收边保留在转角处。
  const {left,width,bottom,height,columns,rows}=lakeFace;
  box(curtain,-18.64,bottom+height/2,left+width/2,.16,height,width);
  // P18-15 局部上悬窗与偏暗的层间带，在玻璃外侧保留细薄挑边。
  for(let floor=1;floor<rows;floor++){
    const y=bottom+floor*height/rows;
    // 04:44 幕墙楼层带的下沿和竖框盖板分开，避免正面共面闪动。
    box(metal,-18.755,y-.095,left+width/2,.057,.041,width-.08);
    for(let j=1;j<columns;j+=2){
      box(steel,-18.81,y,left+j*width/columns,.072,.18,.082);
    }
    for(let col=1;col<columns-1;col++){
      if((floor*17+col*7)%13>1)continue;
      const step=width/columns,z=left+(col+.5)*step;
      box(metal,-18.81,y+.64,z,.21,.052,step-.12,true);
      for(const side of [-1,1])box(metal,-18.78,y+.37,z+side*(step*.5-.08),.13,.52,.042);
    }
  }
  // 横向层间带、窗梃与白框错开深度，避免移动时共面闪烁。
  for(let i=1;i<rows;i++)
    box(metal,-18.78,bottom+i*height/rows,-2,.21,.17,width);
  for(let i=1;i<columns;i++)if(i%3)
    box(metal,-18.75,41.64,left+i*width/columns,.12,height,.076);
  for(let i=0;i<=5;i++){
    box(steel,-18.77,41.64,-16.25+i*5.7,.13,54.95,.16);
  }
  for(const z of [-17.16,13.16])box(stone,-18.67,41.64,z,.4,55.1,1.55,true);
  // T03 与湖岸照均显示白色转角实墙，临湖幕墙只在侧面。平台退到立柱后。
  for(let bay=0;bay<5;bay++){
    // P18-15 湖侧逆光下可辨五跨透空顶架，取消原来堵住空隙的深色整板。
    for(let rib=0;rib<5;rib++){
      const z=left+bay*5.7+rib*1.14;
      box(stone,-17.65,69.78,z,2.72,1.45,rib===0?.29:.14,true);
    }
  }
  for(const z of [-17.16,13.16])box(stone,-17.72,71.04,z,2.5,4,1.55,true);
  box(stone,-18.52,71.8,-2,1.04,2.6,33.6,true);
  box(metal,-18.57,73.16,-2,.94,.12,33.68);
  for(const {x,y} of readingWindows){
    for(const side of [-1,1])box(stone,x+side*.54,y,14.29,.11,1.82,.44,true);
    // 窗楣、外挑窗台与凹槽在斜光下保留沿口阴影。
    box(stone,x,y-.91,14.37,1.19,.085,.55,true);
    box(metal,x,y+.88,14.33,1.02,.064,.29);
    box(metal,x,y+.43,14.3,1,.061,.09);
  }
  // 阅览翼的连续廊道。装饰均收在原裙房体积内，正门留空。
  for(let bay=0;bay<8;bay++){
    const x=-49+bay*10;
    if(Math.abs(x)<10)continue;
    for(let floor=0;floor<3;floor++){
      const y=[2.39,6.6,10.97][floor];
      for(const offset of [-2.85,0,2.85])box(metal,x+offset,y,13.97,.105,3.24,.27);
      box(metal,x,y+.67,13.94,8.65,.086,.28);
      if(!floor)continue;
      box(steel,x,y-.5,15.34,8.63,.077,.095,true);
      for(let i=-3;i<=3;i++)box(metal,x+1.13*i,y-1.06,15.34,.043,1.1,.05);
    }
  }
  // 石材转角踢脚与窗下阴缝，固定在裙楼既有表皮。
  for(let bay=0;bay<8;bay++){
    const x=-49+bay*10;
    if(Math.abs(x)<10)continue;
    for(const y of [4.31,8.66,12.99]){
      box(stone,x,y,14.54,8.68,.14,.88,true);
      box(metal,x,y-.11,14.77,8.63,.043,.095);
    }
  }
  for(let i=-4;i<4;i++){
    const x=(i+.5)*2.16;
    for(const z of [18.96,22.54])box(glass,x,6.57,z,2.05,.037,3.42);
    box(steel,x,6.49,20.76,2.08,.11,.072);
  }
  // 雨棚落在柱网和入口上方，玻璃板之间露出钢肋，面向广场的前缘设滴水线。
  // 雨棚下沿的滴水槽、连接板和嵌入灯带共用原有材质。
  for(let i=-4;i<=4;i++){
    const x=i*2.16;
    for(const z of [17.39,24.12]){
      box(steel,x,6.30,z,.32,.055,.32);
      for(const dx of [-.105,.105])box(metal,x+dx,6.26,z,.045,.034,.055);
    }
    if(i%2===0)box(glow,x,6.308,20.76,.058,.036,4.52);
  }
  box(steel,0,6.27,24.24,17.6,.09,.14);
  for(const z of [17.24,24.29])box(metal,0,6.44,z,17.6,.29,.18,true);
  for(let i=-4;i<=4;i++)box(metal,i*2.16,6.44,20.76,.106,.24,7.05,true);
  for(let i=-3;i<=3;i++){
    box(metal,i*2.16,6.28,23.88,.082,.22,.77);
    box(steel,i*2.16,6.54,20.76,.15,.03,6.81);
  }
  box(steel,0,6.34,24.4,17.6,.055,.047);
  box(glow,0,6.29,24.18,16.92,.042,.078);
  for(const side of [-1,1]){
    box(steel,side*5.95,3.88,15.6,.17,4.46,.17);
    box(glow,side*5.95,3.88,15.7,.056,3.88,.035);
    // 门侧固定玻璃的防撞带，保留中间两扇自动门的滑移范围。
    for(const y of [2.69,2.76])box(steel,side*4.27,y,15.22,2.72,.025,.024);
  }
}

// 地图中独立描出的阅览翼与主塔共用建筑语言。保留每栋原轮廓，玻璃退到柱廊内部。
// 白框不能进入只在中高档显示的通用装饰批次，否则竖屏远望时会只剩玻璃盒。
// 沿用描图平面，按湖岸地面照片估算三层廊带与屋面高差。碰撞与外观共享高度。
export function wingProfile(note,fallback){
  if(note==='library south podium wing')return {H:16.2,south:true};
  if(note==='library south projecting bay')return {H:12.7,balcony:true};
  if(note==='library east octagon annex')return {H:12.4};
  if(note==='library podium central cross wing')return {H:13.6};
  return {H:fallback};
}
// 04:40、04:42 横窗与中部楼梯间；04:43 北侧为竖向窄窗。
// 仅按图中现有地块识别，保留四层高度和占地，不推断产权或与主楼连通。
export function isWestBlock(b){
  return b.src==='traced'&&b.kind==='teaching'&&b.cx===-177&&b.cz===-264.5&&
    b.w===32&&b.d===57&&b.floors===4&&!b.rot;
}
function westBlock(put,stone,panes,w,d,H){
  const floor=H/4,face=-w/2;
  put(stone,0,H/2,0,w-.44,H,d-.44);
  put(stone,0,H-.18,0,w,.36,d);
  put(stone,0,.47,0,w,.94,d);
  // 04:42 裙房顶边与白色设备屏，轮廓收在原楼体投影内。
  for(const sign of [-1,1]){
    put(stone,sign*(w/2-.13),H+.28,0,.24,.56,d);
    put(stone,0,H+.28,sign*(d/2-.13),w-.52,.56,.24);
    put(stone,sign*(w/2-.15),H+.59,0,.30,.065,d);
    for(let j=0;j<3;j++)
      put(stone,sign*w*.28,H+.87,sign*d*.33+j*.86,.45,1.74,.22);
  }
  const core=-3.2;
  for(let i=0;i<4;i++){
    const y=(i+.55)*floor;
    // 走廊横窗在楼梯间两侧分段，窗台始终收在原碰撞轮廓内。
    for(const [a,b] of [[-d/2+3,core-3],[core+3,d/2-3]]){
      const span=(b-a)/2;
      for(let j=0;j<2;j++){
        const z=a+(j+.5)*span;
        put(panes,face+.16,y,z,.14,floor*.29,span-.53);
        put(stone,face+.105,y-floor*.16,z,.21,.11,span-.36);
        put(stone,face+.075,y+floor*.16,z,.15,.115,span-.39);
        put(stone,face+.071,y+.064*floor,z,.063,.047,span-.5);
        for(let k=-2;k<=2;k++)put(stone,face+.08,y,z+k*span/6,.1,floor*.29,.065);
      }
    }
    put(panes,face+.145,y,core,.17,floor*.63,3.48);
    put(stone,face+.08,y,core,.12,.1,3.52);
    for(const side of [-1,1]){
      for(let j=0;j<12;j++){
        const x=(j-5.5)*2.32;
        put(panes,x,y,side*(d/2-.145),side<0?.86:1.36,floor*(side<0?.68:.42),.17);
      }
    }
    put(panes,w/2-.15,y,0,.16,floor*.46,d-4);
  }
  for(const side of [-1,1]){
    put(stone,0,H+.21,side*(d/2-.26),w,.42,.45);
    put(stone,side*(w/2-.26),H+.21,0,.45,.42,d-.98);
    for(let i=0;i<3;i++)put(stone,-10+i*9,H+1.37,side*(d/2-1.73),.68,2.74,.68);
  }
}
export function readingWingBatch(){
  const stone=[],panes=[];
  function add({cx,cz,w,d,baseY,H,rotY,south,balcony,west}){
    const put=(list,x,y,z,width,height,depth)=>{
      const geo=new THREE.BoxGeometry(width,height,depth);
      const pos=geo.attributes.position,uv=geo.attributes.uv;
      for(let i=0;i<pos.count;i++){
        const u=i<8?depth:width;
        const v=i>=8&&i<16?depth:height;
        uv.setXY(i,uv.getX(i)*u/(list===panes?13:8),uv.getY(i)*v/(list===panes?H*4/3:8));
      }
      geo.translate(x,y,z);
      geo.rotateY(rotY);
      geo.translate(cx,baseY,cz);
      list.push(geo.toNonIndexed());
    };
    if(west)return westBlock(put,stone,panes,w,d,H);
    const level=H/3;
    const inset=south?3.6:balcony?2.55:1.82;
    put(panes,0,H/2,0,w-2*inset,H-.18,d-2*inset);
    if(south){
      // 湖侧近角的浅色楼梯间高于连续檐口，旁边保留三层开敞廊道。
      const face=w/2,corner=d/2-6.2;
      put(stone,face-1.06,(H+1.42)/2,corner,2.1,H+1.42,10.4);
      put(stone,face-3.21,H+1.2,corner,6.38,.46,10.56);
      for(const y of [level,2*level,H]){
        put(stone,face-.15,y-.22,corner,.26,.11,10.58);
        put(stone,face-.49,y-.62,-5.8,.94,.32,19.86);
      }
      for(const z of [-13.2,-7.1,-1]){
        put(stone,face-1.28,H/2,z,1.42,H,.38);
      }
    }
    // 水平分隔和薄窗梃沿实际玻璃面布置，柱廊后仍可辨认开间。
    for(const side of [-1,1]){
      const wall=side*(w/2-inset+.055);
      const span=d-inset*2,n=Math.max(2,Math.round(span/2.4));
      for(let i=0;i<=n;i++)put(stone,wall,H/2,span*(i/n-.5),.125,H,.086);
      for(let i=0;i<3;i++){
        put(stone,wall,(i+.69)*level,0,.154,.095,span);
        put(stone,wall,(i+.9)*level,0,.21,.24,span);
      }
    }
    if(balcony){
      for(let j=0;j<3;j++){
        const y=level*j;
        put(stone,0,y+.62,d/2-.15,w-.46,1.04,.26);
        for(let i=-3;i<=3;i++)put(stone,i*1.38,y+1.59,d/2-.26,.075,.94,.075);
        put(stone,0,y+2.05,d/2-.26,w-.74,.09,.11);
      }
    }
    put(stone,0,.54,0,w,1.08,d);
    for(let j=1;j<=3;j++)
      put(stone,0,j*level-.23,0,w+.16,j===3?1.06:.62,d+.16);
    for(const side of [-1,1]){
      const bays=Math.ceil(d/7.6);
      for(let i=0;i<=bays;i++){
        const z=(d-.86)*(i/bays-.5);
        put(stone,side*(w-.9)/2,H/2,z,.9,H,.82);
      }
      const count=Math.ceil(w/8.4);
      for(let i=1;i<count;i++)
        put(stone,(w-.9)*(i/count-.5),H/2,side*(d-.86)/2,.9,H,.86);
      for(let j=1;j<3;j++){
        put(stone,side*(w-.74)/2,level*j+.97,0,.14,.19,d-.8);
        put(stone,0,level*j+.97,side*(d-.74)/2,w-.84,.19,.14);
      }
    }
  }
  function finish(root,stoneMaterial,textures,env){
    if(!stone.length)return;
    const pbr=textures.facadePbr.glass_curtain||textures.facades.gym;
    const glass=new THREE.MeshStandardMaterial({
      map:pbr.map,roughness:.26,metalness:.16,color:'#708086',envMapIntensity:.74,
      emissiveMap:pbr.emissiveMap,emissive:pbr.emissiveMap?'#ffda9f':'#000000',emissiveIntensity:0
    });
    env.registerBuildingMaterial(architecturalGlass(glass,env,false,true));
    for(const [pieces,material] of [[stone,new THREE.MeshStandardMaterial({color:0xfaf9f1,
      normalMap:stoneMaterial.normalMap,normalScale:new THREE.Vector2(.27,.27),roughness:.81})],[panes,glass]]){
      const geo=mergeGeometries(pieces,false);
      geo.computeBoundingBox();
      const mesh=new THREE.Mesh(geo,material);
      mesh.castShadow=mesh.receiveShadow=true;
      mesh.userData.cullBounds=geo.boundingBox;
      mesh.userData.cullDist=560;
      root.add(mesh);
    }
  }
  return {add,finish};
}
