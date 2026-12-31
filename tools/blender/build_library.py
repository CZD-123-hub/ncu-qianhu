# Blender 4.2 后台执行，保存可编辑工程和三套原始网格，再用 pack-library.mjs 压缩。
import json, os, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib_arch import MeshBucket, make_pbr_material, reset_scene, bake_ao_and_export, RAW_OUT_DIR, bpy, t2b

plan = json.loads(subprocess.check_output(['node', os.path.join(os.path.dirname(__file__), 'library-plan.mjs')]))
from core_palette import palette
palette['TowerPane']=palette['Curtain']
palette['PodiumPane']=palette['Glass']

def bucket(key):
    if key not in parts:
        rgb, rough, metal = palette[key]
        mat = make_pbr_material(key, (*rgb,1), rough, metal, bake_ao=key not in ('Glass','Curtain','Light'),
            emissive_color=(*rgb,1) if key=='Light' else None, emissive_strength=1.35 if key=='Light' else 0)
        parts[key] = MeshBucket(key,mat)
    return parts[key]

def box(key,*dims):
    bucket(key).add_box(*dims)

# 04:43–44 北端是白色宽柱间的深窗。保留门洞和原有台面，外缘不越过楼板。
def podium_bays():
    for side in (-1,1):
        edge=27 if side>0 else -55
        for j in range(7):
            z=-17.6+j*5.2
            box('Ivory',edge+side*.52,6.85,z,1.38,12.82,.62)
            if j==6: continue
            for k in range(3):
                y=k*4.4
                box('Ivory',edge+side*.37,y+.72,z+2.6,1.12,1.24,5.18)
                box('Zinc',edge+side*.77,y+1.37,z+2.6,.49,.085,4.65)
                box('Reveal',edge+side*.19,y+3.72,z+2.6,.41,.22,4.64)
                box('Zinc',edge+side*.13,y+2.52,z+2.6,.18,2.34,.092)
                if name=='library':
                    box('Zinc',edge+side*.14,y+3.05,z+2.6,.16,.067,4.64)
                pane=48+(j*7+k*3+side)%16
                b=bucket('Room')
                verts=[]
                for u,v in ((0,0),(1,0),(1,1),(0,1)):
                    verts.append(b.bm.verts.new(t2b(edge+side*.038,y+1.34+v*2.32,z+2.6+side*(.5-u)*4.64)))
                # glTF 导出会翻转 V，运行时共享的 CanvasTexture 仍按 Three.js 平面读取。
                face=b.bm.faces.new(verts)
                for loop,(u,v) in zip(face.loops,((0,0),(1,0),(1,1),(0,1))):
                    loop[b.uv_layer].uv=((pane%8*96+2+92*u)/768,1-((7-pane//8)*64+2+60*v)/512)
    # 连续的女儿墙和内侧灰色屋面，窄端的接缝略低于压顶。
    for side in (-1,1):
        box('Ivory',-14,14.49,-2+side*18,85,.59,.26)
        box('Reveal',-14,14.81,-2+side*18,85,.075,.33)
        box('Ivory',-14+side*42.25,14.49,-2,.3,.59,35.85)
    for x in (-38.55,24.92):
        width=35.8 if x<0 else 6.2
        box('Granite',x,14.25,-2,width,.085,35.43)
        if name=='library':
            for j in range(-3,4): box('Reveal',x,14.3,-2+j*5,width,.02,.039)

def exterior():
    palette['Room']=palette['Glass']
    podium_bays()
    # 退进式塔冠与贯穿梯廊，侧面膜墙留出楼板阴影
    off = plan['galleryOffset']
    for w,h,x,y in [(16,34.2,8.5,35.3),(16,8.8,8.5,67.6),
                    (4.1+off,10.8,2.55+off/2,57.8),(5.7-off,10.8,13.65+off/2,57.8)]:
        box('Ivory',x,y,-2,w,h,32)
    # 东面架空层。塔身退到柱后，南北端由连续梁承托，不改变入口净空。
    box('TowerPane',-7.5,43.35,-4.1,19,50.3,25.8)
    box('PodiumPane',0,16.16,-2,31,4.04,25)
    box('Ivory',0,18.32,-2,33,.52,32)
    for x in (-15.6,-10.1,-4.6,.9,6.4,11.9,16.1):
        box('Ivory',x,16.1,13.34,.76,4,1.12)
        box('Zinc',x,17.97,13.34,.82,.13,1.18)
    box('Ivory',.5,71.8,-2,37,2.6,33.6)
    box('Ivory',-17.4,34.5,-2,2.4,69.2,33.6)
    box('Ivory',2,74.8,-2,18,4.5,16)
    # 退台机房与塔冠收边
    for side in (-1,1):
        box('Reveal',.5,73.14,-2+side*16.67,37.1,.075,.41)
        for i in range(10):
            box('Zinc',2,73.75+i*.224,-2+side*8.04,14,.108,.12)
        box('Ivory',2,77.14,-2+side*7.89,18.22,.18,.43)
    for key,*dims in plan['west']:
        if name=='library.lod' and min(dims[3:])<.095 and key!='Glass':
            continue
        box(key,*dims)
    # 西侧宽窗内的层间遮阳，上部小窗按实景保留单格
    for key,x,y,z,w,h,d in plan['west']:
        if name=='library' and key=='Glass' and w>3 and z<-19:
            for i in range(3):
                box('Reveal',x,y+h*.34+i*.132,-19.09,w-.15,.045,.045)
    for pane in plan['readingWindows']:
        x,y=pane['x'],pane['y']
        box('Zinc',x,y+.49,14.283,.91,.045,.047)
        box('Zinc',x,y-.9,14.485,1.07,.033,.096)
    # 裙楼，分节檐板与柱头，门洞上方首道板带退至玻璃之后
    box('PodiumPane',-14,6.4,-2,82,12.6,31.6)
    box('Ivory',-14,13.3,-2,85,1.35,36.4)
    box('Granite',-14,.42,-2,84,.85,36)
    for s in plan['slabs']:
        box('Ivory',s['x'],s['y'],s['z'],s['w'],1.05,s['d'])
    for x in range(-54,27,10):
        for z in (15.2,-19.2):
            cx = (7.11 if x>0 else -7.11) if abs(x)<7 and z>0 else x
            box('Ivory',cx,6.8,z,1.45,13.4,1.4)
            for y in (4.94,9.34,12.59):
                box('Reveal',cx,y,z,1.51,.046,1.46)
    for i in range(34):
        x=-55.25+i*2.5
        box('Ivory',x,14.11,-2,2.477,.27,36.44)
        box('Reveal',x,12.71,16.21,2.47,.041,.05)
    # 04:42 西侧裙楼南段为实墙窄带窗，北段为两层深窗廊，非通长玻璃。
    for left,right in [(-55,-38),(-33,-14)]:
        mid=(left+right)/2
        for floor in range(3):
            y=.84+floor*4.4
            box('Ivory',mid,y+.86,-20.19,right-left,1.72,.42)
            box('Ivory',mid,y+3.38,-20.19,right-left,1.48,.42)
            for col in range(4):
                x=left+.48+col*(right-left-.96)/3
                box('Ivory',x,y+2.18,-20.19,.96,.96,.42)
            box('Reveal',mid,y+1.72,-20.24,right-left,.065,.44)
    # 北翼白柱后暗色窗带，层间横梁下退入一层窗框。
    for level in (1,2):
        for i in range(4):
            x=-9+10*i
            box('Zinc',x,level*4.4+2.67,-18.42,8.52,.082,.13)
            if name=='library':
                for k in range(-3,4):
                    box('Zinc',x+k*1.12,level*4.4+2.19,-18.41,.061,3.35,.15)
    # 前廊窗框由 buildLibraryEnvelope 共用，避免与 Blender 窗框重叠。
    # 东门挑檐，板缝、滴水边、不锈钢雨水口与灯槽
    box('Ivory',0,10.6,19.5,25,1.35,8.8)
    box('Zinc',0,9.88,19.5,24.4,.14,8.2)
    for i in range(41 if name=='library' else 0):
        box('Ash',-12+i*.6,9.778,19.5,.565,.075,8.12)
    for x in (-10,-6,-2,2,6,10):
        for z in (17.2,21.8):
            bucket('Zinc').add_cylinder(x,9.704,z,.173,.173,.083,16)
            bucket('Light').add_cylinder(x,9.657,z,.128,.128,.018,16)
    for i in range(5):
        z=19.2-i*.55
        d=10.5-i*1.1
        box('Granite',0,.18+i*.28,z,26,.36,d)
        box('Zinc',0,.35+i*.28,z+d/2-.04,26.04,.05,.14)
        for j in range(1,26):
            box('Reveal',j-13,.214+i*.28,z+d/2+.002,.011,.24,.009)
        for j in range(2):
            box('Reveal',0,.361+i*.28,z+d/2-.173-j*.047,25.98,.004,.018)

def reading(h):
    lobby=h>5
    # 墙体按运行时 28×22 米碰撞边界建造，首层给双扇门留净空。
    box('Linen',0,h+.08,0,28,.16,22)
    box('Linen',0,h/2,-11.2,28.8,h,.4)
    for s in (-1,1):
        box('Linen',s*14.2,h/2,0,.4,h,22)
        for i in range(11):
            box('Ash',s*13.973,1.125,-10+2*i,.052,2.25,1.972)
        box('Bronze',s*13.944,2.263,0,.052,.038,22)
        if lobby:
            box('Linen',s*7.82,h/2,11.2,13.16,h,.4)
    if lobby:
        box('Linen',0,(h+2.7)/2,11.2,2.48,h-2.7,.4)
        for i in range(48):
            box('Ash',3.977+i*.0946,.51,7.094,.069,.84,.044)
        box('Bronze',6.2,.953,7.086,4.59,.023,.046)
        box('Light',6.2,.12,7.081,4.46,.021,.017)
    else:
        box('Linen',0,h/2,11.2,28.8,h,.4)
    for x in range(-10,11,5):
        for side in (-1,1):
            box('Ash',x+side*(2.06 if lobby else 2.21),3.05 if lobby else 2.13,-10.855,.11,5.3 if lobby else 2.78,.255)
        if lobby:
            box('Granite',x,.418,-10.837,4.23,.114,.32)
    # 两侧木饰面收边、首层服务台侧封板、阅览室窗上回风格栅。
    for side in (-1,1):
        for i in range(-5,6):
            box('Bronze',side*13.942,1.22,2*i,.022,1.91,.022)
        if lobby:
            box('Ash',6.2+side*2.312,.53,6.4,.023,.94,1.35)
            box('Zinc',side*1.256,1.31,10.98,.046,2.62,.075)
    for x in range(-10,11,5):
        for k in range(4):
            box('Reveal',x,h-.46+k*.061,-10.93,3.84,.025,.12)
    # 中轴吸音格栅和两翼平行灯槽
    for x in (-11,-6,6,11):
        box('Zinc',x,h-.055,0,.256,.119,21.8)
        for j in range(7):
            box('Light',x,h-.12,-9+j*3,.146,.027,2.78)
    for i in range(-13,14):
        box('Ash',i*.202,h-.088,0,.107,.188,21.94)
    for z in range(-10,11,2):
        for s in (-1,1):
            box('Reveal',s*8.38,h-.018,z,11.2,.04,.026)

for name,height in [('library.lod',0),('library',0),('library-hall',7.8),('library-reading',4.5)]:
    if height and os.getenv('LIB_EXTERIOR_ONLY'):
        continue
    scene=reset_scene()
    parts={}
    if height:
        reading(height)
    else:
        exterior()
    objects=[b.build_object(scene) for b in parts.values()]
    for obj in objects:
        if obj.name in ('TowerPane','PodiumPane','Curtain'):
            # 原动态窗灯按单面 [0,1] 采样，避免多层重复贴图。
            mesh=obj.data
            uv=mesh.uv_layers.active.data
            for poly in mesh.polygons:
                for axis in (0,1):
                    lo=min(uv[i].uv[axis] for i in poly.loop_indices)
                    hi=max(uv[i].uv[axis] for i in poly.loop_indices)
                    for i in poly.loop_indices:
                        uv[i].uv[axis]=(uv[i].uv[axis]-lo)/max(.00001,hi-lo)
        if name!='library.lod' and obj.name in ('Ivory','Ash','Granite'):
            bevel=obj.modifiers.new('Edge finish','BEVEL')
            bevel.width=.012 if height else .022
            bevel.segments=2
            bpy.context.view_layer.objects.active=obj
            bpy.ops.object.modifier_apply(modifier=bevel.name)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(RAW_OUT_DIR,name+'.blend'))
    bake_ao_and_export(scene,objects,name+'.glb',samples=8,ao_lift=.62,ao_distance=3)
