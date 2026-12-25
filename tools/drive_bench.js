// Smoothness of a fast drive through the real world, for tools/shot.mjs. The
// average hides what the player feels, so this prints the slowest frames too.
//   SHOT_LIMIT=300 node tools/shot.mjs tools/drive_bench.js .work/drive "kmh=130&street=Aizputes iela"
// CHROME=path picks another browser. Add &script=1 on a machine without a GPU:
// nothing is drawn, only the work between frames and texture uploads is timed.
import {town,surface,car} from '../src/town.js';
import {makeWorld} from '../src/world.js';
let world,canvas;
export async function render(q){
  const n=(k,d)=>q.has(k)?Number(q.get(k)):d;
  if(!world){canvas=document.createElement('canvas');document.body.append(canvas);world=await makeWorld(canvas)}
  const {renderer}=world.debug,gl=renderer.getContext(),px=new Uint8Array(4),step=n('kmh',130)/3.6/60;
  const wanted=q.get('street')||'Aizputes iela';
  const pieces=town.roads.filter(r=>r.name===wanted).map(r=>r.p);
  // Join the pieces that touch, longest first, then sample the line evenly.
  let line=pieces.sort((a,b)=>b.length-a.length).shift().slice();
  for(let again=true;again;){
    again=false;
    for(const [i,p] of pieces.entries()){
      const near=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<1,r=[...p].reverse();
      const use=[p,r].find(k=>near(line.at(-1),k[0])),fore=[p,r].find(k=>near(line[0],k.at(-1)));
      if(use)line.push(...use.slice(1));else if(fore)line.unshift(...fore.slice(0,-1));else continue;
      pieces.splice(i,1);again=true;break;
    }
  }
  const path=[];let rest=0;
  for(let i=1;i<line.length;i++){
    const [a,b]=line[i-1],[c,d]=line[i],len=Math.hypot(c-a,d-b);
    for(;rest<len;rest+=step)path.push([a+(c-a)*rest/len,b+(d-b)*rest/len,Math.atan2(c-a,b-d)]);
    rest-=len;
  }
  const place=i=>{[car.x,car.z,car.dir]=path[i]};
  world.resize(n('w',320),n('h',180),1);place(0);car.speed=0;world.reset(false);
  if(q.has('script')){
    const sent=new WeakMap();
    renderer.render=scene=>scene.traverse(o=>{
      const map=o.material?.map;
      if(map&&sent.get(map)!==map.version){sent.set(map,map.version);renderer.initTexture(map)}
    });
  }
  const paint=()=>{const t=performance.now();world.draw(1/60,surface().type,0,0,0);const cpu=performance.now()-t;gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);return [performance.now()-t,cpu]};
  for(let i=0;i<90;i++)paint();
  car.speed=step*60;
  const all=[],count=Math.min(path.length,n('frames',1500));
  for(let i=0;i<count;i++){
    place(i);all.push([...paint(),i]);
    // The rest of the frame is free for the browser, as in the game.
    if(i%2)await new Promise(requestAnimationFrame);
  }
  const at=(k,f)=>all.map(a=>a[k]).sort((a,b)=>a-b)[Math.min(count-1,Math.floor(count*f))].toFixed(1).padStart(7);
  const row=(name,k)=>name+[.5,.9,.95,.99,1].map(f=>at(k,f)).join('');
  const base=Number(at(0,.5)),slow=all.filter(a=>a[0]>base+16).length;
  await fetch('/log',{method:'POST',body:[wanted+' '+Math.round(step*216)+' km/h, '+count+' frames, '+Math.round(count*step)+' m','ms            50%    90%    95%    99%    max',row('frame  ',0),row('script ',1),
    'frames over the median by 16 ms or more: '+slow,
    'slowest: '+[...all].sort((a,b)=>b[0]-a[0]).slice(0,14).map(a=>a[2]+':'+a[0].toFixed(0)+'/'+a[1].toFixed(0)).join(' ')].join('\n')});
  return Object.assign(document.createElement('canvas'),{width:1,height:1});
}
