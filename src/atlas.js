import {campusLayers,projection,ortho} from './cartography.js';
// 地图以 CSS 像素排版。底图、点选逆变换和地标引线共用同一投影。
export const shortTitle = lm => lm.name.split(/[（ &]/)[0].replace('前湖校区图书馆','图书馆');
const anchors = {
  main_gate:[1,15], peace_plaza:[1,10], motto_wall:[1,-6], library:[-1,-48],
  canteen:[-1,-12], dorm_zone:[-1,18], stadium:[-1,-7], gym_arena:[1,18],
  zhengqi_plaza:[-1,-18], wisdom_eye:[-1,2], runxi_lake:[-1,-7], medical_campus:[1,0]
};
export function bindAtlas(ui,image) {
  const cv=document.getElementById('bigmap-canvas'), panel=document.getElementById('panel-map');
  const items=[...document.querySelectorAll('#landmark-list button')];
  const filter=document.getElementById('map-search');
  const layers=campusLayers(ui.world);
  let mode=0,angle=0,tilt=.68,category=0;
  const choices=[...document.querySelectorAll('#map-filter button')];
  const modes=[...document.querySelectorAll('.map-layers button')];
  const orbit=document.getElementById('map-orbit');
  const thumbs=items.map(b=>{
    const c=document.createElement('canvas');c.width=112;c.height=86;c.className='map-photo';
    b.prepend(c);return c;
  });
  if(image?.naturalWidth){
    thumbs.forEach((canvas,i)=>{
      const {x,z}=ui.landmarks[i],r=88;
      canvas.getContext('2d').drawImage(image,(x-r-ortho[0])*image.width/ortho[2],(z-66-ortho[1])*image.height/ortho[3],
        2*r*image.width/ortho[2],132*image.height/ortho[3],0,0,112,86);
      canvas.classList.add('loaded');
    });
  }else{
    mode=1;
    modes[0].disabled=true;
    modes[0].title='航拍图暂不可用';
    modes.forEach((el,k)=>el.setAttribute('aria-pressed',k===mode));
  }
  choices.forEach((b,i)=>b.onclick=()=>{category=i;filter.oninput()});
  modes.forEach((b,i)=>b.onclick=()=>{
    stopZoom();mode=i;orbit.hidden=i!==2;
    modes.forEach((el,k)=>el.setAttribute('aria-pressed',k===i));
    draw();
  });
  [...orbit.children].forEach((b,i)=>b.onclick=()=>{
    stopZoom();if(i===1)tilt=tilt>.8?.48:tilt+.24;else angle+=(i-1)*Math.PI/6;
    draw();
  });
  filter.oninput=()=>{
    choices.forEach((b,i)=>b.setAttribute('aria-pressed',category===i));
    let count=0;
    items.forEach((b,i)=>{
      const lm=ui.landmarks[i];
      const group=['canteen','dorm_zone'].includes(lm.id)?3:['library','stadium','gym_arena','wisdom_eye'].includes(lm.id)?2:1;
      b.hidden=!!(category&&category!==group)||!(lm.name+lm.tag).includes(filter.value.trim());
      if(!b.hidden) count++;
    });
    filter.parentElement.parentElement.classList.toggle('empty',!count);
    draw();
  };
  let zoom=1, dx=0, dy=0, drag, hits=[], view, active=-1;
  const limit=(x,n)=>Math.min(n,Math.max(-n,x));
  function draw(){
    const W=cv.clientWidth,H=cv.clientHeight;
    if(!W||!H)return;
    const dpr=Math.min(2,devicePixelRatio||1);
    if(cv.width!==Math.round(W*dpr)||cv.height!==Math.round(H*dpr)){
      cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);
    }
    const ctx=cv.getContext('2d');
    ctx.setTransform(dpr,0,0,dpr,0,0);
    const s=Math.min(W/2700,H/3100)*zoom;
    dx=limit(dx,1700*s);dy=limit(dy,1700*s);
    const a=mode===2?angle:0;
    view=projection(W/2+dx,H/2+dy,s,a,mode===2?tilt:0);
    const {project}=view;
    panel.querySelector('.north').style.transform='rotate('+a+'rad)';
    ctx.fillStyle=mode===0?'#283f37':'#e9eee4';ctx.fillRect(0,0,W,H);
    layers(ctx,view,mode,image,s,W,H);
    if(ui.guide.points.length){
      ctx.beginPath();ctx.moveTo(...project(ui.player.pos.x,ui.player.pos.z));
      for(const p of ui.guide.points)ctx.lineTo(...project(...p));
      ctx.lineCap='round';ctx.lineJoin='round';
      ctx.lineWidth=7;ctx.strokeStyle='white';ctx.stroke();
      ctx.lineWidth=4;ctx.strokeStyle='#0473bd';ctx.stroke();
    }
    const compact=W<510||H<420,fs=compact?11:13;
    const location=ui.isInterior ? ui.currentEntrance?.()||ui.player.pos : ui.player.pos;
    const [px,py]=project(location.x,location.z);
    ctx.font='600 '+fs+'px "Microsoft YaHei",sans-serif';
    ctx.textBaseline='middle';ctx.textAlign='center';
    hits=[];
    const taken=[];
    // 先放置靠近边界和中轴的文字，避免长引线穿过其他标签。
    const order=[...ui.landmarks.entries()].sort(([,a],[,b])=>Number(b.id==='gym_arena')-Number(a.id==='gym_arena'));
    for(const [i,lm] of order){
      if(items[i].hidden)continue;
      const [x,y]=project(lm.x,lm.z);
      const [side,offset]=anchors[lm.id]||[1,0];
      const title=shortTitle(lm),w=Math.ceil(ctx.measureText(title).width)+18,h=fs+11;
      const preferred=lm.id==='library'?x-w*.55:x+(side>0?14:-14-w);
      const l=Math.min(W-w-5,Math.max(5,preferred));
      if(x<0||y<0||x>W||y>H)continue;
      let cy=null;
      for(const d of [0,-1,1,-2,2,-3,3,-4,4]){
        const v=y+offset+d*(h+3);
        if(ui.landmarks.some(other=>{
          const [a,b]=project(other.x,other.z);
          return a>l-6&&a<l+w+6&&Math.abs(v-b)<h/2+6;
        }))continue;
        if((Math.abs(v-y)<h/2+5&&x>l-4&&x<l+w+4)||v<h/2+(l<190||l+w>W-110?50:6)||v>H-h/2-42||taken.some(b=>l<b.r+1&&l+w>b.l-1&&Math.abs(v-b.cy)<h+3))continue;
        cy=v;break;
      }
      if(cy===null){
        hits.push({x,y,i,l:-100,cy:-100,w:0,h:0});ctx.fillStyle="#f4b65a";ctx.strokeStyle="#fff";ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,4,0,7);ctx.fill();ctx.stroke();continue;
      }
      taken.push({l,r:l+w,cy});
      hits.push({x,y,l,cy,w,h,i});
      const ink=active===i?'#b5502c':'#155b51';
      ctx.strokeStyle=mode===0?'#ffffffc9':ink;ctx.lineWidth=1.25;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(Math.max(l+6,Math.min(l+w-6,x)),cy);ctx.stroke();
      ctx.fillStyle=ink;ctx.strokeStyle='white';ctx.lineWidth=2;
      ctx.beginPath();ctx.arc(x,y,5,0,Math.PI*2);ctx.fill();ctx.stroke();
      ctx.fillStyle=active===i?ink:'#fffefa';
      ctx.shadowColor='#183e3638';ctx.shadowBlur=7;ctx.shadowOffsetY=2;
      ctx.beginPath();ctx.roundRect(l,cy-h/2,w,h,7);ctx.fill();
      ctx.shadowBlur=ctx.shadowOffsetY=0;
      ctx.fillStyle=active===i?'white':'#163f39';ctx.fillText(title,l+w/2,cy+.5);
    }
    ctx.save();ctx.translate(px,py);ctx.rotate(a-ui.player.yaw);
    ctx.fillStyle='#eb60282b';ctx.beginPath();ctx.arc(0,0,16,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#e65521';ctx.strokeStyle='white';ctx.lineWidth=2.4;
    ctx.beginPath();ctx.moveTo(0,-12);ctx.lineTo(8,8);ctx.lineTo(0,5);ctx.lineTo(-8,8);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.restore();
    const metres=zoom>6?25:zoom>2?100:250,len=metres*s;
    ctx.fillStyle='#ffffffdf';ctx.beginPath();ctx.roundRect(8,H-38,len+16,31,7);ctx.fill();
    ctx.fillStyle='#28534b';ctx.font='bold 10px Arial';ctx.textAlign='left';
    ctx.fillRect(15,H-16,len,2);ctx.fillText(metres+' m',15,H-26);
  }
  items.forEach((b,i)=>{
    b.onmouseenter=b.onfocus=()=>{active=i;draw()};
    b.onmouseleave=b.onblur=()=>{active=-1;draw()};
  });
  let frame=0,target=1;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function stopZoom(){
    cancelAnimationFrame(frame);
    frame=0;target=zoom;
  }
  // 以当前画面为起点，连按累计目标倍率，拖动和捏合随时可接管。
  function resize(f,x=0,y=0,instant=false,home=false){
    const next=home?1:Math.max(1,Math.min(14,(frame?target:zoom)*f));
    stopZoom();
    target=next;
    const z0=zoom,x0=dx,y0=dy,a0=angle;
    const tx=home?0:x+(dx-x)*next/zoom,ty=home?0:y+(dy-y)*next/zoom;
    const start=performance.now();
    function step(now){
      if(panel.classList.contains('hidden')){stopZoom();return}
      const t=instant||reduced.matches?1:Math.min(1,Math.max(0,(now-start)/180));
      const k=1-(1-t)**3;
      zoom=z0+(next-z0)*k;dx=x0+(tx-x0)*k;dy=y0+(ty-y0)*k;
      if(home)angle=a0*(1-k);
      draw();
      frame=t<1?requestAnimationFrame(step):0;
    }
    step(start);
  }
  document.getElementById('zoom-in').onclick=()=>resize(1.45);
  document.getElementById('zoom-out').onclick=()=>resize(1/1.45);
  document.getElementById('zoom-home').onclick=()=>resize(1,0,0,false,true);
  cv.onwheel=e=>{
    e.preventDefault();e.stopPropagation();
    const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?cv.clientHeight:1);
    resize(Math.exp(-limit(delta,120)*.002),e.offsetX-cv.clientWidth/2,e.offsetY-cv.clientHeight/2);
  };
  const touches=new Map();
  const pinch=()=>{
    const [a,b]=touches.values();
    return Math.hypot(a.x-b.x,a.y-b.y);
  };
  cv.onpointerdown=e=>{
    if(e.button!==0)return;
    stopZoom();
    cv.setPointerCapture(e.pointerId);
    touches.set(e.pointerId,{x:e.offsetX,y:e.offsetY});
    drag={x:e.offsetX,y:e.offsetY,dx,dy,moved:touches.size>1};
  };
  cv.onpointermove=e=>{
    if(!touches.has(e.pointerId)||!drag)return;
    if(touches.size===2){
      const d=pinch();touches.set(e.pointerId,{x:e.offsetX,y:e.offsetY});
      const [a,b]=touches.values();
      if(d>2)resize(pinch()/d,(a.x+b.x-cv.clientWidth)/2,(a.y+b.y-cv.clientHeight)/2,true);
      return;
    }
    touches.set(e.pointerId,{x:e.offsetX,y:e.offsetY});
    const x=e.offsetX-drag.x,y=e.offsetY-drag.y;
    if(Math.hypot(x,y)>5)drag.moved=true;
    if(drag.moved){dx=drag.dx+x;dy=drag.dy+y;draw()}
  };
  cv.onpointercancel=()=>{drag=null;touches.clear()};
  cv.onpointerup=e=>{
    if(!touches.delete(e.pointerId)||!drag)return;
    if(touches.size){drag={...touches.values().next().value,dx,dy,moved:true};return}
    const moved=drag.moved;drag=null;
    if(moved)return;
    const rect=cv.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top;
    const hit=hits.find(b=>x>=b.l&&x<=b.l+b.w&&Math.abs(y-b.cy)<=b.h/2)
      ||hits.find(b=>Math.hypot(x-b.x,y-b.y)<9);
    if(hit){items[hit.i].click();return}
    const [wx,wz]=view.inverse(x,y);
    if(Math.abs(wx)>1350||Math.abs(wz)>1550)return;
    ui.travelToPoint(wx,wz);
    panel.classList.add('hidden');
  };
  new ResizeObserver(draw).observe(cv);
  let last='';
  setInterval(()=>{
    if(panel.classList.contains('hidden'))return;
    const p=ui.player.pos,key=[p.x,p.z,ui.player.yaw,ui.guide.points.length].join();
    if(key!==last){last=key;draw()}
  },240);
  return ()=>{
    stopZoom();touches.clear();drag=null;active=-1;
    // 重开时保留缩放、图层和已浏览的位置，全览按钮负责复位。
    draw();
  };
}
