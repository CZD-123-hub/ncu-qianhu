import {promenadeLoop} from './campusAxis.js';
import {gateAnchor,gateRadius} from './entranceProfile.js';
import {DayPlan,waitForPartner} from './dayPlan.js';
import {CampusRoster} from './campusRhythm.js';
import {torsoShape} from './bodyShape.js';
import {lockerStop,stopDistance,visitLocker} from './lockerStop.js';
import { classFlow, crossingAhead, followFriend, mealRush } from './campusRhythm.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { fitFeet } from './footing.js';
import { walkingPaths } from './walkingPaths.js';
import { runningLine } from './athletics.js';
import { studentWear, addCanvasSatchel, addCycleHelmet, addEyewear, appearanceProfile, faceController } from './characterAppearance.js';
import { motionController, steer, walkingArms, activityPose, vehiclePose } from './motion.js';
import { distantCycle, makeCampusTwoWheeler } from './campusTransport.js';
import { benches, readers, seatPose } from './seating.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { getSoftContactAoTexture } from './photoRealShader.js';

let _fabricNormalTex = null;
function getFabricNormalTex() {
  if (_fabricNormalTex) return _fabricNormalTex;
  const S = 128;
  const data = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      // Fine cotton fleece / denim twill micro-weave normal map eliminating smooth plastic avatar look!
      const weaveX = Math.sin((x + y * 0.5) * 1.57) * 18;
      const weaveY = Math.cos((y - x * 0.5) * 1.57) * 18;
      const idx = (y * S + x) * 4;
      data[idx] = Math.round(128 + weaveX);
      data[idx + 1] = Math.round(128 + weaveY);
      data[idx + 2] = 248;
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, S, S);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 14);
  tex.generateMipmaps=true;
  tex.minFilter=THREE.LinearMipmapLinearFilter;
  tex.magFilter=THREE.LinearFilter;
  tex.needsUpdate = true;
  _fabricNormalTex = tex;
  return tex;
}

/**
 * Shared loader & factory for modern realistic 3D humans (male + female ReadyPlayerMe avatars
 * retargeted with relaxed civilian Xbot Idle / Walk / Run skeletal animations):
 * - Independent SkinnedMesh + AnimationMixer per character via SkeletonUtils.clone()
 * - Distinct jacket/pants color tinting per pedestrian (keeping skin & hair 100% natural)
 */
export class CharacterSystem {
  constructor() {
    this.models = { male: null, female: null };
    this.pedestrians = [];
    this.cyclists = [];
    this.pedGroup = new THREE.Group();
    this.pedGroup.name = 'campus-pedestrians';
    this.pedGroup.userData.noBatch = true;
    this.maxActiveNpcs = 30;
  }

  /**
   * Creates a lightweight realistic campus backpack mesh mounted to Spine2 bone (1 merged geometry!).
   */
  _createBackpackMesh(colorHex = '#2c3e50') {
    if (!this._packGeo) {
      // 圆角包身、前袋、织带和拉链合为一份几何，保留布料法线所需的 UV。
      const parts=[];
      const part=(w,h,d,x,y,z,r,tint)=>{
        const g=new RoundedBoxGeometry(w,h,d,1,r);
        g.translate(x,y,z);
        const colors=new Float32Array(g.attributes.position.count*3).fill(tint);
        g.setAttribute('color',new THREE.BufferAttribute(colors,3));
        parts.push(g);
      };
      part(.255,.335,.135,0,-.09,-.157,.047,1);
      part(.21,.146,.055,0,-.154,-.22,.025,.82);
      part(.18,.008,.009,0,-.11,-.247,.003,.29);
      part(.012,.033,.009,.071,-.123,-.253,.003,2.3);
      for(const side of [-1,1]){
        part(.041,.287,.105,side*.094,-.053,-.058,.019,.64);
        part(.014,.04,.018,side*.038,.084,-.152,.006,.5);
      }
      part(.09,.014,.018,0,.101,-.152,.006,.5);
      this._packGeo=mergeGeometries(parts);
    }
    const mat = new THREE.MeshStandardMaterial({
      color: colorHex, vertexColors:true,
      normalMap: getFabricNormalTex(),
      normalScale: new THREE.Vector2(0.4, 0.4),
      roughness: 0.90,
      metalness: 0.04,
      envMapIntensity: 0.25,
    });
    const m = new THREE.Mesh(this._packGeo, mat);
    m.castShadow = false;
    m.receiveShadow = true;
    return m;
  }

  async load() {
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    const loadOne = async (url) => {
      const gltf = await loader.loadAsync(url);
      const clips = {};
      for (const clip of gltf.animations || []) clips[clip.name] = clip;
      return { template: gltf.scene, clips };
    };
    const [male, female] = await Promise.all([
      loadOne('./props/character.glb'),
      loadOne('./props/character_f.glb').catch(() => null),
    ]);
    this.models.male = male;
    this.models.female = female || male;
  }

