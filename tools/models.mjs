// raw/glb/*.glb (+ selected Poly Haven gltf) -> public/models/*.glb : webp textures, simplify, meshopt, report
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import * as F from '@gltf-transform/functions';
import {MeshoptDecoder,MeshoptEncoder,MeshoptSimplifier} from 'meshoptimizer';import sharp from 'sharp';import fs from 'fs';
await Promise.all([MeshoptDecoder.ready,MeshoptEncoder.ready,MeshoptSimplifier.ready]);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder});
const PH={rock_face_01:.22,rock_face_02:.16,namaqualand_boulder_02:.025,rock_moss_set_01:.08,dead_tree_trunk_02:.06};
const only=process.argv.slice(2);const jobs=[...fs.readdirSync('raw/glb').filter(f=>f.endsWith('.glb')).map(f=>[f.slice(0,-4),'raw/glb/'+f,1]),...Object.entries(PH).map(([k,r])=>[k,`raw/ph/${k}/${k}.gltf`,r])].filter(j=>!only.length||only.includes(j[0]));
for(const[n,p,ratio]of jobs){const d=await io.read(p);const r=d.getRoot();
 const tf=[F.dedup(),F.prune({keepAttributes:false})];if(ratio<1)tf.push(F.weld(),F.simplify({simplifier:MeshoptSimplifier,ratio,error:.06}));
 tf.push(F.textureCompress({encoder:sharp,targetFormat:'webp',quality:85}));await d.transform(...tf);
 let tri=0;const min=[1e9,1e9,1e9],max=[-1e9,-1e9,-1e9];for(const s of r.listScenes()){const b=F.getBounds(s);b.min.forEach((v,i)=>min[i]=Math.min(min[i],v));b.max.forEach((v,i)=>max[i]=Math.max(max[i],v))}
 r.listMeshes().forEach(m=>m.listPrimitives().forEach(q=>tri+=(q.getIndices()||q.getAttribute('POSITION')).getCount()/3));
 await d.transform(F.meshopt({encoder:MeshoptEncoder,level:'medium'}));await io.write(`public/models/${n}.glb`,d);
 console.log(n.padEnd(24),(fs.statSync(`public/models/${n}.glb`).size/1e6).toFixed(2)+'MB','tri',tri|0,'min',min.map(v=>v.toFixed(2)).join(),'max',max.map(v=>v.toFixed(2)).join(),'joints',r.listSkins()[0]?.listJoints().length??0,'tex',r.listTextures().map(t=>t.getSize()?.[0]).join())}
