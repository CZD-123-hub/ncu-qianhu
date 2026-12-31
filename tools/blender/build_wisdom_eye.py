"""Blender 4.2 architectural builder for Nanchang University Huiyuan Building / Wisdom Eye (慧源楼 / 智慧之眼).
Faithfully modeled after the reference Blender video (00:58-01:01) & official NCU 360° VR:
- Asymmetric classroom wing and recessed east stair gallery
- Neat wall-mounted white AC outdoor condenser boxes seated on concrete brackets between alternating piers
- Sculptural recessed open-frame terracotta stairwell end-towers housing cantilevered white zigzag staircases (Video 00:58)
- Towering full-height 5-story recessed steel-blue gridded glass center atrium flanked by pale-grey vertical stair piers
- Bold silver-white '慧 源 楼' facade lettering + large circular royal-blue & white NCU Camphor Tree (1921) Emblem Medallion
- Silver-white projecting glass entrance canopy cleanly framing the real interactive teaching portal at (0, 0.26, -3.2)
- Curved semicircular 4-story pale-ivory rear courtyard teaching wing & skybridge connector (Video 01:01)
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from lib_arch import reset_scene, make_pbr_material, MeshBucket, bake_ao_and_export


def build():
    scene = reset_scene()

    mat_terracotta = make_pbr_material(
        'HY_TerracottaBrick',
        base_color=(0.76, 0.30, 0.20, 1.0),
        roughness=0.78,
        metallic=0.03,
        diff_tex='terracotta_diff.png',
        norm_tex='terracotta_norm.png',
        norm_strength=0.85,
        tint_strength=0.68,
    )
    mat_white = make_pbr_material(
        'HY_IvoryConcrete',
        base_color=(0.91, 0.90, 0.87, 1.0),
        roughness=0.72,
        metallic=0.04,
        diff_tex='limestone_diff.png',
        norm_tex='limestone_norm.png',
        norm_strength=0.55,
        tint_strength=0.45,
    )
    mat_mullion = make_pbr_material(
        'HY_WindowFrameWhite',
        base_color=(0.86, 0.88, 0.90, 1.0),
        roughness=0.42,
        metallic=0.35,
    )
    mat_dark_metal = make_pbr_material(
        'HY_DarkAluminum',
        base_color=(0.18, 0.22, 0.27, 1.0),
        roughness=0.34,
        metallic=0.72,
    )
    mat_glass = make_pbr_material(
        'HY_CurtainGlass',
        base_color=(0.30, 0.50, 0.62, 1.0),
        roughness=0.14,
        metallic=0.64,
        diff_tex='curtain_diff.png',
        norm_tex='curtain_norm.png',
        norm_strength=0.30,
        tint_strength=0.70,
        bake_ao=False,
    )
    mat_blind = make_pbr_material(
        'HY_WindowBlind',
        base_color=(0.64, 0.72, 0.76, 1.0),
        roughness=0.68,
        metallic=0.05,
        bake_ao=False,
    )
    mat_ac = make_pbr_material(
        'HY_ACUnitWhite',
        base_color=(0.88, 0.88, 0.86, 1.0),
        roughness=0.52,
        metallic=0.22,
    )
    mat_sign = make_pbr_material(
        'HY_HuiyuanSign',
        base_color=(1.0, 1.0, 1.0, 1.0),
        roughness=0.28,
        metallic=0.45,
        diff_tex='sign_huiyuan.png',
        alpha_mode='CLIP',
        bake_ao=False,
    )
    mat_crest = make_pbr_material(
        'HY_NCUCrest',
        base_color=(1.0, 1.0, 1.0, 1.0),
        roughness=0.26,
        metallic=0.14,
        diff_tex='ncu_crest.png',
        alpha_mode='CLIP',
        bake_ao=False,
    )

    b_red = MeshBucket('HY_TerracottaWings', mat_terracotta, uv_scale=4.5, smooth=False)
    b_white = MeshBucket('HY_WhiteConcrete', mat_white, uv_scale=5.0, smooth=False)
    b_frame = MeshBucket('HY_WindowFrames', mat_mullion, uv_scale=3.0, smooth=False)
    b_dark = MeshBucket('HY_DarkTrimRails', mat_dark_metal, uv_scale=3.0, smooth=False)
    b_glass = MeshBucket('HY_Glazing', mat_glass, uv_scale=6.5, smooth=False)
    b_blind = MeshBucket('HY_ClassroomBlinds', mat_blind, uv_scale=3.0, smooth=False)
    b_ac = MeshBucket('HY_ACCondensers', mat_ac, uv_scale=2.0, smooth=False)
    b_sign = MeshBucket('HY_SignHuiyuan', mat_sign, uv_scale=1.0, smooth=False)
    b_crest = MeshBucket('HY_CrestMedallion', mat_crest, uv_scale=1.0, smooth=False)

    base_y = 0.26
    floor_h = 3.72
    n_floors = 5
    wall_top = base_y + n_floors * floor_h  # 18.86m
    parapet_top = wall_top + 0.92           # 19.78m

    # 1. Classroom wing and open stair gallery (Video 00:59-01:00!)
    # Each wing spans x = ±10.6..±35.4 (width = 24.8m), z = -15.6..-1.8 (depth = 13.8m)
    # 中庭透空三角桁架
    for i in range(13):
        x = (i-6)*1.76
        b_white.add_box(x,20.1,-.62,.115,.16,7.6)
        for j in range(4):
            z = -4.4+j*1.9
            b_frame.add_beam((x,20.1,z),(x,21,z+.95),.085,.085)
            b_frame.add_beam((x,21,z+.95),(x,20.1,z+1.9),.085,.085)
    for j in range(5):
        b_white.add_box(0,20.1,-4.4+j*1.9,21.3,.16,.16)
        if j<4:
            b_white.add_box(0,21,-3.45+j*1.9,21.3,.14,.14)
    for side in (-1, 1):
        b_white.add_box(side*10.44,10.94,-1.57,.38,21.45,3.1)
        if side == 1:
            # 慧源楼全景右翼，走廊退至双跑梯后，端部保留红砖实墙。
            b_red.add_box(23, 9.86, -11.7, 24.8, 19.2, 7.8)
            b_red.add_box(29.6, 9.86, -4.9, 11.6, 19.2, 5.8)
            for x in (11, 23.5):
                b_white.add_box(x, 10.9, -1.95, .53, 21.3, .66)
            b_white.add_box(17.25, 21.3, -1.95, 13, .46, .66)
            for fl in range(n_floors):
                y = base_y + fl * floor_h
                b_red.add_box(17.2, y + .13, -4.9, 13.2, .26, 5.8)
                for x in (13, 17, 21):
                    b_glass.add_box(x, y + 1.65, -7.74, 3.18, 2.36, .16)
                for x in (26.7, 32.3):
                    b_glass.add_box(x, y + 1.86, -1.96, 4.18, 2.02, .18)
                    for j in range(-2,3):
                        b_frame.add_box(x+j*.97, y+1.86, -1.84, .075, 2.06, .1)
                for j in range(6):
                    b_glass.add_box(13+j*4, y+1.9, -15.66, 3.1, 2.1, .16)
                if fl == n_floors - 1:
                    break
                for sign, z in ((1,-3.12),(-1,-5.38)):
                    start = y + .24 + (1-sign)*floor_h/4
                    for k in range(16):
                        b_white.add_box(17.25+sign*(k-7.5)*.55, start+(k+1)*floor_h/32, z, .56, .19, 2.16)
                    for off, size, mat in ((-.11,.26,b_red),(.94,.075,b_frame)):
                        b = z if off < 0 else z+1.04
                        mat.add_beam((17.25-sign*4.4,start+off,b),(17.25+sign*4.4,start+off+floor_h/2,b),2.16 if off<0 else .075,size)
                    b_red.add_beam((17.25-sign*4.4,start+.24,z+1.04),(17.25+sign*4.4,start+.24+floor_h/2,z+1.04),.16,.58)
                    for k in range(9):
                        b_frame.add_box(17.25+sign*(k-4)*1.1,start+.48+k*floor_h/16,z+1.04,.06,.94,.06)
                b_red.add_box(12.04,y+.12,-4.26,1.89,.36,4.5)
                b_red.add_box(22.61,y+floor_h/2+.14,-4.26,1.96,.32,4.5)
            b_white.add_box(17.22,19.32,-4.9,13.3,.36,6.1)
            continue
        wx_in = side * 10.6
        wx_out = side * 35.4
        w_cx = (wx_in + wx_out) * 0.5  # ±23.0m
        w_w = abs(wx_out - wx_in)      # 24.8m

        # Solid recessed inner structural core (recessed 0.42m behind front terracotta facade for TRUE window reveals!)
        b_red.add_box(w_cx, (base_y + wall_top) * 0.5, -8.9, w_w - 0.1, wall_top - base_y, 13.3, subdivs=1)
        # Roof slab + terracotta parapet + light concrete coping
        b_red.add_box(w_cx, wall_top + 0.46, -8.7, w_w + 0.12, 0.92, 13.9)
        b_white.add_box(w_cx, parapet_top + 0.08, -8.7, w_w + 0.28, 0.16, 14.1)

        # Front terracotta facade piers & spandrels creating 5 deeply recessed classroom window bays x 5 floors!
        n_bays = 5
        bay_w = (w_w - 1.6) / n_bays  # 4.64m center-to-center
        pier_w = 0.88
        win_w = bay_w - pier_w        # 3.76m crisp wide classroom windows!

        # 6 vertical terracotta structural piers per wing (depth 0.48m projecting out to z=-1.78m!)
        for p in range(n_bays + 1):
            px = (10.6 + 0.8 + p * bay_w) * side
            b_red.add_box(px, (base_y + parapet_top) * 0.5, -2.02, pier_w, parapet_top - base_y, 0.48)
        # Outer & inner vertical corner strips
        b_red.add_box(wx_in + side * 0.40, (base_y + parapet_top) * 0.5, -2.02, 0.82, parapet_top - base_y, 0.48)
        b_red.add_box(wx_out - side * 0.40, (base_y + parapet_top) * 0.5, -2.02, 0.82, parapet_top - base_y, 0.48)

        # Horizontal terracotta spandrel bands between floors + deeply recessed multi-pane white-framed windows!
        for fl in range(n_floors):
            fy0 = base_y + fl * floor_h
            # Spandrel below window (1.12m high) + lintel above (0.36m)
            b_red.add_box(w_cx, fy0 + 0.56, -2.02, w_w, 1.12, 0.48)
            b_red.add_box(w_cx, fy0 + floor_h - 0.18, -2.02, w_w, 0.36, 0.48)
            # Crisp subtle concrete window sill ledge
            b_white.add_box(w_cx, fy0 + 1.13, -1.86, w_w - 0.2, 0.08, 0.22)

            win_y = fy0 + 1.12 + 1.12  # Window height = 2.24m
            win_h = 2.24
            for b_idx in range(n_bays):
                bx = (10.6 + 0.8 + (b_idx + 0.5) * bay_w) * side
                # Recessed reflective dark glass pane at z = -2.18m (0.40m real shadow reveal!)
                use_blind = ((fl * 7 + b_idx * 3 + (1 if side > 0 else 0)) % 9) == 2
                if use_blind:
                    b_blind.add_box(bx, win_y, -2.18, win_w, win_h, 0.08)
                else:
                    b_glass.add_box(bx, win_y, -2.18, win_w, win_h, 0.08)
                # Crisp white multi-pane window frame + 4 vertical mullions + horizontal transom (Video 00:59-01:00!)
                b_frame.add_box(bx, win_y + win_h * 0.5 - 0.04, -2.12, win_w, 0.08, 0.12)
                b_frame.add_box(bx, win_y - win_h * 0.5 + 0.04, -2.12, win_w, 0.08, 0.12)
                b_frame.add_box(bx, win_y + 0.26, -2.12, win_w, 0.065, 0.11)
                for m_i in range(5):
                    mx = bx - win_w * 0.5 + win_w * (m_i / 4.0)
                    b_frame.add_box(mx, win_y, -2.12, 0.065, win_h, 0.11)

                # Neat white wall-mounted AC outdoor condenser boxes seated beside alternating piers (Video 00:59-01:00!)
                if b_idx % 2 == 1 and fl >= 1:
                    ac_x = bx + side * (win_w * 0.5 + 0.14)
                    b_ac.add_box(ac_x, fy0 + 1.02, -1.60, 0.82, 0.56, 0.34)
                    b_dark.add_box(ac_x - side * 0.10, fy0 + 1.02, -1.42, 0.38, 0.38, 0.03)

    # 2. Sculptural Open-Frame Terracotta End-Stairwell Towers with Cantilevered White Zigzag Stairs (Video 00:58!)
    for side in (-1, 1):
        sx = side * 37.9
        sz = -8.2
        # Bold outer terracotta structural stairwell frame (open on the side so white zigzag stairs shine clearly!)
        b_red.add_box(sx, (base_y + parapet_top) * 0.5, sz + 3.0, 5.1, parapet_top - base_y, 0.95)
        b_red.add_box(sx, (base_y + parapet_top) * 0.5, sz - 3.0, 5.1, parapet_top - base_y, 0.95)
        b_red.add_box(sx, parapet_top - 0.48, sz, 5.2, 0.96, 6.95)
        b_white.add_box(sx, parapet_top + 0.08, sz, 5.4, 0.16, 7.15)
        # Cantilevered white concrete zigzag stair flights & landings inside the open terracotta frame
        for fl in range(4):
            y0 = base_y + fl * floor_h
            # Mid-level landing
            b_white.add_box(sx, y0 + floor_h * 0.5, sz - 1.9, 4.4, 0.26, 1.8)
            # Ascending flight A & returning flight B
            b_white.add_beam((sx - side * 0.6, y0 + 0.15, sz + 1.8), (sx - side * 0.6, y0 + floor_h * 0.5, sz - 1.1), 1.45, 0.28)
            b_white.add_beam((sx + side * 0.9, y0 + floor_h * 0.5, sz - 1.1), (sx + side * 0.9, y0 + floor_h, sz + 1.8), 1.45, 0.28)
            # Crisp dark steel handrails along open outer flight
            b_dark.add_beam((sx + side * 1.65, y0 + floor_h * 0.5 + 0.95, sz - 1.1), (sx + side * 1.65, y0 + floor_h + 0.95, sz + 1.8), 0.07, 0.08)

    # 3. Towering Full-Height Recessed 5-Story Glazed Center Atrium + Flanking Pale-Grey Vertical Stair Piers (Video 00:59-01:00!)
    # Left & right vertical pale-grey concrete stair-tower fins with full-height narrow glass strips!
    for side in (-1, 1):
        fx = side * 9.15
        b_white.add_box(fx - side * 1.25, (base_y + parapet_top) * 0.5, -2.25, 0.55, parapet_top - base_y, 1.95)
        b_white.add_box(fx + side * 1.25, (base_y + parapet_top) * 0.5, -2.25, 0.55, parapet_top - base_y, 1.95)
        b_white.add_box(fx, parapet_top - 0.35, -2.25, 3.05, 0.72, 2.05)
        # Tall recessed vertical gridded glass strip running full 5 stories inside each pale-grey fin!
        b_glass.add_box(fx, (base_y + wall_top) * 0.5, -2.42, 2.05, wall_top - base_y - 0.3, 0.18)
        b_frame.add_box(fx, (base_y + wall_top) * 0.5, -2.30, 0.07, wall_top - base_y, 0.14)
        for ty_idx in range(1, 12):
            ty = base_y + ty_idx * 1.68
            if ty < wall_top:
                b_frame.add_box(fx, ty, -2.30, 2.15, 0.07, 0.14)

    # Center Atrium Roof Slab + Side/Back Enclosure
    b_white.add_box(0.0, wall_top + 0.38, -9.2, 16.0, 0.76, 13.6)
    b_red.add_box(0.0, (base_y + wall_top) * 0.5, -15.6, 16.4, wall_top - base_y, 0.85)

    # Full-height Recessed Teal-Blue Gridded Center Curtain Wall (x=-7.65..+7.65, z=-2.95m)
    # Cleanly cutout at ground level (x=-3.75..+3.75, y=0.26..4.15) so interactive teaching portal at (0, 0.26, -3.2) sits 100% open!
    b_glass.add_box(0.0, (4.15 + wall_top) * 0.5, -3.02, 15.3, wall_top - 4.15, 0.22)
    for side in (-1, 1):
        b_glass.add_box(side * 5.70, (base_y + 4.15) * 0.5, -3.02, 3.90, 4.15 - base_y, 0.22)

    # Crisp pale-silver architectural curtain wall mullion grid (6 columns x 10 horizontal transoms!)
    for col in range(-3, 4):
        mx = col * 2.52
        ymin = 4.15 if abs(mx) < 3.6 else base_y
        b_frame.add_box(mx, (ymin + wall_top) * 0.5, -2.86, 0.10, wall_top - ymin, 0.18)
    for row in range(1, 11):
        ty = base_y + row * 1.84
        if ty < 4.15:
            for side in (-1, 1):
                b_frame.add_box(side * 5.70, ty, -2.86, 3.90, 0.09, 0.18)
        elif ty < wall_top:
            b_frame.add_box(0.0, ty, -2.86, 15.35, 0.09, 0.18)

    # Projecting Silver-White Entrance Canopy cleanly framing the interactive portal (Video 00:59-01:00!)
    b_white.add_box(0.0, 4.35, -1.85, 11.4, 0.36, 2.75)
    b_dark.add_box(0.0, 4.35, -0.45, 11.5, 0.38, 0.12)
    for cx in (-5.2, -3.9, 3.9, 5.2):
        b_white.add_box(cx, 2.24, -0.85, 0.34, 3.96, 0.34)

    # 4. Bold Silver-White '慧 源 楼' Facade Signage & Large Circular Royal-Blue NCU Emblem Medallion (Video 00:59-01:00!)
    b_sign.add_quad_plate(
        (-5.6, 12.15, -2.66),
        (5.6, 12.15, -2.66),
        (5.6, 14.95, -2.66),
        (-5.6, 14.95, -2.66),
    )
    # 4.5m circular porcelain rim drum + crisp NCU Camphor Tree 1921 crest medallion mounted directly on curtain wall!
    crest_r = 2.28
    crest_y = 8.95
    b_white.add_tube((0.0, crest_y, -2.86), (0.0, crest_y, -2.62), crest_r + 0.08, crest_r + 0.08, segs=36)
    b_crest.add_quad_plate(
        (-crest_r, crest_y - crest_r, -2.59),
        (crest_r, crest_y - crest_r, -2.59),
        (crest_r, crest_y + crest_r, -2.59),
        (-crest_r, crest_y + crest_r, -2.59),
    )

    # 5. Curved Semicircular 4-Story Pale-Ivory Rear Courtyard Teaching Wing & Open Skybridge (Video 01:01!)
    rear_cz = -8.5
    r_in, r_out = 21.5, 29.8
    rear_h = 15.2
    # Curved solid rear wing split neatly by central glazed stairwell core
    for a0, a1 in ((math.radians(118), math.radians(173)), (math.radians(187), math.radians(242))):
        b_white.add_arc_step_ring(0.0, rear_cz, r_in, r_out, base_y, base_y + rear_h, a0, a1, segs=18, uv_scale=6.0)
        # 4 rhythmic recessed horizontal classroom window ribbons wrapping the curved inner courtyard face
        for fl in range(4):
            wy0 = base_y + 1.15 + fl * 3.60
            b_glass.add_arc_step_ring(0.0, rear_cz, r_in - 0.08, r_in + 0.05, wy0, wy0 + 1.95, a0 + 0.02, a1 - 0.02, segs=18, uv_scale=5.0)
    # Central rear bridge hall & elevated open corridor skybridge linking rear curved wing to main Huiyuan atrium!
    b_white.add_box(0.0, base_y + rear_h * 0.5, -34.2, 8.6, rear_h, 8.8)
    b_white.add_box(0.0, base_y + 4.05, -22.8, 4.4, 0.42, 15.2)
    b_dark.add_box(-2.1, base_y + 4.82, -22.8, 0.09, 1.12, 15.2)
    b_dark.add_box(2.1, base_y + 4.82, -22.8, 0.09, 1.12, 15.2)

    objects = [
        b.build_object(scene)
        for b in (b_red, b_white, b_frame, b_dark, b_glass, b_blind, b_ac, b_sign, b_crest)
    ]
    bake_ao_and_export(scene, objects, 'wisdom_eye.glb', samples=16, ao_lift=0.52, ao_distance=9.0)


if __name__ == '__main__':
    build()
