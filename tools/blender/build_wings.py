"""前湖分翼建筑，局部米制坐标。立面按外法向布置，窗景共用 8×8 图集。"""
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_core import box, part, cylinder, line, export, plan, t2b
from facadekit_ncu import add_3d_sign, glass_curtain_grid, ribbon_blinds

# v333+v334: ALL 27 named campus wings now carry true 3D extruded bevelled Chinese lettering baked directly into .glb!
# Numeric coords are exact local meters; string tokens ('portico','frieze','cornice','med_rotunda','hosp_canopy') bind flush to solid architectural headers!
SIGN_3D_SPEC = {
    # v333 batch (15 hero wings)
    'office-north': ('办公楼', -12.60, 12.2, 3.2, -math.pi/2, 1.24, True, 'Slate', 'modern'),
    'office-edu': ('教务处', -7.42, 12.5, 0.0, -math.pi/2, 1.05, True, 'Slate', 'modern'),
    'zhihua-s': ('智华科技楼', 50.5, 33.5, 11.66, 0.0, 1.52, True, 'Brass', 'modern'),
    'pool-drum': ('游泳馆', -37.65, 14.5, 0.0, -math.pi/2, 1.12, False, 'Slate', 'modern'),
    'arts': ('艺术楼', -16.1, 15.6, 16.17, 0.0, 1.38, True, 'Slate', 'modern'),
    'concert': ('前湖音乐厅', 0.0, 5.02, 5.34, 0.0, 0.72, False, 'Slate', 'modern'),
    'civil': ('建工楼', 32.0, 34.0, 7.82, 0.0, 1.48, True, 'Brass', 'modern'),
    'mechanical': ('机电楼', -12.0, 21.1, 8.68, 0.0, 1.24, True, 'Brass', 'modern'),
    'mech-college': ('机电工程学院', 0.0, 5.3, 8.92, 0.0, 0.90, False, 'Brass', 'modern'),
    'science': ('理科生命大楼', -68.0, 28.0, 10.02, 0.0, 1.28, True, 'Slate', 'modern'),
    'materials': ('材料科学与工程学院', 29.34, 4.94, -23.5, math.pi/2, 0.88, False, 'Brass', 'modern'),
    'waijing-south': ('外经楼', 0.0, 8.84, 10.02, 0.0, 0.84, False, 'Slate', 'modern'),
    'humanities-east': ('人文楼', -18.0, 12.5, 9.36, 0.0, 1.12, True, 'Brass', 'modern'),
    'grad-school': ('研究生院', -18.0, 10.2, 12.84, 0.0, 1.08, True, 'Brass', 'modern'),
    'canteen-west-main': ('学生食堂', 0.0, 10.4, 25.28, 0.0, 1.08, False, 'Brass', 'modern'),
    # v334 batch (remaining 12 named wings -> 27/27 = 100% 3D extruded signage with solid architectural fascia plaques!)
    'econ-mgmt': ('经济管理学院', 0.0, 'portico', 'portico', 0.0, 0.72, False, 'Slate', 'modern'),
    'tourism-college': ('旅游学院', 0.0, 'portico', 'portico', 0.0, 0.76, False, 'Slate', 'modern'),
    'journalism': ('新闻与传播学院', 0.0, 'cornice', 'cornice', 0.0, 0.70, False, 'Slate', 'modern'),
    'law-building': ('法学院', 0.0, 'cornice', 'cornice', 0.0, 0.78, False, 'Slate', 'modern'),
    'pubadmin-building': ('公共管理学院', 0.0, 'cornice', 'cornice', 0.0, 0.72, False, 'Slate', 'modern'),
    'software': ('软件学院', 0.0, 'soft_top', 'soft_top', 0.0, 0.78, False, 'Slate', 'modern'),
    'campus-hospital': ('南昌大学医院', 0.0, 'hosp_canopy', 'hosp_canopy', 0.0, 0.62, False, 'Ivory', 'modern'),
    'commercial-mall': ('香樟里商业街', 0.0, 'mall_frieze', 'mall_frieze', 0.0, 0.86, False, 'Brass', 'modern'),
    'med-teaching-1': ('第四实验大楼', 0.0, 'med_rotunda', 'med_rotunda', 0.0, 0.72, False, 'Slate', 'modern'),
    'med-basic-lab': ('基础医学实验楼', 0.0, 'med_cornice', 'med_cornice', 0.0, 0.74, False, 'Slate', 'modern'),
    'med-zhuanhua': ('转化医学研究院', 0.0, 'med_cornice', 'med_cornice', 0.0, 0.74, False, 'Slate', 'modern'),
    'med-queen-mary': ('玛丽女王学院', 0.0, 'med_cornice', 'med_cornice', 0.0, 0.76, False, 'Slate', 'modern'),
}

def _resolve_sign_coords(p, sy, sz):
    w, d, r, h = p['w'], p['d'], p['rise'], p['height']
    if sy == 'portico':
        return r * 2.32 + 0.14, d / 2 + 1.48, True, 0.56
    if sy == 'cornice':
        return h + 0.58, d / 2 + 0.44, True, 0.56
    if sy == 'soft_top':
        return h + 1.24, d / 2 + 1.22, True, 0.56
    if sy == 'hosp_canopy':
        return 4.10, d / 2 + 3.22, False, 0.0
    if sy == 'mall_frieze':
        return h - 0.45, d / 2 + 0.69, False, 0.0
    if sy == 'med_rotunda':
        return r * 3.15 + 0.10, d / 2 + 10.92, True, 1.85
    if sy == 'med_cornice':
        return h + 0.62, d / 2 + 0.44, True, 0.56
    return sy, sz, False, 0.0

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
                    ribbon_blinds(a,u,y+.84,step,r-1.34,seed=i*31+j*17+nx*5+nz*9)
                    a('Zinc',u+step/2,y+r*.53,.055,.065,r-1.28,.09)
                a('Reveal',0,y+.82,.14,span,.095,.31)
                a('Zinc',0,y+r-.98,.06,span,.055,.085)
        for i in range(bays+1):
            a(skin,-span/2+i*step,h/2,.155,.34 if i%3==0 else .15,h,.32)

