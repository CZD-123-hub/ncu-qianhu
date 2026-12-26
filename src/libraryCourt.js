import * as T from 'three'

// 入口四株近景树按枝条末梢排叶。树高、枝势为视觉估计；与同一花池共用碰撞边界。
export function plantLibraryCourt(parent, textures, low){
 const leaf=textures.foliagePbr?.camphorDiff
 if(!leaf)return
 const trees=[[-26,36,7.75],[26,36,7.3],[-26,47,8.3],[26,47,7.9]]
 const tiers=low?8:13,forks=low?2:4,sprays=low?4:5,base=low?10:24
 const number=tiers*forks*sprays+base
 const radius=new T.Vector3(),axis=new T.Vector3(),cross=new T.Vector3()
 const V=(x,y,z)=>new T.Vector3(x,y,z)
 const sides=new T.PlaneGeometry(1,1,low?1:2,low?1:2)
 const pos=sides.attributes.position
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),y=pos.getY(i)
  pos.setZ(i,.29*x*x-.38*y*y+.06*x)
 }
 sides.computeVertexNormals()
 const greenery=new T.MeshStandardMaterial({
  map:leaf,alphaTest:.47,side:T.DoubleSide,
  emissiveMap:leaf,emissive:0x6b8052,roughness:.83
 })
 const bark=new T.MeshStandardMaterial({map:textures.barkPbr?.map??null,normalMap:textures.barkPbr?.normalMap??null,
  color:0xb1a187,normalScale:new T.Vector2(.68,.68),roughness:.91})
 const foliage=new T.InstancedMesh(sides,greenery,number*trees.length)
 const vertices=[],indices=[],uv=[]
 let count=0
 for(const [x,z,H] of trees){
  let seed=1+Math.abs(17401*x+23719*z)
  const random=()=>((seed=seed*16807%2147483647)/2147483647)
  const up=V(0,1,0)
  function branch(knots,n){
   const offset=vertices.length/3
   let path=0
   for(let i=0;i<knots.length;i++){
    const [p,r]=knots[i]
    const q=knots[Math.max(0,i-1)][0],f=knots[Math.min(knots.length-1,i+1)][0]
    axis.subVectors(f,q).normalize()
    if(i===0)radius.crossVectors(axis,Math.abs(axis.x)<.87?V(1,0,0):up).normalize()
    cross.crossVectors(axis,radius).normalize()
    radius.crossVectors(cross,axis).normalize()
    path+=p.distanceTo(q)
    for(let j=0;j<=n;j++){
     const a=j*2*Math.PI/n,s=r*(1+.045*Math.sin(a*3+path))
     const v=p.clone().addScaledVector(radius,s*Math.cos(a)).addScaledVector(cross,s*Math.sin(a))
     vertices.push(v.x+x,v.y+.63,v.z+z);uv.push(j/n,path*.5)
     const k=offset+i*(n+1)+j
     if(i&&j)indices.push(k-n-2,k-n-1,k,k-n-2,k,k-1)
    }
   }
  }
  const o=new T.Object3D(),col=new T.Color()
  function card(p,a,w,h,t,level){
   o.position.set(x+p.x,.63+p.y,z+p.z);o.rotation.set(t,a,random()-.5,'YXZ')
   o.scale.set(w,h,w);o.updateMatrix();foliage.setMatrixAt(count,o.matrix)
   const light=.69+.84*level+.33*random()
   foliage.setColorAt(count++,col.setRGB(light*(.89+random()*.23),light*1.15,light*(.62+random()*.28)))
  }
  const feet=V(0,0,0),fork=V(.13,.29*H,-.12)
  const main=[feet,V(.05,.33,.03),V(-.105,.16*H,.07),fork,V(.06,.56*H,.14),V(-.18,.76*H,.25),V(.31,.9*H,.11)]
  branch(main.map((p,j)=>[p,[.43,.285,.241,.215,.144,.078,.023][j]]),12)
  for(let i=0;i<7;i++){
   const a=i*2.4
   branch([[main[1],.185],[V(.4*Math.sin(a),.055,.4*Math.cos(a)),.119],[V(.85*Math.sin(a),-.09,.85*Math.cos(a)),.036]],6)
  }
  const orientation=6.28*random()
  for(let j=0;j<tiers;j++){
   const v=j/(tiers-1),a=orientation+j*2.4+random()*.29
   const dir=V(Math.sin(a),0,Math.cos(a)),lat=V(-dir.z,0,dir.x)
   const origin=main[3+Math.floor(v*2.8)]
   const reach=H*(.25+.11*random())*Math.sqrt(1-.97*v*v)
   const end=V(0,H*(.51+.42*v+.07*random()),0).addScaledVector(dir,reach)
   const knee=origin.clone().lerp(end,.42).addScaledVector(up,.45).addScaledVector(lat,.31*(random()-.5))
   const tip=knee.clone().lerp(end,.63).addScaledVector(lat,.42*(random()-.5))
   branch([[origin,.104-.05*v],[knee,.079-.038*v],[tip,.046],[end,.019]],7)
   for(let k=0;k<forks;k++){
    const joint=k===0?knee:tip
    const tuft=k===1?end:end.clone().addScaledVector(lat,(k-1.55)*.65).addScaledVector(dir,random()*.94-.66).addScaledVector(up,random()*1.2-.58)
    if(k!==1)branch([[joint,.036],[joint.clone().lerp(tuft,.55).addScaledVector(up,.13),.022],[tuft,.007]],5)
    for(let m=0;m<sprays;m++){
     const point=tuft.clone().addScaledVector(dir,(random()-.5)*.83).addScaledVector(lat,(random()-.5)*.76).addScaledVector(up,.52*(random()-.5))
     const scale=(low?1.62:1.13)+random()*.94
     card(point,a+m*2.4,scale,scale*.95,m%3===0?1.2:random()*1.18-.57,tuft.y/H)
    }
   }
  }
  for(let i=0;i<base;i++){
   const a=i*2.4,h=.41+random()*.54
   card(V((random()-.5)*2.5,.18+random()*.22,(random()-.5)*3.28),a,h*1.3,h,random()-.4,.35)
  }
 }
 const frame=new T.BufferGeometry()
  frame.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  frame.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  frame.setIndex(indices);frame.computeVertexNormals()
 const wood=new T.Mesh(frame,bark)
 for(const mesh of [wood,foliage]){
  mesh.castShadow=!low
  mesh.receiveShadow=true
  mesh.userData.cullDist=low?92:160
  parent.add(mesh)
 }
}
