import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Cloth, belt, shoes, sole, cut from knee down and rise of cuff.
const styles=[
 [0x23252a,0x231e1a,0x251e19,0x161414,.87,.018],
 [0x20232b,0x242222,0x27282c,0x938e86,.74,.035],
 [0x7895b1,0x513524,0x181a20,0x131318,.72,.041],
 [0x2a2a2f,0x32271f,0x39322f,0x262428,.80,.028],
 [0x1d2128,0x141416,0x16171b,0x100f10,.83,.021],
 [0x91836b,0x443020,0x624638,0x35312d,.80,.028]
];
const smooth=T.MathUtils.smoothstep;

// Retain the skinned legs of the worksuit and ease the bib into the waistband.
// The low, separate island in the atlas is a brass stud from the bib.
function cut(g,width,depth,fit,cuff){
 const {position:p,skinIndex:b,skinWeight:w,uv}=g.attributes,ix=g.index.array,tris=[];
 for(let i=0;i<ix.length;i+=3){
  const a=ix[i],d=ix[i+1],e=ix[i+2];
  const low=Math.min(p.getY(a),p.getY(d),p.getY(e));
  if(low>1.063||low>1&&uv.getY(a)<.2)continue;
  tris.push(a,d,e);
 }
 g.setIndex(tris);
 for(let i=0;i<p.count;i++){
  const y=p.getY(i),x=p.getX(i),z=p.getZ(i),sg=Math.sign(x);
  if(y>1.23)continue;
  const waist=smooth(y,.826,1.049);
  const a=Math.atan2(x/.20,(z-.018)/.164);
  const leg=(1-smooth(y,.44,.89))*(.74+.26*smooth(y,.075,.19));
  const k=(fit-1)*leg;
  const axis=.216-.098*y,front=.008+.014*smooth(y,.34,.56);
  // A little slack remains at the ankle. Keep the hem on top of the instep.
  const hang=cuff*(1-smooth(y,.073,.28))*(.95+.1*sg);
  // The original overalls have room for a padded lining and a very short
  // rise. Carry a straighter side seam down from the belt to the thigh.
  const hip=smooth(y,.51,.81),inset=.027*hip*smooth(Math.abs(x),.073,.21);
  const rise=.037*(1-smooth(Math.abs(x),.005,.091))*(1-smooth(Math.abs(y-.837),.01,.108));
  const X=x+(x-sg*axis)*k-sg*inset,Z=z+(z-front)*k-.09*hip*z;
  p.setXYZ(i,T.MathUtils.lerp(X,(width-.002)*Math.sin(a),waist),
   Math.min(y+hang-rise,1.075),T.MathUtils.lerp(Z,.002+(depth-.002)*Math.cos(a),waist));
  if(y>=1.029){b.setXYZW(i,0,0,0,0);w.setXYZW(i,1,0,0,0)}
 }
 p.needsUpdate=b.needsUpdate=w.needsUpdate=true;
}

// Only the boot shafts extend above the ankle. Keep the leather under the
// narrower legs, even when the shin bends forward over the laces.
function fitAnkles(g){
 const p=g.attributes.position;
 for(let i=0;i<p.count;i++){
  const y=p.getY(i),x=p.getX(i),z=p.getZ(i);
  if(y<.092)continue;
  const centre=Math.sign(x)*(.216-.098*y),k=.53*smooth(y,.092,.164);
  p.setX(i,T.MathUtils.lerp(x,centre,k));
  p.setZ(i,T.MathUtils.lerp(z,.008,k));
 }
 p.needsUpdate=true;
}