def lobby(a,w,h):
    glass_curtain_grid(a,0,0,.08,w,h,bay_w=max(1.8,w/6),bay_h=min(3.4,h/2),mat_key='Curtain',mullion_key='Reveal',seed=41,low=low,blinds=True,tilted_vents=False,warm_lights=True,mullions=False)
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
    """v331 对照 t02_admin_building_front & bm_sv_admin_office 1:1 精修"""
    w,d=p['w'],p['d']
    h=p['height']
    if p['id']=='office-atrium':
        # 实拍 t02：中庭幕墙退进雨棚后 1.5m，低矮深色包边挑檐配四根细柱与双级花岗岩门槛
        box('Slate',1.55,h/2,0,w-3.5,h,d-.3)
        a_atr,_=facade(-10.20,0,-1,0)
        glass_curtain_grid(a_atr,0,0.4,0.0,d-.4,h-.6,bay_w=2.4,bay_h=3.6,mat_key='Curtain',mullion_key='Reveal',seed=17,low=low,blinds=True,tilted_vents=True,warm_lights=True,mullions=False)
        for i in range(-10,11):
            box('Reveal',-10.22,h/2,i*1.4,.22,h,.1)
            box('Zinc',.8,h+.08,i*1.4,w-1.8,.18,.08)
        for y in [.5,4.35,h]:
            box('Ivory',-10.28,y,0,.48,.36,29.8)
        lobby(facade(-10.22,0,-1,0)[0],11.6,7.8)
        # 深色低矮现代雨棚与两侧细柱
        box('Slate',-12.5,4.36,0,5.2,.28,21.4)
        box('Ivory',-15.12,4.42,0,.22,.36,21.6)
        for z in [-9,-3.5,3.5,9]: cylinder('Slate',-14.6,2.18,z,.21,4.36)
        # 低矮双级石材踏步 + 两侧花坛压边（不再凸进车行道）
        for s in range(2):
            box('Granite',-15.3-s*.38,.14*(2-s)/2,0,.42,.14*(2-s),14.5)
        for s in (-1,1):
            box('Granite',-14.6,.32,s*9.4,2.8,.64,2.4)
    else:
        # 实拍 t02：通体明快洁白立面（Ivory）+ 深色勒脚
        ribbon(0,0,w,d,p['floors'],p['rise'],skin='Ivory',ends=False)
        a,_=facade(-w/2+.4,0,-1,0)
        for j in range(p['floors']):
            a('Reveal',0,j*p['rise']+.5,.018,d-.9,.032,.042)
            # 实拍 t02：仅南翼（右侧）西山墙设双列竖窗；北翼（左侧）保持洁白素墙挂竖排「办公楼」
            if p['id']=='office-south':
                for u in [-d/2+2.4,-d/2+4.2]:
                    a('Glass',u,j*p['rise']+2.05,.04,1.25,1.85,.08)
                    a('Zinc',u,j*p['rise']+2.05,.08,.07,1.85,.08)
                a('Reveal',d/2-3.4,j*p['rise']+2.05,.04,2.2,1.2,.08)
        box('Ivory',-w/2+.34,h/2,d/2-.35,.52,h+.9,.56)
        # 实拍 t02：标志性白色方框镂空塔冠位于南翼（office-south）；北翼平屋顶
        if p['id']=='office-south':
            for s in (-1,1):
                box('Ivory',-w/2+3.4,h+2.2,s*3.5,5.8,4.4,1.15)
            box('Ivory',-w/2+3.4,h+4.65,0,6.1,.88,8.3)
            box('Slate',-w/2+3.4,h+5.12,0,6.2,.12,8.4)
        elif p['id']=='office-edu':
            box('Ivory',1.5,h+.95,0,7.2,1.9,5.4)

def pool(p):
    """v331 对照 t2_g24_natatorium & bm_sv_swimming_pool_front 1:1 精修"""
    w,d,h=p['w'],p['d'],p['height']
    # 青蓝反光竖窗幕墙内退于洁白墙垛之后（v333：分格幕墙 + 16阶玻璃反光微色差）
    box('Slate',0,h/2,0,w-1.4,h-.4,d-1.8)
    for nx,nz,L in [(0,1,w),(0,-1,w),(-1,0,d),(1,0,d)]:
        a,_=facade(nx*(w/2-.49),nz*(d/2-.7),nx,nz)
        glass_curtain_grid(a,0,.85,-.04,L-1.2,h-3.1,bay_w=2.0,bay_h=3.0,mat_key='Glass',mullion_key='Zinc',seed=73+nx*13+nz*7,low=low,blinds=False,tilted_vents=False,warm_lights=True,mullions=False)
        count=max(4,round(L/4.0))
        step=L/count
        # 实拍比例：约 62% 宽洁白实墙垛 + 38% 窄竖条青蓝窗缝
        pier_w=step*.62
        for j in range(count):
            u=L*((j+.5)/count-.5)
            # 按层拆分墙垛以便每段获得 DUT 风格微色差与分格缝
            if low:
                a('Ivory',u,h/2,.22,pier_w,h,.54)
            else:
                segs_h=4
                sh=h/segs_h
                for sj in range(segs_h):
                    a('Ivory',u,(sj+.5)*sh,.22,pier_w,sh-.04,.54)
                a('Zinc',u+step/2,h/2,.05,.08,h-2.4,.09)
        # 顶部连续齐平白色女儿墙（彻底消除灰暗方格缺口）
        a('Ivory',0,h-1.15,.22,L+.06,2.3,.54)
        a('Slate',0,h+.08,.22,L+.14,.16,.6)
        a('Granite',0,.42,.18,L+.04,.84,.48)
        # 内退细横窗梃（不打断洁白竖墙垛）
        for y in (3.2,6.2,9.2,12.2):
            a('Zinc',0,y,.06,L-.8,.12,.12)
    box('Slate',0,h+.08,0,w-.45,.22,d-.45)
    # 实拍 t2_g24：浅弧形大跨拱顶（中心起拱 +2.55m）与两侧连续弧形白色檐口（双档一致包围盒）
    segs=10
    crown=2.55
    for i in range(segs):
        t0,t1=(i/segs-.5),( (i+1)/segs-.5 )
        z0,z1=t0*(d-.6),t1*(d-.6)
        y0=h+crown*(1-(2*t0)**2)
        y1=h+crown*(1-(2*t1)**2)
        ym,zm=(y0+y1)/2,(z0+z1)/2
        sl=math.hypot(z1-z0,y1-y0)
        ang=-math.atan2(y1-y0,z1-z0)
        box('Ivory',0,ym,zm,w-.35,.32,sl+.08,rot_x=ang)
        for sx in (-w/2+.22,w/2-.22):
            box('Ivory',sx,ym-.35,zm,.55,.88,sl+.08,rot_x=ang)
    # 顶部通长拱形高窗采光带
    box('Glass',0,h+crown+.55,0,w*.62,.85,5.4)
    box('Ivory',0,h+crown+1.06,0,w*.64,.22,5.8)
    if p['id']=='pool-drum':
        # 西门标志性六柱白色大门廊 + 柱头/花岗岩柱座 + 4 级入口宽台阶
        box('Ivory',-34.8,h-1,0,5.8,2.2,27.2)
        box('Slate',-34.8,h+.18,0,6.1,.24,27.6)
        for z in [-12,-7.2,-2.4,2.4,7.2,12]:
            box('Ivory',-36.75,h/2-1,z,1.34,h-1,1.16)
            if not low:
                box('Granite',-36.75,.46,z,1.58,.94,1.38)
                box('Ivory',-36.75,h-2.18,z,1.56,.34,1.36)
        for s in range(4):
            box('Granite',-38.4-s*.42,.15*(4-s)/2,0,.46,.15*(4-s),26)
        a,_=facade(-w/2,0,-1,0)
        for u in [-18,18]:
            a('Ivory',u,7,.31,10.8,14,.78)
            for y in [3.1,10.1]:
                a('Glass',u,y,.73,9.7,4.7,.16)
                for i in [-3,0,3]: a('Zinc',u+i,y,.84,.09,4.7,.12)
        lobby(a,21,13.5)
    else:
        # 实拍 bm_sv_swimming_pool_front：临街立面悬挑平顶入口雨棚
        box('Ivory',0,4.1,d/2+1.6,12.5,.38,3.2)
        box('Slate',0,4.32,d/2+1.6,12.7,.12,3.3)
        for sx in (-4.8,4.8):
            box('Ivory',sx,2.05,d/2+2.7,.42,4.1,.42)

