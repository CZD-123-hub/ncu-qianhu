import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { batchStaticContainer } from './perfOptimizer.js';
import { getSoftContactAoTexture } from './photoRealShader.js';

const rubber = new THREE.MeshStandardMaterial({color: '#24272b', roughness: .88});
const alloy = new THREE.MeshStandardMaterial({color: '#aeb8bf', metalness: .62, roughness: .36});
const dark = new THREE.MeshStandardMaterial({color: '#30383b', roughness: .64});
const cushion = new THREE.MeshStandardMaterial({color: '#242529', roughness: .84});
const headlight = new THREE.MeshStandardMaterial({color: '#eef5ff', emissive: '#dbeafe', emissiveIntensity: .32});
const reflector = new THREE.MeshStandardMaterial({color: '#a51f24', emissive: '#b32228', emissiveIntensity: .3});
const fender = new THREE.MeshStandardMaterial({color: '#30383b', roughness: .65, side: THREE.DoubleSide});
let contact;

function ring(radius, thickness, segments) {
  return new THREE.TorusGeometry(radius, thickness, 5, segments).rotateY(Math.PI / 2);
}

function chainring(radius, teeth) {
  const outline = new THREE.Shape();
  const pitch = Math.PI * 2 / teeth;
  for (let i = 0; i < teeth * 4; i++) {
    const a = i * pitch / 4;
    const toothRadius = i % 4 === 1 || i % 4 === 2 ? radius : radius - .007;
    const x = Math.cos(a) * toothRadius, y = Math.sin(a) * toothRadius;
    if (i === 0) outline.moveTo(x, y);
    else outline.lineTo(x, y);
  }
  outline.closePath();
  const centre = new THREE.Path();
  centre.absarc(0, 0, radius - .019, 0, Math.PI * 2, true);
  outline.holes.push(centre);
  return new THREE.ExtrudeGeometry(outline, {depth: .008, bevelEnabled: false, curveSegments: 12})
    .translate(0, 0, -.004).rotateY(Math.PI / 2);
}

function wheelFender(parent, material, radius, width, x, y, z) {
  const arc = new THREE.CylinderGeometry(radius, radius, width, 14, 1, true, .28, 2.58);
  mesh(parent, arc.rotateZ(Math.PI / 2), material, x, y, z);
}

function makeBasket(parent, x, y, z, width, depth, height) {
  const basket = anchor(parent, x, y, z);
  box(basket, dark, width * .82, .012, depth * .82, 0, 0, 0);
  for (const side of [-1, 1]) {
    const bx = side * width / 2, bz = side * depth / 2;
    tube(basket, dark, .009, [bx, height, -depth / 2], [bx, height, depth / 2]);
    tube(basket, dark, .009, [-width / 2, height, bz], [width / 2, height, bz]);
    for (let i = -2; i <= 2; i++) {
      tube(basket, dark, .0045, [bx * .82, 0, i * depth * .195], [bx, height, i * depth * .23]);
      tube(basket, dark, .0045, [i * width * .195, 0, bz * .82], [i * width * .23, height, bz]);
    }
  }
}

function mesh(parent, geometry, material, x, y, z, shadow = false) {
  const part = new THREE.Mesh(geometry, material);
  part.position.set(x, y, z);
  part.castShadow = shadow;
  parent.add(part);
  return part;
}

function box(parent, material, w, h, d, x, y, z, radius = 0, shadow = false) {
  const geometry = radius ? new RoundedBoxGeometry(w, h, d, 2, radius) : new THREE.BoxGeometry(w, h, d);
  return mesh(parent, geometry, material, x, y, z, shadow);
}

function tube(parent, material, radius, start, end) {
  const a = new THREE.Vector3(...start), b = new THREE.Vector3(...end);
  const direction = b.clone().sub(a);
  const part = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, direction.length(), 7), material);
  part.position.copy(a).lerp(b, .5);
  part.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  parent.add(part);
}

function anchor(parent, x, y, z) {
  const point = new THREE.Object3D();
  point.position.set(x, y, z);
  parent.add(point);
  return point;
}

