// Hedges as they are cut in the gardens here: an uneven body of foliage, dark inside and bare at
// the foot, and around the car the tips of its branches, thousands of small leafy cards. The body
// is one mesh for each part of the town. The tips are instances of one patch that the shader lays
// over the sides and the top of each piece of a hedge, about three square metres at a time.
import * as T from 'three';
import {H} from './height.js';
import {foliage,WALL,HORNBEAM,SPRUCE,LILAC,STEMS,TIPS} from './foliage.js';
import {part,light as coarse} from './device.js';
const {pick,light}=part('krumi');
import {festive} from './season.js';
import {gusts,windTime,blow} from './wind.js';
export {HORNBEAM,SPRUCE,LILAC};

const AREA=3.2,REACH=pick(24,34,52,86),NEAR=pick(0,14,20,30),CARDS=pick(14,30,84,150),SHARE=.36,MOVED=6,STRIDE=22;
const hash=n=>{let r=Math.imul(n,374761393)^0x5bd1e995;r=Math.imul(r^r>>>13,1274126177);return ((r^r>>>16)>>>0)/4294967296};
/** Smooth noise between -1 and 1 along a line. */
const wave=(u,seed)=>{const i=Math.floor(u),t=u-i,s=t*t*(3-2*t);return (hash(i+seed*977)*(1-s)+hash(i+1+seed*977)*s)*2-1};

// The outline across a hedge, from one foot over the top to the other: share of the height above the
// foot, metres of the shoulder below it, share of the half width, and how light it is there.
const outline=[[0,0,-.80,.34],[.30,0,-1,.62],[.68,0,-.97,.90],[1,1,-.86,1.04],[1,0,-.46,1.12],[1,0,.46,1.12],[1,1,.86,1.04],[.68,0,.97,.90],[.30,0,1,.62],[0,0,.80,.34]];
const across=outline.map((p,i)=>{ // the way out of the hedge at each point: up and to the side
 const a=outline[Math.max(0,i-1)],b=outline[Math.min(outline.length-1,i+1)],y=q=>q[0]*1.1-q[1]*.23,u=(b[2]-a[2])*.45,v=y(b)-y(a),l=Math.hypot(u,v)||1;
 return [u/l,-v/l];
});
const shoulder=(h,foot)=>Math.min(.23,(h-foot)*.28);

/** One patch of tips in the units of a piece: how far along, where on the outline, and each corner of the card. */
function patch(cards){
 const anchor=[],bit=[],face=[],index=[],faces=outline.length-1,lengths=[];
 for(let i=0;i<faces;i++){const [a,,b]=outline[i],[c,,d]=outline[i+1];lengths.push(Math.hypot((c-a)*1.15,(d-b)*.5)+(i===4?.18:0))}
 const total=lengths.reduce((a,b)=>a+b);
 for(let i=0;i<cards;i++){
  // Keep the first shoots identical when switching to the smaller patch.
  const own=(i+.5)/CARDS;
  let q=hash(i*3+1)*total,k=0;while(k<faces-1&&q>lengths[k])q-=lengths[k++];
  const s=Math.min(1,q/lengths[k]),mix=(a,b)=>a+(b-a)*s,A=outline[k],B=outline[k+1],n=anchor.length/4,t=hash(i*3+2),spin=hash(i*3+3);
  const u=mix(across[k][0],across[k+1][0]),v=mix(across[k][1],across[k+1][1]);
  for(const [x,y] of [[-1,0],[1,0],[1,1],[-1,1]]){
   anchor.push(t,mix(A[0],B[0]),mix(A[1],B[1]),mix(A[2],B[2]));bit.push(x,y,own,spin);face.push(u,v,mix(A[3],B[3]));
  }
  index.push(n,n+1,n+2,n,n+2,n+3);
 }
 const g=new T.InstancedBufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(anchor.length/4*3),3)); // three.js wants to see one
 for(const [name,list,size] of [['anchor',anchor,4],['bit',bit,4],['face',face,3]])g.setAttribute(name,new T.Float32BufferAttribute(list,size));
 g.setIndex(index);return g;
}

// A shoot's soft highlights follow the sun. Transmission is strongest at the young tips.
const THROUGH=festive||light?'':`
 #if NUM_DIR_LIGHTS > 0
 {
  vec3 sun=directionalLights[0].direction;
  float against=max(0.,-dot(geometryViewDir,sun));
  float edge=against*against*leafy;
  reflectedLight.directDiffuse*=1.+vec3(1.05,1.15,.45)*edge;
  reflectedLight.indirectDiffuse+=directionalLights[0].color*RECIPROCAL_PI*diffuseColor.rgb*vec3(.85,.96,.29)*(.08*leafy+.42*edge);
  vec3 halfway=normalize(sun+geometryViewDir+vec3(.0001));
  float shine=pow(max(0.,dot(normal,halfway)),18.)*leafy;
  reflectedLight.directDiffuse+=reflectedLight.directDiffuse.g*vec3(.16,.18,.21)*shine;
 }
 #endif`;
