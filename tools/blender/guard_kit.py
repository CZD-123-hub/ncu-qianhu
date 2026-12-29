"""Blender 4.2 后台执行。参数为素材 Release 分类 ZIP 所在目录。"""
import sys
import tempfile
import shutil
import zipfile
from pathlib import Path
import bpy
import bmesh
from mathutils import Vector

source = Path(sys.argv[sys.argv.index('--') + 1])
output = Path(__file__).parent / '.raw'
output.mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)


def asset(volume, category, name, slot=None):
    filename = f'1000_{category}_vol{volume:02}.blend' if volume <= 2 else f'{category}.blend'
    archive = source / 'campus-picks-57.zip'
    member = f'vol{volume:02}/{filename}'
    if not archive.exists():
        archive = source / f'vol{volume:02}-{category}.zip'
        member = filename
    with tempfile.TemporaryDirectory() as tmp, zipfile.ZipFile(archive) as package:
        path = Path(tmp) / 'source.blend'
        with package.open(member) as data:
            with path.open('wb') as target:
                shutil.copyfileobj(data, target, 1024 * 1024)
        with bpy.data.libraries.load(str(path)) as (available, chosen):
            assert name in available.objects
            chosen.objects = [name]
    obj = chosen.objects[0]
    mesh = bmesh.new()
    mesh.from_mesh(obj.data)
    if slot is not None:
        bmesh.ops.delete(mesh, geom=[f for f in mesh.faces if f.material_index != slot], context='FACES')
    bmesh.ops.remove_doubles(mesh, verts=list(mesh.verts), dist=.00005)
    bmesh.ops.dissolve_limit(mesh, angle_limit=.04, verts=list(mesh.verts), edges=list(mesh.edges))
    mesh.to_mesh(obj.data)
    mesh.free()
    obj.modifiers.clear()
    bpy.context.collection.objects.link(obj)
    return obj


