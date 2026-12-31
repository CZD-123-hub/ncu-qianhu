"""Blender 4.2：两处教学庭院与主教北翼。位置与标高取自 core-plan。"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from build_core import box, part, line, export, plan, palette

palette['CastStone'] = palette['Ivory']
palette['Masonry'] = palette['Clay']


def pane(x, y, z, width, height, side, index):
    # 与 Three.js 共用教室窗景图集，导出 glTF 时 V 轴翻转。
    i = 32 + index % 16
    a, b = x-side*width/2, x+side*width/2
    part('Room').add_quad_plate((a,y,z), (b,y,z), (b,y+height,z), (a,y+height,z),
        (i%8*96+2)/768, (i//8*64+62)/512, (i%8*96+94)/768, (i//8*64+2)/512)


def doors(side, z, bays, pitch, low):
    # 闭合门扇落在原建筑碰撞线以内。上亮窗与拉手保留实际厚度。
    span=bays*pitch
    box('Glass',0,1.61,side*z,span,3.18,.075)
    for k in range(bays+1):
        x=k*pitch-span/2
        box('Ivory',x,1.61,side*(z+.065),.076,3.18,.11)
        if not low and k%2:
            for dx in (-.12,.12):
                box('Zinc',x+dx,1.25,side*(z+.15),.044,.74,.084)
    for y in (.13,2.53,3.18):
        box('Ivory',0,y,side*(z+.074),span,.092,.13)


def long_block(p, low):
    # 北侧长楼，参照航拍 02:46–52 白墙、连续窗带和端部竖向采光缝。
    w, h, d = p['w'], p['height'], p['d']/2
    box('CastStone',0,h/2,0,w,h,d*2-1.3,uv_scale=96)
    for sign in (-1,1):
        box('Slate',sign*(w/2+.02),9,-3,.07,17,2.8)
        for k in range(5):
            box('Ivory',sign*(w/2+.08),k*3.6+.6,-3,.17,.25,2.85)
        for j in range(5):
            y=j*3.6
            for x in (-24,24):
                box('CastStone',x,y+.66,sign*8.63,42,1.32,.66,uv_scale=96)
                box('Ivory',x,y+3.47,sign*8.71,42,.26,.77)
                for k in range(7):
                    u=x-18+6*k
                    pane(u,y+1.3,sign*8.39,6,2.06,sign,k+j*7+sign)
                    box('Ivory',u-2.86,y+2.33,sign*8.63,.28,2.06,.64)
                    if not low:
                        for dx in (-1.5,0,1.5):
                            box('Zinc',u+dx,y+2.33,sign*8.47,.05,2.03,.11)
                        box('Zinc',u,y+2.85,sign*8.48,5.8,.06,.12)
                        if (k+2*j)%3==0:
                            box('Reveal',u+1.45,y+.89,sign*9.12,1.04,.66,.4)
                            for n in range(4):
                                box('Slate',u+1.45,y+.7+n*.12,sign*9.33,.85,.043,.04)
        # 中间竖向玻璃楼梯间与不对称实墙。
        box('Curtain',0,9.35,sign*8.56,6,18.5,.38)
        for x in (-2.78,2.78):
            box('Ivory',x,9.45,sign*8.71,.52,18.9,.71)
        for k in range(-2,3):
            box('Zinc',k,10.93,sign*8.8,.07,15.05,.11)
        for j in range(2,10):
            box('Zinc',0,j*1.8,sign*8.81,5.1,.08,.11)
        doors(sign,8.87,4,1.22,low)
        box('Slate',0,3.47,sign*10.22,7.7,.23,3.25)
        box('Ivory',0,3.59,sign*10.22,7.8,.12,3.33)
    box('Slate',0,h+.025,0,w-.4,.06,16)
    box('Ivory',-13,h+.77,0,13,1.53,7)


def gallery(p, low):
    # 基础实验区白色深廊、竖向柱列与通长顶檐。西端楼梯间独立收头。
    w,h=p['w'],p['height']
    box('Granite',0,h/2,0,w,h,13.9)
    box('Ivory',0,h-.16,0,w+.6,.4,19.8)
    for side in (-1,1):
        for i in range(11):
            x=i*6-30
            if not x:
                box('CastStone',0,10.92,side*8.59,.57,14.92,.81,uv_scale=96)
                continue
            box('CastStone',x,9.19,side*8.59,.57,18.38,.81,uv_scale=96)
        for j in range(5):
            y=j*3.65
            box('Ivory',0,y+.12,side*7.94,w,.24,2.08)
            for i in range(10):
                x=i*6-27
                pane(x,y+.22,side*7.01,5.94,3.2,side,i*5+j)
                box('Zinc',x,y+1.8,side*7.08,.085,3.28,.1)
                if not low:
                    box('Zinc',x,y+2.63,side*7.1,5.96,.09,.09)
            if j:
                box('Ivory',0,y+.52,side*8.64,w,.59,.24)
                box('Slate',0,y+1.25,side*8.66,w,.09,.1)
                for i in range(1,40 if not low else 20):
                    box('Slate',i*(1.5 if not low else 3)-30,y+.99,side*8.66,.062,.47,.06)
        box('CastStone',-26,9.65,side*8,7.9,19.3,2.1,uv_scale=96)
        for j in range(5):
            for x in (-28,-26,-24):
                box('Glass',x,j*3.65+2.28,side*9.08,.85,1.86,.11)
        doors(side,8.74,8,1.15,low)
        box('Ivory',0,3.44,side*10,11,.37,3)
        box('Zinc',0,3.19,side*10,10.6,.13,2.9)
    for x in (-29.89,29.89):
        box('Ivory',x,9.1,0,.31,18.2,17.9)
    box('Slate',0,h+.06,0,w-.6,.09,17.7)


def north(p, low):
    # 主教院落红墙、折返楼梯和挑出的白框，依据 02:21、02:38、02:42。
    w,d=p['w'],p['d']/2
    box('Masonry',0,9.3,0,w,18.6,2*d-4,uv_scale=96)
    for side in (-1,1):
        for j in range(5):
            y=j*3.64
            for x in (-17,0,17):
                for k in range(4):
                    u=x+3*(k-1.5)
                    pane(u,y+1.04,side*9.09,3,2.24,side,3*j+k)
                    box('Zinc',u-1.46,y+2.16,side*9.15,.075,2.26,.12)
                box('Wine',x,y+.97,side*9.38,12.6,.24,.84)
                if not low:
                    box('Zinc',x,y+2.74,side*9.2,12,.058,.1)
            if side==1 and j==0:
                doors(side,10.54,6,1.13,low)
                box('Ivory',0,3.37,11.28,8.35,.22,3.9)
            box('Clay',0,y+.47,side*9.63,w,.94,1.31)
            box('Ivory',0,y+3.51,side*9.49,w,.16,1.14)
        for x in (-25.75,-8.5,8.5,25.75):
            box('Masonry',x,9.06,side*9.69,4.81,18.12,1.39,uv_scale=96)
    # 外梯位于已有非通行楼体内，背墙开间与平台分层。
    for x in (-27.5,-18.5):
        box('Ivory',x,9.7,-10.68,.45,19.4,.6)
    box('Ivory',-23,19.18,-10.68,9,.44,.6)
    for j in range(4):
        y=.3+j*3.64
        for k in range(2):
            x1,x2=(-26.7,-19.3) if k==0 else (-19.3,-26.7)
            z=-10.6+k*.72
            a=y+k*1.82
            line('Clay',(x1,a,z),(x2,a+1.82,z),.92,.33)
            line('Zinc',(x1,a+.91,z-.41),(x2,a+2.73,z-.41),.06,.07)
            for i in range(3 if low else 9):
                t=i/(2 if low else 8)
                box('Zinc',x1+t*(x2-x1),a+1.82*t+.47,z-.41,.046,.9,.05)
            box('Ivory',x1,a,-10.43,1.62,.24,1.46)
    box('Ivory',0,18.75,0,w+.44,.34,21.12)
    box('Clay',12,19.71,0,16,1.67,8)


if __name__=='__main__':
    for name,build in [('teaching_1',long_block),('teaching_2',gallery),('teaching-north',north)]:
        p=next(b for b in plan['blocks'] if b['id']==name)
        for low in (True,False):
            asset=('teaching' if low and name=='teaching_2' else name)+('.lod' if low else '')
            export(asset,lambda:build(p,low),low,bevel=False)
