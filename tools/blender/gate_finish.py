"""门区近景套件。局部坐标与正门组共享，结构和通行边界沿用原场景。"""
from math import sin, cos, hypot, atan2, pi
from random import Random


def finish(name, plan, box, part, cylinder, compact):
    if name == 'gate-island':
        from gate_island import build_island
        build_island(plan,part,compact)
        return
    rng = Random(281)
    guard = plan['guard']
    if name == 'arcade':
        for bay in plan['bays']:
            p, q = bay['p'], bay['q']
            if compact and bay['red'] and abs(q['x'])>45:
                continue
            dx, dz = q['x']-p['x'], q['z']-p['z']
            length = hypot(dx, dz)
            rot = atan2(-dz, dx)
            red, top, width = bay['red'], bay['top'], bay['width']
            def panel(key, u, y, d, w, h, depth):
                box(key, p['x']+u*cos(rot)+d*sin(rot), y,
                    p['z']-u*sin(rot)+d*cos(rot), w, h, depth, rot_y=rot)
            # 正面和背面梁底凹缝及上檐滴水。保留红廊现有英文字和花岗岩。
            for face in (-1,1):
                panel('Reveal' if not red else 'Slate',length/2,top-.335,face*1.164,
                      length-.04,.051,.058)
                panel('Granite' if not red else 'Wine',length/2,top-2.39,face*1.09,
                      length-.05,.046,.19)
                if not red:
                    n = round(length/1.88)
                    for i in range(n):
                        for j in range(2):
                            panel('Pearl' if (i+j)%4==0 else 'Porcelain',
                                  (i+.5)*length/n,top-.86-1.01*j,face*1.163,
                                  length/n-.018,.99,.036)
                        panel('Porcelain',(i+.5)*length/n,top-4.84,face*1.063,
                              length/n-.018,1.26,.036)
                # 柱脚包边与竖板。顶面不越过已有矮墙和路缘。
                b = bay['b']
                def pier(key, u, y, v, w, h, d):
                    box(key,q['x']+u*cos(b)-v*sin(b),y,q['z']+u*sin(b)+v*cos(b),
                        w,h,d,rot_y=-b)
                pier('Slate',0,.62,1.30*face,width+.24,.031,.046)
                if red:
                    for j in range(1,6):
                        pier('Wine',0,.68+1.54*j,1.158*face,width-.03,.026,.023)
                else:
                    for j in range(6):
                        for k in (-1,1):
                            pier('Pearl' if (j+k)%5==0 else 'Porcelain',k*width/4,
                                 1.50+1.65*j,face*1.163,width/2-.016,1.63,.04)
        # 门柱底座分块与毛面防溅带，深色接触压边不盖住铭牌。
        for side in (-1,1):
            for f in (-1,1):
                x=side*12.9
                for j in range(4):
                    box('Granite',x+(j-1.5)*1.21,.426,-82+f*1.623,1.196,.344,.028)
                box('Reveal',x,.246,-82+f*1.618,4.86,.045,.042)
                box('Granite',x+f*2.496,.426,-82,.028,.344,3.1)
                # 侧面三块基座压边与正面齐高，保留柱身原有分板。
                for k in (-1,1):
                    box('Reveal',x+f*2.511,.426,-82+k*.51,.012,.332,.018)
                box('Reveal',x+f*2.49,.246,-82,.046,.045,3.16)
                box('Granite',x+f*2.42,.612,-82,.18,.024,3.17)
        return

    def surface(key,x,y,z,w,d):
        # 贴在既有实体上的薄面，只导出可见顶面，释放草叶预算。
        a,b=w/2,d/2
        part(key).add_quad_plate((x-a,y,z+b),(x+a,y,z+b),(x+a,y,z-b),(x-a,y,z-b))

    for side in (-1,1):
        # 岗亭侧窗防雨檐、铝框和防溅勒脚，保持行人通道。
        for x,w,d in ((side*8,5.8,5),(side*23,4.3,7)):
            # 沿递件口两侧设滑窗与窗下清水分缝，中心净宽保持 0.86 米。
            for face in (-1,1):
                z=guard+face*(d/2+.025)
                for sign in (-1,1):
                    for offset in (.46,w*.33):
                        box('Zinc',x+sign*offset,2.17,z,.048,1.11,.084)
                    box('Blue',x+sign*(w/2-.18),.8,z,.21,.66,.052)
                box('Blue',x,.54,z,w-.12,.13,.054)
                box('Zinc',x,2.43,z,w-.18,.052,.074)
                if not compact:
                    for i in range(3):
                        box('Reveal',x,2.54+i*.076,z,w-.19,.024,.092)
            for face in (-1,1):
                edge=x+face*(w/2+.018)
                box('Zinc',edge,2.695,guard,.113,.06,d-.14)
                box('Granite',edge,.537,guard,.05,.114,d-.11)
                for k in range(-3,4,2 if compact else 1):
                    box('Zinc',edge,1.94,guard+k*d/8,.055,1.32,.033)
                for j in range(5):
                    box('Ivory',edge+face*.04,2.49+j*.047,guard,.164,.021,d-.18,rot_z=-face*.23)
        # 绿篱外沿每块压顶与排水口错位，车行道标线及斑马线留白。
        for j in range(26):
            z=-104.25-1.5*j
            for offset in (9.19,12.81):
                surface('Granite',side*offset,.526,z,.16,1.485)
        for z in (-102,-123,-132,-158):
            x=side*15.2
            cylinder('Zinc',x,.222,z,.332,.012,24)
            cylinder('Slate',x,.231,z,.29,.01,24)
            for k in range(-3,4):
                surface('Zinc',x,.240,z+k*.062,.39-.012*k*k,.014)
        # 车道外沿雨水口的沉槽和铸铁框，沿用原格栅。
        for z in (-151,-136,-113,-92):
            x=side*19.92
            for f in (-1,1):
                surface('Slate',x+f*.195,.224,z,.03,.72)
                surface('Zinc',x,.225,z+f*.348,.36,.024)
        # 00:19 中央草坪两边保留石边。成簇的窄叶由根部向外弯，草尖不侵入步道。
        for i in range(49 if compact else 134):
            z=-139.36+31*(i+rng.random())/(49 if compact else 134)
            x=side*(4.14+.19*sin(z*1.3)+.09*rng.random())
            for j in range(3 if compact else 4):
                a=rng.random()*2*pi
                h=.065+.102*rng.random()+.025*sin(z*1.3)
                w=.009+.012*rng.random()
                def blade(t,b,y):
                    return (x+t*sin(a)+b*cos(a),.513+y,z+t*cos(a)-b*sin(a))
                mesh=part('Young' if j==1 else 'Laurel')
                mesh.add_quad_plate(blade(0,-w,0),blade(h*.29,-w*.72,h*.77),
                                    blade(h*.87,0,h),blade(h*.18,w,h*.46))
        # 棕榈的老叶鞘呈螺旋上升，阴面为断叶基部，轮廓贴合现有树干。
        for z in (-106,-117,-128,-139):
            for j in range(0,54,2 if compact else 1):
                a=j*2.40+z
                r=.295+.067*j/54
                def husk(u,h,v):
                    return (side*11+sin(a)*(r+v)+cos(a)*u,5.38+j*.021+h,
                            z+cos(a)*(r+v)-sin(a)*u)
                tip=.095+rng.random()*.045
                mesh=part('Ash')
                for f in (-1,1):
                    points=[husk(0,-.162,-.068),husk(f*.082,-.024,-.007),
                            husk(f*.033,tip,.026),husk(0,.078,.061)]
                    mesh.add_quad_plate(*(points if f>0 else points[::-1]))
        # 花池内侧伸至人行道的常绿阔叶，用折面和两种叶色区分新梢。
        for i in range(41 if compact else 124):
            z=-104-rng.random()*37.8
            outer=i%4==0
            x=side*(12.66 if outer else 9.34)
            x+=.025*sin(z*1.5)
            for j in range(5):
                a=side*(1 if outer else -1)*(.98*rng.random()-.49)*pi
                if (side<0) != outer:
                    a+=pi
                w=.034+rng.random()*.032
                l=.12+rng.random()*.19
                h=(-.42 if j in (1,3) else .26)*(.38+rng.random()*.62)
                def leaf(t,b,y):
                    return (x+cos(a)*t+sin(a)*b,1.022+y,z+sin(a)*t-cos(a)*b)
                mesh=part('Young' if j==0 else 'Laurel')
                root=leaf(0,0,0)
                mid=leaf(l*.48,0,max(.018,h*.76))
                tip=leaf(l,0,h*.66)
                mesh.add_quad_plate(root,mid,tip,leaf(l*.47,w,max(-.028,h*.62)))
                mesh.add_quad_plate(root,leaf(l*.47,-w,max(-.028,h*.62)),tip,mid)
