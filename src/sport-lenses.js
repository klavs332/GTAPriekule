// Materials of the three imported sports cars: paint, trim, and lamps with their bowls, bulbs and ribs behind the glass.
import * as T from 'three';
import {enamel} from './car.js';
import {finish} from './car-finish.js';
import {lit} from './bora.js';

const noSnow=m=>{m.defines={...m.defines,NO_SNOW:1};return m};
/** GLSL: `q`, the point `far` metres behind the glass that the eye looks at through it. After deep() in e36.js. */
const deep=far=>`
 vec3 A=dFdx(vViewPosition),B=dFdy(vViewPosition),N=cross(A,B),P=dFdx(carPoint),Q=dFdy(carPoint),M=cross(P,Q),V=normalize(vViewPosition);
 float AA=dot(A,A),BB=dot(B,B),AB=dot(A,B),NN=max(dot(N,N),1e-24),VA=dot(V,A),VB=dot(V,B);
 vec3 way=(P*(VA*BB-VB*AB)+Q*(VB*AA-VA*AB)-M*dot(V,N))/NN;
 vec3 q=carPoint+way*min(${far}/max(abs(way.z),.45),.09);`;
const light=`
 float beam=smoothstep(.12,.98,boraLights.y),brake=smoothstep(.35,1.,boraLights.x),day=clamp(irradiance.g*.53,.034,1.);
 float px=abs(carPoint.x),py=carPoint.y,aa=max(fwidth(px)+fwidth(py),.0006);`;
// Every lamp in metres: distance from the centre line, height, half width and half height.
const LAMPS={
 gc8:{bowls:[[.424,.618,.050],[.553,.618,.054],[.672,.430,.034]],turn:[[.685,.62,.055,.055]],
  // Reversing light above and indicator below at the inner end, two red chambers outside them.
  tail:[[.565,.740,.055,.055],[.695,.740,.055,.055]],clear:'step(px,.478)*step(.742,py)*step(py,.9)',amber:'step(px,.478)*step(py,.742)',joints:['py<.9?px-.478:1.','px<.478&&py<.9?py-.742:1.','px-.632'],grille:[-1.90,.25,.70,.9]},
 gsx:{bowls:[[.425,.598,.036],[.548,.602,.040]],turn:[[.695,.775,.05,.04]],
  tail:[[.440,.795,.050,.050],[.560,.795,.050,.050]],clear:'step(px,.372)*step(.795,py)',amber:'0.',joints:['px-.372','px<.372?py-.795:1.','px-.500'],grille:[-1.75,.25,.50,.74]},
 c5:{bowls:[[.688,.400,.026]],turn:[[.785,.405,.03,.02]],
  tail:[[.400,.758,.052,.036],[.640,.758,.052,.036]],clear:'0.',amber:'0.',joints:[],grille:[-1.80,.24,.50,.74]}
};
/** One round reflector: it mirrors the street upside down, with a bulb behind a small bright cap. */
const bowl=([x,y,r])=>`{
 vec2 d=vec2(abs(q.x)-${x.toFixed(4)},q.y-${y.toFixed(4)})/${r.toFixed(4)};float l=length(d);
 vec3 c=incident(normalize(face_+1.35*(side_*d.x*sign(carPoint.x)-vec3(0.,1.,0.)*d.y)),1.5);
 c=vec3(dot(c,vec3(.3,.6,.1)))*vec3(.94,1.,1.05)*(.62+.5*l)+.035*day;
 c*=1.-.72*exp(-pow((l-.36)*11.,2.));
 c=mix(c,vec3(.44,.46,.48)*day,1.-smoothstep(.20,.25,l));
 c+=vec3(.42,.44,.46)*day*exp(-pow((l-.97)*20.,2.));
 c+=vec3(1.,.93,.78)*beam*(.30+2.6*exp(-l*l*4.));
 inside=mix(inside,c,1.-smoothstep(1.,1.+aa/${r.toFixed(4)}+.03,l));}`;