def tech(p):
    """v331 对照 t11_zhihua_tech_front & ncu360_zhihua_facade 1:1 精修"""
    n,r=p['floors'],p['rise']
    h=n*r
    # 1. 4-5 层水平现代幕墙裙楼（去除发黄橙灯宿舍感，改用清爽日间灰蓝幕墙与石材腰线）
    ph=5*r
    box('Porcelain',-13,ph/2-.2,0,117.2,ph+.4,21.2)
    box('Slate',-13,ph+.08,0,117.4,.16,21.4)
    for sign in (-1,1):
        a,_=facade(-13,sign*10.6,0,sign)
        a('Ivory',0,ph,.18,118,.52,.48)
        a('Granite',0,.45,.12,118,.9,.38)
        for j in range(5):
            y=j*r
            a('Porcelain',0,y+.28,.16,118,.56,.42)
            glass_curtain_grid(a,0,y+r*.22,.04,115.6,r*.72,bay_w=3.5,bay_h=r*.72,mat_key='Curtain',mullion_key='Zinc',seed=211+j*19+sign*7,low=low,blinds=True,tilted_vents=True,warm_lights=True,mullions=False)
            if not low:
                for k in range(-16,17):
                    a('Zinc',k*3.5,y+r*.58,.09,.08,r*.74,.1)
        # 平齐内退一层主入口（删除原本凭空多出的 18.6m 突兀高玻璃盒）
        lobby(facade(0,sign*10.95,0,sign)[0],9.2,4.6)
        box('Slate',0,4.65,sign*12.1,11.2,.24,2.4)
        box('Ivory',0,4.8,sign*12.1,11.4,.16,2.5)
    # 2. 12 层标志主塔（实拍 t11：左 9m 中灰石材实墙配金色竖字 + 右 17m 6跨深1m米白混凝土井字遮阳格栅 + 2层深灰基座）
    box('Slate',59,h/2-.2,0,25.4,h+.4,22.4)
    box('Granite',59,h+.1,0,25.8,.2,22.8)
    # 塔楼北/东/西三面日间幕墙 + 米白层间挑板
    for nx,nz,L,cx,cz in [(0,-1,26,59,-11.2),(1,0,23,71.7,0),(-1,0,23,46.3,0)]:
        a,_=facade(cx,cz,nx,nz)
        a('Ivory',0,h,.16,L,.55,.5)
        for j in range(n):
            y=j*r
            a('Ivory',0,y+.22,.18,L,.34,.48)
            a('Curtain',0,y+r*.58,.04,L-1.2,r*.74,.08)
    # 塔楼正面（+Z）左 9m 中灰石材实墙（挂大号金色「智华科技楼」）
    box('Granite',50.5,h/2+.15,11.18,9.2,h+.7,.92)
    box('Ivory',50.5,h+.58,11.2,9.5,.28,1.02)
    if not low:
        for j in range(1,n):
            box('Reveal',50.5,j*r,11.66,9.0,.05,.04)
    # 塔楼正面右侧 17m（x=55.1..72）：底层 2 层深灰通高基座 + 上部深 1.05m 米白混凝土蛋格遮阳网格
    box('Slate',63.55,r,11.12,16.9,2*r,.68)
    box('Curtain',63.55,r,11.48,15.6,2*r-.8,.12)
    for k in range(7):
        box('Slate',55.4+k*2.72,r,11.52,.42,2*r,.42)
    # 上部 10 层深 1.05m 蛋格混凝土遮阳格栅 + 分格微色差反射玻璃 + 室内百叶/暖灯
    if low:
        box('Glass',63.55,(h+2*r)/2,10.75,16.8,h-2*r,.16)
    else:
        a_tower,_=facade(63.55,10.75,0,1)
        glass_curtain_grid(a_tower,0,2*r,0.0,16.8,h-2*r,bay_w=2.72,bay_h=r,mat_key='Glass',mullion_key='Zinc',seed=313,low=False,blinds=True,tilted_vents=True,warm_lights=True,mullions=False)
    for k in range(7):
        box('Ivory',55.4+k*2.72,(h+2*r)/2,11.22,.34,h-2*r+.4,1.08)
    for j in range(2,n+1):
        box('Ivory',63.55,j*r+.08,11.22,17.0,.3,1.08)
        if not low and j<n:
            box('Zinc',63.55,j*r+1.15,11.66,16.6,.06,.06)
    box('Ivory',59,h+.45,0,26.8,.52,23.6)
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
    """v331 对照 t06_art_building_front / t2_g30 / t2_g29 1:1 重建艺术楼与前湖音乐厅"""
    if p['id']=='concert':
        # 实拍 t2_g29 前湖音乐厅：22m 宽 2 层悬挑洁白底板玻璃亭 + 4 根粗方柱（中心留空过 verify-wings 柱间测试）
        # 底层内退玻璃大厅 + 左侧深灰石材实墙
        box('Curtain',0,2.3,-2.6,21.4,4.6,5.4)
        box('Slate',-9.2,5.1,-1.8,3.6,10.2,6.8)
        for j in range(-6,7):
            box('Zinc',j*1.6,2.3,.16,.09,4.6,.14)
        # 4 根粗壮方柱支撑悬挑二层（x=±4.6, ±9.2，中心 x=0 完全通透）
        for x in (-9.2,-4.6,4.6,9.2):
            box('Porcelain',x,2.3,3.35,.84,4.6,.84)
            if not low:
                box('Granite',x,.35,3.35,.94,.7,.94)
        # 标志性二层光滑厚白色悬挑腰带底板（中央 4.8m 宽平整招牌面承载全部 5 字无断层，两侧平滑折角衔接）
        slope=.85/11
        box('Ivory',0,5.02,1.52,4.8,.84,7.6)
        box('Ivory',0,10.32,1.52,4.8,.24,7.6)
        box('Slate',0,10.46,1.52,4.6,.08,7.3)
        for s in (-1,1):
            a=math.atan2(.85,11)*s
            box('Ivory',s*5.5,5.02,1.1,11.2,.84,7.4,rot_y=a)
            # 二层通透反光玻璃幕墙（v333 分格微色差反射 + 室内微暖光）+ 前置纤细竖向窗梃与横档 + 利落薄屋顶封边
            if low:
                box('Glass',s*5.5,7.85,4.15,11.1,4.82,.16,rot_y=a)
            else:
                for j in range(9):
                    u_pan=s*(.61+j*1.22)
                    zf_pan=4.15+(5.5-abs(u_pan))*slope
                    box('Glass',u_pan,7.85,zf_pan,1.15,4.82,.14,rot_y=a)
                    if j in (1,4,7):
                        box('Light',u_pan,9.85,zf_pan-.25,.85,.14,.08,rot_y=a)
            box('Ivory',s*5.5,7.85,4.3,11.1,.11,.14,rot_y=a)
            box('Ivory',s*5.5,10.32,1.1,11.2,.24,7.4,rot_y=a)
            box('Slate',s*5.5,10.46,1.1,11.0,.08,7.1,rot_y=a)
            for j in range(9):
                u=s*(.55+j*1.22)
                zf=4.15+(5.5-abs(u))*slope+.16
                box('Ivory',u,7.85,zf,.09,4.88,.14,rot_y=a)
            box('Curtain',s*10.95,7.85,1.2,.16,4.8,6.2)
        box('Ivory',0,7.85,4.72,.12,4.88,.18)
        for s in range(3):
            box('Granite',0,.14*(3-s)/2,4.4+s*.42,14,.14*(3-s),.44)
    else:
        # 实拍 t06 & t2_g30 艺术楼：无虚假拱顶与突兀蓝盒！
        # 1. 左翼 5 层（21m）：深灰砖石侧面配明快白腰线；南正面左 6.8m 纯白素墙（挂「艺术楼」）+ 右 5.4m 齐平玻璃幕墙
        lh=5*4.2
        ribbon(-13.4,0,12.2,32,5,4.2,'Slate',3.65)
        for j in range(6):
            box('Ivory',-13.4,j*4.2+.16,0,12.6,.36,32.4)
        # 左翼南正面左半纯白素墙（按层分格微色差）+ 右半齐平格栅分格玻璃幕墙
        if low:
            box('Ivory',-16.1,lh/2,15.86,6.8,lh,.58)
            box('Glass',-10.0,lh/2,15.72,5.4,lh-.6,.22)
        else:
            for j in range(5):
                box('Ivory',-16.1,(j+.5)*4.2,15.86,6.8,4.14,.58)
            a_art_l,_=facade(-10.0,15.72,0,1)
            glass_curtain_grid(a_art_l,0,.3,0.0,5.4,lh-.6,bay_w=1.35,bay_h=4.2,mat_key='Glass',mullion_key='Zinc',seed=409,low=False,blinds=True,tilted_vents=True,warm_lights=True,mullions=False)
        for j in range(1,5):
            box('Ivory',-10.0,j*4.2,15.88,5.6,.26,.22)
        for k in range(-2,3):
            box('Zinc',-10.0+k*1.3,lh/2,15.88,.08,lh-.5,.16)
        # 2. 中央 2 层平顶内退门厅（退入 4.5m，白色框架 + 8 跨通高分格玻璃 + 红色 LED 门楣 + 5 级花岗岩宽台阶）
        box('Ivory',0,4.6,-2.5,14.8,9.2,26.8)
        box('Slate',0,9.32,-2.5,14.4,.18,26.4)
        a_art_c,_=facade(0,10.95,0,1)
        glass_curtain_grid(a_art_c,0,.4,0.0,13.6,8.4,bay_w=1.7,bay_h=4.2,mat_key='Glass',mullion_key='Ivory',seed=419,low=low,blinds=True,tilted_vents=False,warm_lights=True,mullions=False)
        for j in range(-4,5):
            box('Ivory',j*1.65,4.6,11.12,.18,8.8,.28)
        box('Ivory',0,9.12,11.18,14.8,.46,.52)
        box('Slate',0,3.85,12.15,12.8,.26,2.3)
        box('Clay',0,4.08,13.32,10.4,.32,.14)
        for s in range(5):
            box('Granite',0,.14*(5-s)/2,12.2+s*.42,14,.14*(5-s),.45)
        # 3. 右翼两级退台（前 3 层 12.6m + 后 5 层 21m，深灰砖石配厚白水平腰线与窄竖窗）
        ribbon(13.4,5.5,12.2,21,3,4.2,'Slate',3.65)
        ribbon(13.4,-8.5,12.2,15,5,4.2,'Slate',3.65)
        for j in range(4):
            box('Ivory',13.4,j*4.2+.18,5.5,12.7,.42,21.5)
        for j in range(4,6):
            box('Ivory',13.4,j*4.2+.18,-8.5,12.7,.42,15.5)

