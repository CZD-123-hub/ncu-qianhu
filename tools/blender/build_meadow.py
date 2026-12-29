"""Blender 4.2. 草束以米为单位，Z 向上。根部遮蔽和叶尖透色烘到顶点。"""
import bpy, random, math, pathlib
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
out = pathlib.Path(__file__).resolve().parent / '.raw'
out.mkdir(exist_ok=True)
rng = random.Random(278)
for name, count, segments in [('sedge', 19, 4), ('clover', 12, 3), ('straw', 9, 3), ('turf', 6, 2), ('tuft', 7, 2)]:
    points, faces, colors = [], [], []
    def leaf(root, angle, height, bend, width, rgb, lobed=False):
        axis = Vector((math.cos(angle), math.sin(angle), 0))
        side = Vector((-axis.y, axis.x, 0))
        start = len(points)
        for i in range(segments+1):
            t = i / segments
            p = root + axis*bend*t*t + Vector((0,0,height*t*(1.28-.28*t)))
            radius = width*(math.sin(t*math.pi)**.65 if lobed else (1-t)**.68)
            shade = (.59+.41*t if lobed else .28+.82*t)
            for k in (-1,1):
                points.append(p + side*k*max(.00025,radius) + Vector((0,0,k*radius*.36*math.sin(angle+t*3))))
                colors.append((*[v*shade for v in rgb],1))
            if i:
                a = start+2*i
                faces.append((a-2,a-1,a+1,a))
    for i in range(count):
        a = i*2.39996 + rng.uniform(-.4,.4)
        r = .16*rng.random()**.5
        p = Vector((r*math.cos(a),r*math.sin(a),0))
        color = rng.choice([(.18,.32,.044),(.24,.36,.069),(.105,.23,.035),(.32,.395,.083)])
        if name=='straw' and i%2: color = (.48,.34,.12)
        leaf(p,a,rng.uniform(.085,.215)* (1.35 if name=='sedge' else .85),
             rng.uniform(.024,.082) if name=='tuft' else rng.uniform(.03,.15),
             .005 if name=='tuft' else .009 if segments>2 else .014,color)
    if name=='clover':
        for i in range(4):
            p = Vector((rng.uniform(-.12,.12),rng.uniform(-.12,.12),0))
            for j in range(3):
                leaf(p,i+j*2.094,.088,.066,.028,(.11,.29,.061),True)
    if name=='straw':
        leaf(Vector((0,0,.009)),.7,.025,.175,.052,(.44,.213,.053),True)
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(points,[],faces)
    attr = mesh.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='POINT')
    for v,c in zip(attr.data,colors): v.color=c
    obj = bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(obj)
    obj.select_set(True)
    bpy.context.view_layer.objects.active=obj
    bpy.ops.export_scene.gltf(filepath=str(out/(name+'.glb')),use_selection=True,
        export_format='GLB',export_all_vertex_colors=True,export_vertex_color='ACTIVE')
    obj.select_set(False)
    obj.location.x = list(bpy.context.scene.objects).index(obj)*.6
bpy.ops.wm.save_as_mainfile(filepath=str(out/'meadow.blend'))
