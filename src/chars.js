// Shared character construction: rigs, weapons, per-instance FX materials
import * as T from 'three';
import { Rig } from './anim.js';
import { fxMaterial, fxUniforms } from './fx.js';
export const HEIGHT = { player: 1.86, pilgrim: 1.82, bellknight: 2.3, stalker: 2.35, witch: 2.3, brute: 3.5 };
const Q = (x, y, z) => new T.Quaternion().setFromEuler(new T.Euler(x, y, z));
const basis = (x, y, z) => new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z)); const V = (x, y, z) => new T.Vector3(x, y, z);
function prop(as, name, size, uni) { const g = new T.Group(); const m = as.models[name].scene.clone(); m.traverse(o => { if (o.isMesh) { o.material = fxMaterial(o.material, uni); o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; } }); m.scale.setScalar(size); g.add(m); return g; }
export function makeChar(as, name, o = {}) {
  const grip = { player: [.75, 1.15], pilgrim: .3, bellknight: [.5, 1.15], stalker: .12, witch: .15, brute: [1, 1.1] }[name];
  const rig = new Rig(as.models[name].scene, HEIGHT[name], { grip }); const u = fxUniforms(); rig.u = u; rig.meshes.forEach(m => m.material = fxMaterial(m.material, u)); const H = rig.height / 1.86;
  // In the T-pose a gripped blade leaves the right hand towards +Z (thumb side); the palm faces -Y.
  const hold = (name, len, gripAt, off = V(0, 0, 0), tilt = 0) => { const g = prop(as, name, len, u), w = new T.Group(); g.position.y = -gripAt * len; w.add(g); const base = new T.Object3D(), tip = new T.Object3D(); base.position.y = len * .14; tip.position.y = len * (1 - gripAt); w.add(base, tip); rig.attach('RightHand', w, V(-.085 * H, -.035 * H, .0).add(off), Q(Math.PI / 2 - tilt, 0, 0)); rig.weapon = { base, tip, g: w }; return w; };
  if (name === 'player') { hold('sword', 1.12, .13); const s = prop(as, 'shield', .92, u), sw = new T.Group(); s.position.y = -.5; sw.add(s); rig.attach('LeftForeArm', sw, V(.17, .085, .0), basis(V(0, 1, 0), V(-.35, 0, 1).normalize(), V(1, 0, .35).normalize())); rig.shield = sw; }
  if (name === 'brute') hold('greathammer', 3.0, .22);
  if (name === 'bellknight') { // mace built in code: ring of flanges on a bronze clapper
    const w = new T.Group(), iron = fxMaterial(new T.MeshStandardMaterial({ color: 0x3a3634, metalness: .85, roughness: .5 }), u), br = fxMaterial(new T.MeshStandardMaterial({ color: 0x5c6a4c, metalness: .8, roughness: .48 }), u); const add = (g, m, y) => { const q = new T.Mesh(g, m); q.position.y = y; q.castShadow = true; w.add(q); return q; };
    add(new T.CylinderGeometry(.028, .034, 1.0, 10), iron, .36); add(new T.SphereGeometry(.05, 12, 8), br, -.16); add(new T.LatheGeometry([[0, 0], [.05, 0], [.07, .05], [.12, .12], [.155, .24], [.13, .34], [.07, .4], [.05, .46], [0, .5]].map(p => new T.Vector2(...p)), 18), br, .74); for (let i = 0; i < 7; i++) { const s = new T.Shape(); s.moveTo(0, 0); s.lineTo(.12, .1); s.lineTo(.15, .22); s.lineTo(.07, .4); s.lineTo(0, .42); const f = add(new T.ExtrudeGeometry(s, { depth: .022, bevelEnabled: true, bevelSize: .006, bevelThickness: .006, bevelSegments: 1 }), iron, .77); f.rotation.y = i / 7 * Math.PI * 2; f.translateX(.075); }
    const base = new T.Object3D(), tip = new T.Object3D(); base.position.y = .3; tip.position.y = 1.25; w.add(base, tip); w.scale.setScalar(1.15); rig.attach('RightHand', w, V(-.085 * H, -.035 * H, 0), Q(Math.PI / 2, 0, 0)); rig.weapon = { base, tip, g: w };
  }
  rig.tpose(); return rig;
}
