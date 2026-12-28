"""Blender 4.2 architectural builder for Nanchang University Qianhu Gymnasium (综合体育馆).
Faithfully modeled after the reference Blender video (01:32-01:37) & official NCU 360° VR:
- Double-crest S-wave ribbed silver-zinc vaulted roof with transverse eyebrow curve
- Iconic massive white concrete W/V-shaped diagrid mega-buttress colonnades on both flanks
- Flared white concrete architectural corner portal fins framing the front facade
- Deeply recessed teal-blue gridded glass curtain wall with exact portal cutout at (0, 3.04, 33.58)
- Dual-flight monumental granite stairs, center terraced shrub planter divider, raised podium & golden '体 育 馆' sign
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from lib_arch import reset_scene, make_pbr_material, MeshBucket, bake_ao_and_export


def roof_y(x, z):
    """Exact double-crest S-wave + gentle transverse eyebrow arch matching video 01:32-01:37."""
    # Longitudinal S-wave: soaring front vault (+15m -> 21.8m), sculptural valley (-8.5m -> 14.3m), rear crest (-28.5m -> 18.8m)
    y_long = (
        16.2
        + 5.65 * math.exp(-((z - 15.0) / 20.5) ** 2)
        - 3.55 * math.exp(-((z + 8.5) / 12.2) ** 2)
        + 2.85 * math.exp(-((z + 28.5) / 13.5) ** 2)
    )
    # Gentle transverse arch highest along centerline, curving gracefully downward at left & right corners
    tx = x / 44.6
    y_trans = -2.35 * (tx * tx)
    return y_long + y_trans


def build():
    scene = reset_scene()

    # Materials calibrated for Three.js AgX HDRI lighting + baked Cycles vertex AO
    mat_zinc = make_pbr_material(
        'Gym_SilverZincRoof',
        base_color=(0.86, 0.88, 0.90, 1.0),
        roughness=0.40,
        metallic=0.48,
        diff_tex='gym_zinc_diff.png',
        norm_tex='gym_zinc_norm.png',
        norm_strength=0.85,
        tint_strength=0.45,
    )
    mat_white = make_pbr_material(
        'Gym_WhiteConcrete',
        base_color=(0.91, 0.90, 0.87, 1.0),
        roughness=0.72,
        metallic=0.04,
        diff_tex='concrete_diff.png',
        norm_tex='concrete_norm.png',
        norm_strength=0.65,
        tint_strength=0.55,
    )
    mat_granite = make_pbr_material(
        'Gym_StairGranite',
        base_color=(0.84, 0.82, 0.78, 1.0),
        roughness=0.68,
        metallic=0.03,
        diff_tex='plaza_granite_diff.png',
        norm_tex='plaza_granite_norm.png',
        norm_strength=0.65,
        tint_strength=0.55,
    )
    mat_glass = make_pbr_material(
        'Gym_TealCurtainGlass',
        base_color=(0.30, 0.56, 0.68, 1.0),
        roughness=0.14,
        metallic=0.62,
        diff_tex='curtain_diff.png',
        norm_tex='curtain_norm.png',
        norm_strength=0.35,
        tint_strength=0.72,
        bake_ao=False,
    )
    mat_mullion = make_pbr_material(
        'Gym_DarkMullion',
        base_color=(0.16, 0.21, 0.26, 1.0),
        roughness=0.34,
        metallic=0.72,
    )
    mat_steel = make_pbr_material(
        'Gym_BrushedSteel',
        base_color=(0.80, 0.83, 0.86, 1.0),
        roughness=0.26,
        metallic=0.82,
    )
    mat_shrub = make_pbr_material(
        'Gym_PlanterFoliage',
        base_color=(0.24, 0.44, 0.16, 1.0),
        roughness=0.88,
        metallic=0.0,
    )
    mat_sign = make_pbr_material(
        'Gym_GoldSign',
        base_color=(1.0, 1.0, 1.0, 1.0),
        roughness=0.26,
        metallic=0.78,
        diff_tex='sign_gym.png',
        alpha_mode='CLIP',
        bake_ao=False,
    )

    b_roof = MeshBucket('Gym_RoofShell', mat_zinc, uv_scale=6.0, smooth=True)
    b_white = MeshBucket('Gym_ConcreteStructure', mat_white, uv_scale=5.0, smooth=False)
    b_granite = MeshBucket('Gym_GraniteStairs', mat_granite, uv_scale=4.0, smooth=False)
    b_glass = MeshBucket('Gym_CurtainGlass', mat_glass, uv_scale=7.5, smooth=False)
    b_mullion = MeshBucket('Gym_Mullions', mat_mullion, uv_scale=4.0, smooth=False)
    b_steel = MeshBucket('Gym_SteelRails', mat_steel, uv_scale=3.0, smooth=True)
    b_shrub = MeshBucket('Gym_PlanterShrubs', mat_shrub, uv_scale=2.0, smooth=True)
    b_sign = MeshBucket('Gym_FrontSign', mat_sign, uv_scale=1.0, smooth=False)

    # 1. Double-Crest S-Wave Vaulted Silver-Zinc Roof Shell (x: -44.6..+44.6, z: -38.8..+38.8)
    nx, nz = 24, 34
    grid_top = []
    grid_bot = []
    for iz in range(nz + 1):
        z = -38.8 + 77.6 * (iz / nz)
        row_t, row_b = [], []
        for ix in range(nx + 1):
            x = -44.6 + 89.2 * (ix / nx)
            yt = roof_y(x, z)
            # Slightly thicker cantilevered fascia edge at front/rear/sides (1.65m)
            edge_t = max(abs(x) / 44.6, abs(z) / 38.8)
            thick = 1.15 + 0.55 * (edge_t ** 4)
            row_t.append((x, yt, z))
            row_b.append((x, yt - thick, z))
        grid_top.append(row_t)
        grid_bot.append(row_b)
    b_roof.add_grid_shell(grid_top, grid_bot, u_tile=5.5, v_tile=5.5, smooth=True)

    # Raised 3D Standing-Seam Architectural Roof Ribs running front-to-back across the undulating wave!
    for ix in range(-13, 14):
        rx = ix * 3.32
        for iz in range(28):
            z0 = -38.4 + 76.8 * (iz / 28)
            z1 = -38.4 + 76.8 * ((iz + 1) / 28)
            p0 = (rx, roof_y(rx, z0) + 0.11, z0)
            p1 = (rx, roof_y(rx, z1) + 0.11, z1)
            b_roof.add_beam(p0, p1, 0.14, 0.22, uv_scale=5.0)

    # Crisp White Sculptural Perimeter Fascia Arch Beams along Front, Rear & Both Undulating Sides
    for iz in range(32):
        z0 = -38.8 + 77.6 * (iz / 32)
        z1 = -38.8 + 77.6 * ((iz + 1) / 32)
        for side in (-1, 1):
            fx = side * 44.5
            b_white.add_beam((fx, roof_y(fx, z0) - 0.85, z0), (fx, roof_y(fx, z1) - 0.85, z1), 0.72, 1.85)
    for ix in range(24):
        x0 = -44.6 + 89.2 * (ix / 24)
        x1 = -44.6 + 89.2 * ((ix + 1) / 24)
        for fz in (-38.6, 38.6):
            b_white.add_beam((x0, roof_y(x0, fz) - 0.85, fz), (x1, roof_y(x1, fz) - 0.85, fz), 1.85, 0.92)

    # 2. Iconic Massive White Concrete W/V-Shaped Diagrid Mega-Buttresses along BOTH Left & Right Flanks (Video 01:32-01:36!)
    # Ground continuous plinth beams under both flanks
    for side in (-1, 1):
        b_white.add_box(side * 42.1, 1.35, 0.0, 2.5, 2.1, 76.8, subdivs=1)
        # 5 bold complete W/V zig-zag nodes from z=-36.4 to z=+36.4 (10 sweeping diagonal mega-pillars per flank!)
        n_legs = 10
        z_start, z_end = -36.4, 36.4
        step_z = (z_end - z_start) / n_legs
        bx = side * 42.6
        for i in range(n_legs):
            za = z_start + i * step_z
            zb = z_start + (i + 1) * step_z
            if i % 2 == 0:
                p_low = (bx, 0.45, za)
                p_high = (bx, roof_y(bx, zb) - 0.70, zb)
            else:
                p_low = (bx, 0.45, zb)
                p_high = (bx, roof_y(bx, za) - 0.70, za)
            # Bold white chamfered concrete structural diagonal leg (1.28m wide x 1.35m deep!)
            b_white.add_beam(p_low, p_high, 1.32, 1.28, up_hint=(side, 0.0, 0.0), subdivs=1)
            # Heavy ground concrete plinth boot anchoring each V-valley cleanly to the plaza
            b_white.add_box(bx, 0.85, p_low[2], 1.85, 1.15, 2.25)

        # Signature Outward-Flared Front Corner Concrete Portal Fins framing the front glass facade (Video 01:35-01:37!)
        top_corner_y = roof_y(side * 44.2, 38.2) - 0.75
        b_white.add_beam((side * 41.2, 0.34, 35.8), (side * 44.3, top_corner_y, 38.2), 1.65, 1.45, up_hint=(0, 0, 1))
        b_white.add_beam((side * 41.2, 0.34, 35.8), (side * 41.4, roof_y(side * 41.4, 33.4) - 0.9, 33.4), 1.35, 1.25, up_hint=(0, 0, 1))
        # Rear corner portal frame fin
        top_rear_y = roof_y(side * 44.2, -38.2) - 0.75
        b_white.add_beam((side * 41.2, 0.34, -35.8), (side * 44.3, top_rear_y, -38.2), 1.55, 1.35, up_hint=(0, 0, -1))

    # 3. Deeply Recessed Teal-Blue Gridded Glass Curtain Wall (Front, Rear & Wave-Trimmed Flanks)
    # Main solid concrete ground-level arena plinth core (y=0.34..3.04)
    b_white.add_box(0.0, 1.69, 0.0, 79.4, 2.70, 66.2, subdivs=1)

    # Front glass curtain wall at z=33.15 — split cleanly around portal cutout (x=-3.7..+3.7, y=3.04..5.95)
    # Upper continuous front glass wall (y=5.95..roof) contoured smoothly to the curved front eyebrow arch!
    f_nx, f_ny = 26, 4
    fg_top = []
    fg_bot = []
    for iy in range(f_ny + 1):
        row_f, row_b = [], []
        for ix in range(f_nx + 1):
            x = -39.4 + 78.8 * (ix / f_nx)
            ymax = roof_y(x, 33.2) - 1.05
            y = 5.95 + (ymax - 5.95) * (iy / f_ny)
            row_f.append((x, y, 33.22))
            row_b.append((x, y, 32.85))
        fg_top.append(row_f)
        fg_bot.append(row_b)
    b_glass.add_grid_shell(fg_top, fg_bot, u_tile=7.8, v_tile=6.8, smooth=False)

    # Lower left & right front glass wings flanking the portal opening (x=-39.4..-3.75 and +3.75..+39.4, y=3.04..5.98)
    for side in (-1, 1):
        b_glass.add_box(side * 21.58, 4.51, 33.04, 35.65, 2.94, 0.36)

    # Front crisp aluminum curtain wall mullions & transoms
    for col in range(-14, 15):
        mx = col * 2.81
        ymax = roof_y(mx, 33.2) - 1.05
        ymin = 5.95 if abs(mx) < 3.65 else 3.04
        b_mullion.add_box(mx, (ymin + ymax) * 0.5, 33.30, 0.09, ymax - ymin, 0.18)
    for ty in (4.50, 5.95, 8.20, 10.45, 12.70, 14.95):
        if ty < 5.95:
            for side in (-1, 1):
                b_mullion.add_box(side * 21.58, ty, 33.30, 35.65, 0.10, 0.20)
        else:
            b_mullion.add_box(0.0, ty, 33.30, 78.9, 0.10, 0.20)

    # Rear glass curtain wall (z=-33.15) contoured to rear roof wave
    rg_top, rg_bot = [], []
    for iy in range(5):
        row_f, row_b = [], []
        for ix in range(20):
            x = -39.4 + 78.8 * (ix / 19)
            ymax = roof_y(x, -33.2) - 1.05
            y = 3.04 + (ymax - 3.04) * (iy / 4)
            row_f.append((x, y, -32.85))
            row_b.append((x, y, -33.22))
        rg_top.append(row_f)
        rg_bot.append(row_b)
    b_glass.add_grid_shell(rg_top, rg_bot, u_tile=7.8, v_tile=6.8, smooth=False)
    for col in range(-12, 13):
        mx = col * 3.25
        ymax = roof_y(mx, -33.2) - 1.05
        b_mullion.add_box(mx, (3.04 + ymax) * 0.5, -33.30, 0.09, ymax - 3.04, 0.18)

    # Left & Right Wave-Trimmed Side Curtain Walls (x = ±39.35, z = -33.2..+33.2)
    for side in (-1, 1):
        sg_out, sg_in = [], []
        for iy in range(5):
            r_o, r_i = [], []
            for iz in range(25):
                z = -33.2 + 66.4 * (iz / 24)
                ymax = roof_y(side * 39.35, z) - 1.05
                y = 3.04 + (ymax - 3.04) * (iy / 4)
                r_o.append((side * 39.40, y, z))
                r_i.append((side * 39.05, y, z))
            sg_out.append(r_o)
            sg_in.append(r_i)
        if side > 0:
            b_glass.add_grid_shell(sg_out, sg_in, u_tile=7.5, v_tile=6.8, smooth=False)
        else:
            b_glass.add_grid_shell(sg_in, sg_out, u_tile=7.5, v_tile=6.8, smooth=False)
        for iz in range(-12, 13):
            mz = iz * 2.74
            ymax = roof_y(side * 39.35, mz) - 1.05
            b_mullion.add_box(side * 39.46, (3.04 + ymax) * 0.5, mz, 0.18, ymax - 3.04, 0.09)
        for ty in (5.8, 8.8, 11.8):
            b_mullion.add_box(side * 39.46, ty, 0.0, 0.20, 0.10, 66.4)

    # 4. Raised Front Concrete Podium Terrace + Colonnade Bays Flanking the Monumental Stairs (Video 01:36!)
    landing_top = 3.04
    landing_front = 36.6
    for side in (-1, 1):
        # Upper podium deck flanking the main landing (x = ±17.2..±40.2, z = 33.0..36.6)
        b_white.add_box(side * 28.7, landing_top - 0.28, 34.8, 23.0, 0.56, 3.6)
        # Sleek white concrete balustrade parapet along podium front edge
        b_white.add_box(side * 28.7, landing_top + 0.45, 36.45, 22.8, 0.90, 0.26)
        # Shadowed colonnade ground columns supporting the cantilevered podium (Video 01:36!)
        for cx in (19.5, 25.0, 30.5, 36.0):
            b_white.add_box(side * cx, 1.56, 36.15, 0.68, 2.44, 0.68)
        # Recessed shadowy ground-floor service wall under podium terrace
        b_mullion.add_box(side * 28.7, 1.56, 33.45, 22.2, 2.44, 0.28)

    # 5. Exact-Match Monumental Dual-Flight Granite Stairs & Center Terraced Planter Divider (Video 01:35-01:37!)
    stair_count = 15
    stair_rise = 0.18
    stair_run = 0.48
    stair_w = 15.6
    stair_cx = 9.2
    # Main upper landing slab
    b_granite.add_box(0.0, landing_top * 0.5, 34.9, 34.4, landing_top, 3.4, subdivs=1)
    # Dual flights (exact step heights matching terrain addLocalDeck in landmarks.js!)
    for sx in (-stair_cx, stair_cx):
        for i in range(stair_count):
            step_top = 0.34 + (i + 1) * stair_rise
            z_front = landing_front + (stair_count - i) * stair_run
            z_back = landing_front + (stair_count - i - 1) * stair_run
            b_granite.add_box(sx, step_top * 0.5, (z_front + z_back) * 0.5, stair_w, step_top, stair_run + 0.04)

    # Central stepped white concrete planter divider + lush sculpted evergreen shrub clusters (Video 01:36!)
    for i in range(stair_count):
        step_top = 0.34 + (i + 1) * stair_rise
        z_mid = landing_front + (stair_count - i - 0.5) * stair_run
        b_white.add_box(0.0, step_top * 0.5, z_mid, 2.4, step_top, stair_run + 0.04)
    for k in range(5):
        tz = landing_front + 0.9 + k * 1.42
        base_y = landing_top - (tz - landing_front) * (stair_rise / stair_run)
        b_white.add_box(0.0, base_y + 0.24, tz, 2.1, 0.52, 1.28)
        # Layered organic shrub foliage tufts
        for dx, dz, rad in ((0.0, 0.0, 0.56), (-0.52, 0.18, 0.42), (0.52, -0.16, 0.42)):
            b_shrub.add_cylinder(dx, base_y + 0.58, tz + dz, rad * 0.85, rad * 0.55, 0.48, segs=8)

    # Sleek Stainless Handrails & Vertical Balusters
    for hx in (-17.15, -1.30, 1.30, 17.15):
        p_top = (hx, landing_top + 0.92, landing_front + 0.1)
        p_bot = (hx, 0.34 + 0.92, landing_front + stair_count * stair_run)
        b_steel.add_tube(p_top, p_bot, 0.055, 0.055, segs=8)
        b_steel.add_tube((hx, landing_top + 0.52, landing_front + 0.1), (hx, 0.34 + 0.52, landing_front + stair_count * stair_run), 0.032, 0.032, segs=6)
        for p_idx in range(6):
            t = p_idx / 5.0
            pz = landing_front + 0.15 + t * (stair_count * stair_run - 0.3)
            py = landing_top * (1 - t) + 0.34 * t
            b_steel.add_tube((hx, py, pz), (hx, py + 0.92, pz), 0.04, 0.04, segs=6)

    # 6. Projecting Entrance Canopy Framing the Real Interactive Glass Portal + Golden '体 育 馆' Sign (Video 01:36!)
    b_white.add_box(0.0, landing_top + 2.94, 34.15, 16.8, 0.42, 2.15)
    for cx in (-8.0, -4.0, 4.0, 8.0):
        b_white.add_box(cx, landing_top + 1.42, 33.75, 0.36, 2.84, 0.46)
    # 4 Slim Pedestrian Bollard Lanterns flanking the upper entry landing (seen in Video 01:36!)
    for lx in (-12.5, -6.5, 6.5, 12.5):
        b_steel.add_tube((lx, landing_top, 35.8), (lx, landing_top + 2.65, 35.8), 0.075, 0.06, segs=8)
        b_white.add_box(lx, landing_top + 2.75, 35.8, 0.32, 0.24, 0.32)

    # Golden "体  育  馆" lettering plate mounted cleanly over entrance curtain wall
    b_sign.add_quad_plate(
        (-8.2, 7.65, 33.46),
        (8.2, 7.65, 33.46),
        (8.2, 11.45, 33.46),
        (-8.2, 11.45, 33.46),
    )

    objects = [
        b.build_object(scene)
        for b in (b_roof, b_white, b_granite, b_glass, b_mullion, b_steel, b_shrub, b_sign)
    ]
    bake_ao_and_export(scene, objects, 'gym_arena.raw.glb', samples=16, ao_lift=0.52, ao_distance=9.0)


if __name__ == '__main__':
    build()
