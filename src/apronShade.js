import * as THREE from 'three';

// 在混凝土散水范围内沿四边衰减。尺寸用米，长楼与短楼的墙根阴影同宽。
export function apronShade(footprints){
  const points=[],colors=[],faces=[];
  for(const {cx,cy,cz,w,d,rotY} of footprints){
    const c=Math.cos(rotY),s=Math.sin(rotY);
    for(const [margin,opacity] of [[-.06,.46],[.23,.25],[.64,.085],[1.36,0]]){
      const n=points.length/3;
      for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
        const x=i*(w/2+margin),z=j*(d/2+margin);
        points.push(cx+c*x+s*z,cy,cz-s*x+c*z);
        colors.push(1,1,1,opacity);
      }
      if(margin>0)for(let k=0;k<4;k++){
        const a=n+k,b=n+(k+1)%4;
        faces.push(a-4,b-4,a,a,b-4,b);
      }
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,4));
  geometry.setIndex(faces);
  const mat=new THREE.MeshBasicMaterial({color:0x101c2b,vertexColors:true,
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
  return new THREE.Mesh(geometry,mat);
}
