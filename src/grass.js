import * as T from 'three';
import {H,roadHeight} from './height.js';
import {atGetz} from './ditch.js';
import {town,car} from './town.js';
import {winter,december} from './season.js';
import {light,medium} from './device.js';
import {gusts,windTime,blow} from './wind.js';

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
   colour.setHex(winter||december?0xb5a179:next()<.23?0xc1ac61:0x87963f);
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

/**
 * Colour of the lawn at a point, shared by the ground and the blades so that
 * the blades grow out of it: the aerial photograph for each plot, and patches
 * of lush, faded and dry grass that no photograph is sharp enough to show.
 */
export const lawnColour=`
 uniform sampler2D clumps;
 vec3 lawnColour(vec2 p,vec3 aerial){
  // Around zero, one part in tens of metres and one in single metres.
  float broad=texture2D(clumps,p*.0051).r-.5,patches=texture2D(clumps,p.yx*.027).g-.5;
  vec3 local=clamp((aerial-vec3(.18,.20,.25))*1.28+vec3(.24,.34,.12),.10,.83);
  vec3 tone=mix(vec3(.360,.418,.205),local*vec3(.93,.92,.84),.45);
  // Old straw between the green, and deeper green where the soil stays damp.
  tone=mix(tone,vec3(.545,.505,.325),smoothstep(-.02,.42,broad*.8+patches*.75-.5*(local.g-local.r-.08))*.50);
  tone=mix(tone,vec3(.262,.345,.165),smoothstep(.0,.42,-broad*.7-patches*.7)*.55);
  ${december?'tone=mix(tone,vec3(.31,.28,.19),.54);':''}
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
 return (x,z)=>{
  const u=Math.min(w-1.001,Math.max(0,(x-x0)/CELL)),v=Math.min(h-1.001,Math.max(0,(z-z0)/CELL)),i=Math.floor(u),j=Math.floor(v),k=j*w+i,s=u-i,t=v-j;
  const d=(far[k]*(1-s)+far[k+1]*s)*(1-t)+(far[k+w]*(1-s)+far[k+w+1]*s)*t;
  return Math.min(1,Math.max(0,(d-24)/34));
 };
}

// Where the mower does not reach: along roads, ditches and fences. Cells of two metres.
const EDGE=2;
function edges(){
 const [x0,z0,x1,z1]=town.bounds,w=Math.ceil((x1-x0)/EDGE)+1,h=Math.ceil((z1-z0)/EDGE)+1,near=new Uint8Array(w*h);
 const mark=(p,sides)=>{
  for(let i=1;i<p.length;i++){
   const [a,b]=p[i-1],[c,d]=p[i],len=Math.hypot(c-a,d-b);
   if(len<.01)continue;
   const dx=(c-a)/len,dz=(d-b)/len;
   for(let m=0;m<=len;m+=1.4)for(const s of sides){
    const u=Math.round((a+dx*m-dz*s-x0)/EDGE),v=Math.round((b+dz*m+dx*s-z0)/EDGE);
    if(u>=0&&v>=0&&u<w&&v<h)near[v*w+u]=1;
   }
  }
 };
 for(const r of town.roads)if(r.w>=2.4){const s=r.w/2+1.1;mark(r.p,[-s,s])}
 for(const [p,width] of town.streams){const s=width/2+.8;mark(p,[-s-1.6,-s,s,s+1.6])}
 for(const p of town.fences)mark(p,[-.7,.7]);
 for(const [,p] of town.streetYards.fences)mark(p,[-.7,.7]);
 return (x,z)=>{const u=Math.round((x-x0)/EDGE),v=Math.round((z-z0)/EDGE);return u>=0&&v>=0&&u<w&&v<h&&near[v*w+u]===1};
}
/** Smooth noise between 0 and 1 with patches of about `size` metres. */
function cloud(x,z,size){
 const u=x/size,v=z/size,i=Math.floor(u),j=Math.floor(v),s=u-i,t=v-j,a=s*s*(3-2*s),b=t*t*(3-2*t);
 return (hash(i,j)*(1-a)+hash(i+1,j)*a)*(1-b)+(hash(i,j+1)*(1-a)+hash(i+1,j+1)*a)*b;
}

/** Bent blades of a tuft, `parts` pieces each: x,z are metres, y is a share of the height. */
function tuft(blades,spread,width,lean,parts){
 const pos=[],index=[];
 for(let k=0;k<blades;k++){
  const a=k*2.4+.4,c=Math.cos(a),s=Math.sin(a),r=spread*Math.sqrt((k+.4)/blades),turn=a+1.3+k*.7;
  const x=c*r,z=s*r,fx=Math.cos(turn),fz=Math.sin(turn),high=1-.45*(k*.618%1),reach=lean*(.5+k*.37%1),n=pos.length/3;
  for(let p=0;p<parts;p++){
   const t=p/parts,w=width*(1-.35*t);
   for(const side of [-1,1])pos.push(x+fx*reach*t*t-fz*w*side,high*t,z+fz*reach*t*t+fx*w*side);
   if(p)index.push(n+p*2-2,n+p*2-1,n+p*2, n+p*2-1,n+p*2+1,n+p*2);
  }
  pos.push(x+fx*reach,high*.94,z+fz*reach);
  index.push(n+parts*2-2,n+parts*2-1,n+parts*2);
 }
 return {pos,index};
}
/** Three stems with a head each. `head` is 0 on the stem, 1 on the head, plus the number of the plant. */
function flowers(){
 const pos=[],index=[],head=[];
 for(let k=0;k<3;k++){
  const x=Math.cos(k*2.3)*.13*(k+.6),z=Math.sin(k*2.3)*.13*(k+.6),n=pos.length/3;
  pos.push(x-.0035,0,z, x+.0035,0,z, x,1,z);index.push(n,n+1,n+2);
  for(const [a,b,c] of [[0,1,0],[1,0,0],[0,0,1],[-1,0,0],[0,0,-1],[0,-1,0]])pos.push(x+a,1+b,z+c);
  for(let i=0;i<4;i++){const u=n+4+i,v=n+4+(i+1)%4;index.push(n+3,v,u,n+8,u,v)}
  for(let i=0;i<9;i++)head.push(k*2+(i>2?1:0),x,z);
 }
 return {pos,index,head};
}

const hash=(i,j)=>{let r=Math.imul(i,374761393)+Math.imul(j,668265263);r=Math.imul(r^r>>>13,1274126177);return ((r^r>>>16)>>>0)/4294967296};

/**
 * Grass on the lawns around the car: fine blades up close, coarser tufts
 * behind them and flowers in between. Each layer is a square grid that wraps
 * around, so driving on only fills the row that comes into reach.
 * `lawn(x,z)` is null where the ground is not painted yet, false off the
 * lawn, 1 on lawns the map says are kept short and 2 elsewhere.
 */
export function grass(scene,lawn,uniforms){
 if(winter||light||medium)return {update(){},show(){}};
 const open=wilderness(),edge=edges();
 // Uneven patches of long grass: most along the edges, few on open ground, none on lawns kept short.
 const wild=(x,z,kept)=>{
  const patch=.62*cloud(x,z,6.3)+.38*cloud(x+91,z-37,1.9),byEdge=edge(x,z);
  const start=byEdge?(kept?.58:.42):kept?2:.63;
  return Math.max(kept?0:open(x,z)*(.35+.9*patch),Math.min(1,Math.max(0,(patch-start)/.16)));
 };
 const middle={value:new T.Vector2()},time=windTime,auto={value:new T.Vector4()};
 function layer(N,STEP,{pos,index,head},body,near=0,keep=null){
  const HALF=N*STEP/2,at=new Float32Array(N*N*4),cells=new Int32Array(N*N*2).fill(1<<30);
  const geo=new T.InstancedBufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('normal',new T.Float32BufferAttribute(pos.map((_,i)=>i%3===1?1:0),3));
  if(head)geo.setAttribute('head',new T.Float32BufferAttribute(head,3));
  geo.setIndex(index);
  const spots=new T.InstancedBufferAttribute(at,4).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('spot',spots);geo.instanceCount=N*N;
  const material=new T.MeshLambertMaterial({side:T.DoubleSide});material.defines={NO_SNOW:1};
  material.customProgramCacheKey=()=>body+HALF+near;
  material.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,{photo:uniforms.photo,clumps:uniforms.clumps,middle,time,carAt:auto});
   shader.vertexShader=`attribute vec4 spot;${head?'attribute vec3 head;':''}uniform sampler2D photo;uniform vec2 middle;uniform float time;uniform vec4 carAt;varying vec3 blade;\n${gusts}${lawnColour}${lawnBare}`+shader.vertexShader.replace('#include <begin_vertex>',`
    float far=distance(spot.xz,middle);
    float reach=(1.-smoothstep(${(HALF*.7).toFixed(1)},${(HALF*.98).toFixed(1)},far))${near?`*smoothstep(${(near*.6).toFixed(1)},${(near*.85).toFixed(1)},far)`:''}*step(0.,spot.w);
    vec3 transformed=vec3(0.,-1e4,0.);blade=vec3(0.);
    if(reach>.02){
     // The whole part tells how wild the place is, the fraction is random.
     float bent=step(16.,spot.w),meadow=(floor(spot.w)-16.*bent)/15.,r=fract(spot.w),turn=r*6.283,cs=cos(turn),sn=sin(turn);
     vec3 aerial=textureLod(photo,vec2((spot.x+1500.)/4000.,(1350.-spot.z)/3850.),0.).rgb;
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
     transformed.xz+=vec2(.8,.6)*lean*up;up*=1.-.35*lean*lean;
     blade*=1.+y*meadow*(.62*(g-.45)+.26*g*ripple);
     transformed.y+=spot.y+up;
    }`);
   shader.fragmentShader='varying vec3 blade;\n'+shader.fragmentShader.replace('#include <map_fragment>','diffuseColor.rgb=blade;')
    .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);');
  };
  const mesh=new T.Mesh(geo,material);mesh.frustumCulled=false;mesh.receiveShadow=true;scene.add(mesh);
  let ci=1e9,cj=1e9,retry=false,trodden=false;
  // What wheels did to the tufts, kept for when they come back into reach: 1 bent, 2 torn out.
  const down=new Map(),cell=(i,j)=>i*65536+j;
  return {mesh,press(a,b,u,v,half,how){
   const dx=u-a,dz=v-b,l=dx*dx+dz*dz||1e-6;
   for(let j=Math.floor((Math.min(b,v)-half)/STEP);j<=Math.floor((Math.max(b,v)+half)/STEP);j++)for(let i=Math.floor((Math.min(a,u)-half)/STEP);i<=Math.floor((Math.max(a,u)+half)/STEP);i++){
    const r=hash(i,j),x=(i+.1+.8*r)*STEP-a,z=(j+.1+.8*(r*17.3%1))*STEP-b,t=Math.min(1,Math.max(0,(x*dx+z*dz)/l)),k=cell(i,j);
    if((x-dx*t)**2+(z-dz*t)**2>half*half||(down.get(k)||0)>=how)continue;
    down.set(k,how);if(down.size>40000)down.delete(down.keys().next().value);
    const slot=((j%N+N)%N)*N+(i%N+N)%N,w=at[slot*4+3];
    if(cells[slot*2]===i&&cells[slot*2+1]===j&&w>=0){at[slot*4+3]=how===2?-1:w%16+16;trodden=true}
   }
  },update(x,z){
   const i0=Math.floor(x/STEP),j0=Math.floor(z/STEP);
   if(trodden){trodden=false;spots.needsUpdate=true}
   if(i0===ci&&j0===cj&&!retry)return;
   ci=i0;cj=j0;
   let changed=false,waiting=false;
   for(let j=j0-N/2;j<j0+N/2;j++)for(let i=i0-N/2;i<i0+N/2;i++){
    const slot=((j%N+N)%N)*N+(i%N+N)%N;
    if(cells[slot*2]===i&&cells[slot*2+1]===j)continue;
    const r=hash(i,j),u=(i+.1+.8*r)*STEP,v=(j+.1+.8*(r*17.3%1))*STEP,green=lawn(u,v);
    changed=true;
    if(green===null){waiting=true;at[slot*4+3]=-1;cells[slot*2]=1<<30;continue} // tile not painted yet
    cells[slot*2]=i;cells[slot*2+1]=j;
    const free=green?Math.min(1,wild(u,v,green===1)):0,grows=green&&(!keep||keep(u,v,r,free));
    at[slot*4]=u;at[slot*4+2]=v;at[slot*4+3]=grows?Math.floor(free*15)+Math.min(r,.999):-1;
    if(grows){at[slot*4+1]=H(u,v)-.012;const how=down.get(cell(i,j));if(how)at[slot*4+3]=how===2?-1:at[slot*4+3]+16}
   }
   retry=waiting;
   if(changed)spots.needsUpdate=true;
  }};
 }
 const stand=(wide,corners)=>`
     // Height varies in clumps as well as from tuft to tuft.
     float clump=texture2D(clumps,spot.xz*.11).r-.5,sweep=texture2D(clumps,spot.zx*.019).g-.5;
     tall=mix(.055+.07*r,.20+.27*r,meadow)*(1.+1.1*clump)*(1.+meadow*1.25*sweep)*reach*step(bare,.25+.6*r);
     // Here and there a coarser grass has shot up above the rest.
     tall*=1.+.65*step(.86,fract(r*43.7))*(.25+.75*meadow);
     transformed=vec3(position.x*cs-position.z*sn,0.,position.x*sn+position.z*cs);
     transformed.xz*=(${wide}+.5*meadow)*step(.012,tall);transformed.xz+=spot.xz;
     float one=fract(r*17.9+floor(float(gl_VertexID)/${corners}.)*.37);
     // Long blades hang over, each its own way.
     transformed.xz+=vec2(cos(one*40.),sin(one*40.))*y*y*tall*(.25+.45*meadow);
     // The roots sit in the shade. Some blades are bleached at the tip.
     float straw=smoothstep(.72,1.,one)*(.35+.45*meadow);
     vec3 stem=mix(tone*(.92+.34*one),vec3(.64,.59,.40),straw*position.y);
     blade=pow(stem*(.72+.56*position.y),vec3(2.2));`;
 const fine=layer(96,.215,tuft(9,.15,.0052,.06,2),stand('.9',5));
 const coarse=layer(120,.58,tuft(9,.40,.013,.10,1),stand('1.',3),10.3);
 // Dandelions, white clover and daisies in mown lawns. Ox-eye daisies, buttercups, red clover, cornflowers
 // and seed heads in the meadow. Each kind has its own drifts, with a few strangers in them.
 const bloom=december?null:layer(46,.9,flowers(),`
     float kind=fract(r*7.13+floor(head.x*.5)*.21),one=mod(head.x,2.),wide,flat_;
     kind=clamp((texture2D(clumps,spot.xz*.013).g-.26)*2.1+(kind-.5)*.5,0.,.999);
     vec3 petal;
     if(meadow<.34){
      if(kind<.46){petal=vec3(.90,.72,.08);tall=.10;wide=.021;flat_=.007;}
      else if(kind<.78){petal=vec3(.84,.82,.74);tall=.09;wide=.011;flat_=.011;}
      else{petal=vec3(.93,.90,.89);tall=.085;wide=.012;flat_=.004;}
     }else if(kind<.26){petal=vec3(.92,.92,.88);tall=.38;wide=.022;flat_=.006;}
     else if(kind<.44){petal=vec3(.93,.78,.10);tall=.36;wide=.012;flat_=.008;}
     else if(kind<.58){petal=vec3(.70,.36,.55);tall=.30;wide=.014;flat_=.014;}
     else if(kind<.68){petal=vec3(.36,.45,.80);tall=.42;wide=.016;flat_=.008;}
     else{petal=vec3(.62,.54,.34);tall=.44;wide=.009;flat_=.055;}
     tall*=(.75+.5*fract(r*31.7+head.x*.13))*reach*step(bare,.4);
     vec2 root=head.yz,rim=(position.xz-head.yz)*mix(1.,wide,one);
     transformed=vec3(root.x*cs-root.y*sn+rim.x,one*(y-1.)*flat_,root.x*sn+root.y*cs+rim.y);
     transformed.xz=transformed.xz*step(.01,tall)+spot.xz;transformed.y*=step(.01,tall);
     y=mix(y,1.,one); // the head sits on top of the stem whatever its height
     blade=pow(mix(tone*.8,petal*(position.y>1.01?1.05:.86),one),vec3(2.2));`,0,
  (x,z,r,free)=>r*37.7%1<.10+.55*Math.max(0,Math.sin(x*.093+Math.sin(z*.061)*2)*Math.sin(z*.117+Math.sin(x*.047)*2))+.38*free);
 const all=bloom?[fine,coarse,bloom]:[fine,coarse];
 let shown=true;
 return {
  /** A wheel of `half` a width went from [a,b] to [u,v]: the blades lie down, or are gone when `how` is 2. */
  press(a,b,u,v,half,how){for(const l of all)l.press(a,b,u,v,half+(l===fine?.03:.10),how)},
  /** `quality` is the share of the full picture size this computer keeps up with. A slow one loses the fine blades first. */
  show(quality){shown=quality>.75;for(const l of all)l.mesh.visible=shown&&(l===coarse||quality>.87)},
  update(x,z){
   if(!shown)return;
   middle.value.set(x,z);auto.value.set(car.x,car.z,Math.sin(car.dir),Math.cos(car.dir));
   blow();
   for(const l of all)if(l.mesh.visible)l.update(x,z);
  }
 };
}