// Vehicle and rider roots face -Z. Grips and pedals carry their own pose targets as they move.
export function makeCampusTwoWheeler(color, scooter, parked = false) {
  const group = new THREE.Group();
  group.rotation.order = 'YXZ';
  const paint = new THREE.MeshStandardMaterial({color, roughness: .38, metalness: .25});
  const frontZ = -.57, rearZ = .54;
  const radius = scooter ? .24 : .275;
  const tireWidth = scooter ? .044 : .025;
  const tires = new THREE.TorusGeometry(radius - tireWidth, tireWidth, scooter ? 8 : 6, scooter ? 20 : 24);
  tires.rotateY(Math.PI / 2);
  const rim = ring(radius - 2 * tireWidth, scooter ? .013 : .009, 22);
  function wheel(parent, y, z, rear = false) {
    const wheel = anchor(parent, 0, y, z);
    mesh(wheel, tires, rubber, 0, 0, 0, true);
    mesh(wheel, rim, alloy, 0, 0, 0);
    const hub = mesh(wheel, new THREE.CylinderGeometry(scooter ? .087 : .043, scooter ? .087 : .043, .10, 10), dark, 0, 0, 0);
    hub.rotation.z = Math.PI / 2;
    if (scooter) {
      const spokeLength = (radius - 2 * tireWidth) * 2;
      for (let i = 0; i < 3; i++) box(wheel, alloy, .016, spokeLength, .023, 0, 0, 0).rotation.x = i * Math.PI / 3;
    } else {
      const sidewall = ring(radius - .017, .0025, 24);
      for (const side of [-1, 1]) {
        mesh(wheel, sidewall, dark, side * .016, 0, 0);
        const count = parked ? 8 : 14;
        for (let n = 0; n < count; n++) {
          const a = n * Math.PI * 2 / count;
          tube(wheel, alloy, .0023, [side * .035, .038 * Math.cos(a + .85), .038 * Math.sin(a + .85)],
            [0, (radius - .042) * Math.cos(a), (radius - .042) * Math.sin(a)]);
        }
      }
      box(wheel, reflector, .018, .019, .074, 0, .168, 0, .005);
      if (rear) mesh(wheel, chainring(.049, 14), dark, .084, 0, 0);
      const rotor = new THREE.CylinderGeometry(rear ? .049 : .064, rear ? .049 : .064, .009, 12);
      mesh(wheel, rotor.rotateZ(Math.PI / 2), alloy, rear ? .073 : .064, 0, 0);
    }
    batchStaticContainer(wheel);
    wheel.userData.noBatch = true;
    return wheel;
  }

  const fork = anchor(group, 0, 0, frontZ);
  const frontWheel = wheel(fork, radius, 0);
  const rearWheel = wheel(group, radius, rearZ, true);
  const handleY = scooter ? 1.095 : 1.045;
  const handleZ = scooter ? .241 : .25;
  const bar = anchor(fork, 0, handleY, handleZ);
  tube(fork, alloy, .019, [-.26, handleY, handleZ], [.26, handleY, handleZ]);
  tube(fork, alloy, .026, [0, radius + .1, 0], [0, handleY, handleZ]);
  const grips = [];
  for (const side of [-1, 1]) {
    const x = side * .224;
    tube(bar, rubber, .024, [side * .179, 0, 0], [side * .266, 0, 0]);
    tube(bar, alloy, .008, [side * .18, -.016, -.013], [side * .26, -.019, -.071]);
    grips.push(anchor(bar, x, .036, .043));
    tube(fork, dark, .016, [side * .06, radius, 0], [side * .039, radius + .23, .022]);
  }
  if (scooter) {
    box(fork, dark, .15, .06, .087, 0, handleY - .025, handleZ - .024, .019);
    box(fork, headlight, .127, .037, .018, 0, handleY - .028, handleZ - .069, .008);
    box(group, reflector, .145, .041, .023, 0, .46, .734, .011);
  } else {
    box(fork, dark, .065, .042, .082, 0, handleY - .045, handleZ - .030, .015);
    box(fork, headlight, .049, .027, .013, 0, handleY - .045, handleZ - .074, .005);
    mesh(fork, new THREE.SphereGeometry(.022, 9, 5, 0, Math.PI * 2, 0, Math.PI / 2),
      alloy, -.128, handleY + .013, handleZ);
  }
  const pedals = [];
  let feet;
  let saddleY;
  if (scooter) {
    box(group, paint, .36, .135, .67, 0, .244, -.02, .064, true);
    box(group, rubber, .31, .024, .49, 0, .32, -.06, .01);
    for (let i = 0; i < 5; i++) box(group, dark, .26, .008, .012, 0, .333, -.24 + i * .09);
    box(group, paint, .27, .48, .17, 0, .555, -.448, .075, true).rotation.x = .16;
    box(group, paint, .325, .32, .56, 0, .449, .46, .105, true);
    box(group, dark, .286, .064, .36, 0, .655, .26, .03, true);
    box(group, cushion, .30, .097, .43, 0, .705, .225, .046, true);
    box(group, dark, .16, .09, .31, 0, .362, .53, .043);
    box(fork, paint, .126, .047, .29, 0, radius * 2 + .019, .017, .021);
    const basket = anchor(fork, 0, .77, -.106);
    box(basket, dark, .296, .018, .216, 0, -.072, 0, .008);
    for (const x of [-.147, .147]) {
      tube(basket, dark, .012, [x, .078, -.106], [x, .078, .106]);
      for (const z of [-.103, -.05, 0, .05, .103]) tube(basket, dark, .007, [x * .9, -.07, z], [x, .078, z]);
    }
    for (const z of [-.106, .106]) {
      tube(basket, dark, .012, [-.147, .078, z], [.147, .078, z]);
      for (const x of [-.1, -.05, 0, .05, .1]) tube(basket, dark, .007, [x, -.07, z * .88], [x, .078, z]);
    }
    feet = [-1, 1].map(side => anchor(group, side * .126, .406, .01));
    saddleY = .753;
  } else {
    const crank = [0, .305, -.09];
    const headBottom = [0, .61, -.485], headTop = [0, .795, -.435], seatTube = [0, .732, .214];
    tube(group, paint, .032, crank, headBottom);
    tube(group, paint, .027, [0, .66, .185], headTop);
    tube(group, paint, .026, crank, seatTube);
    tube(group, paint, .031, headBottom, headTop);
    for (const side of [-1, 1]) {
      const rearDropout = [side * .057, radius, rearZ];
      tube(group, paint, .014, seatTube, rearDropout);
      tube(group, paint, .016, [side * .045, crank[1], crank[2]], rearDropout);
      tube(fork, paint, .019, [0, .65, .085], [side * .064, radius, 0]);
      tube(group, alloy, .0045, rearDropout, [side * .043, .54, .64]);
    }

    tube(group, alloy, .019, seatTube, [0, .795, .22]);
    tube(group, dark, .013, [-.064, .781, .29], [-.026, .779, .105]);
    tube(group, dark, .013, [.064, .781, .29], [.026, .779, .105]);
    box(group, cushion, .184, .058, .18, 0, .805, .254, .026, true);
    box(group, cushion, .085, .045, .19, 0, .808, .145, .020, true);
    box(group, reflector, .075, .036, .024, 0, .639, .294, .011);
    wheelFender(group, fender, radius + .024, .082, 0, radius, rearZ);
    wheelFender(fork, fender, radius + .022, .076, 0, radius, 0);
    box(fork, dark, .032, .046, .041, .072, radius + .052, -.012, .007);
    makeBasket(fork, 0, .683, -.093, .32, .252, .152);
    tube(fork, alloy, .012, [0, .61, .085], [0, .683, -.15]);

    const cable = new THREE.CatmullRomCurve3([
      new THREE.Vector3(.19, handleY - .015, handleZ - .04),
      new THREE.Vector3(.09, .89, .036),
      new THREE.Vector3(.018, .734, -.025),
      new THREE.Vector3(.062, .338, 0),
    ]);
    mesh(fork, new THREE.TubeGeometry(cable, 10, .0037, 4, false), rubber, 0, 0, 0);
    // 传动侧位于骑手右方。曲柄继续带动脚踏和齿盘，链条沿齿盘与后轮轴布置。
    const driveX = .069;
    tube(group, dark, .012, [driveX, .404, crank[2]], [driveX, .322, rearZ]);
    tube(group, dark, .009, [driveX, .206, crank[2]], [driveX, .226, rearZ]);
    box(group, paint, .031, .042, .55, driveX + .009, .375, .177, .015).rotation.x = .13;
    if (parked) tube(group, alloy, .011, [-.06, .31, .107], [-.192, .017, .202]);
    for (const side of [-1, 1]) {
      const pivot = anchor(group, 0, crank[1], crank[2]);
      if (side > 0) {
        mesh(pivot, chainring(.098, 32), alloy, driveX, 0, 0);
        for (let i = 0; i < 3; i++) box(pivot, alloy, .012, .166, .018, driveX, 0, 0).rotation.x = i * Math.PI / 3;
        pivot.rotation.x = Math.PI;
      }
      tube(pivot, alloy, .012, [side * .075, 0, 0], [side * .075, 0, -.135]);
      const plate = anchor(pivot, side * .133, 0, -.135);
      box(plate, rubber, .117, .027, .088, 0, 0, 0, .008);
      plate.rotation.x = -pivot.rotation.x;
      box(plate, reflector, .088, .012, .012, 0, 0, .042);
      plate.userData.noBatch = true;
      batchStaticContainer(pivot);
      pivot.userData.noBatch = true;
      pedals.push({pivot, plate, side, target: anchor(plate, 0, .071, .032)});
    }
    feet = pedals.map(pedal => pedal.target);
    saddleY = .8345;
  }
  if (!parked) {
    contact ??= new THREE.MeshBasicMaterial({
      map: getSoftContactAoTexture(), transparent: true, opacity: .38, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -2,
    });
    const shadow = mesh(group, new THREE.PlaneGeometry(.87, 1.91), contact, 0, .02, 0);
    shadow.rotation.x = -Math.PI / 2;
    shadow.userData.noBatch = true;
  }
  batchStaticContainer(fork);
  fork.userData.noBatch = true;
  batchStaticContainer(group);

  return {group, paint, fork, frontWheel, rearWheel, radius, saddleY, pedals, grips, feet};
}

