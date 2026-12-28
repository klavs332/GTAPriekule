import {build} from 'esbuild';
import fs from 'node:fs';
import {createRequire} from 'node:module'; const {chromium}=createRequire(import.meta.url)('playwright');
const dir='.work/gatis/';
fs.mkdirSync(dir+'geo',{recursive:true});
const model=fs.readFileSync('src/kino/people/gatis4.bin');
const start=4+model.readUInt32LE(0),info=JSON.parse(model.subarray(4,start));
let offset=start+info.body;
for(const [name,size] of info.images){
 fs.writeFileSync(dir+name+'.webp',model.subarray(offset,offset+size));offset+=size;
}
const code=fs.readFileSync('tools/gatis/pose.js','utf8');
const out=await build({stdin:{resolveDir:process.cwd()+'/tools/gatis',contents:code},plugins:[{name:'full',setup(b){b.onLoad({filter:/device\.js$/},()=>({contents:"export const level='full',light=false,touch=false,xbox=false,weak=false,calm=false,basic=false,frugal=false,hd=true,medium=false,pick=(a,b,c)=>c,plus=false,poor=false,thrifty=false,ultra=false"}))}}],bundle:true,write:false,format:'iife',target:'es2022',loader:{'.jpg':'dataurl','.png':'dataurl','.webp':'dataurl','.mp3':'binary','.glb':'binary','.hdr':'binary','.bin':'binary'}});
const b=await chromium.launch({executablePath:process.env.CHROME,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const page=await b.newPage();page.on('pageerror',console.log);page.on('console',m=>console.log(m.text().slice(0,200)));
 await page.exposeFunction('dump',(p,s)=>{if(!/^geo\/[a-zA-Z0-9]+\.[a-zA-Z]+$/.test(p))throw Error(p);fs.writeFileSync(dir+p,Buffer.from(s,'base64'))});
 await page.addScriptTag({content:out.outputFiles[0].text});await page.evaluate(()=>window.go());
}finally{await b.close()}
