// Aktieru studija: tikai cilvēks spēles saulē un ainu krāsās, bez pilsētas. Bilde pēc dažām sekundēm.
//   node tools/studija.mjs gatis                                  parastā lapa: sejas, skati, rokas, augums
//   node tools/studija.mjs gatis --skats=prieks,puse,sans --seja=miers,smaids,dusmas     tabula: rindas ir sejas
//   node tools/studija.mjs gatis --pret=origin/main               blakus tam, kā bija tur (augšā bija, apakšā ir)
//   node tools/studija.mjs tomass --kustiba=iet,klausas           kustība no src/film/kit.js (vai cits fails) kā video un kadri
//     --kadri=24 --no=1 --lidz=2                               tikai lapa ar tik kadriem no šī posma, bez video; --seko: kamera iet līdzi
// --izmers=480x540, --gaisma=saule|ena|pretim, --viegls (kā telefonā), --mape=.work/studija, --nosaukums=mana
import {build} from 'esbuild';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync,spawnSync} from 'node:child_process';
import {ARGS,chromium,common,options,safe,sheet} from './film-lib.mjs';
const opt=options(),who=process.argv.slice(2).find(a=>!a.startsWith('--'))||'gatis',[W,H]=(opt.izmers||'480x540').split('x').map(Number),out=path.resolve(opt.mape||'.work/studija'),began=Date.now(),secs=()=>((Date.now()-began)/1000).toFixed(0)+' s';
const list=(v,d)=>v&&v!==true?String(v).split(','):d;
fs.mkdirSync(out,{recursive:true});
/** src/ as it is, or as it was at a commit. */
function source(ref){
 if(!ref)return path.resolve('src');
 const id=execFileSync('git',['rev-parse','--short',ref],{encoding:'utf8'}).trim(),dir=path.resolve('.work/studija/avots-'+id);
 if(!fs.existsSync(dir+'/src')){fs.mkdirSync(dir,{recursive:true});execFileSync('sh',['-c',`git archive ${id} src data package.json | tar -x -C "${dir}"`])}
 return dir+'/src';
}
async function open(browser,src){
 const code=(await build({...common(),stdin:{contents:fs.readFileSync('tools/studija-lapa.js','utf8'),resolveDir:src},plugins:[{name:'var-but',setup(b){ // an older source has no kit yet
  b.onResolve({filter:/film\/(kit|grade)\.js$/},a=>fs.existsSync(path.resolve(a.resolveDir,a.path))?null:{path:a.path,namespace:'nav'});b.onLoad({filter:/.*/,namespace:'nav'},a=>/grade/.test(a.path)?{contents:fs.readFileSync('src/film/grade.js','utf8'),resolveDir:path.join(src,'film')}:{contents:'export {}'});
 }}]})).outputFiles[0].text,html='<!doctype html><meta charset=utf-8><style>body{margin:0;background:#000}canvas{display:block}</style><canvas id=c></canvas><script>'+safe(code)+'</script>';
 const server=http.createServer((q,r)=>{r.setHeader('content-type','text/html; charset=utf-8');r.end(html)});await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 const page=await browser.newPage({viewport:{width:W,height:H},deviceScaleFactor:1});let broken='';
 page.on('pageerror',e=>broken=e.message);page.on('console',m=>{if(['error','warning'].includes(m.type())&&!/GPU stall|swiftshader|favicon|toNonIndexed|Failed to load/i.test(m.text()))console.log(m.text().slice(0,900))});
 await page.goto(`http://127.0.0.1:${server.address().port}/?${opt.viegls?'viegls':'pilns'}`);
 await page.waitForFunction(()=>window.studio||window.studioError,null,{timeout:120000}).catch(()=>{});const bad=await page.evaluate(()=>window.studioError);if(bad||broken)throw Error(bad||broken);
 await page.evaluate(([who,w,h,sun])=>window.studio.open(who,w,h,sun),[who,W,H,opt.gaisma||'saule']);return page;
}
const browser=await chromium.launch({args:ARGS}),shot=async(page,o)=>({data:await page.evaluate(o=>window.studio.shot(o),o),text:[who,o.seja,o.skats,o.poza].filter(Boolean).join(' · ')});
if(opt.kustiba){
 const page=await open(browser,source(opt.avots)),FPS=24;
 for(const name of list(opt.kustiba)){
  if(opt.kadri){
   const n=Number(opt.kadri),from=Number(opt.no||0),to=Number(opt.lidz||await page.evaluate(n=>window.studio.motionLength(n),name)),wide=Number(opt.rinda||Math.min(8,n)),rows=[];
   for(let i=0;i<n;i++){const t=from+(to-from)*i/n;if(i%wide===0)rows.push([]);rows.at(-1).push({data:await page.evaluate(o=>window.studio.motion(o),{name,t,skats:list(opt.skats,['augums'])[0],seko:!!opt.seko}),text:t.toFixed(2)+' s'})}
   console.log(await sheet(browser,rows,path.join(out,`${who}-${name}-kadri.jpg`),{wide:Math.min(W,420)})+', '+secs());continue;
  }
  const seconds=Number(opt.ilgi||await page.evaluate(n=>window.studio.motionLength(n),name)),dir=path.join(out,`kustiba-${who}-${name}`),view=list(opt.skats,['augums'])[0],rows=[[],[]];fs.rmSync(dir,{recursive:true,force:true});fs.mkdirSync(dir,{recursive:true});
  const n=Math.round(seconds*FPS),keyframes=new Set(Array.from({length:8},(_,i)=>Math.round((i+.5)*n/8)));
  for(let i=0;i<n;i++){const data=await page.evaluate(o=>window.studio.motion(o),{name,t:i/FPS,skats:view,seko:!!opt.seko});fs.writeFileSync(path.join(dir,String(i).padStart(4,'0')+'.png'),Buffer.from(data.split(',')[1],'base64'));if(keyframes.has(i))rows[rows[0].length<4?0:1].push({data,text:`${name} ${(i/FPS).toFixed(2)} s`})}
  const file=path.join(out,`${who}-${name}.mp4`),r=spawnSync('ffmpeg',['-y','-loglevel','error','-framerate',FPS,'-i',path.join(dir,'%04d.png'),'-c:v','libx264','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart',file].map(String),{encoding:'utf8'});if(r.status)throw Error(r.stderr);
  console.log(file+'\n'+await sheet(browser,rows,path.join(out,`${who}-${name}.jpg`),{wide:Math.min(W,420)})+', '+secs());
 }
}else{
 const faces=list(opt.seja),views=list(opt.skats),poses=list(opt.poza);
 // The usual sheet: what one looks at first.
 const usual=[[['miers','prieks'],['miers','puse'],['miers','sans'],['smaids','puse'],['dusmas','prieks']],[['bailes','puse'],['runa','tuvu'],['smaids','acis'],['miers','rokas','rokas'],['miers','pakausis']],[['miers','augums','stav'],['miers','augums-sans','stav'],['miers','krutis','stav'],['skumjas','tuvu'],['šaubas','tuvu']]];
 const rows=faces||views||poses?(faces||['miers']).flatMap(seja=>(poses||['']).map(poza=>(views||['puse']).map(skats=>({seja,skats,poza})))):usual.map(r=>r.map(([seja,skats,poza])=>({seja,skats,poza})));
 const pages=opt.pret?[['bija',await open(browser,source(opt.pret===true?'origin/main':opt.pret))],['ir',await open(browser,source())]]:[['',await open(browser,source(opt.avots))]],cells=[];
 for(const row of rows)for(const [tag,page] of pages){const line=[];for(const o of row){const c=await shot(page,o);if(tag)c.text=tag+' · '+c.text;line.push(c)}cells.push(line)}
 console.log(await sheet(browser,cells,path.join(out,(opt.nosaukums||who)+(opt.pret?'-bija-ir':'')+'.jpg'),{wide:W})+', '+secs());
}
await browser.close();process.exit(0);
