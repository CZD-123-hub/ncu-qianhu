"""前湖核心地标。Blender 4.2 后台执行，局部米制 Y 朝上。"""
import os, sys, json, subprocess, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib_arch import MeshBucket, make_pbr_material, reset_scene, bake_ao_and_export, RAW_OUT_DIR, bpy, t2b
from core_palette import palette
from build_gym import roof_y
from facadekit_ncu import finish_architectural_colors

palette['Pearl']=((.711,.687,.633),.61,.065)
palette['Room']=palette['Glass']
plan=json.loads(subprocess.check_output(['node',os.path.join(os.path.dirname(__file__),'core-plan.mjs')]))

def part(key):
    if key not in parts:
        rgb,rough,metal=palette[key]
        material=make_pbr_material(key,(*rgb,1),rough,metal,bake_ao=key not in ('Glass','Curtain','Light','Room'),
            emissive_color=(*rgb,1) if key=='Light' else None,emissive_strength=.48 if key=='Light' else 0)
        parts[key]=MeshBucket(key,material)
    return parts[key]

def box(key,*dims,**kw):
    part(key).add_box(*dims,**kw)

def line(key,a,b,w,h):
    part(key).add_beam(a,b,w,h)

def cylinder(k,x,y,z,r,h,n=16):
    part(k).add_cylinder(x,y,z,r,r,h,n)