  /**
   * Creates a lightweight realistic campus rain umbrella mounted cleanly overhead on Spine2
   * so all walking campus students automatically open colorful umbrellas whenever weather === 'rain' (v22 #4)!
   */
  _createUmbrellaMesh(colorHex = '#1d4ed8') {
    if (!this._umbCanopyGeo) {
      // 伞顶、弧面和下沿共用几何体，伞骨分片保留折线。
      const canopy = new THREE.LatheGeometry(
        [[.56,.62],[.46,.73],[.27,.81],[.045,.85],[0,.865]].map(([r,h])=>new THREE.Vector2(r,h)),12);
      this._umbCanopyGeo = canopy;
      // 伞杆伸至顶帽，握把和支撑骨合成一次绘制。
      const parts=[new THREE.CylinderGeometry(.006,.008,.88,8).translate(0,.44,0),
        new THREE.CylinderGeometry(.015,.017,.15,9).translate(0,.037,0)];
      for(let i=0;i<6;i++){
        const rib=new THREE.CylinderGeometry(.003,.003,.335,4);
        rib.rotateZ(-Math.atan2(.27,.196)).translate(.135,.708,0).rotateY(i*Math.PI/3);
        parts.push(rib);
      }
      this._umbShaftGeo=mergeGeometries(parts);
      parts.forEach(g=>g.dispose());
      this._umbShaftMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.45, metalness: 0.65 });
    }
    const g = new THREE.Group();
    g.position.set(-.18,.005,.19);
    g.rotation.set(-.15,0,-.12);
    const canopyMat = new THREE.MeshStandardMaterial({
      color: colorHex, roughness: 0.42, metalness: 0.06, side: THREE.DoubleSide, envMapIntensity: 0.85,
    });
    const canopy = new THREE.Mesh(this._umbCanopyGeo, canopyMat);
    const shaft = new THREE.Mesh(this._umbShaftGeo, this._umbShaftMat);
    g.add(canopy, shaft);
    g.visible = false;
    return g;
  }

  /**
   * Creates a sleek campus baseball cap mounted cleanly on Head bone (+Z visor forward in model space — v23 #8!)
   */
  _createCapMesh(colorHex = '#1e293b') {
    if (!this._capGeo) {
      const dome = new THREE.SphereGeometry(0.105, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.52);
      dome.translate(0, 0.095, -0.005);
      const brim = new THREE.CylinderGeometry(0.095, 0.10, 0.014, 10, 1, false, -Math.PI * 0.42, Math.PI * 0.84);
      brim.scale(1.0, 1.0, 1.35);
      brim.translate(0, 0.102, 0.075);
      const parts = [dome, brim].map((g) => g.toNonIndexed());
      let tv = 0;
      for (const p of parts) tv += p.attributes.position.count;
      const pArr = new Float32Array(tv * 3), nArr = new Float32Array(tv * 3);
      let off = 0;
      for (const p of parts) {
        pArr.set(p.attributes.position.array, off);
        nArr.set(p.attributes.normal.array, off);
        off += p.attributes.position.count * 3;
      }
      this._capGeo = new THREE.BufferGeometry();
      this._capGeo.setAttribute('position', new THREE.BufferAttribute(pArr, 3));
      this._capGeo.setAttribute('normal', new THREE.BufferAttribute(nArr, 3));
    }
    const m = new THREE.Mesh(this._capGeo, new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.85 }));
    return m;
  }

  /**
   * Creates an independent animated human instance facing local -Z (matching PlayerController & Vehicles).
   * Tints ONLY jacket/pants outfit materials so skin, hair & face stay 100% natural!
   */
  createInstance({ variant = 'male', topTint = null, bottomTint = null, scale = 0.98, castShadow = true, backpackColor = null, umbrellaColor = null, capColor = null, propMode = null, appearance = null, helmetColor = null, satchelColor = null } = {}) {
    const pack = this.models[variant] || this.models.male;
    if (!pack?.template) return null;

    const root = new THREE.Group();
    root.userData.noBatch = true;

    const model = cloneSkinned(pack.template);
    model.rotation.y = Math.PI;
    model.scale.setScalar(scale);

    const topCol = topTint ? new THREE.Color(topTint) : null;
    const botCol = bottomTint ? new THREE.Color(bottomTint) : null;
    const bones = {};
    const fineFace=[];
    let shoes;
    const profile = appearanceProfile(appearance);
    model.traverse((obj) => {
      if (obj.isBone) {
        const bn = obj.name || '';
        if(bn==='LeftHandMiddle1') bones.lFinger=obj;
        else if(bn==='RightHandMiddle1') bones.rFinger=obj;
        else if (bn === 'Hips') bones.hips = obj;
        else if (bn === 'Spine') bones.spine = obj;
        else if (bn === 'Spine1') bones.spine1 = obj;
        else if (bn === 'Spine2') bones.spine2 = obj;
        else if (bn === 'Neck') bones.neck = obj;
        else if (bn === 'Head') bones.head = obj;
        else if (bn === 'LeftEye') bones.leftEye = obj;
        else if (bn === 'RightEye') bones.rightEye = obj;
        else if (/^(Left|Right)Hand(Index|Middle|Ring|Pinky|Thumb)[123]$/.test(bn)) bones[bn] = obj;
        else if (bn === 'LeftUpLeg') bones.lUpLeg = obj;
        else if (bn === 'LeftLeg') bones.lLeg = obj;
        else if (bn === 'LeftFoot') bones.lFoot = obj;
        else if (bn === 'RightUpLeg') bones.rUpLeg = obj;
        else if (bn === 'RightLeg') bones.rLeg = obj;
        else if (bn === 'RightFoot') bones.rFoot = obj;
        else if (bn === 'LeftHand') bones.lHand = obj;
        else if (bn === 'LeftArm') bones.lArm = obj;
        else if (bn === 'LeftForeArm') bones.lForeArm = obj;
        else if (bn === 'RightHand') bones.rHand = obj;
        else if (bn === 'RightArm') bones.rArm = obj;
        else if (bn === 'RightForeArm') bones.rForeArm = obj;
      }
      if (!obj.isMesh) return;
      // 以整个人的活动范围作保守包围球，避免每次动画后遍历蒙皮顶点。
      obj.frustumCulled = true;
      if(obj.isSkinnedMesh){
        if(profile)torsoShape(obj,Math.abs(appearance)%8);
        obj.updateWorldMatrix(true,false);
        obj.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.94,0),1.56)
          .applyMatrix4(obj.matrixWorld.clone().invert());
      }
      obj.castShadow = castShadow;
      obj.receiveShadow = true;
      if (obj.material) {
        const m = obj.material.clone();
        const mn = `${m.name || ''} ${obj.name || ''}`;
        const eye=/Wolf3D_Eye|EyeLeft|EyeRight/i.test(mn);
        if(eye||/Wolf3D_Teeth/i.test(mn))fineFace.push(obj);
        if (m.map) m.map.colorSpace = THREE.SRGBColorSpace;
        if (/Hair/i.test(mn)) {
          // Natural dark Chinese university student hair (eliminates stylized neon purple anime hair!)
          m.map = null;
          m.color.set(profile?.hair ?? (variant === 'female' ? '#231c18' : '#181514'));
          if(m.normalMap)m.normalScale.multiplyScalar(.58);
          m.roughness = 0.69;
          m.metalness = 0.0;
          if ('envMapIntensity' in m) m.envMapIntensity = 0.32;
        } else if (eye) {
          // 眼球保留虹膜纹理和小面积反光，避免与皮肤使用同一粗糙度。
          m.roughness=.36;m.metalness=0;
          m.envMapIntensity=.53;
        } else if (/Outfit_Top|Outfit_Bottom/i.test(mn)) {
          if (topCol && /Outfit_Top/i.test(mn)) m.color.multiply(topCol);
          else if (botCol && /Outfit_Bottom/i.test(mn)) m.color.multiply(botCol);
          // Matte cotton fleece / denim micro-weave normal map (eliminates plastic mannequin sheen!)
          if (!m.normalMap) {
            m.normalMap = getFabricNormalTex();
            m.normalScale = new THREE.Vector2(0.45, 0.45);
          }
          // 原模型的光滑度贴图会把布料粗糙度乘到接近零，保留纹理细节并设下限。
          // 羊毛、棉质与防风夹克采用不同织纹尺度。
          const weave=(appearance??0)%3;
          m.normalScale.multiplyScalar([.63,.89,.46][weave]);
          m.roughness=[.92,.95,.76][weave];
          m.metalness = 0.0;
          if ('envMapIntensity' in m) m.envMapIntensity = 0.22;
          m.customProgramCacheKey = () => 'ncuClothSheenV170';
          m.onBeforeCompile = (shader) => {
            shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',
              '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor, .68, .96);');
            shader.fragmentShader = shader.fragmentShader.replace(
              '#include <opaque_fragment>',
              `#include <opaque_fragment>
              float ncuClothRim = pow(1.0 - clamp(abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0), 3.2);
              gl_FragColor.rgb += gl_FragColor.rgb * (ncuClothRim * 0.13) + vec3(0.011) * ncuClothRim;`
            );
          };
        } else if (/Footwear/i.test(mn)) {
          if(obj.isSkinnedMesh)shoes=obj;
          if (profile) m.color.multiply(new THREE.Color(profile.shoes));
          m.roughness = 0.84;
          m.metalness = 0.0;
          if ('envMapIntensity' in m) m.envMapIntensity = 0.28;
        } else {
          const skin=/Wolf3D_(Skin|Head|Body)/i.test(mn);
          if(profile&&skin)m.color.multiply(new THREE.Color(profile.skin).lerp(new THREE.Color(1,1,1),.36));
          m.roughness = Math.max(0.68, m.roughness ?? 0.78);
          if(skin){
            m.roughness=.68;
            if(m.normalMap)m.normalScale.multiplyScalar(.76);
            m.color.lerp(new THREE.Color(1,1,1),.16);
          }
          if ('envMapIntensity' in m) m.envMapIntensity = 0.42;
          m.customProgramCacheKey = () => 'ncuSkinWrapV35';
          m.onBeforeCompile = (shader) => {
            shader.fragmentShader = shader.fragmentShader.replace(
              '#include <opaque_fragment>',
              `#include <opaque_fragment>
              float ncuSkinRim = pow(1.0 - clamp(abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0), 2.4);
              gl_FragColor.rgb += vec3(0.036, 0.015, 0.010) * ncuSkinRim;`
            );
          };
        }
        m.needsUpdate = true;
        obj.material = m;
      }
    });

    root.add(model);

    // Mount realistic college canvas backpack, baseball cap, rain umbrella & living campus handheld props (v23 #8!)
    if (backpackColor && bones.spine2) {
      const packMesh = this._createBackpackMesh(backpackColor);
      packMesh.name='student-pack';
      bones.spine2.add(packMesh);
    } else if (satchelColor && bones.spine2) {
      addCanvasSatchel(bones.spine2, satchelColor);
    }
    if (bones.head) {
      const female = pack === this.models.female && pack !== this.models.male;
      if (helmetColor) addCycleHelmet(bones.head, female, helmetColor);
      else if (capColor) bones.head.add(this._createCapMesh(capColor));
      if (profile?.glasses && !helmetColor) addEyewear(bones.head, female, appearance % 4 === 1);
    }
    if(appearance!=null&&!helmetColor&&!propMode&&appearance!==77){
      fineFace.push(...studentWear(bones,appearance,capColor,variant==="female"));
    }
    let umbrella = null;
    if (umbrellaColor && bones.spine2) {
      umbrella = this._createUmbrellaMesh(umbrellaColor);
      bones.spine2.add(umbrella);
    }
    let prop;
    // Handheld student campus props: glowing smartphone (phone_walk / photo_pose), CaiNiao parcel box, or open laptop!
    if ((propMode === 'phone_walk' || propMode === 'photo_pose') && bones.spine2) {
      const phone = new THREE.Mesh(
        new THREE.BoxGeometry(0.075, 0.145, 0.012),
        new THREE.MeshStandardMaterial({ color: '#111827', emissive: '#60a5fa', emissiveIntensity: 0.45, roughness: 0.2 }),
      );
      phone.position.set(propMode === 'photo_pose' ? 0.04 : -0.06, propMode === 'photo_pose' ? 0.24 : 0.06, propMode === 'photo_pose' ? 0.34 : 0.28);
      phone.rotation.x = propMode === 'photo_pose' ? -0.08 : -0.58;
      bones.spine2.add(phone); prop=phone;
    } else if (propMode === 'parcel_walk' && bones.spine1) {
      const parcel = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.24, 0.26),
        new THREE.MeshStandardMaterial({ color: '#c49a6c', roughness: 0.86 }),
      );
      parcel.position.set(0, 0.04, 0.28);
      bones.spine1.add(parcel); prop=parcel;
    } else if (propMode === 'sit_study' && bones.hips) {
      const lapBase = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.018, 0.22),
        new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.65, roughness: 0.3 }),
      );
      lapBase.position.set(0, 0.105, 0.30);
      const lapScr = new THREE.Mesh(
        new THREE.BoxGeometry(0.31, 0.20, 0.014),
        new THREE.MeshStandardMaterial({ color: '#e2e8f0', emissive: '#93c5fd', emissiveIntensity: 0.32, roughness: 0.2 }),
      );
      lapScr.position.set(0, 0.205, 0.41);
      lapScr.rotation.x = 0.25;
      const kit=new THREE.Group();
      kit.add(lapBase,lapScr);
      bones.hips.add(kit); prop=lapBase;
    }

    // Subtle soft ground-contact AO shadow directly beneath sneakers so character feels 100% rooted!
    if (!this._footAoGeo) {
      this._footAoGeo = new THREE.PlaneGeometry(0.92, 0.92);
      this._footAoGeo.rotateX(-Math.PI / 2);
      this._footAoMat = new THREE.MeshBasicMaterial({
        map: getSoftContactAoTexture(),
        transparent: true,
        opacity: 0.62,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -3,
      });
    }
    const footShadow = new THREE.Mesh(this._footAoGeo, this._footAoMat.clone());
    footShadow.position.set(0, 0.025, 0);
    root.add(footShadow);

    const mixer = new THREE.AnimationMixer(model);
    const actions = {};
    for (const name of ['Idle', 'Walk', 'Run', 'JumpStart', 'JumpAir', 'Fall', 'Land', 'Sit']) {
      if (pack.clips[name]) {
        const act = mixer.clipAction(pack.clips[name]);
        if (name === 'JumpStart' || name === 'Land') {
          act.setLoop(THREE.LoopOnce, 1);
          act.clampWhenFinished = true;
        }
        actions[name] = act;
      }
    }

    const {setState,advance}=motionController(mixer,actions,model,bones,variant,scale);
    setState('Idle',0);
    // 只对室外 NPC 调用；身体、头部、道具及碰撞不随细节级别切换。
    const thisLow=this.maxActiveNpcs===16;
    let close=true;
    function faceDetail(distance2){
      const next=distance2<(thisLow?(close?16:13):(close?30:25))**2;
      if(next===close)return;
      close=next;
      for(const mesh of fineFace)mesh.visible=close;
    }
    return {root, model, mixer, actions, poseWalk(){walkingArms(this);}, faceDetail, backpack:root.getObjectByName('student-pack'), shoes, footShadow, bones, umbrella, prop, propMode, setState, advance,
      studyKit:propMode==='sit_study'?prop?.parent:null,
      express: faceController(model, bones, profile, appearance), gesturePhase: (appearance ?? 0) * 1.619,
      glance: profile?.glance ?? .14, pace: profile?.pace ?? 1};
  }

  /**
   * Spawns 30 modern male & female college pedestrians (with backpacks, varied builds,
   * time-of-day class-transition density & smooth NPC-to-NPC avoidance!) across campus.
   */
  spawnPedestrians(parent, terrain, quality = null, _roads = [],physics=null) {
    this.paths=physics?walkingPaths(physics):null;
    if (!this.models.male) return;
    parent.add(this.pedGroup);
    this.maxActiveNpcs = quality?.id === 'low' ? 14 : 30;

    const groundY = (x, z) => terrain.getWalkHeight(x, z);
    const packPalette = ['#1f2937', '#2b4560', '#4a5d4e', '#78350f', '#374151', '#5b3a4b', '#8a6b48'];
    const umbPalette = ['#1d4ed8', '#991b1b', '#0f766e', '#334155', '#d97706', '#6d28d9', '#e2e8f0'];
    const capPalette = ['#1e293b', '#334155', '#7f1d1d', '#1e3a8a', '#d6d3d1'];

    const routes = [
      // Main Gate Plaza lively college pairs & strollers
      { pair: 'gate', pts: [[183, -60], [183, -79], [199, -79], [199, -60]], speed: 1.38, variant: 'female', topTint: '#f1f5f9', bottomTint: '#475569', scale: 0.94, priority: 0.1 },
      { buddy: 'gate', pts: [[181, -61], [181, -81], [201, -81], [201, -61]], speed: 1.38, variant: 'male', topTint: '#334155', bottomTint: '#1e293b', scale: 1.02, priority: 0.2 },
      { pts: [[164, -48], [146, -24], [134, -34], [154, -58]], speed: 1.32, variant: 'male', topTint: '#94a3b8', bottomTint: '#334155', scale: 0.98, priority: 0.5 },
      { pts: [[176, -54], [190, -78], [174, -90], [160, -66]], speed: 1.28, variant: 'female', topTint: '#fde68a', bottomTint: '#334155', scale: 0.93, priority: 0.7 },
      // Century Plaza & Motto Wall vibrant student flows
      { pts: [[-82, -252], [-18, -252], [-18, -276], [-82, -276]], speed: 1.42, variant: 'female', topTint: '#fde68a', bottomTint: '#334155', scale: 0.94, priority: 0.15 },
      { pts: [[-80, -250], [-16, -250], [-16, -274], [-80, -274]], speed: 1.42, variant: 'female', topTint: '#fbcfe8', bottomTint: '#475569', scale: 0.92, priority: 0.35 },
      { pts: promenadeLoop(14,75), speed: 1.36, variant: 'male', topTint: '#93c5fd', bottomTint: '#1e293b', scale: 1.03, priority: 0.25 },
      { pts: promenadeLoop(38,75), speed: 1.24, variant: 'female', topTint: '#e0f2fe', bottomTint: '#334155', scale: 0.95, priority: 0.6 },
      { pts: promenadeLoop(57,95), speed: 1.24, variant: 'male', topTint: '#cbd5e1', bottomTint: '#1e293b', scale: 0.99, priority: 0.8 },
      // Library forecourt & entrance rush
      { pts: [[-94, -244], [-42, -244], [-42, -284], [-94, -284]], speed: 1.30, variant: 'male', topTint: '#a7f3d0', bottomTint: '#334155', scale: 0.97, priority: 0.12 },
      { pts: [[-60, -240], [-20, -240], [-20, -250], [-60, -250]], speed: 1.35, variant: 'female', topTint: '#fed7aa', bottomTint: '#475569', scale: 0.95, priority: 0.45 },
      { pts: [[-108, -254], [-96, -254], [-96, -274], [-108, -274]], speed: 1.36, variant: 'female', topTint: '#e2e8f0', bottomTint: '#334155', scale: 0.96, priority: 0.82 },
      // Peace Plaza promenade
      { pts: [[169, -235], [211, -235], [211, -292], [169, -292]], speed: 1.34, variant: 'female', topTint: '#fecdd3', bottomTint: '#475569', scale: 0.94, priority: 0.28 },
      { pts: [[205, -238], [177, -238], [177, -290], [205, -290]], speed: 1.30, variant: 'male', topTint: '#e2e8f0', bottomTint: '#1e293b', scale: 1.01, priority: 0.65 },
      // Zhengqi Plaza lakeside promenade & amphitheater rim
      { pts: [[454, -486], [508, -486], [516, -496], [446, -496]], speed: 1.40, variant: 'male', topTint: '#cbd5e1', bottomTint: '#334155', scale: 0.98, priority: 0.18 },
      { pts: [[456, -488], [506, -488], [514, -497], [448, -497]], speed: 1.40, variant: 'female', topTint: '#ddd6fe', bottomTint: '#334155', scale: 0.95, priority: 0.55 },
      { pts: [[462, -542], [501, -542], [501, -562], [462, -562]], speed: 1.32, variant: 'male', topTint: '#bfdbfe', bottomTint: '#1e293b', scale: 1.00, priority: 0.85 },
      // Wisdom Eye south plaza (busy between-class student crowd!)
      { classBase:true, pts: [[274, -956], [326, -956], [326, -942], [274, -942]], speed: 1.44, variant: 'female', topTint: '#bfdbfe', bottomTint: '#1e293b', scale: 0.96, priority: 0.14 },
      { pts: [[276, -954], [324, -954], [324, -940], [276, -940]], speed: 1.44, variant: 'male', topTint: '#fef08a', bottomTint: '#334155', scale: 1.02, priority: 0.38 },
      { pts: [[268, -972], [332, -972], [332, -964], [268, -964]], speed: 1.28, variant: 'female', topTint: '#f1f5f9', bottomTint: '#334155', scale: 0.93, priority: 0.68 },
      { pts: [[284, -970], [316, -970], [316, -948], [284, -948]], speed: 1.48, variant: 'male', topTint: '#94a3b8', bottomTint: '#1e293b', scale: 0.99, priority: 0.88 },
      // Runxi Lake lakeside boardwalk & arched bridge stroll (cleanly centered inside bridge balustrades!)
      { pts: [[346, -1217.0], [381, -1217.0], [381, -1219.0], [346, -1219.0]], speed: 1.24, variant: 'male', topTint: '#d1fae5', bottomTint: '#334155', scale: 0.97, priority: 0.16 },
      { pts: [[380, -1217.2], [348, -1217.2], [348, -1219.2], [380, -1219.2]], speed: 1.20, variant: 'female', topTint: '#fde68a', bottomTint: '#475569', scale: 0.94, priority: 0.42 },
      // Gym Arena, Canteen & Dorm Courtyard students
      { pts: [[978, -464], [1018, -464], [1018, -448], [978, -448]], speed: 1.42, variant: 'male', topTint: '#93c5fd', bottomTint: '#1e293b', scale: 1.04, priority: 0.22 },
      { pts: [[984, -482], [1014, -482], [1014, -468], [984, -468]], speed: 1.36, variant: 'female', topTint: '#fed7aa', bottomTint: '#334155', scale: 0.95, priority: 0.78 },
      { pair: 'dorm', pts: [[-530, -157], [-516, -157], [-516, -138], [-530, -138]], speed: 1.32, variant: 'female', topTint: '#fecdd3', bottomTint: '#334155', scale: 0.93, priority: 0.20 },
      { buddy: 'dorm', pts: [[-506, -146], [-542, -146], [-542, -160], [-506, -160]], speed: 1.35, variant: 'male', topTint: '#e2e8f0', bottomTint: '#334155', scale: 1.00, priority: 0.52 },
      { pair: 'dining', pts: [[-452, -262], [-434, -262], [-434, -238], [-452, -238]], speed: 1.38, variant: 'male', topTint: '#cbd5e1', bottomTint: '#1e293b', scale: 0.98, priority: 0.30 },
      { buddy: 'dining', pts: [[-436, -240], [-454, -240], [-454, -260], [-436, -260]], speed: 1.34, variant: 'female', topTint: '#fde68a', bottomTint: '#475569', scale: 0.95, priority: 0.74 },
      { pts: [[-486, -196], [-470, -196], [-470, -178], [-486, -178]], speed: 1.28, variant: 'female', topTint: '#e0f2fe', bottomTint: '#334155', scale: 0.96, priority: 0.24, behavior: 'parcel_walk' },
      { pts: [[-471, -193], [-488, -184], [-512, -162], [-488, -188]], speed: 1.32, variant: 'male', topTint: '#cbd5e1', bottomTint: '#1e293b', scale: 0.99, priority: 0.40, behavior: 'parcel_walk' },
      // 南院湖心广场沿铺装往返，保留通往北侧的中央通道。
      {pts:[[-589,993],[-589,1009],[-574,1009],[-574,993]],speed:1.26,variant:'female',topTint:'#efe8d9',bottomTint:'#495364',scale:.96,priority:.19},
      {pts:[[-582,969],[-582,1000],[-580,1000],[-580,969]],speed:1.35,variant:'male',topTint:'#b1c1c9',bottomTint:'#303744',scale:1,priority:.32},
      // Athletic student joggers running laps around the 400m Baifan Stadium track (v23 #8!)
      ...[0, 1, 2, 3].map((ji) => {
        return {
          pts: runningLine(ji*2,1038,-831),
          speed: 3.15 + ji * 0.18,
          variant: ji % 2 === 0 ? 'male' : 'female',
          topTint: ['#ef4444', '#38bdf8', '#facc15', '#f8fafc'][ji],
          bottomTint: '#1e293b',
          scale: ji % 2 === 0 ? 1.01 : 0.95,
          priority: 0.25 + ji * 0.16,
          behavior: 'jog',
        };
      }),
      // 运动区返程与玩家共走球场间的步道，保持靠右、分向。
      {pts:[[1043.9,-598],[1043.9,-699],[1042.1,-699],[1042.1,-598]],speed:1.38,variant:'female',topTint:'#79939a',bottomTint:'#26344a',scale:.95,priority:.22},
      {pts:[[1042.3,-697],[1042.3,-600],[1043.7,-600],[1043.7,-697]],speed:1.56,variant:'male',topTint:'#c69563',bottomTint:'#253345',scale:1.02,priority:.25},
      // 由门洞两侧进入，在中央花带末端折回，避开旗台和车道。
      { pts:[[184,-95],[184,-120],[183.7,-162],[198,-162],[198,-119],[198,-95]],speed:1.31,variant:'female',topTint:'#97b5c4',bottomTint:'#37415a',scale:.95,priority:.18 },
      { pts:[[199,-112],[199,-155],[197,-155],[197,-112]],speed:1.46,variant:'male',topTint:'#ded7c8',bottomTint:'#313e48',scale:1,priority:.24 },
    ];

    this.maxActiveNpcs = quality?.id === 'low' ? 16 : routes.length;
    // Sample the full campus on phones, not just the first sixteen gate/library paths.
    this.dayPlan=new DayPlan(quality?.id==='low');
    const activeRoutes = quality?.id === 'low'
      ? routes.filter((r,i) => i%2===0 && (r.priority??.5)<.78).slice(0,this.maxActiveNpcs) : routes;
    // 低档复用门外广场次要行人的预算，保持全校其余路线次序与外观。
    if(quality?.id==='low'){
      activeRoutes[1]=routes.at(-2);
      activeRoutes.splice(1,0,routes[1]);
      // 只补齐生活区同伴，保留原来的校园覆盖范围和外观索引。
      for(const r of routes){
        if((r.pair||r.buddy||r.classBase)&&!activeRoutes.includes(r))activeRoutes.push(r);
      }
      activeRoutes.sort((a,b)=>routes.indexOf(a)-routes.indexOf(b));
      this.maxActiveNpcs=activeRoutes.length;
    }
    activeRoutes.forEach(r => {
      const idx = routes.indexOf(r);
      const behavior = r.pair||r.buddy ? 'walk' : r.behavior || (idx % 6 === 1 ? 'phone_walk' : 'walk');
      const hasPack = behavior !== 'jog' && idx % 3 !== 2;
      const satchel = !hasPack && behavior === 'walk' && idx % 2 === 0;
      const hasCap = behavior === 'jog' || idx % 4 === 0;
      const inst = this.createInstance({
        variant: r.variant,
        topTint: r.topTint,
        bottomTint: r.bottomTint,
        scale: r.scale,
        castShadow: idx % 2 === 0,
        appearance: idx + Math.floor(idx / 5),
        backpackColor: hasPack ? packPalette[idx % packPalette.length] : null,
        satchelColor: satchel ? packPalette[(idx + 3) % packPalette.length] : null,
        umbrellaColor: behavior === 'jog' ? null : umbPalette[idx % umbPalette.length],
        capColor: hasCap ? capPalette[idx % capPalette.length] : null,
        propMode: behavior === 'phone_walk' || behavior === 'parcel_walk' ? behavior : null,
      });
      if (!inst) return;
      const leader=r.buddy ? this.pedestrians.find(p=>p.pair===r.buddy) : null;
      const speed = leader?.speed ?? r.speed * inst.pace;
      inst.setState(behavior === 'jog' ? 'Run' : 'Walk', 0, speed / ((behavior === 'jog' ? 3.55 : 1.55) * r.scale));
      inst.advance(idx * 0.41);

      const pts = leader?.pts ?? (!this.paths||behavior==='jog'?r.pts:this.paths.circuit(r.pts));
      if(pts.length<2)return;
      const lens = [];
      let total = 0;
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        lens.push(l);
        total += l;
      }

      inst.root.userData.viewRadius=56;
      this.pedGroup.add(inst.root);
      this.pedestrians.push({
        inst,studentId:"walker-"+idx,profile:{id:idx,pace:.96+.02*(idx%5),zone:null}, // 本地散步者不重复绑定跨楼学生身份
        pts,
        lens,
        total,
        pair:r.pair,pairLead:!!r.pair,leader,dist:leader?.dist ?? (idx * 0.29 * total) % total,
        speed,
        priority: leader?.priority ?? r.priority ?? 0.5,
        zone: behavior === 'jog' ? 'track' : pts[0][0] < -410 ? 'residence'
          : pts[0][1] < -1150 ? 'lake' : pts[0][1] < -910 ? 'class'
          : pts[0][0] < 0 ? 'library' : 'plaza',
        behavior,
        groundY,
        wx: pts[0][0],
        wz: pts[0][1],
        avoidX: 0,
        avoidZ: 0,
      });
    });

    for(const p of this.pedestrians)p.profile.zone=p.zone;
    // Living Campus Sitters & Viewers (seated students with laptops/books + photo-taking pairs at Motto Wall & Main Gate!)
    for(const p of this.pedestrians||[])if(p.leader)p.leader.partner=p;
    this.staticNpcs = [];
    const sitSpots = [
      // Library plaza benches (reading / laptop self-study!)
      { ...seatPose(benches[readers[0]],terrain,-0.48), mode: 'Sit', propMode: 'sit_study', variant: 'female', topTint: '#fde68a', bottomTint: '#334155' },
      { ...seatPose(benches[readers[1]],terrain,-0.48), mode: 'Sit', propMode: 'sit_study', variant: 'male', topTint: '#93c5fd', bottomTint: '#1e293b' },
      { ...seatPose(benches[readers[2]],terrain,-0.48), mode: 'Sit', propMode: 'sit_study', variant: 'female', topTint: '#fecdd3', bottomTint: '#475569' },
      // Peace Plaza benches
      { ...seatPose(benches[readers[3]],terrain,-0.48), mode: 'Sit', propMode: 'sit_study', variant: 'male', topTint: '#e2e8f0', bottomTint: '#334155' },
      // Runxi Lake boardwalk wooden benches
      { ...seatPose(benches[readers[4]],terrain,-0.48), mode: 'Sit', propMode: 'sit_study', variant: 'female', topTint: '#d1fae5', bottomTint: '#334155' },
      // Motto Wall photo-taking student pair standing on lawn stepping-stone footpath!
      { x: 182.2, z: -328.8, yaw: Math.atan2(-1.4,3.6), mode: 'Idle', propMode: 'photo_pose', variant: 'female', topTint: '#f1f5f9', bottomTint: '#334155' },
      { x: 183.6, z: -332.4, yaw: Math.atan2(1.4,-3.6), mode: 'Idle', propMode: null, variant: 'male', topTint: '#475569', bottomTint: '#1e293b' },
      // 值守位置为模拟点，设在东侧岗亭外沿，避开车道和雨棚立柱。
      { x:203,z:-175.2,yaw:Math.PI-.25,mode:'Idle',guard:true,variant:'male',topTint:'#283849',bottomTint:'#182332' },
      // Main Gate plaza photo-taking tourist/student pair!
      { x: 186, z: -69, yaw: Math.atan2(-2,4), mode: 'Idle', propMode: 'photo_pose', variant: 'male', topTint: '#93c5fd', bottomTint: '#1e293b' },
      { x: 188, z: -73, yaw: Math.PI - 0.46, mode: 'Idle', propMode: null, variant: 'female', topTint: '#fde68a', bottomTint: '#334155' },
    ];
    for (const [index, s] of sitSpots.entries()) {
      const inst = this.createInstance({
        variant: s.variant,
        topTint: s.topTint,
        bottomTint: s.bottomTint,
        scale: s.variant === 'female' ? 0.95 : 0.98,
        castShadow: true,
        appearance: index + 39,
        propMode: s.propMode,
        umbrellaColor: s.mode === 'Idle' ? '#334155' : '#1d4ed8',
      });
      if (!inst) continue;
      const y = s.y ?? groundY(s.x,s.z);
      inst.root.position.set(s.x, y, s.z);
      inst.root.rotation.y = s.yaw;
      inst.setState(s.mode,0,0.94+0.05*Math.sin(s.x));
      inst.advance(Math.abs(s.z+s.x)*0.31);
      if(s.mode==='Sit'&&inst.footShadow){
        inst.footShadow.position.z=-.55;
        inst.footShadow.scale.set(.83,1,.56);
      }
      inst.root.userData.viewRadius=56;
      this.pedGroup.add(inst.root);
      this.staticNpcs.push({ inst, guard:s.guard, homeZ:s.z, yaw:s.yaw, x: s.x, z: s.z, mode:s.mode, groundY });
    }

    // Spawn 10 dynamic campus avenue e-scooter & shared-bike students right along key visible campus boulevards (v35!)
    this.cyclists = [];
    const bikeRoutes = [
      // Peace Plaza NE -> NW perimeter avenue (directly in view at ?cam=peace_plaza!)
      { ax: 214.0, az: -233.0, bx: 166.0, bz: -233.0, speed: 3.9, color: '#0ea5e9', scooter: true, variant: 'male', top: '#f8fafc', bot: '#1e293b', pack: '#334155', cap: '#0f172a' },
      { ax: 159.0, az: -236.0, bx: 159.0, bz: -296.0, speed: 3.5, color: '#f59e0b', scooter: false, variant: 'female', top: '#fde68a', bot: '#334155', pack: '#475569', cap: null },
      // Main Gate Plaza East-West outer avenue
      { ax: 168.0, az: -58.0, bx: 122.0, bz: -82.0, speed: 4.0, color: '#10b981', scooter: true, variant: 'male', top: '#93c5fd', bot: '#1f2937', pack: '#1e293b', cap: '#1e3a8a' },
      // Motto Wall / Century Boulevard North paved promenade edge
      { ax: 16.0, az: -278, bx: 128.0, bz: -278, speed: 3.8, color: '#e2e8f0', scooter: true, variant: 'female', top: '#fbcfe8', bot: '#1e293b', pack: '#64748b', cap: '#f8fafc' },
      // Library East promenade bike lane
      { ax: -86.0, az: -256, bx: -48.0, bz: -256, speed: 3.7, color: '#38bdf8', scooter: false, variant: 'male', top: '#cbd5e1', bot: '#0f172a', pack: '#334155', cap: null },
      // Wisdom Eye South waterfront avenue
      { ax: 266.0, az: -952.0, bx: 334.0, bz: -952.0, speed: 4.1, color: '#0ea5e9', scooter: true, variant: 'female', top: '#e0f2fe', bot: '#334155', pack: '#475569', cap: null },
      // Xiuxian Dormitory South avenue
      { locker:true, ax: -548.0, az: -140.0, bx: -494.0, bz: -140.0, speed: 3.85, color: '#fb7185', scooter: true, variant: 'female', top: '#fde68a', bot: '#334155', pack: '#475569', cap: null },
      // Student Canteen East avenue
      { ax: -442.0, az: -222.0, bx: -442.0, bz: -278.0, speed: 3.65, color: '#10b981', scooter: false, variant: 'male', top: '#e2e8f0', bot: '#1e293b', pack: '#334155', cap: '#0f172a' },
      // Humanities Skybridge avenue
      { ax: -352.0, az: -238.0, bx: -352.0, bz: -294.0, speed: 3.9, color: '#f59e0b', scooter: true, variant: 'male', top: '#93c5fd', bot: '#1e293b', pack: '#334155', cap: null },
      // Gym Arena South boulevard
      { ax: 968.0, az: -454.0, bx: 1028.0, bz: -454.0, speed: 4.15, color: '#38bdf8', scooter: true, variant: 'male', top: '#f8fafc', bot: '#1e293b', pack: '#1e293b', cap: '#1e3a8a' },
    ];
    bikeRoutes.forEach((r, idx) => {
      const inst = this.createInstance({
        variant: r.variant,
        topTint: r.top,
        bottomTint: r.bot,
        scale: r.variant === 'female' ? 0.94 : 0.97,
        castShadow: true,
        backpackColor: r.pack,
        appearance: idx + 55,
        helmetColor: r.scooter ? (r.cap || (idx % 2 === 0 ? '#424d55' : '#e5dcce')) : null,
        capColor: r.scooter ? null : r.cap,
      });
      if (!inst) return;
      inst.setState('Sit', 0, 1.0, true);
      inst.advance(0);
      inst.footShadow.visible = false;
      const veh = makeCampusTwoWheeler(r.color, r.scooter);
      inst.root.position.set(0, veh.saddleY - .482, .154);
      const riderRoot = new THREE.Group();
      riderRoot.userData.noBatch = true;
      riderRoot.userData.viewRadius=88;
      const proxy=new THREE.Mesh(distantCycle(r.scooter),veh.paint);
      proxy.visible=false;
      riderRoot.add(veh.group, inst.root,proxy);

      const t0 = (idx * 0.29) % 1.0;
      const wx = r.ax + (r.bx - r.ax) * t0;
      const wz = r.az + (r.bz - r.az) * t0;
      const wy = groundY(wx, wz);
      riderRoot.position.set(wx, wy, wz);
      this.pedGroup.add(riderRoot);

      this.cyclists.push({
        root: riderRoot, proxy,vehicle: veh, scooter: r.scooter, phase: t0 * Math.PI * 2,
        inst,
        ax: r.ax,
        az: r.az,
        bx: r.bx,
        bz: r.bz,
        dist: Math.max(1, Math.hypot(r.bx - r.ax, r.bz - r.az)),
        speed: r.speed,
        t: t0,
        dir: idx % 2 === 0 ? 1 : -1,
        turnDistance: 0,
        pedalRate: 0,
        locker:r.locker?lockerStop(veh):null,
        footSupport: {point: new THREE.Vector3(), weight: 0, planted: false},
        wx,
        wz,
        curSpeedScale: 1.0,
        groundY,
      });
    });
  }

  /**
   * Soft solid separation against walking & seated campus students so protagonist never clips through people!
   */
  resolvePlayerPush(px, pz, minDist = 0.68) {
    let ox = 0, oz = 0;
    const minD2 = minDist * minDist;
    const pushFrom = (nx, nz) => {
      const dx = px - nx, dz = pz - nz;
      const d2 = dx * dx + dz * dz;
      if (d2 > 1e-5 && d2 < minD2) {
        const d = Math.sqrt(d2);
        const push = (minDist - d) * 0.85;
        ox += (dx / d) * push;
        oz += (dz / d) * push;
      }
    };
    for (const p of this.pedestrians) {
      if (p.inst.root.visible) pushFrom(p.wx, p.wz);
    }
    for (const s of this.staticNpcs || []) {
      if (s.inst.root.visible) pushFrom(s.x, s.z);
    }
    for (const c of this.cyclists || []) {
      if (c.root.visible) {
        pushFrom(c.wx, c.wz);
        if(c.locker?.elapsed!=null)pushFrom(c.locker.wx,c.locker.wz);
      }
    }
    return [ox, oz];
  }

  update(dt, playerPos, isInterior = false, timeHours = 10.2, weather = 'clear') {
    if (isInterior) return;
    const cdt = Math.min(dt, 0.05);
    const isRaining = weather === 'rain';

    // Time-of-day dynamic student crowd density & walking pace (class-change rush vs quiet late night!)
    const isPeak =
      (timeHours >= 7.5 && timeHours <= 8.4) ||
      (timeHours >= 9.7 && timeHours <= 10.35) ||
      (timeHours >= 11.7 && timeHours <= 12.6) ||
      (timeHours >= 13.7 && timeHours <= 14.3) ||
      (timeHours >= 17.4 && timeHours <= 18.6);
    const isLateNight = timeHours >= 22.3 || timeHours < 6.4;
    const meals = mealRush(timeHours);
    const study = timeHours >= 18.5 && timeHours <= 21.8;
    const exercise = (timeHours >= 6 && timeHours < 8) || (timeHours >= 16.5 && timeHours < 21);
    const flow=classFlow(timeHours);
    const density = {
      plaza: isLateNight ? 0.08 : isPeak ? 1 : 0.56,
      class: isLateNight ? 0 : .21+.79*flow,
      residence: meals || (timeHours >= 20 && timeHours < 22.8) ? 1 : isLateNight ? 0.18 : 0.38,
      library: study || isPeak ? 1 : isLateNight ? 0.1 : 0.6,
      lake: isRaining || isLateNight ? 0 : exercise ? 1 : 0.5,
      track: isRaining || isLateNight ? 0 : exercise ? 1 : 0.27,
    };
    this.roster??=new CampusRoster();
    const census=this.roster.census(timeHours,isRaining);
    this.dayPlan?.update(timeHours,isRaining);
    for(const zone in density){
      density[zone]=Math.min(1,density[zone]*(.84+.31*Math.min(1,census[zone]/100)));
    }
    const paceMult = isLateNight ? 0.86 : isPeak ? 1.12 : 1.0;

    // Pass 1: advance path coordinates & compute visibility
    this.walkClock=(this.walkClock||0)+cdt;
    const visiblePeds = [];
    for (const p of this.pedestrians) {
      // 近处保持人物连续，离开视野范围后再根据课表调整密度。
      const nearby=p.headingReady && Math.hypot(p.wx-playerPos.x,p.wz-playerPos.z)<38;
      if (p.priority > density[p.zone] && !nearby) {
        p.dist=p.leader?p.leader.dist:(p.dist+p.speed*paceMult*cdt)%p.total;
        p.previousDist=p.dist;
        p.crossTicket=p.waitTime=0;
        p.headingReady=false;
        p.inst.root.visible = false;
        continue;
      }
      if(p.pause>0){
        p.pause-=cdt;
        p.nextPace=0;
      }
      p.pace=THREE.MathUtils.damp(p.pace??1,p.nextPace??1,6,cdt);
      p.nextPace=1;
      p.greeting=Math.max(0,(p.greeting||0)-cdt);
      p.cooldown=Math.max(0,(p.cooldown||0)-cdt);
      p.tempo=p.zone==='class'?1+.14*flow:paceMult;
      const profile=p.leader?.profile||p.profile;
      if(profile){
        p.tempo*=profile.pace*(profile.zone===p.zone?1.025:.98);
        if(p.partner)p.nextPace=Math.min(p.nextPace,waitForPartner(p));
        // 从开阔地接近门廊时才收伞，离开遮挡再打开，错开开伞动作。
        const covered=Math.abs(p.wx-gateAnchor.x)<10&&Math.abs(p.wz-gateAnchor.z+gateRadius)<1.4;
        // 穿过门洞时部分行人短暂停留避雨。仅每轮降雨一次，玩家或队伍靠近就让开。
        const shelter=covered&&isRaining&&Math.abs(p.wx-gateAnchor.x)>5.4&&!p.leader&&!p.partner;
        if(!isRaining)p.sheltered=false;
        if(shelter&&!p.sheltered){
          p.sheltered=true;p.coverWait=2.4+profile.id%4;
        }
        if(p.coverWait>0){
          const clear=shelter&&Math.hypot(p.wx-playerPos.x,p.wz-playerPos.z)>2.8&&
            !this.pedestrians.some(q=>q!==p&&q.inst.root.visible&&Math.hypot(q.wx-p.wx,q.wz-p.wz)<2.35);
          p.coverWait=clear?Math.max(0,p.coverWait-cdt):0;
          if(p.coverWait>0)p.nextPace=0;
        }
        const wants=isRaining&&!covered;
        p.canopy=THREE.MathUtils.damp(p.canopy??(wants?1:0),wants?1:0,3.8+profile.id%5,cdt);
      }
      p.dist = (p.dist + p.speed * p.tempo * p.pace * cdt) % p.total;
      if(p.leader)p.dist=p.leader.dist;
      if(p.dist<(p.previousDist||0) && p.behavior!=='jog' && !isRaining){
        p.pause=p.behavior==='phone_walk'?4.5:p.behavior==='parcel_walk'?2.4:1.3;
      }
      p.previousDist=p.dist;
      let rem = p.dist;
      let seg = 0;
      while (seg < p.lens.length - 1 && rem > p.lens[seg]) {
        rem -= p.lens[seg];
        seg++;
      }
      const a = p.pts[seg];
      const b = p.pts[(seg + 1) % p.pts.length];
      const t = rem / Math.max(0.001, p.lens[seg]);
      // 在折角前减速，头部与上身略早于脚步转向。
      const after=p.pts[(seg+2)%p.pts.length];
      const dx1=b[0]-a[0],dz1=b[1]-a[1],dx2=after[0]-b[0],dz2=after[1]-b[1];
      const cosine=(dx1*dx2+dz1*dz2)/Math.max(.001,p.lens[seg]*Math.hypot(dx2,dz2));
      const braking=(1-THREE.MathUtils.smoothstep(p.lens[seg]-rem,.12,1.36))*(1-cosine)*.5;
      p.nextPace=Math.min(p.nextPace,1-.76*braking);
      p.lookAhead=Math.sign(dz1*dx2-dx1*dz2)*braking;
      const baseX = a[0] + (b[0] - a[0]) * t;
      const baseZ = a[1] + (b[1] - a[1]) * t;
      const d2 = (baseX - playerPos.x) ** 2 + (baseZ - playerPos.z) ** 2;
      const radius=this.maxActiveNpcs===16?63:95;
      const vis = d2 < (radius+(p.inst.root.visible?5:0))**2;
      p.inst.root.visible = vis;
      if (!vis) {
        p.crossTicket=p.waitTime=0;
        p.headingReady=false;
        p.wx = baseX; p.wz = baseZ;
        continue;
      }
      p.inst.faceDetail?.(d2);
      p._baseX = baseX;
      p._baseZ = baseZ;
      p._dx = b[0] - a[0];
      p._dz = b[1] - a[1];
      p._d2 = d2;
      // 统一使用本帧开始时的位置和朝向，避免后更新的人提前看到前一个人的下一步。
      p.oldX=p.wx;p.oldZ=p.wz;
      const length=Math.hypot(p._dx,p._dz)||1;
      p.dirX=p._dx/length;p.dirZ=p._dz/length;
      // 等候超过四秒后保留先行顺序，直到走出本路口。每帧开始时统一快照。
      if(p.crossTicket&&Math.hypot(baseX-p.waitX,baseZ-p.waitZ)>4.4)p.crossTicket=0;
      p.priorityTime=p.crossTicket||Infinity;
      visiblePeds.push(p);
    }

    // 候选仅来自相邻网格，网格只在高密度启用，小队沿用直接比较。
    const crowded=visiblePeds.length>=24;
    const cells=crowded?new Map():null;
    const key=(x,z)=>x*65536+z;
    if(crowded){
      for(const p of visiblePeds){
        p.cellX=Math.floor(p.oldX/5);p.cellZ=Math.floor(p.oldZ/5);
        const id=key(p.cellX,p.cellZ);
        if(!cells.has(id))cells.set(id,[]);
        cells.get(id).push(p);
      }
    }
    const neighbors=[];
    function nearby(p){
      if(!crowded)return visiblePeds;
      neighbors.length=0;
      for(let x=p.cellX-1;x<=p.cellX+1;x++)
        for(let z=p.cellZ-1;z<=p.cellZ+1;z++){
          const cell=cells.get(key(x,z));
          if(cell)neighbors.push(...cell);
        }
      return neighbors;
    }
    // 缩短队头带行距离，避免两排以上紧随者挤占另一方向的时隙。只继承原始票，避免逐帧向队尾无限传播。
    for(const lead of visiblePeds){
      if(!lead.crossTicket)continue;
      for(const p of nearby(lead)){
        if(p===lead||p.dirX*lead.dirX+p.dirZ*lead.dirZ<.98)continue;
        const x=lead._baseX-p._baseX,z=lead._baseZ-p._baseZ;
        const behind=x*p.dirX+z*p.dirZ;
        if(behind>0&&behind<2.85&&Math.abs(x*p.dirZ-z*p.dirX)<.6)
          p.priorityTime=Math.min(p.priorityTime,lead.crossTicket);
      }
    }
    // Pass 2: lightweight smooth lateral avoidance against nearby students & player (prevents walk-through ghosts!)
    const steerDecay = Math.exp(-5.0 * cdt);
    for (let i = 0; i < visiblePeds.length; i++) {
      const p = visiblePeds[i];
      let pushX = 0, pushZ = 0;
      // 提前判断前方行人，跟随时减速，迎面时各自靠右。
      const ux=p.dirX,uz=p.dirZ;
      let keepRight=0,waiting=false,passTurn=0,closeArm=0;
      // 追随、斜交和并肩也检查手臂活动范围，使用这一帧开始时的位置。
      function envelope(dx,dz){
        const along=dx*ux+dz*uz,across=dx*uz-dz*ux;
        const width=isRaining?1.52:1.04;
        const load=(1-THREE.MathUtils.smoothstep(Math.abs(along),.36,1.36))*
          (1-THREE.MathUtils.smoothstep(Math.abs(across),.57,width));
        if(load>closeArm)closeArm=load;
      }
      envelope(playerPos.x-p.oldX,playerPos.z-p.oldZ);
      function anticipate(x,z){
        const dx=x-p.wx,dz=z-p.wz;
        const ahead=dx*ux+dz*uz,lateral=dx*uz-dz*ux;
        const lane=isRaining?1.05:.76,range=isRaining?2.48:2;
        if(ahead<=0 || ahead>range || Math.abs(lateral)>lane) return;
        const weight=(1-Math.abs(lateral)/lane)*(1-ahead/range);
        p.nextPace=Math.min(p.nextPace,Math.max(.12,1-weight*1.65));
        pushX-=uz*weight*1.28;
        pushZ+=ux*weight*1.28;
      }
      anticipate(playerPos.x,playerPos.z);
      // Avoid player smoothly
      const pdx = p.wx - playerPos.x, pdz = p.wz - playerPos.z;
      const pd2 = pdx * pdx + pdz * pdz;
      if (pd2 > 1e-4 && pd2 < 1.35 * 1.35) {
        const pd = Math.sqrt(pd2);
        const f = (1.35 - pd) * 0.72;
        pushX += (pdx / pd) * f;
        pushZ += (pdz / pd) * f;
      }
      for(const s of this.staticNpcs||[]){
        if(s.inst.root.visible&&Math.abs(s.x-p.wx)<3&&Math.abs(s.z-p.wz)<3)
          anticipate(s.x,s.z);
      }
      // Avoid sibling students smoothly
      for(const q of nearby(p)){
        if(p===q)continue;
        const ndx=p.oldX-q.oldX,ndz=p.oldZ-q.oldZ;
        if(Math.abs(ndx)>4.6||Math.abs(ndz)>4.6)continue;
        if(Math.abs(ndx)<2.1&&Math.abs(ndz)<2.1)envelope(ndx,ndz);
        if(q.leader===p||p.leader===q)continue;
        const facing=ux*q.dirX+uz*q.dirZ;
        const ahead=-ndx*ux-ndz*uz;
        const lateral=ndx*uz-ndz*ux;
        const clearance=isRaining?1.56:1.04;
        if(facing<-.8){
          // 对向人流按原路线横距选侧。多名来人取最大值，避免叠加后冲出步道。
          const gap=(q._baseX-p._baseX)*uz-(q._baseZ-p._baseZ)*ux;
          if(ahead>-.8&&ahead<4.4&&Math.abs(gap)<clearance){
            const enter=1-THREE.MathUtils.smoothstep(ahead,1.45,4.4);
            const leave=THREE.MathUtils.smoothstep(ahead,-.8,-.18);
            const side=gap<-.12?-1:1;
            const shift=side*(clearance-Math.abs(gap))*.56*enter*leave;
            if(Math.abs(shift)>Math.abs(keepRight))keepRight=shift;
            // 已侧移到安全间距的行人照常走，重叠轨迹则在迎面前收步和转肩。
            const overlap=1-THREE.MathUtils.smoothstep(Math.abs(lateral),.32,clearance);
            const squeeze=enter*leave*overlap;
            if(squeeze>Math.abs(passTurn))passTurn=side*squeeze;
            if(ahead>0)p.nextPace=Math.min(p.nextPace,1-.43*squeeze);
          }
        }else if(facing>.8){
          // 跟队只收步，不因前方多人而反复横移。
          if(ahead>0&&ahead<1.9&&Math.abs(lateral)<clearance*.7)
            p.nextPace=Math.min(p.nextPace,THREE.MathUtils.smoothstep(ahead,clearance*.72,1.8));
        }else{
          // 已进入路口的人先走，后到的人在对向人流外侧等待。
          const cross=ux*q.dirZ-uz*q.dirX;
          const bx=p._baseX-q._baseX,bz=p._baseZ-q._baseZ;
          const a=(bz*q.dirX-bx*q.dirZ)/cross,b=(bz*ux-bx*uz)/cross;
          // 按道路方向决定同时到达的先后，临时侧移不改变路口位置。
          // 同一路口等候者按队头时间成组通行，避免两个队头逐人抢占路口。
          // 路口内的人仍优先；未拿到通行权的人不能跟着队头闯入。
          const rankP=p.priorityTime,rankQ=q.priorityTime;
          const yieldFirst=rankP!==rankQ?rankP>rankQ:
            Math.abs(uz)>Math.abs(q.dirZ)||
            (Math.abs(uz)===Math.abs(q.dirZ)&&ux*uz>q.dirX*q.dirZ);
          const stop=isRaining?1.98:1.92;
          if(a>stop-.55&&a<3.8&&b>-(isRaining?.55:.435)&&b<3.45&&
            (b<stop-.55||yieldFirst)){
            const pace=THREE.MathUtils.smoothstep(a,stop,stop+1.12);
            if(pace<.3)waiting=true;
            p.nextPace=Math.min(p.nextPace,pace);
          }
          if(ahead<1.15)anticipate(q.oldX,q.oldZ);
        }
        const nd2 = ndx * ndx + ndz * ndz;
        // 熟人迎面相遇时短暂侧目，雨天增大伞间距。
        if(!isRaining&&!p.cooldown&&!q.cooldown&&!p.leader&&!q.leader&&!p.pairLead&&!q.pairLead&&
          nd2>2.25&&nd2<4.5&&ndx*ux+ndz*uz<0&&q._dx*ux+q._dz*uz<0){
          p.greeting=q.greeting=1.25;p.cooldown=q.cooldown=22;
          p.gazeSide=q.gazeSide=Math.sign(ndx*uz-ndz*ux)||1;
        }
        const spacing=isRaining?1.56:1.15;
        if (nd2 > 1e-4 && nd2 < spacing * spacing) {
          const nd = Math.sqrt(nd2);
          const f = (spacing - nd) * 0.45;
          pushX += (ndx / nd) * f;
          pushZ += (ndz / nd) * f;
        }
      }
      p.inst.braking=THREE.MathUtils.damp(p.inst.braking||0,Math.max(0,p.pace-p.nextPace),9,cdt);
      p.inst.armGuard=THREE.MathUtils.damp(p.inst.armGuard||0,closeArm,closeArm>(p.inst.armGuard||0)?12:6,cdt);
      p.inst.passTurn=THREE.MathUtils.damp(p.inst.passTurn||0,passTurn,7,cdt);
      p.waitTime=waiting?(p.waitTime||0)+cdt:0;
      if(!p.crossTicket&&p.waitTime>=(visiblePeds.length>=12?3:4)){
        p.crossTicket=this.walkClock;
        p.waitX=p._baseX;p.waitZ=p._baseZ;
      }
      pushX-=uz*keepRight;pushZ+=ux*keepRight;
      p.avoidX = p.avoidX * steerDecay + pushX * (1 - steerDecay);
      p.avoidZ = p.avoidZ * steerDecay + pushZ * (1 - steerDecay);
      const avoidMag = Math.hypot(p.avoidX, p.avoidZ);
      if (avoidMag > 1.1) {
        p.avoidX = (p.avoidX / avoidMag) * 1.1;
        p.avoidZ = (p.avoidZ / avoidMag) * 1.1;
      }

      let wx=p._baseX+p.avoidX,wz=p._baseZ+p.avoidZ;
      if(p.leader)[wx,wz]=followFriend(p,playerPos,visiblePeds,this.paths,cdt,isRaining);
      if(this.paths&&!this.paths.safe(wx,wz)){
        p.avoidX=p.avoidZ=0;
        const edge=this.paths.slide(p._baseX,p._baseZ);
        if(edge){[wx,wz]=edge;}
        else {wx=p.wx;wz=p.wz;}
      }
      const dx=wx-p.wx,dz=wz-p.wz;
      const measure=p.headingReady&&cdt>0&&Math.hypot(dx,dz)<cdt*4;
      p.vx=measure?dx/cdt:0;
      p.vz=measure?dz/cdt:0;
      const bearing=p.headingReady&&dx*dx+dz*dz>1e-7?Math.atan2(-dx,-dz):Math.atan2(-p._dx,-p._dz);
      // 很低速时保持上一个朝向，恢复移动后再跟随步行切线。
      const targetHeading=measure&&Math.hypot(dx,dz)<cdt*.09?p.inst.root.rotation.y:bearing;
      const turn=steer(p.inst.root,targetHeading,cdt,!p.headingReady);
      const rise=measure?p.groundY(wx,wz)-p.groundY(p.wx,p.wz):0;
      p.inst.grade=THREE.MathUtils.damp(p.inst.grade||0,THREE.MathUtils.clamp(rise/Math.max(.025,Math.hypot(dx,dz)),-.32,.32),6,cdt);
      const speedRatio=p.headingReady?THREE.MathUtils.clamp(Math.hypot(dx,dz)/Math.max(.001,p.speed*p.tempo*cdt),.21,1.3):1;
      p.stride=THREE.MathUtils.damp(p.stride??1,speedRatio,speedRatio<.5?14:9,cdt);
      p.headingReady=true;
      p.wx=wx;p.wz=wz;
      const wy=p.groundY(wx,wz);
      p.inst.root.position.set(wx,wy,wz);
      p.inst.root.rotation.order='YXZ';
      p.inst.root.rotation.z=THREE.MathUtils.damp(p.inst.root.rotation.z,THREE.MathUtils.clamp(turn*.045,-.08,.08),7,cdt);
      if (p.inst.umbrella){
        const umbrella=p.inst.umbrella;
        const open=p.canopy??Number(isRaining);
        umbrella.visible=open>.08;
        p.inst.farPose=p._d2>22*22;
        p.inst.fineGrip=p._d2<8*8;
        umbrella.userData.restScale??=umbrella.scale.clone();
        umbrella.scale.copy(umbrella.userData.restScale);
        umbrella.scale.x*=open;umbrella.scale.z*=open;
      }

      // 停步和重新迈步使用不同阈值，防止队尾在两种姿态间抖动。
      const resting=p.leader ? dx*dx+dz*dz<((p.resting?.21:.12)*cdt)**2 : p.pace<(p.resting?.23:.13);
      if(resting!==p.resting){
        p.inst.setState(resting?'Idle':p.behavior==='jog'?'Run':'Walk',.22,resting?1:p.speed/((p.behavior==='jog'?3.55:1.55)*p.inst.model.scale.x));
        p.resting=resting;
      }
      p._accum=(p._accum||0)+cdt*(resting?1:p.tempo*p.stride);
      // 只对远处骨骼采样降频，移动、避让及近身动作保持逐帧。
      const economy=this.maxActiveNpcs===16;
      if(p._d2<(economy?24:29)**2||p._accum>=(p._d2<(economy?42:54)**2?.05:.105)){
        p.inst.advance(p._accum);
        p._accum=0;
        // 同行者错开视线，转弯和避让时优先看路。
        const mate=p.leader||p.pairLead&&visiblePeds.find(q=>q.leader===p);
        // 两人共享交谈节奏，轮流说话和点头，转弯或变为单列时逐渐收回视线。
        const chatting=mate&&!p.singleFile&&!mate.singleFile&&Math.abs(turn)<.32&&Math.hypot(wx-mate.wx,wz-mate.wz)<1.6;
        const clock=(p.leader||p).inst.mixer.time;
        const wave=Math.sin(clock*1.16)*(p.leader?-1:1);
        p.talk=THREE.MathUtils.damp(p.talk||0,chatting?wave:0,7,cdt);
        const glance=Math.abs(p.talk)**3;
        activityPose(p.inst,p.behavior,turn+(p.gazeSide||0)*.46*Math.sin(p.greeting*2.513)+p.lookAhead*.83+glance*(p.leader ? .62:-.62),p.talk);
        if(p._d2<24*24||p.inst.feet)fitFeet(p.inst,p.groundY,cdt,1-THREE.MathUtils.smoothstep(p._d2,14**2,24**2));
      }
    }

    for (const s of this.staticNpcs || []) {
      if(s.guard){
        // 沿岗亭东侧边缘往返，玩家靠近时停步，雨天回到檐边。
        const phase=this.walkClock%38;
        const target=s.homeZ+(isRaining?0:phase>21&&phase<31?1.65:0);
        const step=THREE.MathUtils.clamp(target-s.z,-cdt*.78,cdt*.78);
        const blocked=Math.hypot(s.x-playerPos.x,s.z+step-playerPos.z)<1.22||
          visiblePeds.some(p=>Math.hypot(p.wx-s.x,p.wz-s.z-step)<1.05);
        const walking=!blocked&&Math.abs(step)>.0001;
        const yaw=walking?(step>0?Math.PI:0):s.yaw;
        steer(s.inst.root,yaw,cdt);
        const move=walking&&Math.cos(s.inst.root.rotation.y-yaw)>.86;
        if(move){
          s.z+=step;
          s.inst.root.position.set(s.x,s.groundY(s.x,s.z),s.z);
        }
        const mode=move?'Walk':'Idle';
        if(s.mode!==mode){s.mode=mode;s.inst.setState(mode,.21,move?.54:1);}
      }
      const d2 = (s.x - playerPos.x) ** 2 + (s.z - playerPos.z) ** 2;
      // 天气切换时镜头前的读者保留到离开近景，避免瞬间消失。
      const shelter=s.mode==='Sit'&&isRaining;
      const vis = (s.guard||(!isLateNight&&!shelter)||s.wasActive&&d2<32**2) && d2 < (this.maxActiveNpcs===16?70:110)**2;
      s.wasActive=vis;
      s.inst.root.visible = vis;
      if (s.inst.umbrella) s.inst.umbrella.visible = vis && isRaining && !s.guard;
      if(vis){
        s.inst.faceDetail?.(d2);
        s.acc=(s.acc||0)+cdt;
        if(d2<(this.maxActiveNpcs===16?24:32)**2||s.acc>(d2<65*65?.1:.2)){
          s.inst.advance(s.acc);
          const scan=s.guard?Math.sin(this.walkClock*.63)*.45:0;
          const look=s.guard&&d2<25&&s.mode==='Idle'&&this.walkClock%7<2.6?
            THREE.MathUtils.clamp(Math.atan2(playerPos.x-s.x,playerPos.z-s.z)+.25,-.72,.72):scan;
          s.look=THREE.MathUtils.damp(s.look||0,look,4,s.acc);
          activityPose(s.inst,s.inst.propMode||s.mode,s.look);
          if(s.mode==='Idle'&&(d2<24**2||s.inst.feet))fitFeet(s.inst,s.groundY,s.acc,1-THREE.MathUtils.smoothstep(d2,14**2,24**2));
          s.acc=0;
        }
      }
    }

    // 通勤者可能被移入室内，切换父节点和重新出现时重置速度。
    const walkers=visiblePeds.slice();
    for(const a of this.commuters||[]){
      const root=a.inst.root;
      if(!root.visible||root.parent!==this.pedGroup){a.traffic=null;continue;}
      const {x,z}=root.position,last=a.traffic;
      const valid=last&&cdt>0&&Math.hypot(x-last.wx,z-last.wz)<cdt*4;
      const p=a.traffic??={};
      p.vx=valid?(x-p.wx)/cdt:0;p.vz=valid?(z-p.wz)/cdt:0;
      p.wx=x;p.wz=z;
      walkers.push(p);
    }
    // Update dynamic campus avenue cyclists (spinning wheels, player yield-braking, 210m distance cull)
    for (const c of this.cyclists || []) {
      const d2 = (c.wx - playerPos.x) ** 2 + (c.wz - playerPos.z) ** 2;
      const vis = !isLateNight && !isRaining && d2 < 210 * 210;
      c.root.visible = vis;
      // 离开可见范围后回收已送走的包裹，不在玩家眼前重置。
      if(!vis&&c.locker?.loaded){
        const s=c.locker;
        s.parcel.removeFromParent();s.parcel.visible=false;s.loaded=false;
      }
      if (!vis) continue;

      c.inst.faceDetail?.(d2);
      c.proxy.visible=d2>42*42;
      c.vehicle.group.visible=!c.proxy.visible;
      if(c.locker?.elapsed!=null){
        visitLocker(c,cdt,playerPos,walkers);
        continue;
      }
      const dxSeg = (c.bx - c.ax) / c.dist;
      const dzSeg = (c.bz - c.az) / c.dist;
      const fwdX = c.started ? -Math.sin(c.root.rotation.y) : dxSeg * c.dir;
      const fwdZ = c.started ? -Math.cos(c.root.rotation.y) : dzSeg * c.dir;

      // Politely yield-brake if player is directly ahead within 5.5m
      const toPx = playerPos.x - c.wx;
      const toPz = playerPos.z - c.wz;
      const ahead = toPx * fwdX + toPz * fwdZ;
      const lateral = Math.abs(toPx * -fwdZ + toPz * fwdX);
      const playerAhead = ahead > -0.6 && ahead < 5.6 && lateral < 1.85;
      const crossing = crossingAhead(c,fwdX,fwdZ,walkers);
      c.wait = crossing || playerAhead ? .26 : Math.max(0,(c.wait||0)-cdt);
      const wantYield = c.wait>0;
      const targetScale = wantYield ? 0.0 : 1.0;
      c.curSpeedScale += (targetScale - c.curSpeedScale) * (1 - Math.exp(-7.5 * cdt));

      // Opposite directions take adjacent tracks and join through a low-speed round end.
      const turnRadius = .70;
      const turnLength = Math.PI * turnRadius;
      const remaining = (c.dir > 0 ? 1 - c.t : c.t) * c.dist;
      const targetSpeed = c.turnDistance > 0 ? 1.45 : Math.min(c.speed, Math.sqrt(1.45 ** 2 + 3.4 * remaining));
      const toStop=stopDistance(c);
      const lastSpeed = c.visualSpeed ?? c.speed;
      let speed = THREE.MathUtils.damp(lastSpeed, Math.min(targetSpeed,Math.sqrt(3.2*toStop)) * c.curSpeedScale, 8, cdt);
      if (wantYield && speed < .12) speed = 0;
      const stepDist = Math.min(toStop,speed * cdt);
      const parked=stepDist===toStop;
      if(parked){
        speed=0;
        c.locker.elapsed=0;
        // 车座中心在车轴后方，按实际骨架位置初始化步行起点。
        c.locker.wx=c.locker.x-.154;c.locker.wz=c.az+.7;
      }
      if (c.turnDistance > 0) {
        c.turnDistance += stepDist;
        if (c.turnDistance >= turnLength) {
          c.dir *= -1;
          c.t += c.dir * (c.turnDistance - turnLength) / c.dist;
          c.turnDistance = 0;
        }
      } else if (stepDist >= remaining) {
        c.t = c.dir > 0 ? 1 : 0;
        c.turnDistance = Math.max(.0001, stepDist - remaining);
      } else c.t += (stepDist / c.dist) * c.dir;

      const along = Math.atan2(dxSeg * c.dir, dzSeg * c.dir);
      const angle = c.turnDistance / turnRadius;
      const across = turnRadius * Math.cos(angle);
      const forward = turnRadius * Math.sin(angle);
      c.wx = c.ax + (c.bx - c.ax) * c.t - Math.cos(along) * across + Math.sin(along) * forward;
      c.wz = c.az + (c.bz - c.az) * c.t + Math.sin(along) * across + Math.cos(along) * forward;
      const wy = c.groundY(c.wx, c.wz);
      c.root.position.set(c.wx, wy, c.wz);
      const turn = steer(c.root, along + angle + Math.PI, cdt, !c.started);
      c.started = true;
      const support = c.footSupport;
      if (support) {
        const planting = parked || (wantYield && speed < .22);
        const coasting = parked || wantYield || c.turnDistance > 0 || targetSpeed < c.speed - .35;
        c.pedalRate = THREE.MathUtils.damp(c.pedalRate, coasting ? 0 : speed * 1.62, 8, cdt);
        c.phase = (c.phase + c.pedalRate * cdt) % (2 * Math.PI);
        if (planting) {
          const angle = .7 - Math.PI - c.phase;
          c.phase += Math.atan2(Math.sin(angle),Math.cos(angle)) * (1 - Math.exp(-5*cdt));
        }
        c.inst.root.position.y = THREE.MathUtils.damp(c.inst.root.position.y,
          c.vehicle.saddleY - .482 - (planting ? (c.scooter ? .035 : .105) : 0), 11, cdt);
        if (planting && !support.planted) {
          c.root.localToWorld(support.point.set(c.scooter?-.36:-.33, 0, .055));
          support.point.y = c.groundY(support.point.x,support.point.z) + .078;
          support.planted = true;
        }
        support.weight = THREE.MathUtils.damp(support.weight, planting ? 1 : 0, planting ? 12 : 18, cdt);
        if (!planting && support.weight < .002) support.planted = false;
      }

      const {fork, frontWheel, rearWheel, radius, pedals} = c.vehicle;
      c.visualSpeed = speed;
      c.brakeLean = THREE.MathUtils.damp(c.brakeLean ?? 0,
        THREE.MathUtils.clamp((lastSpeed - speed) * .13, -.025, .045), 5, cdt);
      c.root.rotation.order = 'YXZ';
      c.root.rotation.z = THREE.MathUtils.damp(c.root.rotation.z,
        THREE.MathUtils.clamp(turn * .24, -.18, .18) * c.visualSpeed / c.speed + (support?.weight ?? 0)*.065, 8, cdt);
      fork.rotation.y = THREE.MathUtils.damp(fork.rotation.y, THREE.MathUtils.clamp(turn, -.46, .46), 11, cdt);
      const spin = stepDist / radius;
      frontWheel.rotation.x -= spin;
      rearWheel.rotation.x -= spin;

      c.acc = (c.acc || 0) + cdt;
      const near = d2 < 45 * 45;
      if (near || c.acc >= (d2<95*95?.09:.16)) {
        for (const {pivot, plate, side} of pedals) {
          pivot.rotation.x = c.phase + (side > 0 ? Math.PI : 0);
          plate.rotation.x = -pivot.rotation.x;
        }
        c.inst.advance(c.acc);
        vehiclePose(c.inst, c.vehicle, c.scooter ? 'scooter' : 'cycle', c.brakeLean,
          {support, turn, braking: wantYield && speed > .24});
        c.acc = 0;
      }
    }
  }
}
