// 地图以 CSS 像素排版。底图、点选逆变换和地标引线共用同一投影。
export const shortTitle = lm => lm.name.split(/[（ &]/)[0].replace('前湖校区图书馆','图书馆');
const anchors = {
  main_gate:[1,15], peace_plaza:[1,10], motto_wall:[1,-6], library:[-1,-48],
  canteen:[-1,-12], dorm_zone:[-1,18], stadium:[-1,-7], gym_arena:[1,18],
  zhengqi_plaza:[-1,-18], wisdom_eye:[-1,2], runxi_lake:[-1,-7], medical_campus:[1,0]
};
export function bindAtlas(ui) {
  const cv=document.getElementById('bigmap-canvas'), panel=document.getElementById('panel-map');
  const items=[...document.querySelectorAll('#landmark-list button')];
  const filter=document.getElementById('map-search');
  filter.oninput=()=>{
    let count=0;
    items.forEach((b,i)=>{
      b.hidden=!ui.landmarks[i].name.includes(filter.value.trim());
      if(!b.hidden) count++;
    });
    filter.parentElement.parentElement.classList.toggle('empty',!count);
  };
  let zoom=1, dx=0, dy=0, drag, hits=[], view, active=-1;
  const limit=(x,n)=>Math.min(n,Math.max(-n,x));
  function draw(){
    const W=cv.clientWidth,H=cv.clientHeight;
    if(!W||!H)return;
    const dpr=Math.min(3,Math.max(2,devicePixelRatio));
    if(cv.width!==Math.round(W*dpr)||cv.height!==Math.round(H*dpr)){
      cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);
    }
    const ctx=cv.getContext('2d');
    ctx.setTransform(dpr,0,0,dpr,0,0);
    const s=Math.min(W/600,H/680)*zoom;
    dx=limit(dx,300*s);dy=limit(dy,340*s);
    const left=W/2-300*s+dx,top=H/2-340*s+dy;
    view={left,top,s};
    const project=(x,z)=>{
      const [u,v]=ui._worldToMap(x,z,600,680);
      return [left+u*s,top+v*s];
    };
    ctx.fillStyle='#f1f1e8';ctx.fillRect(0,0,W,H);
    ctx.drawImage(ui.mapCanvasBase,left-340*s,top-240*s,1280*s,1160*s);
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
      const [x,y]=project(lm.x,lm.z);
      const [side,offset]=anchors[lm.id]||[1,0];
      const title=shortTitle(lm),w=Math.ceil(ctx.measureText(title).width)+18,h=fs+11;
      const preferred=lm.id==='library'?x-w*.55:x+(side>0?14:-14-w);
      const l=Math.min(W-w-5,Math.max(5,preferred));
      if(x<0||y<0||x>W||y>H)continue;
      let cy=y+offset;
      for(const d of [0,-1,1,-2,2,-3,3,-4,4]){
        const v=y+offset+d*(h+3);
        if(ui.landmarks.some(other=>{
          const [a,b]=project(other.x,other.z);
          return a>l-6&&a<l+w+6&&Math.abs(v-b)<h/2+6;
        }))continue;
        if((Math.abs(v-y)<h/2+5&&x>l-4&&x<l+w+4)||v<h/2+2||v>H-h/2-3||taken.some(b=>l<b.r+1&&l+w>b.l-1&&Math.abs(v-b.cy)<h+3))continue;
        cy=v;break;
      }
      taken.push({l,r:l+w,cy});
      hits.push({x,y,l,cy,w,h,i});
      const ink=active===i?'#b5502c':'#155b51';
      ctx.strokeStyle=ink;ctx.lineWidth=1.25;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(Math.max(l+6,Math.min(l+w-6,x)),cy);ctx.stroke();
      ctx.fillStyle=ink;ctx.strokeStyle='white';ctx.lineWidth=2;
      ctx.beginPath();ctx.arc(x,y,5,0,Math.PI*2);ctx.fill();ctx.stroke();
      ctx.fillStyle=active===i?ink:'#fffefa';
      ctx.shadowColor='#183e3638';ctx.shadowBlur=7;ctx.shadowOffsetY=2;
      ctx.beginPath();ctx.roundRect(l,cy-h/2,w,h,7);ctx.fill();
      ctx.shadowBlur=ctx.shadowOffsetY=0;
      ctx.fillStyle=active===i?'white':'#163f39';ctx.fillText(title,l+w/2,cy+.5);
    }
    ctx.save();ctx.translate(px,py);ctx.rotate(-ui.player.yaw);
    ctx.fillStyle='#eb60282b';ctx.beginPath();ctx.arc(0,0,16,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#e65521';ctx.strokeStyle='white';ctx.lineWidth=2.4;
    ctx.beginPath();ctx.moveTo(0,-12);ctx.lineTo(8,8);ctx.lineTo(0,5);ctx.lineTo(-8,8);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.restore();
    const metres=zoom>2?100:250,len=metres*s/4.5;
    ctx.fillStyle='#28534b';ctx.font='bold 10px Arial';ctx.textAlign='left';
    ctx.fillRect(15,H-16,len,2);ctx.fillText(metres+' m',15,H-26);
  }
  items.forEach((b,i)=>{
    b.onmouseenter=b.onfocus=()=>{active=i;draw()};
    b.onmouseleave=b.onblur=()=>{active=-1;draw()};
  });
  const reset=()=>{zoom=1;dx=dy=0;active=-1;draw()};
  function resize(f,x=0,y=0){
    const next=Math.max(1,Math.min(4,zoom*f));
    dx=x+(dx-x)*next/zoom;dy=y+(dy-y)*next/zoom;zoom=next;draw();
  }
  document.getElementById('zoom-in').onclick=()=>resize(1.45);
  document.getElementById('zoom-out').onclick=()=>resize(1/1.45);
  document.getElementById('zoom-home').onclick=reset;
  cv.onwheel=e=>{e.preventDefault();resize(e.deltaY>0?.8:1.25,e.offsetX-cv.clientWidth/2,e.offsetY-cv.clientHeight/2)};
  cv.onpointerdown=e=>{
    if(e.button!==0||!e.isPrimary)return;
    cv.setPointerCapture(e.pointerId);
    drag={x:e.clientX,y:e.clientY,dx,dy,id:e.pointerId};
  };
  cv.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return;
    const x=e.clientX-drag.x,y=e.clientY-drag.y;
    if(Math.hypot(x,y)>5)drag.moved=true;
    if(drag.moved){dx=drag.dx+x;dy=drag.dy+y;draw()}
  };
  cv.onpointercancel=()=>{drag=null};
  cv.onpointerup=e=>{
    if(drag?.id!==e.pointerId)return;
    const moved=drag.moved;drag=null;
    if(moved)return;
    const rect=cv.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top;
    const hit=hits.find(b=>x>=b.l&&x<=b.l+b.w&&Math.abs(y-b.cy)<=b.h/2)
      ||hits.find(b=>Math.hypot(x-b.x,y-b.y)<9);
    if(hit){items[hit.i].click();return}
    const [wx,wz]=ui._mapToWorld((x-view.left)/view.s,(y-view.top)/view.s,600,680);
    if(Math.abs(wx)>1350||Math.abs(wz)>1550)return;
    ui.travelToPoint(wx,wz);
    panel.classList.add('hidden');
  };
  new ResizeObserver(draw).observe(cv);
  return ()=>{filter.value='';filter.oninput();reset()};
}
