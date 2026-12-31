import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const profiles = [
  {hair:'#392620',skin:'#f0cfb7',shoes:'#e6d9bf',smile:.08,glance:.18,pace:.98},
  {hair:'#251c1b',skin:'#d3b398',shoes:'#464c51',smile:.13,glance:.24,pace:1.03,glasses:true},
  {hair:'#46332d',skin:'#f2dcc6',shoes:'#8b6351',smile:.05,glance:.15,pace:.94},
  {hair:'#141414',skin:'#d8b498',shoes:'#ced5d1',smile:.18,glance:.22,pace:1.06},
  {hair:'#251f1d',skin:'#edd4bd',shoes:'#3d4f61',smile:.09,glance:.16,pace:1,glasses:true},
  {hair:'#312523',skin:'#f2d5bd',shoes:'#a29e91',smile:.1,glance:.21,pace:.92},
  {hair: '#211a18', skin: '#f6e9df', shoes: '#f6f4ef', smile: .11, glance: .13, pace: .97},
  {hair: '#30221c', skin: '#d4b49c', shoes: '#a5aab1', smile: .06, glance: .23, pace: .91, glasses: true},
  {hair: '#171718', skin: '#ecceb8', shoes: '#e7d5ba', smile: .19, glance: .17, pace: 1.08},
  {hair: '#352821', skin: '#c6a992', shoes: '#687177', smile: .10, glance: .12, pace: 1.02, glasses: true},
  {hair: '#231d1d', skin: '#edd6c6', shoes: '#dcddda', smile: .09, glance: .19, pace: .95},
  {hair: '#41302c', skin: '#f4e0ce', shoes: '#8f827a', smile: .15, glance: .16, pace: 1.05, glasses: true},
];

export function appearanceProfile(index) {
  return index == null ? null : profiles[Math.abs(index) % profiles.length];
}

let glassesGeometry;
const glassesMaterial = new THREE.MeshStandardMaterial({color: '#343331', metalness: .26, roughness: .42});
export function addEyewear(head, female, round) {
  if (!glassesGeometry) {
    glassesGeometry = [false, true].map(isRound => {
      const pieces = [];
      for (const side of [-1, 1]) {
        const rim = new THREE.TorusGeometry(.025, .00165, 6, isRound ? 28 : 20);
        rim.scale(1.05, isRound ? .86 : .7, 1);
        rim.translate(side * .033, 0, 0);
        pieces.push(rim, new THREE.BoxGeometry(.0028, .0035, .099).translate(side * .060, .001, -.048));
      }
      pieces.push(new THREE.BoxGeometry(.019, .0034, .0035).translate(0, .006, .001));
      const geometry = mergeGeometries(pieces);
      pieces.forEach(piece => piece.dispose());
      return geometry;
    });
  }
  const frames = new THREE.Mesh(glassesGeometry[Number(round)], glassesMaterial);
  // 按两套头模眼眶与鼻梁的局部深度留出镜框厚度。
  frames.position.set(0, .085, female ? .109 : .127);
  head.add(frames); return frames;
}

let satchelGeometry;
export function addCanvasSatchel(spine, color) {
  if (!satchelGeometry) {
    const bag = new RoundedBoxGeometry(.224, .239, .107, 1, .025);
    bag.rotateZ(-.13);
    bag.translate(.187, -.30, .062);
    const flap = new RoundedBoxGeometry(.22, .088, .031, 1, .012);
    flap.rotateZ(-.13);
    flap.translate(.187, -.258, .122);
    const strap = new THREE.BoxGeometry(.027, .43, .012).rotateZ(.72).translate(.036, -.055, .128);
    const strapGeometry = strap.toNonIndexed();
    satchelGeometry = mergeGeometries([bag, flap, strapGeometry]);
    [bag, flap, strapGeometry, strap].forEach(part => part.dispose());
  }
  const bag = new THREE.Mesh(satchelGeometry, new THREE.MeshStandardMaterial({color, roughness: .92}));
  spine.add(bag);
}

let helmetGeometry;
export function addCycleHelmet(head, female, color) {
  if (!helmetGeometry) {
    const shell = new THREE.SphereGeometry(1, 14, 7, 0, Math.PI * 2, 0, Math.PI * .48);
    shell.scale(.106, .105, .118);
    shell.translate(0, .133, -.001);
    const rim = new THREE.TorusGeometry(.081, .010, 6, 14);
    rim.rotateX(Math.PI / 2);
    rim.scale(1.19, 1, 1.30);
    rim.translate(0, .137, -.001);
    helmetGeometry = mergeGeometries([shell, rim]);
    shell.dispose();
    rim.dispose();
  }
  const helmet = new THREE.Mesh(helmetGeometry, new THREE.MeshStandardMaterial({
    color, roughness: .53, metalness: .1, side: THREE.DoubleSide,
  }));
  helmet.position.y = female ? -.006 : .012;
  head.add(helmet);
}

const channels = [
  ['mouthSmile', 'mouthSmileLeft', 'mouthSmileRight'],
  ['mouthOpen', 'jawOpen'],
  ['eyeBlinkLeft', 'eyeBlinkRight'],
  ['browInnerUp'],
  ['eyeSquintLeft', 'eyeSquintRight'],
];

