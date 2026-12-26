// When the tyres smoke, with the real driving code, and that the cloud empties again.
import {build} from 'esbuild';
import {world} from './drive_check.mjs';
const out=await build({stdin:{resolveDir:'src',contents:"export * from './tyre-smoke.js';export {car,spawn,places} from './town.js';export {Scene,PerspectiveCamera} from 'three'"},
 bundle:true,write:false,format:'esm',loader:{'.bin':'binary','.jpg':'dataurl','.hdr':'binary'}});
const {rubbing,tyreSmoke,car,spawn,places,Scene,PerspectiveCamera}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
const check=(ok,what)=>{if(!ok)throw Error('tyre smoke: '+what)};
const most=(kind,drive,keys,from,seconds)=>{
 const w=world(kind),top=[0,0];if(from)w.run('w',c=>c.speed*3.6>=from);
 w.run(keys,seconds,c=>rubbing(c,drive).forEach((v,i)=>top[i]=Math.max(top[i],v)));return top;
};
const drift=c=>{const s=-c.slip*57.3;return 'w'+(s<20?'d':s>34?'a':'')};
check(Math.max(...most('bmw','rear','s',90,2))===0,'none in braking');
check(Math.max(...most('bmw','rear','d',60,2))<.05,'none in a calm corner');
const [front,rear]=most('bmw','rear',drift,45,4);check(rear>.5&&rear>front*2,'rear tyres in a drift');
check(most('golf','front','dh',60,1.2)[1]>.5,'handbrake');
check(most('golf','front','wd',0,3)[0]>.15,'front wheels spin');
// The cloud on the airfield: it appears in a slide, not on the rollers, and goes away.
const scene=new Scene(),draw=tyreSmoke(scene),cloud=scene.children[0],camera=new PerspectiveCamera(),model={axles:[-1.36,1.36],track:.74};
spawn(places[7]);camera.position.set(car.x,2,car.z);
const run=(n,others=[])=>{for(let i=0;i<n;i++)draw(1/60,car,model,others,()=>model,camera,750,0)},count=()=>cloud.visible?cloud.geometry.drawRange.count:0;
Object.assign(car,{speed:0,slip:0,spin:30,gas:0});run(30);check(count()===0,'none on the rollers');
Object.assign(car,{speed:12,slip:.6,spin:4,gas:1});run(60);check(count()>30,'smoke in a slide');
Object.assign(car,{speed:0,slip:0,spin:0,gas:0});run(300);check(count()===0,'it goes away');
run(30,[{...car,id:'1',speed:12,slip:.6}]);check(count()>10,'other cars smoke');
run(300);run(30,[{...car,id:'2',speed:12,slip:.6,ghost:true}]);check(count()===0,'the ghost does not');
{ // One slides, the next in the list stands still 30 m away.
 const z=car.z-30,at=cloud.geometry.attributes.position.array;run(30,[{...car,id:'3',speed:12,slip:.6},{...car,id:'4',z,speed:0,slip:0}]);
 check(count()>10,'one of two smokes');for(let i=0;i<count();i++)check(Math.abs(at[i*3+2]-z)>12,'and not the one beside it');
}
console.log('Tyre smoke: braking, corners, drift, handbrake, wheelspin, other cars');
