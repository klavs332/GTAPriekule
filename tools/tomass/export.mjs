import {build} from 'esbuild';
import {chromium} from 'playwright';
import fs from 'node:fs';
const path=process.env.TOMASS_DIR||'.work/t1';
fs.mkdirSync(path,{recursive:true});
const b=await build({entryPoints:['tools/tomass/stunt.js'],bundle:true,write:false,loader:{'.bin':'binary','.jpg':'dataurl','.webp':'dataurl','.png':'dataurl'}});
const browser=await chromium.launch({executablePath:process.env.CHROME||undefined});
try{
 const page=await browser.newPage();
 page.on('console',m=>console.log(m.text().slice(0,200)));
 await page.exposeFunction('save',(name,bytes)=>fs.writeFileSync(path+'/'+name,Buffer.from(bytes,'base64')));
 await page.addScriptTag({content:b.outputFiles[0].text});
 await page.evaluate(()=>window.recordJump());
}finally{await browser.close()}