def faculty(p):
    name=p['id']
    w,d,r,n=p.get('w'),p.get('d'),p['rise'],p['floors']
    h=p['height']
    if name=='civil':
        # 两翼之间留空，桥下保持通行
        ribbon(-26,0,21,d,5,r)
        ribbon(26,0,21,d,n,r,'Granite',3.2)
        box('Curtain',0,12,0,32,7.8,7)
        for y in [8,12,16]: box('Ivory',0,y,0,32,.46,8)
        for i in range(-5,6):
            for z in [-3.6,3.6]: box('Porcelain',i*2.91,12,z,.29,8,.36)
        for x in [-12,-6,0,6,12]:
            box('Porcelain',x,12,3.88,.38,8,.45)
        for x in [19,32]:
            for z in [-4,4]: box('Ivory',x,h+2,z,.85,4,.85)
            box('Ivory',x,h+4,0,1,.76,9)
        for z in [-4,4]: box('Ivory',25.5,h+4,z,13,.76,1)
        box('Slate',32,h/2,7.56,3,h,.46)
        for x in [-31,-26,-21]: box('Reveal',x,9.75,7.49,.32,19.5,.31)
        # 实拍 t16 建工楼：连桥门洞下入口台阶与双翼竖向石材壁柱
        for s in range(4):
            box('Granite',0,.14*(4-s)/2,8.4+s*.42,16,.14*(4-s),.45)
        for x in [-35,-17,17,35]:
            box('Porcelain',x,9.5,d/2+.18,.78,19,.56)
    elif name=='rotunda':
        # 贴合描图十六边形，玻璃圆厅退进，前半弧分段遮阳
        cylinder('Granite',0,2,0,15.86,4,16)
        cylinder('Curtain',0,8.35,0,15.35,8.7,24 if low else 48)
        for y in [4.1,8.3,12.65]: cylinder('Ivory',0,y,0,16,.43,24 if low else 48)
        part('Glass').add_cylinder(0,13.08,0,15.45,11.7,1,24 if low else 48)
        for i in range(0,36,2 if low else 1):
            a=i*math.pi/18
            cylinder('Reveal',15.36*math.cos(a),8.26,15.36*math.sin(a),.126,8.5,8)
        for i in range(15):
            box('Ivory',(i-7)*1.8,14.16,6,.41,.52,12)
        for x in [-12.6,12.6]: box('Porcelain',x,13.48,6,.46,1.28,12)
        for j in range(22):
            y=.35+4*j/22
            box('Granite',0,y/2,24.6-j*.45,13,y,.46)
        for x in [-6.4,6.4]:
            line('Zinc',(x,1.41,24.6),(x,5.22,15),.11,.11)
            for j in range(0,22,7 if low else 3): cylinder('Zinc',x,.85+4*j/22,24.6-j*.45,.055,1,8)
    elif name=='science':
        ribbon(-78,0,24,d,10,r,'Porcelain')
        # 理生楼院内长翼：开放式层板、细柱和内退窗墙（T10、街景）。
        ribbon(12,-1.62,156,d-3.24,6,r,'Porcelain',3.2)
        for j in range(7):
            box('Porcelain',12,j*r+.16,7.62,156,.32,3.76)
            if j<6:
                box('Ivory',12,j*r+.6,9.36,156,.58,.22)
                if not low:
                    box('Zinc',12,j*r+1.32,9.36,156,.065,.07)
                    for i in range(97): box('Ash',-65+i*1.6,j*r+1.08,9.36,.05,.54,.05)
        for i in range(25):
            box('Porcelain',-65+i*6.4,11.32,9.04,.46,22.64,.58)
        box('Porcelain',-78,h/2,9.68,24,h,.58)
        for j in range(n):
            for x in (-73.8,-71.55):
                box('Glass',x,j*r+1.97,10.01,1.89,1.48,.13)
                if not low: box('Ivory',x,j*r+1.97,10.1,.065,1.48,.08)
            line('Ivory',(-87,j*r+.34,10.22),(-79,(j+1)*r+.34,10.22),.16,.48)
        for i in range(8): box('Zinc',-87.5+i*1.28,h/2,10.33,.092,h,.1)
        box('Curtain',-83,18.9,10.09,9.4,36.1,.31)
        box('Slate',-76.6,18.9,10.05,3.3,36.1,.4)
        for i in range(10): box('Reveal',-83,i*r+.9,10.32,9.4,.18,.14)
        # 双跑外梯位于西侧院内，首层按实体封闭
        for j in range(10):
            s=1 if j%2==0 else -1
            z=10.54 if s>0 else 12.77
            y=j*r/2+.42
            line('Porcelain',(-52-3.8*s,y,z),(-52+3.8*s,y+r/2,z),2.24,.28)
            line('Ivory',(-52-3.8*s,y+.75,z+1),(-52+3.8*s,y+r/2+.75,z+1),.15,.86)
            box('Porcelain',-52+4.7*s,y+r/2,11.59,1.98,.35,4.64)
            if not low:
                for k in range(12):
                    box('Granite',-52+s*(k-5.5)*7.6/12,y+(k+1)*r/24,z,.64,.18,2.17)
        for x in [-57,-47]: box('Porcelain',x,9.65,13.44,.45,19.3,.45)
        # 实拍 t10 理科·生命大楼：10层主塔顶框与合院广场入口台阶
        box('Ivory',-78,h+.48,0,24.8,.58,d+.9)
        for s in range(4):
            box('Granite',-24,.15*(4-s)/2,d/2+1.2+s*.42,22,.15*(4-s),.46)
    elif name=='laboratory':
        ribbon(0,0,w,d,n,r)
        for y in [h+.6,h+1.1]: box('Ivory',0,y,11.9,w+.75,.35,.82)
        for i in range(-9,10):
            x=i*4.21
            box('Porcelain',x,h/2+.45,12,.38,h+1.2,.76)
            box('Ivory',x,h+.68,0,.44,.48,24.6)
        box('Porcelain',6,11.3,11.5,13,22.6,2.3)
        lobby(facade(6,12.68,0,1)[0],11,21)
        # 实拍 t07 基础实验大楼：宽幅花岗岩入口台阶
        for s in range(5):
            box('Granite',6,.15*(5-s)/2,13.2+s*.44,16,.15*(5-s),.48)
    elif name=='materials':
        # 航拍 199–207 秒，面向东侧路口的门洞连通内院，南翼为独立长廊。
        ribbon(0,0,w,d,n,r,'Porcelain',4.2)
        for x in (-22,-6,10):
            cylinder('Ash',x,h/2,9.68,.46,h,14)
        box('Ivory',0,h+.18,0,w+.8,.45,22)
        for j in range(1,n):
            box('Porcelain',0,j*r+.29,9.18,55,.68,1.64)
        # 正面局部坐标沿 -Z 展开。中心与原连接体 (-256,-632) 一致。
        for side in (-1,1):
            box('Ivory',22,h/2,-23.5+side*10.5,12,h,9)
            box('Porcelain',28.42,h/2,-23.5+side*10.38,1.1,h,1.68)
            box('Curtain',28.3,h/2,-23.5+side*13.23,.38,h,3.52)
            for k in range(3):
                box('Clay',28.66,h/2,-23.5+side*(11.8+k*1.3),.4,h,.38)
            for j in range(1,n):
                box('Ash',28.82,j*r,-23.5+side*13.2,.32,.18,3.63)
        box('Porcelain',22,(h+r)/2,-23.5,12,h-r,19.6)
        for j in range(1,n):
            box('Glass',28.14,j*r+2.33,-23.5,.23,1.82,18.8)
            box('Ivory',28.41,j*r+1.27,-23.5,.92,.21,19.36)
            if not low:
                for k in range(-9,10):
                    box('Ash',28.31,j*r+2.33,-23.5+k,.16,1.9,.062)
                for k in (-8,-6,2,7):
                    box('Ivory',28.54,j*r+1.69,-23.5+k,.57,.7,1.08)
                    box('Slate',28.85,j*r+1.69,-23.5+k,.04,.53,.62)
        box('Clay',28.65,4.94,-23.5,1.36,2.16,22)
        box('Ivory',23,h+.27,-23.5,15.6,.54,30.1)
        for z in (-28.9,-18.1):
            for x in (18,26): box('Porcelain',x,1.95,z,.64,3.9,.64)
    elif name=='environment':
        # 实拍 t12 环境楼：暖陶红竖向百叶立面 + 中央室外大台阶 + 弧形挑檐门厅与镂空屋顶
        ribbon(0,0,w,d,n,r)
        x=w/2-10
        box('Clay',x,9.4,d/2,18,18.7,.53)
        a_env,_=facade(x,d/2+.34,0,1)
        glass_curtain_grid(a_env,0,.5,0.0,11.6,17.65,bay_w=2.4,bay_h=3.6,mat_key='Curtain',mullion_key='Reveal',seed=521,low=low,mullions=False)
        for j in range(1,5): box('Reveal',x,j*r,d/2+.5,12,.17,.16)
        for u in [-6,-2,2,6]: box('Ash',x+u,9.42,d/2+.58,.52,18.3,.3)
        box('Ivory',x,h,d/2+.25,19,.81,2.4)
        for i in range(-8,9):
            box('Clay',i*(w/18),h/2,d/2+.26,.34,h-.4,.56)
        box('Ivory',0,4.8,d/2+2.2,16,.42,4.2)
        for s in range(6):
            box('Granite',0,.18*(6-s)/2,d/2+4.2-s*.42,14,.18*(6-s),.46)
        lobby(facade(0,d/2+.2,0,1)[0],13,8.2)
    else:
        ribbon(0,0,w,d,n,r)
        box('Porcelain',0,h+.55,0,w+.73,.51,d+2.25)
        for i in range(-5,6):
            box('Ivory',i*7.4,h/2,d/2+.14,.48,h+1,.88)
        if name=='mechanical':
            for j in range(3):
                for s in [-1,1]:
                    line('Porcelain',(-5*s,4+j*5,8.23),(5*s,9+j*5,8.23),.28,.39)
            box('Ivory',-12,13.4,7.6,7,26.8,1.48)
            box('Glass',-12,13.4,8.49,4,25,.33)
            for i in [-2,0,2]: cylinder('Reveal',-12+i,27.7,7.65,.17,3.7,8)
            # 实拍 t15 机电楼：右翼陶红立面框与前庭台阶
            box('Clay',18,h/2,d/2+.16,28,h-.6,.32)
            for s in range(4):
                box('Granite',0,.14*(4-s)/2,d/2+1.2+s*.42,15,.14*(4-s),.46)
        elif name=='life':
            for x in [-58,58]:
                a_lf,_=facade(x,9.0,0,1)
                glass_curtain_grid(a_lf,0,.4,0.0,12,h-.8,bay_w=2.4,bay_h=r,mat_key='Curtain',mullion_key='Zinc',seed=541+x,low=low,mullions=True)
        else:
            for j in range(n): box('Ash',0,r*j+.68,d/2-.07,w-.4,.58,.18)
        lobby(facade(0,d/2+.53,0,1)[0],11,7.5)


