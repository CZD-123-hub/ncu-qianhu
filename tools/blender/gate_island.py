"""门外道路一侧半环细节，底面与实体碰撞由 landmarks 保留。"""
from math import pi, cos, sin, hypot
from random import Random


def build_island(plan, part, compact):
    bed = plan['forecourt']
    rng = Random(284)
    n = bed['steps']
    z0 = bed['z']

    def arc(key, r, width, y, count, gap):
        def point(a, d):
            return (d*sin(a), y, z0-d*cos(a))
        for i in range(count):
            a = pi*(i/count-.5)+gap/(2*r)
            b = pi*((i+1)/count-.5)-gap/(2*r)
            part(key).add_quad_plate(point(a,r), point(b,r), point(b,r+width), point(a,r+width))

    # 航拍 00:08，入口同心嵌线与内沿暖色铺地。外沿接原石材压边。
    for r in (2.1, 4.6, 7.35, 9.6):
        arc('Slate', r, .052, .163, n if compact else 2*n, .004)
        if not compact:
            arc('Granite', r+.057, .093, .164, 2*n, .012)
    arc('Ash', bed['inner']-.98, .79, .161, n, .019)
    for radius in (bed['inner'],bed['outer']):
        arc('Granite', radius-.146, .292, .337, n, .026)
    arc('Slate', bed['outer']+.23, .086, .158, n, .015)

    # 草根嵌入草毡，窄叶略向外弯。留出基座、灌木及路缘。
    for i in range(74 if compact else 266):
        a = rng.uniform(-1.5,1.5)
        r = rng.choice([12,22])+rng.uniform(-.39,.39)
        x,z = r*sin(a),z0-r*cos(a)
        if abs(x)<4.6 and abs(z+12)<4.2:
            continue
        if any(hypot(x-b['x'],z-b['z'])<1.4*b['size'] for b in plan['islandShrubs']):
            continue
        for j in range(3 if compact else 5):
            t = j*2.4+a
            h = rng.uniform(.056,.155)
            w = rng.uniform(.009,.023)
            def leaf(u,v,y):
                return (x+u*cos(t)-v*sin(t), .294+y, z+u*sin(t)+v*cos(t))
            part('Young' if j%3 else 'Laurel').add_quad_plate(
                leaf(0,-w,0),leaf(.034,-w*.64,h*.78),leaf(.12,0,h),leaf(.024,w,h*.48))
