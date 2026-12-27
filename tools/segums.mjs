// Vai zeme zem riteņiem ir tā pati, ko rāda attēls? Uzkrāso zemi ar īsto src/ground.js, nolasa krāsas
// tāpat kā grafikas programma un salīdzina ar surface() fizikā.
//   node tools/segums.mjs                       lielākās nesakritības visā pilsētā
//   node tools/segums.mjs 40 -600 -800 0 -200   40 rindas, tikai šajā taisnstūrī (x z x z)
// Zemes ceļi, pa kuriem iet sacensības, ar nolūku tur kā asfalts (`look` pret `type`), tos skaita atsevišķi.
//   KARTE=mape node tools/segums.mjs            arī attēli .ppm: krāsa, attēla segums, fizikas segums, atšķirība
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {build} from 'esbuild';

export const NAMES=['asfalts','grants','zāle','ledus','ūdens'];
/** Pixels to a metre, and metres in a tile of the ground. */
export const K=2,W=160,N=W*K;

const hex=s=>{let h=s.slice(1);if(h.length<5)h=[...h].map(d=>d+d).join('');return [0,2,4].map(i=>parseInt(h.slice(i,i+2),16)).concat(h.length>6?parseInt(h.slice(6),16)/255:1)};
const colour=s=>s[0]==='#'?hex(s):s.startsWith('rgb')?(v=>[v[0],v[1],v[2],v[3]??1])(s.match(/[\d.]+/g).map(Number)):[0,0,0,0];
/** As much of a 2D canvas as ground.js uses, without smoothing. Dashes and strokes thinner than a hand are left out: they are markings and tufts. */
function painter(){
 const pixels=new Float32Array(N*N*3);
 let m=[1,0,0,1,0,0],lines=[],stack=[],off=false,dashed=false;
 const at=(x,z)=>[m[0]*x+m[2]*z+m[4],m[1]*x+m[3]*z+m[5]],add=(x,z)=>{if(!lines.length)lines.push([]);lines.at(-1).push(at(x,z))};
 const mul=(a,b,c,d,e,f)=>{m=[m[0]*a+m[2]*b,m[1]*a+m[3]*b,m[0]*c+m[2]*d,m[1]*c+m[3]*d,m[0]*e+m[2]*f+m[4],m[1]*e+m[3]*f+m[5]]};
 const dot=(i,j,[r,g,b,a])=>{const k=(j*N+i)*3;pixels[k]+=(r-pixels[k])*a;pixels[k+1]+=(g-pixels[k+1])*a;pixels[k+2]+=(b-pixels[k+2])*a};
 function area(list,style,even){
  if(off||typeof style!=='string')return;
  const c=colour(style);c[3]*=ctx.globalAlpha;if(c[3]<.02)return;
  let z=1e9,Z=-1e9;for(const p of list)for(const q of p){z=Math.min(z,q[1]);Z=Math.max(Z,q[1])}
  for(let j=Math.max(0,Math.floor(z));j<=Math.min(N-1,Math.floor(Z));j++){
   const y=j+.5,cuts=[];
   for(const p of list)for(let i=0,k=p.length-1;i<p.length;k=i++){const [a,b]=p[k],[u,v]=p[i];if((b>y)!==(v>y))cuts.push([a+(u-a)*(y-b)/(v-b),v>b?1:-1])}
   cuts.sort((a,b)=>a[0]-b[0]);
   for(let i=0,turns=0;i<cuts.length-1;i++){turns+=cuts[i][1];if(even?i&1:!turns)continue;for(let x=Math.max(0,Math.ceil(cuts[i][0]-.5)),X=Math.min(N,Math.ceil(cuts[i+1][0]-.5));x<X;x++)dot(x,j,c)}
  }
 }
 function stroke(){
  const r=ctx.lineWidth*Math.hypot(m[0],m[1])/2;
  if(off||dashed||typeof ctx.strokeStyle!=='string'||r<.12*K)return;
  const c=colour(ctx.strokeStyle);c[3]*=ctx.globalAlpha;if(c[3]<.02)return;
  const done=new Set(),butt=ctx.lineCap==='butt';
  for(const p of lines)for(let i=1;i<p.length;i++){
   const [a,b]=p[i-1],[u,v]=p[i],dx=u-a,dz=v-b,l=dx*dx+dz*dz;
   for(let y=Math.max(0,Math.floor(Math.min(b,v)-r)),Y=Math.min(N-1,Math.max(b,v)+r);y<=Y;y++)for(let x=Math.max(0,Math.floor(Math.min(a,u)-r)),X=Math.min(N-1,Math.max(a,u)+r);x<=X;x++){
    let t=l?((x+.5-a)*dx+(y+.5-b)*dz)/l:0;if(butt&&(i===1&&t<0||i===p.length-1&&t>1))continue;t=Math.min(1,Math.max(0,t));
    if((a+dx*t-x-.5)**2+(b+dz*t-y-.5)**2<r*r&&!done.has(y*N+x)){done.add(y*N+x);dot(x,y,c)}
   }
  }
 }
 const round=(x,z,r,s,from,to)=>{const n=Math.max(8,Math.ceil(Math.abs(to-from)*8));for(let i=0;i<=n;i++){const t=from+(to-from)*i/n;add(x+Math.cos(t)*r,z+Math.sin(t)*s)}};
 let scaled=false;
 const ctx={globalAlpha:1,lineWidth:1,lineCap:'butt',fillStyle:'#000',strokeStyle:'#000',
  set globalCompositeOperation(v){off=v!=='source-over'},
  save(){stack.push([m,ctx.globalAlpha,ctx.lineWidth,ctx.lineCap,ctx.fillStyle,ctx.strokeStyle])},
  restore(){[m,ctx.globalAlpha,ctx.lineWidth,ctx.lineCap,ctx.fillStyle,ctx.strokeStyle]=stack.pop()},
  translate:(x,z)=>mul(1,0,0,1,x,z),rotate:t=>mul(Math.cos(t),Math.sin(t),-Math.sin(t),Math.cos(t),0,0),transform:mul,
  // ground.js first scales to its own resolution, here a metre is always K pixels.
  scale(x,z){if(!scaled){scaled=true;x=z=K}mul(x,0,0,z,0,0)},
  beginPath(){lines=[]},moveTo(x,z){lines.push([at(x,z)])},lineTo:add,closePath(){const p=lines.at(-1);if(p?.length)p.push(p[0])},
  arc:(x,z,r,from,to)=>round(x,z,r,r,from,to),ellipse:(x,z,r,s,turn,from,to)=>round(x,z,r,s,from,to),
  bezierCurveTo(a,b,c,d,e,f){add(a,b);add(c,d);add(e,f)},
  fill:rule=>area(lines,ctx.fillStyle,rule==='evenodd'),stroke,
  fillRect(x,z,w,h){area([[at(x,z),at(x+w,z),at(x+w,z+h),at(x,z+h)]],ctx.fillStyle)},
  createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),clip(){},setLineDash(d){dashed=!!d.length},drawImage(){}
 };
 return {ctx,pixels};
}
const step=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
/** What the shader of ground.js makes of a painted colour, without its noise: 0 asphalt or paving, 1 gravel,
 *  2 grass or field, 4 water. `sure` is false on blended edges and on the dust beside the asphalt. */
