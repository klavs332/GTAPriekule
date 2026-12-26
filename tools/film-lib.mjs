// What the tools of the acted scenes share: options, the browser, bundles, sheets of pictures.
import {build} from 'esbuild';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createRequire} from 'node:module';
import {wallImages} from './wall-images.mjs';
export const {chromium}=createRequire(import.meta.url)('playwright');
export const options=()=>Object.fromEntries(process.argv.slice(2).map(a=>{const [k,...v]=a.replace(/^--/,'').split('=');return [k,v.join('=')||true]}));
export const loader={'.jpg':'dataurl','.png':'dataurl','.webp':'dataurl','.hdr':'binary','.bin':'binary','.mp3':'binary','.glb':'binary'};
export const common=()=>({define:wallImages(),bundle:true,write:false,format:'iife',target:'es2020',nodePaths:[path.resolve('node_modules')],loader,logLevel:'error'});
export const ARGS=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-accelerated-2d-canvas','--autoplay-policy=no-user-gesture-required'];
/** A script that can stand inside a page. */
export const safe=text=>text.replace(/<\/script/gi,'<\\/script');
/** id -> {file, length, title} of every scene of a folder: one to a file (scene00.js), or several made with `staged` (career1.js). */
export const sceneFiles=(folder='src/film')=>Object.fromEntries(fs.readdirSync(folder).filter(f=>/^(scene|career)\d+\.js$/.test(f)).sort().flatMap(f=>{
 const file=path.join(folder,f),s=fs.readFileSync(file,'utf8');
 if(f.startsWith('scene'))return [[/\bid='([^']+)'/.exec(s)[1],{file,length:Number(/\blength=([\d.]+)/.exec(s)[1]),title:/\btitle='([^']*)'/.exec(s)?.[1]}]];
 return [...s.matchAll(/^ id:'([^']+)',length:([\d.]+),title:'([^']*)'/gm)].map(([,id,length,title])=>[id,{file,length:Number(length),title,several:true}]);
}));

// --- a scene on its own, for a town that is already open: what lies outside src/film comes from the running game
const outer=f=>f.replace(/\\/g,'/').replace(/^.*\/src\//,'');
/** Everything the scenes take from the game, as `globalThis.filmOuter`. */
export function outside(folder='src/film'){
 const all=new Set(['light.js','night.js','season.js','device.js','height.js','car.js','cars.js','instances.js','onlookers.js']);
 for(const f of fs.readdirSync(folder).filter(f=>f.endsWith('.js')))for(const [,m] of fs.readFileSync(path.join(folder,f),'utf8').matchAll(/from '\.\.\/([^']+\.js)'/g))all.add(m);
 const list=[...all].filter(f=>fs.existsSync(path.join(folder,'..',f)));
 return `import * as three from 'three';\n${list.map((f,i)=>`import * as m${i} from './${f}';`).join('\n')}\nglobalThis.filmOuter={three,${list.map((f,i)=>`'${f}':m${i}`).join()}};\n`;
}
/** Bundles a scene as `globalThis.filmScene`. Changes of the game around it need a new town. */
export async function sceneBundle(id,{file,several,list}){
 const shared={name:'spele',setup(b){
  b.onResolve({filter:/^three$/},()=>({path:'three',namespace:'spele'}));
  b.onResolve({filter:/^\.\.\/.*\.js$/},a=>{const f=path.resolve(a.resolveDir,a.path);return /[\\/]src[\\/]film[\\/]/.test(f)?null:{path:outer(f),namespace:'spele'}});
  b.onLoad({filter:/.*/,namespace:'spele'},a=>({contents:`const m=globalThis.filmOuter?.['${a.path}'];if(!m)throw Error('Turētajā pilsētā nav ${a.path}: palaid film.mjs --turi no jauna');module.exports=m`,loader:'js'}));
 }};
 const out=await build({...common(),stdin:{contents:`import * as m from ${JSON.stringify(path.resolve(file))};globalThis.filmModule=m;globalThis.filmScene=${list?`m.${list}.find(s=>s.id==='${id}')`:several?`Object.values(m).flat().find(s=>s?.id==='${id}')`:'m'};`,resolveDir:path.resolve('.')},plugins:[shared]});return out.outputFiles[0].text;
}

// --- the town that is kept open between two calls
const kept=place=>path.join(os.tmpdir(),`priekule-pilseta-${place}.json`);
export const keep=(place,what)=>{if(what)fs.writeFileSync(kept(place),JSON.stringify(what));else fs.rmSync(kept(place),{force:true})};
export async function keptTown(place){
 let had;try{had=JSON.parse(fs.readFileSync(kept(place),'utf8'));process.kill(had.pid,0)}catch{return null}
 try{const browser=await chromium.connectOverCDP(`http://127.0.0.1:${had.port}`),page=browser.contexts()[0].pages()[0];return page?{...had,browser,page}:null}catch{return null}
}
/** One at a time: several people and agents share one town. Returns the function that lets the next one in. */
export async function turn(place,patience=600){
 const file=kept(place)+'.rinda';
 for(let i=0;i<patience*2;i++){
  try{fs.writeFileSync(file,String(process.pid),{flag:'wx'});const free=()=>fs.rmSync(file,{force:true});process.once('exit',free);return free}catch{}
  try{process.kill(Number(fs.readFileSync(file,'utf8')),0)}catch(e){if(e.code==='ESRCH')fs.rmSync(file,{force:true})}
  await new Promise(ok=>setTimeout(ok,500));
 }
 throw Error('Pilsēta ir aizņemta');
}

/** One picture of many: `rows` [[{file|data, text}]]. */
export async function sheet(browser,rows,out,{wide=480,title=''}={}){
 const url=c=>c.data||'data:image/png;base64,'+fs.readFileSync(c.file).toString('base64'),page=await (browser.contexts()[0]||browser).newPage({deviceScaleFactor:1}).catch(()=>browser.newPage());
 const many=Math.max(...rows.map(r=>r.length));await page.setViewportSize({width:many*(wide+6)+6,height:400});
 await page.setContent(`<style>body{margin:0;background:#15171a;color:#e8e8e8;font:15px sans-serif}div.r{display:flex;gap:6px;margin:6px}figure{margin:0;width:${wide}px}img{width:100%;display:block}figcaption{padding:3px 5px;background:#24282d}h1{font-size:18px;margin:8px}</style>${title?`<h1>${title}</h1>`:''}${rows.map(r=>`<div class=r>${r.map(c=>`<figure><img src="${url(c)}"><figcaption>${c.text||''}</figcaption></figure>`).join('')}</div>`).join('')}`);
 await page.waitForFunction(()=>[...document.images].every(i=>i.complete));fs.mkdirSync(path.dirname(out),{recursive:true});
 await page.screenshot({path:out,fullPage:true,...out.endsWith('.jpg')?{type:'jpeg',quality:88}:{}});await page.close();return out;
}
