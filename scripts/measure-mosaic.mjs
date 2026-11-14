/** Measure actual exported pixels and the exact sampled reference crop; never estimates from a screenshot. */
import sharp from 'sharp';
import assert from 'node:assert/strict';
import { writeFile, mkdir } from 'node:fs/promises';
import { MOSAIC_COLORS, writeTile } from '../src/components/mosaic/art.ts';
const rgb = hex => hex.slice(1).match(/../g).map(v=>parseInt(v,16));
const palette = Object.fromEntries(Object.entries(MOSAIC_COLORS).map(([name,hex])=>[name,rgb(hex)]));
const targets = ['deep','shadow','forest','green','moss','sage','gold','ivory'].map(name=>({name,role:['deep','shadow','forest','green','moss'].includes(name)?'greens':name,rgb:palette[name]}));
const classify = color => targets.reduce((best,target)=>{
  const distance=target.rgb.reduce((sum,c,i)=>sum+(c-color[i])**2,0);
  return distance<best.distance?{role:target.role,distance}:best;
},{role:'greens',distance:Infinity}).role;
async function inspect(input) {
 const {data,info}=await sharp(input).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 const counts={greens:0,sage:0,gold:0,ivory:0};let max=[0,0,0];
 for(let i=0;i<data.length;i+=4){counts[classify(data.subarray(i,i+3))]++;for(let c=0;c<3;c++)max[c]=Math.max(max[c],data[i+c]);}
 const pixels=info.width*info.height;const shares=Object.fromEntries(Object.entries(counts).map(([role,n])=>[role,n/pixels]));
 return {width:info.width,height:info.height,pixels,counts,shares,maxRGB:max};
}
const crop={left:52,top:598,width:543,height:285};
const reference=await sharp('docs/redesign/landing-reference.png').extract(crop).removeAlpha().raw().toBuffer({resolveWithObject:true});
const bins=new Map();for(let i=0;i<reference.data.length;i+=reference.info.channels){const key=[0,1,2].map(c=>Math.round(reference.data[i+c]/8)*8).join(',');bins.set(key,(bins.get(key)||0)+1);}
const assets=[];
for(const variant of ['paths','flow','branch'])for(const suffix of ['field','mobile']){
 const file=`public/mosaic/${variant}-${suffix}.webp`;const measured=await inspect(file);
 assert.ok(measured.shares.greens>=.75,`${file} greens`);assert.ok(measured.shares.sage<=.12,`${file} sage`);assert.ok(measured.shares.gold<=.08,`${file} gold`);assert.ok(measured.shares.ivory<=.05,`${file} ivory`);
 assert.ok(measured.maxRGB.every((v,i)=>v<=[232,224,204][i]),`${file} brightness ceiling`);
 assets.push({file,...measured});
}
const temporal=[];
for(const [cols,rows] of [[79,50],[56,37]]){
 const first=new Uint8ClampedArray(cols*rows*4),later=new Uint8ClampedArray(first.length);
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){const off=(y*cols+x)*4;writeTile(first,off,(x+.5)/cols,(y+.5)/rows,0,0,x,y);writeTile(later,off,(x+.5)/cols,(y+.5)/rows,1,0,x,y);}
 let changed=0;for(let i=0;i<first.length;i+=4)if([0,1,2].some(c=>first[i+c]!==later[i+c]))changed++;
 temporal.push({grid:`${cols}x${rows}`,changedTilesPerSecond:changed,share:changed/(cols*rows)});assert.ok(changed/(cols*rows)<=.03);
}
const result={mode:'Approved offline field fallback; no shader initialisation in ambient static mode.',classification:'Actual lossless WebP pixels, nearest RGB colour among the exported five-green/sage/gold/ivory palette. Counts include every pixel, not hand-selected regions.',palette:MOSAIC_COLORS,referenceSampling:{file:'docs/redesign/landing-reference.png',crop,pixels:reference.info.width*reference.info.height,method:'Direct Sharp raw-pixel sampling, rounded to nearest 8-channel RGB bin.',dominantBins:[...bins].sort((a,b)=>b[1]-a[1]).slice(0,18).map(([rgb,count])=>({rgb,count,share:count/(reference.info.width*reference.info.height)}))},assets,temporal,limitations:'Temporal counts apply to the stationary offline tile field. SVG particles and the ≤2% CSS shimmer mask move over 28 seconds; no live stream-drift claim is made.'};
await mkdir('docs/redesign/calm-review',{recursive:true});await writeFile('docs/redesign/calm-review/mosaic-calibration.json',JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({assets:assets.map(({file,shares,maxRGB})=>({file,shares,maxRGB})),temporal},null,2));
