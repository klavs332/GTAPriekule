import * as T from 'three';
import {H,roadHeight} from './height.js';
import {atGetz} from './ditch.js';
import {town,car} from './town.js';
import {winter,december,festive} from './season.js';
import {part} from './device.js';
const {light,medium,ultra,plus}=part('zale');
import {obstacles} from './impacts.js';
import {onPhoto} from './extent.js';
import {gusts,windTime,windUniforms,blow} from './wind.js';

// Taller clumps rooted along the wet bottom of the roadside ditch. Keep
// the wheel tracks clear and use the same positions in both seasons.
export function ditchGrass(){
 const y=roadHeight(),p=[],colours=[],colour=new T.Color();
 let seed=2008;
 const next=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let i=0;i<185;i++){
   const u=16*next()-8,v=1.31+1.15*next();
   if(Math.abs(u)<.92&&v<1.85)continue;
   const [x,z]=atGetz(u,v),h=y(x,z)-.028;
   const size=(.19+.38*next())*(winter?.64:1);
   colour.setHex(festive?0xb5a179:next()<.23?0xbacc48:0x86be31);
   for(let j=0;j<10;j++){
     const a=next()*Math.PI*2,f=Math.sin(a),g=Math.cos(a),r=.012+next()*.014;
     const X=x+f*.08,Z=z+g*.08,tip=size*(.46+.64*next());
     p.push(X-g*r,h,Z+f*r,X+g*r,h,Z-f*r,X+f*.15,h+tip,Z+g*.15);
     for(const shade of [.26,.33,.84+next()*.46])colours.push(colour.r*shade,colour.g*shade,colour.b*shade);
   }
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(p,3));
 geometry.setAttribute('color',new T.Float32BufferAttribute(colours,3));
 geometry.computeVertexNormals();
 const mesh=new T.Mesh(geometry,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
 mesh.receiveShadow=true;
 return mesh;
}

// Shift only living grass towards lime, keeping the light and dark patches
// of the original lawn. Snow and December straw keep their own colours.
export const grassTint=`
 vec3 grassTint(vec3 c){
  ${festive?'return c;':`float lightness=dot(c,vec3(.32,.60,.08));
  return mix(c,lightness*vec3(1.37,2.,.38),.76);`}
 }
`;

/**
 * Colour of the lawn at a point, shared by the ground and the blades so that
 * the blades grow out of it: the aerial photograph for each plot, and patches
 * of lush, faded and dry grass that no photograph is sharp enough to show.
 */
