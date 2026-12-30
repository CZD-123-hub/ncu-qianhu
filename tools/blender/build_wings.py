"""前湖分翼建筑，局部米制坐标。立面按外法向布置，窗景共用 8×8 图集。"""
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_core import box, part, cylinder, line, export, plan, t2b

def facade(x,z,nx,nz):
    def xyz(u,y,v):
        return x+nz*u+nx*v,y,z-nx*u+nz*v
    def panel(k,u,y,v,w,h,d):
        box(k,*xyz(u,y,v),w,h,d,rot_y=math.atan2(nx,nz))
    def pane(u,y,w,h,i):
        p=part('Room')
        verts=[p.bm.verts.new(t2b(*xyz(u+a*w,y+b*h,.016))) for a,b in [(0,0),(1,0),(1,1),(0,1)]]
        face=p.bm.faces.new(verts)
        i=32+i%16
        for loop,(a,b) in zip(face.loops,[(0,0),(1,0),(1,1),(0,1)]):
            loop[p.uv_layer].uv=((i%8*96+2+92*a)/768,((7-i//8)*64+2+60*b)/512)
    return panel,pane

def ribbon(x,z,w,d,n,r,skin='Porcelain',grid=3.45,ends=True):
    h=n*r
    box(skin,x,h/2-.22,z,w-.8,h+.44,d-.8)
    box('Slate',x,h+.06,z,w-.65,.12,d-.65)
    for nx,nz,L in [(0,1,w),(0,-1,w),(1,0,d),(-1,0,d)]:
        a,pane=facade(x+nx*(w/2-.4),z+nz*(d/2-.4),nx,nz)
        a('Ivory',0,h,.12,L,.52,.48)
        a('Granite',0,.38,.09,L,.76,.35)
        if nx and not ends: continue
        span=L-1.6
        bays=max(2,round(span/grid))
        step=span/bays
        for j in range(n):
            y=j*r
            a('Ivory',0,y+.18,.14,L-.14,.28,.48)
            if low:
                a('Glass',0,y+r*.54,.02,span,r*.64,.04)
            else:
                for i in range(bays):
                    u=-span/2+i*step
                    pane(u,y+.84,step,r-1.34,i*7+j*11+nx+3*nz)
                    a('Zinc',u+step/2,y+r*.53,.055,.065,r-1.28,.09)
                a('Reveal',0,y+.82,.14,span,.095,.31)
                a('Zinc',0,y+r-.98,.06,span,.055,.085)
        for i in range(bays+1):
            a(skin,-span/2+i*step,h/2,.155,.34 if i%3==0 else .15,h,.32)

def lobby(a,w,h):
    a('Curtain',0,h/2,.08,w,h,.12)
    for j in range(-4,5):
        a('Reveal',w*j/8,h/2,.19,.1,h,.16)
    for y in [3.2,h-.25]:
        a('Ivory',0,y,.24,w,.22,.32)
    a('Slate',0,3.65,.82,w+.24,.24,1.76)
    if not low:
        for i in [-3,-1,1,3]:
            a('Glass',i*.65,1.72,.25,1.23,2.78,.1)
            a('Brass',i*.65+.45,1.6,.33,.042,.82,.075)

def office(p):
    w,d=p['w'],p['d']
    h=p['height']
    if p['id']=='office-atrium':
        box('Curtain',.65,h/2,0,w-1.6,h,d-.15)
        for i in range(-10,11):
            box('Reveal',-11.62,4.2,i*1.4,.3,h,.11)
            box('Zinc',0,h+.1,i*1.4,w-.5,.23,.085)
        for y in [.5,4.3,h]:
            box('Ivory',-11.69,y,0,.55,.42,29.9)
        lobby(facade(-11.62,0,-1,0)[0],12,8)
        box('Slate',-13,4.66,0,6,.26,21)
        box('Ivory',-15.88,4.72,0,.27,.42,21)
        for z in [-9,9]: cylinder('Granite',-15,2.35,z,.26,4.7)
    else:
        ribbon(0,0,w,d,p['floors'],p['rise'],ends=False)
        a,_=facade(-w/2+.4,0,-1,0)
        for j in range(p['floors']):
            a('Reveal',0,j*p['rise']+.5,.018,d-.9,.034,.045)
            for u in [-d/2+1.4,-d/2+2.9]:
                a('Glass',u,j*p['rise']+2,.03,1,1.72,.06)
        box('Ivory',-w/2+.34,h/2,d/2-.35,.56,h+1.4,.61)
        box('Porcelain',2,h+1.1,0,8,2.2,6)

def pool(p):
    w,d,h=p['w'],p['d'],p['height']
    box('Curtain',0,h/2,0,w-.98,h,d-1.4)
    for nx,nz,L in [(0,1,w),(0,-1,w),(-1,0,d),(1,0,d)]:
        a,_=facade(nx*(w/2-.49),nz*(d/2-.7),nx,nz)
        count=round(L/4.2)
        for j in range(count):
            u=L*((j+.5)/count-.5)
            a('Ivory',u,h/2,.22,1.58,h,.52)
            if not low:
                a('Zinc',u+L/count/2,h/2,.06,.09,h,.1)
        for y,t in [(4.3,.56),(h-1,2)]:
            a('Porcelain',0,y,.19,L-.18,t,.55)
        if not low:
            for y in (2.9,7.5,10.8): a('Reveal',0,y,.08,L-.9,.085,.12)
    box('Slate',0,h+.08,0,w-.45,.22,d-.45)
    if p['id']=='pool-drum':
        # 正射图的圆形天窗。高度及径向肋数为估算。
        cylinder('Granite',0,h+.46,0,17,.65,48)
        part('Glass').add_cylinder(0,h+1.51,0,16.4,12,1.55,48)
        if not low:
            for j in range(24):
                t=j*math.pi/12
                line('Reveal',(0,h+2.36,0),(12*math.cos(t),h+2.36,12*math.sin(t)),.095,.11)
        # 西门六柱廊，保留中间通道。柱脚与 coreModels 一起按楼体方位旋转。
        box('Ivory',-34.8,h-1,0,5.4,2,26)
        for z in [-12,-7.2,-2.4,2.4,7.2,12]:
            box('Porcelain',-36.75,h/2-1,z,1.34,h-1,1.16)
            if not low:
                box('Granite',-36.75,.46,z,1.51,.94,1.32)
        lobby(facade(-w/2,0,-1,0)[0],13,4.2)
    else:
        for j in range(6):
            box('Glass',0,h+.56,-20+j*8,w-3,.24,7.5,rot_x=.067)
        for j in range(-22,23,3 if low else 1):
            box('Reveal',j*2,h+.86,0,.1,.16,48)

def tech(p):
    n,r=p['floors'],p['rise']
    ribbon(-13,0,118,22,5,r,'Granite',3.5)
    ribbon(59,0,26,23,n,r,'Granite',3.1)
    h=n*r
    box('Slate',48,h/2,11.13,4.1,h,.65)
    box('Granite',49,h/2,11.49,5.4,h+.6,.22)
    for i in range(7):
        box('Porcelain',53+i*3,h/2,11.27,.29,h,.44)
    for sign in [-1,1]:
        box('Ivory',0,10,sign*10.9,10,19.8,.55)
        lobby(facade(0,sign*11.22,0,sign)[0],8.7,18.6)
    for x in [-40,22]:
        for j in range(3):
            box('Glass',x,19.72,-7+1.9*j,48,.15,1.73,rot_x=.21)
            if not low:
                for k in range(-9,10):
                    box('Reveal',x+2.5*k,19.77,-7+1.9*j,.045,.15,1.76,rot_x=.21)
    if p['id']=='zhihua-s':
        box('Curtain',0,11.4,-26.5,5.6,3.4,32)
        for y in [9.65,13.15]: box('Ivory',0,y,-26.5,6.1,.27,32)
        for i in range(-7,8):
            box('Reveal',0,11.4,-26.5+i*2,5.82,3.4,.095)

def arts(p):
    if p['id']=='concert':
        box('Curtain',0,5.4,-1.42,10.8,10.8,4.15)
        for s in [-1,1]:
            a=math.atan2(.95,5.5)*s
            box('Glass',s*2.75,7.64,2.93,5.58,5.9,.14,rot_y=a)
            for y in [4.49,10.71]: box('Ivory',s*2.75,y,2,5.68,.41,3,rot_y=a)
            for j in range(5): box('Reveal',s*(j+.5)*1.1,7.6,3.4-(j+.5)*.19,.088,6,.18)
            cylinder('Porcelain',s*4,2.2,2.15,.39,4.52)
            box('Curtain',s*5.41,7.6,1.52,.13,6,2)
        lobby(facade(0,.67,0,1)[0],6,4)
    else:
        for s in (-1,1):
            x=s*13.4
            ribbon(x,0,12.2,32,4 if s<0 else 3,4.2,'Slate',3.65)
            box('Curtain',x,8 if s<0 else 6,15.8,6,14 if s<0 else 10,.22)
            for j in range(-3,4):
                box('Reveal',x+j,8 if s<0 else 6,16,.09,14 if s<0 else 10,.16)
        box('Porcelain',0,4.62,-.2,14.65,9.24,31.6)
        lobby(facade(0,15.62,0,1)[0],14,8.6)
        for j in range(-5,6): box('Glass',j*1.2,9.29,-3,1.1,.16,16)

if __name__=='__main__':
    selected=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
    for p in plan['blocks']:
        if not p.get('wing') or selected and p['id'] not in selected: continue
        fn={'office':office,'pool':pool,'zhihua':tech,'arts':arts,'concert':arts}[p['id'].split('-')[0]]
        for low in (True,False):
            export(p['id']+('.lod' if low else ''),lambda:fn(p),low)
