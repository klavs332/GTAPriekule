// World pictures for tools/shot.mjs. x/z in game metres, head = compass degrees.
import {car,spawn,surface,places,drive,addresses,addressStart} from '../src/town.js';
import {makeWorld} from '../src/world.js';
import {azimuth} from '../src/compare.js';
import {from} from '../src/missions.js';
let world,canvas;
export async function render(q){
  if(!world){
    canvas=document.createElement('canvas');document.body.append(canvas);
    world=await makeWorld(canvas);
  }
  const n=(key,fallback)=>q.has(key)?Number(q.get(key)):fallback;
  if(q.has('x')){
    const x=n('x'),z=n('z'),shot=document.createElement('canvas');
    shot.width=n('w',1200);shot.height=n('h',750);
    world.picture(shot,x,z,(n('head',0)-azimuth(x,z,0))*Math.PI/180,n('pitch',0),n('zoom',.9));
    return shot;
  }
  if(q.has('car'))world.setCar?.(q.get('car'));
  if(q.has('px'))spawn({x:n('px'),z:n('pz')});
  else if(q.has('at'))spawn(from(n('at')+1));
  else if(q.has('house'))spawn(addressStart(q.get('house')));else spawn(places[n('place',0)]);
  world.resize(n('w',1200),n('h',750),1);world.reset(!q.has('house')&&!n('place',0));
  for(let i=0;i<n('mode',0);i++)world.cycle();
  // Compare identical viewpoints at any speed without changing the driving limits.
  if(q.has('kmh')){car.speed=n('kmh')/3.6;world.reset(false)}
  world.setMotionBlur(n('blur',100)/100);
  const keys={forward:false,back:false,left:false,right:false,hand:false};
  let t=0;
  for(const step of (q.get('drive')||'').split(',').filter(Boolean)){ // e.g. w3,wd1.5
    const [,names,seconds]=/^([a-z]*)([\d.]+)$/.exec(step);
    const input={...keys,forward:names.includes('w'),back:names.includes('s'),left:names.includes('a'),right:names.includes('d'),hand:names.includes('h')};
    for(let i=0;i<Number(seconds)*100;i++){
      drive(.01,input,surface().type);t+=.01;
      if(i%4===3)world.draw(.04,surface().type,0,0,0);
    }
  }
  // errand=0..2 shows its marker (leg and part: how far the sacks are), at=0..1 parks at it, act=cig|beer what happens there.
  const task={i:n('errand',-1),leg:n('leg',0),part:n('part',0),act:q.get('act')||'',mood:n('mood',0)};
  world.draw(0,surface().type,0,0,0,[],task); // the lawns grow once the ground is painted
  if(q.has('act'))for(let i=0;i<60;i++)world.draw(.05,surface().type,0,0,0,[],task);
  world.draw(t?.001:0,surface().type,0,0,0,[],task);
  return canvas;
}
export {car};
