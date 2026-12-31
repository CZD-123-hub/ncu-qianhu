import {walks,roadWidth} from './campusAxis.js';
import {connectors,districtLinks,facultyWalks,huiyuanLinks,campusAccessPaths} from './districtPaths.js';
import {coreBlock} from './corePlan.js';

export const ortho=[-1800,-1788,3600,3576];
export function projection(cx,cy,s,angle,tilt){
  const c=Math.cos(angle),a=Math.sin(angle),v=Math.cos(tilt),h=Math.sin(tilt);
  return {
    project:(x,z,y=0)=>[cx+s*(c*x-a*z),cy+s*(v*(a*x+c*z)-y*h)],
    inverse:(u,w)=>[(c*(u-cx)+a*(w-cy)/v)/s,(c*(w-cy)/v-a*(u-cx))/s],
    transform:[s*c,s*a*v,-s*a,s*c*v,cx,cy]
  };
}
function rect(b){
  const r=(b.rot||0)*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>
    [b.cx+(i*b.w*c-j*b.d*s)/2,b.cz+(i*b.w*s+j*b.d*c)/2]);
}
function path(ctx,points,close=false){
  points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  if(close)ctx.closePath();
}
function polygon(ctx,pts,fill,edge){
  ctx.beginPath();path(ctx,pts,true);ctx.fillStyle=fill;ctx.fill();
  if(edge){ctx.strokeStyle=edge;ctx.stroke()}
}
export function campusLayers(world){
  const blocks=world.buildings.map(b=>({
    corners:b.poly||rect(b),height:b.kind==='library'&&b.cx===-133?21*3.65:coreBlock(b)?.height||Math.min(84,(b.floors||4)*3.65),
    roof:b.roof||'#e9e5da'
  }));
  const roads=world.roads.filter(r=>r.pts?.length&& !['waterway','trackline'].includes(r.kind))
    .map(r=>({pts:r.pts,width:roadWidth(r),name:r.name,walk:r.kind==='footway'}));
  for(const w of walks)roads.push({pts:[[w.x1,w.z1],[w.x2,w.z2]],width:w.width,walk:true,red:['red','bend'].includes(w.kind)});
  for(const {pts,width} of [...districtLinks,...facultyWalks])roads.push({pts,width,walk:true});
  for(const {pts,width,road} of campusAccessPaths)roads.push({pts,width,walk:!road});
  roads.push({pts:[[254,-978],[346,-978]],width:12,walk:false});
  for(const pts of huiyuanLinks)roads.push({pts,width:7,walk:false});
  for(const pts of connectors)roads.push({pts,width:4,walk:true});
  return function paint(ctx,view,mode,image,s,W,H){
    const photo=mode===0&&image.naturalWidth>0;
    const {project,transform}=view;
    ctx.save();ctx.transform(...transform);
    ctx.lineJoin=ctx.lineCap='round';
    if(photo){
      // 仅在可用正射影像范围内绘制，边界以外不复制影像。
      ctx.drawImage(image,...ortho);
      ctx.fillStyle='#071f2a30';ctx.fillRect(...ortho);
    }else{
      ctx.lineWidth=2/s;
      polygon(ctx,world.boundary,'#c8ddc2','#abc9af');
      for(const b of world.fields)polygon(ctx,rect(b),'#a6cbaa','#ffffff90');
      for(const w of world.water){
        ctx.beginPath();path(ctx,w.outer,true);
        for(const ring of w.holes||[])path(ctx,ring,true);
        ctx.fillStyle='#85c8dc';ctx.fill('evenodd');ctx.strokeStyle='#e6f4ee';ctx.stroke();
      }
    }
    ctx.beginPath();path(ctx,world.boundary,true);
    ctx.setLineDash([6/s,4/s]);ctx.strokeStyle=photo?'#ffebacbe':'#538c7980';ctx.lineWidth=1.2/s;ctx.stroke();ctx.setLineDash([]);
    for(const outer of [true,false])for(const r of roads){
      if(photo&&(!r.walk||s<.52))continue;
      ctx.beginPath();path(ctx,r.pts);
      ctx.lineWidth=Math.max(r.width,(r.walk?1:2)/s)+(outer?1.5/s:0);
      ctx.strokeStyle=outer?(photo?'#152f3c38':'#739d8a60'):r.red?'#d57860':photo?'#fff3bd65':r.walk?'#fff4d6':'#fffefa';
      ctx.stroke();
    }
    ctx.restore();
    if(!photo){
      ctx.lineWidth=.7;
      const visible=[];
      for(const b of blocks){
        const base=b.corners.map(([x,z])=>project(x,z));
        const [x,y]=base[0],margin=300*s;
        if(x< -margin||x>W+margin||y< -margin||y>H+margin)continue;
        visible.push({b,base,y});
      }
      for(const {b,base} of visible.sort((a,b)=>a.y-b.y)){
        const roof=b.corners.map(([x,z])=>project(x,z,b.height));
        polygon(ctx,base.map(([x,y])=>[x+s*b.height*.34,y+s*b.height*.21]),'#28453235');
        if(mode===2)base.forEach((p,i)=>{
          const j=(i+1)%base.length;
          polygon(ctx,[p,base[j],roof[j],roof[i]],i%2?'#97a6a3':'#b9b5a9');
        });
        polygon(ctx,roof,mode===2?b.roof:'#f5f0e5','#86958d');
      }
    }
    if(s<.42)return;
    const placed=[];
    ctx.font='600 11px "Microsoft YaHei",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
    for(const r of roads){
      if(!r.name)continue;
      const mid=r.pts[Math.floor((r.pts.length-1)/2)];
      const [x,y]=project(...mid);
      if(x<20||x>W-20||y<30||y>H-30||placed.some(([u,v])=>Math.abs(x-u)<96&&Math.abs(y-v)<46))continue;
      placed.push([x,y]);ctx.lineWidth=3;ctx.strokeStyle=photo?'#21352bbc':'#ffffffdd';
      ctx.fillStyle=photo?'#ffedb6':'#577367';ctx.strokeText(r.name,x,y);ctx.fillText(r.name,x,y);
    }
  };
}