// Freeze the shared bicycle at rest and group it by material for parking-row instancing.
export function makeParkedBicycleParts() {
  const {group, paint} = makeCampusTwoWheeler('#ffffff', false, true);
  group.updateMatrixWorld(true);
  const groups = new Map();
  group.traverse(part => {
    if (!part.isMesh) return;
    if (!groups.has(part.material)) groups.set(part.material, []);
    const geometry = part.geometry.index ? part.geometry.toNonIndexed() : part.geometry.clone();
    groups.get(part.material).push(geometry.applyMatrix4(part.matrixWorld));
  });
  return Array.from(groups, ([material, geometries]) => {
    const geometry = mergeGeometries(geometries);
    geometries.forEach(part => part.dispose());
    return {geometry, material, tinted: material === paint};
  });
}

// 远景保留两个轮圈、车架、车把与鞍座。轮轴和近景共用尺寸。
const distantGeometry=new Map();
export function distantCycle(scooter=false){
  if(distantGeometry.has(scooter))return distantGeometry.get(scooter);
  const parts=[];
  const r=scooter?.24:.275;
  for(const z of [-.57,.54])
    parts.push(new THREE.TorusGeometry(r-.036,.036,4,12).rotateY(Math.PI/2).translate(0,r,z));
  const bar=(w,h,d,y,z,angle=0)=>parts.push(new THREE.BoxGeometry(w,h,d).rotateX(angle).translate(0,y,z));
  bar(scooter?.29:.065,scooter?.16:.064,1.05,.32,0);
  bar(.06,.83,.064,.64,-.49,.23);
  bar(.56,.05,.05,1.036,-.4);
  bar(scooter?.31:.054,.55,scooter?.46:.055,.55,.19,-.15);
  bar(scooter?.36:.2,.086,.34,.805,.155);
  if(!scooter)bar(.046,.056,.76,.56,-.11,.46);
  const geo=mergeGeometries(parts);
  distantGeometry.set(scooter,geo);
  return geo;
}
