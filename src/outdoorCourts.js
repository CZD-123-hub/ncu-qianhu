import { straight, trackSurface } from './athletics.js';
import {avenueTrees} from './districtPaths.js';
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// 取自 world.fields。场内线宽、篮架与铺装颜色为模拟值。
function courtTexture(kind){
  const width=24,length=40;
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=1024;
  const c=canvas.getContext('2d');
  c.scale(512/width,1024/length);
  c.translate(width/2,length/2);
  c.fillStyle='#527f79';c.fillRect(-width/2,-length/2,width,length);
  c.lineWidth=.085;c.strokeStyle='#f6eedf';
  if(kind!=='basketball'){
    const tennis=kind==='tennis',a=tennis?5.485:4.5,b=tennis?11.885:9;
    c.fillStyle=tennis?'#406789':'#b67755';
    c.fillRect(-a,-b,2*a,2*b);c.strokeRect(-a,-b,2*a,2*b);
    c.beginPath();
    for(const side of [-1,1]){
      if(tennis){
        c.moveTo(4.115*side,-b);c.lineTo(4.115*side,b);
        c.moveTo(-4.115,side*6.4);c.lineTo(4.115,side*6.4);
      }else{c.moveTo(-a,side*3);c.lineTo(a,side*3)}
    }
    if(tennis){c.moveTo(0,-6.4);c.lineTo(0,6.4)}
    c.moveTo(-a,0);c.lineTo(a,0);c.stroke();
  }else{
    c.fillStyle='#a96551';c.fillRect(-7.5,-14,15,28);
    const arc=(z,r,a=0,b=Math.PI*2)=>{
      c.beginPath();c.arc(0,z,r,a,b);c.stroke();
    };
    for(let side=0;side<2;side++){
      c.rotate(Math.PI);
      c.fillStyle='#467679';c.fillRect(-2.45,-14,4.9,5.8);
      c.strokeRect(-2.45,-14,4.9,5.8);
      arc(-8.2,1.8);
      arc(-12.425,6.75,.21,Math.PI-.21);
      c.beginPath();
      for(const x of [-6.6,6.6]){c.moveTo(x,-14);c.lineTo(x,-11.01);}
      c.stroke();
    }
    c.strokeRect(-7.5,-14,15,28);
    c.beginPath();c.moveTo(-7.5,0);c.lineTo(7.5,0);c.stroke();
    arc(0,1.8);
  }
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.anisotropy=4;
  return texture;
}

