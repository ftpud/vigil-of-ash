// Mixamo clip playback on any mixamo-named skeleton.
// Clips are stored as model-space rotation deltas from T-pose, so retargeting is just  world = delta * targetTPose.
import * as T from 'three';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';

const PARENT = { Spine:'Hips', Spine1:'Spine', Spine2:'Spine1', Neck:'Spine2', Head:'Neck', LeftShoulder:'Spine2', LeftArm:'LeftShoulder', LeftForeArm:'LeftArm', LeftHand:'LeftForeArm', RightShoulder:'Spine2', RightArm:'RightShoulder', RightForeArm:'RightArm', RightHand:'RightForeArm', LeftUpLeg:'Hips', LeftLeg:'LeftUpLeg', LeftFoot:'LeftLeg', LeftToeBase:'LeftFoot', RightUpLeg:'Hips', RightLeg:'RightUpLeg', RightFoot:'RightLeg', RightToeBase:'RightFoot' };
// direction each limb bone points at in the reference T-pose (character faces +Z, its left is +X)
const TDIR = { LeftArm:[1,0,0,'LeftForeArm'], LeftForeArm:[1,0,0,'LeftHand'], LeftHand:[1,0,0,'LeftHandMiddle1'], RightArm:[-1,0,0,'RightForeArm'], RightForeArm:[-1,0,0,'RightHand'], RightHand:[-1,0,0,'RightHandMiddle1'], LeftUpLeg:[0,-1,0,'LeftLeg'], LeftLeg:[0,-1,0,'LeftFoot'], RightUpLeg:[0,-1,0,'RightLeg'], RightLeg:[0,-1,0,'RightFoot'] };
let META, BUF, BN;
export const clips = {};
export async function loadClips() {
  [META, BUF] = await Promise.all([fetch('anims/clips.json').then(r => r.json()), fetch('anims/clips.bin').then(r => r.arrayBuffer())]);
  BN = META.bones;
  for (const [k, c] of Object.entries(META.clips)) clips[k] = { name: k, frames: c.frames, dur: c.dur, move: c.move, pos: new Float32Array(BUF, c.pos, c.frames * 3), rot: new Int16Array(BUF, c.rot, c.frames * BN.length * 4) };
}
const NB = 22, S = 1 / 32767;
function sample(c, t, q, p) {
  const f = Math.min(Math.max(t * META.fps, 0), c.frames - 1.001), i = f | 0, a = f - i, b = 1 - a, r = c.rot, A = i * NB * 4, B = A + NB * 4;
  for (let k = 0; k < NB * 4; k++) q[k] = (r[A + k] * b + r[B + k] * a) * S;
  const P = c.pos, j = i * 3; for (let k = 0; k < 3; k++) p[k] = P[j + k] * b + P[j + 3 + k] * a;
}
function mixInto(D, E, a, mask) {
  for (let i = 0; i < NB; i++) {
    const w = mask ? a * mask[i] : a; if (w <= 0) continue; const k = i * 4;
    const s = D[k] * E[k] + D[k + 1] * E[k + 1] + D[k + 2] * E[k + 2] + D[k + 3] * E[k + 3] < 0 ? -w : w, u = 1 - w;
    for (let j = 0; j < 4; j++) D[k + j] = D[k + j] * u + E[k + j] * s;
  }
}
const UP = ['Spine1','Spine2','Neck','Head','LeftShoulder','LeftArm','LeftForeArm','LeftHand','RightShoulder','RightArm','RightForeArm','RightHand'];
const LEFTARM = ['LeftShoulder','LeftArm','LeftForeArm','LeftHand'], RIGHTARM = ['RightShoulder','RightArm','RightForeArm','RightHand'];
const _q = new T.Quaternion(), _q2 = new T.Quaternion(), _v = new T.Vector3(), _m = new T.Matrix4(), Y = new T.Vector3(0, 1, 0), X = new T.Vector3(1, 0, 0), Z = new T.Vector3(0, 0, 1);

