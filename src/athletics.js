import * as THREE from 'three';
// 01:40 航拍可见大弧弯道、绿色外沿、端区助跑道。尺寸取标准跑道近似。
export const radius = 36.5, straight = (400-2*Math.PI*(radius+.3))/2, laneWidth=1.22;
export function runningLine(lane, x=0,z=0) {
  const pts=[],r=radius+(lane+.5)*laneWidth;
  for(const sign of [-1,1]) {
    for(let j=0;j<=48;j++) {
      const a=j*Math.PI/48;
      pts.push([x+sign*r*Math.cos(a),z+sign*(straight/2+r*Math.sin(a))]);
    }
  }
  return pts;
}

export function paintTrack(ctx,w,h) {
  const half=straight/2;
  ctx.save();
  ctx.translate(w/2,h/2);
  ctx.scale(w/(2*64*.88),h/(2*64*1.42));
  function oval(r){
    ctx.beginPath();
    ctx.arc(0,half,r,0,Math.PI);
    ctx.arc(0,-half,r,Math.PI,2*Math.PI);
    ctx.closePath();
  }
  ctx.fillStyle='#439477';
  ctx.fillRect(-60,-93,120,186);
  oval(radius+8*laneWidth+1.1);
  ctx.fillStyle='#ae4147';ctx.fill();
  oval(radius-.4);
  ctx.fillStyle='#728642';ctx.fill();
  for(const sign of [-1,1]){
    ctx.save();ctx.scale(1,sign);
    ctx.fillStyle='#a83d42';
    ctx.fillRect(-4.8,53,9.6,26);
    ctx.fillRect(-34,55,68,3.1);
    ctx.strokeStyle='#f9e1c8';ctx.lineWidth=.12;
    ctx.strokeRect(-3,55,6,18);
    ctx.restore();
  }
  ctx.lineWidth=.14;
  ctx.strokeStyle='#f7e9dc';
  for(let i=0;i<=8;i++){
    oval(radius+i*laneWidth);ctx.stroke();
    if(i===8)break;
    const x=radius+i*laneWidth;
    ctx.fillStyle='#fff4dd';
    ctx.fillRect(x,half-.2,laneWidth,.2);
    ctx.fillRect(-x-laneWidth,-half,laneWidth,.16);
    ctx.font='bold 1.15px sans-serif';ctx.textAlign='center';
    ctx.fillText(String(i+1),x+laneWidth/2,half-1);
    ctx.fillStyle='#f8c23b';
    ctx.fillRect(x,-half+i*4,laneWidth,.22);
  }
  ctx.restore();
}

// 白帆看台基座与普通田径场共用跑道曲线、弧心和纹理标定。
export function trackSurface(bound,raised=false,half=straight/2){
  const outline=new THREE.Shape();
  outline.absarc(0,half,bound,0,Math.PI,false);
  outline.absarc(0,-half,bound,Math.PI,Math.PI*2,false);
  outline.closePath();
  const surface=raised?new THREE.ExtrudeGeometry(outline,{depth:.85,bevelEnabled:false,curveSegments:48}):new THREE.ShapeGeometry(outline,32);
  const {position,uv}=surface.attributes;
  for(let i=0;i<position.count;i++){
    uv.setXY(i,.5+position.getX(i)/112.64,.5+position.getY(i)/181.76*((straight/2+bound)/(half+bound)));
  }
  return surface.rotateX(-Math.PI/2);
}
