import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { NodeIO } from '@gltf-transform/core';
import { KHRDracoMeshCompression, EXTMeshoptCompression, KHRTextureBasisu, KHRMaterialsSpecular, KHRMaterialsIOR } from '@gltf-transform/extensions';
import { meshopt, textureCompress, prune, dedup } from '@gltf-transform/functions';
import draco3d from 'draco3dgltf';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import sharp from 'sharp';

const ROOT = path.resolve('C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu');
const RAW = path.join(ROOT, 'ref', 'v7_raw');
const OUT = path.join(ROOT, 'public', 'props');

await MeshoptEncoder.ready;
await MeshoptDecoder.ready;

const io = new NodeIO()
  .registerExtensions([KHRDracoMeshCompression, EXTMeshoptCompression, KHRTextureBasisu, KHRMaterialsSpecular, KHRMaterialsIOR])
  .registerDependencies({
    'draco3d.decoder': await draco3d.createDecoderModule(),
    'draco3d.encoder': await draco3d.createEncoderModule(),
    'meshopt.encoder': MeshoptEncoder,
    'meshopt.decoder': MeshoptDecoder,
  });

function countTris(doc) {
  let tris = 0;
  for (const mesh of doc.getRoot().listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      const idx = prim.getIndices();
      const pos = prim.getAttribute('POSITION');
      tris += idx ? idx.getCount() / 3 : (pos ? pos.getCount() / 3 : 0);
    }
  }
  return Math.round(tris);
}

function buildThreeHierarchy(doc) {
  const map = new Map();
  const root = new THREE.Group();
  const makeNode = (gn) => {
    const obj = new THREE.Object3D();
    obj.name = gn.getName();
    const t = gn.getTranslation();
    const r = gn.getRotation();
    const s = gn.getScale();
    obj.position.set(t[0], t[1], t[2]);
    obj.quaternion.set(r[0], r[1], r[2], r[3]);
    obj.scale.set(s[0], s[1], s[2]);
    map.set(obj.name, obj);
    for (const ch of gn.listChildren()) obj.add(makeNode(ch));
    return obj;
  };
  for (const scene of doc.getRoot().listScenes()) {
    for (const ch of scene.listChildren()) root.add(makeNode(ch));
  }
  root.updateMatrixWorld(true);
  return { root, map };
}

