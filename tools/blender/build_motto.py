"""Blender 4.2 architectural builder for Nanchang University Motto Wall (校训墙).
Reference: flight.md 04:56, P34-03 (校训墙及校徽), wiki_2.jpg (夜景)
- Red stone wall with "南昌大学" gold text and school emblem
- Sloped lawn with flower beds on both sides
- Central axis position between library and main gate
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from lib_arch import reset_scene, make_pbr_material, MeshBucket, bake_ao_and_export, RAW_OUT_DIR


def build():
    scene = reset_scene()

    # Materials
    mat_red_stone = make_pbr_material(
        'Motto_RedStone',
        base_color=(0.65, 0.22, 0.18, 1.0),
        roughness=0.75,
        metallic=0.02,
        diff_tex='red_paver_diff.png',
        norm_tex='red_paver_norm.png',
        norm_strength=0.65,
        tint_strength=0.55,
    )

    mat_granite = make_pbr_material(
        'Motto_Granite',
        base_color=(0.82, 0.80, 0.78, 1.0),
        roughness=0.68,
        metallic=0.03,
        diff_tex='plaza_granite_diff.png',
        norm_tex='plaza_granite_norm.png',
        norm_strength=0.58,
        tint_strength=0.45,
    )

    mat_gold = make_pbr_material(
        'Motto_GoldText',
        base_color=(0.92, 0.78, 0.28, 1.0),
        roughness=0.32,
        metallic=0.85,
        emissive_color=(0.92, 0.78, 0.28),
        emissive_strength=0.15,
    )

    mat_grass = make_pbr_material(
        'Motto_Lawn',
        base_color=(0.28, 0.45, 0.16, 1.0),
        roughness=0.92,
        metallic=0.0,
    )

    mat_flower = make_pbr_material(
        'Motto_FlowerBed',
        base_color=(0.55, 0.32, 0.28, 1.0),
        roughness=0.85,
        metallic=0.0,
    )

    mat_emblem = make_pbr_material(
        'Motto_Emblem',
        base_color=(0.88, 0.72, 0.25, 1.0),
        roughness=0.28,
        metallic=0.88,
        emissive_color=(0.88, 0.72, 0.25),
        emissive_strength=0.20,
    )

    parts = {}

    def bucket(key, mat):
        if key not in parts:
            parts[key] = MeshBucket(key, mat)
        return parts[key]

    def box(key, mat, cx, cy, cz, sx, sy, sz):
        bucket(key, mat).add_box(cx, cy, cz, sx, sy, sz)

    # === Main Wall (红色石墙) ===
    # Central wall: ~24m wide, ~3.5m tall, ~0.5m thick
    wall_w, wall_h, wall_d = 24, 3.5, 0.5
    box('MainWall', mat_red_stone, 0, wall_h/2, 0, wall_w, wall_h, wall_d)

    # Wall base/foundation
    box('WallBase', mat_granite, 0, 0.25, 0, wall_w + 0.6, 0.5, wall_d + 0.4)

    # Wall top coping
    box('WallCoping', mat_granite, 0, wall_h + 0.15, 0, wall_w + 0.2, 0.3, wall_d + 0.2)

    # === Gold Text "南昌大学" (simplified as rectangles) ===
    # Approximate text positions on wall - 4 characters
    text_y = wall_h - 0.8
    text_start_x = -8
    for i in range(4):
        x = text_start_x + i * 4.2
        box(f'Text{i}', mat_gold, x, text_y, wall_d/2 + 0.02, 3.2, 1.1, 0.05)

    # === School Emblem (校徽 - simplified circle) ===
    # Central emblem above text
    emblem_y = wall_h - 2.2
    box('Emblem', mat_emblem, 0, emblem_y, wall_d/2 + 0.02, 2.4, 2.4, 0.05)

    # === Sloped Lawn (草坪斜带) ===
    # Front lawn slope from wall to path
    lawn_w, lawn_d = 18, 8
    # Create lawn as slightly sloped surface (approximated with boxes)
    for z_i in range(4):
        z = wall_d/2 + 1.5 + z_i * 1.8
        h = 0.15 + z_i * 0.08  # height increases toward wall
        box(f'LawnSlope{ z_i}', mat_grass, 0, h/2, z, lawn_w, h, 1.8)

    # === Flower Beds (花坛) on both sides ===
    bed_w, bed_d = 4, 3
    # Left flower bed
    box('FlowerBedLeft', mat_flower, -wall_w/2 - bed_w/2 - 0.5, 0.2, 2, bed_w, 0.4, bed_d)
    # Right flower bed
    box('FlowerBedRight', mat_granite, wall_w/2 + bed_w/2 + 0.5, 0.2, 2, bed_w, 0.4, bed_d)

    # === Side Pillars (侧柱) ===
    pillar_h = 4.2
    for side in (-1, 1):
        x = side * (wall_w/2 + 0.3)
        box(f'Pillar{side}', mat_granite, x, pillar_h/2, 0, 0.8, pillar_h, 0.6)
        # Pillar base
        box(f'PillarBase{side}', mat_granite, x, 0.3, 0, 1.0, 0.6, 0.8)
        # Pillar top cap
        box(f'PillarCap{side}', mat_granite, x, pillar_h + 0.2, 0, 1.0, 0.4, 0.8)

    # === Steps in front of wall ===
    step_w = wall_w + 4
    for i in range(3):
        y = 0.12 + i * 0.18
        z = wall_d/2 + 5.5 + i * 0.8
        box(f'Step{i}', mat_granite, 0, y, z, step_w - i * 1.5, 0.18, 0.7)

    # Build and export
    objects = [b.build_object(scene) for b in parts.values()]

    # Bake AO and export
    bake_ao_and_export(
        scene, objects, 'motto_wall.glb',
        samples=12, ao_lift=0.58, ao_distance=3.5
    )
    print(f"[build_motto] Exported to {RAW_OUT_DIR}/motto_wall.glb")


if __name__ == '__main__':
    build()