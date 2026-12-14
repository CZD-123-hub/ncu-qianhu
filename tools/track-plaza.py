"""对用户本地原片做双向光流复核，只输出数值。"""
import cv2 as cv
import numpy as np
import sys
import json
from pathlib import Path
video=cv.VideoCapture(sys.argv[1])
fps=video.get(cv.CAP_PROP_FPS)
assert fps>0
results=[]
for second in (18,24,100,132,143,286,292,296,300,301,302,303,312):
    video.set(cv.CAP_PROP_POS_FRAMES,round(fps*second))
    ok,img=video.read()
    assert ok
    gray=cv.cvtColor(img,cv.COLOR_BGR2GRAY)
    h,w=gray.shape
    mask=np.zeros_like(gray)
    mask[int(h*.23):int(h*.84),:]=255
    points=cv.goodFeaturesToTrack(gray,600,.009,7,mask=mask)
    original=points.copy()
    prev=gray
    for i in range(round(fps*.4)):
        ok,img=video.read()
        if not ok: break
        now=cv.cvtColor(img,cv.COLOR_BGR2GRAY)
        new,a,_=cv.calcOpticalFlowPyrLK(prev,now,points,None)
        back,b,_=cv.calcOpticalFlowPyrLK(now,prev,new,None)
        valid=((a&b).ravel()>0)&(np.linalg.norm(back-points,axis=2).ravel()<1.)
        points,original=new[valid],original[valid]
        if len(points)<12:break
        prev=now
    if len(points)<12:continue
    train=np.arange(len(points))%5!=0
    H,inliers=cv.findHomography(original[train],points[train],cv.RANSAC,3)
    if H is None: continue
    errors=np.linalg.norm(cv.perspectiveTransform(original[~train],H)-points[~train],axis=2)
    results.append(dict(second=second,tracked=len(points),inliers=int(inliers.sum()),testMedianPx=round(float(np.median(errors)),2),testP90Px=round(float(np.percentile(errors,90)),2)))
# 手选池沿的四个角。以模拟器池沿为假设拟合相机，不能据此反证池沿尺寸。
for sec,uv,order in [(24,[[423,291],[550,287],[653,368],[470,400]],[0,1,2,3]),
                     (302,[[413,310],[550,286],[736,344],[578,483]],[2,3,0,1])]:
    xyz=np.float64([[-10.3,0,-14.3],[10.3,0,-14.3],[10.3,0,14.3],[-10.3,0,14.3]])[order]
    best=None
    for fov in range(35,91):
        f=h/(2*np.tan(np.radians(fov/2)))
        K=np.float64([[f,0,w/2],[0,f,h/2],[0,0,1]])
        valid,r,t=cv.solvePnP(xyz,np.float64(uv),K,None,flags=cv.SOLVEPNP_ITERATIVE)
        if not valid:continue
        R=cv.Rodrigues(r)[0]
        eye=(-R.T@t).ravel()
        if eye[1]<0 or np.min((R@xyz.T+t)[2])<=0:continue
        err=np.linalg.norm(cv.projectPoints(xyz,r,t,K,None)[0][:,0]-uv,axis=1)
        score=float(np.sqrt(np.mean(err**2)))
        if best is None or score<best['rms']:
            best=dict(second=sec,fov=fov,rms=score,eye=eye.round(3).tolist(),direction=R[2].round(4).tolist())
    print('pool',best)
    if best:results.append(best)
video.release()
print(w,h,fps,results)
Path('.ci-shots').mkdir(exist_ok=True)
Path('.ci-shots/flow.json').write_text(json.dumps(results,indent=2))
