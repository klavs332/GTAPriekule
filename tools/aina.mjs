// Jauna aina no veidnes: strādājoša uzreiz, ar dzīviem cilvēkiem, trim kadriem, soļiem un subtitriem.
//   node tools/aina.mjs jauna --id=pie-ezera --nosaukums="Pie ezera" --kas=gatis,tomass --vieta=-182,-799 --ilgi=12 [--pagrieziens=grādi]
//   node tools/aina.mjs saraksts
// Tad: node tools/film.mjs --aina=pie-ezera --lapa=12. Spēlē to redz ar saiti #aina=pie-ezera. Kur to rāda stāstā, izlemj src/story-mode.js.
import fs from 'node:fs';
import {options,sceneFiles} from './film-lib.mjs';
const opt=options(),what=process.argv[2],fail=s=>{console.error(s);process.exit(1)},scenes=sceneFiles();
if(what==='saraksts'){for(const [id,{file,length}] of Object.entries(scenes))console.log(`${id}  ${length} s  ${file}  ${/\btitle='([^']*)'/.exec(fs.readFileSync(file,'utf8'))?.[1]}`);process.exit(0)}
if(what!=='jauna')fail(fs.readFileSync(new URL(import.meta.url),'utf8').split('\nimport')[0]);
const {id}=opt,title=String(opt.nosaukums||''),who=String(opt.kas||'gatis,tomass').split(','),place=String(opt.vieta||'-182.4,-799').split(',').map(Number),length=Number(opt.ilgi||12),turn=Number(opt.pagrieziens||0);
if(!/^[a-z0-9-]+$/.test(id||''))fail('Vajag --id=mazie-burti-ar-svitrinam');if(scenes[id])fail('Aina '+id+' jau ir: '+scenes[id].file);
if(!title||/['\\]/.test(title))fail('Vajag --nosaukums="..." bez apostrofa');if(place.length!==2||place.some(n=>!Number.isFinite(n)))fail('Vajag --vieta=x,z metros');if(!(length>=8&&length<=60))fail('--ilgi ir 8 līdz 60 s');
const known=[...fs.readFileSync('src/film/actors.js','utf8').matchAll(/(\w+):\(\)=>import\('\.\/actors\//g)].map(m=>m[1]),odd=who.find(w=>!known.includes(w));if(odd||who.length>2)fail('Cilvēki ir '+known.join(', ')+', vienā veidnē līdz diviem');
const number=String(Math.max(-1,...Object.values(scenes).map(s=>Number(/(\d+)\.js$/.exec(s.file)[1])))+1).padStart(2,'0'),file=`src/film/scene${number}.js`,[a,b]=who,n=t=>+t.toFixed(2);
const T1=n(length*.36),T2=n(length*.7),listens=n(length*.5);
fs.writeFileSync(file,`// Scene ${number}, "${title}": tell here in two or three sentences what happens and why.
// The places are in metres from PLACE in the town: y up from the ground there, TURN turns the whole room about it.
import * as T from 'three';
import {castActor} from './actors.js';
import {drift,puppet,rise} from './puppet.js';
import {stroll,talk} from './kit.js';
import {mouths} from './voice.js';
import solis1 from './voices/solis1.mp3';
import solis2 from './voices/solis2.mp3';
import solis3 from './voices/solis3.mp3';
import solis4 from './voices/solis4.mp3';

export const id='${id}',length=${length},title='${title}',clouds=4;
const PLACE=[${place}],TURN=${n(turn*Math.PI/180)},v=(x,y,z)=>new T.Vector3(x,y,z);
/** The cuts of the camera. */
export const CUTS=[${T1},${T2}];

// --- who walks where: [x,z] in metres, yaw 0 looks along +z
const walk=stroll({from:[-.75,-2.6],to:[-.55,0],start:.3,every:.5,step:.66,yaw:.35});
export const LANDS=walk.lands;
// --- the words and the sounds. A line without a recording is only written below; node tools/balss.mjs makes one with its sounds for the lips.
export const speech=[
 {t:${n(T1+.3)},end:${n(T1+2.1)},who:'${a}',text:'Pirmais teikums.'}${b?`,
 {t:${n(T2+.3)},end:${n(T2+2)},who:'${b}',text:'Atbilde.'}`:''}];
export const mouth=mouths(speech,{});
export const clips={solis1,solis2,solis3,solis4},where={${who.map((w,i)=>`${w}:${i?-20:20}`).join()}},crowd=()=>0;
export const cues=LANDS.filter(t=>t>.1).map((t,i)=>({t:t-.06,clip:'solis'+(1+i%4),gain:.5,at:'${a}'}));

// --- what they do. Feelings and gestures by name are in kit.js, tools/studija.mjs shows them.
const EYES={${a}:[-.55,1.68,0]${b?`,${b}:[.62,1.58,.55]`:''}};
const men={
 ${a}:talk({who:'${a}',seed:1,speech,mouth,...walk,
  feelings:[[0,'miers'],[${T1},'viltība',.7],[${T2},'šaubas',.6]],
  glances:[[0,[.3,1.3,2.5]],[${n(T1-.8)},${b?`EYES.${b}`:'[.6,1.6,2]'}],[${listens},[.1,1,1.6]],[${n(listens+.8)},${b?`EYES.${b}`:'[.6,1.6,2]'}]],
  hands:{right:[[${n(T1+.2)},${n(T1+.7)},'runā'],[${n(T1+2)},${n(T1+2.7)},'brīvi']]}})${b?`,
 ${b}:talk({who:'${b}',seed:5,speech,mouth,path:[.62,.55,-2.0],
  feelings:[[0,'miers'],[${n(T1+1)},'pārsteigums',.5],[${T2},'smaids',.7]],
  glances:[[0,EYES.${a}],[${n(listens+.3)},[-.4,1,1.8]],[${n(listens+1.1)},EYES.${a}]],
  hands:{left:[[-1,0,'klusā stāja'],[${n(T2+.1)},${n(T2+.6)},'plaukstas uz augšu'],[${n(T2+2)},${n(T2+2.7)},'brīvi']],right:[[-1,0,'klusā stāja'],[${n(T2+.1)},${n(T2+.6)},'plaukstas uz augšu'],[${n(T2+2)},${n(T2+2.7)},'brīvi']]}})`:''}
};
/** Where his soles are, for the test. */
export const feet=men.${a}.body.feet;

/** The pictures: where the camera is, what it looks at, the lens. A cut needs a reason, a face comes close when it changes. */
export function view(t){
 const base={left:0,down:0,roll:.004*drift(t*.9,3),x:0,y:0,z:0,open:.3,steady:0,grade:1,bars:1,away:true},h=.006*drift(t*1.3,1),w=.006*drift(t*1.1,2);
 const shot=(eye,at,fov)=>({...base,eye:[eye[0]+w,eye[1]+h,eye[2]],at,fov,focus:Math.hypot(...eye.map((e,i)=>e-at[i]))});
 if(t<CUTS[0])return shot([-1.7+.25*rise(t,0,CUTS[0]),1.55,4.3],[.05,1.2,0],34);           // both of them
 if(t<CUTS[1])return shot([.10,1.68,${b?'1.9':'1.7'}],[-.53,1.66,.02],24);                             // ${a}${b?` over the shoulder of ${b}`:''}
 return shot([-.75,1.62,2.0],${b?'[.58,1.53,.55]':'[-.55,1.62,0]'},24);                                // ${b||a}
}
export const pedal=()=>0;

export async function build(host){
 const set=new T.Group(),cast={};set.name='Aina · '+title;set.matrixAutoUpdate=false;let over=false;
 for(const who of Object.keys(men)){const actor=await castActor(who);cast[who]={actor,rig:puppet(actor)};set.add(actor.group);actor.group.traverse(o=>{if(o.isMesh){o.frustumCulled=false;o.userData.moves=true;if(/skin|hair|beard|brow/.test(o.name))o.receiveShadow=false}})}
 const at=v(0,0,0),stage={set,cast,star:Object.values(cast).map(c=>c.actor.group),
  fix(){set.matrix.makeRotationY(TURN).setPosition(PLACE[0],host.floor(...PLACE),PLACE[1]);set.matrixWorldNeedsUpdate=true;set.updateMatrixWorld(true)},
  floor(x,z){at.set(x,0,z).applyMatrix4(set.matrix);return host.floor(at.x,at.z)-set.matrix.elements[13]},
  leave(){stage.dispose()},
  dispose(){if(over)return;over=true;for(const c of Object.values(cast))c.actor.dispose();set.removeFromParent()}
 };
 return stage;
}
export function pose(t,stage){
 for(const [who,play] of Object.entries(men))play(t,{...stage.cast[who],floor:stage.floor});
}
`);
// Its place in the list.
let list=fs.readFileSync('src/film/scenes.js','utf8');
list=list.replace(/((?:import \* as scene\d+.*\n)+)/,(m)=>m+`import * as scene${number} from './scene${number}.js';\n`).replace(/(\[(?:scene\d+,?)+)\]/,(m,l)=>l+`,scene${number}]`);fs.writeFileSync('src/film/scenes.js',list);
console.log(`${file}\nTālāk: node tools/film.mjs --aina=${id} --lapa=12`);
