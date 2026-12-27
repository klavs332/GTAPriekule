import * as T from 'three';
import {enamel} from './car.js';
import {finish} from './car-finish.js';

const maps=new Map();
// One small shared texture per lens. Reflectors and ridges follow the glass on both sides.
function lens(id,front){
 const key=id+front;
 if(maps.has(key))return maps.get(key);
 const w=256,h=96,data=new Uint8Array(w*h*4);
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const u=i/w,v=j/h,x=u-.5,y=v-.5;
  const ring=Math.hypot((Math.abs(x)-.19)*4.8,y*2.35);
  const fluting=.87+.1*Math.cos(i*.94)+.03*Math.sin(j*2.3);
  const edge=Math.min(1,Math.min(v,1-v,u,1-u)*13);
  let color;
  if(front){
   const shine=ring<.84?.24+.55*ring+.15*Math.sin(ring*16):ring<1?.89:.12;
   const glow=(shine+Math.max(0,.29-Math.abs(y-.2)*4))*fluting*edge;
   color=[glow*.84,glow*.92,glow];
  }else{
   const d=Math.hypot(x*2,y*2),round=id==='c5';
   const beam=(round?.39+.31*Math.cos(d*13)**2+.14*Math.cos(d*43):.42+.18*Math.cos(j*.8)+.22*Math.cos(i*.32)**2)*fluting;
   const red=beam*(round&&d>.86?.36:1)*edge+.065;
   color=!round&&v>.49&&v<.73&&u<.36?[beam*.85,beam*.81,beam*.76]:[red,.012*red,.026*red];
  }
  const k=4*(j*w+i);
  for(let c=0;c<3;c++)data[k+c]=Math.min(255,Math.round(color[c]*255));
  data[k+3]=255;
 }
 const map=new T.DataTexture(data,w,h);
 map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
 map.needsUpdate=true;maps.set(key,map);return map;
}
export function lenses(id,lod){
 const lamp=finish(enamel(0xffffff,210,0x8999a7),'blinker'),tail=finish(enamel(0xffffff,180,0xba9c95),'tail');
 lamp.map=lamp.emissiveMap=lens(id,true);
 tail.map=tail.emissiveMap=lens(id,false);
 const sub=id==='gc8',vette=id==='c5';
 function* fit(p,g){
  if(p.role==='paint'||p.role==='glass')yield*polish(g,p,lod);
  const front=p.role==='lamp';
  if(front||p.role==='tail'){
   const a=g.attributes.position,uv=new Float32Array(2*a.count);
   for(let i=0;i<a.count;i++){
    const x=Math.abs(a.getX(i)),y=a.getY(i);
    const [cx,cy,w,h]=front?(sub?[.504,.602,.29,.16]:[.465,.591,.32,.115]):
     vette?[x<.55?.427:.662,.758,.198,.192]:sub?[.545,.74,.46,.17]:[.464,.788,.44,.15];
    uv[2*i]=T.MathUtils.clamp(.5+(x-cx)/w,.04,.96);
    uv[2*i+1]=T.MathUtils.clamp(.5+(y-cy)/h,.055,.945);
   }
   g.setAttribute('uv',new T.BufferAttribute(uv,2));
  }
  return g;
 }
 return {lamp,tail,fit};
}

// Smooth small differences between neighbouring normals on a panel, leaving sharp folds alone.
// Cache per source part and detail level. A dent must never change another car.
const polished=new WeakMap();
function* polish(g,p,lod){
 const cached=polished.get(p)||[];
 if(!cached[lod]){
  const n=g.attributes.normal,ix=g.index.array;
  let src=new Float32Array(n.count*3),dst=new Float32Array(src.length);
  for(let i=0;i<n.count;i++){
   src[3*i]=n.getX(i);src[3*i+1]=n.getY(i);src[3*i+2]=n.getZ(i);
  }
  for(let pass=0;pass<2;pass++){
   dst.set(src);
   for(let j=0;j<ix.length;j+=3){
    for(let k=0;k<3;k++){
     const a=3*ix[j+k],b=3*ix[j+(k+1)%3];
     const dot=src[a]*src[b]+src[a+1]*src[b+1]+src[a+2]*src[b+2];
     if(dot<.93)continue;
     const w=(dot-.93)*3;
     for(let c=0;c<3;c++){dst[a+c]+=src[b+c]*w;dst[b+c]+=src[a+c]*w}
    }
    if(j%18000===17997)yield;
   }
   for(let i=0;i<dst.length;i+=3){
    const len=Math.hypot(dst[i],dst[i+1],dst[i+2])||1;
    dst[i]/=len;dst[i+1]/=len;dst[i+2]/=len;
   }
   [src,dst]=[dst,src];yield;
  }
  cached[lod]=Int8Array.from(src,x=>Math.round(x*127));polished.set(p,cached);
 }
 g.attributes.normal.array.set(cached[lod]);
}
