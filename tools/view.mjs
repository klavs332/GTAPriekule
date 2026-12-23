import {build} from 'esbuild';
import {wallImages} from './wall-images.mjs';
import {writeFileSync} from 'node:fs';
const r=await build({entryPoints:['tools/view.js'],define:wallImages(),minify:true,bundle:true,loader:{'.jpg':'dataurl','.hdr':'binary','.bin':'binary'},write:false});
writeFileSync('.work/view.html','<!doctype html><meta charset="utf-8"><body style="margin:0;overflow:hidden"><script>onerror=(msg)=>document.body.innerText=msg;<\/script><script>'+r.outputFiles[0].text+'<\/script>');


