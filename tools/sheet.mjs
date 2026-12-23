// sheet.mjs out.jpg cell cols file... — contact sheet
import sharp from 'sharp';const [,,out,c,n,...f]=process.argv;const C=+c,N=+n;
const t=await Promise.all(f.map(p=>sharp(p).resize(C,C,{fit:'contain',background:'#222'}).flatten().toBuffer()));
await sharp({create:{width:C*N,height:C*Math.ceil(f.length/N),channels:3,background:'#222'}}).composite(t.map((input,i)=>({input,left:i%N*C,top:(i/N|0)*C}))).jpeg({quality:85}).toFile(out);