export const lawnColour=`
 ${grassTint}
 uniform sampler2D clumps;
 vec3 lawnColour(vec2 p,vec3 aerial){
  // Around zero, one part in tens of metres and one in single metres.
  float broad=texture2D(clumps,p*.0051).r-.5,patches=texture2D(clumps,p.yx*.027).g-.5;
  vec3 local=clamp((aerial-vec3(.18,.20,.25))*1.28+vec3(.24,.34,.12),.10,.83);
  vec3 tone=mix(vec3(.372,.408,.232),local*vec3(.95,.90,.89),.45);
  // Old straw between the green, and deeper green where the soil stays damp.
  tone=mix(tone,vec3(.545,.505,.345),smoothstep(-.02,.42,broad*.8+patches*.75-.5*(local.g-local.r-.08))*.50);
  tone=mix(tone,vec3(.272,.338,.188),smoothstep(.0,.42,-broad*.7-patches*.7)*.55);
  ${december?'':`// White clover closes in here and there, a little bluer than the grass.
  tone=mix(tone,vec3(.292,.360,.222),smoothstep(.60,.76,texture2D(clumps,p*.047+.37).g)*.55);`}
  ${december?'tone=mix(tone,vec3(.31,.28,.19),.54);':''}
  tone=grassTint(tone);
  ${plus&&!festive?`// Let the straw and the damp hollows show through the lime.
  // The cut lawn and the blades use the same patches, even as the blades fade.
  float soil=broad*.55+patches;
  tone*=mix(vec3(.78,.93,1.30),vec3(1.16,.96,1.08),smoothstep(-.4,.4,soil));`:''}
  return tone*(.87+broad*.12+patches*.22);
 }
`;
/** Two independent, seamless clouds of noise for the patches, in red and green. */
export function clumps(){
 const S=128,data=new Uint8Array(S*S*4),smooth=t=>t*t*(3-2*t);
 for(let c=0;c<2;c++){
  const sum=new Float32Array(S*S);
  for(let n=4,share=1;n<=64;n*=2,share*=.62)for(let y=0;y<S;y++)for(let x=0;x<S;x++){
   const u=x*n/S,v=y*n/S,i=Math.floor(u),j=Math.floor(v),a=smooth(u-i),b=smooth(v-j),k=c*977+n*131;
   const at=(i,j)=>hash(i%n+k,j%n+k);
   sum[y*S+x]+=share*((at(i,j)*(1-a)+at(i+1,j)*a)*(1-b)+(at(i,j+1)*(1-a)+at(i+1,j+1)*a)*b-.5);
  }
  const spread=Math.sqrt(sum.reduce((a,b)=>a+b*b,0)/sum.length);
  sum.forEach((q,i)=>data[i*4+c]=Math.max(0,Math.min(255,127.5+q/spread*55)));
 }
 const t=new T.DataTexture(data,S,S);
 t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;
 return t;
}
/** Worn earth and gravel seen from the air, 0 to 1. */
export const lawnBare=`
 float lawnBare(vec3 aerial){
  return (1.-smoothstep(.01,.075,aerial.g-aerial.b))*smoothstep(.365,.63,dot(aerial,vec3(.3,.5,.2)));
 }
`;

// The spot in question, x and z in metres. Hundreds of tufts come into reach in every frame and half a dozen functions are asked about each:
// handed to them as two numbers, both would be made into objects every time.
const here=new Float64Array(2);
// People mow around their houses. Further out the meadow stands tall. Metres
// to the nearest house on a coarse grid, 0 mown to 1 wild between its points.
const CELL=16;
function wilderness(){
 const [x0,z0,x1,z1]=town.bounds,w=Math.ceil((x1-x0)/CELL)+1,h=Math.ceil((z1-z0)/CELL)+1,far=new Float32Array(w*h).fill(99);
 for(const {box:[a,b,c,d]} of town.buildings)
  for(let j=Math.max(0,Math.floor((b-z0)/CELL)-4);j<=Math.min(h-1,Math.ceil((d-z0)/CELL)+4);j++)
   for(let i=Math.max(0,Math.floor((a-x0)/CELL)-4);i<=Math.min(w-1,Math.ceil((c-x0)/CELL)+4);i++){
    const x=x0+i*CELL,z=z0+j*CELL,k=j*w+i;
    far[k]=Math.min(far[k],Math.hypot(Math.max(a-x,0,x-c),Math.max(b-z,0,z-d)));
   }
 return ()=>{
  const u=Math.min(w-1.001,Math.max(0,(here[0]-x0)/CELL)),v=Math.min(h-1.001,Math.max(0,(here[1]-z0)/CELL)),i=Math.floor(u),j=Math.floor(v),k=j*w+i,s=u-i,t=v-j;
  const d=(far[k]*(1-s)+far[k+1]*s)*(1-t)+(far[k+w]*(1-s)+far[k+w+1]*s)*t;
  return Math.min(1,Math.max(0,(d-24)/34));
 };
}