function material(picture,time,middle,tips){
 const m=new T.MeshLambertMaterial({vertexColors:!tips,side:T.DoubleSide,alphaTest:tips?.42:0});
 // The edges are soft where the picture has several samples. What is written there must not make the page show through.
 if(tips&&!coarse)Object.assign(m,{alphaToCoverage:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.ZeroFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor});
 m.customProgramCacheKey=()=>'hedge'+tips;
 m.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{foliage:picture,time,middle});
  shader.vertexShader=(tips?`
   attribute vec4 anchor,bit,m0,m1,m2,m3,tint;attribute vec3 face;attribute vec2 look;
   uniform float time;uniform vec2 middle;varying vec3 tone;varying float leafy;`+gusts:'attribute vec3 leaf;')+'varying vec3 leafUv;\n'+shader.vertexShader;
  shader.fragmentShader='uniform highp sampler2DArray foliage;varying vec3 leafUv;\n'+(tips?'varying vec3 tone;varying float leafy;\n':'')+shader.fragmentShader;
  if(tips)shader.vertexShader=shader.vertexShader.replace('#include <beginnormal_vertex>',`
   vec3 up=m2.xyz,side=m3.xyz,along=normalize(m1.xyz);
   float t=fract(anchor.x+look.y)*1.10-.05,high=mix(m0.w,m1.w,t),wide=mix(m2.w,m3.w,t),foot=tint.w,wild=fract(look.x);
   // Untrimmed shrubs have wider shoulders and a rounded crown, as in section().
   wide*=1.+wild*(.10-.34*anchor.y*anchor.y);
   vec3 spot=m0.xyz+m1.xyz*t+up*(mix(foot,high,anchor.y)-min(.23,(high-foot)*.28)*anchor.z)+side*(wide*anchor.w);
   float own=fract(bit.z*61.7+look.y*7.3),away=distance(middle,spot.xz);
   // Further off there are fewer and larger ones. Each shrinks into the body before it goes.
   float thin=${NEAR?`smoothstep(${(NEAR*.35).toFixed(1)},${(NEAR*.97).toFixed(1)},away)`:'0.'},share=mix(1.,${SHARE},thin);
   float size=mix(.25,.44,wild)*(.78+.5*own)*mix(1.,1.38,thin)*(1.-smoothstep(share*.82,share,bit.z))*(1.-smoothstep(${(REACH*.7).toFixed(1)},${(REACH*.97).toFixed(1)},away));
   vec3 outward=normalize(up*face.x+side*face.y);
   float spin=6.2832*fract(bit.w+look.y*.61);
   vec3 way=normalize(outward*mix(.39,.65,wild)+up*mix(.42,.58,wild)+along*sin(spin)*.85+side*cos(spin)*.38);
   vec3 flat_=normalize(cross(way,outward)+along*.001);
   // Some shoots have grown out since the last cut. Others sag at the foot.
   float longTip=smoothstep(.86,1.,own);
   size*=1.+longTip*(.24+.38*wild);
   float gust=.2+1.1*gusts(spot.xz,time);
   vec3 place=spot+flat_*(bit.x*(.52-.07*bit.y)*size)+way*((bit.y-mix(.35,.25,wild))*size);
   place+=size*bit.y*(flat_*.16*cos(spin*3.)+outward*bit.x*.14*sin(spin*2.)-up*.38*(1.-smoothstep(.0,.32,anchor.y)));
   place+=vec3(.8,.12,.6)*(size*bit.y*gust*(.03+.07*sin(time*2.2+dot(spot,vec3(1.7,2.3,1.1))+own*6.)));
   if(size<.012)place=vec3(0.,-1e4,0.);
   leafUv=vec3((own>.5?bit.x:-bit.x)*.49+.5,1.-bit.y*.985-.005,floor(look.x)+${TIPS}.);
   // Dark where they leave the hedge, and in its lower half.
   tone=tint.rgb*face.z*mix(.38,1.42,bit.y)*(.71+.54*fract(own*7.7));
   ${festive?'':'tone*=mix(vec3(.81,.94,1.04),vec3(1.25,1.08,.77),own);'}
   leafy=bit.y*.8;
   vec3 objectNormal=normalize(outward*.68+up*.28+way*.48+flat_*bit.x*.51);`)
   .replace('#include <begin_vertex>','vec3 transformed=place;');
  else shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nleafUv=leaf;');
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',tips?`
    vec4 leaves=texture(foliage,leafUv);
    diffuseColor.rgb=leaves.rgb*tone;
    diffuseColor.a=min(1.,leaves.a*(1.+min(.41,.026*vViewPosition.z)));`:`
    vec4 wall=texture(foliage,leafUv);
    // A second, turned and larger copy takes over in patches and hides the repeat.
    vec2 other=mat2(.66,.34,-.34,.66)*leafUv.xy;
    if(leafUv.z<2.5)wall=mix(wall,texture(foliage,vec3(other,leafUv.z)),smoothstep(-.25,.25,sin(leafUv.x*1.7+sin(leafUv.y*2.3+1.))+sin(leafUv.y*1.9-leafUv.x*.6)));
    else if(wall.a<.42)discard;
    diffuseColor.rgb*=wall.rgb;`)
   .replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
    normal=normalize(vNormal);
    ${light||festive?'':`// Lighter, warmer leaves turn towards the sky and out of the cluster.
    vec3 pigment=${tips?'leaves':'wall'}.rgb;
    vec3 vertical=viewMatrix[1].xyz;
    float tilt=clamp((pigment.g-.095)*2.5,-.22,.42);
    float yaw=clamp((pigment.r-.62*pigment.g)*7.,-.37,.37);
    normal=normalize(normal+vertical*tilt+cross(normal,vertical)*yaw);`}`)
   .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n'+(tips?THROUGH:''));
 };
 return m;
}

