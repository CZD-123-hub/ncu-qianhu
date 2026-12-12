import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { batchStaticContainer } from './perfOptimizer.js';
import { getSoftContactAoTexture } from './photoRealShader.js';

const rubber = new THREE.MeshStandardMaterial({color: '#24272b', roughness: .88});
const alloy = new THREE.MeshStandardMaterial({color: '#aeb8bf', metalness: .62, roughness: .36});
const dark = new THREE.MeshStandardMaterial({color: '#30383b', roughness: .64});
const cushion = new THREE.MeshStandardMaterial({color: '#242529', roughness: .84});
const headlight = new THREE.MeshStandardMaterial({color: '#eef5ff', emissive: '#dbeafe', emissiveIntensity: .32});
const reflector = new THREE.MeshStandardMaterial({color: '#a51f24', emissive: '#b32228', emissiveIntensity: .3});
const contact = new THREE.MeshBasicMaterial({
  map: getSoftContactAoTexture(), transparent: true, opacity: .38, depthWrite: false,
  polygonOffset: true, polygonOffsetFactor: -2,
});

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
export function makeCampusTwoWheeler(color, scooter) {
  const group = new THREE.Group();
  group.rotation.order = 'YXZ';
  const paint = new THREE.MeshStandardMaterial({color, roughness: .38, metalness: .25});
  const frontZ = -.57, rearZ = .54;
  const radius = scooter ? .24 : .275;
  const tireWidth = scooter ? .044 : .025;
  const tires = new THREE.TorusGeometry(radius - tireWidth, tireWidth, 8, 20);
  tires.rotateY(Math.PI / 2);
  const rim = new THREE.TorusGeometry(radius - 2 * tireWidth, .013, 5, 18);
  rim.rotateY(Math.PI / 2);
  function wheel(parent, y, z) {
    const wheel = anchor(parent, 0, y, z);
    mesh(wheel, tires, rubber, 0, 0, 0, true);
    mesh(wheel, rim, alloy, 0, 0, 0);
    const hub = mesh(wheel, new THREE.CylinderGeometry(scooter ? .087 : .043, scooter ? .087 : .043, .10, 10), dark, 0, 0, 0);
    hub.rotation.z = Math.PI / 2;
    const spokeLength = (radius - 2 * tireWidth) * 2;
    for (let i = 0; i < (scooter ? 3 : 6); i++) {
      box(wheel, alloy, .016, spokeLength, scooter ? .023 : .009, 0, 0, 0).rotation.x = i * Math.PI / (scooter ? 3 : 6);
    }
    batchStaticContainer(wheel);
    wheel.userData.noBatch = true;
    return wheel;
  }

  const fork = anchor(group, 0, 0, frontZ);
  const frontWheel = wheel(fork, radius, 0);
  const rearWheel = wheel(group, radius, rearZ);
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
  box(fork, dark, .15, .06, .087, 0, handleY - .025, handleZ - .024, .019);
  box(fork, headlight, .127, .037, .018, 0, handleY - .028, handleZ - .069, .008);
  box(group, reflector, .145, .041, .023, 0, .46, .734, .011);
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
    const crank = [0, .305, -.09], steering = [0, .69, -.51], seatTube = [0, .70, .19];
    tube(group, paint, .034, crank, steering);
    tube(group, paint, .023, crank, seatTube);
    tube(group, paint, .019, seatTube, [0, radius, rearZ]);
    tube(group, dark, .017, crank, [0, radius, rearZ]);
    tube(group, alloy, .02, seatTube, [0, .795, .22]);
    box(group, cushion, .189, .059, .30, 0, .805, .20, .027, true);
    for (const side of [-1, 1]) {
      const pivot = anchor(group, 0, crank[1], crank[2]);
      pivot.userData.noBatch = true;
      tube(pivot, alloy, .012, [side * .075, 0, 0], [side * .075, 0, -.135]);
      const plate = anchor(pivot, side * .133, 0, -.135);
      box(plate, rubber, .117, .027, .088, 0, 0, 0, .008);
      box(plate, reflector, .088, .012, .012, 0, 0, .042);
      pedals.push({pivot, plate, side, target: anchor(plate, 0, .071, .032)});
    }
    feet = pedals.map(pedal => pedal.target);
    saddleY = .8345;
  }
  const shadow = mesh(group, new THREE.PlaneGeometry(.87, 1.91), contact, 0, .02, 0);
  shadow.rotation.x = -Math.PI / 2;
  shadow.userData.noBatch = true;
  batchStaticContainer(fork);
  fork.userData.noBatch = true;
  batchStaticContainer(group);

  return {group, fork, frontWheel, rearWheel, radius, saddleY, pedals, grips, feet};
}