// 组团共用标高和剔除边界。白帆主场已有独立几何，跑道内场取邻近足球记录。
export function sportsZones(fields){
  const zones=new Map();
  for(const f of fields){
    const {kind,cx,cz,w,d,rot}=f;
    if(!['basketball','tennis','volleyball','track','soccer'].includes(kind))continue;
    // 双塔南侧的历史网球场紧贴水体，整平会覆盖岸线，待实测。
    if(kind==='tennis'&&cx===-278&&cz===427)continue;
    const pitch=kind==='track'&&fields.find(p=>p.kind==='soccer'&&Math.hypot(cx-p.cx,cz-p.cz)<3);
    if(kind==='track'&&!pitch||kind==='soccer'&&fields.some(t=>t.kind==='track'&&Math.hypot(cx-t.cx,cz-t.cz)<3))continue;
    const id=cx>0?(cz< -1150?'north':cz< -900?'east':'gym'):cz>1100?'south':cz>600?'medical':cz<200?'west':f;
    if(!zones.has(id))zones.set(id,{id,items:[],bounds:new THREE.Box2()});
    const zone=zones.get(id);
    const angle=THREE.MathUtils.degToRad((rot||0)-(w>d?90:0));
    const width=Math.min(w,d),length=Math.max(w,d);
    // 南院大区块未逐场测量，按可容纳的完整场地等距排布。
    const cols=kind==='basketball'&&width>30?Math.floor(width/17):kind==='tennis'&&width>30?2:1;
    const rows=kind==='basketball'&&length>60?Math.floor(length/33):1;
    // 给相邻场地留出收边缝，消除底图舍入导致的共面重叠。
    const trim=kind==='soccer' ? .6:kind==='tennis' ? .3:0;
    const W=width/cols-trim,D=length/rows-trim;
    for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
      const x=(i-(cols-1)/2)*W,z=(j-(rows-1)/2)*D;
      const c=Math.cos(angle),s=Math.sin(angle),X=cx+x*c-z*s,Z=cz+x*s+z*c;
      zone.items.push({kind,X,Z,W,D,angle,pitch});
      for(const sign of [-1,1])zone.bounds.expandByPoint(new THREE.Vector2(
        X+sign*(Math.abs(c)*W+Math.abs(s)*D)/2,Z+sign*(Math.abs(s)*W+Math.abs(c)*D)/2));
    }
  }
  return [...zones.values()];
}
export function prepareSports(terrain,fields){
  const zones=sportsZones(fields);
  for(const {bounds,id} of zones){
    const {x,y}=bounds.getCenter(new THREE.Vector2()),size=bounds.getSize(new THREE.Vector2());
    terrain.addFlatPad(x,y,size.x/2+18,size.y/2+18,28,id==='gym'?2.4:null);
  }
  return zones;
}
export function addCourts(root,zones,terrain,physics,textures){
  for(const {x,z} of avenueTrees)physics.addBox(x,terrain.getHeight(x,z)+1.7,z,.29,1.7,.29);
  const surfaces=new Map();
  const frame=new THREE.MeshStandardMaterial({color:'#215454',roughness:.69});
  const white=new THREE.MeshStandardMaterial({color:'#e2e8dd'});
  const red=new THREE.MeshStandardMaterial({color:'#de592f'});
  const pitchMat=new THREE.MeshStandardMaterial({map:textures.soccer,roughness:.92});
  const trackMat=new THREE.MeshStandardMaterial({map:textures.trackOval,roughness:.87});
  for(const {items,bounds} of zones){
    const group=new THREE.Group(),parts=new Map(),nets=[];
    group.userData.batchBoundary=true;
    group.userData.cullDist=450+bounds.getSize(new THREE.Vector2()).length()/2;
    group.userData.cullCenter=bounds.getCenter(new THREE.Vector2()).toArray();
    for(const {kind,X,Z,W,D,angle,pitch} of items){
      const y=terrain.getHeight(X,Z)+.055;
      const c=Math.cos(angle),s=Math.sin(angle);
      const collide=(x,h,z,a,b,d)=>physics.addBox(X+c*x-s*z,h,Z+s*x+c*z,a,b,d,-angle);
      function piece(mat,geo,x,h,z){
        if(!parts.has(mat))parts.set(mat,[]);
        parts.get(mat).push(geo.translate(x,h,z).rotateY(-angle).translate(X,0,Z));
      }
      function surface(mat,w,d,h){
        const geo=new THREE.PlaneGeometry(w,d).rotateX(-Math.PI/2);
        const uv=geo.attributes.uv;
        for(let i=0;i<uv.count;i++){
          const u=uv.getX(i),v=uv.getY(i);
          if(mat===pitchMat)uv.setXY(i,v,1-u);
          else uv.setXY(i,.5+(u-.5)*Math.min(w,24)/24,.5+(v-.5)*Math.max(d,kind==='basketball'?28.3:d)/40);
        }
        piece(mat,geo,0,h,0);
        terrain.addFlatDeck(X,Z,w/2,d/2,h,-angle);
      }
      const start=nets.length;
      if(pitch){
        const r=W/2,half=(D-W)/2;
        const oval=trackSurface(r,false,half);
        piece(trackMat,oval,0,y,0);
        terrain.addFlatDeck(X,Z,r,half,y,-angle);
        for(const sign of [-1,1])terrain.addCircleDeck(X-sign*s*half,Z+sign*c*half,r,y);
      }
      if(pitch||kind==='soccer'){
        const w=pitch?Math.min(pitch.w,pitch.d):W,d=pitch?Math.max(pitch.w,pitch.d):D;
        const h=y+(pitch ? .025 : 0);
        surface(pitchMat,w,d,h);
        const a=w>50?3.66:2.5,b=w>50?2.44:2;
        for(const sign of [-1,1]){
          const z=sign*d*(.5-36/1024);
          for(const x of [-a,a]){
            piece(white,new THREE.BoxGeometry(.12,b,.12),x,h+b/2,z);
            collide(x,h+b/2,z,.07,b/2,.07);
          }
          piece(white,new THREE.BoxGeometry(a*2+.12,.12,.12),0,h+b,z);
        }
        continue;
      }
      if(!surfaces.has(kind))surfaces.set(kind,new THREE.MeshStandardMaterial({map:courtTexture(kind),roughness:.87}));
      surface(surfaces.get(kind),W,D,y);
      if(kind!=='basketball'){
        const tennis=kind==='tennis',a=tennis?6:4.8,b=tennis?1.07:2.43;
        for(const x of [-a,a]){
          piece(frame,new THREE.BoxGeometry(.13,b,.13),x,y+b/2,0);
          collide(x,y+b/2,0,.07,b/2,.07);
        }
        piece(white,new THREE.BoxGeometry(2*a,.065,.05),0,y+b,0);
        collide(0,y+b-.5,0,a,.5,.06);
        for(let k=1;k<=9;k++)nets.push(-a,y+b-k*.105,0,a,y+b-k*.105,0);
        for(let k=-a;k<a;k+=.2)nets.push(k,y+b,0,k,y+b-.95,0);
      }else for(const sign of [-1,1]){
        const z=sign*(3.025+12.425*Math.min(1,D/28.3));
        const box=(mat,x,h,offset,a,b,c)=>piece(mat,new THREE.BoxGeometry(a,b,c),x,y+h,z+sign*offset);
        box(frame,0,1.69,0,.18,3.38,.2);
        box(frame,0,.22,0,.55,.44,1.18);
        box(frame,0,3.34,-1.29,.15,.16,2.64);
        collide(0,y+.22,z,.275,.22,.59);
        collide(0,y+1.69,z,.1,1.69,.1);
        box(white,0,3.5,-2.65,1.8,1.05,.065);
        for(const dir of [-1,1]){
          box(red,dir*.29,3.28,-2.689,.04,.45,.014);
          box(red,0,3.28+dir*.21,-2.689,.62,.04,.014);
        }
        const rz=z-sign*3.025;
        box(red,0,3.05,-2.77,.14,.05,.19);
        piece(red,new THREE.TorusGeometry(.225,.016,5,20).rotateX(Math.PI/2),0,y+3.05,rz);
        for(let i=0;i<10;i++){
          const a=i*Math.PI/5;
          for(const dir of [-1,1])nets.push(.222*Math.cos(a),y+3.05,rz+.222*Math.sin(a),
            .13*Math.cos(a+dir*.62),y+2.67,rz+.13*Math.sin(a+dir*.62));
        }
      }
      for(let i=start;i<nets.length;i+=3){
        const x=nets[i],z=nets[i+2];
        nets[i]=X+c*x-s*z;nets[i+2]=Z+s*x+c*z;
      }
    }
    for(const [mat,geos] of parts){
      const mesh=new THREE.Mesh(mergeGeometries(geos),mat);
      mesh.receiveShadow=true;
      mesh.castShadow=!mat.map;
      group.add(mesh);
      for(const geo of geos)geo.dispose();
    }
    if(nets.length){
      const net=new THREE.BufferGeometry();
      net.setAttribute('position',new THREE.Float32BufferAttribute(nets,3));
      group.add(new THREE.LineSegments(net,new THREE.LineBasicMaterial({color:'#efe9d9'})));
    }
    root.add(group);
  }
}
