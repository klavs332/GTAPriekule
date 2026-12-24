// A map on which the workshops and filling stations are dragged to their places.
//   node tools/vietas.mjs      then open http://localhost:8741
// "Saglabāt" writes .work/vietas.json. The game itself changes only when src/places.js is edited.
import {build} from 'esbuild';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
process.chdir(path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'));
const file='.work/vietas.json',port=Number(process.env.PORT||8741);
const out=await build({absWorkingDir:process.cwd(),entryPoints:['./tools/vietas.js'],bundle:true,write:false,format:'iife',target:'es2022',loader:{'.jpg':'dataurl','.hdr':'binary','.bin':'binary'}});
const page=fs.readFileSync('tools/vietas.html','utf8').replace('/*APP*/',()=>out.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'));
http.createServer((q,r)=>{
  const send=(code,type,body)=>{r.writeHead(code,{'content-type':type,'cache-control':'no-store'});r.end(body)};
  if(q.method==='GET'&&q.url==='/')return send(200,'text/html; charset=utf-8',page);
  if(q.method==='GET'&&q.url==='/foto.jpg')return send(200,'image/jpeg',fs.readFileSync('data/materials/priekule_2016_2018.jpg'));
  if(q.method==='GET'&&q.url==='/vietas')return send(200,'application/json',fs.existsSync(file)?fs.readFileSync(file):'null');
  // Only this page may save: another site cannot send this type without asking first.
  if(q.method==='POST'&&q.url==='/vietas'&&q.headers['content-type']==='application/json'){
    let s='';q.on('data',d=>{s+=d;if(s.length>1e5)q.destroy()});
    q.on('end',()=>{try{const v=JSON.parse(s);fs.mkdirSync('.work',{recursive:true});fs.writeFileSync(file,JSON.stringify(v,null,1));console.log('Saglabāts',file);send(200,'application/json','{}')}catch(e){send(400,'text/plain',String(e))}});
    return;
  }
  send(404,'text/plain','');
}).listen(port,'127.0.0.1',()=>console.log('Karte: http://localhost:'+port));
