// From the repository root: CHROME=/usr/bin/chromium node tools/liepaja/clip.mjs
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import {build} from 'esbuild';
import {engineCore} from '../../src/engine-core.js';
import {m4} from '../../src/spec-m4.js';

// Like drive_check.mjs, bundle the height data imported by the physics.
const bundle=await build({entryPoints:['tools/liepaja/drive.js'],bundle:true,format:'esm',write:false,loader:{'.bin':'binary'}});
const {drive,duration,fps}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'));
const track=drive(),folder='.work/liepaja',frames=folder+'/kadri',rate=48000;
const movie=folder+'/Liepaja-Kurzeme-2.mp4',audio=folder+'/m4.f32';
fs.mkdirSync(frames,{recursive:true});
console.log('Brauciens, m:',track.at(-1).distance.toFixed(2));

// S55 engine and a low bed of stereo tyre noise. Follow the physics at 100 Hz.
function soundtrack(){
 const core=engineCore(rate,m4),samples=rate*duration,mono=new Float32Array(samples);
 Object.assign(core.want,track[0]);core.reset();core.render(new Float32Array(rate/2),0,rate/2);
 const step=rate/100;
 for(let i=0;i<samples;i+=step){
  const {rpm,load,boost}=track[i/step];
  Object.assign(core.want,{rpm,load,boost});core.render(mono,i,step);
 }
 const peak=mono.reduce((m,v)=>Math.max(m,Math.abs(v)),0);
 if(!Number.isFinite(peak)||peak===0)throw Error('Nav motora skaņas');
 const stereo=new Float32Array(samples*2),wind=[0,0],hiss=[0,0];
 let seed=412,engine=0;
 for(let i=0;i<samples;i++){
  const t=i/rate,fade=Math.min(1,t/.09,(duration-t)/.28);
  const road=track[Math.floor(i/step)].speed/14;
  engine+=.42*(mono[i]/peak-engine);
  for(let k=0;k<2;k++){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   const noise=seed/2147483648-1;
   hiss[k]+=.49*(noise-hiss[k]);wind[k]+=.044*(noise-wind[k]);
   stereo[i*2+k]=fade*Math.tanh(engine*.74+road*(wind[k]*.14+hiss[k]*.026));
  }
 }
 fs.writeFileSync(audio,stereo);
}
soundtrack();
if(process.argv.includes('--skana'))process.exit(0);
if(!process.argv.includes('--no-kadriem')){
 const shots=Array.from({length:fps*duration},(_,i)=>'season=ultraplus&frame='+i+'&name='+i);
 execFileSync(process.execPath,['tools/shot.mjs','tools/liepaja/scene.js',frames,...shots],{
  stdio:'inherit',env:{...process.env,SHOT_LIMIT:process.env.SHOT_LIMIT||'1800'}
 });
}
for(let i=0;i<fps*duration;i++)if(!fs.existsSync(frames+'/'+i+'.png'))throw Error('Trūkst kadra '+i);
execFileSync('ffmpeg',['-y','-loglevel','error','-framerate',String(fps),'-i',frames+'/%d.png',
 '-f','f32le','-ar',String(rate),'-ac','2','-i',audio,'-t',String(duration),
 '-vf',"drawtext=text='© OpenStreetMap contributors · openstreetmap.org/copyright':fontsize=14:fontcolor=white@0.84:shadowcolor=black:shadowx=1:shadowy=1:x=w-tw-15:y=h-th-12",
 '-c:v','libx264','-preset','medium','-crf','16','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k',
 '-metadata','title=Liepāja · Lielā iela · Kurzeme',
 '-metadata','comment=© OpenStreetMap contributors, ODbL 1.0 https://openstreetmap.org/copyright · BMW M4 F82 by 3D Cars Studio (3DC_STUDIO), adapted, CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ https://sketchfab.com/3d-models/bmw-m4-f82-5d392c37794441d19c65fb1a5acbb19e',
 '-movflags','+faststart',movie],{stdio:'inherit'});
console.log(movie);