export class Rig {
  constructor(scene, height, opts = {}) {
    this.root = new T.Group(); this.inner = new T.Group(); this.root.add(this.inner);
    const m = cloneSkinned(scene); this.inner.add(m); this.inner.rotation.y = -Math.PI / 2; this.inner.scale.setScalar(height); this.height = height;
    this.bone = {}; this.meshes = [];
    m.traverse(o => { if (o.isBone) this.bone[o.name.replace(/^mixamorig:?/, '')] = o; if (o.isMesh) { this.meshes.push(o); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } });
    this.root.updateMatrixWorld(true);
    const wq = {}, wp = {}; for (const n in this.bone) { wq[n] = this.bone[n].getWorldQuaternion(new T.Quaternion()); wp[n] = this.bone[n].getWorldPosition(new T.Vector3()); }
    const corr = {};
    this.tq = BN.map(n => { const d = TDIR[n]; const c = new T.Quaternion(); if (d && wp[d[3]]) c.setFromUnitVectors(_v.copy(wp[d[3]]).sub(wp[n]).normalize(), new T.Vector3(d[0], d[1], d[2])); corr[n] = c; return c.clone().multiply(wq[n]); });
    this.b = BN.map(n => this.bone[n]); this.par = BN.map(n => BN.indexOf(PARENT[n]));
    const hp = this.bone.Hips.parent; this.hipPQ = hp.getWorldQuaternion(new T.Quaternion()).invert(); this.hipInv = hp.matrixWorld.clone().invert(); this.hipRest = wp.Hips.clone(); this.hipH = wp.Hips.y;
    // finger grip pose
    const grip = opts.grip ?? 1; for (const side of ['Left', 'Right']) { const c = corr[side + 'Hand'], sg = side === 'Right' ? 1 : -1; const g = Array.isArray(grip) ? grip[side === 'Right' ? 1 : 0] : grip;
      for (const f of ['Index', 'Middle', 'Ring', 'Pinky']) for (let k = 1; k <= 3; k++) { const n = `${side}Hand${f}${k}`, bo = this.bone[n]; if (!bo) continue; const pn = k === 1 ? side + 'Hand' : `${side}Hand${f}${k - 1}`; const a = 1.15 * g;
        const W = new T.Quaternion().setFromAxisAngle(Z, sg * a * k).multiply(c).multiply(wq[n]), PW = new T.Quaternion().setFromAxisAngle(Z, sg * a * (k - 1)).multiply(c).multiply(wq[pn]); bo.quaternion.copy(PW.invert().multiply(W)); } }
    this.D = new Float32Array(NB * 4); this.E = new Float32Array(NB * 4); this.F = new Float32Array(NB * 4); this.p = [0, 1, 0]; this.pe = [0, 1, 0]; this.pf = [0, 1, 0];
    this.wq = BN.map(() => new T.Quaternion());
    this.masks = { upper: BN.map(n => UP.includes(n) ? (n === 'Spine1' ? .5 : 1) : n === 'Spine' ? .25 : 0), left: BN.map(n => LEFTARM.includes(n) ? 1 : 0), right: BN.map(n => RIGHTARM.includes(n) ? 1 : 0) };
    this.nodes = []; this.up = null; this.upW = 0; this.motion = new T.Vector3(); this.loco = { entries: [], phase: 0, rate: 1 }; this.look = 0; this.lookPitch = 0; this.lean = 0; this.hipY = 0; this.additive = 0;
    this.tpose();
  }
  tpose() { for (let i = 0; i < NB; i++) { this.D[i * 4] = this.D[i * 4 + 1] = this.D[i * 4 + 2] = 0; this.D[i * 4 + 3] = 1; } this.p = [0, 1, 0]; this.apply(); this.root.updateMatrixWorld(true); }
  // attach object to a bone; pos/quaternion given in T-pose model space relative to the bone
  attach(bn, obj, pos, quat) { const pr = this.root.matrixWorld.clone(); this.root.updateMatrixWorld(true); const bo = this.bone[bn]; const w = new T.Matrix4().compose(bo.getWorldPosition(new T.Vector3()).applyMatrix4(_m.copy(pr).invert()).add(pos), quat, obj.scale.clone()).premultiply(pr);
    obj.matrix.copy(bo.matrixWorld.clone().invert().multiply(w)); obj.matrix.decompose(obj.position, obj.quaternion, obj.scale); bo.add(obj); }
  // full-body one-shot / looping clip
  play(name, o = {}) {
    const c = clips[name]; if (!c) throw new Error('clip ' + name);
    const n = { c, t: o.start ?? 0, speed: o.speed ?? 1, loop: !!o.loop, end: o.end ?? c.dur, w: 0, fade: o.fade ?? .15, rm: !!o.root, rmScale: o.rmScale ?? 1, lp: null, done: false, y0: o.y0 };
    if (!this.nodes.length) n.w = 1; this.nodes.push(n); this.cur = n; return n;
  }
  stop(fade = .2) { if (this.cur) { this.cur = null; this.stopFade = fade; } }
  setLoco(entries, rate) { this.loco.entries = entries; this.loco.rate = rate; }
  playUpper(name, o = {}) { const c = clips[name]; this.up = { c, t: o.start ?? 0, start: o.start ?? 0, speed: o.speed ?? 1, loop: !!o.loop, end: o.end ?? c.dur, mask: this.masks[o.mask ?? 'upper'], fade: o.fade ?? .12, out: false }; return this.up; }
  stopUpper() { if (this.up) this.up.out = true; }
  update(dt) {
    const D = this.D, E = this.E, L = this.loco; this.motion.set(0, 0, 0);
    // locomotion base
    let tot = 0, dur = 0; let dw = 0; L.free = (L.free ?? 0) + dt; for (const e of L.entries) { tot += e.w; if (!e.free) { dur += e.w * clips[e.c].dur; dw += e.w; } }
    if (tot > 0) { dur = dw > .001 ? dur / dw : 1; L.phase = (L.phase + dt * L.rate / dur) % 1; let acc = 0; for (const e of L.entries) { if (e.w <= .001) continue; const c = clips[e.c]; const ph = e.free ? (L.free / c.dur) % 1 : ((L.phase + (e.o ?? 0)) % 1); sample(c, ph * c.dur, acc ? E : D, acc ? this.pe : this.p); const P = acc ? this.pe : this.p, n3 = (c.frames - 1) * 3; for (const k of [0, 2]) P[k] -= c.pos[k] + (c.pos[n3 + k] - c.pos[k]) * ph; acc += e.w; if (acc > e.w) { const a = e.w / acc; mixInto(D, E, a); for (let k = 0; k < 3; k++) this.p[k] += (this.pe[k] - this.p[k]) * a; } } }
    // action nodes crossfade over locomotion
    let first = tot <= 0;
    for (const n of this.nodes) {
      const cur = n === this.cur; n.w = T.MathUtils.clamp(n.w + (cur ? dt / Math.max(n.fade, .001) : (this.cur ? 0 : -dt / (this.stopFade ?? .2))), 0, 1);
      if (!n.hold) n.t += dt * n.speed; if (n.t >= n.end) { if (n.loop) { n.t -= n.end; n.lp = null; } else { n.t = n.end; n.done = true; } }
      sample(n.c, n.t, E, this.pe);
      if (n.rm) { if (n.lp && cur) { this.motion.x += (this.pe[0] - n.lp[0]) * this.hipH * n.rmScale; this.motion.z += (this.pe[2] - n.lp[2]) * this.hipH * n.rmScale; } n.lp = [this.pe[0], this.pe[1], this.pe[2]]; this.pe[0] = this.pe[2] = 0; }
      const a = first ? 1 : n.w * n.w * (3 - 2 * n.w); first = false; mixInto(D, E, a); for (let k = 0; k < 3; k++) this.p[k] += (this.pe[k] - this.p[k]) * a;
    }
    // drop nodes fully covered by the current one, or fully faded
    if (this.cur && this.cur.w >= 1) this.nodes = [this.cur]; else if (!this.cur) this.nodes = this.nodes.filter(n => n.w > 0);
    // masked layer
    const u = this.up; if (u) { this.upW = T.MathUtils.clamp(this.upW + (u.out ? -dt : dt) / u.fade, 0, 1); u.t += dt * u.speed; if (u.t >= u.end) { if (u.loop) u.t = u.start; else { u.t = u.end; u.done = true; } } sample(u.c, u.t, this.F, this.pf); mixInto(D, this.F, this.upW, u.mask); if (u.out && this.upW <= 0) this.up = null; }
    this.apply();
  }
  apply() {
    const D = this.D;
    for (let i = 0; i < NB; i++) {
      const k = i * 4; _q.set(D[k], D[k + 1], D[k + 2], D[k + 3]).normalize();
      const n = BN[i]; // procedural: look-at twist through the spine, lean
      if (this.look || this.lookPitch) { const f = n === 'Head' ? .9 : n === 'Neck' ? .6 : n === 'Spine2' ? .3 : (n.includes('Arm') || n.includes('Hand') || n.includes('Shoulder')) ? .3 : 0; if (f) { _q.premultiply(_q2.setFromAxisAngle(Y, this.look * f)); if (this.lookPitch) _q.premultiply(_q2.setFromAxisAngle(X, this.lookPitch * f)); } }
      if (this.lean && !n.includes('Leg') && !n.includes('Foot') && !n.includes('Toe')) _q.premultiply(_q2.setFromAxisAngle(Z, this.lean));
      if (this.additive && !n.includes('Leg') && !n.includes('Foot') && !n.includes('Toe') && n !== 'Hips') _q.premultiply(_q2.setFromAxisAngle(X, -this.additive));
      this.wq[i].copy(_q).multiply(this.tq[i]);
      const b = this.b[i], pi = this.par[i]; if (pi < 0) b.quaternion.copy(this.hipPQ).multiply(this.wq[i]); else b.quaternion.copy(_q2.copy(this.wq[pi]).invert()).multiply(this.wq[i]);
    }
    const h = this.hipH; _v.set(this.p[0] * h + this.hipRest.x, this.p[1] * h + this.hipY, this.p[2] * h + this.hipRest.z).applyMatrix4(this.hipInv); this.bone.Hips.position.copy(_v);
  }
}
