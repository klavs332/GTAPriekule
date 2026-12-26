// What the things along the streets and in the yards are made of. On strong computers every board has
// its grain, every steel post its zinc and chips of rust, and concrete its pores. All of it is one
// texture with a layer for each material, drawn here in code, so nothing has to be downloaded.
import * as T from 'three';
import {ultra} from './device.js';
import {winter} from './season.js';
import {townAir} from './facade-light.js';

export const PLAIN=0,BOARD=1,LOG=2,ZINC=3,PAINT=4,CONCRETE=5,BRICK=6,CUT=7,FILM=8;
// Metres that one tile covers, across and along.
const TILE=[[1,1],[.62,2.3],[.5,1.9],[.55,.55],[.8,.8],[1.1,1.1],[1.02,1.056],[.24,.24],[1.3,1.3]];
export const tileOf=kind=>TILE[kind];
// Relief, change of tone, reflection straight on, blur of the reflection.
const LOOK=[[.0,.10,.02,.5],[.75,.62,.012,.6],[1.25,.85,.006,.7],[.16,.34,.20,.30],[.30,.34,.055,.12],[.85,.52,.008,.7],[1.0,.6,.006,.7],[.6,.75,.01,.7],[.22,.2,.024,.45]];
const SIZE=512;

/** The material a colour suggests: browns are wood, warm greys concrete, cold greys zinc, leaf greens plants, the rest is painted. */
const tone=new T.Color(),hsl={h:0,s:0,l:0};
const guesses=new Map();
export function surfaceOf(color){
 const hex=tone.set(color).getHex();if(guesses.has(hex))return guesses.get(hex);
 tone.getHSL(hsl,T.SRGBColorSpace);const {h,s,l}=hsl;
 const kind=h>.17&&h<.38&&s>.12&&l<.5?PLAIN:h>.03&&h<.145&&s>.09&&s<.55&&l<.74?s<.17&&l>.45?CONCRETE:BOARD:s<.13&&l>.5&&(h>.05&&h<.2)?CONCRETE:s<.14&&l>.38&&l<.8&&h>.35&&h<.7?ZINC:PAINT;
 guesses.set(hex,kind);return kind;
}

let part=0;
/**
 * Where on the texture the corners of one part lie: three numbers for every corner, across, along and layer.
 * `shape` is the part as it was made, `size` stretches it. Wood runs along the longest side of its board.
 */
export function grainOf(shape,kind,size=[1,1,1]){
 const p=shape.attributes.position,n=shape.attributes.normal,uv=shape.attributes.uv,out=new Float32Array(p.count*3),q=shape.parameters||{};
 if(!shape.boundingBox)shape.computeBoundingBox();
 const {min,max}=shape.boundingBox,dim=[0,1,2].map(i=>(max.getComponent(i)-min.getComponent(i))*size[i]);
 const tube=/Cylinder|Cone/.test(shape.type),ring=/Torus/.test(shape.type),reach=tube?Math.max(q.radiusTop,q.radiusBottom)*size[0]*2*Math.PI:ring?q.radius*2*Math.PI:0;
 const long=tube?1:dim[0]>=dim[1]&&dim[0]>=dim[2]?0:dim[1]>=dim[2]?1:2;
 const slip=++part*.61803%1,skip=part*.7549%1,at=[0,0,0],up=[0,0,0];
 for(let i=0;i<p.count;i++){
  at[0]=p.getX(i)*size[0];at[1]=p.getY(i)*size[1];at[2]=p.getZ(i)*size[2];up[0]=Math.abs(n.getX(i));up[1]=Math.abs(n.getY(i));up[2]=Math.abs(n.getZ(i));
  let u,v,layer=kind;
  if(up[long]>.75&&!ring){ // the cut ends
   [u,v]=long===0?[at[2],at[1]]:long===1?[at[0],at[2]]:[at[0],at[1]];
   if(kind===BOARD||kind===LOG)layer=CUT;
  }else if((tube||ring)&&uv){u=uv.getX(i)*reach;v=ring?uv.getY(i)*q.tube*6.28:at[1]}
  else{
   const flat=up[0]>up[1]&&up[0]>up[2]?0:up[1]>up[2]?1:2,side=[0,1,2].find(k=>k!==flat&&k!==long);
   v=at[long];u=at[side??(long+1)%3];
  }
  const [w,l]=TILE[layer],own=layer===CUT||layer===BRICK?0:1;
  out[i*3]=u/w+(own?slip:.5);out[i*3+1]=v/l+(own?skip:.5);out[i*3+2]=layer;
 }
 return out;
}