blind = asset(1, 'curtains', 'curtain_02_01')
folder = asset(1, 'decor', 'decor_24')
# 仅取树冠叶片，剔除花盆和基质。
crown = asset(1, 'plants', 'plant_14', 3)
grass = asset(2, 'plants', 'plant_37', 1)
vent = asset(3, 'electronics', 'electronic_174')
clock = asset(4, 'decor', 'decor_58_01')
for low in (False, True):
    scene = bpy.context.scene
    groups = {}
    def geometry(obj, limit):
        dec = obj.modifiers.new('Budget', 'DECIMATE')
        dec.ratio = min(1, limit / max(1, len(obj.data.loop_triangles)))
        evaluated = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
        m = evaluated.to_mesh()
        points = [v.co.copy() for v in m.vertices]
        faces = [tuple(t.vertices) for t in m.loop_triangles]
        evaluated.to_mesh_clear()
        obj.modifiers.clear()
        return points, faces

    def place(model, key, transform, color):
        verts, faces, colors = groups.setdefault(key, ([], [], []))
        start = len(verts)
        for p in model[0]:
            x,y,z = transform(*p)
            verts.append((x,-z,y))
            colors.append((*color(p),1))
        faces.extend(tuple(start+i for i in f) for f in model[1])

    # 折弯铝板雨眉：靠墙翻边、向外找坡、末端下折滴水。
    profile = [(0,.052),(0,.004),(.193,-.024),(.193,-.056),(.173,-.056)]
    hood = ([(u,v,h) for u in (-.5,.5) for v,h in profile],
            [(i,i+1,i+6,i+5) for i in range(4)])
    leaves = geometry(crown, 86 if low else 272)
    place(leaves,'Crown',lambda u,v,h:(u,h-.332,-v),
          lambda p:tuple(f*(.28+1.65*(p.z-.332)) for f in (.31,.49,.055)))
    slats = geometry(blind, 230 if low else 650)
    files = geometry(folder, 64 if low else 180)
    outlet = geometry(vent, 92 if low else 270)
    blades = geometry(grass, 100 if low else 325)
    dial = geometry(clock, 48 if low else 200)
    bounds = [(min(axis), max(axis)) for axis in zip(*dial[0])]
    dial = ([Vector([(v-a)/(b-a) for v,(a,b) in zip(p,bounds)]) for p in dial[0]],dial[1])
    # 以玻璃外沿中点和台面为原点，只存一套，运行时沿四亭八窗布置。
    place(dial,'Desk',lambda u,v,h:(.17+.18*u,.001+.16*h,-.34-.07*v),
          lambda p:(.12,.075,.043) if .09<min(p.x,1-p.x,p.z,1-p.z) else (.43,.29,.17))
    place(files,'Desk',lambda u,v,h:(-.25+u,.001+h,-.67+v),
          lambda p:(.055,.115,.18))
    # 折边文件托盘，开放侧朝向值班员。
    tray = [(-.145,.039),(-.145,0),(.145,0),(.145,.039)]
    place(([(u,v,h) for v in (-.83,-.50) for u,h in tray],
           [(i,i+1,i+5,i+4) for i in range(3)]),'Desk',
          lambda u,v,h:(.05+u,.002+h,v),lambda p:(.18,.22,.23))
    # 单扇侧帘，归一化到窗格宽度。下轨保持在帘布最低点。
    place(slats,'Blind',lambda u,v,h:(u/.5111,v,-h),
          lambda p:(.56,.59,.54) if p.y>-.97 else (.26,.28,.25))
    rail = [(-.019,.017),(-.019,-.017),(.019,-.017),(.019,.017),(-.019,.017)]
    place(([(u,v,h) for u in (-.5,.5) for v,h in rail],
           [(i,i+1,i+6,i+5) for i in range(4)]),'Blind',
          lambda u,v,h:(u,-1.035+h,v-.045),lambda p:(.19,.21,.23))
    # 航拍可见的浅色屋面，向后找坡。折边与侧压顶共用 Shade 材质。
    def roof(x,y,z,w,d):
        def strip(profile, color):
            n=len(profile)
            place(([(u,v,h) for v in (-.5,.5) for u,h in profile],
                   [(i,i+1,i+1+n,i+n) for i in range(n-1)]),'Shade',
                  lambda u,v,h:(x+u,y+h+.016*v,z+d*v),lambda p:color)
        strip([(-w/2,-.044),(-w/2,0),(w/2,0),(w/2,-.044)],(.54,.56,.55))
        n=round(w/(1.6 if low else .84))
        for j in range(1,n):
            u=w*(j/n-.5)
            strip([(u-.022,0),(u,.027),(u+.022,0)],(.34,.37,.39))
        for s in (-1,1):
            u=s*w/2
            strip([(u-s*.07,0),(u-s*.07,.046),(u+s*.019,.046),(u+s*.019,-.061)],(.72,.73,.69))
    roof(0,4.294,-156,26.18,7.86)
    for side in (-1,1):
        roof(side*23,3.263,-156,4.89,7.57)
        for x,w,d in [(side*8,5.8,5),(side*23,4.3,7)]:
            for face in (-1,1):
                place(hood,'Shade',lambda u,v,h:(x+u*(w-.12),2.507+h,-156+face*(d/2+.014+v)),
                      lambda p:(.42,.46,.45) if p[2]>-.04 else (.145,.165,.16))
            place(outlet,'Shade',lambda u,v,h:(x+u,2.417+h,-155.21+v),
                  lambda p:(.34,.39,.41) if abs(p.y)<.12 else (.73,.75,.71))
    # 仅导出局部原型，草带分布由运行时实例矩阵决定。
    place(blades,'Tufts',lambda u,v,h:(u,h-.48,-v),
          lambda p:tuple(f*max(.28,(p.z-.35)*3.1) for f in (.22,.34,.048)))
    bpy.ops.object.select_all(action='DESELECT')
    for key,(verts,faces,colors) in groups.items():
        mesh = bpy.data.meshes.new(key)
        mesh.from_pydata(verts,[],faces)
        attr = mesh.color_attributes.new(name='Color',type='BYTE_COLOR',domain='POINT')
        for dst,col in zip(attr.data,colors):
            dst.color = col
        mat = bpy.data.materials.new(key)
        mat.diffuse_color = (1,1,1,1)
        mat.use_backface_culling = key not in ('Tufts','Crown')
        mesh.materials.append(mat)
        result = bpy.data.objects.new(key,mesh)
        scene.collection.objects.link(result)
        result.select_set(True)
        print(key,len(faces))
    filename = 'guard-kit.lod.glb' if low else 'guard-kit.glb'
    bpy.ops.export_scene.gltf(filepath=str(output/filename),use_selection=True,export_vertex_color='ACTIVE',export_yup=True)
