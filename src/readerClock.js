// 未加载的室内不创建骨架。按可见路线实测时间的近似值推进分区和路程。
export const duration={library:9.55,stairs:46.3,library5:16.3};
export function away(v,dt,leaving){
  if(v.finished||v.mounted)return;
  if(leaving&&!v.returning){
    v.returning=true;
    v.elapsed=duration[v.id]-Math.min(duration[v.id],v.elapsed||0);
    v.saved=null;v.sit=0;
  }
  v.elapsed=(v.elapsed||0)+dt;
  while(v.elapsed>=duration[v.id]){
    if(v.id==='library5'&&!v.returning){v.elapsed=duration.library5;v.sit=2;break;}
    v.elapsed-=duration[v.id];v.saved=null;
    if(v.id==='stairs')v.id=v.returning?'library':'library5';
    else if(v.id==='library'&&v.returning){v.finished=true;break;}
    else v.id='stairs';
  }
}