const cloth=`
 {
  vec3 q=vCut*1000.;
  float x=abs(q.x),y=q.y,axis=216.-.098*y,lateral=x-axis;
  float front=smoothstep(-20.,80.,q.z),back=smoothstep(-25.,70.,-q.z);
  float outer=smoothstep(18.,65.,lateral),side=sign(q.x);
  float weave=sin(q.x*4.+q.z*3.+q.y*2.);
  float lightness=clamp(.65+diffuseColor.g*12.,.58,1.52);
  // Wear across the lap, pale ridges on the folds, and the nap of the twill.
  float fade=exp(-pow2((y-680.)/220.)-pow2(lateral/70.))*front;
  float folds=exp(-pow2((y-507.)/69.))+exp(-pow2((y-165.)/63.))+
    .65*exp(-pow2((y-865.)/56.));
  float wave=y*.104+q.x*.023+q.z*.032+side*.54+sin(y*.056+q.z*.01)*1.3;
  float crease=sin(wave)-.53*sin(wave*2.+1.1);
  vec3 c=clothDye*lightness*(1.+fade*.25+folds*crease*.12+weave*.055*(1.-smoothstep(.15,.55,fwidth(q.y))));
  c*=mix(.66,1.,smoothstep(8.,66.,x));
  c*=1.-.24*smoothstep(984.,1053.,y);
  // Outside seam, pressed crease, hip pockets, fly and turned hem.
  float seam=abs(q.z-6.+.009*(y-500.));
  float line=max(.71*outer*exp(-pow2(seam/2.5)),.55*exp(-pow2((y-cuffAt)/2.)));
  float pocket=abs(x-112.-(1044.-y)*.58);
  line=max(line,exp(-pow2(pocket/2.3))*front*smoothstep(940.,962.,y));
  line=max(line,exp(-pow2((q.x-8.)/2.))*front*smoothstep(907.,948.,y));
  float rear=max(abs(x-90.)-51.,abs(y-950.-.09*lateral)-3.);
  line=max(line,back*(1.-smoothstep(-2.,2.,rear)));
  c*=1.-.38*line;
  c+=vec3(.035,.025,.014)*outer*exp(-pow2((seam-4.)/1.35))*step(.25,fract(y*.22));
  float press=exp(-pow2(lateral/5.))*front*(1.-smoothstep(830.,890.,y));
  c*=1.+press*.16;
  #ifdef TORN_DENIM
   float rip=y-(side>0.?539.:514.)+.12*lateral+2.2*sin(x*.37)+.9*sin(x*1.07);
   float gap=abs(rip)/(side>0.?13.:7.)+pow2(lateral/48.);
   float fray=(1.-smoothstep(1.05,1.7,gap))*front;
   c=mix(c,vec3(.61,.67,.67),fray*.81);
   vec3 through=mix(vec3(.26,.093,.058),vec3(.64,.33,.23),smoothstep(-12.,10.,-rip));
   float thread=smoothstep(.70,.93,sin(y*2.35+.19*sin(q.x*.1)+.09*lateral));
   c=mix(c,mix(through,vec3(.76,.71,.61),thread),front*(1.-smoothstep(.76,1.,gap)));
  #endif
  diffuseColor.rgb=c;
 }
`;
const leather=`
 {
  vec3 q=vCut*1000.;
  float z=q.z,x=abs(q.x)-207.,y=q.y;
  float lit=clamp(.68+diffuseColor.r*24.,.54,1.48);
  float tread=1.-smoothstep(16.,19.,y-.08*max(0.,z-166.));
  float welt=exp(-pow2((y-20.-.08*max(0.,z-166.))/2.2));
  float laces=(1.-smoothstep(17.,22.,abs(x)))*smoothstep(52.,62.,z)*(1.-smoothstep(112.,122.,z))*smoothstep(54.,70.,y);
  float crossTie=pow2(sin((z+.27*abs(x))*.245));
  float cap=exp(-pow2((z-149.-.006*x*x)/1.8))*(1.-tread);
  vec3 upper=shoeDye*lit*(1.-.34*cap+laces*(1.55*crossTie-.62));
  upper*=1.-.48*smoothstep(68.,115.,y);
  diffuseColor.rgb=mix(upper,soleDye*(.9+.07*sin(z*.44)),tread)+vec3(.016,.012,.008)*welt;
 }
`;

