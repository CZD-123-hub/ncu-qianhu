import math
import os
import bpy
import bmesh
from mathutils import Vector, Matrix

ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
TEX_DIR = os.path.join(ROOT_DIR, 'tools', 'blender', '.textures')
RAW_OUT_DIR = os.path.join(ROOT_DIR, 'tools', 'blender', '.raw')
os.makedirs(RAW_OUT_DIR, exist_ok=True)


def t2b(x, y, z):
    """Map Three.js Y-up local meters (x, y, z) -> Blender Z-up (x, -z, y).
    Exporting glTF with export_yup=True maps it right back to exact Three.js (x, y, z)!"""
    return Vector((float(x), float(-z), float(y)))


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = 'METRIC'
    scene.unit_settings.scale_length = 1.0
    world = bpy.data.worlds.new('AO_World')
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get('Background')
    if bg:
        bg.inputs[0].default_value = (1.0, 1.0, 1.0, 1.0)
        bg.inputs[1].default_value = 1.0
    return scene


def load_img(filename, colorspace='sRGB'):
    if not filename:
        return None
    full = os.path.join(TEX_DIR, filename)
    if not os.path.exists(full):
        print(f'[lib_arch] WARN missing texture: {full}')
        return None
    img = bpy.data.images.load(full, check_existing=True)
    try:
        img.colorspace_settings.name = colorspace
    except Exception:
        pass
    try:
        img.pack()
    except Exception:
        pass
    return img


def make_pbr_material(
    name,
    base_color=(0.8, 0.8, 0.8, 1.0),
    roughness=0.75,
    metallic=0.0,
    diff_tex=None,
    norm_tex=None,
    norm_strength=0.85,
    alpha_mode='OPAQUE',
    alpha=1.0,
    emissive_color=None,
    emissive_strength=0.0,
    double_sided=False,
    tint_strength=1.0,
    bake_ao=True,
):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    mat.use_backface_culling = not double_sided
    mat['bake_ao'] = bake_ao
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new('ShaderNodeOutputMaterial')
    bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled')
    nt.links.new(bsdf.outputs['BSDF'], out.inputs['Surface'])

    bsdf.inputs['Roughness'].default_value = roughness
    bsdf.inputs['Metallic'].default_value = metallic
    bsdf.inputs['Alpha'].default_value = alpha

    if emissive_color is not None and emissive_strength > 0.0:
        bsdf.inputs['Emission Color'].default_value = (*emissive_color[:3], 1.0)
        bsdf.inputs['Emission Strength'].default_value = emissive_strength

    img_diff = load_img(diff_tex, 'sRGB') if diff_tex else None
    if img_diff:
        tex_node = nt.nodes.new('ShaderNodeTexImage')
        tex_node.image = img_diff
        if alpha_mode in ('CLIP', 'BLEND'):
            nt.links.new(tex_node.outputs['Alpha'], bsdf.inputs['Alpha'])
            if alpha_mode == 'CLIP':
                mat.blend_method = 'CLIP'
                mat.alpha_threshold = 0.28
            else:
                mat.blend_method = 'BLEND'
        if base_color != (1.0, 1.0, 1.0, 1.0) and tint_strength > 0.0:
            mix = nt.nodes.new('ShaderNodeMix')
            mix.data_type = 'RGBA'
            mix.blend_type = 'MULTIPLY'
            mix.inputs['Factor'].default_value = tint_strength
            mix.inputs['B'].default_value = base_color
            nt.links.new(tex_node.outputs['Color'], mix.inputs['A'])
            nt.links.new(mix.outputs['Result'], bsdf.inputs['Base Color'])
        else:
            nt.links.new(tex_node.outputs['Color'], bsdf.inputs['Base Color'])
    else:
        bsdf.inputs['Base Color'].default_value = base_color
        if alpha_mode == 'BLEND' or alpha < 0.99:
            mat.blend_method = 'BLEND'

    img_norm = load_img(norm_tex, 'Non-Color') if norm_tex else None
    if img_norm:
        n_tex = nt.nodes.new('ShaderNodeTexImage')
        n_tex.image = img_norm
        n_map = nt.nodes.new('ShaderNodeNormalMap')
        n_map.inputs['Strength'].default_value = norm_strength
        nt.links.new(n_tex.outputs['Color'], n_map.inputs['Color'])
        nt.links.new(n_map.outputs['Normal'], bsdf.inputs['Normal'])

    return mat


