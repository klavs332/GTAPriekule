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
import {gusts,windUniforms,blow} from './wind.js';
import {numbers,quadIndex,release} from './number-list.js';
import {roundSphere,unitNormals} from './quick-shapes.js';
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
// The cuts across the bay that is being made: where it is along the hedge, height, half width, ground, [x,z] of the middle
// and a metre to its side, then for each point of the outline its place, the way out, how far round it lies, and its light.
const HEAD=8,POINT=8,ROW=HEAD+outline.length*POINT;
let cuts=new Float64Array(ROW*12);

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
function material(picture,middle,tips){
 const m=new T.MeshLambertMaterial({vertexColors:!tips,side:T.DoubleSide,alphaTest:tips?.42:0});
 // The edges are soft where the picture has several samples. What is written there must not make the page show through.
 if(tips&&!coarse)Object.assign(m,{alphaToCoverage:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.ZeroFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor});
 m.customProgramCacheKey=()=>'hedge'+tips;
 m.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{foliage:picture,...windUniforms,middle});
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
 const picture={value:null},middle={value:new T.Vector2()},bodies=new Map(),pieces=[],tint=new T.Color();
 let dirty=false;
 function body(X,Z){
  const key=Math.floor(X/240)*512+Math.floor(Z/240);
  if(!bodies.has(key))bodies.set(key,{xyz:numbers(),normal:numbers(),rgb:numbers(),leaf:numbers(),geo:null});
  return bodies.get(key);
 }
 /**
  * `pt(s,v)` is a place `s` metres along the hedge and `v` to its side. The bay goes from `from` to `to`.
  * `first` and `last` tell whether the hedge ends there. `wild` is 0 for a clipped one, up to 1 where nobody cuts it.
  */
 function bay({X,Z,pt,from,to,height,width,foot=0,kind=HORNBEAM,colour=0xffffff,wild=0,seed=0,first=false,last=false}){
  const b=body(X,Z),{xyz,normal,rgb,leaf}=b,start=xyz.length,mine=[],length=Math.abs(to-from),sign=Math.sign(to-from),gap=foot?0:Math.min(.13,height*.11);
  const n=Math.max(1,Math.round(length*(2*(height-foot)+1.6*width)/AREA*pick(.45,.45,1,1)));
  tint.setHex(colour);
  const tail=outline.length-1,shift=seed%29,low=foot+gap*.6;
  if(cuts.length<ROW*(n+1))cuts=new Float64Array(ROW*(n+1));
  const C=cuts;
  /** The points of the outline at one place, with the way out of the hedge. */
  for(let i=0,at=0;i<=n;i++,at+=ROW){
   const s=from+(to-from)*i/n,edge=last&&Math.abs(s-to)<.01||first&&Math.abs(s-from)<.01;
   // Height and half width are the same for both bays that meet here.
   const h=height*(1+wild*(.13*wave(s*.42,seed+3)+.07*wave(s*1.3,seed+5)))+(.030+.02*wild)*wave(s*.9,seed)+.016*wave(s*2.7,seed+1)-(edge?.05:0);
   const w=width*(1+wild*.16*wave(s*.7,seed+7)+.06*wave(s*1.6,seed+9))-(edge?width*.10:0);
   const middle=pt(s),beside=pt(s,1),a=middle[0],c=middle[1],e=beside[0],f=beside[1],floor=H(a,c),d=shoulder(h,foot),tone=.91+.16*wave(s*1.13,seed+21);
   C[at]=s;C[at+1]=h;C[at+2]=w;C[at+3]=floor;C[at+4]=a;C[at+5]=c;C[at+6]=e;C[at+7]=f;
   let v=0;
   for(let j=0,g=at+HEAD;j<=tail;j++,g+=POINT){
    const o=outline[j],y=o[0],p=pt(s,o[2]*w*(1+wild*(.10-.34*y*y))),out=across[j][1];
    C[g]=p[0];C[g+1]=floor+(foot+gap+y*(h-foot-gap)-o[1]*d);C[g+2]=p[1];
    if(j)v+=Math.hypot(C[g]-C[g-POINT],C[g+1]-C[g+1-POINT],C[g+2]-C[g+2-POINT]);
    C[g+3]=(e-a)*out;C[g+4]=across[j][0]+wild*.27*y;C[g+5]=(f-c)*out;C[g+6]=v/WALL;C[g+7]=o[3]*(tone+.12*wave(s*.76,seed+j));
   }
  }
  const lit=light=>rgb.three(tint.r*light,tint.g*light,tint.b*light),u=s=>(s+shift)/WALL;
  /** Point `j` of the cut at `at`. */
  function corner(at,j){
   const g=at+HEAD+j*POINT;
   xyz.three(C[g],C[g+1],C[g+2]);normal.three(C[g+3],C[g+4],C[g+5]);lit(C[g+7]);leaf.three(u(C[at]),C[g+6],kind);
  }
  /** A corner of the bare stems, `w` of the half width from the middle; they look the same way as the point at `g`. */
  function stem(at,g,side,y,w,light){
   const p=pt(C[at],side*w*C[at+2]);
   xyz.three(p[0],C[at+3]+y,p[1]);normal.three(C[g+3],C[g+4],C[g+5]);lit(light);leaf.three(side*u(C[at]),.99-.98*(y+.12)/(gap+.17),STEMS);
  }
  for(let i=0;i<n;i++){
   const A=i*ROW,B=A+ROW;
   for(let k=0;k<tail;k++){corner(A,k);corner(B,k);corner(B,k+1);corner(A,k+1)}
   // Under the leaves the bare stems stand in the shade.
   if(!foot)for(let side=-1;side<2;side+=2){
    const g=A+HEAD+(side<0?0:tail)*POINT;
    stem(A,g,side,-.12,.50,.65);stem(B,g,side,-.12,.50,.65);stem(B,g,side,gap+.05,.62,.46);stem(A,g,side,gap+.05,.62,.46);
   }
   const s=C[A],x=C[A+4],z=C[A+5];
   piece(x,C[A+3],z,C[B+4]-x,C[B+3]-C[A+3],C[B+5]-z,C[A+6]-x,C[A+7]-z,C[A+1],C[B+1],C[A+2],C[B+2],.90+.2*hash(seed+Math.round(s*53)),hash(seed+Math.round(s*91)));
  }
  // The ends: closed like the sides, with a narrow piece of tips across them.
  for(let k=0;k<2;k++){
   const c=k?n*ROW:0,way=k?sign:-sign,s=C[c],p=pt(s+.1*way),X=(p[0]-C[c+4])*10,Z=(p[1]-C[c+5])*10;
   const close=j=>{
    const g=c+HEAD+j*POINT;
    xyz.three(C[g],C[g+1],C[g+2]);normal.three(X,.1,Z);lit(C[g+7]*.9);leaf.three((C[g]+C[g+2])/WALL,C[g+1]/WALL,kind);
   };
   for(let j=0;j<outline.length/2-1;j++){close(j);close(tail-j);close(tail-1-j);close(j+1)}
   if(k?!last:!first)continue;
   const w=C[c+2]*.86,l=pt(s,-w),r=pt(s,w),h=C[c+1]-.06;
   piece(l[0]+X*-.1,C[c+3],l[1]+Z*-.1,r[0]-l[0],0,r[1]-l[1],X,Z,h,h,.13,.13,.95,hash(seed+7+way));
  }
  function piece(x,y,z,dx,dy,dz,sx,sz,hA,hB,wA,wB,dark,own){
   const d=new Float32Array(STRIDE);
   d[0]=x;d[1]=y;d[2]=z;d[3]=hA;d[4]=dx;d[5]=dy;d[6]=dz;d[7]=hB;d[9]=1;d[11]=wA;d[12]=sx;d[14]=sz;d[15]=wB;
   d[16]=tint.r*dark;d[17]=tint.g*dark;d[18]=tint.b*dark;d[19]=low;d[20]=kind+Math.min(.98,wild);d[21]=own;
   const o={x:x+dx/2,z:z+dz/2,data:d,rest:d};pieces.push(o);mine.push(o);
  }
  const [ax,az]=pt(from),[bx,bz]=pt(to);
  return falls(b,start,xyz.length,new T.Vector3((ax+bx)/2,H((ax+bx)/2,(az+bz)/2),(az+bz)/2),mine);
 }
 /** A function of its own, so that it keeps nothing alive but what it needs. */
 function falls(b,start,end,pivot,mine){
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
  const meshes=[],plain=material(picture,middle,false);
  for(const b of bodies.values()){
   const geo=b.geo=new T.BufferGeometry();
   for(const [name,list] of [['position',b.xyz],['normal',b.normal],['color',b.rgb],['leaf',b.leaf]])geo.setAttribute(name,list.attribute(3));
   // A bay that is run down bends both. Without this packNormals() and slimTown() would pack them, and on a phone the drive ended there.
   for(const name of ['position','normal'])geo.attributes[name].setUsage(T.DynamicDrawUsage);
   geo.setIndex(quadIndex(geo.attributes.position.count));unitNormals(geo);roundSphere(geo);geo.boundingSphere.radius+=3; // room to fall over
   b.xyz=b.normal=b.rgb=b.leaf=null;
   const mesh=new T.Mesh(geo,plain);mesh.name='Priekule · dzīvžogi';mesh.receiveShadow=true;mesh.matrixAutoUpdate=false;scene.add(mesh);meshes.push(mesh);
  }
  release();
  const leafy=material(picture,middle,true),most=Math.min(pieces.length,pick(260,420,900,1800));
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