def envelope(p,low):
    name=p['id']
    h,n,dh=p['height'],p['floors'],p['rise']
    info=name=='information'
    school=name=='teaching-north'
    base=name.endswith('-base')
    if name=='exchange-hall':
        # 04:19 圆厅后退的落地窗、外圈柱列、层叠屋面
        cylinder('Glass',0,2,0,9.8,4,48)
        cylinder('Porcelain',0,6.5,0,11.34,5,56)
        for y,r in [(3.98,11.45),(8.93,11.48),(9.61,11.42)]:
            cylinder('Slate',0,y,0,r,.16,64)
        cylinder('Glass',0,9.29,0,11.12,.56,64)
        part('Ivory').add_cylinder(0,9.81,0,11.43,9.9,.32,64)
        for i in range(24):
            a=i*math.pi/12
            cylinder('Ivory',10.84*math.cos(a),2,10.84*math.sin(a),.31,4)
            if not low:
                box('Zinc',11.18*math.cos(a),9.28,11.18*math.sin(a),.16,.7,.16)
        return
    if 'poly' in p:
        pts=p['poly']
    else:
        x,z=p['w']/2,p['d']/2
        pts=[[-x,-z],[x,-z],[x,z],[-x,z]]
    if sum(a*d-b*c for (a,b),(c,d) in zip(pts,pts[1:]+pts[:1]))<0:
        pts=pts[::-1]
    roof=part('Slate')
    roof.bm.faces.new([roof.bm.verts.new(t2b(x,h,z)) for x,z in reversed(pts)])
    for edge,((x,z),(xx,zz)) in enumerate(zip(pts,pts[1:]+pts[:1])):
        length=math.hypot(xx-x,zz-z)
        dx,dz=(xx-x)/length,(zz-z)/length
        def panel(key,u,y,inset,w,t,d):
            box(key,x+dx*u-dz*inset,y,z+dz*u+dx*inset,w,t,d,rot_y=-math.atan2(dz,dx))
        mid=length/2
        # 扇形塔楼按轮廓逐段建阳台，玻璃退至栏杆后，端墙区分设备带
        short=not (info or school) and edge in (len(pts)//2-1,len(pts)-1) and not base
        skin='Clay' if school else ('Slate' if short or base else 'Porcelain')
        setback=.54 if school or base else (1.65 if info and edge==1 else .93)
        panel('Glass',mid,h/2,setback,length+.26,h,.18)
        panel(skin,mid,h+.24,.18,length+.14,.49,.48)
        panel('Zinc',mid,h+.53,.18,length+.22,.09,.55)
        count=max(1,round(length/(4.55 if school else 3.65)))
        bay=length/count
        for j in range(count+1):
            u=j*bay
            width=.54 if info else (.75 if school else .28)
            panel(skin,u,h/2,setback/2,width,h,setback+.02)
            if not low and j<count:
                panel('Zinc',u+bay*.5,h/2,setback-.125,.09,h,.12)
        for f in range(n):
            y=f*dh
            # 与 roomFronts.js 的 8×8 日夜窗景图集对应。四边形朝外，给密封条留边。
            for j in range(count):
                idx=(32 if school or info else 48)+((j*31+f*13+edge*7+j*f*3)%16)
                pane=part('Room')
                vtx=[]
                for a,b in ((1,0),(0,0),(0,1),(1,1)):
                    u=(j+a)*bay
                    depth=setback-.103
                    vtx.append(pane.bm.verts.new(t2b(x+dx*u-dz*depth,y+dh*b,z+dz*u+dx*depth)))
                face=pane.bm.faces.new(vtx)
                for loop,(u,v) in zip(face.loops,((0,0),(1,0),(1,1),(0,1))):
                    loop[pane.uv_layer].uv=((idx%8*96+2+92*u)/768,((7-idx//8)*64+2+60*v)/512)
            if not (school or info or base):
                panel('Zinc',mid,y+dh-.19,.28,length,.092,.68)
            if info and edge==1 and f>0:
                panel('Porcelain',mid,y+.32,.17,length,.21,.68)
            panel(skin,mid,y+.28,.41,length+.055,.56,.84)
            if school or info or short or base:
                panel('Clay' if info and edge==1 else skin,mid,y+.84,setback-.18,length,.68,.21)
                panel('Ivory',mid,y+dh-.21,.35,length,.27,.78)
            else:
                panel('Bronze',mid,y+1.31,.055,length,.075,.11)
                panel('Slate',mid,y+.9,.135,length,.52,.085)
            if not low:
                panel('Zinc',mid,y+dh-.78,setback-.124,length,.069,.094)
                if not (base or short or school or info):
                    for j in range(count):
                        for k in (.28,.72):
                            panel('Zinc',(j+k)*bay,y+.96,.056,.043,.82,.062)
        if not (base or school or short):
            panel('Ivory',mid,h+1.35,-.39,length+.22,.21,.26)
            for j in range(count*2+1):
                panel('Porcelain',j*bay/2,h+1.35,.68,.13,.2,2.3)
                if j%2==0:panel('Porcelain',j*bay/2,h+.8,.28,.18,1.11,.25)
        if (info and edge==1) or (school and edge==0):
            # 门框与玻璃在墙体轮廓内，雨棚高于步行净空。
            panel('Slate',mid,2.08,.048,6.98,3.66,.17)
            panel('Curtain',mid,1.92,-.063,6.63,3.08,.059)
            for j in range(-3,4):
                panel('Zinc',mid+1.08*j,1.91,-.122,.069,3.15,.083)
            panel('Ivory',mid,3.82,-.946,8.58,.274,2.54)
            for j in (-3,-1,1,3):
                panel('Light',mid+j,3.667,-1.54,.95,.048,.14)
        if info and edge==1:
            # 参考用户演示片 00:50，白塔柱、蓝玻璃及挑出顶架
            for sign in (-1,1):
                u=mid+sign*15.4
                panel('Ivory',u,h/2+.63,.26,3.25,h+1.26,.86)
                panel('Curtain',u+sign*2.95,h/2+.54,.22,2.64,h+1.08,.65)
                for j in range(1,12):
                    panel('Zinc',u+sign*2.95,j*2,-.126,2.6,.068,.08)
                # 信工楼两侧白色实墙嵌入橙色窗间墙，蓝色竖窗朝向内院。
                panel('Porcelain',u,h/2,-.22,12.9,h,.53)
                panel('Curtain',mid+sign*10.1,h/2,-.53,1.45,h,.18)
                for j in range(6):
                    for k in (-1,1):
                        a=u+sign*(-1.62+k*1.04)
                        panel('Clay',a,j*dh+.89,-.55,1.94,1.72,.16)
                        panel('Glass',a,j*dh+2.66,-.56,1.94,1.73,.16)
                    panel('Reveal',u+sign*3.16,j*dh+1.82,-.52,1.42,2.9,.15)
                    panel('Ivory',mid,(j+1)*dh,-.8,18.1,.38,2.1)
                    if j and not low:
                        for y in (.48,.97):
                            panel('Zinc',mid,j*dh+y,-1.61,18,.058,.06)
                for t in (3.1,8.8):
                    panel('Ivory',mid+sign*t,h/2,-1.56,.46,h,.48)
            for j in range(-16,17):
                panel('Ivory',mid+j*1.42,h+1.58,-1.37,.22,.41,6.42)
            panel('Clay',mid,h+1.59,-4.54,46,.52,.26)
            panel('Blue',mid,4.58,.03,10.2,1.39,.58)
            panel('Ivory',mid,5.38,0,10.54,.21,1.58)
            panel('Brass',mid,4.02,-.286,10.12,.053,.076)

def accents(name):
    if name in ('arcade','gate-verge','gate-island'):
        from gate_finish import finish
        finish(name,plan,box,part,cylinder,compact=False)
        return
    if name=='portal':
        # wiki_0 正面两列、六层大板。侧面和背面参照正面推定。
        r=plan['gateRadius']
        joint=.016
        for sign in (-1,1):
            x=sign*12.9
            for face in (-1,1):
                z=-r+face*1.456
                # 退缝底色与外层分开，保持柱脚、碰撞和净宽。
                box('Reveal',x,5.56,-r+face*1.426,4.56,9.75,.014)
                for row in range(6):
                    y=.69+(row+.5)*1.62
                    for col in (-1,1):
                        stone='Porcelain' if (row+col*sign)%4 else 'Pearl'
                        box(stone,x+col*1.145,y,z,2.29-joint,1.62-joint,.052)
                # 柱头凹槽两侧包边。原正面凸石保留，背面以薄板收口。
                for edge in (-1,1):
                    box('Porcelain',x+edge*1.44,12.22,z+face*(.12 if face>0 else 0),1.61,3.19,.053)
                box('Reveal',x,13.84,z,4.55,.032,.08)
                # 下梁、檐口和题字槽的边框避开原铜字和背面校训。
                # 深色衬板遮住旧梁的亮色贴图，远处采到板缝时仍保持阴影。
                box('Reveal',sign*7.76,14.89,-r+face*1.535,15.52,2.12,.017)
                box('Reveal',sign*5.3,10.94,-r+face*1.513,10.6,.818,.018)
                for i in range(5):
                    u=sign*(i+.5)*2.12
                    box('Porcelain',u,10.94,-r+face*1.522,2.12-joint,.818,.062)
                    box('Reveal',u,11.358,-r+face*1.237,2.12-joint,.028,.50)
                    box('Granite',u,13.82,-r+face*1.224,2.12-joint,.04,.47)
                for i in range(8):
                    for row in range(2):
                        box('Pearl' if (i+row)%5==0 else 'Porcelain',
                            sign*(i+.5)*1.94,14.36+row*1.06,-r+face*1.548,
                            1.94-joint,1.06-joint,.062)
                box('Reveal',sign*7.75,15.981,-r+face*1.615,15.49,.034,.22)
                sx=x+face*2.326
                box('Reveal',sx-face*.024,5.56,-r,.014,9.75,2.81)
                for row in range(6):
                    for col in (-1,1):
                        box('Porcelain',sx,.69+(row+.5)*1.62,-r+col*.708,.054,1.62-joint,1.416-joint)
            box('Reveal',sign*5.3,10.387,-r,10.6,.018,2.86)
            for j in range(5):
                box('Granite',sign*(j+.5)*2.12,10.39,-r,2.12-joint,.055,2.87)
        for j in range(-15,16):
            box('Ivory',j,16.32,-r,.986,.086,3.55)
        # 旗杆鼓座压边
        for y,radius in ((.406,3.55),(.655,3.13),(1.086,1.73)):
            cylinder('Bronze',0,y,-r-20,radius,.038,64)
    if name=='checkpoint':
        z=plan['guard']
        for s in (-1,1):
            for x,w,d in [(s*8,5.8,5),(s*23,4.3,7)]:
                for edge in (-1,1):
                    side=z+edge*(d/2+.044)
                    for j in range(5):
                        box('Slate',x,2.52+j*.05,side,w-.31,.022,.095)
                    for dx in (-.33,0,.33):
                        box('Zinc',x+dx*w,1.912,side,.054,1.26,.065)
                    box('Porcelain',x,.477,side,w,.08,.104)
                for k in range(7):
                    box('Zinc',x,3.272,z+(k-3)*.22,w*.72,.076,.146)
            # 识别摄像头、遮光罩、减速带反光片与排水篦
            x=s*19.7
            box('Glass',x,1.68,z+5.5,.21,.188,.042)
            box('Zinc',x,1.87,z+5.42,.369,.052,.41)
            for i in range(8):
                box('Amber',s*17+(i-3.5)*.53,.278,z+7.15,.268,.016,.347)
            for i in range(18):
                box('Slate',s*17+(i-8.5)*.242,.226,z+8.12,.19,.024,.184)
        for j in range(-10,11):
            box('Slate',j*1.2,3.625,z,.089,.079,8.21)
            if j%3==0:box('Light',j*1.2,3.572,z,.131,.043,2.88)
    if name=='court':
        for s in (-1,1):
            for i in range(28):
                box('Porcelain',s*10,.493,i-13.5,.621,.034,.977)
                box('Slate',s*10.329,.36,i-13.5,.037,.112,.961)
            for i in range(19):
                box('Porcelain',i-9,.493,s*14,.978,.034,.626)
            for j in range(8):
                box('Brass',s*3.008,1.12,j*.72-2.52,.028,1.17,.039)
                box('Brass',j*.72-2.52,1.12,s*3.008,.039,1.17,.028)
            for j in range(-3,4):
                box('Light',s*9.67,.445,j*4,.079,.069,.462)
    if name=='motto':
        for (a,y),(b,v) in zip(plan['wallProfile'],plan['wallProfile'][1:]):
            n=math.ceil((b-a)/1.3)
            for i in range(n):
                k=(b-a)/n
                x=a+k*(i+.5)
                h=y+(v-y)*(i+.5)/n
                box('Wine',x,h+.082,0,math.hypot(k,(v-y)/n)-.013,.109,1.103,rot_z=math.atan2(v-y,b-a))
                box('Wine',x,.196,.521,k-.012,.293,.138)
                box('Slate',x,.085,-.516,k-.015,.144,.109)
        for s in (-1,1):
            for j in range(5):
                x=s*(4.21+2.68*j)
                box('Zinc',x,.419,.618,.53,.112,.172)
                box('Light',x,.483,.618,.43,.032,.103)
    if name=='waterfront':
        heights=plan['bridge']
        for s in (-1,1):
            z=s*2.05
            for i in range(0,33,2):
                x=i-16
                for y,d in ((.193,.34),(.975,.30),(1.066,.32)):
                    box('Porcelain',x-28.5,heights[i]+y,z,d,.082,d)
                if i==32:continue
                for j in range(3):
                    y=heights[i]+(heights[i+2]-heights[i])*(j+1)*.25
                    box('Ivory',x-28.5+(j+1)*.5,y+.54,z,.087,.56,.192)
                for y in (.272,.811):
                    line('Ivory',(x-28.5,heights[i]+y,z),(x-26.5,heights[i+2]+y,z),.2,.055)
            for i in range(11):
                x=-11.5+2.3*i
                box('Zinc',x,.555,s*5.75,.239,.137,.238)
                box('Bronze',x,1.363,s*5.75,.188,.045,.186)
            for i in range(12):
                box('Ash',-11+i*2,.246,s*6.009,1.977,.397,.066)
        for x in range(-11,12):
            box('Slate',x,.483,0,.016,.009,11.42)
    if name=='teaching':
        for s in (-1,1):
            for j in range(5 if s<0 else 0):
                y=.26+j*3.72
                for i in range(5):
                    x=s*(11.4+(i+.5)*4.64)
                    box('Ivory',x,y+3.31,-1.687,4.08,.102,.686)
                    for k in (-1,1):
                        line('Zinc',(x+k*1.64,y+3.36,-1.42),(x+k*1.64,y+3.63,-1.85),.04,.052)
            for j in range(16):
                box('Zinc',s*2.151,5.16,-30+j*.93,.05,.95,.066)
        for i in range(18):
            box('Porcelain',(i-8.5)*.613,4.137,-1.86,.576,.074,2.604)
    if name=='library-trim':
        for s in (-1,1):
            for i in range(13):
                box('Zinc',s*5.835,1.89+i*.298,15.57,.194,.026,.32)
            for j in range(7):
                box('Bronze',s*(1.32+j*1.086),6.31,24.265,.135,.14,.125)
        for i in range(32):
            box('Slate',i*.79-12.245,9.716,23.596,.758,.12,.144)
        for x in (-9.5,-4.2,4.2,9.5):
            for h in (1.83,9.655):
                box('Porcelain',x,h,22.4,1.47,.094,1.47)
    if name=='arena':
        for s in (-1,1):
            for j in range(15):
                y=.34+(j+1)*.18
                z=36.6+(15-j)*.48
                box('Slate',s*9.2,y+.005,z-.074,15.49,.012,.067)
                for k in range(-3,4):
                    box('Granite',s*9.2+k*2,y-.081,z+.024,.017,.166,.015)
        for j in range(-11,12):
            x=j*44.6/12
            for k in range(34):
                a,b=(77.6*i/34-38.8 for i in (k,k+1))
                line('Porcelain',(x,roof_y(x,a)+.038,a),(x,roof_y(x,b)+.038,b),.115,.1)
    if name=='grandstand':
        for i in range(-9,10):
            z=i*5.75
            box('Ivory',-75.69,7.56,z,.23,15.02,.49)
            for j in range(3):
                box('Slate',-74.77,3.42+j*4.41,z+2.68,.21,.206,5.12)
        for j in range(-8,9):
            box('Zinc',-65.901,15.62,j*2.06,.138,3.43,.091)
        for s in (-1,1):
            box('Ivory',-50.53,2.37,s*26,.234,.105,7.19)
            for j in range(7):
                box('Zinc',-50.526,1.43,s*26+(j-3)*1.101,.078,1.79,.081)

def dress_portal(obj):
    """石灰石图集每格内缩，真实分缝由网格提供。"""
    if obj.name not in ('Porcelain','Pearl'):
        return
    mesh=obj.data
    uv=mesh.uv_layers.active.data
    for face in mesh.polygons:
        # 按板中心稳定选取 4×4 样本，避开原图中线和四周接缝。
        c=face.center
        tile=(round(c.x*13)+round(c.y*7)+round(c.z*11))%16
        u,v=tile%4,tile//4
        axis=1 if abs(face.normal.x)>.9 else 0
        vertices=[mesh.vertices[i].co for i in face.vertices]
        left=min(p[axis] for p in vertices)
        bottom=min(p.z for p in vertices)
        w=max(p[axis] for p in vertices)-left
        h=max(p.z for p in vertices)-bottom
        for i,p in zip(face.loop_indices,vertices):
            if face.area<.25:
                # 窄边保留原投影的局部比例，避免法线在毫米宽度内急剧变化。
                uv[i].uv=((u+.5+(p[axis]-c[axis])*.20)/4,(v+.5+(p.z-c.z)*.20)/4)
            else:
                uv[i].uv=((u+.11+.78*(p[axis]-left)/max(.0001,w))/4,(v+.11+.78*(p.z-bottom)/max(.0001,h))/4)

def shade_joints(obj):
    if obj.name not in ('Porcelain','Pearl'):
        return
    colors=obj.data.color_attributes.active_color.data
    for face in obj.data.polygons:
        if face.area>=.25:
            continue
        for i in face.loop_indices:
            value=colors[i].color[0]*.32
            colors[i].color=(value,value,value,1)

def export(name,build,low=False,bevel=True):
    global parts
    scene=reset_scene()
    parts={}
    build()
    objects=[bucket.build_object(scene) for bucket in parts.values()]
    if not low:
        for obj in objects:
            if bevel and obj.name in ('Pearl','Porcelain','Wine','Ash','Ivory') and len(obj.data.polygons)<1400:
                mod=obj.modifiers.new('Edge finish','BEVEL')
                mod.width=.006 if name in ('portal','arcade','gate-verge') else .015
                mod.segments=1
                bpy.context.view_layer.objects.active=obj
                bpy.ops.object.modifier_apply(modifier=mod.name)
            if name in ('portal','arcade'):
                dress_portal(obj)
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(RAW_OUT_DIR,name+'.blend'))
    elif name=='arcade.lod':
        for obj in objects:
            dress_portal(obj)
    def _finish(obj):
        if name in ('portal','arcade'):
            shade_joints(obj)
        else:
            finish_architectural_colors(obj)
    bake_ao_and_export(scene,objects,name+'.glb',samples=5,ao_lift=.63,ao_distance=2.4,
                       finish_colors=_finish)

if __name__=='__main__':
    # 单独重建门楼，避免改写其他地标。
    only_portal='--portal-only' in sys.argv
    gate_only='--gate-finish' in sys.argv
    island_only='--island-only' in sys.argv
    for p in ([] if only_portal or gate_only or island_only else [b for b in plan["blocks"] if not b.get("wing") and not b["id"].startswith("teaching")]):
        for low in (True,False):
            export(p['id']+('.lod' if low else ''),lambda:envelope(p,low),low)
    for name in (['gate-island'] if island_only else ['arcade','gate-verge'] if gate_only else ['portal'] if only_portal else plan['trim']):
        export(name,lambda:accents(name))
        if name in ('arcade','gate-verge','gate-island'):
            from gate_finish import finish
            export(name+'.lod',lambda:finish(name,plan,box,part,cylinder,compact=True),True)