export function read(r,g,b){
 r/=255;g/=255;b/=255;
 const grass=step(.022,.05,g-r),sand=step(.094,.119,r-g)*(1-step(.30,.35,r-g)),field=step(.22,.29,g-b)*step(.028,.052,r-g);
 if(step(.078,.145,b-r)>.5)return {type:4,sure:true};
 const all=[1-Math.max(grass,sand,field),sand*(1-grass),Math.max(grass,field)],type=all.indexOf(Math.max(...all));
 const stone=(1-step(.225,.25,r-b))*step(.594,.695,r)*step(.088,.125,r-b)*(1-step(.04,.065,r-g));
 return {type,sure:all[type]>.8&&(type>0||g-b<.075||stone>.5)};
}

const blank=new Proxy({},{get:(o,k)=>k in o?o[k]:k==='measureText'?()=>({width:10}):k==='getImageData'||k==='createImageData'?(a,b,w=a,h=b)=>({data:new Uint8ClampedArray(Math.max(4,w*h*4))}):()=>({addColorStop(){}}),set:(o,k,v)=>{o[k]=v;return true}});
/** The game's own modules, for Node. `more` are further exports. */
export async function load(more=''){
 const out=await build({stdin:{resolveDir:'src',contents:`export * from './town.js';export {surface as paintTile} from './ground.js';export {routes,storyRoute} from './routes.js';
   export {landmark} from './landmarks.js';export {kings} from './places.js';export {shops} from './shops.js';export {flats} from './flats.js';export {architecture} from './buildings.js';
   export {verges} from './verges.js';export {props} from './props.js';export {schoolyard} from './schoolyard.js';
   export {liepajasYards} from './liepajas-yards.js';export {yards} from './yards.js';export {streetLife} from './street-life.js';export {greenery} from './greenery.js';export {Scene} from 'three';${more}`},
  bundle:true,write:false,format:'esm',loader:{'.bin':'binary','.hdr':'binary','.jpg':'dataurl'}});
 globalThis.document??={createElement:()=>({width:0,height:0,style:{},getContext:()=>blank}),createElementNS:()=>({style:{},setAttribute(){},addEventListener(){},removeEventListener(){}}),getElementById:()=>null};
 return import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
}
/** Builds what paints driveways and paths, in the order of world.js. */
export function furnish(G){
 const {town}=G,scene=new G.Scene(),excluded=new Set([G.kings.store,G.kings.canopy]);
 for(const b of town.buildings)if(G.landmark(b.i,b.measure))excluded.add(b.i);
 G.shops(scene,town,excluded);G.flats(scene,town,excluded);G.verges(scene,town,excluded);G.architecture(scene,town,excluded);G.props(scene,town);G.schoolyard(scene);
 G.liepajasYards(scene);G.yards(scene,town,excluded);G.streetLife(scene,town);G.greenery(scene,town);
}
/** The colours of one tile, three numbers a pixel, row by row. */
export function paint(G,X,Z){
 const p=painter(),make=document.createElement;
 document.createElement=()=>({width:0,height:0,style:{},getContext:()=>p.ctx});
 try{G.paintTile(X,Z,false,{})}finally{document.createElement=make}
 return p.pixels;
}

