// Frame cost of the real world, for tools/shot.mjs. Every frame waits for the GPU.
//   node tools/shot.mjs tools/bench.js .work/bench "place=0"          one place
//   node tools/shot.mjs tools/bench.js .work/bench "place=0&parts=1"  and what each part costs
import {spawn,surface,places,car} from '../src/town.js';
import {makeWorld} from '../src/world.js';
let world,canvas;
const say=s=>fetch('/log',{method:'POST',body:s});
export async function render(q){
  const n=(k,d)=>q.has(k)?Number(q.get(k)):d;
  if(!world){canvas=document.createElement('canvas');document.body.append(canvas);world=await makeWorld(canvas)}
  const {renderer,scene}=world.debug,gl=renderer.getContext(),px=new Uint8Array(4);
  spawn(places[n('place',0)]);world.resize(n('w',1536),n('h',730),n('ratio',1.25));world.reset(false);
  const x0=car.x,z0=car.z;
  const frame=()=>{world.draw(0,surface().type,0,0,0);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px)};
  function measure(count=n('frames',24)){
    for(let i=0;i<4;i++)frame();
    const all=[],cpu=[];
    for(let i=0;i<count;i++){
      car.x=x0+Math.sin(car.dir)*i*.12;car.z=z0-Math.cos(car.dir)*i*.12;
      const t=performance.now();world.draw(0,surface().type,0,0,0);cpu.push(performance.now()-t);
      gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);all.push(performance.now()-t);
    }
    const mid=a=>a.sort((x,y)=>x-y)[a.length>>1];return [mid(all),mid(cpu)];
  }
  const line=(name,[a,b])=>name.padEnd(24)+a.toFixed(1).padStart(7)+' ms '+(1000/a).toFixed(0).padStart(4)+' fps  cpu '+b.toFixed(1);
  const base=measure(),i=renderer.info.render;
  const out=['== '+places[n('place',0)].name+' '+canvas.width+'x'+canvas.height+' calls '+i.calls+' triangles '+Math.round(i.triangles/1000)+'k',line('all',base)];
  if(q.has('parts')){
    // Other programs disturb the clock, so each variant takes turns with the full picture.
    const versus=(name,on,off,note='')=>{
      const a=[],b=[],ca=[],cb=[],mid=l=>l.sort((x,y)=>x-y)[l.length>>1];
      for(let i=0;i<4;i++){let m=measure(5);a.push(m[0]);ca.push(m[1]);on();m=measure(5);off();b.push(m[0]);cb.push(m[1])}
      out.push(name.padEnd(24)+(mid(a)-mid(b)).toFixed(1).padStart(6)+' ms of '+mid(a).toFixed(1)+'  cpu '+(mid(ca)-mid(cb)).toFixed(1)+'  '+note);
    };
    out.push('Saved by leaving out:');
    versus('shadow map',()=>renderer.shadowMap.autoUpdate=false,()=>renderer.shadowMap.autoUpdate=true);
    versus('3/4 of the pixels',()=>world.resize(n('w',1536),n('h',730),n('ratio',1.25)*.5),()=>world.resize(n('w',1536),n('h',730),n('ratio',1.25)));
    const parts=new Map();
    for(const o of scene.children){
      if(o.isLight||!o.visible)continue;
      let tri=0,draws=0,key='';
      o.traverse(m=>{
        const g=m.geometry;if(!g)return;
        tri+=(g.index?g.index.count:g.attributes.position.count)/3*(m.isInstancedMesh?m.count:1);draws++;
        key||=[g.type,m.isInstancedMesh?'instanced':'',[].concat(m.material)[0].type,m.name].join(' ');
      });
      key=o.type+(o.name?' '+o.name:'')+' > '+key;
      const p=parts.get(key)||{list:[],tri:0,draws:0};p.list.push(o);p.tri+=tri;p.draws+=draws;parts.set(key,p);
    }
    const layer=(list,on)=>list.forEach(o=>o.traverse(m=>on?m.layers.enable(0):m.layers.disable(0)));
    for(const [key,p] of [...parts].sort((a,b)=>b[1].tri-a[1].tri).slice(0,n('parts',10)))
      versus(key.slice(0,24),()=>layer(p.list,false),()=>layer(p.list,true),Math.round(p.tri/1000)+'k tri '+p.draws+' draws  '+key);
  }
  await say(out.join('\n'));
  return Object.assign(document.createElement('canvas'),{width:1,height:1});
}
