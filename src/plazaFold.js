import * as THREE from 'three';

// 00:24 与 05:01–03 共同可见的圆托和卷边。瓣数和截面为造型估算。
// 每瓣由外壳、内衬、封边组成，利用同一组参数保证接缝闭合。
export function plazaFold(low){
  const n=low?8:16,points=[],index=[],colors=[];
  for(let k=0;k<5;k++){
    const start=points.length/3;
    const id=(i,j,side)=>start+i+(n+1)*(j+side*(n+1));
    for(const side of [0,1])for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
      const v=j/n,u=2*i/n-1,arch=1-.67*Math.abs(u)-.33*u*u;
      const theta=k*Math.PI*.4+.21+.65*u+.085*v;
      const r=1.08+2.82*v+.76*v*arch-.25*side-.28*Math.sin(v*Math.PI);
      const y=2.32+3.12*v+.82*v*arch+.14*u*v+.12*side+.15*Math.cos(k*2.51)*v;
      points.push(Math.sin(theta)*r,y,Math.cos(theta)*r);
      const c=(.49+.51*v)*(u<0?.84:1)*(side?.84:1)*(i===0||i===n?.65:1);
      colors.push(c,c,c);
      if(i&&j){
        const a=id(i,j,side),b=a-n-1;
        if(side)index.push(a,b,b-1,a,b-1,a-1);
        else index.push(a,b-1,b,a,a-1,b-1);
      }
    }
    const join=(a,b,c,d)=>index.push(a,b,c,a,c,d);
    for(let i=0;i<n;i++)for(const end of [0,n]){
      join(id(i,end,0),id(i+1,end,0),id(i+1,end,1),id(i,end,1));
      join(id(end,i,0),id(end,i+1,0),id(end,i+1,1),id(end,i,1));
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.setIndex(index);geo.computeVertexNormals();
  const material=new THREE.MeshStandardMaterial({color:'#a30e2e',roughness:.33,metalness:.28,vertexColors:true,side:THREE.DoubleSide});
  const group=new THREE.Group(),crown=new THREE.Mesh(geo,material);
  const profile=[[0,1.74],[1.75,1.74],[1.91,2.12],[3.58,2.95],[3.76,3.24],[3.71,3.38],[2.72,3.14],[1.68,2.71],[0,2.71]];
  const cup=new THREE.Mesh(new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(...p)),low?32:64),
    new THREE.MeshStandardMaterial({color:'#8f102a',metalness:.34,roughness:.33,side:THREE.DoubleSide}));
  for(const mesh of [cup,crown]){mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);}
  return group;
}
