// npm run bmw [-- large-log-panorama.jpg]
import fs from 'node:fs';
import {resolve} from 'node:path';
import {build} from 'esbuild';
const read=p=>fs.readFileSync(p,'utf8');
const panorama=process.argv[2];
const js=await build({entryPoints:['tools/showroom-controls.js'],bundle:true,write:false,metafile:true,
 loader:{'.jpg':'dataurl','.hdr':'binary','.bin':'binary'},minify:true,target:'es2020',legalComments:'inline',
 plugins:[{name:'showroom-light',setup(build){
  // Don't pull in the terrain, town or second sky via the common trim shader.
  build.onResolve({filter:/\/light\.js$/},()=>({path:resolve('tools/showroom-light.js')}));
  if(panorama)build.onResolve({filter:/\/cars\/tief_etz\.jpg$/},()=>({path:resolve(panorama)}));
 }}]});
for(const name of Object.keys(js.metafile.inputs)){
 if(name.startsWith('data/')&&!/^data\/(cars\/|materials\/asphalt_01.jpg$)/.test(name))
  throw Error('Unexpected game asset in the car viewer: '+name);
}
const html=read('tools/showroom.html')
 .replace('/*PHOTO*/',()=>fs.readFileSync('tools/reference/e46-topaz.jpg').toString('base64'))
 .replace('/*LENS*/',()=>fs.readFileSync('tools/reference/e46-lamp.jpg').toString('base64'))
 .replace('/*RIM*/',()=>fs.readFileSync('tools/reference/e46-wheel.webp').toString('base64'))
 .replace('<!--GATE-->',()=>read('src/index.html').match(/<symbol id="gate"[^>]+>(.*?)<\/symbol>/)[1])
 .replace('<!--THREE-->',()=>'<!-- '+read('node_modules/three/LICENSE')+' -->')
 .replace('/*SHOWROOM*/',()=>js.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'));
fs.mkdirSync('.work',{recursive:true});
fs.writeFileSync('.work/BMW.html',html);
console.log('.work/BMW.html',Buffer.byteLength(html),'bytes');
