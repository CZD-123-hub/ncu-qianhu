"""离线复查。python tools/axis-reference.py [原片.mp4]。只写入被忽略的 .ci-shots。"""
import csv
import json
import sys
from pathlib import Path
import cv2 as cv
import numpy as np

out = Path('.ci-shots/survey')
out.mkdir(exist_ok=True, parents=True)
world = json.loads(Path('public/world/world.json').read_text('utf8'))
image = cv.imread('public/world/campus-ortho.webp')
h, w = image.shape[:2]
# 对应 cartography.ortho。边缘距离只用于排查偏差，树影和屋顶透视也会产生边缘。
edge = cv.Canny(cv.GaussianBlur(cv.cvtColor(image, cv.COLOR_BGR2GRAY), (5,5), 1), 35, 90)
dist = cv.distanceTransform(255-edge, cv.DIST_L2, 5)
with (out/'edges.csv').open('w', newline='', encoding='utf-8-sig') as f:
    writer = csv.writer(f)
    writer.writerow(['类型','序号','名称','边缘距离中位数_像素','边缘距离P90_像素'])
    for kind, field, color in [('roads','pts',(15,190,255)), ('water','outer',(255,200,40)), ('buildings','poly',(215,90,255))]:
        for index, item in enumerate(world[kind]):
            if field in item:
                points = np.asarray(item[field],float)
            else:
                theta=np.deg2rad(item.get('rot',0))
                c,s=np.cos(theta),np.sin(theta)
                rect=np.array([[-1,-1],[1,-1],[1,1],[-1,1]])*[item['w']/2,item['d']/2]
                points=rect@np.array([[c,s],[-s,c]])+[item['cx'],item['cz']]
            if kind!='roads':
                points = np.vstack([points,points[0]])
            px = (points+[1800,1788])*[w/3600,h/3576]
            samples=[]
            for a,b in zip(px,px[1:]):
                v=b-a
                length=np.linalg.norm(v)
                if length<.01:
                    continue
                p=np.linspace(a,b,max(2,int(length)),endpoint=False)
                if kind=='roads':
                    shift=np.array([-v[1],v[0]])/length*item['w']*.5*w/3600
                    p=np.vstack([p+shift,p-shift])
                samples.extend(p)
            if not samples:
                raise ValueError((kind,index))
            u,v=np.rint(samples).astype(int).T
            inside=(u>=0)&(u<w)&(v>=0)&(v<h)
            if inside.any():
                score=np.round(np.percentile(dist[v[inside],u[inside]],[50,90]),2)
            else:
                score=['越界','越界']
            writer.writerow([kind,index,item.get('name',''),*score])
            cv.polylines(image,[np.rint(px).astype('int32')],False,color,1,cv.LINE_AA)
        print(kind,len(world[kind]))
cv.imwrite(str(out/'overlay.jpg'),image)
if len(sys.argv)<2:
    sys.exit()
# 04:42 西立面四角为归一化人工控制点，附近帧由局部匹配与 RANSAC 过滤。
cap=cv.VideoCapture(sys.argv[1])
def frame(t):
    cap.set(cv.CAP_PROP_POS_MSEC,t*1000)
    ok,img=cap.read()
    if not ok:
        raise ValueError(t)
    return cv.resize(img,(960,544))

base=frame(282)
src=np.float32([[398,137],[536,102],[546,312],[391,313]])
dst=np.float32([[0,0],[319,0],[319,431],[0,431]])
mask=np.zeros(base.shape[:2],np.uint8)
cv.fillConvexPoly(mask,src.astype('int32'),255)
sift=cv.SIFT_create()
kp,des=sift.detectAndCompute(base,mask)
views=[]
for t in [281.8,281.9,282,282.1,282.2]:
    img=frame(t)
    pts,vec=sift.detectAndCompute(img,None)
    matches=[m for m,n in cv.BFMatcher().knnMatch(des,vec,k=2) if m.distance<.72*n.distance]
    if len(matches)<12:
        continue
    a=np.float32([pts[m.trainIdx].pt for m in matches])
    b=np.float32([kp[m.queryIdx].pt for m in matches])
    H,keep=cv.findHomography(a,b,cv.RANSAC,1.8)
    if H is None or keep.sum()<12 or cv.contourArea(cv.convexHull(b[keep.ravel()==1]))<2500:
        continue
    views.append(cv.warpPerspective(img,cv.getPerspectiveTransform(src,dst)@H,(320,432)))
    print(t,int(keep.sum()))
if not views:
    raise RuntimeError('未找到可靠的立面匹配')
wall=np.median(views,axis=0).astype('uint8')
cv.imwrite(str(out/'west.png'),wall)
# 仅供建模参考，去除低频照度的结果不等同于物理反照率。
light=cv.GaussianBlur(cv.cvtColor(wall,cv.COLOR_BGR2GRAY),(0,0),32)
tile=np.clip(wall.astype(float)*185/np.maximum(70,light[:,:,None]),0,255)
cv.imwrite(str(out/'west-flat.png'),tile.astype('uint8'))
