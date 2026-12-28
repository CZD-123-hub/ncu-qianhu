"""Blender 4.2 architectural builder for Nanchang University Zhengqi Plaza (正气广场).
Faithfully modeled after the reference Blender video (01:41-01:45):
- Sweeping 240° 3-bank 12-tier curved pale-grey granite amphitheater steps wrapping West, North & East
- Sunken central light-grey granite concentric circle with 4 dark granite rings & broad terracotta-red outer ring
- Radial terracotta-red stepped aisles, lush sloped green lawn wedges & outer granite coping parapet
- Raised stone ceremonial flag podium with 3 tall stainless-steel flagpoles & billowing red national flag
- South crescent mirror-water dragon reflecting basin bordered by a curved granite lakeside promenade & steel railings
- Dark burgundy-brown polished granite rectangular monument plinth with '中华正气龙' & 《正气歌》 gold tablets
  (positioned cleanly beneath the existing zhengqi_dragon.glb twin golden dragons at z=+23.5m!)
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from lib_arch import reset_scene, make_pbr_material, MeshBucket, bake_ao_and_export


ARENA_CZ = -10.0  # Center of sunken concentric arena & amphitheater
PLINTH_Z = 23.5   # Center of the dragon monument plinth inside the crescent mirror water basin


def build():
    scene = reset_scene()

    mat_pale_stone = make_pbr_material(
        'ZQ_PaleGranite',
        base_color=(0.86, 0.85, 0.82, 1.0),
        roughness=0.72,
        metallic=0.03,
        diff_tex='plaza_granite_diff.png',
        norm_tex='plaza_granite_norm.png',
        norm_strength=0.62,
        tint_strength=0.45,
    )
    mat_step_stone = make_pbr_material(
        'ZQ_AmphitheaterGranite',
        base_color=(0.82, 0.81, 0.78, 1.0),
        roughness=0.76,
        metallic=0.03,
        diff_tex='concrete_diff.png',
        norm_tex='concrete_norm.png',
        norm_strength=0.68,
        tint_strength=0.52,
    )
    mat_dark_stone = make_pbr_material(
        'ZQ_DarkGraniteRing',
        base_color=(0.30, 0.32, 0.35, 1.0),
        roughness=0.54,
        metallic=0.06,
    )
    mat_red_paver = make_pbr_material(
        'ZQ_TerracottaPromenade',
        base_color=(0.74, 0.30, 0.22, 1.0),
        roughness=0.70,
        metallic=0.03,
        diff_tex='red_paver_diff.png',
        norm_tex='red_paver_norm.png',
        norm_strength=0.68,
        tint_strength=0.62,
    )
    mat_grass = make_pbr_material(
        'ZQ_LawnTurf',
        base_color=(0.32, 0.48, 0.18, 1.0),
        roughness=0.90,
        metallic=0.0,
    )
    mat_burgundy = make_pbr_material(
        'ZQ_PlinthBurgundyGranite',
        base_color=(0.34, 0.15, 0.12, 1.0),
        roughness=0.38,
        metallic=0.10,
        diff_tex='burgundy_granite_diff.png',
        norm_tex='burgundy_granite_norm.png',
        norm_strength=0.55,
        tint_strength=0.65,
    )
    mat_tablet = make_pbr_material(
        'ZQ_DragonPlinthTablet',
        base_color=(1.0, 1.0, 1.0, 1.0),
        roughness=0.34,
        metallic=0.22,
        diff_tex='plinth_zhengqi_front.png',
        bake_ao=False,
    )
    mat_steel = make_pbr_material(
        'ZQ_StainlessSteel',
        base_color=(0.86, 0.88, 0.90, 1.0),
        roughness=0.22,
        metallic=0.86,
    )
    mat_flag = make_pbr_material(
        'ZQ_NationalFlag',
        base_color=(0.82, 0.10, 0.08, 1.0),
        roughness=0.72,
        metallic=0.0,
        double_sided=True,
        bake_ao=False,
    )
    mat_basin_bed = make_pbr_material(
        'ZQ_PoolBasinBed',
        base_color=(0.11, 0.22, 0.24, 1.0),
        roughness=0.82,
        metallic=0.05,
        bake_ao=False,
    )

    b_pale = MeshBucket('ZQ_ConcentricPlaza', mat_pale_stone, uv_scale=5.5, smooth=False)
    b_steps = MeshBucket('ZQ_AmphitheaterTiers', mat_step_stone, uv_scale=5.0, smooth=False)
    b_dark = MeshBucket('ZQ_DarkInlaysAndRisers', mat_dark_stone, uv_scale=4.0, smooth=False)
    b_red = MeshBucket('ZQ_RedPromenades', mat_red_paver, uv_scale=4.5, smooth=False)
    b_grass = MeshBucket('ZQ_LawnWedges', mat_grass, uv_scale=6.0, smooth=False)
    b_plinth = MeshBucket('ZQ_DragonPlinth', mat_burgundy, uv_scale=3.5, smooth=False)
    b_tablet = MeshBucket('ZQ_DragonPlinthTablets', mat_tablet, uv_scale=1.0, smooth=False)
    b_steel = MeshBucket('ZQ_FlagpolesAndRails', mat_steel, uv_scale=3.0, smooth=True)
    b_flag = MeshBucket('ZQ_RedFlag', mat_flag, uv_scale=1.0, smooth=True)
    b_bed = MeshBucket('ZQ_BasinBed', mat_basin_bed, uv_scale=6.0, smooth=False)

    # 1. Central Sunken Concentric Light-Grey Granite Circle + 4 Crisp Dark Concentric Rings (Video 01:41-01:43!)
    b_pale.add_cylinder(0.0, -0.18, ARENA_CZ, 22.8, 22.8, 0.82, segs=64)
    for ring_r in (5.2, 10.4, 15.6, 20.8):
        b_dark.add_arc_step_ring(0.0, ARENA_CZ, ring_r - 0.24, ring_r + 0.24, 0.21, 0.265, 0.0, math.pi * 2, segs=64, uv_scale=3.0)
    # Center circular granite emblem hub
    b_dark.add_cylinder(0.0, 0.24, ARENA_CZ, 1.45, 1.45, 0.06, segs=24)

    # 2. Broad Terracotta-Red Promenade Ring framing the Sunken Arena (r = 22.8..32.0m, Video 01:41-01:43!)
    b_red.add_arc_step_ring(0.0, ARENA_CZ, 22.8, 32.0, -0.45, 0.25, 0.0, math.pi * 2, segs=64, uv_scale=5.0)
    # Crisp pale granite inner/outer curbing bordering the red ring
    b_pale.add_arc_step_ring(0.0, ARENA_CZ, 22.45, 22.85, 0.20, 0.28, 0.0, math.pi * 2, segs=64, uv_scale=4.0)
    b_pale.add_arc_step_ring(0.0, ARENA_CZ, 31.95, 32.55, 0.20, 0.30, 0.0, math.pi * 2, segs=64, uv_scale=4.0)

    # 3. Three Sweeping Curved 12-Tier Pale-Grey Granite Amphitheater Banks (240° wrapping West-North-East! Video 01:41-01:45!)
    # Angles measured from South (+Z): 0=South, +pi/2=East, pi=North, -pi/2=West
    # Leave wide open crescent bay facing South (a in -60°..+60°) for the lakeside mirror dragon basin!
    d2r = math.radians
    banks = [
        (d2r(64), d2r(132), 20),   # East curved amphitheater bank
        (d2r(140), d2r(220), 26),  # North monumental curved amphitheater bank (directly behind the dragons!)
        (d2r(228), d2r(296), 20),  # West curved amphitheater bank
    ]
    n_tiers = 12
    for a0, a1, segs in banks:
        # Slight stepped retaining wing cheeks at both ends of each bank
        for t in range(n_tiers):
            r_in = 32.5 + t * 2.05
            r_out = r_in + 2.15
            y_top = 0.68 + t * 0.44
            b_steps.add_arc_step_ring(0.0, ARENA_CZ, r_in, r_out, -0.45, y_top, a0, a1, segs=segs, uv_scale=5.5)
            # Crisp dark honed granite riser shadow lip catching sunlight!
            b_dark.add_arc_step_ring(0.0, ARENA_CZ, r_in - 0.04, r_in + 0.08, y_top - 0.16, y_top + 0.015, a0, a1, segs=segs, uv_scale=4.0)
        # Wide flat outer upper perimeter promenade & parapet coping crowning tier 12 (y = 5.52m)
        b_pale.add_arc_step_ring(0.0, ARENA_CZ, 57.1, 61.8, -0.45, 5.52, a0, a1, segs=segs, uv_scale=5.5)
        b_dark.add_arc_step_ring(0.0, ARENA_CZ, 61.5, 62.1, 5.52, 6.18, a0, a1, segs=segs, uv_scale=4.0)

    # Radial Terracotta-Red Stepped Pedestrian Aisles separating the 3 amphitheater banks (Video 01:41-01:42!)
    for a_mid in (d2r(136), d2r(224)):
        a0, a1 = a_mid - d2r(4.0), a_mid + d2r(4.0)
        for t in range(n_tiers):
            r_in = 32.5 + t * 2.05
            r_out = r_in + 2.15
            y_top = 0.68 + t * 0.44
            b_red.add_arc_step_ring(0.0, ARENA_CZ, r_in, r_out, -0.45, y_top + 0.02, a0, a1, segs=4, uv_scale=4.5)
        b_red.add_arc_step_ring(0.0, ARENA_CZ, 57.1, 61.8, -0.45, 5.54, a0, a1, segs=4, uv_scale=4.5)

    # Lush Green Lawn Sloped Wedges flanking the South transitions between amphitheater & lakeside basin (Video 01:42-01:44!)
    for a0, a1 in ((d2r(54), d2r(64)), (d2r(296), d2r(306))):
        b_grass.add_arc_step_ring(0.0, ARENA_CZ, 32.4, 59.0, -0.45, 0.42, a0, a1, segs=6, uv_scale=6.0)
    # Lush green lawn strips tucked inside the front transition edges of the red promenade
    for a0, a1 in ((d2r(56), d2r(131)), (d2r(229), d2r(304))):
        b_grass.add_arc_step_ring(0.0, ARENA_CZ, 28.8, 32.1, 0.22, 0.34, a0, a1, segs=16, uv_scale=5.0)
    # Continuous seamless outer granite-and-turf apron bridging the sunken 66m terrain bowl cleanly!
    b_pale.add_arc_step_ring(0.0, 0.0, 49.0, 66.5, -0.55, 0.24, -d2r(65), d2r(65), segs=40, uv_scale=6.5)
    b_grass.add_arc_step_ring(0.0, ARENA_CZ, 61.5, 76.0, -0.55, 5.42, d2r(62), d2r(298), segs=48, uv_scale=8.0)

    # 4. Raised Ceremonial Stone Flag Podium & 3 Tall Stainless Flagpoles (Video 01:42-01:45!)
    pod_z = ARENA_CZ - 19.2  # z = -29.2m, dead-center north of the sunken granite circle!
    b_pale.add_box(0.0, 0.44, pod_z, 17.5, 0.44, 5.8)
    b_pale.add_box(0.0, 0.78, pod_z - 0.3, 15.2, 0.34, 4.4)
    b_dark.add_box(0.0, 0.96, pod_z - 0.3, 15.2, 0.05, 4.4)
    for px, ph in ((-4.2, 15.2), (0.0, 18.8), (4.2, 15.2)):
        b_dark.add_cylinder(px, 1.15, pod_z - 0.5, 0.42, 0.34, 0.42, segs=12)
        b_steel.add_tube((px, 1.3, pod_z - 0.5), (px, 1.3 + ph, pod_z - 0.5), 0.12, 0.055, segs=10)
        b_steel.add_cylinder(px, 1.45 + ph, pod_z - 0.5, 0.14, 0.14, 0.24, segs=10)
    # Gently billowing crimson Chinese National Flag at center pole top (x=0..4.2, y=16.9..19.6)
    f_grid = []
    for iy in range(5):
        row = []
        for ix in range(9):
            u = ix / 8.0
            v = iy / 4.0
            fx = 0.08 + u * 4.3
            fy = 16.9 + v * 2.85 - math.sin(u * 2.2) * 0.12
            fz = (pod_z - 0.5) + math.sin(u * math.pi * 2.1 + v * 0.6) * (0.28 * u)
            row.append((fx, fy, fz))
        f_grid.append(row)
    b_flag.add_grid_shell(f_grid, None, u_tile=4.5, v_tile=3.0, smooth=True)

    # 5. South Crescent Mirror-Water Reflecting Basin & Sweeping Curved Granite Lakeside Promenade (Video 01:42-01:45!)
    # Basin spans between the southern red arena walkway (r = 32.0 around ARENA_CZ=-10 -> z = +22 at center)
    # Wait: let's position the south straight/curved basin boundary cleanly at z = +12.5..+41.5m so the plinth at z=+23.5m
    # has generous mirror water BOTH in front (z=+25.2..+41.5m -> 16.3m clear reflection mirror!!) and behind (z=+12.5..+21.8m)!
    # Outer curved promenade arc centered at (0, -4.0), inner rim r=45.2m -> at x=0, z = +41.2m; promenade r=45.2..53.2m -> z = +41.2..+49.2m!
    # Notice `zhengqi` camera spawn is at local (0, +47.5m) -> stands SQUARELY on the sweeping curved lakeside promenade!!
    prom_cz = -4.0
    a_prom = d2r(62)
    # Dark underwater basin bed floor cleanly below live water mirror (y = 0.08m, water surface at y = 0.56m in landmarks.js)
    b_bed.add_arc_step_ring(0.0, prom_cz, 16.5, 45.4, -0.45, 0.08, -a_prom, a_prom, segs=44, uv_scale=8.0)

    # Sweeping curved pale-grey granite lakeside pedestrian bridge/promenade (y = 0.72m -> slight crisp drop to water!)
    b_pale.add_arc_step_ring(0.0, prom_cz, 45.0, 53.6, -0.45, 0.68, -a_prom, a_prom, segs=48, uv_scale=5.5)
    # Crisp dark granite lakeside coping edge & outer curb
    b_dark.add_arc_step_ring(0.0, prom_cz, 44.85, 45.35, 0.0, 0.74, -a_prom, a_prom, segs=48, uv_scale=4.0)
    b_dark.add_arc_step_ring(0.0, prom_cz, 53.35, 53.85, 0.0, 0.74, -a_prom, a_prom, segs=48, uv_scale=4.0)

    # Sleek Horizontal Stainless-Steel Lakeside Promenade Guardrail along inner pool rim (Video 01:44-01:45!)
    r_rail = 45.22
    n_rail_segs = 36
    for i in range(n_rail_segs):
        a0 = -a_prom + (2 * a_prom) * (i / n_rail_segs)
        a1 = -a_prom + (2 * a_prom) * ((i + 1) / n_rail_segs)
        p0x, p0z = r_rail * math.sin(a0), prom_cz + r_rail * math.cos(a0)
        p1x, p1z = r_rail * math.sin(a1), prom_cz + r_rail * math.cos(a1)
        for ry in (1.06, 1.38, 1.66):
            b_steel.add_tube((p0x, ry, p0z), (p1x, ry, p1z), 0.032, 0.032, segs=6)
        b_steel.add_tube((p0x, 0.72, p0z), (p0x, 1.68, p0z), 0.042, 0.042, segs=6)
        # Cylindrical modern lakeside bollard lamp every 4 posts (Video 01:43-01:44!)
        if i % 4 == 2:
            b_dark.add_cylinder(r_rail * 1.015 * math.sin(a0), 1.05, prom_cz + r_rail * 1.015 * math.cos(a0), 0.14, 0.12, 0.85, segs=10)

    # Southern connecting terracotta-red promenade apron separating basin from sunken arena (z = +11.5..+14.8m)
    b_red.add_arc_step_ring(0.0, ARENA_CZ, 22.8, 26.8, -0.45, 0.68, -d2r(56), d2r(56), segs=32, uv_scale=5.0)
    b_dark.add_arc_step_ring(0.0, ARENA_CZ, 26.7, 27.15, 0.0, 0.74, -d2r(56), d2r(56), segs=32, uv_scale=4.0)

    # 6. Monumental Dark Burgundy-Brown Polished Granite Twin-Dragon Plinth rising out of the Mirror Water (Video 01:44-01:45!)
    # Width 23.6m x Height 3.45m (top at y=3.65m) x Depth 3.55m centered at (0, PLINTH_Z = 23.5m)!
    b_plinth.add_box(0.0, 0.48, PLINTH_Z, 24.4, 0.96, 4.35)  # Stepped submerged water plinth base
    b_plinth.add_box(0.0, 2.25, PLINTH_Z, 23.6, 2.65, 3.50, subdivs=1)  # Main monumental burgundy granite block
    b_plinth.add_box(0.0, 3.68, PLINTH_Z, 24.0, 0.24, 3.82)  # Crisp overhanging granite cap supporting zhengqi_dragon.glb!

    # Crisp 2048px Gold Calligraphy '中华正气龙' & 《正气歌》 Tablets on BOTH Front (+Z) and Rear (-Z) Faces!
    b_tablet.add_quad_plate(
        (-11.55, 1.02, PLINTH_Z + 1.77),
        (11.55, 1.02, PLINTH_Z + 1.77),
        (11.55, 3.48, PLINTH_Z + 1.77),
        (-11.55, 3.48, PLINTH_Z + 1.77),
    )
    b_tablet.add_quad_plate(
        (11.55, 1.02, PLINTH_Z - 1.77),
        (-11.55, 1.02, PLINTH_Z - 1.77),
        (-11.55, 3.48, PLINTH_Z - 1.77),
        (11.55, 3.48, PLINTH_Z - 1.77),
    )

    objects = [
        b.build_object(scene)
        for b in (b_pale, b_steps, b_dark, b_red, b_grass, b_plinth, b_tablet, b_steel, b_flag, b_bed)
    ]
    bake_ao_and_export(scene, objects, 'zhengqi_amphitheater.raw.glb', samples=16, ao_lift=0.56, ao_distance=8.0)


if __name__ == '__main__':
    build()