// Where the mower does not reach: along roads, ditches, fences and walls, and around posts and trunks.
// A bit for each cell, one metre wide or two.
const EDGE=ultra?1:2;
function edges(){
 const [x0,z0,x1,z1]=town.bounds,w=Math.ceil((x1-x0)/EDGE)+1,h=Math.ceil((z1-z0)/EDGE)+1,near=new Uint8Array(Math.ceil(w*h/8));
 const spot=(x,z)=>{const u=Math.round((x-x0)/EDGE),v=Math.round((z-z0)/EDGE);if(u>=0&&v>=0&&u<w&&v<h){const k=v*w+u;near[k>>3]|=1<<(k&7)}};
 const mark=(p,sides)=>{
  for(let i=1;i<p.length;i++){
   const [a,b]=p[i-1],[c,d]=p[i],len=Math.hypot(c-a,d-b);
   if(len<.01)continue;
   const dx=(c-a)/len,dz=(d-b)/len;
   for(let m=0;m<=len;m+=EDGE*.7)for(const s of sides)spot(a+dx*m-dz*s,b+dz*m+dx*s);
  }
 };
 for(const r of town.roads)if(r.w>=2.4){const s=r.w/2+(ultra?.75:1.1);mark(r.p,[-s,s])}
 for(const [p,width] of town.streams){const s=width/2+.8;mark(p,[-s-1.6,-s,s,s+1.6])}
 for(const p of town.fences)mark(p,ultra?[-.4,.4]:[-.7,.7]);
 for(const [,p] of town.streetYards.fences)mark(p,ultra?[-.4,.4]:[-.7,.7]);
 if(ultra){
  for(const b of town.buildings)mark([...b.p,b.p[0]],[-.4,.4]);
  for(const o of obstacles)mark([[o.x,o.z],[o.x2+.02,o.z2]],[-o.radius-.15,0,o.radius+.15]);
 }
 return ()=>{const u=Math.round((here[0]-x0)/EDGE),v=Math.round((here[1]-z0)/EDGE),k=v*w+u;return u>=0&&v>=0&&u<w&&v<h&&(near[k>>3]>>(k&7)&1)===1};
}
/** Smooth noise between 0 and 1 with patches of about `size` metres, dx,dz from here. */
function cloud(dx,dz,size){
 const u=(here[0]+dx)/size,v=(here[1]+dz)/size,i=Math.floor(u),j=Math.floor(v),s=u-i,t=v-j,a=s*s*(3-2*s),b=t*t*(3-2*t);
 return (hash(i,j)*(1-a)+hash(i+1,j)*a)*(1-b)+(hash(i,j+1)*(1-a)+hash(i+1,j+1)*a)*b;
}

/** Bent blades of a tuft, `parts` pieces each: x,z are metres, y is a share of the height. */
function tuft(blades,spread,width,lean,parts){
 const pos=[],index=[],normals=plus?[]:null;
 for(let k=0;k<blades;k++){
  const a=k*2.4+.4,c=Math.cos(a),s=Math.sin(a),r=spread*Math.sqrt((k+.4)/blades),turn=a+1.3+k*.7;
  const x=c*r,z=s*r,fx=Math.cos(turn),fz=Math.sin(turn),high=1-.45*(k*.618%1),reach=lean*(.5+k*.37%1),n=pos.length/3;
  for(let p=0;p<parts;p++){
   const t=p/parts,w=width*(1-.35*t);
   for(const side of [-1,1]){
    pos.push(x+fx*reach*t*t-fz*w*side,high*t,z+fz*reach*t*t+fx*w*side);
    // The two edges of a blade fold up from a shallow central groove.
    normals?.push(fx*.42+fz*.24*side,1,fz*.42-fx*.24*side);
   }
   if(p)index.push(n+p*2-2,n+p*2-1,n+p*2, n+p*2-1,n+p*2+1,n+p*2);
  }
  pos.push(x+fx*reach,high*.94,z+fz*reach);
  normals?.push(fx*.14,1,fz*.14);
  index.push(n+parts*2-2,n+parts*2-1,n+parts*2);
 }
 return {pos,index,normals};
}
/** Three stems with a head each. `head` is 0 on the stem, 1 in the middle and 2 at the rim, plus three for each plant. */
function flowers(){
 const pos=[],index=[],head=[],points=plus?24:10;
 for(let k=0;k<3;k++){
  const x=Math.cos(k*2.3)*.13*(k+.6),z=Math.sin(k*2.3)*.13*(k+.6),n=pos.length/3;
  pos.push(x-.0028,0,z, x+.0028,0,z, x,1,z, x,2,z);index.push(n,n+1,n+2);
  for(let i=0;i<points;i++){
   // Eight petals with paired tips, cupped around a raised centre.
   const notch=plus&&i%3===0,a=i*Math.PI*2/points+k,r=plus?(notch?.44:1.10+.10*Math.sin(i*1.6+k)):i%2?.80:1.08;
   pos.push(x+Math.cos(a)*r,notch?1.38:1,z+Math.sin(a)*r);index.push(n+3,n+4+(i+1)%points,n+4+i);
  }
  for(let i=0;i<4+points;i++)head.push(k*3+(i<3?0:i===3?1:2),x,z);
 }
 return {pos,index,head};
}