const front=({bowls})=>light+deep('.040')+`
 vec3 face_=inverseTransformDirection(normal,viewMatrix),side_=normalize(cross(vec3(0.,1.,0.),face_)+vec3(1e-5));
 vec3 inside=incident(face_,4.)*.10+vec3(.030,.032,.035)*day+vec3(.9,.84,.7)*beam*.12;
 ${bowls.map(bowl).join('')}
 outgoingLight=outgoingLight*.55+inside;`;
const glow=list=>list.map(([x,y,w,h])=>`exp(-dot(vec2((abs(q.x)-${x.toFixed(4)})/${w.toFixed(4)},(q.y-${y.toFixed(4)})/${h.toFixed(4)}),vec2((abs(q.x)-${x.toFixed(4)})/${w.toFixed(4)},(q.y-${y.toFixed(4)})/${h.toFixed(4)})))`).join('+');
const ribs='float ribs=cos(py*760.)*cos(px*430.)*(1.-smoothstep(.0014,.0045,fwidth(py)+fwidth(px)));';
const turn=({turn:list})=>light+deep('.045')+ribs+`
 float bulb=${glow(list)};
 outgoingLight=outgoingLight*.40+(vec3(.60,.185,.006)*(.62+.75*bulb)*(1.+.22*ribs)+vec3(.42,.24,.07)*pow(bulb,8.))*day+vec3(1.,.40,.03)*beam*.05;`;
const rear=({tail,clear,amber,joints},id)=>light+deep('.050')+ribs+`
 float bulb=${glow(tail)},hot=pow(clamp(bulb,0.,1.),9.),white=${clear},orange=${amber},line=1.;
 ${joints.map(j=>`line=min(line,smoothstep(.0014,.0014+aa,abs(${j})));`).join('')}
 ${id==='c5'?`vec2 o=vec2((abs(px-.520)-.120)/.100,(py-.758)/.070);float e=length(o);
 if(py<.84)line=.22+.78*(1.-smoothstep(.86,.97,e))+.30*exp(-pow((e-.72)*16.,2.));`:''}
 vec3 red=(vec3(.40,.004,.008)*(.34+.95*bulb)*(1.+.20*ribs)+vec3(.32,.06,.05)*hot)*day;
 red+=vec3(1.,.014,.002)*(beam*.24*(.35+1.1*bulb)+brake*(.36+1.9*bulb));
 vec3 back=vec3(.23,.235,.235)*day*(.72+.20*ribs)+vec3(1.,.95,.84)*boraLights.z*1.5;
 vec3 lens=mix(mix(red,vec3(.62,.215,.012)*day*(.8+.2*ribs),orange),back,white);
 outgoingLight=outgoingLight*.5+lens*mix(.16,1.,line);`;
