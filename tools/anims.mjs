// Mixamo FBX -> compact skeleton-independent clips (world-space rotation deltas from T-pose, 30fps, int16)
// usage: node tools/anims.mjs           (writes public/anims/clips.bin + clips.json)
import fs from 'fs';import * as T from 'three';import {FBXLoader} from 'three/addons/loaders/FBXLoader.js';
globalThis.window=globalThis;globalThis.document={createElementNS:()=>({})};console.warn=()=>{};
const BONES=['Hips','Spine','Spine1','Spine2','Neck','Head','LeftShoulder','LeftArm','LeftForeArm','LeftHand','RightShoulder','RightArm','RightForeArm','RightHand','LeftUpLeg','LeftLeg','LeftFoot','LeftToeBase','RightUpLeg','RightLeg','RightFoot','RightToeBase'];
const FPS=30,meta={bones:BONES,fps:FPS,clips:{}},chunks=[];let off=0;
for(const file of fs.readdirSync('raw/anim').filter(f=>f.endsWith('.fbx')).sort()){
  const b=fs.readFileSync('raw/anim/'+file);let g;try{g=new FBXLoader().parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'')}catch(e){console.log('ERR',file,e.message);continue}
  const c=g.animations[0];if(!c){console.log('noanim',file);continue}
  const bone={};g.traverse(o=>{const n=o.name.replace(/^mixamorig\d*:?/,'');if(!bone[n])bone[n]=o});
  g.updateMatrixWorld(true);const inv=BONES.map(n=>bone[n].getWorldQuaternion(new T.Quaternion()).invert());
  const h0=bone.Hips.getWorldPosition(new T.Vector3()).y;
  const mix=new T.AnimationMixer(g);mix.clipAction(c).play();const n=Math.max(2,Math.round(c.duration*FPS)+1);
  const rot=new Int16Array(n*BONES.length*4),pos=new Float32Array(n*3),q=new T.Quaternion(),p=new T.Vector3(),prev=BONES.map(()=>null);
  for(let f=0;f<n;f++){mix.setTime(Math.min(f/FPS,c.duration-1e-4));g.updateMatrixWorld(true);
    BONES.forEach((bn,i)=>{bone[bn].getWorldQuaternion(q).multiply(inv[i]);if(prev[i]&&prev[i].dot(q)<0)q.set(-q.x,-q.y,-q.z,-q.w);prev[i]=q.clone();[q.x,q.y,q.z,q.w].forEach((v,k)=>rot[(f*BONES.length+i)*4+k]=Math.round(v*32767))});
    bone.Hips.getWorldPosition(p).divideScalar(h0);pos.set([p.x,p.y,p.z],f*3)}
  // attack timing hint: peak right-hand speed
  const name=file.slice(0,-4);const e=(n-1)*3;
  meta.clips[name]={frames:n,dur:+((n-1)/FPS).toFixed(3),pos:off,rot:off+pos.byteLength,move:[pos[e]-pos[0],pos[e+2]-pos[2]].map(v=>+v.toFixed(2))};
  chunks.push(Buffer.from(pos.buffer),Buffer.from(rot.buffer));off+=pos.byteLength+rot.byteLength;
  // hand speed profile
  mix.setTime(0);let best=[];let lp=null;for(let f=0;f<n;f++){mix.setTime(Math.min(f/FPS,c.duration-1e-4));g.updateMatrixWorld(true);const h=bone.RightHand.getWorldPosition(new T.Vector3());if(lp)best.push([h.distanceTo(lp)*FPS/100,f/FPS]);lp=h}
  best.sort((a,b)=>b[0]-a[0]);console.log(name.padEnd(36),meta.clips[name].dur.toFixed(2).padStart(6),'move',meta.clips[name].move.join(',').padEnd(12),'handpeak',best.slice(0,1).map(x=>x[1].toFixed(2)+'s@'+x[0].toFixed(1)).join(' '),'ystart',pos[1].toFixed(2),'yend',pos[e+1].toFixed(2));
}
fs.writeFileSync('public/anims/clips.bin',Buffer.concat(chunks));fs.writeFileSync('public/anims/clips.json',JSON.stringify(meta));console.log('bytes',off);