async function main(){
 const [count=60,...rect]=process.argv.slice(2).map(Number),G=await load();furnish(G);
 const [x0,z0,x1,z1]=rect.length===4?rect:G.town.bounds,maps=process.env.KARTE;
 const I=Math.floor(x0/W),J=Math.floor(z0/W),cols=Math.ceil(x1/W)-I,rows=Math.ceil(z1/W)-J,w=cols*N,h=rows*N;
 const seen=new Uint8Array(w*h),felt=new Uint8Array(w*h),wrong=new Uint8Array(w*h),rgb=maps?Buffer.alloc(w*h*3):null,sums={};
 let spent=0,raced=0;const looks=new Uint8Array(N*N);
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  const pixels=paint(G,I+i,J+j),row=(v,u)=>(j*N+v)*w+i*N+u,now=performance.now();
  for(let v=0;v<N;v++)for(let u=0;u<N;u++){const s=G.surface({x:(I+i)*W+(u+.5)/K,z:(J+j)*W+(v+.5)/K});felt[row(v,u)]=s.type;looks[v*N+u]=s.look}
  spent+=performance.now()-now;
  for(let v=0;v<N;v++)for(let u=0;u<N;u++){
   const k=(v*N+u)*3,o=row(v,u),{type,sure}=read(pixels[k],pixels[k+1],pixels[k+2]);
   if(rgb)for(let n=0;n<3;n++)rgb[o*3+n]=pixels[k+n];
   seen[o]=type;
   if(sure&&type!==4&&type!==felt[o]&&type===looks[v*N+u])raced++;
   else if(sure&&type!==4&&type!==felt[o]){wrong[o]=1;const key=NAMES[type]+' brauc kā '+NAMES[felt[o]];sums[key]=(sums[key]||0)+1/K/K}
  }
 }
 // Neighbouring pixels with the same mistake are one place. Places that are only an edge do not count.
 const same=(o,s)=>o>=0&&o<w*h&&wrong[o]&&seen[o]===seen[s]&&felt[o]===felt[s],core=o=>[o-1,o+1,o-w,o+w].every(q=>same(q,o));
 const list=[],done=new Uint8Array(w*h);
 for(let s=0;s<w*h;s++)if(wrong[s]&&!done[s]&&core(s)){
  const queue=[s],inner=[];done[s]=1;let n=0,a=w,b=h,c=0,d=0;
  while(queue.length){
   const o=queue.pop(),u=o%w,v=(o/w)|0;n++;a=Math.min(a,u);b=Math.min(b,v);c=Math.max(c,u);d=Math.max(d,v);if(core(o))inner.push(o);
   for(const q of [o-1,o+1,o-w,o+w])if(!done[q]&&same(q,s)){done[q]=1;queue.push(q)}
  }
  const o=inner[inner.length>>1];
  if(inner.length>=K*K)list.push({m2:n/K/K,t:seen[s],f:felt[s],x:I*W+(o%w+.5)/K,z:J*W+(((o/w)|0)+.5)/K,size:[(c-a+1)/K,(d-b+1)/K]});
 }
 list.sort((a,b)=>b.m2-a.m2);
 console.log(Object.entries(sums).map(([k,v])=>k+': '+Math.round(v)+' m²').join('\n')||'viss sakrīt');
 console.log('sacensību ielas, kas izskatās pēc grants un tur kā asfalts: '+Math.round(raced/K/K)+' m²');
 console.log(list.length+' vietas, surface() '+(spent/w/h*1000).toFixed(2)+' µs');
 for(const p of list.slice(0,count)){
  const {q,r}=G.surface(p),name=G.closest(p.x,p.z,true,r=>!!r.name).s?.r.name;
  console.log(`${p.m2.toFixed(0).padStart(6)} m²  ${NAMES[p.t].padEnd(7)} brauc kā ${NAMES[p.f].padEnd(7)}  x=${p.x} z=${p.z}  ${p.size.join('x')} m  ${name||''} · ${r?r.k+' '+r.i+' '+q.d.toFixed(1)+' m':'tālu no ceļa'}`);
 }
 if(maps){
  fs.mkdirSync(maps,{recursive:true});
  const pal=[[120,120,125],[200,150,95],[110,160,70],[200,230,255],[70,110,180]],save=(name,buf)=>fs.writeFileSync(path.join(maps,name+'.ppm'),Buffer.concat([Buffer.from(`P6 ${w} ${h} 255\n`),buf]));
  const fill=at=>{const buf=Buffer.alloc(w*h*3);for(let o=0;o<w*h;o++){const c=at(o);buf[o*3]=c[0];buf[o*3+1]=c[1];buf[o*3+2]=c[2]}return buf};
  save('krasa',rgb);save('attels',fill(o=>pal[seen[o]]));save('fizika',fill(o=>pal[felt[o]]));save('atskiriba',fill(o=>wrong[o]?[230,40,40]:pal[seen[o]].map(v=>v*.5+110)));
 }
}
if(import.meta.url===pathToFileURL(process.argv[1]||'').href)await main();
