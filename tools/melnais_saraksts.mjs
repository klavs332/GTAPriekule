// The planned blacklist as a page to try out: choose a boss, his own races are on top, below them those that have to be won first and how many are.
//   node tools/melnais_saraksts.mjs            writes .work/melnais-saraksts.html
//   node tools/melnais_saraksts.mjs bilde.jpg  with this picture of the game behind the menu
// Only a concept: the game does not have it. The look is src/style.css, the races are BOSSES of tools/trases.html, so names changed there change here.
import {build} from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
const load=async contents=>import('data:text/javascript;base64,'+Buffer.from((await build({stdin:{resolveDir:'src',contents},bundle:true,write:false,format:'esm',loader:{'.bin':'binary'}})).outputFiles[0].contents).toString('base64'));
const G=await load("export {ladder,rank,lotOf} from './career.js';export {shops} from './places.js';export {kinds,signSVG} from './race-kinds.js'");
const editor=fs.readFileSync('tools/trases.html','utf8'),part=(from,to)=>{const a=editor.indexOf(from),b=editor.indexOf(to,a);if(a<0||b<0)throw Error('tools/trases.html has changed: '+from);return editor.slice(a,b+to.length)};
const BOSSES=Function(part('const BOSSES=[','}]}];')+'return BOSSES')();
const SIGN=Function('Path2D',part('const SIGN=','return {kinds,drawSign}})();')+'return SIGN')(class{});
for(const k of ['sprints','aplis'])G.kinds[k]=SIGN.kinds[k]; // the two that the game does not tell apart yet
const cars=Object.fromEntries([...fs.readFileSync('src/cars.js','utf8').matchAll(/^ \{id:'(\w+)',name:'([^']+)'/gm)].map(m=>m.slice(1)));
const placeOf=lot=>G.shops.find(p=>p.id===lot.id||p.lot===lot.id)?.name||'auto placis';
const sign=(r,o)=>G.signSVG({radari:'radars'}[r.m]||r.m,o);
const data=BOSSES.map(b=>{const e=G.ladder.find(e=>e.id===b.id),lot=G.lotOf(e);if(!e)throw Error('No such boss in the game: '+b.id);
 const race=r=>({id:r.id,as:r.as,n:r.n,signs:[sign(r,{night:r.night}),sign(r,{night:r.night,won:true}),sign(r,{night:r.night,shut:true})]});
 return {id:b.id,rank:G.rank(e),name:e.name,whom:e.whom,car:e.car,likes:b.likes,need:b.need,prize:[e.wins&&(cars[e.wins]||e.wins),lot&&placeOf(lot).replace(/^A/,'a')].filter(Boolean).join(' un ')||(e.prize+e.second.prize).toLocaleString('lv')+' €',races:b.races.map(race),fight:b.fight.map(race)}});
const html=fs.readFileSync('src/index.html','utf8'),icons=['car-icon','turbo-icon','cup-icon','flag-icon','lock-icon','back-icon','close'].map(id=>html.match(new RegExp('<symbol id="'+id+'"[\\s\\S]*?</symbol>'))[0]).join('');
const picture=process.argv[2]?`#scene{background:url(data:image/jpeg;base64,${fs.readFileSync(process.argv[2]).toString('base64')}) center/cover}`:'';
const page=`<!doctype html><html lang="lv"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Melnais saraksts · koncepts</title><style>
${fs.readFileSync('src/style.css','utf8')}
${picture||'#scene{background:linear-gradient(200deg,#4b5a6b,#23272c 60%,#141414)}'}
#scene{position:fixed;inset:0}#overlay{position:fixed;inset:0}
/* What is new. */
#blacklist button{position:relative}#blacklist .dots{grid-area:1/3/3/4;display:flex;align-items:center;gap:10px}#blacklist .dots svg{grid-area:auto}#blacklist .dots em{font:italic 700 17px/1 Bahnschrift,"Segoe UI",sans-serif;font-variant-numeric:tabular-nums;color:#c9c9ce}#blacklist [aria-pressed=true] em{color:#fff}
#his{display:grid;gap:6px}
#his .top{display:grid;grid-template-columns:auto minmax(0,1fr);column-gap:18px;align-items:center}
#his .top>i{grid-row:span 3;font:italic 700 clamp(72px,13vh,120px)/.8 Bahnschrift,"Segoe UI",sans-serif;color:#d9460a;padding:8px 8px 8px 0;font-variant-numeric:tabular-nums}
#his .top b{font:italic 700 clamp(26px,3.1vw,42px)/1.02 Bahnschrift,"Segoe UI",sans-serif;text-transform:uppercase}#his .top p{margin:3px 0 0;font-size:15px;line-height:1.3;color:#dcdce0}#his .top p:last-child{color:#fff;font-weight:600}
#his h2{display:flex;align-items:baseline;gap:10px;margin:6px 2px 0;font:italic 700 19px/1.1 Bahnschrift,"Segoe UI",sans-serif}#his h2 span{margin-left:auto;font-variant-numeric:tabular-nums}#his h2 span.all{color:#7fd8a0}
#his .fight{display:grid;grid-template-columns:1fr 1fr;gap:8px}#his .fight>:nth-child(3){grid-column:1/-1}
#his .race{display:grid;grid-template-columns:36px minmax(0,1fr) auto;column-gap:11px;align-items:center;justify-items:start;text-align:left;min-height:46px;padding:3px 14px 3px 10px;border-radius:3px;background:#1a1716e6;border:1px solid #ffffff1c}
#his .race:hover:enabled{background:#312d2bf0}#his .race .sign{width:34px;height:34px;grid-row:span 2}#his .race span{font-size:13px;line-height:1.2;color:#d0d0d2}#his .race b{grid-column:2;font:600 16px/1.2 Bahnschrift,"Segoe UI",sans-serif}#his .race em{grid-area:1/3/3/4;font-style:normal;font-size:14px;color:#7fd8a0}
#his .race:disabled{cursor:default}#his .race:disabled :is(b,span){color:#a9a9ae}
#his .go{min-height:46px;border-radius:3px;font:italic 700 20px Bahnschrift,"Segoe UI",sans-serif;color:#fff;background:linear-gradient(90deg,#d9460a,#a8380a)}#his .go:disabled{font-size:17px;background:#1a1716d9;color:#b4b4b7;cursor:default}
#his .bar{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:4px;margin:0 2px}#his .bar u{height:7px;background:#ffffff1c}#his .bar .must{background:#ffffff45}#his .bar .done{background:var(--gold)}#his .bar.full .done{background:#7fd8a0}
#his .say{margin:0 2px 2px;font-size:14px;color:#dcdce0}
#concept{position:fixed;right:16px;bottom:16px;z-index:9;max-width:330px;padding:9px 13px;border-radius:4px;background:#ffd400;color:#17191a;font:600 13px/1.4 "Segoe UI",sans-serif}#concept button{display:inline;padding:0;background:none;text-decoration:underline;color:inherit}
@media(max-width:760px) and (max-aspect-ratio:1/1){#overlay>#career[data-screen=boss]{grid-template-rows:auto 0 minmax(0,1fr) auto}#his .top>i{font-size:72px}#concept{top:auto;left:0;right:0;bottom:0;max-width:none;border-radius:0;padding:5px 12px;font-size:12px}#overlay>#career{padding-bottom:44px}#overlay.stage:has(#career[data-screen=boss]){background:#07080cd9!important}}
@media(max-height:480px) and (min-aspect-ratio:1/1){#blacklist .dots{display:none}#concept{font-size:11px;padding:5px 9px;max-width:240px}}
</style></head><body><svg hidden>${icons}</svg><div id="scene"></div>
<div id="overlay" class="stage"><div id="career" class="card" data-screen="list" role="dialog" aria-labelledby="careerTitle">
 <div class="head"><button id="careerBack" aria-label="Atpakaļ"><svg><use href="#back-icon"/></svg></button><div><h1 id="careerTitle"></h1><p id="careerCar">640 € · VW Golf 3 · 90 ZS</p></div><button aria-label="Aizvērt"><svg><use href="#close"/></svg></button></div>
 <div id="careerSpace"></div><div id="careerSide"><div id="blacklist" data-on="list" role="group" aria-label="Melnais saraksts"></div><div id="his" data-on="boss"></div></div>
 <div id="careerFoot"><button><svg><use href="#car-icon"/></svg>Garāža</button><button><svg><use href="#turbo-icon"/></svg>Darbnīcas</button></div></div></div>
<div id="concept">Koncepts. Pieskaries sacīkstei, lai to atzīmētu kā uzvarētu. <button id="fresh">Sākt no nulles</button></div>
<script>
const BOSSES=${JSON.stringify(data).replace(/</g,'\\u003c')},$=id=>document.getElementById(id),won=new Set();
let chosen=null;
const count=list=>list.filter(r=>won.has(r.id)).length,beaten=b=>count(b.fight)===b.fight.length,now=()=>BOSSES.find(b=>!beaten(b)),open=b=>BOSSES.indexOf(b)<=BOSSES.indexOf(now()||BOSSES.at(-1)),ready=b=>open(b)&&count(b.races)>=b.need;
const icon=id=>'<svg viewBox="0 0 24 24"><use href="#'+id+'"/></svg>',races=n=>n===1?'sacīksti':'sacīkstes';
function list(){
 $('blacklist').replaceChildren(...BOSSES.map(b=>{const n=document.createElement('button'),done=beaten(b),next=b===now();
  n.className=done?'won':next?'next':'later';n.setAttribute('aria-pressed',String(b===(chosen||now())));
  n.innerHTML='<i>'+b.rank+'</i><b>'+b.name+'</b><span>'+(done?'Pārspēts':'Balva: '+b.prize)+'</span><div class="dots"><em>'+(open(b)?count(b.races)+' / '+b.races.length:'')+'</em>'+icon(done?'cup-icon':next?'flag-icon':'lock-icon')+'</div>';
  n.onclick=()=>{chosen=b;boss();leaf('boss')};return n}))}
function boss(){
 const b=chosen,i=BOSSES.indexOf(b),have=count(b.races),done=count(b.fight),left=b.need-have,shut=!open(b),can=ready(b);
 const row=(r,free,mark)=>'<button class="race" data-r="'+r.id+'"'+(free?'':' disabled')+'>'+r.signs[won.has(r.id)?1:free?0:2]+'<span>'+r.as+'</span><b>'+r.n+'</b><em>'+(won.has(r.id)?mark:'')+'</em></button>';
 $('his').innerHTML='<div class="top"><i>'+b.rank+'</i><b>'+b.name+'</b><p>'+b.car+'<br>Mīļākais režīms: '+b.likes+'</p><p>'+(beaten(b)?'Pārspēts · balva: ':'Balva: ')+b.prize+'</p></div>'
 +'<h2>Cīņa ar bosu<span class="'+(beaten(b)?'all':'')+'">'+done+' no '+b.fight.length+'</span></h2><div class="fight">'+b.fight.map((r,k)=>row(r,can&&(b.id!=='barons'||k<=done),'✓')).join('')+'</div>'
 +'<button class="go"'+(can?'':' disabled')+'>'+(beaten(b)?'Braukt vēlreiz':shut?'Vispirms uzvari '+BOSSES[i-1].whom:can?'Izaicināt '+b.whom:'Uzvari vēl '+left+' '+races(left))+'</button>'
 +'<h2>Sacīkstes<span class="'+(have>=b.need?'all':'')+'">'+have+' no '+b.races.length+' uzvarētas</span></h2><div class="bar'+(have>=b.need?' full':'')+'">'+b.races.map((_,k)=>'<u class="'+(k<have?'done':k<b.need?'must':'')+'"></u>').join('')+'</div>'
 +'<p class="say">'+(beaten(b)?'Sacīkstes var braukt arī tālāk, par naudu':have>=b.need?'Pietiek, lai izaicinātu '+b.whom:b.need===b.races.length?'Lai izaicinātu '+b.whom+', uzvari visas '+b.need:'Lai izaicinātu '+b.whom+', uzvari jebkuras '+b.need+' no '+b.races.length)+'</p>'
 +b.races.map(r=>row(r,!shut,'✓ uzvarēta')).join('');
 for(const n of $('his').querySelectorAll('.race'))n.onclick=()=>{const id=n.dataset.r;won.has(id)?won.delete(id):won.add(id);const y=$('careerSide').scrollTop;boss();$('careerSide').scrollTop=y}}
function leaf(to){$('career').dataset.screen=to;$('careerTitle').textContent=to==='list'?'Melnais saraksts':'Izaicinājums';$('careerBack').hidden=to==='list';$('careerSide').scrollTop=0;if(to==='list')list()}
$('careerBack').onclick=()=>leaf('list');$('fresh').onclick=()=>{won.clear();chosen=null;leaf('list')};
leaf('list');
</script></body></html>`;
fs.mkdirSync('.work',{recursive:true});fs.writeFileSync('.work/melnais-saraksts.html',page);
console.log(path.resolve('.work/melnais-saraksts.html'),Math.round(page.length/1024)+' KB');