const hash=(i,j)=>{let r=Math.imul(i,374761393)+Math.imul(j,668265263);r=Math.imul(r^r>>>13,1274126177);return ((r^r>>>16)>>>0)/4294967296};

/**
 * Grass on the lawns around the car: fine blades up close, coarser tufts
 * behind them and flowers in between. Each layer is a square grid that wraps
 * around, so driving on only fills the row that comes into reach.
 * `lawn([x,z])` is null where the ground is not painted yet, false off the
 * lawn, 1 on lawns the map says are kept short and 2 elsewhere. The ground
 * is painted in squares of `tile` metres.
 */
export function grass(scene,lawn,uniforms,tile){
 if(winter||light||medium)return {update(){},show(){}};
 const open=wilderness();let edge=null; // once everything stands
 // Uneven patches of long grass: most along the edges, few on open ground, none on lawns kept short.
 const wild=kept=>{
  edge??=edges();
  const patch=.62*cloud(0,0,6.3)+.38*cloud(91,-37,1.9),byEdge=edge();
  const start=byEdge?(kept?.58:.42):kept?2:.63;
  return Math.max(kept?0:open()*(.35+.9*patch),Math.min(1,Math.max(0,(patch-start)/.16)));
 };
 const middle={value:new T.Vector2()},time=windTime,auto={value:new T.Vector4()};
 function layer(N,STEP,{pos,index,head,normals},body,near=0,keep=null){
  const HALF=N*STEP/2,FAR=N*4096,BLOCK=ultra?4:1,all=new Float32Array(N*N*4),at=new Float32Array(N*N*4),cells=new Int32Array(N*N*2).fill(1<<30);
  const geo=new T.InstancedBufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('normal',new T.Float32BufferAttribute(normals??pos.map((_,i)=>i%3===1?1:0),3));
  if(head)geo.setAttribute('head',new T.Float32BufferAttribute(head,3));
  geo.setIndex(index);
  const spots=new T.InstancedBufferAttribute(at,4).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('spot',spots);geo.instanceCount=0;
  const material=new T.MeshLambertMaterial({side:T.DoubleSide});material.defines={NO_SNOW:1};
  material.customProgramCacheKey=()=>body+HALF+near;
  material.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,{photo:uniforms.photo,clumps:uniforms.clumps,middle,...windUniforms,time,carAt:auto});
   shader.vertexShader=`attribute vec4 spot;${head?'attribute vec3 head;':''}uniform sampler2D photo;uniform vec2 middle;uniform float time;uniform vec4 carAt;varying vec3 blade;\n${gusts}${lawnColour}${lawnBare}`+shader.vertexShader.replace('#include <begin_vertex>',`
    float far=distance(spot.xz,middle);
    float reach=(1.-smoothstep(${(HALF*.7).toFixed(1)},${(HALF*.96-STEP*BLOCK).toFixed(1)},far))${near?`*smoothstep(${(near*.6).toFixed(1)},${(near*.85).toFixed(1)},far)`:''}*step(0.,spot.w);
    vec3 transformed=vec3(0.,-1e4,0.);blade=vec3(0.);
    if(reach>.02){
     // The whole part tells how wild the place is, the fraction is random.
     float bent=step(16.,spot.w),meadow=(floor(spot.w)-16.*bent)/15.,r=fract(spot.w),turn=r*6.283,cs=cos(turn),sn=sin(turn);
     vec3 aerial=textureLod(photo,${onPhoto('spot.x','spot.z')},0.).rgb;
     float bare=lawnBare(aerial),tall=0.,y=position.y;
     vec3 tone=lawnColour(spot.xz,aerial);
     ${body}
     // Pressed flat under the car, so nothing comes through its floor.
     vec2 off=transformed.xz-carAt.xy;
     off=abs(vec2(off.x*carAt.w+off.y*carAt.z,off.x*carAt.z-off.y*carAt.w));
     tall*=1.-.74*bent; // a wheel went over it
     tall*=1.-.8*(1.-smoothstep(.9,1.15,off.x))*(1.-smoothstep(2.25,2.6,off.y));
     // A gust bows the blades and runs through them in short ripples. Bowed blades show their paler side.
     float up=y*tall,g=gusts(spot.xz,time),ripple=sin(dot(spot.xz,vec2(1.05,.55))-time*3.9+r*2.);
     float lean=y*(.05+.42*g+(.05+.22*g)*ripple);
     ${normals?`// Tilt the ridges with the tuft, then with the wind, so light ripples over the meadow.
     vec2 ridge=vec2(normal.x*cs-normal.z*sn,normal.x*sn+normal.z*cs)-vec2(.8,.6)*lean;
     vNormal=mat3(viewMatrix)*vec3(ridge.x,1.,ridge.y);`:''}
     transformed.xz+=vec2(.8,.6)*lean*up;up*=1.-.35*lean*lean;
     blade*=1.+y*meadow*(.62*(g-.45)+.26*g*ripple);
     transformed.y+=spot.y+up;
    }`);
   shader.vertexShader=shader.vertexShader.replace('uniform vec4 carAt;','uniform vec4 carAt;varying float tip;')
    .replace('#include <project_vertex>','tip=position.y;\n#include <project_vertex>');
   shader.fragmentShader='varying vec3 blade;varying float tip;\n'+shader.fragmentShader.replace('#include <map_fragment>','diffuseColor.rgb=blade;')
    .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);')
    // Against the sun the light comes through the upper half of the blades.
    .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
     #if NUM_DIR_LIGHTS > 0
     {float against=max(0.,-dot(geometryViewDir,directionalLights[0].direction));reflectedLight.directDiffuse*=1.+vec3(1.1,1.2,.40)*against*against*min(1.,tip*tip);}
     #endif`);
  };
  const mesh=new T.Mesh(geo,material);mesh.frustumCulled=false;mesh.receiveShadow=true;scene.add(mesh);
  let ci=1e9,cj=1e9,retry=0,changed=false,trodden=false;
  // The squares of ground some tuft waits for, as [i,j]. Whether they are there now is asked once for each and not for thousands of tufts.
  const missing=[];
  // Parts of the grid that have come into reach but were not looked at yet, the oldest first: [i, j, end of i, end of j].
  const todo=[];
  /** Goes on with them for so many milliseconds. What has gone out of reach meanwhile is left out. */
  function work(ms){
   const end=performance.now()+ms,a=ci-N/2,b=cj-N/2;
   while(todo.length){
    const q=todo[0],from=Math.max(q[0],a),to=Math.min(q[2],a+N),last=Math.min(q[3],b+N);
    if(q[1]<b)q[1]=b;
    while(from<to&&q[1]<last){const j=q[1]++;for(let i=from;i<to;i++)fill(i,j);if(performance.now()>end)return}
    todo.shift();
   }
  }
  // What wheels did to the tufts, kept for when they come back into reach: 1 bent, 2 torn out.
  const down=new Map(),cell=(i,j)=>i*65536+j;
  function fill(i,j){
   const slot=(j+FAR)%N*N+(i+FAR)%N;
   if(cells[slot*2]===i&&cells[slot*2+1]===j)return;
   const r=hash(i,j),s=r*17.3,u=(i+.1+.8*r)*STEP,v=(j+.1+.8*(s-Math.floor(s)))*STEP;here[0]=u;here[1]=v;const green=lawn(here);
   if(green===null){ // tile not painted yet
    if(all[slot*4+3]!==-1){all[slot*4+3]=-1;changed=true}
    cells[slot*2]=1<<30;
    const a=Math.floor(u/tile),b=Math.floor(v/tile);if(!missing.some(m=>m[0]===a&&m[1]===b))missing.push([a,b]);
    return;
   }
   changed=true;
   cells[slot*2]=i;cells[slot*2+1]=j;
   const free=green?Math.min(1,wild(green===1)):0,grows=green&&(!keep||keep(u,v,r,free));
   all[slot*4]=u;all[slot*4+2]=v;all[slot*4+3]=grows?Math.floor(free*15)+Math.min(r,.999):-1;
   if(grows){all[slot*4+1]=H(u,v)-.012;const how=down.get(cell(i,j));if(how)all[slot*4+3]=how===2?-1:all[slot*4+3]+16}
  }
  // Only what grows goes to the graphics card, not the streets and houses between.
  function send(){
   let n=0;trodden=false;
   for(let k=0;k<all.length;k+=4)if(all[k+3]>=0){at[n]=all[k];at[n+1]=all[k+1];at[n+2]=all[k+2];at[n+3]=all[k+3];n+=4}
   geo.instanceCount=n/4;spots.filled=n;spots.clearUpdateRanges();spots.addUpdateRange(0,n);spots.needsUpdate=true;
  }
  return {mesh,press(a,b,u,v,half,how){
   const dx=u-a,dz=v-b,l=dx*dx+dz*dz||1e-6;
   for(let j=Math.floor((Math.min(b,v)-half)/STEP);j<=Math.floor((Math.max(b,v)+half)/STEP);j++)for(let i=Math.floor((Math.min(a,u)-half)/STEP);i<=Math.floor((Math.max(a,u)+half)/STEP);i++){
    const r=hash(i,j),x=(i+.1+.8*r)*STEP-a,z=(j+.1+.8*(r*17.3%1))*STEP-b,t=Math.min(1,Math.max(0,(x*dx+z*dz)/l)),k=cell(i,j);
    if((x-dx*t)**2+(z-dz*t)**2>half*half||(down.get(k)||0)>=how)continue;
    down.set(k,how);if(down.size>40000)down.delete(down.keys().next().value);
    const slot=(j+FAR)%N*N+(i+FAR)%N,w=all[slot*4+3];
    if(cells[slot*2]===i&&cells[slot*2+1]===j&&w>=0){all[slot*4+3]=how===2?-1:w%16+16;trodden=true}
   }
  },update(x,z,jump){
   // Whole numbers with |0, and FAR keeps them above zero: the remainder of any others is a slow call, and that was half of all the work.
   const i0=Math.floor(x/STEP/BLOCK)*BLOCK|0,j0=Math.floor(z/STEP/BLOCK)*BLOCK|0,di=i0-ci,dj=j0-cj;
   // Lawns that wait for their tile are asked for again in the next frame and then a few times a second.
   const ask=missing.length>0&&(di||dj||--retry<=0);
   if(!di&&!dj&&!ask&&!todo.length){if(trodden)send();return}
   const a=i0-N/2,b=j0-N/2;
   ci=i0;cj=j0;changed=false;
   if(Math.abs(di)>=N||Math.abs(dj)>=N){
    // Another place, or the grass was hidden for a while: all of it, from the car outwards.
    missing.length=todo.length=0;
    for(let k=0;k<N/2;k+=8)todo.push([a,j0+k,a+N,Math.min(j0+k+8,b+N)],[a,Math.max(j0-k-8,b),a+N,j0-k]);
   }else{
    // Only the rows and columns that have come into reach.
    if(di)todo.push(di>0?[a+N-di,b,a+N,b+N]:[a,b,a-di,b+N]);
    if(dj)todo.push(dj>0?[a,b+N-dj,a+N,b+N]:[a,b,a+N,b-dj]);
    if(ask)for(let k=missing.length;k--;){
     const [i,j]=missing[k],box=[Math.floor(i*tile/STEP),Math.floor(j*tile/STEP),Math.ceil((i+1)*tile/STEP),Math.ceil((j+1)*tile/STEP)];
     const near=box[0]<a+N&&box[2]>a&&box[1]<b+N&&box[3]>b;
     if(near&&lawn([(i+.5)*tile,(j+.5)*tile])===null)continue;
     missing.splice(k,1);if(near)todo.push(box);
    }
   }
   // A whole tile of tufts at once stopped the picture for up to 50 ms. After a jump the frame is long anyway, and there the grass has to stand.
   work(jump?Infinity:1);
   if(ask)retry=6;
   if(changed||trodden)send();
  }};
 }
 const stand=(wide,corners)=>`
     // Height varies in clumps as well as from tuft to tuft.
     float clump=texture2D(clumps,spot.xz*.11).r-.5,sweep=texture2D(clumps,spot.zx*.019).g-.5;
     tall=mix(.055+.07*r,.20+.27*r,meadow)*(1.+1.1*clump)*(1.+meadow*1.25*sweep)*reach;
     // Dry grass is as pale from the air as gravel, but warmer. It is short and thin between loose tussocks,
     // and leaves the patches free where the ground shows its earth.
     float dry=smoothstep(.2,.5,bare)*smoothstep(.02,.07,aerial.r-aerial.b);
     float soil=smoothstep(-.16,.16,bare*.55-.5+(texture2D(clumps,spot.xz*.063).g-.5)*.45);
     float tussock=smoothstep(-.06,.42,(texture2D(clumps,spot.zx*.23).r-.5)*.75+(texture2D(clumps,spot.xz*.61).g-.5)*.8);
     tall*=step(mix(bare,.42+.55*soil-.45*tussock,dry),.25+.6*r)*mix(1.,.62+1.55*tussock*(1.-.7*meadow),dry);
     // Here and there a coarser grass has shot up above the rest.
     tall*=1.+.65*step(.86,fract(r*43.7))*(.25+.75*meadow);
     transformed=vec3(position.x*cs-position.z*sn,0.,position.x*sn+position.z*cs);
     transformed.xz*=(${wide}+.5*meadow)*(1.-.18*dry)*step(.012,tall);transformed.xz+=spot.xz;
     float one=fract(r*17.9+floor(float(gl_VertexID)/${corners}.)*.37);
     // Long blades hang over, each its own way.
     transformed.xz+=vec2(cos(one*40.),sin(one*40.))*y*y*tall*(.25+.45*meadow);
     // The roots sit in the shade. Some blades are bleached at the tip.
     float straw=smoothstep(.72,1.,one)*(.35+.45*meadow);
     vec3 stem=mix(tone*(.92+.34*one),vec3(${december?'.64,.59,.40':'.68,.79,.29'}),straw*position.y);
     // Dry tufts are straw with a little green left, dark at the foot, and no two are alike.
     stem=mix(stem,vec3(.66,.60,.41),dry*(.22+.50*step(.4,fract(one*7.3))))*mix(1.,.92+.30*fract(r*61.3),dry);
     blade=pow(stem*mix(.72+.56*position.y,.56+.90*position.y,dry),vec3(2.2));`;
 const fine=ultra?layer(132,.172,tuft(11,.13,.0040,.05,2),stand('.95',5)):layer(96,.215,tuft(9,.15,.0052,.06,2),stand('.9',5));
 const coarse=ultra?layer(148,.56,tuft(9,.38,.011,.11,1),stand('1.',3),11.35):layer(120,.58,tuft(9,.40,.013,.10,1),stand('1.',3),10.3);
 // Dandelions, white clover and daisies in mown lawns. Ox-eye daisies, buttercups, red clover, cornflowers
 // and seed heads in the meadow. Each kind has its own drifts, with a few strangers in them.
 const bloom=december?null:layer(ultra?72:46,ultra?.68:.9,flowers(),`
     float kind=fract(r*7.13+floor(head.x/3.)*.21),part=mod(head.x,3.),one=step(.5,part),rim_=step(1.5,part),wide,flat_;
     kind=clamp((texture2D(clumps,spot.xz*.013).g-.26)*2.1+(kind-.5)*.5,0.,.999);
     vec3 petal,heart=vec3(0.);
     if(meadow<.34){
      if(kind<.46){petal=vec3(.90,.72,.08);heart=vec3(.88,.62,.05);tall=.10;wide=.019;flat_=.006;}
      else if(kind<.78){petal=vec3(.72,.70,.60);heart=vec3(.86,.84,.78);tall=.09;wide=.010;flat_=.012;}
      else{petal=vec3(.93,.90,.89);heart=vec3(.88,.72,.14);tall=.075;wide=.012;flat_=.003;}
     }else if(kind<.26){petal=vec3(.92,.92,.88);heart=vec3(.86,.68,.12);tall=.38;wide=.021;flat_=.006;}
     else if(kind<.44){petal=vec3(.90,.74,.10);heart=vec3(.80,.62,.08);tall=.36;wide=.012;flat_=.007;}
     else if(kind<.58){petal=vec3(.62,.32,.47);heart=vec3(.70,.42,.56);tall=.30;wide=.013;flat_=.020;}
     else if(kind<.68){petal=vec3(.36,.45,.78);heart=vec3(.27,.30,.62);tall=.42;wide=.017;flat_=.007;}
     else{petal=vec3(.58,.51,.33);heart=vec3(.66,.58,.38);tall=.46;wide=.007;flat_=.085;}
     tall*=(.75+.5*fract(r*31.7+floor(head.x/3.)*.39))*reach*step(bare,.4);
     vec2 root=head.yz,rim=(position.xz-head.yz)*mix(1.,wide,one);
     ${plus?`// Rotate stems with the clump. Keep the seed heads narrow and
     // fade the petals with the stem before a flower leaves the grid.
     rim=vec2(rim.x*cs-rim.y*sn,rim.x*sn+rim.y*cs);
     float flower=1.-step(.03,flat_);
     float spread=reach*(1.+.22*flower*one);
     rim*=spread;flat_*=spread;
     petal*=1.-.18*flower*(position.y-1.);`:''}
     // Each head leans its own way.
     vec2 tilt=vec2(cos(r*91.+head.y*50.),sin(r*91.+head.y*50.))*.45*step(flat_,.03);
     transformed=vec3(root.x*cs-root.y*sn+rim.x,one*((y-1.)*flat_+dot(rim,tilt)),root.x*sn+root.y*cs+rim.y);
     transformed.xz=transformed.xz*step(.01,tall)+spot.xz;transformed.y*=step(.01,tall);
     y=mix(y,1.,one); // the head sits on top of the stem whatever its height
     blade=pow(mix(tone*.8,mix(heart,petal,rim_),one),vec3(2.2));`,0,
  (x,z,r,free)=>r*37.7%1<.10+.55*Math.max(0,Math.sin(x*.093+Math.sin(z*.061)*2)*Math.sin(z*.117+Math.sin(x*.047)*2))+.38*free);
 const all=bloom?[fine,coarse,bloom]:[fine,coarse];
 let shown=true,px=Infinity,pz=Infinity;
 return {
  /** A wheel of `half` a width went from [a,b] to [u,v]: the blades lie down, or are gone when `how` is 2. */
  press(a,b,u,v,half,how){for(const l of all)l.press(a,b,u,v,half+(l===fine?.03:.10),how)},
  /** `quality` is the share of the full picture size this computer keeps up with. A slow one loses the fine blades first. */
  show(quality){shown=quality>.75;for(const l of all)l.mesh.visible=shown&&(l===coarse||quality>.87)},
  update(x,z){
   const jump=!(Math.hypot(x-px,z-pz)<40);px=x;pz=z;
   if(!shown)return;
   middle.value.set(x,z);auto.value.set(car.x,car.z,Math.sin(car.dir),Math.cos(car.dir));
   blow();
   for(const l of all)if(l.mesh.visible)l.update(x,z,jump);
  }
 };
}
