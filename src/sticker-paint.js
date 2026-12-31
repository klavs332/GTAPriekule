// Puts the stickers of a car on its paint. They are drawn into one picture of the car in metres, both flanks, the top, the front and the tail
// apart, and the shader lays it over the colour from those sides. So they follow any body, keep its seams and shine under the same lacquer.
import * as T from 'three';
import {designOf,unpack} from './stickers.js';
import {pick} from './device.js';

// The picture, in metres: left flank, right flank and top above one another, below them the front and the tail side by side.
const LONG=5.12,TALL=1.5,LOW=.1,WIDE=2.1,GAP=.04;
const rows={l:0,r:TALL+GAP,t:2*(TALL+GAP),f:2*(TALL+GAP)+WIDE+GAP},HIGH=rows.f+TALL;
const paths=new Map(),pathOf=d=>{if(!paths.has(d))paths.set(d,new globalThis.Path2D(d));return paths.get(d)};
const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),blend=(a,b,t)=>`rgb(${rgb(a).map((v,i)=>Math.round(v+(rgb(b)[i]-v)*t)).join()})`;

/** Draws the design in its middle at 0,0 with y down, `size` units wide. */
export function drawDesign(g,s,size=s.size){
 const d=designOf(s.id),k=size/d.w,tones={one:s.one,two:s.two,mix:blend(s.one,s.two,.3),dim:blend(s.two,'#000000',.3),dark:'#0b0b0d'};
 g.save();g.scale(k,k*s.tall/100);g.translate(-d.w/2,-d.h/2);g.lineJoin=g.lineCap='round';
 if(d.text){
  g.font='italic 900 84px Impact,"Arial Narrow Bold","Arial Black",sans-serif';g.textAlign='center';g.textBaseline='alphabetic';
  const m=g.measureText(d.text),wide=Math.max(1,m.actualBoundingBoxLeft+m.actualBoundingBoxRight),up=Math.max(1,m.actualBoundingBoxAscent),z=Math.min(54/wide,74/up);
  g.translate(d.w/2,d.h/2+up*z/2);g.scale(z,z);g.translate((m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2,0);
  g.lineWidth=9/z;g.strokeStyle=s.two;g.strokeText(d.text,0,0);g.fillStyle=s.one;g.fillText(d.text,0,0);
 }else for(const l of d.layers){
  g.save();g.translate(l.x||0,l.y||0);g.rotate((l.turn||0)*Math.PI/180);g.scale(l.k||1,l.k||1);
  let tone=tones[l.tone];
  if(l.tone==='run'){tone=g.createLinearGradient(0,0,d.w,0);tone.addColorStop(.08,s.two);tone.addColorStop(.8,s.one)}
  const path=pathOf(l.d);g.fillStyle=g.strokeStyle=tone;
  if(l.line){g.lineWidth=l.line;g.stroke(path)}else{g.fill(path);if(l.grow){g.lineWidth=l.grow*2;g.stroke(path)}}
  g.restore();
 }
 g.restore();
}
/** The whole picture. `k` is pixels to a metre. Every part is drawn as somebody sees it who stands before that side of the car, the top from the nose. */
function draw(g,k,list){
 g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,g.canvas.width,g.canvas.height);
 const cm=k/100,part=(x,y,w,h,go)=>{g.save();g.setTransform(1,0,0,1,0,0);g.beginPath();g.rect(x*k,y*k,w*k,h*k);g.clip();go();g.restore()};
 const flank=(s,right)=>part(0,rows[right?'r':'l'],LONG,TALL,()=>{
  // On the right the nose is at the right: the same sticker turns round, but figures stay readable.
  const way=right?-1:1,turned=(right&&!designOf(s.id).text)!==s.flip;
  g.setTransform(cm,0,0,cm,(LONG/2+way*s.a/100)*k,(rows[right?'r':'l']+TALL+LOW-s.b/100)*k);g.rotate(way*s.turn*Math.PI/180);if(turned)g.scale(-1,1);drawDesign(g,s);
 });
 for(const s of list){
  if(s.on==='b'||s.on==='l')flank(s,false);
  if(s.on==='b'||s.on==='r')flank(s,true);
  if(s.on==='t')part(0,rows.t,LONG,WIDE,()=>{
   // The windscreen is up, so x of the drawing runs to the left of the car and its y towards the nose.
   g.setTransform(0,-cm,-cm,0,(LONG/2+s.b/100)*k,(rows.t+WIDE/2+s.a/100)*k);g.rotate(-s.turn*Math.PI/180);if(s.flip)g.scale(-1,1);drawDesign(g,s);
  });
  if(s.on==='f'||s.on==='e'){
   const x=s.on==='f'?0:WIDE+GAP,way=s.on==='f'?-1:1;
   part(x,rows.f,WIDE,TALL,()=>{g.setTransform(cm,0,0,cm,(x+WIDE/2+way*s.a/100)*k,(rows.f+TALL+LOW-s.b/100)*k);g.rotate(s.turn*Math.PI/180);if(s.flip)g.scale(-1,1);drawDesign(g,s)});
  }
 }
}

