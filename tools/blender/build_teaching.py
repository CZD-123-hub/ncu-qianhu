"""Blender 4.2 architectural builder for Teaching Building Complex (学院楼群).
Reference: flight.md 00:52-03:28, catalog/2.md
- Red and white brick facades with vertical window bands
- Outdoor staircases on exterior
- Sky bridges connecting wings
- Multiple blocks arranged around central courtyards
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from lib_arch import reset_scene, make_pbr_material, MeshBucket, bake_ao_and_export, RAW_OUT_DIR


def build_teaching_building(name, cx, cy, cz, wings=3):
    """Build a single teaching building with multiple wings"""
    scene = reset_scene()

    # Materials
    mat_red_brick = make_pbr_material(
        'Teach_RedBrick',
        base_color=(0.62, 0.28, 0.22, 1.0),
        roughness=0.82,
        metallic=0.02,
        diff_tex='red_paver_diff.png',
        norm_tex='red_paver_norm.png',
        norm_strength=0.72,
        tint_strength=0.65,
    )

    mat_white_stone = make_pbr_material(
        'Teach_WhiteStone',
        base_color=(0.88, 0.86, 0.82, 1.0),
        roughness=0.70,
        metallic=0.03,
        diff_tex='plaza_granite_diff.png',
        norm_tex='plaza_granite_norm.png',
        norm_strength=0.55,
        tint_strength=0.45,
    )

    mat_glass = make_pbr_material(
        'Teach_Glass',
        base_color=(0.15, 0.25, 0.35, 1.0),
        roughness=0.18,
        metallic=0.45,
        alpha_mode='BLEND',
        alpha=0.75,
    )

    mat_concrete = make_pbr_material(
        'Teach_Concrete',
        base_color=(0.72, 0.70, 0.68, 1.0),
        roughness=0.78,
        metallic=0.02,
    )

    parts = {}

    def bucket(key, mat):
        if key not in parts:
            parts[key] = MeshBucket(key, mat)
        return parts[key]

    def box(key, mat, x, y, z, sx, sy, sz):
        bucket(key, mat).add_box(x, y, z, sx, sy, sz)

    wing_w, wing_d = 28, 14
    wing_h = 24  # 5-6 floors
    floor_h = 3.6

    # Main wings (east-west direction)
    for w in range(wings):
        wx = cx + w * (wing_w + 4) - (wings-1) * (wing_w + 4) / 2
        # Main building body
        box(f'Wing{w}_Body', mat_white_stone, wx, wing_h/2 + 0.5, cz, wing_w, wing_h, wing_d)

        # Red brick base/foundation
        box(f'Wing{w}_Base', mat_red_brick, wx, 0.4, cz, wing_w + 0.4, 0.8, wing_d + 0.4)

        # Window bands (vertical strips)
        for floor in range(5):
            y = 1.5 + floor * floor_h
            # Front windows
            for wx_offset in [-10, -4, 2, 8]:
                box(f'Wing{w}_Win{floor}_{wx_offset}', mat_glass,
                    wx + wx_offset, y, cz + wing_d/2 + 0.01,
                    3.2, 2.4, 0.02)

        # Roof detail
        box(f'Wing{w}_Roof', mat_concrete, wx, wing_h + 0.8, cz, wing_w + 0.3, 0.5, wing_d + 0.3)

    # Outdoor staircase (common feature)
    stair_x = cx + wing_w/2 + 2
    for floor in range(4):
        y = 0.8 + floor * floor_h * 1.1
        box(f'Stair{floor}', mat_concrete, stair_x, y, cz - wing_d/2 - 0.8,
            3.5, 0.25, 2.8)

    # Sky bridge connecting wings
    for w in range(wings - 1):
        bx = cx + (w + 0.5) * (wing_w + 4) - (wings-1) * (wing_w + 4) / 2
        box(f'Bridge{w}', mat_concrete, bx, wing_h * 0.7, cz, 4, 2.8, 4)

    objects = [b.build_object(scene) for b in parts.values()]
    return scene, objects, name


# Build multiple teaching buildings in a complex
buildings = [
    ('teaching_1', -180, 0, -380, 3),  # Main teaching complex
    ('teaching_2', -120, 0, -420, 2),  # Secondary building
]

for name, cx, cy, cz, wings in buildings:
    scene, objects, _ = build_teaching_building(name, cx, cy, cz, wings)
    bake_ao_and_export(scene, objects, f'{name}.glb',
                       samples=10, ao_lift=0.55, ao_distance=3.0)
    print(f"[build_teaching] Exported {name}.glb")


# Also export LOD version
scene, objects, _ = build_teaching_building('teaching_lod', 0, 0, 0, 2)
bake_ao_and_export(scene, objects, 'teaching.lod.glb',
                   samples=6, ao_lift=0.62, ao_distance=2.5)
print(f"[build_teaching] Exported teaching.lod.glb")