class MeshBucket:
    """Collects architectural geometry grouped by material so each building exports with
    ultra-low Draw Calls (6-14) while preserving clean sharp edges & world-space architectural UVs."""

    def __init__(self, name, material, uv_scale=4.0, smooth=False):
        self.name = name
        self.material = material
        self.uv_scale = float(uv_scale)
        self.smooth = smooth
        self.bm = bmesh.new()
        self.uv_layer = self.bm.loops.layers.uv.new('UVMap')

    def _box_project_uvs(self, faces, scale=None):
        s = float(scale if scale is not None else self.uv_scale)
        inv = 1.0 / max(s, 1e-4)
        for f in faces:
            n = f.normal
            ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
            for loop in f.loops:
                co = loop.vert.co
                if az >= ax and az >= ay:
                    u, v = co.x * inv, co.y * inv
                elif ax >= ay:
                    u, v = co.y * inv, co.z * inv
                else:
                    u, v = co.x * inv, co.z * inv
                loop[self.uv_layer].uv = (u, v)

    def add_box(self, cx, cy, cz, sx, sy, sz, rot_x=0.0, rot_y=0.0, rot_z=0.0, uv_scale=None, subdivs=None):
        """Add an oriented box centered at Three.js (cx, cy, cz) with full extents (sx, sy, sz)."""
        rot_t = Matrix.Rotation(rot_y, 4, 'Y') @ Matrix.Rotation(rot_x, 4, 'X') @ Matrix.Rotation(rot_z, 4, 'Z')
        # Convert Three.js transform to Blender transform via T2B basis matrix B (x, -z, y)
        B = Matrix((
            (1.0, 0.0, 0.0, 0.0),
            (0.0, 0.0, -1.0, 0.0),
            (0.0, 1.0, 0.0, 0.0),
            (0.0, 0.0, 0.0, 1.0),
        ))
        B_inv = B.transposed()
        rot_b = B @ rot_t @ B_inv
        pos_b = t2b(cx, cy, cz)
        scale_b = Matrix.Diagonal((sx, sz, sy, 1.0))
        mat = Matrix.Translation(pos_b) @ rot_b @ scale_b

        res = bmesh.ops.create_cube(self.bm, size=1.0, matrix=mat)
        verts = set(res['verts'])
        faces = [f for f in self.bm.faces if all(v in verts for v in f.verts)]
        if subdivs and subdivs > 0:
            edges = list({e for f in faces for e in f.edges})
            sub = bmesh.ops.subdivide_edges(self.bm, edges=edges, cuts=subdivs, use_grid_fill=True)
            faces = [f for f in self.bm.faces if f in set(faces) or any(el in sub['geom'] for el in f.verts)]
        for f in faces:
            f.smooth = self.smooth
        self.bm.normal_update()
        self._box_project_uvs(faces, uv_scale)
        return faces

    def add_beam(self, p0, p1, width, depth, up_hint=(0.0, 1.0, 0.0), uv_scale=None, subdivs=0):
        """Add a crisp rectangular structural beam/column spanning Three.js point p0 -> p1."""
        v0 = t2b(*p0)
        v1 = t2b(*p1)
        axis = v1 - v0
        length = axis.length
        if length < 1e-4:
            return []
        z_dir = axis.normalized()
        hint = t2b(*up_hint).normalized()
        if abs(z_dir.dot(hint)) > 0.96:
            hint = Vector((1.0, 0.0, 0.0)) if abs(z_dir.x) < 0.8 else Vector((0.0, 1.0, 0.0))
        x_dir = hint.cross(z_dir).normalized()
        y_dir = z_dir.cross(x_dir).normalized()

        rot = Matrix((
            (x_dir.x, y_dir.x, z_dir.x, 0.0),
            (x_dir.y, y_dir.y, z_dir.y, 0.0),
            (x_dir.z, y_dir.z, z_dir.z, 0.0),
            (0.0, 0.0, 0.0, 1.0),
        ))
        mid = (v0 + v1) * 0.5
        mat = Matrix.Translation(mid) @ rot @ Matrix.Diagonal((width, depth, length, 1.0))
        res = bmesh.ops.create_cube(self.bm, size=1.0, matrix=mat)
        verts = set(res['verts'])
        faces = [f for f in self.bm.faces if all(v in verts for v in f.verts)]
        if subdivs > 0:
            edges = list({e for f in faces for e in f.edges})
            sub = bmesh.ops.subdivide_edges(self.bm, edges=edges, cuts=subdivs, use_grid_fill=True)
            faces = [f for f in self.bm.faces if f in set(faces) or any(el in sub['geom'] for el in f.verts)]
        for f in faces:
            f.smooth = self.smooth
        self.bm.normal_update()
        self._box_project_uvs(faces, uv_scale)
        return faces

    def add_tube(self, p0, p1, r0, r1=None, segs=10, cap=True, uv_scale=None):
        """Add a tapered tubular steel strut or column spanning Three.js point p0 -> p1."""
        if r1 is None:
            r1 = r0
        v0 = t2b(*p0)
        v1 = t2b(*p1)
        axis = v1 - v0
        length = axis.length
        if length < 1e-4:
            return []
        z_dir = axis.normalized()
        hint = Vector((0.0, 0.0, 1.0)) if abs(z_dir.z) < 0.92 else Vector((1.0, 0.0, 0.0))
        x_dir = hint.cross(z_dir).normalized()
        y_dir = z_dir.cross(x_dir).normalized()

        rot = Matrix((
            (x_dir.x, y_dir.x, z_dir.x, 0.0),
            (x_dir.y, y_dir.y, z_dir.y, 0.0),
            (x_dir.z, y_dir.z, z_dir.z, 0.0),
            (0.0, 0.0, 0.0, 1.0),
        ))
        mid = (v0 + v1) * 0.5
        mat = Matrix.Translation(mid) @ rot
        res = bmesh.ops.create_cone(
            self.bm,
            cap_ends=cap,
            cap_tris=False,
            segments=segs,
            radius1=r0,
            radius2=r1,
            depth=length,
            matrix=mat,
        )
        verts = set(res['verts'])
        faces = [f for f in self.bm.faces if all(v in verts for v in f.verts)]
        for f in faces:
            f.smooth = True
        self.bm.normal_update()
        self._box_project_uvs(faces, uv_scale)
        return faces

    def add_cylinder(self, cx, cy, cz, r_bot, r_top, height, segs=24, uv_scale=None):
        """Vertical cylinder centered at Three.js (cx, cy, cz)."""
        return self.add_tube((cx, cy - height * 0.5, cz), (cx, cy + height * 0.5, cz), r_bot, r_top, segs=segs, cap=True, uv_scale=uv_scale)

    def add_quad_plate(self, p00, p10, p11, p01, u0=0.0, v0=0.0, u1=1.0, v1=1.0):
        """Explicit UV-mapped textured quad in Three.js coords (CCW facing viewer)."""
        verts = [self.bm.verts.new(t2b(*p)) for p in (p00, p10, p11, p01)]
        f = self.bm.faces.new(verts)
        f.smooth = self.smooth
        uvs = [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]
        for loop, uv in zip(f.loops, uvs):
            loop[self.uv_layer].uv = uv
        return [f]

    def add_grid_shell(self, grid_top, grid_bot=None, u_tile=4.0, v_tile=4.0, smooth=True):
        """Build a closed architectural curved slab/shell from a 2D grid of Three.js (x,y,z) points.
        grid_top[row][col] -> top surface; if grid_bot given, creates thick solid shell with closed side skirts!"""
        rows = len(grid_top)
        cols = len(grid_top[0])
        top_v = [[self.bm.verts.new(t2b(*grid_top[r][c])) for c in range(cols)] for r in range(rows)]
        faces = []

        # Compute cumulative arc-length UVs for distortion-free curved roof ribs & membrane seams!
        u_coords = [0.0] * cols
        for c in range(1, cols):
            p_prev = Vector(grid_top[rows // 2][c - 1])
            p_cur = Vector(grid_top[rows // 2][c])
            u_coords[c] = u_coords[c - 1] + (p_cur - p_prev).length / max(u_tile, 1e-4)
        v_coords = [0.0] * rows
        for r in range(1, rows):
            p_prev = Vector(grid_top[r - 1][cols // 2])
            p_cur = Vector(grid_top[r][cols // 2])
            v_coords[r] = v_coords[r - 1] + (p_cur - p_prev).length / max(v_tile, 1e-4)

        def make_quad(v00, v10, v11, v01, uv00, uv10, uv11, uv01):
            try:
                f = self.bm.faces.new((v00, v10, v11, v01))
                f.smooth = smooth
                for loop, uv in zip(f.loops, (uv00, uv10, uv11, uv01)):
                    loop[self.uv_layer].uv = uv
                faces.append(f)
            except ValueError:
                pass

        for r in range(rows - 1):
            for c in range(cols - 1):
                make_quad(
                    top_v[r][c], top_v[r][c + 1], top_v[r + 1][c + 1], top_v[r + 1][c],
                    (u_coords[c], v_coords[r]), (u_coords[c + 1], v_coords[r]),
                    (u_coords[c + 1], v_coords[r + 1]), (u_coords[c], v_coords[r + 1]),
                )

        if grid_bot is not None:
            bot_v = [[self.bm.verts.new(t2b(*grid_bot[r][c])) for c in range(cols)] for r in range(rows)]
            for r in range(rows - 1):
                for c in range(cols - 1):
                    make_quad(
                        bot_v[r][c], bot_v[r + 1][c], bot_v[r + 1][c + 1], bot_v[r][c + 1],
                        (u_coords[c], v_coords[r]), (u_coords[c], v_coords[r + 1]),
                        (u_coords[c + 1], v_coords[r + 1]), (u_coords[c + 1], v_coords[r]),
                    )
            # 4 Perimeter edge skirts
            for c in range(cols - 1):
                make_quad(top_v[0][c + 1], top_v[0][c], bot_v[0][c], bot_v[0][c + 1],
                          (u_coords[c + 1], 1), (u_coords[c], 1), (u_coords[c], 0), (u_coords[c + 1], 0))
                make_quad(top_v[rows - 1][c], top_v[rows - 1][c + 1], bot_v[rows - 1][c + 1], bot_v[rows - 1][c],
                          (u_coords[c], 1), (u_coords[c + 1], 1), (u_coords[c + 1], 0), (u_coords[c], 0))
            for r in range(rows - 1):
                make_quad(top_v[r][0], top_v[r + 1][0], bot_v[r + 1][0], bot_v[r][0],
                          (v_coords[r], 1), (v_coords[r + 1], 1), (v_coords[r + 1], 0), (v_coords[r], 0))
                make_quad(top_v[r + 1][cols - 1], top_v[r][cols - 1], bot_v[r][cols - 1], bot_v[r + 1][cols - 1],
                          (v_coords[r + 1], 1), (v_coords[r], 1), (v_coords[r], 0), (v_coords[r + 1], 0))

        self.bm.normal_update()
        bmesh.ops.recalc_face_normals(self.bm, faces=faces)
        return faces

    def add_arc_step_ring(self, cx, cz, r_in, r_out, y_bot, y_top, a0, a1, segs=32, uv_scale=4.0):
        """Add a crisp curved horizontal sector block (amphitheater tier, curved stand, curved promenade)
        spanning angle a0..a1 (Three.js XZ angle: x = cx + r*sin(a), z = cz + r*cos(a))."""
        ring_top = [[], []]
        ring_bot = [[], []]
        for i in range(segs + 1):
            a = a0 + (a1 - a0) * (i / segs)
            sa, ca = math.sin(a), math.cos(a)
            ring_top[0].append((cx + r_in * sa, y_top, cz + r_in * ca))
            ring_top[1].append((cx + r_out * sa, y_top, cz + r_out * ca))
            ring_bot[0].append((cx + r_in * sa, y_bot, cz + r_in * ca))
            ring_bot[1].append((cx + r_out * sa, y_bot, cz + r_out * ca))
        return self.add_grid_shell(ring_top, ring_bot, u_tile=uv_scale, v_tile=uv_scale, smooth=False)

    def build_object(self, scene):
        mesh = bpy.data.meshes.new(self.name)
        self.bm.normal_update()
        self.bm.to_mesh(mesh)
        self.bm.free()
        mesh.materials.append(self.material)
        obj = bpy.data.objects.new(self.name, mesh)
        scene.collection.objects.link(obj)
        return obj


def bake_ao_and_export(scene, objects, out_name, samples=16, ao_lift=0.52, ao_distance=8.0, finish_colors=None):
    """Bake real Cycles CPU raytraced Ambient Occlusion into vertex colors ('Color') on all
    architectural opaque meshes, lift shadows cleanly so Three.js AgX stays luminous, and export .glb."""
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.cycles.samples = samples
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.max_bounces = 2
    scene.cycles.ao_bounces = 2
    scene.render.bake.target = 'VERTEX_COLORS'
    scene.cycles.bake_type = 'AO'

    # Set AO distance via world fast GI / light settings if supported in Blender 4.2
    if hasattr(scene.world, 'light_settings'):
        try:
            scene.world.light_settings.distance = ao_distance
        except Exception:
            pass

    bpy.ops.object.select_all(action='DESELECT')
    bake_targets = []
    for obj in objects:
        if obj.type != 'MESH' or len(obj.data.polygons) == 0:
            continue
        mat = obj.data.materials[0] if obj.data.materials else None
        should_bake = bool(mat.get('bake_ao', True)) if mat else True
        ca = obj.data.color_attributes.new(name='Color', type='BYTE_COLOR', domain='CORNER')
        obj.data.color_attributes.active_color = ca
        obj.data.color_attributes.render_color_index = 0
        # Initialize pure white for unbaked glass / signage / emissive objects
        for item in ca.data:
            item.color = (1.0, 1.0, 1.0, 1.0)
        if should_bake:
            bake_targets.append(obj)

    if bake_targets:
        bpy.ops.object.select_all(action='DESELECT')
        for obj in bake_targets:
            obj.select_set(True)
        bpy.context.view_layer.objects.active = bake_targets[0]
        bpy.ops.object.bake(type='AO')

        # Remap vertex-color AO smoothly into [ao_lift .. 1.0] so corners have rich sculpted depth without black crush!
        span = 1.0 - ao_lift
        for obj in bake_targets:
            ca = obj.data.color_attributes.active_color
            if not ca:
                continue
            for item in ca.data:
                raw = item.color[0]
                v = min(1.0, max(ao_lift, ao_lift + span * (raw ** 0.82)))
                item.color = (v, v, v, 1.0)

    if finish_colors:
        for obj in objects:
            if obj.type == 'MESH' and len(obj.data.polygons) > 0:
                finish_colors(obj)

    # Export clean glTF 2.0 binary (.glb) in Y-up Three.js coordinates!
    out_path = os.path.join(RAW_OUT_DIR, out_name)
    bpy.ops.object.select_all(action='DESELECT')
    for obj in objects:
        obj.select_set(True)

    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format='GLB',
        use_selection=True,
        export_yup=True,
        export_apply=True,
        export_texcoords=True,
        export_normals=True,
        export_tangents=False,
        export_materials='EXPORT',
        export_vertex_color='ACTIVE',
        export_image_format='AUTO',
    )
    size_kb = os.path.getsize(out_path) / 1024.0
    tris = sum(len(o.data.polygons) * 2 for o in objects if o.type == 'MESH')
    print(f'[lib_arch] Exported {out_name}: {len(objects)} meshes, ~{tris} tris, {size_kb:.1f} KB')
    return out_path
