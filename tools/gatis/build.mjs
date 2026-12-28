import {build} from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
const raw=p=>fs.readFileSync(p,'utf8');
const out=await build({entryPoints:['tools/gatis/study.js'],bundle:true,minify:true,write:false,format:'iife',target:'es2022',loader:{'.png':'dataurl','.bin':'binary'},plugins:[{name:'study',setup(b){
 b.onResolve({filter:/^original$/},()=>({path:'person.js',namespace:'v3'}));
 b.onResolve({filter:/portrait.js$/,namespace:'v3'},()=>({path:'portrait.js',namespace:'v3'}));
 b.onLoad({filter:/.*/,namespace:'v3'},a=>({contents:raw('src/kino/'+a.path),resolveDir:path.resolve('src/kino')}));
 b.onLoad({filter:/device\.js$/},()=>({contents:"export const level='full',light=false"}));
 b.onLoad({filter:/\/people\/[^g].*\.bin$/},()=>({contents:"export default null"}));
}}]});
fs.mkdirSync('.work',{recursive:true});
fs.writeFileSync('.work/Gatis-5-skats.html',raw('tools/gatis/study.html').replace('LICENSES',()=>raw('src/kino/people/LICENSE.txt')+'\n'+raw('node_modules/three/LICENSE')).replace('APP',()=>out.outputFiles[0].text.replaceAll('</script','<\\/script')));