def humanities(p):
    """人文楼/法学院/公管楼 — 对照 t04_humanities_front.png & bm_sv_renwen_lou.png"""
    name=p['id']
    w,d,n,r=p['w'],p['d'],p['floors'],p['rise']
    h=p['height']
    dark=name in ('humanities-east','humanities-mid')
    skin='Slate' if dark else 'Clay'
    ribbon(0,0,w,d,n,r,skin,3.55)
    # 顶部白色挑檐与设备退台
    box('Ivory',0,h+.32,0,w+.7,.42,d+.7)
    box('Porcelain',0,h+1.35,-d*.15,w*.32,2.1,d*.46)
    if name=='humanities-east':
        # 实拍 t04：左上悬挑深色玻璃幕墙体块 + 右侧二层玻璃连桥体块 + 门厅雨棚
        box('Curtain',-w*.26,h*.72,d/2+.95,w*.26,r*2.4,2.2)
        box('Ivory',-w*.26,h+.18,d/2+.95,w*.27,.36,2.45)
        for j in range(-3,4):
            box('Reveal',-w*.26+j*(w*.26/7),h*.72,d/2+2.08,.09,r*2.4,.14)
        # 东门入口玻璃天桥体块
        box('Curtain',w*.34,r*1.85,d/2+1.2,11.5,r*1.6,2.8)
        for y in [r*1.05,r*2.65]:
            box('Ivory',w*.34,y,d/2+1.2,12.1,.28,3.1)
        for x in [w*.34-4.2,w*.34+4.2]:
            cylinder('Porcelain',x,r*.52,d/2+2.2,.32,r*1.05)
    else:
        # 竖向蓝灰玻璃楼梯间采光带 + 入口退进门厅（v334 16阶分格玻璃）
        a_hum,_=facade(-w*.28,d/2+.18,0,1)
        glass_curtain_grid(a_hum,0,.3,0.0,4.6,h-.6,bay_w=2.3,bay_h=r,mat_key='Curtain',mullion_key='Zinc',seed=607,low=low,mullions=False)
        for j in range(1,n):
            box('Ivory',-w*.28,j*r,d/2+.42,4.9,.18,.22)
    lobby(facade(0,d/2+.12,0,1)[0],min(14,w*.26),min(8.2,r*2.15))

