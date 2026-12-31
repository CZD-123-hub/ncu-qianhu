import * as T from 'three';
import {addEyewear} from './characterAppearance.js';

// 仅修改主角克隆的材质。脸部按男生原始 512 像素 UV 取邻近皮肤，保留唇线和下颌阴影。
function studentFace(material){
  const source=material.map;
  if(!source?.image)return;
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=512;
  const ctx=canvas.getContext('2d');
  ctx.drawImage(source.image,0,0,512,512);
  const image=ctx.getImageData(0,0,512,512), pixels=image.data;
  for(let y=220;y<306;y++)for(let x=194;x<316;x++){
    const dx=Math.abs(x-255),chin=y>266;
    const axis=chin?287:226+dx*.19;
    const d=Math.max(dx-(chin?36:53),Math.abs(y-axis)-(chin?10:5.6));
    if(d>3)continue;
    const weight=1-T.MathUtils.smoothstep(d,-1,3);
    const index=(y*512+x)*4;
    for(let c=0;c<3;c++){
      const sample=(u,v)=>pixels[(v*512+u)*4+c];
      const value=chin?T.MathUtils.lerp(sample(x,274),sample(x,302),(y-274)/28)
        :sample(x<255?197:313,y)+(1-dx/60)*9;
      pixels[index+c]=T.MathUtils.lerp(pixels[index+c],value,weight);
    }
  }
  ctx.putImageData(image,0,0);
  const map=new T.CanvasTexture(canvas);
  map.flipY=false;map.colorSpace=T.SRGBColorSpace;
  material.map=map;
}

// 在卫衣静止姿态上投影印花。随原有蒙皮一起变形，不额外挂贴片或新增绘制批次。
function campusPrint(){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=512;
  const c=canvas.getContext('2d');
  c.translate(256,256);
  c.textAlign='center';c.fillStyle='#fff1cd';
  c.font='900 68px Georgia, serif';
  c.fillText('N C U',0,-36);
  c.strokeStyle='#e9aa50';c.lineWidth=9;
  for(const side of [-1,1]){
    c.save();c.scale(side,1);c.beginPath();
    c.moveTo(15,73);c.lineTo(15,-9);c.quadraticCurveTo(65,9,114,7);c.lineTo(114,73);
    c.moveTo(38,73);c.lineTo(38,22);c.lineTo(94,29);c.lineTo(94,73);
    c.stroke();c.restore();
  }
  c.fillRect(-136,80,272,4);
  c.font='bold 23px Georgia, serif';c.fillText('NANCHANG UNIVERSITY',0,119);
  c.font='bold 25px Georgia, serif';c.fillText('—  1921  —',0,156);
  const tex=new T.CanvasTexture(canvas);
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  return tex;
}

function varsity(material){
  const print=campusPrint(),cloth=material.onBeforeCompile;
  material.customProgramCacheKey=()=> 'ncuPlayerVarsity1';
  material.onBeforeCompile=(s,r)=>{
    cloth.call(material,s,r);
    s.uniforms.uCampusPrint={value:print};
    s.vertexShader='varying vec3 vJacket;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvJacket=position;');
    s.fragmentShader='varying vec3 vJacket; uniform sampler2D uCampusPrint;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec3 p=vJacket;
      float arm=abs(p.x)+.39*p.y;
      float seam=smoothstep(.435,.45,arm);
      float band=abs(p.x)-.46*p.y;
      vec3 teal=vec3(.026,.17,.19), cream=vec3(1.82,1.65,1.35);
      vec3 sleeve=mix(cream,teal,smoothstep(1.014,1.028,band));
      float stripe=1.-smoothstep(.010,.018,abs(band-.96));
      sleeve=mix(sleeve,vec3(1.67,.68,.117),stripe);
      vec3 dye=mix(teal,sleeve,seam);
      vec2 uv=p.z<0.?vec2(-p.x,p.y+.065)/.81:vec2(p.x-.205,p.y-.105)/.315;
      vec4 ink=texture2D(uCampusPrint,uv+.5);
      diffuseColor.rgb*=mix(dye,ink.rgb*2.12,ink.a*(1.-seam));
    `);
  };
}

export function dressPlayer({model,bones}){
  model.traverse(o=>{
    if(!o.isSkinnedMesh)return;
    const m=o.material;
    if(/Outfit_Top/.test(o.name))varsity(m);
    if(/Head/.test(o.name))studentFace(m);
    if(/Outfit_Bottom/.test(o.name)){
      m.color.setRGB(1.36,1.65,2.05);
      // 原裤脚贴踝，按绑定位的左右裤管中心放宽小腿，保留髋部和鞋面间隙。
      o.geometry=o.geometry.clone();
      // 量化坐标超过 [-1,1] 会整数回绕，改用独立浮点属性。
      const src=o.geometry.attributes.position;
      const p=new T.BufferAttribute(new Float32Array(3*src.count),3);
      o.geometry.setAttribute('position',p);
      for(let i=0;i<p.count;i++){
        const x=src.getX(i),y=src.getY(i),z=src.getZ(i);
        const t=1-T.MathUtils.smoothstep(y,-.72,.2);
        p.setXYZ(i,x+(x-Math.sign(x)*.298)*.22*t,y-.079*t,z*(1+.18*t));
      }
      o.geometry.computeVertexNormals();
    }
  });
  if(bones.head){
    const glasses=addEyewear(bones.head,false,true);
    glasses.position.y-=.005;
    glasses.scale.y=.88;
  }
}