export function faceController(model, bones, profile, seed) {
  const bindings = channels.map(() => []);
  model.traverse(mesh => {
    if (!mesh.morphTargetDictionary || !mesh.morphTargetInfluences) return;
    channels.forEach((names, i) => {
      for (const name of names) {
        const index = mesh.morphTargetDictionary[name];
        if (index !== undefined) bindings[i].push([mesh.morphTargetInfluences, index]);
      }
    });
  });
  const offset = (seed ?? 0) * 2.317;
  const period = 3.45 + ((seed ?? 0) % 5) * .39;
  const eyes = [bones.leftEye, bones.rightEye].filter(Boolean).map(eye => [eye, eye.rotation.x, eye.rotation.y]);
  return (time, mode, turn = 0, talk = 0) => {
    const phase = time + offset;
    const focus = ['phone_walk', 'sit_study', 'read'].includes(mode);
    const road = ['cycle', 'scooter', 'driver'].includes(mode);
    const active = mode === 'jog' || mode === 'Run';
    const looking = mode === 'passenger' || mode === 'photo_pose';
    const expression = .5 + .5 * Math.sin(phase * .75);
    const blinkClock=phase+.21*Math.sin(phase*.68)+.17*Math.sin(phase*.23);
    const beat=((blinkClock%period)+period)%period;
    const blinkTime=beat>.29&&Math.sin(Math.floor(phase/period)*7.11)>.84?beat-.29:beat;
    const blink = blinkTime < .18 ? Math.sin(Math.PI * blinkTime / .18) ** 1.3 : 0;
    const smile = (profile?.smile ?? .12) * (.5 + .5 * expression) + (looking ? .055 : 0) + .13*Math.abs(talk);
    const mouth = active ? .095 + .055 * expression : .012 + .024 * expression
      + Math.max(0,talk)*(.12+.073*Math.sin(phase*17)+.035*Math.sin(phase*9));
    const values = [smile * (focus || road ? .38 : 1), mouth, blink, looking ? .13 * expression : .025, focus ? .14 : 0];
    bindings.forEach((targets, i) => {
      for (const [influences, index] of targets) influences[index] = values[i];
    });
    // 视线短暂驻留，再向下一处扫视。读书时沿一行缓慢移动后快速回行。
    const beatEye=phase*.83+.14*Math.sin(phase*.9);
    const step=Math.floor(beatEye);
    const scan=THREE.MathUtils.lerp(Math.sin(step*4.73),Math.sin((step+1)*4.73),
      THREE.MathUtils.smootherstep(beatEye-step,.89,1));
    const line=phase*.52-Math.floor(phase*.52);
    const reading=(line-THREE.MathUtils.smoothstep(line,.89,1))*.088-.036;
    for (const [eye, baseX, baseY] of eyes) {
      eye.rotation.x = baseX + (focus ? .09 : .027 * Math.sin(phase * 1.1));
      eye.rotation.y = baseY + (focus ? reading : .045*scan + THREE.MathUtils.clamp(turn * .22, -.12, .12));
    }
  };
}

// 校园卡挂绳、腕表与头戴耳机。按骨骼局部坐标制作，形状和材质跨人物共享。
const wearables=new Map();
function accessory(parent,key,parts){
  if(!parent)return;
  if(!wearables.has(key)){
    const geo=parts();
    const geometry=mergeGeometries(geo.map(([g,color])=>{
      const rgb=new THREE.Color(color),n=g.attributes.position.count;
      const values=new Float32Array(n*3);
      for(let j=0;j<n;j++)rgb.toArray(values,j*3);
      g.setAttribute('color',new THREE.BufferAttribute(values,3));
      return g;
    }));
    wearables.set(key,new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.59})));
  }
  const mesh=wearables.get(key).clone();
  mesh.userData.detailOnly=true;
  parent.add(mesh);
  return mesh;
}
export function studentWear(b,seed,cap,female){
  const items=[];
  if(seed%4===0&&!cap){
    const phones=accessory(b.head,'phones',()=>{
      const parts=[[new THREE.TorusGeometry(.127,.011,6,20,Math.PI).scale(1,1.29,1).translate(0,.062,.002),0x373b42]];
      for(const d of [-1,1]){
        parts.push([new THREE.CylinderGeometry(.048,.049,.033,14).rotateZ(Math.PI/2).translate(.117*d,.055,.002),0x23252b]);
        parts.push([new THREE.CylinderGeometry(.039,.039,.009,14).rotateZ(Math.PI/2).translate(.135*d,.055,.002),0x818a91]);
      }
      return parts;
    });
    if(phones&&female)phones.scale.setScalar(.96);
    items.push(phones);
  }
  if(seed%3===1){
    items.push(accessory(b.spine2,'pass',()=>[
      ...[-1,1].map(d=>[new THREE.BoxGeometry(.011,.31,.005).rotateZ(-d*.3).rotateX(-.18).translate(.046*d,.031,.152),0x294866]),
      [new THREE.BoxGeometry(.071,.104,.006).translate(0,-.154,.181),0x234767],
      [new THREE.BoxGeometry(.061,.073,.003).translate(0,-.162,.186),0xe6ece7],
      [new THREE.BoxGeometry(.024,.028,.002).translate(-.012,-.149,.189),0x6288a3]
    ]));
  }
  if(seed%2)items.push(accessory(b.lForeArm,'watch',()=>[
    [new THREE.CylinderGeometry(.041,.042,.026,12).translate(0,.215,0),0x32363a],
    [new THREE.BoxGeometry(.014,.038,.035).translate(.04,.215,0),0x737a82]
  ]));
  return items.filter(Boolean);
}