def waijing(p):
    """外经楼/经管/旅游/新闻/图书馆西翼南附楼 — 对照 t05_waijing_front.png & bm_sv_waiyu_lou.png"""
    name=p['id']
    w,d,n,r=p['w'],p['d'],p['floors'],p['rise']
    h=p['height']
    skin='Clay' if name=='lib-west-wing' else 'Porcelain'
    ribbon(0,0,w,d,n,r,skin,3.5)
    # 连续水平白色挑檐
    box('Ivory',0,h+.28,0,w+.85,.46,d+.85)
    if name in ('waijing-south','econ-mgmt','tourism-college'):
        # 实拍 t05：三跨内凹柱廊门厅 + 宽台阶 + 屋顶线脚
        pw=min(18.5,w*.36)
        box('Curtain',0,r*1.15,d/2-.35,pw,r*2.25,.35)
        box('Ivory',0,r*2.32,d/2+.45,pw+2.2,.44,1.95)
        for i in range(4):
            cx=-pw/2+i*(pw/3)
            box('Porcelain',cx,r*1.15,d/2+.95,.72,r*2.25,.72)
            if not low:
                box('Granite',cx,.42,d/2+.95,.88,.84,.88)
        for s in range(4):
            box('Granite',0,.14*(s+1)/2,d/2+2.6-s*.42,pw+2.6,.14*(s+1),.45)
        lobby(facade(0,d/2-.1,0,1)[0],pw-2.4,r*1.9)
    elif name=='lib-west-wing':
        # 紧邻图书馆西侧 57m 长楼，东向面向图书馆主轴设双段玻璃采光井与入口柱廊
        for z in (-14,14):
            box('Curtain',w/2+.12,h/2,z,.38,h-.8,7.2)
            for j in range(1,n):
                box('Ivory',w/2+.35,j*r,z,.24,.22,7.5)
        lobby(facade(w/2+.1,0,1,0)[0],12,7.6)
    elif name=='lib-south-annex':
        # 图书馆南阅览附楼：大面积通透蓝灰玻璃幕墙（v334 16阶分格反光）+ 竖向石材遮阳肋
        a_lsa,_=facade(0,d/2+.06,0,1)
        glass_curtain_grid(a_lsa,0,.6,0.0,w-3.2,h-1.2,bay_w=2.8,bay_h=r,mat_key='Curtain',mullion_key='Zinc',seed=631,low=low,mullions=False)
        for i in range(-5,6):
            box('Porcelain',i*(w-4)/10,h/2,d/2+.35,.42,h-.4,.68)
        lobby(facade(0,d/2+.2,0,1)[0],11,7.4)
    else:
        # 新闻与传播学院楼：玻璃楼梯间竖带 + 挑檐雨棚
        box('Curtain',w*.28,h/2,d/2+.15,5.2,h-.6,.38)
        lobby(facade(0,d/2+.15,0,1)[0],10.5,7.4)

def east_lab(p):
    # 保留其余东区工科、体育楼生成入口。
    w,d,n,r=p['w'],p['d'],p['floors'],p['rise']
    h=p['height']
    skin='Porcelain'
    accent='Slate'
    ribbon(0,0,w,d,n,r,skin,3.6)
    # 中央通高玻璃中庭（v334 16阶分格玻璃）+ 双侧竖向遮阳翼
    a_el,_=facade(0,d/2+.22,0,1)
    glass_curtain_grid(a_el,0,.4,0.0,16.5,h-.8,bay_w=2.75,bay_h=r,mat_key='Curtain',mullion_key='Zinc',seed=653,low=low,mullions=False)
    for s in (-1,1):
        box(accent,s*9.4,h/2,d/2+.48,2.2,h+.5,1.1)
    for j in range(1,n):
        box('Ivory',0,j*r,d/2+.54,17.2,.24,.32)
    # 屋顶设备间与遮阳格架
    box('Ivory',0,h+.35,0,w+.8,.5,d+.8)
    box('Porcelain',0,h+1.6,-d*.18,w*.42,2.6,d*.38)
    if not low:
        for i in range(-6,7):
            box('Reveal',i*2.6,h+1.25,d/2-.8,.18,1.5,.28)
    lobby(facade(0,d/2+.3,0,1)[0],15,8.4)

def solar_roof(x,z,y,width,depth,rows):
    # 正射图仅能证实屋顶形状与采光、光伏带，立面开间为估计。
    box('Slate',x,y,z,width,.21,depth)
    for j in range(rows):
        v=z+(j+.5-rows/2)*depth/rows
        box('Curtain',x,y+.16,v,width-.4,.11,depth/rows-.32)
    if not low:
        for i in range(1,int(width/2)):
            box('Zinc',x-width/2+i*2,y+.24,z,.045,.06,depth)

