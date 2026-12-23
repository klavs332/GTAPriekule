// Prints how each car behaves on level packed snow with keyboard style input.
import {build} from 'esbuild';
const out=await build({stdin:{resolveDir:'src',contents:"export * from './slide.js'"},bundle:true,write:false,format:'esm',loader:{'.bin':'binary'}});
const {slide,drives}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
const idle={forward:false,back:false,left:false,right:false,hand:false};
function run(kind,plan){
 const c={speed:0,slip:0,steer:0,turn:0,spin:0,gas:0};let dir=0,x=0,z=0,t=0;const log=[];
 for(const [keys,sec] of plan)for(let i=0;i<sec*100;i++){
  const deg=c.slip*57.3;let k=keys;
  // "D" = a player holding a right hand drift: steer in, and let go or correct when the angle grows.
  if(keys.includes('D'))k=keys.replace('D',-deg<24?'d':-deg>40?'a':'');
  dir+=slide(c,.01,{...idle,forward:k.includes('w'),back:k.includes('s'),left:k.includes('a'),right:k.includes('d'),hand:k.includes('h')},0,0,drives[kind]);
  x+=Math.sin(dir+c.slip)*c.speed*.01;z-=Math.cos(dir+c.slip)*c.speed*.01;t+=.01;
  if(i%50===49)log.push(`${t.toFixed(1)}s ${k.padEnd(3)} ${(c.speed*3.6).toFixed(0)}km/h slip ${(c.slip*57.3).toFixed(0)} dir ${(dir*57.3).toFixed(0)}`);
 }
 return log;
}
for(const kind of ['bmw','golf'])for(const [name,plan] of Object.entries({
 'straight':[['w',10],['s',4]],'gentle corner':[['w',5],['d',1.5],['',1.5]],
 'power drift':[['w',5],['wd',.8],['wD',7]],'handbrake turn':[['w',5],['dh',.9],['w',2.5]]
}))console.log(kind,name,'\n  '+run(kind,plan).filter((_,i,a)=>a.length<14||i%2).join('\n  '));