function finish(m,fragment,values){
 m.customProgramCacheKey=()=>fragment===cloth?'team-jeans':'team-shoes';
 m.onBeforeCompile=s=>{
  const declarations=['varying vec3 vCut;'];
  for(const [name,value] of Object.entries(values)){
   s.uniforms[name]={value};
   declarations.push('uniform '+(typeof value==='number'?'float':'vec3')+' '+name+';');
  }
  s.vertexShader='varying vec3 vCut;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vCut=position;');
  s.fragmentShader=declarations.join('\n')+'\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n'+fragment);
  if(fragment===cloth){
   // The blue channel in these normal maps carries roughness.
   const normal=T.ShaderChunk.normal_fragment_maps.replace(/vec3 mapN = [^;]*;/,'vec3 mapN;mapN.xy=texture2D(normalMap,vNormalMapUv).xy*2.-1.;mapN.z=sqrt(max(.05,1.-dot(mapN.xy,mapN.xy)));');
   s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',normal)
    .replace('#include <opaque_fragment>','outgoingLight=totalDiffuse+.34*totalSpecular;\n#include <opaque_fragment>');
  }
 };
}

// Curved band, belt loops, overlapping end, tongue and brushed metal frame.
// Each batch is rigidly attached to the pelvis of the existing skeleton.
function belt(root,skeleton,width,depth,index,dye,hide){
 const matte=[],metal=[];
 function add(part,g,color){
  const c=new T.Color(color),p=g.attributes.position,rgb=[];
  for(let i=0;i<p.count;i++)rgb.push(c.r,c.g,c.b);
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));part.push(g);
 }
 function band(a,b,base,h,offset,t,color){
  const g=new T.BoxGeometry(b-a,h,t,Math.max(3,Math.ceil((b-a)*16)),1,1),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
   const angle=p.getX(i)+(b+a)*.5,r=p.getZ(i)+offset;
   p.setXYZ(i,(width+r)*Math.sin(angle),base+p.getY(i),.002+(depth+r)*Math.cos(angle));
  }
  g.computeVertexNormals();add(matte,g,color);
 }
 band(-Math.PI,Math.PI,1.065,.044,-.002,.01,dye);
 band(-Math.PI,Math.PI,1.065,.033,.004,.006,hide);
 band(-.84,.12,1.065,.031,.009,.005,hide);
 for(const a of [-2.57,-1.47,-.44,.44,1.47,2.57])band(a-.04,a+.04,1.065,.045,.009,.009,dye);
 const silver=index===5?0x967649:0xa7a39a;
 const bar=(x,y,w,h,t)=>add(metal,new T.BoxGeometry(w,h,.007).translate(x,1.065+y,depth+t),silver);
 for(const s of [-1,1]){bar(s*.026,0,.005,.041,.016);bar(0,s*.018,.051,.005,.016)}
 bar(0,0,.05,.0035,.018);
 for(const [list,shine] of [[matte,0],[metal,.75]]){
  const g=mergeGeometries(list),n=g.attributes.position.count;
  const weights=new Float32Array(n*4);for(let i=0;i<n;i++)weights[4*i]=1;
  g.setAttribute('skinWeight',new T.BufferAttribute(weights,4));
  g.setAttribute('skinIndex',new T.BufferAttribute(new Uint8Array(n*4),4));
  const m=new T.MeshStandardMaterial({vertexColors:true,metalness:shine,roughness:shine?.36:.71});
  m.defines.NO_SNOW=1;
  const mesh=new T.SkinnedMesh(g,m);mesh.bind(skeleton,new T.Matrix4());
  mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=mesh.userData.moves=true;
  root.add(mesh);
 }
}

export function trousers(index,actor){
 const root=new T.Group(),pants=actor.group.getObjectByName('gatis clothes'),shoes=actor.group.getObjectByName('gatis shoes');
 const [dye,hide,shoe,sole,fit,cuff]=styles[index],tucked=[0,4,5].includes(index);
 const width=tucked?.176:.168,depth=tucked?.129:.121;
 cut(pants.geometry,width,depth,fit,cuff);
 if(index===2)pants.material.defines.TORN_DENIM=1;
 pants.material.roughness=.95;
 pants.material.normalScale.setScalar(index===2?.89:.64);
 finish(pants.material,cloth,{clothDye:new T.Color(dye),cuffAt:(cuff+.097)*1000});
 fitAnkles(shoes.geometry);
 shoes.material.roughness=[.48,.76,.9,.72,.39,.61][index];
 finish(shoes.material,leather,{shoeDye:new T.Color(shoe),soleDye:new T.Color(sole)});
 belt(root,pants.skeleton,width,depth,index,dye,hide);
 return root;
}