/** `lights` is brake, beam and reverse. `mats` are the materials cars.js made, some of them are replaced for this car. */
export function sportsMaterials(id,lights,mats){
 const std=(c,shine,spec)=>noSnow(enamel(c,shine,spec)),own=LAMPS[id],[nose,low,high,half]=own.grille;
 const name=(role,m,code)=>lit(m,role,lights,code,'sport-'+id);
 mats.paint.defines.GOLF_METALLIC=1;
 // The inside of the shell is lined, not painted: roof, pillars and doors seen through the windows.
 name('paint',mats.paint,'if(!gl_FrontFacing)outgoingLight=vec3(.012,.0125,.014)*clamp(irradiance.g*.6,.03,1.);');
 const pane=(role,c,shine,opacity)=>{
  const p=noSnow(new T.MeshPhongMaterial({color:c,shininess:shine,side:role==='glass'?T.FrontSide:T.DoubleSide,forceSinglePass:true,opacity,transparent:true,depthWrite:false}));
  p.name=role;return finish(p,role);
 };
 // A honeycomb of wire in the openings of the nose, dark behind it. The floor and the skirts are in the shade.
 const black=name('black',finish(std(0x141517,24,0x242424),'plastic'),`
   outgoingLight*=mix(.22,1.,smoothstep(.17,.29,carPoint.y));
   ${id==='gsx'?`// The side marker in the bumper is of the same piece as the trim.
   if(abs(carPoint.x)>.76&&carPoint.z<-1.62&&carPoint.y>.44&&carPoint.y<.54)outgoingLight=outgoingLight*.6+vec3(.55,.17,.006)*clamp(irradiance.g*.53,.034,1.)*(.8+.2*cos(carPoint.z*700.));`:''}
   if(carPoint.z<${nose.toFixed(3)}&&carPoint.y>${low.toFixed(3)}&&carPoint.y<${high.toFixed(3)}&&abs(carPoint.x)<${half.toFixed(3)}){
    vec2 h=carPoint.xy*vec2(62.,72.);vec2 a=abs(fract(h)-.5),b=abs(fract(h+.5)-.5);
    float cell=min(max(a.x*1.2,a.y*.75+a.x*.6),max(b.x*1.2,b.y*.75+b.x*.6)),far=smoothstep(.10,.45,max(fwidth(h.x),fwidth(h.y)));
    float wire=mix(smoothstep(.20,.26,cell),.35,far),day=clamp(irradiance.g*.53,.034,1.);
    outgoingLight=outgoingLight*(.16+.84*wire)+vec3(.030,.031,.033)*day*wire;
   }`);
 return {
  glass:pane('glass',0x0a0f14,305,.78),clear:pane('clear',0x9aa1a8,260,.12),
  lamp:name('lamp',finish(std(0x0c0e10,210,0x8999a7),'tail'),front(own)),
  tail:name('tail',finish(std(0x2a0709,170,0x6a6a6a),'tail'),rear(own,id)),
  amber:name('amber',finish(std(0x3a1602,160,0x6a6a6a),'tail'),turn(own)),
  black,
  chrome:id==='gc8'?black:finish(std(0xb9bfc4,190,0x838383),'alloy'),trim:finish(std(0x121315,8,0x101010),'matte'),pipe:finish(std(0xa4a7ab,150,0x8a8a8a),'alloy'),floor:mats.floor
 };
}
/** What is done to a panel of the model before it is hung on the car. */
export function fitter(id,lod,drop){
 return function* fit(p,g){
  if(p.role==='paint'||p.role==='glass')yield*polish(g,p,lod);
  if(p.role==='glass'){
   // Panes have an inner face too. Seen through the windscreen, the ones at the back would cover its reflections in patches.
   const a=g.attributes.position,ix=g.index.array,keep=[],v=[new T.Vector3(),new T.Vector3(),new T.Vector3()],face=new T.Triangle(...v),out=new T.Vector3();
   for(let i=0;i<ix.length;i+=3){
    v.forEach((q,k)=>q.fromBufferAttribute(a,ix[i+k]));face.getNormal(out);
    if(out.x*v[0].x+out.y*(v[0].y-.6)+out.z*(v[0].z-.2)>0)keep.push(ix[i],ix[i+1],ix[i+2]);
   }
   g.setIndex(keep);yield;
  }
  if(p.role==='black'||p.role==='chrome'){
   const a=g.attributes.position,ix=g.index.array,keep=[];
   for(let i=0;i<ix.length;i+=3){
    let x=0,y=0,z=0,top=-1;
    for(let k=0;k<3;k++){const v=ix[i+k];x+=a.getX(v)/3;y+=a.getY(v)/3;z+=a.getZ(v)/3;top=Math.max(top,a.getY(v))}
    if(!drop(x,y,z,top,p.role))keep.push(ix[i],ix[i+1],ix[i+2]);
   }
   g.setIndex(keep);yield;
  }
  return g;
 };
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
