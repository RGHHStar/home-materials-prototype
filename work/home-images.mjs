// Optional offline generation only. The build publishes the checked-in WebP variants.
// Install sharp 0.34.5 under exports/phase3/encoder for regeneration (see LOCAL.md).
import sharp from '../exports/phase3/encoder/node_modules/sharp/lib/index.js';
import {mkdir} from 'node:fs/promises';
await mkdir('assets/home',{recursive:true});
for (const [file,widths,quality] of [
 ['home-carbon-industry.png',[768,1280,2048],84],
 ['passive-house.jpg',[640,960,1280],86],
 ['material-explorer-simple.png',[240,480],90],
 ['sustainable-home-simple.png',[200,400],90]
]){
 for(const width of widths){
  const name='assets/home/'+file.split('.')[0]+'-'+width+'.webp';
  const result=await sharp('assets/'+file).resize({width,withoutEnlargement:true})
    .webp({quality,alphaQuality:100,effort:5,smartSubsample:true}).toFile(name);
  console.log(name,result.width,result.height,result.size);
 }
}