// Panels drawn in one picture with their windows and trim tell paint by its gloss, as in rust.js.
const skin='smoothstep(.40,.47,trim.r)*(1.-smoothstep(.51,.53,trim.r))*(1.-step(.02,trim.g+trim.b))';
const n=v=>v.toFixed(4),at=(u,row,height)=>`texture2D(stickerMap,vec2(${u},1.-(${row}${height})/${n(HIGH)}))`;
const fragment=art=>`#include <color_fragment>
   {
    vec3 q=stickerAt,up=normalize(stickerUp),far=abs(up);
    // One picture for each direction: the flanks first, then the top, and the ends where a panel stands up.
    float flank=smoothstep(.50,.60,far.x),end=(1.-flank)*smoothstep(-.06,.06,far.z-far.y-.12);
    // Some models have panels turned inside out, so only low down does the sign tell an underside.
    float top=(1.-flank)*(1.-end)*max(step(0.,up.y),step(.6,q.y));
    float high=${n(TALL+LOW)}-clamp(q.y,${n(LOW+.01)},${n(TALL+LOW-.01)}),along=q.z/${n(LONG)},wide=clamp(q.x,${n(-WIDE/2+.01)},${n(WIDE/2-.01)});
    vec4 side=q.x<0.?${at('.5+along',n(rows.l),'+high')}:${at('.5-along',n(rows.r),'+high')};
    vec4 roof=${at('.5+along',n(rows.t+WIDE/2),'+wide')};
    vec4 ends=q.z<0.?${at(`(${n(WIDE/2)}-wide)/${n(LONG)}`,n(rows.f),'+high')}:${at(`(${n(WIDE+GAP+WIDE/2)}+wide)/${n(LONG)}`,n(rows.f),'+high')};
    vec4 film=side*flank+roof*top+ends*end;
    if(film.a>.004){
     // The picture holds colour times cover, and the card has read that product as sRGB.
     vec3 ink=min(film.rgb/pow(film.a,2.2),vec3(1.));
     ${art?`// What is drawn on the panel, its seams and shades, stays on top: how dark it is here against what lies around.
     #ifdef USE_MAP
      const vec3 grey=vec3(.3,.59,.11);
      ink*=clamp(dot(texture2D(map,vMapUv).rgb,grey)/max(.004,dot(textureLod(map,vMapUv,5.).rgb,grey)),.12,1.);
     #endif
     film.a*=${skin};`:''}
     diffuseColor.rgb=mix(diffuseColor.rgb,ink,film.a);
    }
   }`;
function lay(m,map){
 const before=m.onBeforeCompile,key=m.customProgramCacheKey(),art=m.userData.body==='art';
 m.userData.dressed=true; // plain-car.js leaves it as it is
 m.customProgramCacheKey=()=>key+'-stickers'+(art?'-art':'');
 m.onBeforeCompile=(shader,renderer)=>{
  before.call(m,shader,renderer);
  Object.assign(shader.uniforms,{stickerMap:{value:map}});
  shader.vertexShader='varying vec3 stickerAt,stickerUp;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n stickerAt=position;stickerUp=normal;');
  shader.fragmentShader='uniform sampler2D stickerMap;varying vec3 stickerAt,stickerUp;\n'+shader.fragmentShader.replace('#include <color_fragment>',fragment(art));
 };
}
/**
 * Gives a finished car its stickers. `word` is from stickers.js. To lie on the drawing of livery.js it has to come
 * before it: what is put in later runs earlier. Returns {set(word), dispose()}: another word is only another picture.
 */
export function stick(group,word,remote){
 if(typeof document==='undefined')return null;
 const canvas=document.createElement('canvas'),w=canvas.width=remote?pick(384,512,1024):pick(1024,1024,2048),k=w/LONG;canvas.height=Math.round(HIGH*k);
 const g=canvas.getContext('2d'),map=new T.CanvasTexture(canvas);
 Object.assign(map,{colorSpace:T.SRGBColorSpace,premultiplyAlpha:true,anisotropy:pick(2,4,8)});
 let now=null;const set=next=>{if(next===now)return;now=next;draw(g,k,unpack(next));map.needsUpdate=true};set(word||'');
 const done=new Set();
 group.traverse(o=>{for(const m of [].concat(o.material||[]))if((m.userData.body||m.userData.sticky)&&!done.has(m)){done.add(m);lay(m,map)}});
 return {set,dispose(){map.dispose()}};
}
