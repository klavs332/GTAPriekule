// Run from the project root with two local clips. The comparison contains
// private stills, so write it under foto/, outside the public game bundle.
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
const clips=process.argv.slice(2);
if(clips.length!==2||!clips.every(f=>fs.existsSync(f)))throw Error('node tools/december.mjs centrs.mp4 raina.mp4');
const dir='.work/dec-galerija';
const views=[
 ['sturis',1,1.53,'Stūra veikals','Aizputes iela 14A','Divi izgaismoti uzraksti, stūra nojume, pakāpieni un uzbrauktuve.',-189.6,-841.2,149,.051,1.38],
 ['vainags',1,4.41,'Adventes vainags','Aizputes iela 16','Baltā ēka ar tumšiem logu rāmjiem, zilais pakomāts un sveces zālienā.',-187.8,-843.4,114,-.022,1.4],
 ['briezi',1,7.77,'Gaismas brieži','Aizputes iela 16','Figūras uz saliņas starp Liepājas un Aizputes ielu. Video redzamās kravas mašīnas spēlē nav novietotas.',-183.3,-859,324,-.018,1.53],
 ['top',1,9.12,'Veikals “top!”','Galvenā iela 1','Pāreja ved uz veikala pusi. Pa kreisi no ieejas ir četri logi, pa labi redzama garā skatlogu rinda.',-174.1,-850.6,39,-.017,1.18],
 ['laukums',2,.17,'Pie Ķieģeļu ielas','Raiņa iela 1','Sarkanais ķieģeļu nams, tumšais žogs un koka stabs ar slīpo balstu.',49.1,-628.75,315,.058,1.34],
 ['egle',2,5.25,'Egle pie kāpnēm','Raiņa iela 3/5','Krāsainās lampiņas un virtene pie ārējām kāpnēm redzamas abos svētku skatos.',60.33,-622.22,35,.055,1.21],
 ['kiwi',2,21.32,'“Kiwi Market” ieeja','Raiņa iela 3/5','Četras kolonnas, sarkanās gaismas, divas izkārtnes un apzāģēto koku rinda.',80.3,-606.4,23,.111,1.39]
];
const queries=views.map(([name,,,,,,x,z,head,pitch,zoom])=>new URLSearchParams({name,x,z,head,pitch,zoom,w:1440,h:900,season:'december'}).toString());
execFileSync(process.execPath,['tools/shot.mjs','tools/scenes.js',dir,...queries],{stdio:'inherit'});
const data=views.map(([key,clip,t,title,address,note])=>{
  const frame=execFileSync(process.env.FFMPEG||'ffmpeg',['-v','error','-ss',String(t),'-i',clips[clip-1],
    '-frames:v','1','-q:v','2','-f','image2pipe','-c:v','mjpeg','pipe:1']);
  if(!frame.length)throw Error('Nav videokadra pie '+t+' s');
  return {key,clip,t,title,address,note,frame:frame.toString('base64'),model:fs.readFileSync(dir+'/'+key+'.png','base64')};
});
fs.mkdirSync('foto',{recursive:true});
const html=fs.readFileSync('tools/december.html','utf8').replace('/*VIEWS*/',()=>JSON.stringify(data));
fs.writeFileSync('foto/Decembris.html',html);
console.log('foto/Decembris.html',data.length,'skati',Buffer.byteLength(html),'bytes');
