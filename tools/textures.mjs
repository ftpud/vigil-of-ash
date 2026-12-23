// Grade PolyHaven + generated textures into the game's ashen palette -> public/textures
import sharp from 'sharp';
const S='raw/tex/',O='public/textures/';
const g={ground:['aerial_rocks_02',.32,.72,'#c9c4bd'],gravel:['gravel_ground_01',.22,.62,'#c4c4c8'],cliff:['rock_face_03',.12,.62,'#c2c6d0'],wall:['castle_wall_slates',.3,.62,'#c8c6c4'],floor:['monastery_stone_floor',.18,1.0,'#cacdd6'],cobble:['cobblestone_floor_08',.35,.55,'#cfc9c0']};
const J=[];
for(const[n,[s,sat,br,tint]]of Object.entries(g)){const c=parseInt(tint.slice(1),16),m=[(c>>16)/200,((c>>8)&255)/200,(c&255)/200];
 J.push(sharp(S+s+'_diff.jpg').resize(1024).modulate({saturation:sat,brightness:br}).linear(m,[0,0,0]).webp({quality:86}).toFile(O+n+'_d.webp'));
 J.push(sharp(S+s+'_nor.jpg').resize(1024).webp({quality:90}).toFile(O+n+'_n.webp'));
 J.push(sharp(S+s+'_arm.jpg').resize(1024).webp({quality:86}).toFile(O+n+'_r.webp'));}
// sky: crossfade the wrap seam
{const W=2048,H=1024,B=160;const a=await sharp('art_src/refs/sky.png').resize(W+B,H,{fit:'fill'}).removeAlpha().raw().toBuffer();const o=Buffer.alloc(W*H*3);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++)for(let c=0;c<3;c++){const i=(y*(W+B)+x)*3+c;let v=a[i];if(x<B){const t=x/B,k=t*t*(3-2*t);v=a[i]*k+a[(y*(W+B)+x+W)*3+c]*(1-k)}o[(y*W+x)*3+c]=v}
 J.push(sharp(o,{raw:{width:W,height:H,channels:3}}).webp({quality:92}).toFile(O+'sky.webp'));}
J.push(sharp('art_src/refs/tex_flesh.png').resize(1024,1024).webp({quality:88}).toFile(O+'flesh.webp'));
J.push(sharp('art_src/refs/key_location.png').resize(1920).webp({quality:85}).toFile('public/ui/key.webp'));
['estus','sword','shield','soul'].forEach((n,i)=>J.push(sharp('art_src/refs/ui_icons.png').extract({left:(i%2)*627,top:(i/2|0)*627,width:627,height:627}).resize(192).webp({quality:90}).toFile(`public/ui/${n}.webp`)));
await Promise.all(J);
