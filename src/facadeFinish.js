import * as THREE from 'three';

// 窗宽高归一化，进深以米计。沿金属外框、斜边、内壁和密封条连续收口。
export function windowProfile(){
  const positions=[],colors=[];
  function face(a,b,c,d,light,shade){
    for(const [p,t] of [[a,light],[b,light],[c,shade],[a,light],[c,shade],[d,shade]]){
      positions.push(...p);
      colors.push(t,t,t);
    }
  }
  const rings=[
    [.552,.56,.001,.55],[.552,.56,.142,.91],[.542,.55,.164,1.24],
    [.494,.494,.164,1],[.494,.494,.076,.53],[.479,.479,.06,.18],
    [.479,.479,.038,.14]
  ];
  function corner([x,y,z],i){
    return [i===0||i===3?-x:x,i<2?-y:y,z];
  }
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    for(let k=1;k<rings.length;k++){
      const a=rings[k-1],b=rings[k];
      face(corner(a,i),corner(a,j),corner(b,j),corner(b,i),a[3],b[3]);
    }
  }
  // 竖梃贯通，横梃在两侧止口处结束。背面及隐藏端面不提交。
  function rail(x,y,w,h,z){
    const a=[x,y,z],b=[x+w,y,z],c=[x+w,y+h,z],d=[x,y+h,z];
    face(a,b,c,d,.77,.96);
    const back=([x,y])=>[x,y,.043];
    for(const [p,q] of (w<h?[[b,c],[d,a]]:[[a,b],[c,d]]))face(back(p),back(q),q,p,.26,.72);
  }
  rail(-.016,-.48,.032,.96,.117);
  for(const x of [-.48,.016])rail(x,.166,.464,.028,.099);
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  g.computeVertexNormals();
  return g;
}

// 近景石灰岩采用 8 米原始 UV。分格随建筑旋转，远距离逐步滤掉窄缝。
export function stoneCourses(mat){
  const prior=mat.onBeforeCompile,key=mat.customProgramCacheKey();
  mat.customProgramCacheKey=()=>key+'-courses';
  mat.onBeforeCompile=function(shader,renderer){
    prior.call(this,shader,renderer);
    shader.vertexShader=shader.vertexShader.replace('#include <common>',
      '#include <common>\nvarying vec2 vStoneMetres;').replace('#include <uv_vertex>',
      '#include <uv_vertex>\nvStoneMetres=uv*8.;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',
      '#include <common>\nvarying vec2 vStoneMetres;').replace('#include <roughnessmap_fragment>',
      `#include <roughnessmap_fragment>
      vec2 cell=vStoneMetres/vec2(1.2,.6);
      vec2 footprint=max(fwidth(cell),vec2(.0001));
      vec2 edge=.5-abs(fract(cell)-.5);
      vec2 joint=1.-smoothstep(vec2(0.),vec2(.004,.008)+footprint*.68,edge);
      float seam=max(joint.x,joint.y)*(1.-smoothstep(.018,.105,max(footprint.x,footprint.y)));
      vec2 tile=floor(cell);
      float grain=fract(52.982*fract(dot(tile,vec2(.06711,.00584))))-.5;
      grain*=1.-smoothstep(.2,.8,max(footprint.x,footprint.y));
      diffuseColor.rgb*=1.+.085*grain-.32*seam;
      roughnessFactor=clamp(roughnessFactor+.1*grain+.21*seam,.32,1.);`);
  };
  return mat;
}

// 按项目五套外墙图集校准。每格的横纵留白以图片左上角为原点。
const grids={
  teaching:[6,4,.16,.27,.81],
  lab:[2,4,.04,.46,.94],
  dorm:[4,4,.07,.44,.90],
  canteen:[2,2,.13,.28,.72],
  gym:[6,4,.035,.15,.93]
};
export function photoWindows(mat,kind,env){
  const grid=grids[kind]??grids.teaching;
  const [cols,rows,inset,top,bottom]=grid.map(n=>n.toFixed(3));
  const compile=mat.onBeforeCompile,key=mat.customProgramCacheKey();
  mat.customProgramCacheKey=()=>key+'-photoWindows-'+grid.join('-');
  mat.onBeforeCompile=function(shader,renderer){
    compile.call(this,shader,renderer);
    shader.uniforms.uPaneSky={value:env.skyHorizon};
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>','#include <common>\nuniform vec3 uPaneSky;')
      .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
        vec2 grid=vec2(vMapUv.x,1.-vMapUv.y)*vec2(${cols},${rows});
        vec2 pane=fract(grid);
        vec2 gap=min(pane-vec2(${inset},${top}),vec2(1.-${inset},${bottom})-pane);
        float depth=min(gap.x,gap.y);
        float fade=1.-smoothstep(.07,.27,max(fwidth(grid.x),fwidth(grid.y)));
        float opening=smoothstep(-.009,.022,depth)*fade;
        float glass=opening*smoothstep(.065,.31,texelMetalness.b);
        float lip=opening*(1.-smoothstep(.0,.102,depth));
        diffuseColor.rgb*=1.-.32*lip;
        roughnessFactor=mix(roughnessFactor,.26,glass);
        metalnessFactor=mix(metalnessFactor,.32,glass);`)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        // 部分旧图集的发光通道包含窗间墙，近处按窗洞收口，远处保留 mip 平均值。
        totalEmissiveRadiance*=1.-fade+opening*(.63+.32*smoothstep(.02,.15,depth));`)
      .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
        float grazing=1.-saturate(dot(geometryNormal,geometryViewDir));
        reflectedLight.indirectSpecular+=uPaneSky*glass*(.021+.11*grazing*grazing)*(1.-.55*pane.y);`);
  };
  return mat;
}
