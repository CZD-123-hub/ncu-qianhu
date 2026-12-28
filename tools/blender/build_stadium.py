"""Blender 4.2 architectural builder for Nanchang University Baifan Stadium (白帆体育场).
Faithfully modeled after the reference Blender video (01:23-01:30) & official NCU 360° VR:
- Full 360° oval concrete stadium bowl wrapping the exact 400m athletics track (straight=84.39m, r=36.5m)
- West 11-tier main grandstand with recessed vomitory tunnels, VIP press-box & crimson '爱国 自强 创新 唯实' banner
- Iconic 9-bay sculptural white Y-branched tree columns + curved tubular space-truss ribs + pillowed PTFE 'White Sail' canopy
- Ribbed precast-concrete west service facade, blue/sand/terracotta curved seating tiers, trackside dugouts & 4 lattice floodlight towers
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from lib_arch import reset_scene, make_pbr_material, MeshBucket, bake_ao_and_export


STRAIGHT = 84.39
HALF_S = STRAIGHT * 0.5  # 42.195m


def build():
    scene = reset_scene()

    mat_concrete = make_pbr_material(
        'St_CastConcrete',
        base_color=(0.86, 0.85, 0.82, 1.0),
        roughness=0.80,
        metallic=0.03,
        diff_tex='concrete_diff.png',
        norm_tex='concrete_norm.png',
        norm_strength=0.72,
        tint_strength=0.50,
    )
    mat_dark_conc = make_pbr_material(
        'St_DarkConcrete',
        base_color=(0.30, 0.32, 0.35, 1.0),
        roughness=0.84,
        metallic=0.05,
    )
    mat_sail = make_pbr_material(
        'St_WhiteSailMembrane',
        base_color=(1.0, 1.0, 1.0, 1.0),
        roughness=0.42,
        metallic=0.02,
        diff_tex='membrane_diff.png',
        norm_tex='membrane_norm.png',
        norm_strength=0.35,
        tint_strength=0.25,
        emissive_color=(0.94, 0.96, 1.0),
        emissive_strength=0.16,
        double_sided=True,
        bake_ao=False,
    )
    mat_steel = make_pbr_material(
        'St_WhiteSteelTruss',
        base_color=(0.92, 0.93, 0.95, 1.0),
        roughness=0.30,
        metallic=0.68,
    )
    mat_galv = make_pbr_material(
        'St_GalvTower',
        base_color=(0.66, 0.70, 0.74, 1.0),
        roughness=0.34,
        metallic=0.78,
    )
    mat_seat_tan = make_pbr_material(
        'St_SeatsTerracottaTan',
        base_color=(0.76, 0.56, 0.42, 1.0),
        roughness=0.64,
        metallic=0.04,
    )
    mat_seat_blue = make_pbr_material(
        'St_SeatsSteelBlue',
        base_color=(0.48, 0.62, 0.72, 1.0),
        roughness=0.62,
        metallic=0.04,
    )
    mat_seat_sand = make_pbr_material(
        'St_SeatsWarmSand',
        base_color=(0.82, 0.70, 0.44, 1.0),
        roughness=0.66,
        metallic=0.04,
    )
    mat_glass = make_pbr_material(
        'St_PressGlass',
        base_color=(0.14, 0.24, 0.34, 1.0),
        roughness=0.12,
        metallic=0.70,
        bake_ao=False,
    )
    mat_dugout = make_pbr_material(
        'St_BlueDugout',
        base_color=(0.14, 0.32, 0.58, 1.0),
        roughness=0.35,
        metallic=0.32,
    )
    mat_banner = make_pbr_material(
        'St_MottoBanner',
        base_color=(1.0, 1.0, 1.0, 1.0),
        roughness=0.38,
        metallic=0.10,
        diff_tex='sign_stadium_motto.png',
        emissive_color=(0.35, 0.12, 0.08),
        emissive_strength=0.18,
        bake_ao=False,
    )
    mat_lamp = make_pbr_material(
        'St_FloodLamp',
        base_color=(0.98, 0.97, 0.94, 1.0),
        roughness=0.22,
        metallic=0.2,
        emissive_color=(1.0, 0.96, 0.85),
        emissive_strength=0.35,
        bake_ao=False,
    )

    b_conc = MeshBucket('St_BowlConcrete', mat_concrete, uv_scale=6.0, smooth=False)
    b_dark = MeshBucket('St_VomitoriesAndTrim', mat_dark_conc, uv_scale=4.0, smooth=False)
    b_sail = MeshBucket('St_WhiteSails', mat_sail, uv_scale=8.0, smooth=True)
    b_truss = MeshBucket('St_SpaceTrussSteel', mat_steel, uv_scale=4.0, smooth=True)
    b_galv = MeshBucket('St_FloodlightTowers', mat_galv, uv_scale=4.0, smooth=True)
    b_tan = MeshBucket('St_SeatsTan', mat_seat_tan, uv_scale=3.0, smooth=False)
    b_blue = MeshBucket('St_SeatsBlue', mat_seat_blue, uv_scale=3.0, smooth=False)
    b_sand = MeshBucket('St_SeatsSand', mat_seat_sand, uv_scale=3.0, smooth=False)
    b_glass = MeshBucket('St_PressBoxGlass', mat_glass, uv_scale=4.0, smooth=False)
    b_dugout = MeshBucket('St_Dugouts', mat_dugout, uv_scale=3.0, smooth=False)
    b_banner = MeshBucket('St_RedBanner', mat_banner, uv_scale=1.0, smooth=False)
    b_lamp = MeshBucket('St_FloodLamps', mat_lamp, uv_scale=1.0, smooth=False)

    # 1. West Main Grandstand (11 Stepped Tiers, Vomitory Portals, Press Box & Crimson Motto Banner — Video 01:26-01:29!)
    # Front parapet wall along west straight
    b_conc.add_box(-52.9, 1.05, 0.0, 0.85, 2.1, 108.0)
    # 11 crisp stepped tiers rising west from x=-53.4 to x=-71.0 (y=1.6m..12.6m)
    for t in range(11):
        tx = -54.1 - t * 1.55
        th = 1.65 + t * 1.00
        # Full concrete deck
        b_conc.add_box(tx, th * 0.5, 0.0, 1.62, th, 106.0)
        # Continuous seating bench strip on each tier (warm terracotta-tan center z=-32..+32, muted blue/sand ends)
        if t < 10:
            # Center terracotta-tan section (split by center aisle & 2 vomitory bays)
            for z0, z1 in ((-31.0, -23.5), (-18.5, -1.8), (1.8, 18.5), (23.5, 31.0)):
                b_tan.add_box(tx + 0.12, th + 0.24, (z0 + z1) * 0.5, 0.65, 0.42, z1 - z0)
            # Outer sand-yellow sections (z=-51..-33 and +33..+51)
            for z0, z1 in ((-51.0, -33.0), (33.0, 51.0)):
                b_sand.add_box(tx + 0.12, th + 0.24, (z0 + z1) * 0.5, 0.65, 0.42, z1 - z0)

    # 2 Recessed Dark Vomitory Tunnel Entrances flanking center main stand (clearly seen in Video 01:27-01:29!)
    for vz in (-21.0, 21.0):
        b_conc.add_box(-60.8, 7.6, vz, 3.8, 3.2, 4.4)
        b_dark.add_box(-58.8, 6.7, vz, 0.55, 2.5, 3.4)

    # Blue trackside team dugout shelters at front edge of west stand (Video 01:28-01:29!)
    for dz in (-26.0, 26.0):
        b_dugout.add_box(-51.5, 1.35, dz, 1.9, 2.1, 7.2)
        b_dark.add_box(-51.0, 1.25, dz, 1.1, 1.75, 6.6)

    # West Rear Service Building & Ribbed Precast Concrete Exterior Facade (Video 01:23-01:24!)
    b_conc.add_box(-72.8, 7.6, 0.0, 3.8, 15.2, 108.0, subdivs=1)
    # Rhythmic exterior architectural concrete buttress fins along rear wall (x=-75.0)
    for rz in range(-9, 10):
        b_conc.add_box(-75.1, 7.6, rz * 5.75, 1.15, 15.2, 0.72)
    # Upper cornice coping beam along rear wall
    b_conc.add_box(-73.4, 15.4, 0.0, 5.2, 0.65, 110.0)

    # Central Press Box & VIP Balcony + Iconic Crimson '爱国 自强 创新 唯实' Banner (Video 01:27-01:29!)
    b_conc.add_box(-69.8, 15.6, 0.0, 6.2, 4.4, 39.0)
    b_glass.add_box(-66.6, 15.2, 0.0, 0.35, 2.6, 35.0)
    # Raised crimson banner housing & sign mounted prominently at front of press box facing +X (pitch)!
    b_dark.add_box(-66.2, 15.6, 0.0, 0.55, 3.35, 36.8)
    b_banner.add_quad_plate(
        (-65.90, 14.05, 18.2),
        (-65.90, 14.05, -18.2),
        (-65.90, 17.15, -18.2),
        (-65.90, 17.15, 18.2),
    )

    # 2. Iconic 9-Bay Sculptural White Y-Tree Columns + Curved Space-Truss Ribs + Pillowed 'White Sail' Canopy (Video 01:24-01:30!)
    n_bays = 9
    bay_z = 12.2  # 9 * 12.2 = 109.8m sweeping right across the whole main grandstand!
    z_origin = -n_bays * bay_z * 0.5

    def sail_surface_y(x, z_local_frac):
        """Parametric double-curved pillowed White Sail membrane height (x from -75.5 rear to -45.5 front cantilever).
        z_local_frac in [-1, +1] across one sail bay: arches high in the middle of each bay like billowing wind sails!"""
        u = (x - (-75.5)) / 30.0  # 0 at rear (-75.5) -> 1 at front cantilevered lip (-45.5)
        # Graceful sweeping arc rising from rear eave (16.4m) up to grand high crown (24.5m) then curving forward to 21.8m
        y_arch = 16.4 + 5.2 * u + 4.4 * math.sin(u * math.pi)
        # Pillowed transverse sail billow across each bay (2.05m arch rise between valley trusses!)
        pill = (1.0 - z_local_frac * z_local_frac) * (1.15 + 1.15 * math.sin(u * math.pi * 0.85))
        return y_arch + pill

    # 9 Continuous Double-Curved White PTFE Sail Membrane Vaults
    for bay in range(n_bays):
        zb0 = z_origin + bay * bay_z
        grid_t = []
        grid_b = []
        nu, nv = 12, 10
        for iv in range(nv + 1):
            vf = iv / nv
            zf = vf * 2.0 - 1.0  # -1..+1
            z = zb0 + vf * bay_z
            row_t, row_b = [], []
            for iu in range(nu + 1):
                uf = iu / nu
                # Scalloped curved front tension edge (slightly pulled inward in middle of each bay like real tensioned cables!)
                x_front = -45.2 - (1.0 - zf * zf) * 1.45
                x = -75.5 + uf * (x_front - (-75.5))
                yt = sail_surface_y(x, zf)
                row_t.append((x, yt, z))
                row_b.append((x, yt - 0.14, z))
            grid_t.append(row_t)
            grid_b.append(row_b)
        b_sail.add_grid_shell(grid_t, grid_b, u_tile=7.5, v_tile=7.5, smooth=True)

    # 10 Sculptural White Y-Branched Tree Columns + Arched Tubular Steel Spatial Trusses (Video 01:27-01:30!)
    for idx in range(n_bays + 1):
        zt = z_origin + idx * bay_z
        # Main vertical cylindrical white steel column rising cleanly through the upper stand deck
        col_x = -67.8
        b_truss.add_tube((col_x, 10.5, zt), (col_x, 18.4, zt), 0.44, 0.38, segs=10)
        # Sculptural branching Y-tree diagonal steel arms fanning front, back, left & right to cradle the roof trusses!
        b_truss.add_tube((col_x, 17.6, zt), (-56.5, sail_surface_y(-56.5, -1.0) - 0.9, zt), 0.24, 0.18, segs=8)
        b_truss.add_tube((col_x, 17.6, zt), (-73.2, sail_surface_y(-73.2, -1.0) - 0.5, zt), 0.24, 0.18, segs=8)
        if idx < n_bays:
            b_truss.add_tube((col_x, 17.8, zt), (-62.5, sail_surface_y(-62.5, 0.0) - 0.8, zt + bay_z * 0.42), 0.18, 0.14, segs=8)
        if idx > 0:
            b_truss.add_tube((col_x, 17.8, zt), (-62.5, sail_surface_y(-62.5, 0.0) - 0.8, zt - bay_z * 0.42), 0.18, 0.14, segs=8)

        # Curved tubular steel spatial arch truss (upper & lower chords + diagonal zig-zag web struts!)
        n_seg = 9
        pts_up = []
        pts_lo = []
        for k in range(n_seg + 1):
            uf = k / n_seg
            xk = -75.5 + uf * 30.3
            y_up = sail_surface_y(xk, -1.0) - 0.12
            truss_d = 0.55 + 0.95 * math.sin(uf * math.pi)
            pts_up.append((xk, y_up, zt))
            pts_lo.append((xk, y_up - truss_d, zt))
        for k in range(n_seg):
            b_truss.add_tube(pts_up[k], pts_up[k + 1], 0.18, 0.18, segs=8)
            b_truss.add_tube(pts_lo[k], pts_lo[k + 1], 0.16, 0.16, segs=8)
            b_truss.add_tube(pts_up[k], pts_lo[k + 1], 0.09, 0.09, segs=6)
            b_truss.add_tube(pts_lo[k], pts_up[k + 1], 0.09, 0.09, segs=6)
        # Longitudinal tension purlin tying adjacent bays near front lip
        if idx < n_bays:
            b_truss.add_tube((-46.2, sail_surface_y(-46.2, -1.0) - 0.25, zt), (-46.2, sail_surface_y(-46.2, -1.0) - 0.25, zt + bay_z), 0.13, 0.13, segs=6)
            b_truss.add_tube((-60.5, sail_surface_y(-60.5, -1.0) - 0.95, zt), (-60.5, sail_surface_y(-60.5, -1.0) - 0.95, zt + bay_z), 0.15, 0.15, segs=6)

    # 3. East Straight & Curved North/South Oval Bowl Concrete Stands (Video 01:23-01:28!)
    # East straight 6-tier stand (x = +53.0..+63.0, z = -42.2..+42.2) — pale sand-yellow seating!
    b_conc.add_box(53.0, 0.85, 0.0, 0.75, 1.7, STRAIGHT + 1.0)
    for t in range(6):
        tx = 53.8 + t * 1.48
        th = 1.35 + t * 0.85
        b_conc.add_box(tx, th * 0.5, 0.0, 1.55, th, STRAIGHT + 0.5)
        b_sand.add_box(tx - 0.12, th + 0.22, 0.0, 0.62, 0.38, STRAIGHT - 2.0)
    # Crisp east exterior perimeter bowl retaining wall
    b_conc.add_box(62.8, 3.6, 0.0, 1.15, 7.2, STRAIGHT + 1.5)

    # Curved North (z = -42.195) & South (z = +42.195) 6-tier oval bowl bends — muted sky-blue seating (Video 01:24-01:27!)
    # South curve spans angles [-pi/2 .. +pi/2] around +Z; North curve spans [pi/2 .. 3*pi/2] around -Z!
    # Leave narrow clean spectator entry openings at South-center (a in -0.07..+0.07) & North-center (a in pi-0.07..pi+0.07)
    curve_banks = [
        # South curve (center z = +HALF_S)
        (HALF_S, -math.pi * 0.5, -0.09, 14, b_blue),
        (HALF_S, 0.09, math.pi * 0.5, 14, b_blue),
        # North curve (center z = -HALF_S)
        (-HALF_S, math.pi * 0.5, math.pi - 0.09, 14, b_blue),
        (-HALF_S, math.pi + 0.09, math.pi * 1.5, 14, b_blue),
    ]
    for cz, a0, a1, segs, seat_bucket in curve_banks:
        # Inner concrete retaining lip
        b_conc.add_arc_step_ring(0.0, cz, 52.6, 53.35, 0.0, 1.55, a0, a1, segs=segs, uv_scale=6.0)
        for t in range(6):
            r_in = 53.3 + t * 1.48
            r_out = r_in + 1.54
            th = 1.35 + t * 0.85
            b_conc.add_arc_step_ring(0.0, cz, r_in, r_out, 0.0, th, a0, a1, segs=segs, uv_scale=6.0)
            seat_bucket.add_arc_step_ring(0.0, cz, r_in + 0.18, r_in + 0.82, th, th + 0.36, a0 + 0.02, a1 - 0.02, segs=segs, uv_scale=4.0)
        # Smooth continuous outer curved precast-concrete bowl wall
        b_conc.add_arc_step_ring(0.0, cz, 62.2, 63.35, 0.0, 7.15, a0, a1, segs=segs, uv_scale=6.0)

    # 4. Four Tall Galvanized Stadium Floodlight Towers (Video 01:24-01:30!)
    for fx, fz in ((-58.0, -72.0), (58.0, -72.0), (-58.0, 72.0), (58.0, 72.0)):
        # Tapered concrete base collar + 31m tapered galvanized tubular steel mast
        b_conc.add_cylinder(fx, 0.85, fz, 1.05, 0.88, 1.7, segs=12)
        b_galv.add_tube((fx, 1.6, fz), (fx, 31.0, fz), 0.68, 0.34, segs=12)
        # Yaw toward center pitch (0, 0)
        yaw = math.atan2(-fx, -fz)
        sa, ca = math.sin(yaw), math.cos(yaw)
        # Service platform & top structural lamp frame tilted downward 20 deg toward pitch
        b_galv.add_box(fx, 30.8, fz, 5.6, 0.35, 1.15, rot_y=yaw)
        b_galv.add_box(fx + sa * 0.25, 32.8, fz + ca * 0.25, 5.8, 3.6, 0.42, rot_x=0.30, rot_y=yaw)
        # Crisp bright floodlight lamp matrix panel
        b_lamp.add_box(fx + sa * 0.48, 32.72, fz + ca * 0.48, 5.1, 2.95, 0.18, rot_x=0.30, rot_y=yaw)

    objects = [
        b.build_object(scene)
        for b in (b_conc, b_dark, b_sail, b_truss, b_galv, b_tan, b_blue, b_sand, b_glass, b_dugout, b_banner, b_lamp)
    ]
    bake_ao_and_export(scene, objects, 'stadium.raw.glb', samples=16, ao_lift=0.54, ao_distance=10.0)


if __name__ == '__main__':
    build()