// ---- the texture -----------------------------------------------------------------------------------
/** Repeating noise: `nx` by `ny` cells over the tile, softened between them. */
function noise(seed,nx,ny=nx){
 const g=new Float32Array(nx*ny);for(let i=0;i<g.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;g[i]=seed/4294967296}
 const out=new Float32Array(SIZE*SIZE),X=[],Y=[];
 for(let i=0;i<SIZE;i++){for(const [l,n] of [[X,nx],[Y,ny]]){const a=i/SIZE*n,c=Math.floor(a),f=a-c;l.push([c%n,(c+1)%n,f*f*(3-2*f)])}}
 for(let j=0;j<SIZE;j++){const [a,b,f]=Y[j];for(let i=0;i<SIZE;i++){const [c,d,e]=X[i],p=g[a*nx+c],q=g[b*nx+c];out[j*SIZE+i]=p+(g[a*nx+d]-p)*e+((q+(g[b*nx+d]-q)*e)-(p+(g[a*nx+d]-p)*e))*f}}
 return out;
}
const add=(...list)=>{const out=new Float32Array(SIZE*SIZE);for(const [n,k] of list)for(let i=0;i<out.length;i++)out[i]+=(n[i]-.5)*k;return out};
const ramp=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};

/** Height and tone of a material become relief. `mask` is rust for steel and wet dirt for the others. */
function layer(data,index,height,tones,mask,steep){
 const at=index*SIZE*SIZE*4;
 for(let j=0;j<SIZE;j++)for(let i=0;i<SIZE;i++){
  const k=j*SIZE+i,l=j*SIZE+(i+SIZE-1)%SIZE,r=j*SIZE+(i+1)%SIZE,u=((j+SIZE-1)%SIZE)*SIZE+i,d=((j+1)%SIZE)*SIZE+i;
  const x=(height[l]-height[r])*steep,y=(height[u]-height[d])*steep,n=1/Math.sqrt(1+x*x+y*y);
  data[at+k*4]=Math.max(0,Math.min(255,127.5+127.5*tones[k]));data[at+k*4+1]=127.5+127.5*x*n;data[at+k*4+2]=127.5+127.5*y*n;data[at+k*4+3]=mask?Math.max(0,Math.min(255,mask[k]*255)):0;
 }
}
function paint(){
 const data=new Uint8Array(SIZE*SIZE*4*TILE.length),N=SIZE*SIZE,each=f=>{const o=new Float32Array(N);for(let j=0;j<SIZE;j++)for(let i=0;i<SIZE;i++)o[j*SIZE+i]=f(j*SIZE+i,i,j);return o};
 const fine=noise(11,256),mid=noise(12,64),broad=noise(13,9),wide=noise(14,4),speck=noise(15,170);
 layer(data,PLAIN,fine,add([broad,.5],[wide,.4]),null,0);
 // Boards: fibres along the length, darker late wood in slow waves, knots and drying cracks.
 const fibre=noise(21,230,5),strand=noise(22,90,3),wave=noise(23,5,2),band=noise(24,24,2);
 const knots=[[.22,.31,.028],[.71,.12,.02],[.55,.68,.032],[.13,.82,.018],[.86,.55,.024]];
 const near=(i,j)=>{let k=0;for(const [x,y,r] of knots){const u=Math.abs(i/SIZE-x),v=Math.abs(j/SIZE-y),d=Math.hypot(Math.min(u,1-u),Math.min(v,1-v)*3.4)/r;k=Math.max(k,1-ramp(.55,1.1,d))}return k};
 const crack=(seed,n,width)=>{const lines=[];let s=seed;const r=()=>(s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296;for(let i=0;i<n;i++)lines.push([r(),r(),.05+r()*.22,(.4+r())*width,r()*6]);
  return (i,j)=>{let k=0;const x=i/SIZE,y=j/SIZE;for(const [a,b,l,w,p] of lines){let v=Math.abs(y-b);v=Math.min(v,1-v);if(v>l)continue;let u=Math.abs(x-a-.006*Math.sin(y*31+p));u=Math.min(u,1-u);const t=w*(1-v/l);if(u<t*1.7)k=Math.max(k,1-ramp(t*.5,t*1.7,u))}return k}};
 const split=crack(77,9,.0035),knot=each((k,i,j)=>near(i,j)),slit=each((k,i,j)=>split(i,j));
 const ringed=each((k,i)=>Math.sin((i/SIZE*13+wave[k]*2.6)*6.283));
 let h=add([fibre,.5],[strand,.5]);for(let k=0;k<N;k++)h[k]+=ringed[k]*.09-slit[k]*.9-knot[k]*.12;
 layer(data,BOARD,h,each(k=>(fibre[k]-.5)*.5+(strand[k]-.5)*.5+ringed[k]*.13+(broad[k]-.5)*.45-knot[k]*.55-slit[k]*.9),slit,2.6);
 // Poles and logs: the same, grey and split much deeper.
 const deep=crack(191,26,.0062),rent=each((k,i,j)=>deep(i,j));
 h=add([fibre,.6],[strand,.7],[band,.4]);for(let k=0;k<N;k++)h[k]-=rent[k]*1.5;
 layer(data,LOG,h,each(k=>(fibre[k]-.5)*.55+(strand[k]-.5)*.7+(broad[k]-.5)*.5+(wide[k]-.5)*.3-rent[k]*.95),rent,3.1);
 // Zinc: flat crystals of different greys, white bloom and a few runs of dirt.
 const seeds=[];{let s=5;const r=()=>(s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296;for(let j=0;j<26;j++)for(let i=0;i<26;i++)seeds.push([(i+r())/26,(j+r())/26,r()])}
 const crystal=each((k,i,j)=>{const x=i/SIZE,y=j/SIZE,a=Math.floor(x*26),b=Math.floor(y*26);let best=9,v=0;
  for(let q=-1;q<=1;q++)for(let p=-1;p<=1;p++){const c=seeds[((b+q+26)%26)*26+(a+p+26)%26];let u=Math.abs(c[0]-x),w=Math.abs(c[1]-y);u=Math.min(u,1-u);w=Math.min(w,1-w);const d=u*u+w*w;if(d<best){best=d;v=c[2]}}return v});
 const drip=noise(31,40,3);
 layer(data,ZINC,add([crystal,.5],[fine,.2]),each(k=>(crystal[k]-.5)*.55+(broad[k]-.5)*.6+(drip[k]-.5)*.4-(speck[k]>.93?.25:0)),each(k=>ramp(.80,.96,mid[k]*.45+broad[k]*.55)*.55),1.2);
 // Paint on steel: nearly smooth, chipped at some spots down to brown rust that runs a little.
 const chip=each(k=>ramp(.74,.80,mid[k]*.5+broad[k]*.36+fine[k]*.2)),run=noise(32,64,4);
 layer(data,PAINT,each(k=>fine[k]*.25-chip[k]*.8),each(k=>(broad[k]-.5)*.5+(wide[k]-.5)*.3+(run[k]-.5)*.22),chip,2);
 // Concrete: pores, stains, the grain of sand.
 const pore=each(k=>ramp(.80,.92,speck[k]*.7+mid[k]*.3)),stain=noise(41,16);
 h=add([fine,.6],[mid,.4]);for(let k=0;k<N;k++)h[k]-=pore[k]*1.1;
 layer(data,CONCRETE,h,each(k=>(fine[k]-.5)*.38+(mid[k]-.5)*.3+(stain[k]-.5)*.5+(broad[k]-.5)*.6-pore[k]*.5),pore,2.4);
 // Silicate brick in a running bond: four to a metre and twelve courses.
 const joint=(i,j)=>{const y=j/SIZE*12,row=Math.floor(y),x=(i/SIZE*4+(row%2)*.5)%4,u=x-Math.floor(x),v=y-row;return [Math.max(1-ramp(.012,.03,Math.min(u,1-u)),1-ramp(.045,.10,Math.min(v,1-v))),(Math.floor(x)*7+row*13)%17/17]};
 const gap=each((k,i,j)=>joint(i,j)[0]),brick=each((k,i,j)=>joint(i,j)[1]);
 layer(data,BRICK,each(k=>-gap[k]*1.1+fine[k]*.35),each(k=>(brick[k]-.5)*.30+(fine[k]-.5)*.3+(broad[k]-.5)*.4-gap[k]*.42),gap,2.4);
 // The sawn end of a log, with its rings and star shaped cracks. The middle of the tile is the pith.
 const ends=(k,i,j)=>{const x=i/SIZE-.5,y=j/SIZE-.5;return [Math.hypot(x,y),Math.atan2(y,x)]};
 layer(data,CUT,each((k,i,j)=>{const [r,a]=ends(k,i,j);return Math.sin(r*150+mid[k]*3)*.2-(Math.abs(Math.sin(a*2.5+r*2))<.05/(r*4+.2)?.8:0)}),
  each((k,i,j)=>{const [r,a]=ends(k,i,j);return Math.sin(r*150+mid[k]*3)*.16+(broad[k]-.5)*.4+(fine[k]-.5)*.3-(Math.abs(Math.sin(a*2.5+r*2))<.05/(r*4+.2)?.6:0)-ramp(.02,.0,r)*.4}),null,1.4);
 // Stretched plastic film: long folds.
 const fold=noise(51,26,4),pull=noise(52,7,5);
 layer(data,FILM,add([fold,.9],[pull,1]),each(k=>(broad[k]-.5)*.6+(fold[k]-.5)*.35),null,5);
 const texture=new T.DataArrayTexture(data,SIZE,SIZE,TILE.length);
 texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter;
 texture.generateMipmaps=true;texture.anisotropy=8;texture.needsUpdate=true;
 return texture;
}
let texture;
const list=LOOK.map(l=>`vec4(${l.map(v=>v.toFixed(3)).join(',')})`).join(',');
// What the years do to it: `up` is the height above the ground in metres. Splashed soil and damp at the foot, rust where
// steel meets the ground, paint bleached by the sun, grey wood, dark runs and algae on concrete. One more look at the texture.
const ageing=`{
    float up=vFoot,old=texture(streetGrain,vec3(vGrain.xy*vec2(.41,.13)+.27,${CONCRETE}.)).r,skyward=max(0.,dot(normal,viewMatrix[1].xyz));
    float splash=smoothstep(.42,.0,up+(.5-old)*.7+(.5-grainy.r)*.16),damp=smoothstep(.10,.0,up+(.5-old)*.12);
    float grey=dot(diffuseColor.rgb,vec3(.3,.59,.11));
    if(stuff==${PAINT}){
     float bare=smoothstep(.17,.02,up+(.5-old)*.42+(.5-grainy.r)*.30);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(grey*1.25+.045),clamp(.14+.5*(old-.38)+.22*skyward,0.,.5));
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.135,.058,.026)*(.5+grainy.r*1.2),bare*${winter?'.6':'.85'});rusty=max(rusty,bare);
    }else if(stuff==${ZINC}){
     float bare=smoothstep(.09,.0,up+(.5-old)*.30+(.5-grainy.r)*.12);
     diffuseColor.rgb*=.90+.24*old;
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.085,.042)*(.5+grainy.r),bare*.6);rusty=max(rusty,bare);
    }else if(stuff==${CONCRETE}){
     diffuseColor.rgb*=1.-.34*smoothstep(.56,.38,old)*(1.-skyward);
     diffuseColor.rgb=mix(diffuseColor.rgb,grey*vec3(.62,.74,.40),.55*smoothstep(.9,.05,up+(old-.5)*1.4));
    }else if(stuff==${BOARD}||stuff==${LOG}||stuff==${CUT}){
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.15*grey+.06)*vec3(1.,.97,.92),clamp(.16+.6*(old-.4)+.30*skyward,0.,.55));
     diffuseColor.rgb*=1.-.35*damp;
    }
    if(stuff!=${PLAIN}){
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.150,.124,.088)*(.55+.9*grainy.r),splash*.62);
     diffuseColor.rgb*=1.-.38*damp;rusty=max(rusty,splash*.8);
    }
   }`;
/**
 * Gives a Lambert material with a `grain` attribute its relief, tone and shine. Leaves it alone below ultra. The height above
 * the ground comes from the attribute `foot`, but for instances it is their own height, and other shapes do not have any.
 */
export function weathered(material,key='street'){
 if(!ultra||typeof document==='undefined')return material;
 material.customProgramCacheKey=()=>'weathered-'+key;
 material.onBeforeCompile=s=>{
  s.uniforms.streetGrain={value:texture??=paint()};
  s.vertexShader=`${key==='kit'?'':'attribute float foot;'}attribute vec3 grain;varying vec3 vGrain;varying float vFoot;\n`+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   vFoot=${key==='kit'?'9.':'foot'};
   vGrain=grain;
   #ifdef USE_INSTANCING
    vFoot=position.y*length(instanceMatrix[1].xyz);
    vGrain.xy+=fract(instanceMatrix[3].xz*.37)*(grain.z>5.5&&grain.z<7.5?0.:1.);
   #endif`);
  s.fragmentShader=s.fragmentShader.replace('#include <clipping_planes_pars_fragment>',`#include <clipping_planes_pars_fragment>
   varying vec3 vGrain;varying float vFoot;uniform sampler2DArray streetGrain;
   const vec4 STREET[${LOOK.length}]=vec4[${LOOK.length}](${list});`+townAir)
  .replace('#include <color_fragment>',`#include <color_fragment>
   int stuff=int(vGrain.z+.5);vec4 finish=STREET[stuff],grainy=texture(streetGrain,vec3(vGrain.xy,floor(vGrain.z+.5)));
   diffuseColor.rgb*=1.+(grainy.r*2.-1.)*finish.y;
   float rusty=0.;
   if(stuff==${PAINT}||stuff==${ZINC}){rusty=grainy.a;diffuseColor.rgb=mix(diffuseColor.rgb,stuff==${PAINT}?vec3(.15,.062,.026)*(.6+grainy.r):vec3(.42,.42,.40),rusty*${winter?'.7':'.8'});}`)
  .replace('#include <normal_fragment_maps>',`{
    vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);vec2 gx=dFdx(vGrain.xy),gy=dFdy(vGrain.xy);
    vec3 a=cross(py,normal),b=cross(normal,px),t=a*gx.x+b*gy.x,u=a*gx.y+b*gy.y;
    float big=max(dot(t,t),dot(u,u)),k=big>0.?finish.x*inversesqrt(big):0.;
    vec2 slope=grainy.gb*2.-1.;
    normal=normalize(normal+(t*slope.x+u*slope.y)*k);
   }
   ${ageing}
   #include <normal_fragment_maps>`)
  .replace('#include <opaque_fragment>',`{
    vec3 eye=normalize(-vViewPosition*mat3(viewMatrix)),face=inverseTransformDirection(normal,viewMatrix),mirror=reflect(eye,face);
    float rim=pow(1.-clamp(-dot(eye,face),0.,1.),5.),share=(finish.z+(finish.z>.03?.34:.05)*rim)*(1.-.85*rusty)*nightState[0].w;
    float lit=smoothstep(.02,.3,dot(reflectedLight.directDiffuse,vec3(.33))/max(.015,dot(diffuseColor.rgb,vec3(.33))))*(1.-nightState[0].x);
    if(share>.012)outgoingLight=mix(outgoingLight,townSky(mirror,finish.w)*(.5+.5*lit),share);
    #if NUM_DIR_LIGHTS > 0
     float sun=max(0.,dot(mirror,inverseTransformDirection(directionalLights[0].direction,viewMatrix)));
     outgoingLight+=directionalLights[0].color*lit*(1.-rusty)*finish.z*pow(sun,mix(140.,10.,finish.w))*1.1;
    #endif
   }
   #include <opaque_fragment>`);
 };
 return material;
}
/** Window glass of shelters and booths: nearly clear straight on, a mirror of the sky from the side. */
export function clearPane(material){
 if(!ultra||typeof document==='undefined')return material;
 material.customProgramCacheKey=()=>'clear pane';
 material.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <clipping_planes_pars_fragment>','#include <clipping_planes_pars_fragment>\n'+townAir)
   .replace('#include <opaque_fragment>',`{
    vec3 eye=normalize(-vViewPosition*mat3(viewMatrix)),face=inverseTransformDirection(normal,viewMatrix),mirror=reflect(eye,face);
    float rim=pow(1.-abs(dot(eye,face)),4.),share=.07+.75*rim;
    vec3 tint=vec3(.05,.065,.06)*nightState[0].w;
    diffuseColor.a=mix(.13,1.,share);
    outgoingLight=mix(tint,townSky(mirror,0.),share/diffuseColor.a*.92);
    #if NUM_DIR_LIGHTS > 0
     outgoingLight+=directionalLights[0].color*pow(max(0.,dot(mirror,inverseTransformDirection(directionalLights[0].direction,viewMatrix))),700.)*(1.-nightState[0].x);
    #endif
   }
   #include <opaque_fragment>`);
 };
 return material;
}
/** Geometry kept with its grain only where the material asks for it. */
export const grained=ultra;