// Retarget Xbot.glb's natural relaxed civilian idle / walk / run onto modern casual RPM humans!
async function retargetXbotToRpm(srcFile, dstFile) {
  const xDoc = await io.read(path.join(RAW, 'Xbot.glb'));
  const rDoc = await io.read(path.join(RAW, srcFile));

  for (const a of rDoc.getRoot().listAnimations()) a.dispose();

  const xRig = buildThreeHierarchy(xDoc);
  const rRig = buildThreeHierarchy(rDoc);

  const getWorldPos = (obj) => obj.getWorldPosition(new THREE.Vector3());
  const getWorldQuat = (obj) => obj.getWorldQuaternion(new THREE.Quaternion());

  // Determine bone name prefix in Xbot ('mixamorig:' vs 'mixamorig')
  const xPrefix = xRig.map.has('mixamorig:Hips') ? 'mixamorig:' : 'mixamorig';
  const xBone = (name) => xRig.map.get(xPrefix + name);

  const xL = getWorldPos(xBone('LeftShoulder'));
  const xR = getWorldPos(xBone('RightShoulder'));
  const rL = getWorldPos(rRig.map.get('LeftShoulder'));
  const rR = getWorldPos(rRig.map.get('RightShoulder'));
  const flipY = (xR.x - xL.x) * (rR.x - rL.x) < 0;
  console.log(`\n=== ${srcFile} -> ${dstFile} === flipY=${flipY} xHeadY=${getWorldPos(xBone('Head')).y.toFixed(2)} rHeadY=${getWorldPos(rRig.map.get('Head')).y.toFixed(2)} rShoulderDX=${(rR.x - rL.x).toFixed(3)}`);
  if (flipY) {
    xRig.root.rotation.y = Math.PI;
    xRig.root.updateMatrixWorld(true);
  }

  // Exact bind-pose vector alignment for Arms & Legs (UpLeg -> Leg) so Xbot's T-pose clips
  // retarget onto RPM's A-pose skeleton with ZERO arm crossing AND ZERO wide starfish leg splay!
  const xRestLocal = new Map();
  for (const [name, obj] of xRig.map) xRestLocal.set(name, obj.quaternion.clone());

  const alignPairs = [
    ['LeftArm', 'LeftForeArm'],
    ['RightArm', 'RightForeArm'],
    ['LeftUpLeg', 'LeftLeg'],
    ['RightUpLeg', 'RightLeg'],
    ['LeftLeg', 'LeftFoot'],
    ['RightLeg', 'RightFoot'],
  ];
  for (const [parentB, childB] of alignPairs) {
    const xP = xBone(parentB);
    const xC = xBone(childB);
    const rP = rRig.map.get(parentB);
    const rC = rRig.map.get(childB);
    if (xP && xC && rP && rC) {
      xRig.root.updateMatrixWorld(true);
      const vX = getWorldPos(xC).sub(getWorldPos(xP)).normalize();
      const vR = getWorldPos(rC).sub(getWorldPos(rP)).normalize();
      const qAlignW = new THREE.Quaternion().setFromUnitVectors(vX, vR);
      const qParentInv = getWorldQuat(xP.parent).invert();
      const qNewW = qAlignW.multiply(getWorldQuat(xP));
      xP.quaternion.copy(qParentInv.multiply(qNewW)).normalize();
    }
  }
  xRig.root.updateMatrixWorld(true);

  const xRestW = new Map();
  const rRestW = new Map();
  for (const [name, obj] of xRig.map) {
    xRestW.set(name, getWorldQuat(obj));
  }
  for (const [name, obj] of rRig.map) {
    rRestW.set(name, getWorldQuat(obj));
  }

  const xHipsY = getWorldPos(xBone('Hips')).y;
  const rHipsY = getWorldPos(rRig.map.get('Hips')).y;
  const hipsScale = rHipsY / (xHipsY || 1);
  const xHipsRestPos = getWorldPos(xBone('Hips'));
  const rHipsRestPos = getWorldPos(rRig.map.get('Hips'));

  const rNodeByName = new Map();
  for (const n of rDoc.getRoot().listNodes()) rNodeByName.set(n.getName(), n);
  const buf = rDoc.getRoot().listBuffers()[0] || rDoc.createBuffer();

  const clipMap = [
    ['idle', 'Idle'],
    ['walk', 'Walk'],
    ['run', 'Run'],
  ];

  for (const [srcName, dstName] of clipMap) {
    const srcAnim = xDoc.getRoot().listAnimations().find((a) => a.getName().toLowerCase() === srcName);
    if (!srcAnim) continue;

    const chanByBone = new Map();
    let canonicalTimes = null;
    for (const ch of srcAnim.listChannels()) {
      const target = ch.getTargetNode();
      if (!target) continue;
      const bName = target.getName();
      const prop = ch.getTargetPath();
      const sampler = ch.getSampler();
      const times = sampler.getInput().getArray();
      const vals = sampler.getOutput().getArray();
      if (!chanByBone.has(bName)) chanByBone.set(bName, {});
      chanByBone.get(bName)[prop] = { times, vals };
      if (bName === xPrefix + 'Hips' && prop === 'rotation') canonicalTimes = times;
    }

    const sampleQuat = (track, t) => {
      const { times, vals } = track;
      let i = 0;
      while (i + 1 < times.length && times[i + 1] <= t) i++;
      const j = Math.min(i + 1, times.length - 1);
      const q0 = new THREE.Quaternion(vals[i * 4], vals[i * 4 + 1], vals[i * 4 + 2], vals[i * 4 + 3]);
      if (i === j) return q0;
      const q1 = new THREE.Quaternion(vals[j * 4], vals[j * 4 + 1], vals[j * 4 + 2], vals[j * 4 + 3]);
      const alpha = (t - times[i]) / Math.max(1e-6, times[j] - times[i]);
      return q0.slerp(q1, alpha);
    };
    const sampleVec3 = (track, t) => {
      const { times, vals } = track;
      let i = 0;
      while (i + 1 < times.length && times[i + 1] <= t) i++;
      const j = Math.min(i + 1, times.length - 1);
      const v0 = new THREE.Vector3(vals[i * 3], vals[i * 3 + 1], vals[i * 3 + 2]);
      if (i === j) return v0;
      const v1 = new THREE.Vector3(vals[j * 3], vals[j * 3 + 1], vals[j * 3 + 2]);
      const alpha = (t - times[i]) / Math.max(1e-6, times[j] - times[i]);
      return v0.lerp(v1, alpha);
    };

    const boneOrder = [];
    const visit = (obj) => {
      if (obj.name && xRig.map.has(xPrefix + obj.name)) {
        if (!/(Thumb|Index|Middle|Ring|Pinky)[1-4]$/.test(obj.name)) boneOrder.push(obj.name);
      }
      for (const ch of obj.children) visit(ch);
    };
    visit(rRig.root);

    // Subsample dense 60fps clips cleanly if > 48 frames to keep GLB lean & fast
    const step = canonicalTimes.length > 52 ? 2 : 1;
    const sampledTimes = [];
    for (let k = 0; k < canonicalTimes.length; k += step) sampledTimes.push(canonicalTimes[k]);
    if (sampledTimes[sampledTimes.length - 1] !== canonicalTimes[canonicalTimes.length - 1]) {
      sampledTimes.push(canonicalTimes[canonicalTimes.length - 1]);
    }

    const nFrames = sampledTimes.length;
    const outQuats = new Map();
    for (const bName of boneOrder) outQuats.set(bName, new Float32Array(nFrames * 4));
    const outHipsPos = new Float32Array(nFrames * 3);

    const rHipsParent = rRig.map.get('Hips').parent;
    const rHipsParentInvMat = new THREE.Matrix4().copy(rHipsParent.matrixWorld).invert();

    for (let f = 0; f < nFrames; f++) {
      const t = sampledTimes[f];
      for (const [bName, obj] of xRig.map) {
        const ch = chanByBone.get(bName);
        if (ch?.rotation) obj.quaternion.copy(sampleQuat(ch.rotation, t));
        else obj.quaternion.copy(xRestLocal.get(bName));
        if (bName === xPrefix + 'Hips' && ch?.translation) {
          obj.position.copy(sampleVec3(ch.translation, t));
        }
      }
      xRig.root.updateMatrixWorld(true);

      const xHipsPos = getWorldPos(xBone('Hips'));
      const deltaW = xHipsPos.clone().sub(xHipsRestPos).multiplyScalar(hipsScale);
      // Zero horizontal drift in-place so walk/run stays rooted at character origin!
      deltaW.x = 0;
      deltaW.z = 0;
      const rTargetWorldPos = rHipsRestPos.clone().add(deltaW);
      const rLocalPos = rTargetWorldPos.clone().applyMatrix4(rHipsParentInvMat);
      outHipsPos[f * 3] = rLocalPos.x;
      outHipsPos[f * 3 + 1] = rLocalPos.y;
      outHipsPos[f * 3 + 2] = rLocalPos.z;
      rRig.map.get('Hips').position.copy(rLocalPos);

      for (const bName of boneOrder) {
        const xKey = xPrefix + bName;
        const xObj = xRig.map.get(xKey);
        const rObj = rRig.map.get(bName);
        if (!xObj || !rObj) continue;
        const wS = getWorldQuat(xObj);
        const dW = wS.clone().multiply(xRestW.get(xKey).clone().invert());
        // Narrow Xbot's overly wide 46cm idle stance cleanly down the whole leg to natural relaxed hip-width (~22cm)!
        if (dstName === 'Idle' && /^(Left|Right)(UpLeg|Leg|Foot|ToeBase)$/.test(bName)) {
          const sign = bName.startsWith('Left') ? -1 : 1;
          const qNarrow = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), sign * 0.115);
          dW.premultiply(qNarrow);
        }
        const wT = dW.multiply(rRestW.get(bName));
        rObj.parent.updateMatrixWorld(false);
        const wParentT = getWorldQuat(rObj.parent);
        const qLocalT = wParentT.invert().multiply(wT).normalize();
        rObj.quaternion.copy(qLocalT);
        rObj.updateMatrixWorld(false);

        const arr = outQuats.get(bName);
        arr[f * 4] = qLocalT.x;
        arr[f * 4 + 1] = qLocalT.y;
        arr[f * 4 + 2] = qLocalT.z;
        arr[f * 4 + 3] = qLocalT.w;
      }

      if (f === 0 || f === Math.floor(nFrames / 2)) {
        rRig.root.updateMatrixWorld(true);
        const headY = getWorldPos(rRig.map.get('Head')).y;
        const lHand = getWorldPos(rRig.map.get('LeftHand'));
        const lFoot = getWorldPos(rRig.map.get('LeftFoot'));
        const rFoot = getWorldPos(rRig.map.get('RightFoot'));
        console.log(`  [${dstName} f=${f}] headY=${headY.toFixed(2)} lHand=(${lHand.x.toFixed(2)},${lHand.y.toFixed(2)},${lHand.z.toFixed(2)}) feetX=(${lFoot.x.toFixed(2)},${rFoot.x.toFixed(2)}) feetY=(${lFoot.y.toFixed(2)},${rFoot.y.toFixed(2)})`);
      }
    }

    const dstAnim = rDoc.createAnimation(dstName);
    const timeAcc = rDoc.createAccessor(`${dstName}_t`).setType('SCALAR').setArray(new Float32Array(sampledTimes)).setBuffer(buf);

    const hipsNode = rNodeByName.get('Hips');
    const hpAcc = rDoc.createAccessor(`${dstName}_hips_t`).setType('VEC3').setArray(outHipsPos).setBuffer(buf);
    const hpSamp = rDoc.createAnimationSampler().setInput(timeAcc).setOutput(hpAcc).setInterpolation('LINEAR');
    const hpChan = rDoc.createAnimationChannel().setTargetNode(hipsNode).setTargetPath('translation').setSampler(hpSamp);
    dstAnim.addSampler(hpSamp).addChannel(hpChan);

    for (const bName of boneOrder) {
      const node = rNodeByName.get(bName);
      if (!node) continue;
      const qAcc = rDoc.createAccessor(`${dstName}_${bName}_r`).setType('VEC4').setArray(outQuats.get(bName)).setBuffer(buf);
      const qSamp = rDoc.createAnimationSampler().setInput(timeAcc).setOutput(qAcc).setInterpolation('LINEAR');
      const qChan = rDoc.createAnimationChannel().setTargetNode(node).setTargetPath('rotation').setSampler(qSamp);
      dstAnim.addSampler(qSamp).addChannel(qChan);
    }
  }

  // Synthesize crisp biomechanical world-space clips directly onto the RPM skeleton:
  // - JumpStart (takeoff crouch -> explosive upward launch)
  // - JumpAir   (athletic mid-air leap with tucked front knee, trailing leg & balanced arms)
  // - Fall      (descending landing anticipation with legs reaching downward)
  // - Land      (shock-absorbing knee bend crouch -> upright recovery)
  // - Sit       (relaxed campus bench/table seated pose with subtle breathing!)
  {
    const boneOrder = [];
    const visitD = (obj) => {
      if (obj.name && rRestW.has(obj.name) && !/(Thumb|Index|Middle|Ring|Pinky)[1-4]$/.test(obj.name)) {
        if (['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head',
             'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand',
             'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand',
             'LeftUpLeg', 'LeftLeg', 'LeftFoot',
             'RightUpLeg', 'RightLeg', 'RightFoot'].includes(obj.name)) {
          boneOrder.push(obj.name);
        }
      }
      for (const ch of obj.children) visitD(ch);
    };
    visitD(rRig.root);

    const rHipsParent = rRig.map.get('Hips').parent;
    const rHipsParentInvMat = new THREE.Matrix4().copy(rHipsParent.matrixWorld).invert();
    const limbChildren = {
      LeftUpLeg: 'LeftLeg',
      RightUpLeg: 'RightLeg',
      LeftLeg: 'LeftFoot',
      RightLeg: 'RightFoot',
      LeftArm: 'LeftForeArm',
      RightArm: 'RightForeArm',
      LeftForeArm: 'LeftHand',
      RightForeArm: 'RightHand',
    };
    const restDirW = new Map();
    for (const [nm, obj] of rRig.map) {
      const gn = rNodeByName.get(nm);
      if (gn) {
        const t = gn.getTranslation(), r = gn.getRotation();
        obj.position.set(t[0], t[1], t[2]);
        obj.quaternion.set(r[0], r[1], r[2], r[3]);
      }
    }
    rRig.root.updateMatrixWorld(true);
    for (const [pB, cB] of Object.entries(limbChildren)) {
      const pO = rRig.map.get(pB), cO = rRig.map.get(cB);
      if (pO && cO) restDirW.set(pB, getWorldPos(cO).sub(getWorldPos(pO)).normalize());
    }

    const v3 = (x, y, z) => new THREE.Vector3(x, y, z).normalize();
    const rotEuler = (rx, ry, rz) => new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'XYZ'));

    // Note RPM world coordinates: character faces +Z, +X = character's left, +Y = up!
    const bakeBioClip = (clipName, frames) => {
      const nF = frames.length;
      const times = new Float32Array(frames.map((fr) => fr.t));
      const outQuats = new Map();
      for (const b of boneOrder) outQuats.set(b, new Float32Array(nF * 4));
      const outHipsPos = new Float32Array(nF * 3);

      for (let f = 0; f < nF; f++) {
        const fr = frames[f];
        const targetWorldHips = new THREE.Vector3(0, fr.hipsY, fr.hipsZ || 0);
        const localHips = targetWorldHips.clone().applyMatrix4(rHipsParentInvMat);
        outHipsPos[f * 3] = localHips.x;
        outHipsPos[f * 3 + 1] = localHips.y;
        outHipsPos[f * 3 + 2] = localHips.z;
        rRig.map.get('Hips').position.copy(localHips);

        for (const bName of boneOrder) {
          const rObj = rRig.map.get(bName);
          if (!rObj) continue;
          let dW;
          if (fr.aim?.[bName] && restDirW.has(bName)) {
            dW = new THREE.Quaternion().setFromUnitVectors(restDirW.get(bName), fr.aim[bName]);
          } else if (fr.rot?.[bName]) {
            dW = fr.rot[bName];
          } else {
            dW = new THREE.Quaternion();
          }
          const wT = dW.clone().multiply(rRestW.get(bName));
          rObj.parent.updateMatrixWorld(false);
          const wParentT = getWorldQuat(rObj.parent);
          const qLocalT = wParentT.invert().multiply(wT).normalize();
          rObj.quaternion.copy(qLocalT);
          rObj.updateMatrixWorld(false);
          const arr = outQuats.get(bName);
          arr[f * 4] = qLocalT.x;
          arr[f * 4 + 1] = qLocalT.y;
          arr[f * 4 + 2] = qLocalT.z;
          arr[f * 4 + 3] = qLocalT.w;
        }
      }

      const anim = rDoc.createAnimation(clipName);
      const tAcc = rDoc.createAccessor(`${clipName}_t`).setType('SCALAR').setArray(times).setBuffer(buf);
      const hpAcc = rDoc.createAccessor(`${clipName}_hips_t`).setType('VEC3').setArray(outHipsPos).setBuffer(buf);
      const hpSamp = rDoc.createAnimationSampler().setInput(tAcc).setOutput(hpAcc).setInterpolation('LINEAR');
      anim.addSampler(hpSamp).addChannel(
        rDoc.createAnimationChannel().setTargetNode(rNodeByName.get('Hips')).setTargetPath('translation').setSampler(hpSamp),
      );
      for (const bName of boneOrder) {
        const node = rNodeByName.get(bName);
        if (!node) continue;
        const qAcc = rDoc.createAccessor(`${clipName}_${bName}_r`).setType('VEC4').setArray(outQuats.get(bName)).setBuffer(buf);
        const qSamp = rDoc.createAnimationSampler().setInput(tAcc).setOutput(qAcc).setInterpolation('LINEAR');
        anim.addSampler(qSamp).addChannel(
          rDoc.createAnimationChannel().setTargetNode(node).setTargetPath('rotation').setSampler(qSamp),
        );
      }
      console.log(`  [Baked ${clipName}] ${nF} keyframes`);
    };

    const restY = rHipsRestPos.y;

    // 1. JumpStart: crisp 180ms athletic takeoff (crouch preload -> explosive extension -> upward tuck)
    bakeBioClip('JumpStart', [
      {
        t: 0.0,
        hipsY: restY - 0.16,
        rot: { Hips: rotEuler(0.14, 0, 0), Spine: rotEuler(0.16, 0, 0), Spine1: rotEuler(0.10, 0, 0), Head: rotEuler(-0.18, 0, 0) },
        aim: {
          LeftUpLeg: v3(0.05, -0.74, 0.67), RightUpLeg: v3(-0.05, -0.74, 0.67),
          LeftLeg: v3(0.03, -0.82, -0.57), RightLeg: v3(-0.03, -0.82, -0.57),
          LeftArm: v3(0.24, -0.74, -0.62), RightArm: v3(-0.24, -0.74, -0.62),
          LeftForeArm: v3(0.18, -0.45, -0.87), RightForeArm: v3(-0.18, -0.45, -0.87),
        },
      },
      {
        t: 0.08,
        hipsY: restY + 0.03,
        rot: { Hips: rotEuler(0.04, 0, 0), Spine: rotEuler(0.05, 0, 0), Head: rotEuler(-0.06, 0, 0) },
        aim: {
          LeftUpLeg: v3(0.04, -0.97, -0.22), RightUpLeg: v3(-0.04, -0.92, 0.38),
          LeftLeg: v3(0.03, -0.96, -0.28), RightLeg: v3(-0.03, -0.95, -0.30),
          LeftArm: v3(0.32, -0.28, 0.90), RightArm: v3(-0.32, -0.28, 0.90),
          LeftForeArm: v3(0.18, 0.42, 0.89), RightForeArm: v3(-0.18, 0.42, 0.89),
        },
      },
      {
        t: 0.18,
        hipsY: restY + 0.05,
        rot: { Hips: rotEuler(0.08, 0, 0), Spine: rotEuler(0.09, 0, 0), Head: rotEuler(-0.10, 0, 0) },
        aim: {
          LeftUpLeg: v3(0.06, -0.88, -0.46), RightUpLeg: v3(-0.06, -0.58, 0.81),
          LeftLeg: v3(0.04, -0.76, -0.65), RightLeg: v3(-0.04, -0.90, -0.42),
          LeftArm: v3(0.48, -0.18, 0.85), RightArm: v3(-0.48, -0.34, 0.80),
          LeftForeArm: v3(0.28, 0.38, 0.88), RightForeArm: v3(-0.28, 0.25, 0.92),
        },
      },
    ]);

    // 2. JumpAir: athletic mid-air stride/tuck pose with natural balance drift
    bakeBioClip('JumpAir', [
      {
        t: 0.0,
        hipsY: restY + 0.04,
        rot: { Hips: rotEuler(0.08, 0, 0), Spine: rotEuler(0.09, 0, 0), Head: rotEuler(-0.10, 0, 0) },
        aim: {
          LeftUpLeg: v3(0.06, -0.88, -0.46), RightUpLeg: v3(-0.06, -0.58, 0.81),
          LeftLeg: v3(0.04, -0.76, -0.65), RightLeg: v3(-0.04, -0.90, -0.42),
          LeftArm: v3(0.48, -0.18, 0.85), RightArm: v3(-0.48, -0.34, 0.80),
          LeftForeArm: v3(0.28, 0.38, 0.88), RightForeArm: v3(-0.28, 0.25, 0.92),
        },
      },
      {
        t: 0.30,
        hipsY: restY + 0.02,
        rot: { Hips: rotEuler(0.06, 0, 0), Spine: rotEuler(0.08, 0, 0), Head: rotEuler(-0.08, 0, 0) },
        aim: {
          LeftUpLeg: v3(0.07, -0.92, -0.36), RightUpLeg: v3(-0.07, -0.68, 0.72),
          LeftLeg: v3(0.04, -0.84, -0.54), RightLeg: v3(-0.04, -0.94, -0.32),
          LeftArm: v3(0.56, -0.26, 0.78), RightArm: v3(-0.56, -0.32, 0.76),
          LeftForeArm: v3(0.36, 0.26, 0.89), RightForeArm: v3(-0.36, 0.20, 0.91),
        },
      },
      {
        t: 0.60,
        hipsY: restY + 0.04,
        rot: { Hips: rotEuler(0.08, 0, 0), Spine: rotEuler(0.09, 0, 0), Head: rotEuler(-0.10, 0, 0) },
        aim: {
          LeftUpLeg: v3(0.06, -0.88, -0.46), RightUpLeg: v3(-0.06, -0.58, 0.81),
          LeftLeg: v3(0.04, -0.76, -0.65), RightLeg: v3(-0.04, -0.90, -0.42),
          LeftArm: v3(0.48, -0.18, 0.85), RightArm: v3(-0.48, -0.34, 0.80),
          LeftForeArm: v3(0.28, 0.38, 0.88), RightForeArm: v3(-0.28, 0.25, 0.92),
        },
      },
    ]);

    // 3. Fall: descending landing anticipation (legs extending downward ready for ground impact!)
    bakeBioClip('Fall', [
      {
        t: 0.0,
        hipsY: restY,
        rot: { Hips: rotEuler(0.06, 0, 0), Spine: rotEuler(0.08, 0, 0), Head: rotEuler(-0.04, 0, 0) },
        aim: {
          LeftUpLeg: v3(0.07, -0.93, 0.34), RightUpLeg: v3(-0.07, -0.88, 0.46),
          LeftLeg: v3(0.05, -0.98, -0.18), RightLeg: v3(-0.05, -0.96, -0.24),
          LeftArm: v3(0.68, -0.38, 0.62), RightArm: v3(-0.68, -0.38, 0.62),
          LeftForeArm: v3(0.48, 0.12, 0.87), RightForeArm: v3(-0.48, 0.12, 0.87),
        },
      },
      {
        t: 0.30,
        hipsY: restY - 0.02,
        rot: { Hips: rotEuler(0.08, 0, 0), Spine: rotEuler(0.10, 0, 0), Head: rotEuler(-0.06, 0, 0) },
        aim: {
          LeftUpLeg: v3(0.08, -0.94, 0.32), RightUpLeg: v3(-0.08, -0.92, 0.38),
          LeftLeg: v3(0.05, -0.99, -0.12), RightLeg: v3(-0.05, -0.98, -0.16),
          LeftArm: v3(0.74, -0.28, 0.60), RightArm: v3(-0.74, -0.28, 0.60),
          LeftForeArm: v3(0.54, 0.20, 0.82), RightForeArm: v3(-0.54, 0.20, 0.82),
        },
      },
      {
        t: 0.60,
        hipsY: restY,
        rot: { Hips: rotEuler(0.06, 0, 0), Spine: rotEuler(0.08, 0, 0), Head: rotEuler(-0.04, 0, 0) },
        aim: {
          LeftUpLeg: v3(0.07, -0.93, 0.34), RightUpLeg: v3(-0.07, -0.88, 0.46),
          LeftLeg: v3(0.05, -0.98, -0.18), RightLeg: v3(-0.05, -0.96, -0.24),
          LeftArm: v3(0.68, -0.38, 0.62), RightArm: v3(-0.68, -0.38, 0.62),
          LeftForeArm: v3(0.48, 0.12, 0.87), RightForeArm: v3(-0.48, 0.12, 0.87),
        },
      },
    ]);

    // 4. Land: 280ms realistic knee-flex impact absorption -> smooth recovery to standing
    bakeBioClip('Land', [
      {
        t: 0.0,
        hipsY: restY - 0.05,
        rot: { Hips: rotEuler(0.08, 0, 0), Spine: rotEuler(0.10, 0, 0), Head: rotEuler(-0.10, 0, 0) },
        aim: {
          LeftUpLeg: v3(0.06, -0.88, 0.46), RightUpLeg: v3(-0.06, -0.88, 0.46),
          LeftLeg: v3(0.04, -0.92, -0.38), RightLeg: v3(-0.04, -0.92, -0.38),
          LeftArm: v3(0.45, -0.62, 0.64), RightArm: v3(-0.45, -0.62, 0.64),
          LeftForeArm: v3(0.28, -0.20, 0.94), RightForeArm: v3(-0.28, -0.20, 0.94),
        },
      },
      {
        t: 0.10,
        hipsY: restY - 0.20,
        rot: { Hips: rotEuler(0.16, 0, 0), Spine: rotEuler(0.18, 0, 0), Spine1: rotEuler(0.10, 0, 0), Head: rotEuler(-0.22, 0, 0) },
        aim: {
          LeftUpLeg: v3(0.07, -0.68, 0.73), RightUpLeg: v3(-0.07, -0.68, 0.73),
          LeftLeg: v3(0.04, -0.78, -0.62), RightLeg: v3(-0.04, -0.78, -0.62),
          LeftArm: v3(0.36, -0.58, 0.72), RightArm: v3(-0.36, -0.58, 0.72),
          LeftForeArm: v3(0.22, -0.15, 0.96), RightForeArm: v3(-0.22, -0.15, 0.96),
        },
      },
      {
        t: 0.28,
        hipsY: restY,
        rot: { Hips: rotEuler(0.02, 0, 0), Spine: rotEuler(0.02, 0, 0), Head: rotEuler(-0.02, 0, 0) },
        aim: {
          LeftUpLeg: v3(0.04, -0.99, 0.08), RightUpLeg: v3(-0.04, -0.99, 0.08),
          LeftLeg: v3(0.03, -0.99, -0.08), RightLeg: v3(-0.03, -0.99, -0.08),
          LeftArm: v3(0.20, -0.97, 0.10), RightArm: v3(-0.20, -0.97, 0.10),
          LeftForeArm: v3(0.10, -0.95, 0.28), RightForeArm: v3(-0.10, -0.95, 0.28),
        },
      },
    ]);

    // 5. Sit: relaxed bench/table seated student pose with gentle breathing & reading head motion
    bakeBioClip('Sit', [
      {
        t: 0.0,
        hipsY: 0.49,
        rot: { Hips: rotEuler(-0.04, 0, 0), Spine: rotEuler(0.06, 0, 0), Spine1: rotEuler(0.04, 0, 0), Neck: rotEuler(0.10, 0, 0), Head: rotEuler(0.12, 0, 0) },
        aim: {
          LeftUpLeg: v3(0.06, 0.04, 0.99), RightUpLeg: v3(-0.06, 0.04, 0.99),
          LeftLeg: v3(0.02, -0.98, 0.16), RightLeg: v3(-0.02, -0.98, 0.16),
          LeftArm: v3(0.18, -0.82, 0.54), RightArm: v3(-0.18, -0.82, 0.54),
          LeftForeArm: v3(-0.24, -0.35, 0.90), RightForeArm: v3(0.24, -0.35, 0.90),
        },
      },
      {
        t: 1.4,
        hipsY: 0.495,
        rot: { Hips: rotEuler(-0.04, 0, 0), Spine: rotEuler(0.04, 0.03, 0), Spine1: rotEuler(0.03, 0, 0), Neck: rotEuler(0.08, 0.04, 0), Head: rotEuler(0.10, 0.06, 0) },
        aim: {
          LeftUpLeg: v3(0.06, 0.04, 0.99), RightUpLeg: v3(-0.06, 0.04, 0.99),
          LeftLeg: v3(0.02, -0.98, 0.16), RightLeg: v3(-0.02, -0.98, 0.16),
          LeftArm: v3(0.18, -0.80, 0.56), RightArm: v3(-0.18, -0.80, 0.56),
          LeftForeArm: v3(-0.24, -0.32, 0.91), RightForeArm: v3(0.24, -0.32, 0.91),
        },
      },
      {
        t: 2.8,
        hipsY: 0.49,
        rot: { Hips: rotEuler(-0.04, 0, 0), Spine: rotEuler(0.06, 0, 0), Spine1: rotEuler(0.04, 0, 0), Neck: rotEuler(0.10, 0, 0), Head: rotEuler(0.12, 0, 0) },
        aim: {
          LeftUpLeg: v3(0.06, 0.04, 0.99), RightUpLeg: v3(-0.06, 0.04, 0.99),
          LeftLeg: v3(0.02, -0.98, 0.16), RightLeg: v3(-0.02, -0.98, 0.16),
          LeftArm: v3(0.18, -0.82, 0.54), RightArm: v3(-0.18, -0.82, 0.54),
          LeftForeArm: v3(-0.24, -0.35, 0.90), RightForeArm: v3(0.24, -0.35, 0.90),
        },
      },
    ]);
  }

  await rDoc.transform(
    textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [512, 512], quality: 82 }),
    dedup(),
    prune({ keepLeaves: true }),
    meshopt({ encoder: MeshoptEncoder, level: 'medium' }),
  );
  const outPath = path.join(OUT, dstFile);
  await io.write(outPath, rDoc);
  console.log(`  => [${dstFile}] ${countTris(rDoc)} tris, ${(fs.statSync(outPath).size / 1024).toFixed(1)} KB, skins=${rDoc.getRoot().listSkins().length}`);
}

await retargetXbotToRpm('rpm_male.glb', 'character.glb');
await retargetXbotToRpm('rpm_female.glb', 'character_f.glb');
