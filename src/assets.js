import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { loadClips } from './anim.js';
const MODELS = ['player','pilgrim','bellknight','stalker','witch','brute','boss_p1','boss_p2','boss_limb','boss_fist','sword','shield','greathammer','bonfire','statue','cathedral','arch','pillar','tree','graves','brazier','rock_face_01','rock_face_02','namaqualand_boulder_02','rock_moss_set_01','dead_tree_trunk_02'];
export async function loadAssets(onProgress) {
  const gl = new GLTFLoader(); gl.setMeshoptDecoder(MeshoptDecoder); const tl = new T.TextureLoader(); const out = { models: {}, tex: {} }; let done = 0; const jobs = []; const job = p => { jobs.push(p.then(() => onProgress?.(++done / jobs.length))); };
  for (const m of MODELS) job(gl.loadAsync(`models/${m}.glb`).then(g => { out.models[m] = g; g.scene.traverse(o => { if (o.isMesh) { for (const k of ['map', 'normalMap', 'roughnessMap']) if (o.material[k]) o.material[k].anisotropy = 4; o.material.side = T.FrontSide; } }); }));
  for (const t of ['ground', 'gravel', 'cliff', 'wall', 'floor', 'cobble']) { out.tex[t] = {}; for (const k of ['d', 'n', 'r']) job(tl.loadAsync(`textures/${t}_${k}.webp`).then(x => { x.wrapS = x.wrapT = T.RepeatWrapping; x.anisotropy = 8; if (k === 'd') x.colorSpace = T.SRGBColorSpace; out.tex[t][k] = x; })); }
  job(tl.loadAsync('textures/sky.webp').then(x => out.tex.sky = x)); job(tl.loadAsync('textures/flesh.webp').then(x => { x.wrapS = x.wrapT = T.RepeatWrapping; x.colorSpace = T.SRGBColorSpace; out.tex.flesh = x; })); job(loadClips());
  await Promise.all(jobs); return out;
}
