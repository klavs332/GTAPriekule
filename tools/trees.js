// The trees alone, for tools/shot.mjs. Much faster than the whole town.
//   node tools/shot.mjs tools/trees.js out "type=0,1,2&far=30"  one of each kind beside the other, `far` metres away
// turn=90 looks from another side, tall=18 metres, gap=14 between them, up=2 the height of the eye, hour=20, zoom=2.
import * as T from 'three';
import {lights} from '../src/light.js';
import {vegetation} from '../src/trees.js';
import {leafAtlas} from '../src/tree-pictures.js';
import {postEffects} from '../src/post.js';
import {setHour} from '../src/night.js';
import {fineReady} from '../src/fine.js';
import {H} from '../src/height.js';
import {winter} from '../src/season.js';
const X=600,Z=300; // open fields
let renderer;
export async function render(q){
 const n=(key,fallback)=>q.has(key)?Number(q.get(key)):fallback,w=n('w',1200),h=n('h',560);
 const canvas=document.createElement('canvas');document.body.append(canvas);
 if(q.has('atlas')){ // the leaves themselves over grey
  const map=leafAtlas().image,g=canvas.getContext('2d');canvas.width=map.width/2;canvas.height=map.height/2;
  g.fillStyle='#888';g.fillRect(0,0,canvas.width,canvas.height);g.drawImage(map,0,0,canvas.width,canvas.height);return canvas;
 }
 renderer?.dispose();renderer=new T.WebGLRenderer({canvas,antialias:true});renderer.setSize(w,h,false);
 renderer.debug.onShaderError=(gl,p,v,f)=>{throw Error(gl.getShaderInfoLog(v)+' '+gl.getShaderInfoLog(f))};
 setHour(n('hour',13));
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(51/n('zoom',1),w/h,.05,705),shine=lights(scene,renderer),post=postEffects(renderer,scene,true);
 const types=(q.get('type')||'0,1,2,3').split(',').map(Number),far=n('far',30),tall=n('tall',18),gap=n('gap',14),a=n('turn',0)*Math.PI/180,dx=Math.sin(a),dz=-Math.cos(a);
 const ground=new T.Mesh(new T.CircleGeometry(600,64).rotateX(-Math.PI/2),new T.MeshLambertMaterial({color:winter?0xdfe6ee:0x5c7038}));
 ground.position.set(X,H(X,Z)-.05,Z);ground.receiveShadow=true;scene.add(ground);
 const rows=n('rows',1),list=[];
 for(let r=0;r<rows;r++)types.forEach((type,i)=>{
  const s=(i-(types.length-1)/2)*gap+(r%2)*gap/2,d=far+r*gap*.8,t=[X+dx*d-dz*s,Z+dz*d+dx*s,tall*(rows>1?.8+.4*((i*7+r*3)%5)/5:1)];t.kind=type;list.push(t);
 });
 const before=performance.now(),update=vegetation(scene,list,null,renderer);
 await fetch('/log',{method:'POST',body:'koki '+(performance.now()-before).toFixed(0)+' ms'});
 await fineReady();await new Promise(ok=>setTimeout(ok,400)); // the bark arrives
 const y=H(X,Z)+n('up',1.6);camera.position.set(X,y,Z);camera.lookAt(X+dx*far,y+n('look',tall*.36)*Math.min(1,far/30),Z+dz*far);camera.updateMatrixWorld();
 shine(X,Z);update(X,Z);if(q.get('post')==='0')post.enable(false);
 renderer.info.autoReset=false;renderer.info.reset();post.render(camera);
 fetch('/log',{method:'POST',body:renderer.info.render.triangles+' triangles, '+renderer.info.render.calls+' calls'}); // waiting here would empty the canvas
 return canvas;
}
