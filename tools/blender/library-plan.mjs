// 航拍 04:42–04:44 校准的窗口、北墙及楼板与运行时回退共用尺寸。
import {eastReturn,buildTowerReturn,readingSlabs,galleryOffset,readingWindows} from '../../src/libraryFacade.js';
const west=[];
eastReturn((m,x,y,z,w,h,d)=>west.push([m,x,y,z,w,h,d]),"Ivory","Zinc");
buildTowerReturn((m,x,y,z,w,h,d)=>west.push([m,x,y,z,w,h,d]),'Ivory','Zinc','Glass','Curtain');
console.log(JSON.stringify({west,slabs:[...readingSlabs(1),...readingSlabs(2)],galleryOffset,readingWindows}));