// Garden fences and apartment courtyards use exactly the same seven pictures.
const atlases=new WeakMap();
/**
 * All hedges of the town. `bay` adds the part between two posts and returns the function that
 * moves it when a car runs into it; `finish` puts the meshes into the scene and returns their update(x,z).
 */
export function hedges(scene){
 const picture={value:null},time=windTime,middle={value:new T.Vector2()},bodies=new Map(),pieces=[],tint=new T.Color();
 let dirty=false;
 function body(X,Z){
  const key=Math.floor(X/240)*512+Math.floor(Z/240);
  if(!bodies.has(key))bodies.set(key,{xyz:[],normal:[],rgb:[],leaf:[],index:[],geo:null});
  return bodies.get(key);
 }
 /**
  * `pt(s,v)` is a place `s` metres along the hedge and `v` to its side. The bay goes from `from` to `to`.
  * `first` and `last` tell whether the hedge ends there. `wild` is 0 for a clipped one, up to 1 where nobody cuts it.
  */
 function bay({X,Z,pt,from,to,height,width,foot=0,kind=HORNBEAM,colour=0xffffff,wild=0,seed=0,first=false,last=false}){
  const b=body(X,Z),start=b.xyz.length,mine=[],length=Math.abs(to-from),sign=Math.sign(to-from),gap=foot?0:Math.min(.13,height*.11);
  const n=Math.max(1,Math.round(length*(2*(height-foot)+1.6*width)/AREA*pick(.45,.45,1,1)));
  tint.setHex(colour);
  const ground=s=>H(...pt(s));
  /** Height and half width of the hedge at a place along it. The same for both bays that meet there. */
  const shape=s=>[height*(1+wild*(.13*wave(s*.42,seed+3)+.07*wave(s*1.3,seed+5)))+(.030+.02*wild)*wave(s*.9,seed)+.016*wave(s*2.7,seed+1)-(last&&Math.abs(s-to)<.01||first&&Math.abs(s-from)<.01?.05:0),
   width*(1+wild*.16*wave(s*.7,seed+7)+.06*wave(s*1.6,seed+9))-(last&&Math.abs(s-to)<.01||first&&Math.abs(s-from)<.01?width*.10:0)];
  function point(s,y,v){const [x,z]=pt(s,v);return [x,ground(s)+y,z]}
  const red=tint.r,green=tint.g,blue=tint.b,{xyz:places,normal:ways,rgb:tones,leaf:leaves}=b;
  function push(p,n,light,u,v,layer){
   places.push(p[0],p[1],p[2]);ways.push(n[0],n[1],n[2]);tones.push(red*light,green*light,blue*light);leaves.push(u,v,layer);
  }
  const quad=()=>{const i=b.xyz.length/3-4;b.index.push(i,i+1,i+2,i,i+2,i+3)};
  /** The points of the outline at one place, with the way out of the hedge. */
  function section(s){
   const [h,w]=shape(s),floor=ground(s),d=shoulder(h,foot),[a,c]=pt(s),[e,f]=pt(s,1),P=[],tone=.91+.16*wave(s*1.13,seed+21);let v=0;
   outline.forEach(([y,k,side,light],i)=>{
    const q=foot+gap+y*(h-foot-gap)-k*d,[x,z]=pt(s,side*w*(1+wild*(.10-.34*y*y))),p=[x,floor+q,z],[up,out]=across[i];
    if(i){const l=P[i-1].p;v+=Math.hypot(p[0]-l[0],p[1]-l[1],p[2]-l[2])}
    const shade=tone+.12*wave(s*.76,seed+i);
    P.push({p,n:[(e-a)*out,up+wild*.27*y,(f-c)*out],v:v/WALL,light:light*shade});
   });
   return {s,h,w,P,floor:[a,floor,c]};
  }
  const cuts=Array.from({length:n+1},(_,i)=>section(from+(to-from)*i/n));
  const u=s=>(s+seed%29)/WALL;
  for(let i=0;i<n;i++){
   const A=cuts[i],B=cuts[i+1];
   for(let k=0;k<outline.length-1;k++){
    for(const [c,j] of [[A,k],[B,k],[B,k+1],[A,k+1]])push(c.P[j].p,c.P[j].n,c.P[j].light,u(c.s),c.P[j].v,kind);
    quad();
   }
   // Under the leaves the bare stems stand in the shade.
   if(!foot)for(const side of [-1,1]){
    const j=side<0?0:outline.length-1,out=A.P[j].n;
    for(const [c,y,w,light] of [[A,-.12,.50,.65],[B,-.12,.50,.65],[B,gap+.05,.62,.46],[A,gap+.05,.62,.46]])push(point(c.s,y,side*w*c.w),out,light,side*u(c.s),.99-.98*(y+.12)/(gap+.17),STEMS);
    quad();
   }
   const [x,z]=pt(A.s),[p,q]=pt(B.s),[e,f]=pt(A.s,1),dark=.90+.2*hash(seed+Math.round(A.s*53));
   mine.push(piece([x,A.floor[1],z],[p-x,B.floor[1]-A.floor[1],q-z],[e-x,0,f-z],[A.h,B.h,A.w,B.w],foot+gap*.6,kind,wild,dark,hash(seed+Math.round(A.s*91))));
  }
  // The ends: closed like the sides, with a narrow piece of tips across them.
  for(const [c,here,way] of [[cuts[0],first,-sign],[cuts[n],last,sign]]){
   const half=outline.length/2,[x,z]=pt(c.s),[p,q]=pt(c.s+.1*way),out=[(p-x)*10,.1,(q-z)*10];
   for(let k=0;k<half-1;k++){
    for(const j of [k,outline.length-1-k,outline.length-2-k,k+1])push(c.P[j].p,out,c.P[j].light*.9,(c.P[j].p[0]+c.P[j].p[2])/WALL,c.P[j].p[1]/WALL,kind);
    quad();
   }
   if(!here)continue;
   const w=c.w*.86,[e,f]=pt(c.s,-w),[a,d]=pt(c.s,w);
   mine.push(piece([e+out[0]*-.1,c.floor[1],f+out[2]*-.1],[a-e,0,d-f],out.map((v,i)=>i===1?0:v),[c.h-.06,c.h-.06,.13,.13],foot+gap*.6,kind,wild,.95,hash(seed+7+way)));
  }
  function piece(origin,axis,side,[hA,hB,wA,wB],low,kind,wild,dark,own){
   // A plain list: thousands of small typed ones cost far more to make. The numbers are rounded as the graphics card gets them.
   const f=Math.fround,data=[f(origin[0]),f(origin[1]),f(origin[2]),f(hA),f(axis[0]),f(axis[1]),f(axis[2]),f(hB),0,1,0,f(wA),f(side[0]),f(side[1]),f(side[2]),f(wB),
    f(red*dark),f(green*dark),f(blue*dark),f(low),f(kind+Math.min(.98,wild)),f(own)];
   const o={x:origin[0]+axis[0]/2,z:origin[2]+axis[2]/2,data,rest:data};pieces.push(o);return o;
  }
  const end=b.xyz.length,[ax,az]=pt(from),[bx,bz]=pt(to),pivot=new T.Vector3((ax+bx)/2,H((ax+bx)/2,(az+bz)/2),(az+bz)/2);
  let rest;
  return (angle,dx,dz,shift,lift)=>{
   const {position,normal}=b.geo.attributes,still=!angle&&!shift&&!lift;
   if(still&&!rest)return;
   rest??=[position.array.slice(start,end),normal.array.slice(start,end)];
   turn.setFromAxisAngle(v.set(dz,0,-dx),still?0:angle);
   for(let i=0;i<end-start;i+=3){
    v.fromArray(rest[0],i);if(!still){v.sub(pivot).applyQuaternion(turn).add(pivot);v.x+=shift*dx;v.y+=lift;v.z+=shift*dz}
    v.toArray(position.array,start+i);
    v.fromArray(rest[1],i).applyQuaternion(turn).toArray(normal.array,start+i);
   }
   for(const a of [position,normal]){a.addUpdateRange(start,end-start);a.needsUpdate=true}
   for(const o of mine){
    if(still){o.data=o.rest;continue}
    const d=o.data=o.rest.slice();
    v.fromArray(o.rest,0).sub(pivot).applyQuaternion(turn).add(pivot);v.x+=shift*dx;v.y+=lift;v.z+=shift*dz;v.toArray(d,0);
    for(const k of [4,8,12])v.fromArray(o.rest,k).applyQuaternion(turn).toArray(d,k);
   }
   dirty=true;
  };
 }
 function finish(){
  if(!pieces.length)return {update(){},meshes:[]};
  if(!atlases.has(scene))atlases.set(scene,foliage());
  picture.value=atlases.get(scene);
  const meshes=[],plain=material(picture,time,middle,false);
  for(const b of bodies.values()){
   const geo=b.geo=new T.BufferGeometry();
   for(const [name,list] of [['position',b.xyz],['normal',b.normal],['color',b.rgb],['leaf',b.leaf]])geo.setAttribute(name,new T.Float32BufferAttribute(list,3));
   // A bay that is run down bends both. Without this packNormals() and slimTown() would pack them, and on a phone the drive ended there.
   for(const name of ['position','normal'])geo.attributes[name].setUsage(T.DynamicDrawUsage);
   geo.setIndex(b.index);geo.normalizeNormals();geo.computeBoundingSphere();geo.boundingSphere.radius+=3; // room to fall over
   b.xyz={length:b.xyz.length};b.normal=b.rgb=b.leaf=b.index=null;
   const mesh=new T.Mesh(geo,plain);mesh.name='Priekule · dzīvžogi';mesh.receiveShadow=true;mesh.matrixAutoUpdate=false;scene.add(mesh);meshes.push(mesh);
  }
  const leafy=material(picture,time,middle,true),most=Math.min(pieces.length,pick(260,420,900,1800));
  const layer=(cards,from,to)=>{
   const g=patch(cards),buffer=new T.InstancedInterleavedBuffer(new Float32Array(most*STRIDE),STRIDE).setUsage(T.DynamicDrawUsage);
   [['m0',4],['m1',4],['m2',4],['m3',4],['tint',4],['look',2]].reduce((at,[name,size])=>{g.setAttribute(name,new T.InterleavedBufferAttribute(buffer,size,at));return at+size},0);
   g.instanceCount=0;
   const mesh=new T.Mesh(g,leafy);mesh.name='Priekule · dzīvžogu lapas';mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.matrixAutoUpdate=false;scene.add(mesh);
   return {mesh,buffer,from,to,n:0};
  };
  const layers=NEAR?[layer(CARDS,0,NEAR+MOVED),layer(Math.ceil(CARDS*SHARE),NEAR+MOVED,REACH+MOVED)]:[layer(CARDS,0,REACH+MOVED)];
  let px=Infinity,pz=Infinity;
  function update(x,z){
   blow();
   middle.value.set(x,z);
   if(!dirty&&(x-px)**2+(z-pz)**2<MOVED**2)return;
   px=x;pz=z;dirty=false;
   for(const l of layers)l.n=0;
   for(let i=0;i<pieces.length;i++){
    const o=pieces[i],dx=o.x-x,dz=o.z-z,d=dx*dx+dz*dz;
    for(let k=0;k<layers.length;k++){const l=layers[k];if(d>=l.from*l.from&&d<l.to*l.to&&l.n<most){l.buffer.array.set(o.data,STRIDE*l.n++);break}}
   }
   for(const {mesh,buffer,n} of layers){
    mesh.geometry.instanceCount=n;mesh.visible=n>0;
    if(n){buffer.clearUpdateRanges();buffer.addUpdateRange(0,n*STRIDE);buffer.needsUpdate=true}
   }
  }
  return {update,meshes,pieces};
 }
 return {bay,finish};
}
const v=new T.Vector3(),turn=new T.Quaternion();
