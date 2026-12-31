import * as THREE from 'three';
import {ribbon} from './pavement.js';

import {districtLinks,crossing,facultyWalks,huiyuanLinks,campusAccessPaths} from './districtPaths.js';
const [approach,island]=districtLinks[2].pts;


export function buildDistrictLinks(root,terrain,physics,textures){
  const stone=new THREE.MeshStandardMaterial({map:textures.sidewalkPbr.map,color:0xeadfc9,roughness:.86});
  const dark=new THREE.MeshStandardMaterial({color:0x596166,roughness:.75});
  const accent=new THREE.MeshStandardMaterial({color:0xb77d68,roughness:.81});
  const white=new THREE.MeshStandardMaterial({color:0xece9dc,roughness:.83});
  const ground=(x,z)=>Math.max(terrain.getHeight(x,z),terrain.lawnHeight(x,z));
  function zone(x,z){
    const g=new THREE.Group();
    g.userData={batchBoundary:true,cullCenter:[x,z],cullDist:410};
    root.add(g);
    return g;
  }
  function box(g,mat,x,y,z,w,h,d,yaw=0,solid=false){
    const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
    m.position.set(x,y,z);m.rotation.y=yaw;
    m.castShadow=m.receiveShadow=true;g.add(m);
    if(solid)physics.addBox(x,y,z,w/2,h/2,d/2,yaw);
    return m;
  }
  function plaza(g,x,z,rx,rz,bands){
    let inner=0;
    for(const [outer,mat] of bands){
      const geo=new THREE.RingGeometry(inner,outer,64,Math.ceil((outer-inner)*rx/2)).rotateX(-Math.PI/2);
      const {position:p,uv}=geo.attributes;
      for(let i=0;i<p.count;i++){
        const u=x+rx*p.getX(i),v=z+rz*p.getZ(i);
        p.setXYZ(i,u,ground(u,v)+.16,v);
        uv.setXY(i,(u-x)/2.3,(v-z)/2.3);
      }
      terrain.street.add(p.array,geo.index.array);
      geo.computeVertexNormals();
      const m=new THREE.Mesh(geo,mat);m.receiveShadow=true;g.add(m);
      inner=outer;
    }
  }
  function path(g,pts,width,lift=0,road=false){
    const line=[];
    for(let i=1;i<pts.length;i++){
      const [x,z]=pts[i-1],[u,v]=pts[i],n=Math.ceil(Math.hypot(u-x,v-z)/1.5);
      for(let j=i===1?0:1;j<=n;j++){
        const a=x+(u-x)*j/n,b=z+(v-z)*j/n;
        const nx=(v-z)/Math.hypot(u-x,v-z)*width/2,nz=(x-u)/Math.hypot(u-x,v-z)*width/2;
        let y=Math.max(ground(a,b),ground(a+nx,b+nz),ground(a-nx,b-nz))+.125+lift;
        if(road){
          const t=Math.max(0,1-Math.hypot(a-pts[0][0],b-pts[0][1])/10);
          y=Math.max(y,terrain.getWalkHeight(a,b)+.016);
          y+=(terrain.getHeight(300,-990)+.283-y)*t;
        }
        line.push([a,b,y]);
      }
    }
    ribbon(g,g.position,0,terrain,line,road?dark:stone,width/2,-width/2,true);
    if(road){
      const stripe=line.map(([x,z,y])=>[x,z,y+.016]);
      for(const side of [-1,1]){
        const edge=side*(width/2-.24);
        ribbon(g,g.position,0,terrain,stripe,white,edge+.052,edge-.052,false);
      }
    }
  }
  const teaching=zone(300,-995);
  for(const pts of huiyuanLinks)path(teaching,pts,7,0,true);
  const east=zone(510,-917),west=zone(-355,-620);
  facultyWalks.forEach(({pts,width},i)=>path(pts[0][0]>0?east:west,pts,width,i*.005));
  // v332 全校主要院楼与体育/生活/南院直连道路与广场引道
  const accessZone=zone(0,-450);
  accessZone.userData.cullDist=2600;
  campusAccessPaths.forEach(({pts,width,road},i)=>path(accessZone,pts,width,(i%4)*.003,!!road));
  for(let i=0;i<=4;i++){
    const x=511.4+i*2.54;
    box(east,white,x,ground(x,-915)+.164,-915,.105,.016,4.3);
  }
  const court=zone(607,-1282);
  path(court,districtLinks[3].pts,3.6);
  plaza(court,607,-1282,22,12,[[.67,accent],[.71,dark],[.96,stone],[1,dark]]);

  const medical=zone(-646,1080);
  path(medical,districtLinks[1].pts,4);
  for(const {pts,width} of districtLinks.slice(4))path(medical,pts,width);
  const rings=[[.35,stone],[.39,dark],[.62,stone],[.67,accent],[.96,stone],[1,dark]];
  plaza(medical,-581,1002,33,33,rings);
  plaza(medical,...approach,14,14,rings);
  plaza(medical,...island,29,29,rings);
  // 直桥两端伸入铺地，纵坡和栏杆共用同一方向向量。
  const dx=island[0]-approach[0],dz=island[1]-approach[1],len=Math.hypot(dx,dz);
  const yaw=Math.atan2(dx,dz),sin=dx/len,cos=dz/len;
  const point=(d,side=0)=>[approach[0]+sin*d+cos*side,approach[1]+cos*d-sin*side];
  const start=8,end=len-18,span=end-start;
  const [ax,az]=point(start),[bx,bz]=point(end);
  const base=ground(ax,az)+.19,rise=ground(bx,bz)+.2-base;
  const slope=Math.atan2(rise,span),length=Math.hypot(span,rise);
  terrain.addBridgeDeck(ax,az,bx,bz,2.5,base,0,t=>rise*t);
  function beam(mat,side,h,w,depth){
    const [x,z]=point((start+end)/2,side);
    const m=box(medical,mat,x,base+rise/2+h,z,w,depth,length,yaw);
    m.rotateX(-slope);
  }
  beam(white,0,-.23,5,.46);
  ribbon(medical,medical.position,0,terrain,[[ax,az,base+.01],[bx,bz,base+rise+.01]],stone,2.23,-2.23,false);
  for(const side of [-2.36,2.36]){
    beam(dark,side,.55,.09,.08);
    beam(white,side,1.04,.19,.14);
    const [x,z]=point((start+end)/2,side);
    physics.addBox(x,base+rise/2+.55,z,.1,.55+Math.abs(rise)/2,span/2,yaw);
    for(let i=0;i<=40;i++){
      const [u,v]=point(start+span*i/40,side);
      box(medical,white,u,base+rise*i/40+.51,v,.17,1.02,.17,yaw);
      if(i%8===0&&i>0&&i<40)box(medical,dark,u-side*cos*.85,base+rise*i/40-2.45,v+side*sin*.85,.65,4,.85,yaw,true);
    }
  }

  // 五号门。旧的整楼碰撞横跨五四西大道，按底图仅在两侧落柱。
  const gate=zone(-501,697),y=ground(-501,697);
  for(const x of [-523,-506,-501,-486,-479]){
    box(gate,white,x,y+3.35,697,1.38,7.5,5.4,0,true);
    box(gate,dark,x,y+.55,697,1.56,1.6,5.6);
  }
  box(gate,white,-501,y+7.5,697,50,1.35,8.2);
  box(gate,dark,-501,y+6.82,697,50,.19,8.35);
  for(const x of [-523,-506,-501,-486,-479]){
    for(const z of [694.25,699.75])box(gate,dark,x,y+4,z,.25,4.8,.12);
  }
  for(const x of [-497,-493.5,-490])box(gate,dark,x,y+8.22,697,.72,.18,8.3);
  path(gate,districtLinks[0].pts.slice(0,2),4.6);
  path(gate,districtLinks[0].pts.slice(2),4.6);
  // 标线逐顶点取实际路高，避开双幅路交接处的高差。
  const [a,b]=crossing;
  const paint=new THREE.MeshStandardMaterial({color:0xf6f3e6,roughness:.94,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3});
  for(let i=0;i<36;i++){
    const g=new THREE.PlaneGeometry(5,.54,10,2).rotateX(-Math.PI/2);
    g.rotateY(Math.atan2(b[0]-a[0],b[1]-a[1]));
    const t=.12+.76*i/35;
    g.translate(a[0]+t*(b[0]-a[0]),0,a[1]+t*(b[1]-a[1]));
    const p=g.attributes.position;
    for(let k=0;k<p.count;k++)p.setY(k,terrain.getWalkHeight(p.getX(k),p.getZ(k))+.018);
    gate.add(new THREE.Mesh(g,paint));
  }
}