def solar_north(p):
    h=p['height']
    ribbon(0,7,66,27,7,p['rise'],'Granite',4.8)
    ribbon(-5,-13.5,54,14,6,p['rise'],'Ivory',3.3)
    solar_roof(-1,8,h+.46,61,18,7)
    for x in (-20,3,19):
        box('Ivory',x,h-2.8,-13,7,1.6,11)
    for x in (-30,30):
        box('Ash',x,h/2,20.25,3,h,.74)

def solar_middle(p):
    h=p['height']
    ribbon(0,4,66,33,7,p['rise'],'Porcelain',3.85)
    for x in (-21,17):
        box('Granite',x,h/2,-16.5,15,h,8)
        for j in range(7): box('Glass',x,j*p['rise']+2,-20.55,11,2,.13)
    solar_roof(1,8.8,h+.46,58,16,6)
    for i in range(4): box('Zinc',-4,h+.62,-10+i*2.5,33,.95,1.42)
    box('Ivory',0,4.4,21.65,26,.4,3.8)

def solar_south(p):
    h=p['height']
    ribbon(-4,0,58,41,7,p['rise'],'Ash',4.25)
    ribbon(29,-3,8,31,6,p['rise'],'Porcelain',3.1)
    solar_roof(-4,8,h+.45,56,19,8)
    box('Ivory',-8,h+.8,-13,40,1.1,9)
    for i in range(5): box('Slate',-24+8*i,h+1.58,-13,5,.62,5.3)
    for j in range(7): box('Ivory',-4,j*p['rise']+.26,20.52,58,.46,1.48)

def med_south(p):
    """前湖南院医学部 — 对照 t22_lab4_front.png & bm_sv_south_medical_zhuanhua.png"""
    name=p['id']
    w,d,n,r=p['w'],p['d'],p['floors'],p['rise']
    h=p['height']
    if name=='med-teaching-1':
        # 实拍 t22 第四实验大楼：对称 6 层主楼 + 双侧 7 层端塔 + 前凸 3 层半圆白柱玻璃圆厅 + 弧形大台阶
        ribbon(0,0,w-14,d-4,n,r,'Porcelain',3.5)
        for s in (-1,1):
            tx=s*(w/2-6.5)
            ribbon(tx,1.5,13,d-1,n+1,r,'Granite',3.2)
            box('Ivory',tx,(n+1)*r+.35,1.5,13.8,.55,d-.2)
            box('Curtain',tx,(n+1)*r*.52,d/2+1.2,5.6,(n+1)*r*.75,.32)
        # 前凸 3 层半圆白柱玻璃圆厅
        rh=r*3.15
        cylinder('Curtain',0,rh/2,d/2-1.5,11.6,rh,24 if low else 36)
        for y in [r,r*2,rh]:
            cylinder('Ivory',0,y,d/2-1.5,12.3,.42,24 if low else 36)
        for i in range(-5,6):
            a=i*math.pi/10
            cylinder('Porcelain',12.05*math.sin(a),rh/2,d/2-1.5+12.05*math.cos(a),.38,rh,10)
        # 弧形广场大台阶
        for j in range(6):
            cylinder('Granite',0,.18*(j+1)/2,d/2-1.5,14.8-j*.45,.18*(j+1),24)
        lobby(facade(0,d/2+9.8,0,1)[0],11,7.8)
    else:
        # 基础医学实验楼/转化医学/玛丽女王：6 层米白+陶红科研翼 + 中央 16 阶分格玻璃中庭 + 柱廊雨棚
        ribbon(0,0,w,d,n,r,'Porcelain',3.5)
        box('Clay',0,h/2,d/2+.18,18,h+.4,.48)
        a_med,_=facade(0,d/2+.42,0,1)
        glass_curtain_grid(a_med,0,.4,0.0,14.5,h-.8,bay_w=2.4,bay_h=r,mat_key='Curtain',mullion_key='Zinc',seed=701,low=low,mullions=False)
        for i in range(-4,5):
            box('Ivory',i*1.8,h/2,d/2+.58,.24,h-.6,.28)
        box('Ivory',0,h+.32,0,w+.8,.48,d+.8)
        lobby(facade(0,d/2+.45,0,1)[0],13.5,8.2)


def grad_and_labs(p):
    """研究生院 & 西区实验楼群 — 对照 t08_grad_school_front.png & t07_basic_lab_front.png"""
    name=p['id']
    w,d,n,r=p['w'],p['d'],p['floors'],p['rise']
    h=p['height']
    if name=='grad-school':
        # 实拍 t08：4 层米白主体 + 陶红竖向柱垛点缀 + 通宽平顶柱廊门厅
        ribbon(0,0,w,d,n,r,'Porcelain',3.6)
        for i in range(-4,5):
            box('Clay',i*(w*.11),h/2,d/2+.16,.85,h,.42)
        # 前置平顶柱廊雨棚（porte-cochere）
        pw=min(28,w*.48)
        box('Ivory',0,r*1.25,d/2+2.4,pw,.48,4.6)
        for i in range(6):
            cx=-pw/2+1.2+i*(pw-2.4)/5
            box('Porcelain',cx,r*.62,d/2+4.2,.62,r*1.24,.62)
        box('Curtain',-w*.28,h/2,d/2+.18,4.8,h-.5,.36)
        lobby(facade(0,d/2+.1,0,1)[0],14,7.6)
    else:
        # 西区基础实验延伸楼群：白色网格式实验室 + 顶部通长白色镂空花架
        ribbon(0,0,w,d,n,r,'Porcelain',3.55)
        box('Ivory',0,h+.72,0,w+1.2,.36,d+1.4)
        for i in range(-7,8):
            x=i*(w/14)
            box('Ivory',x,h+.72,0,.32,.42,d+1.6)
            if not low:
                box('Porcelain',x,h/2+.35,d/2+.22,.34,h+.8,.54)
        lobby(facade(0,d/2+.18,0,1)[0],12,7.6)

