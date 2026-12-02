// Mixamo clips (local FBX copies in assets/mixamo_local, never redistributed) driving a Toon2D skeleton.
// The FBX skeleton is played on its own (hidden), then the joints that the toon rig needs are read in world space and
// mapped onto it: hips height -> crouch, hips->neck direction -> bend + yaw, hand positions relative to the shoulders
// -> hand IK targets (scaled from the Mixamo arm length to ours), feet -> planted foot positions. Head roll/pitch ->
// head tilt. Everything is a pure function of the clip time.
import * as THREE from 'three/webgpu';
import { FBXLoader } from '../vendor/jsm/loaders/FBXLoader.js';
import { BODY } from './toon2d.js';

const NAMES = { pL: 'LeftHandMiddle1', pR: 'RightHandMiddle1', hips: 'Hips', spine: 'Spine2', neck: 'Neck', head: 'Head', top: 'HeadTop_End', sL: 'LeftArm', eL: 'LeftForeArm', wL: 'LeftHand', sR: 'RightArm', eR: 'RightForeArm', wR: 'RightHand', hL: 'LeftUpLeg', kL: 'LeftLeg', fL: 'LeftFoot', hR: 'RightUpLeg', kR: 'RightLeg', fR: 'RightFoot' };

export async function loadMixamo(url) {
  const g = await new FBXLoader().loadAsync(url);
  const bones = {}; g.traverse((o) => { if (!o.isBone) return; const n = o.name.replace(/^mixamorig\d*:?/, ''); for (const [k, v] of Object.entries(NAMES)) if (n === v) bones[k] = o; });
  const mixer = new THREE.AnimationMixer(g), clip = g.animations[0], act = mixer.clipAction(clip); act.play();
  const sample = (t) => { mixer.setTime(Math.min(t, clip.duration - 1e-3)); g.updateMatrixWorld(true); const P = {}; for (const [k, b] of Object.entries(bones)) P[k] = b.getWorldPosition(new THREE.Vector3()); return P; };
  const P0 = sample(0), height = P0.top ? P0.top.y - Math.min(P0.fL.y, P0.fR.y) : 1, arm = P0.sR.distanceTo(P0.eR) + P0.eR.distanceTo(P0.wR);
  return { model: g, clip, duration: clip.duration, bones, sample, height, arm, missing: Object.keys(NAMES).filter((k) => !bones[k]) };
}

// toon pose fields from the clip at time t, for a toon standing at root facing yaw (the clip's facing at t=0 maps to yaw)
export function toonFromMixamo(M, t, { root, yaw = 0, scale = 1, holdFeet = true } = {}) {
  const P = M.sample(t), P0 = M.sample(0), B = BODY, k = (B.upperArm + B.foreArm) * scale / M.arm;
  // clip frame: Mixamo characters face +z; turn the clip into the toon's facing
  const rot = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw), V3 = (v) => v.clone().setX(-v.x).applyQuaternion(rot);   // mirror x: a Mixamo body's right is -x, the toon's R side is +right
  const legLen = (P0.hips.y - Math.min(P0.fL.y, P0.fR.y)), crouch = Math.max(0, Math.min(1, (1 - (P.hips.y - Math.min(P.fL.y, P.fR.y)) / legLen) / 0.58));
  const sp = P.neck.clone().sub(P.hips).normalize(), fwd0 = new THREE.Vector3(0, 0, 1), bend = Math.atan2(sp.dot(fwd0), sp.y);
  const side = Math.atan2(sp.x, sp.y);   // sideways lean (head tilt cue)
  const hd = P.top.clone().sub(P.head).normalize(), tilt = Math.atan2(hd.x, hd.y) - side;
  // hands: offset from the matching shoulder in the clip, scaled to the toon's arm, hung off the toon's shoulder by the caller
  const hand = (s) => V3(P['w' + s].clone().sub(P['s' + s]).multiplyScalar(k));
  const elbow = (s) => V3(P['e' + s].clone().sub(P['s' + s]).multiplyScalar(k));
  const foot = (s) => { const d = (holdFeet ? P0 : P)['f' + s].clone().sub(P0.hips); d.y = 0; return root.clone().add(V3(d.multiplyScalar(B.legLen * scale / legLen))); };
  // near the face the toon's big head wins: a palm (middle knuckle; the Hand bone is only the wrist) within ~3 head radii
  // of the clip head is placed in the HEAD's frame (axis up, face forward) on the toon head, so hands meet the face even
  // when the clip bows the head deep (the toon head never bows, it always faces the camera); blends out to the shoulder map
  const up = P.top.clone().sub(P.head).normalize(), Hc = P.head.clone().addScaledVector(up, 9 * M.height / 172), hr = 10 * M.height / 172;
  const fz = new THREE.Vector3(0, 0, 1).addScaledVector(up, -up.z).normalize(), rx = up.clone().cross(fz);
  const handAt = (s, J) => { const w = P['p' + s], d = w.clone().sub(Hc), near = 1 - Math.max(0, Math.min(1, (d.length() - 2.2 * hr) / (1.6 * hr))), R = B.headR * scale, q = R / hr;
    const tr = J.right, tu = new THREE.Vector3(0, 1, 0), tf = J.fwd;
    // sideways: keep the spread between the hands, but pull their shared offset toward the middle of the face (a clip head turned
    // a little aside would slide both hands off the toon face, which never turns); up/down clamped to the face (brow to chin)
    const mid = (P.pL.clone().sub(Hc).dot(rx) + P.pR.clone().sub(Hc).dot(rx)) / 2, sx = -(d.dot(rx) - 0.7 * mid) * q, sy = Math.max(-0.45 * R, Math.min(0.45 * R, d.dot(up) * q));
    const viaHead = J.head.clone().addScaledVector(tr, sx).addScaledVector(tu, sy).addScaledVector(tf, R * 0.95);   // on the face plane (the toon face is a flat card; deeper would only push past arm reach)
    const viaSh = J['s' + s].clone().add(hand(s)); return viaSh.lerp(viaHead, near * near * (3 - 2 * near)); };
  return { crouch, bend, tilt: side + tilt * 0.5, side, hand, elbow, handAt, feet: { L: { pos: foot('L'), yaw }, R: { pos: foot('R'), yaw } }, raw: P };
}