def dorm_block(p):
    """修贤/天健/康健/南院 6 层学生公寓 — 对照 ncu360_xiuxian_dorm.png & bm_sv_tianjian_dorms.png"""
    w,d,n,r=p['w'],p['d'],p['floors'],p['rise']
    h=p['height']
    # 主体退进做真实内凹阳台深槽
    box('Porcelain',0,h/2-.2,0,w-.9,h+.4,d-2.2)
    box('Slate',0,h+.08,0,w-.6,.16,d-.8)
    box('Ivory',0,h+.32,0,w+.5,.38,d+.5)
    # 屋顶楼梯间设备房与太阳能集热架
    for sx in (-w*.26,w*.26):
        box('Porcelain',sx,h+1.55,0,5.2,2.8,4.4)
        box('Ivory',sx,h+3.02,0,5.7,.24,4.9)
    if not low:
        for i in range(-3,4):
            box('Slate',i*(w*.11),h+.95,0,4.2,.12,2.2,rot_x=.38)
    # 前后双侧真实 3D 网格阳台 + 陶红/米白竖墙垛 + 深色护栏 + 空调外机
    bays=max(4,round((w-2.4)/3.85))
    step=(w-2.4)/bays
    for side in (-1,1):
        z0=side*(d/2-.95)
        a,pane=facade(0,z0,0,side)
        a('Granite',0,.45,.65,w,.9,1.3)
        for j in range(n):
            y=j*r
            # 阳台挑板
            a('Ivory',0,y+.14,.55,w-.2,.24,1.35)
            # 内凹阳台护栏（深灰金属框）
            a('Slate',0,y+.78,1.12,w-1.4,.92,.09)
            if low:
                a('Glass',0,y+r*.54,-.02,w-2.2,r*.66,.06)
            else:
                for i in range(bays):
                    u=-(w-2.4)/2+i*step
                    pane(u,y+.72,step-.28,r-1.18,i*5+j*13+side*3)
                    ribbon_blinds(a,u,y+.72,step-.28,r-1.18,seed=i*23+j*11+side*7)
                    # 每户阳台右侧配白色空调外机
                    if j>0 and (i+j)%2==0:
                        a('Porcelain',u+step*.78,y+1.18,.88,.76,.56,.34)
                        a('Slate',u+step*.78,y+1.18,1.06,.42,.42,.04)
        # 竖向陶红/米白分户隔墙垛（按层分段以便获得 8 阶微色差）
        for i in range(bays+1):
            u=-(w-2.4)/2+i*step
            k='Clay' if i%4==0 else 'Porcelain'
            pw_d=.42 if i%4==0 else .22
            if low:
                a(k,u,h/2,.55,pw_d,h,1.38)
            else:
                for j in range(n):
                    a(k,u,(j+.5)*r,.55,pw_d,r-.04,1.38)
    # 两侧山墙
    for s in (-1,1):
        box('Clay',s*(w/2-.35),h/2,0,.7,h,d-.6)
    # 底层单元入口雨棚
    for ex in (-w*.26,w*.26):
        box('Slate',ex,3.3,d/2+.85,4.8,.22,1.8)
        box('Curtain',ex,1.65,d/2-.1,4.2,3.1,.25)

def civic_and_service(p):
    """学生食堂、商业街（香樟里）、校医院、主教学楼东翼"""
    name=p['id']
    w,d,n,r=p['w'],p['d'],p['floors'],p['rise']
    h=p['height']
    if name=='teaching-east':
        ribbon(0,0,w,d,n,r,'Clay',3.5)
        box('Ivory',0,h+.32,0,w+.8,.44,d+.8)
        lobby(facade(0,d/2+.15,0,1)[0],10.5,7.2)
    elif name=='campus-hospital':
        # 实拍 bm_sv_hospital.png：白/青蓝诊所主楼 + 红色医疗入口挑檐
        ribbon(0,0,w,d,n,r,'Porcelain',3.6)
        box('Curtain',0,h/2,d/2+.15,16,h-.6,.35)
        box('Clay',0,4.1,d/2+1.6,18,.68,3.2)
        for sx in (-7.8,7.8):
            cylinder('Porcelain',sx,2.05,d/2+2.8,.32,4.1)
        box('Ivory',0,h+.3,0,w+.7,.45,d+.7)
        lobby(facade(0,d/2+.22,0,1)[0],13,7.2)
    else:
        # 学生食堂 & 香樟里商业街：大跨 16 阶分格落地玻璃 + 暖陶红檐带 + 入口宽雨棚与台阶
        ribbon(0,0,w,d,n,r,'Porcelain',4.0)
        a_civ,_=facade(0,d/2+.12,0,1)
        glass_curtain_grid(a_civ,0,.1,0.0,w-4.5,r*2.0,bay_w=3.2,bay_h=r,mat_key='Curtain',mullion_key='Zinc',seed=757,low=low,mullions=True)
        box('Clay',0,h-.45,d/2+.35,w+.6,1.15,.65)
        box('Ivory',0,h+.28,0,w+1.1,.46,d+1.1)
        box('Slate',0,4.3,d/2+1.8,min(26,w*.55),.32,3.6)
        for s in range(3):
            box('Granite',0,.14*(s+1)/2,d/2+3.1-s*.42,min(24,w*.5),.14*(s+1),.45)
        lobby(facade(0,d/2+.22,0,1)[0],min(16,w*.35),7.6)


if __name__=='__main__':
    selected=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
    for p in plan['blocks']:
        if not p.get('wing') or selected and p['id'] not in selected: continue
        pid=p['id']
        if pid in ('humanities-east','humanities-mid','law-building','pubadmin-building'): fn=humanities
        elif pid in ('lib-west-wing','lib-south-annex','waijing-south','journalism','econ-mgmt','tourism-college'): fn=waijing
        elif pid in ('east-materials','east-food','east-chem'): fn={'east-materials':solar_north,'east-food':solar_middle,'east-chem':solar_south}[pid]
        elif pid.startswith('east-'): fn=east_lab
        elif pid.startswith('med-dorm'): fn=dorm_block
        elif pid.startswith('med-'): fn=med_south
        elif pid.startswith('dorm-'): fn=dorm_block
        elif pid.startswith('sci-wing-') or pid in ('grad-school','lab-west-1','lab-west-2','lab-west-3'): fn=grad_and_labs
        elif pid in ('west-corridor-wing','west-gate-wing'): fn=waijing
        elif pid in ('central-hall-w','central-hall-e','teaching-east','campus-hospital','commercial-mall','canteen-west-main','canteen-west-annex'): fn=civic_and_service
        elif pid=='software': fn=lambda q:(faculty(q),box('Ivory',0,q['height']+.95,0,q['w']+1.8,.32,q['d']+2.4))
        elif pid=='civil-west': fn=lambda q:(ribbon(0,0,q['w'],q['d'],q['floors'],q['rise'],'Granite',3.4),box('Ivory',0,q['height']+.32,0,q['w']+.6,.44,q['d']+.6),lobby(facade(0,q['d']/2+.15,0,1)[0],11,7.4))
        else: fn={'office':office,'pool':pool,'zhihua':tech,'arts':arts,'concert':arts}.get(pid.split('-')[0],faculty)
        for low in (True,False):
            def _build_wing():
                fn(p)
                if pid in SIGN_3D_SPEC:
                    txt,sx,sy,sz,syaw,ssize,svert,smat,sstyle=SIGN_3D_SPEC[pid]
                    ry,rz,add_plaque,pdepth=_resolve_sign_coords(p,sy,sz)
                    if add_plaque:
                        # Solid architectural signboard parapet backing (on BOTH full & LOD so bounds match identically!)
                        pw=min(p['w']-1.2, len(txt)*ssize*1.12 + 2.0)
                        ph=ssize*1.52
                        box('Ivory',sx,ry,rz-pdepth*.5,pw,ph,pdepth)
                        box('Slate',sx,ry+ph*.5+.04,rz-pdepth*.5,pw+.16,.09,pdepth+.10)
                    if not low:
                        add_3d_sign(part,txt,sx,ry,rz,yaw=syaw,size=ssize,vertical=svert,material_key=smat,depth=0.11,bevel=0.005,style=sstyle)
            export(p['id']+('.lod' if low else ''),_build_wing,low,bevel=False)
