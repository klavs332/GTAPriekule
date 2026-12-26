import {asset} from '../stream.js';
// The people of the film scenes, built by tools/film_actors.py (sources and licences: src/film/actors/LICENSE.txt).
//
// Rest pose: standing, feet on y=0, face to +Z, arms hanging about 40 degrees out from the body with the palms in, elbows a little bent.
// Every bone keeps that pose in userData.rest (local quaternion) and userData.at (local position).
// Axes, in rest: +Y runs along the bone to the next joint and +X is the hinge. Turning by +X bends the joint the natural way:
//   spine, neck, head nod forwards; Arm and UpLeg swing forwards; ForeArm, Leg and fingers fold; Hand bends to the palm; Foot lifts its toes.
//   +Y twists around the bone, +Z leans sideways. On the right side Y and Z are not mirrored; pose() below mirrors them.
// So: bone.quaternion.copy(bone.userData.rest).multiply(new T.Quaternion().setFromEuler(new T.Euler(bend,twist,side))).
import * as T from 'three';
import {light} from '../device.js';
import {gatisEyes} from './gatis-eyes.js';
import {workwear} from './gatis-workwear.js';
import {gatisHair} from './gatis-hair.js';
import {faceMap,gatisSkin,roundEars} from './gatis-skin.js';

const load={gatis:()=>import('./actors/gatis.bin'),tomass:()=>import('./actors/tomass.bin'),
 vija:()=>import('./actors/vija.bin'),velta:()=>import('./actors/velta.bin'),arvids:()=>import('./actors/arvids.bin'),eduards:()=>import('./actors/eduards.bin'),eriks:()=>import('./actors/eriks.bin'),klavs:()=>import('./actors/klavs.bin')};
const FACE=['jaw','closed','round','wide','bite','tongue','smile','press','sneer','browDown','browUp','browInner','squint','blink'];
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));

// --- the file ------------------------------------------------------------------
const inflate=async bytes=>new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
/** Reads the byte planes written by pack() in the builder. */
function reader(b){
 let at=0;
 return (Kind,rows,wide,delta)=>{
  const size=Kind.BYTES_PER_ELEMENT,out=new Kind(rows*wide);
  for(let k=0;k<wide;k++){
   for(let i=0;i<rows;i++)out[i*wide+k]=size===1?b[at+i]:b[at+i]|b[at+rows+i]<<8;
   at+=rows*size;
   if(delta)for(let i=1;i<rows;i++)out[i*wide+k]+=out[(i-1)*wide+k];
  }
  return out;
 };
}
function pointNormals(p,tris,pair,out=new Float32Array(p.length)){
 out.fill(0);
 for(let t=0;t<tris.length;t+=3){
  const a=pair[tris[t]]*3,b=pair[tris[t+1]]*3,c=pair[tris[t+2]]*3;
  const ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2];
  const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;
  for(const i of [a,b,c]){out[i]+=x;out[i+1]+=y;out[i+2]+=z}
 }
 for(let i=0;i<out.length;i+=3){const l=Math.hypot(out[i],out[i+1],out[i+2])||1;out[i]/=l;out[i+1]/=l;out[i+2]/=l}
 return out;
}
function geometry(row,read,info,profile){
 let v=row.vertices;
 const {points:n,span,at}=row,q=read(Uint16Array,n,3,true),bones=read(Uint8Array,n,4),shares=read(Uint8Array,n,4);
 let pair=read(Uint16Array,v,1,true),st=read(Uint16Array,v,2,true),tris=read(Uint16Array,row.triangles*3,1,true);
 let own=row.normal&&read(Int8Array,v,3),tint=row.color,color=tint&&read(Uint8Array,v,tint);
 const p=new Float32Array(n*3);for(let i=0;i<p.length;i++)p[i]=q[i]/65535*span+at[i%3];
 if(info.name==='gatis'&&row.material==='skin')roundEars(p,tris,pair);
 if(profile&&row.material==='hair'){
  // Keep the facial hair cards, dropping the old scalp before expanding
  // the morph targets. The packed strands have a unique point per vertex.
  tris=profile.groom(row,p,st,tris,color);
  const used=Array.from(new Set(tris)),index=new Uint16Array(v);
  used.forEach((source,i)=>index[source]=i);
  const compact=(a,size)=>{
   const dst=new a.constructor(used.length*size);
   for(let i=0;i<used.length;i++)for(let d=0;d<size;d++)dst[i*size+d]=a[used[i]*size+d];
   return dst;
  };
  pair=compact(pair,1);own=compact(own,3);st=compact(st,2);color=compact(color,tint);
  v=used.length;tris=tris.map(i=>index[i]);row.name='facial hair';row.material='lash';
 }
 profile?.shape(p,row,row.name==='facial hair'?pair:null);
 const wide=(a,k,Kind=Float32Array)=>{const o=new Kind(v*k);for(let i=0;i<v;i++)for(let j=0;j<k;j++)o[i*k+j]=a[pair[i]*k+j];return o};
 const g=new T.BufferGeometry(),normal=own?null:pointNormals(p,tris,pair);
 g.setAttribute('position',new T.BufferAttribute(wide(p,3),3));
 g.setAttribute('normal',own?new T.BufferAttribute(own,3,true):new T.BufferAttribute(wide(normal,3),3));
 const uv=new Float32Array(v*2);for(let i=0;i<v*2;i++)uv[i]=st[i]/65535*row.uv[2+i%2]+row.uv[i%2];
 g.setAttribute('uv',new T.BufferAttribute(uv,2));
 g.setAttribute('skinIndex',new T.BufferAttribute(wide(bones,4,Uint8Array),4));
 g.setAttribute('skinWeight',new T.BufferAttribute(wide(shares,4,Uint8Array),4,true));
 if(color)g.setAttribute('color',new T.BufferAttribute(Float32Array.from(color,(c,i)=>i%4===3&&tint===4?c/255:(c/255)**2.2),tint));
 g.setIndex(new T.BufferAttribute(tris,1));
 if(row.morphs.length){
  const moves={},pos=[],nor=[],bent=new Float32Array(n*3),moved=new Float32Array(n*3);
  for(const [name,count,big] of row.morphs){
   const use=read(Uint16Array,count,1,true),d=read(Int16Array,count,3,true),full=new Float32Array(n*3);
   // The smile pulls to one side. Work on the beard, lashes and brows as well as
   // the face beneath, before computing the normals for the moving skin.
   const bias=(info.name==='gatis'?1:-1)*({smile:profile ? .09 : .27,browUp:-.39,browDown:.13,sneer:.21}[name]||0);
   for(let i=0;i<count;i++){
    const at=use[i]*3,scale=big/32000*(1+bias*clamp(p[at]/.028,-1,1));
    for(let k=0;k<3;k++)full[at+k]=d[i*3+k]*scale;
   }
   moves[name]=full;
  }
  g.userData.shapes=info.morphs.filter(n=>moves[n]);
  for(const name of g.userData.shapes){
   const d=moves[name];pos.push(new T.BufferAttribute(wide(d,3),3));
   if(own||light)continue; // a weak phone lights a moving face as if it were at rest, for half the memory
   for(let i=0;i<p.length;i++)moved[i]=p[i]+d[i];pointNormals(moved,tris,pair,bent);for(let i=0;i<p.length;i++)bent[i]-=normal[i];
   nor.push(new T.BufferAttribute(wide(bent,3),3));
  }
  g.morphAttributes.position=pos;if(nor.length)g.morphAttributes.normal=nor;g.morphTargetsRelative=true;
 }
 return g;
}

// --- looks ---------------------------------------------------------------------
// Soft shadows where daylight cannot reach. Paint the rest pose once so the colour
// follows the moving skin. All distances are relative to the centres of the eyes.
function complexion(g,eyes,beard){
 if(g.hasAttribute('color'))return;
 const [a,b]=eyes.map(e=>e.getWorldPosition(new T.Vector3())),half=a.distanceTo(b)*.5,mid=a.lerp(b,.5);
 const p=g.attributes.position,rgb=new Uint8Array(p.count*3).fill(255);
 for(let i=0;i<p.count;i++){
  const y=(p.getY(i)-mid.y)/half,z=(p.getZ(i)-mid.z)/half,x=Math.abs(p.getX(i)-mid.x)/half;
  if(y>3||y< -4.5||x>2.8||z< -2.6)continue;
  const spot=(u,v,w,h)=>Math.exp(-(((x-u)/w)**2+((y-v)/h)**2));
  const front=T.MathUtils.smoothstep(z,-1.3,.12),socket=spot(1,.15,.65,.41),nose=spot(.24,-1.54,.35,.15);
  const smile=spot(.78,-2.16,.19,.4),lip=spot(0,-2.69,.55,.19),temple=spot(1.95,.5,.5,1.08);
  const shade=front*(.35*socket+.41*nose+.14*smile+.21*lip)+.19*temple;
  const flush=front*(.85*spot(1.28,-.88,.59,.56)+.6*spot(0,-1.26,.39,.33))+.7*spot(2.35,-.67,.31,.66);
  const jaw=beard?front*.31*spot(1.12,-2.97,1.24,.86):0;
  rgb[i*3]=255*clamp(1-shade-jaw);
  rgb[i*3+1]=255*clamp(1-1.11*shade-.17*flush-jaw);
  rgb[i*3+2]=255*clamp(1-1.05*shade-.13*flush-jaw*.86);
 }
 g.setAttribute('color',new T.BufferAttribute(rgb,3,true));
}
const chunk=(shader,name,edit)=>{shader.fragmentShader=shader.fragmentShader.replace(`#include <${name}>`,edit(T.ShaderChunk[name]))};
/** Marks a material as ours: no settled snow, and a shader of its own. */
function own(m,key,edit){m.defines={...m.defines,NO_SNOW:1};if(edit){m.onBeforeCompile=edit;m.customProgramCacheKey=()=>'actor-'+key}return m}
// Light creeps a little past the edge of the shadow in skin, and comes out red.
const softEdge=s=>chunk(s,'lights_physical_pars_fragment',c=>c.replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert',
 'float bend=dot(geometryNormal,directLight.direction);reflectedLight.directDiffuse+=mix(vec3(dotNL),clamp((bend+vec3(.34,.13,.09))/(1.+vec3(.34,.13,.09)),0.,1.),.75)*directLight.color*BRDF_Lambert'));
/** The neck lies in the shade of the chin and the collar. `at.value`: height of the head joint at rest. */
const neckShade=at=>s=>{
 s.uniforms.headAt=at;
 s.vertexShader='uniform float headAt;varying float vNeck;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vNeck=(1.-smoothstep(headAt-.045,headAt+.015,position.y))*step(headAt-.3,position.y)*step(abs(position.x),.17);');
 s.fragmentShader='varying float vNeck;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.rgb*=.88-.46*vNeck;');
 skinLook(s);
};
const skinLook=s=>{softEdge(s);chunk(s,'normal_fragment_maps',c=>c.replace('dHdxy_fwd()','dHdxy_fwd()*smoothstep(.12,.5,abs(dot(normalize(vViewPosition),normal)))'))};
// Both faces of a hair ribbon take the light of the head beneath.
const bothSides=s=>{
 chunk(s,'normal_fragment_begin',c=>c.replace(/float faceDirection = [^;]*;/,'float faceDirection=1.;'));
 // the roots stand in the skin: ask for the shadow a little above it
 s.vertexShader=s.vertexShader.replace('#include <shadowmap_vertex>','#ifdef USE_SHADOWMAP\n worldPosition.xyz+=inverseTransformDirection(transformedNormal,viewMatrix)*.014;\n#endif\n#include <shadowmap_vertex>');
};

function materials(pic,info,profile){
 const std=(o,key,edit)=>own(new T.MeshStandardMaterial(o),key,edit);
 const seam=s=>{ // the garments' normal map carries roughness in blue
  chunk(s,'map_fragment',c=>c+'\n diffuseColor.rgb=diffuseColor.rgb*1.1+vec3(.011,.012,.013);'); // worn black still shows its folds
  chunk(s,'roughnessmap_fragment',()=>'float roughnessFactor=roughness*texture2D(normalMap,vNormalMapUv).b;');
  chunk(s,'normal_fragment_maps',c=>c.replace(/vec3 mapN = [^;]*;/,'vec3 mapN;mapN.xy=texture2D(normalMap,vNormalMapUv).xy*2.-1.;mapN.z=sqrt(max(.05,1.-dot(mapN.xy,mapN.xy)));'));
 };
 return {
  // The mesh is in metres. Only a fraction of a millimetre separates the pores from the skin.
  skin:own(new T.MeshPhysicalMaterial({map:pic.skin,vertexColors:true,bumpMap:pic.detail,bumpScale:.004,roughnessMap:pic.detail,roughness:1.08,specularIntensity:.55,envMapIntensity:.82}),'skin',neckShade(info.headAt)),
  hair:std({map:pic.hair,vertexColors:true,side:T.DoubleSide,alphaTest:.5,roughness:.6,envMapIntensity:.6},'hair',bothSides),
  // the soft ends of the hair, blended over the solid part; lashes are all soft
  lash:std({map:pic.hair,vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,depthFunc:T.LessDepth,alphaTest:.02,roughness:.6,envMapIntensity:.6},'hair',bothSides),
  ...(pic.wig?{wig:std({map:pic.wig,side:T.DoubleSide,alphaTest:.42,roughness:.62,envMapIntensity:.6},'hair',bothSides)}:{}),
  mouth:std({map:pic.mouth,roughness:.28,color:0xd8d0cc,envMapIntensity:.35}),
  cloth:(!profile||profile.badge)&&info.name==='gatis'?workwear(pic,std,seam,profile?.badge):std({map:pic.cloth,normalMap:pic.clothn,roughness:1,side:T.DoubleSide,normalScale:new T.Vector2(1.2,1.2)},'cloth',seam),
  leather:std({map:pic.leather,roughness:info.name==='gatis'?.72:.38}),
  frame:std({color:0x08080a,roughness:.22,side:T.DoubleSide}),
  gold:std({color:0xd9a441,metalness:1,roughness:.24}),
  lens:glint(.55),
 };
}
/** Only the shine of clear glass or water, added to what lies behind. */
function glint(strength){
 return own(new T.MeshPhysicalMaterial({color:0,roughness:.04,specularIntensity:strength,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false,envMapIntensity:strength}),'glint'+strength,s=>{
  // a small bright sky in the wet, so that eyes live in the shade too
  // The bright edge of the car window is low enough to show beneath the upper lid.
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`vec3 sky=reflect(-normalize(vViewPosition),normal),up=normalize(vec3(-.27,.13,.95));
  outgoingLight+=vec3(${(strength*.9).toFixed(3)})*smoothstep(.977,.997,dot(sky,up))*min(1.,dot(ambientLightColor,vec3(.4))+.64);
  #include <opaque_fragment>`);
 });
}
function pictureOf(c){const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
/** An iris as seen from the front, drawn with u around and v from the pupil to the back of the eye. */
function irisPicture([r,g,b]){
 const c=document.createElement('canvas');c.width=512;c.height=256;const x=c.getContext('2d'),rgb=(k,a=1)=>`rgba(${[r,g,b].map(v=>Math.round(clamp(v*k)*255))},${a})`;
 let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
 x.fillStyle='#d2c8bf';x.fillRect(0,0,512,256); // sclera below y=96 px, iris above
 for(let i=0;i<70;i++){let a=rnd()*512,y=256;x.strokeStyle=`rgba(190,70,60,${.05+rnd()*.13})`;x.lineWidth=.5+rnd();x.beginPath();x.moveTo(a,y);while(y>125+rnd()*70){y-=9;a+=(rnd()-.5)*12;x.lineTo(a,y)}x.stroke()}
 const pink=x.createLinearGradient(0,256,0,110);pink.addColorStop(0,'rgba(214,130,115,.75)');pink.addColorStop(.5,'rgba(224,165,150,.22)');pink.addColorStop(1,'rgba(230,220,215,0)');x.fillStyle=pink;x.fillRect(0,100,512,156);
 const h=x.createLinearGradient(0,0,0,100);h.addColorStop(0,'#030303');h.addColorStop(.34,'#050505');h.addColorStop(.38,rgb(.55));h.addColorStop(.52,rgb(1.12));h.addColorStop(.8,rgb(.85));h.addColorStop(.93,rgb(.38));h.addColorStop(1,rgb(.45,0));x.fillStyle=h;x.fillRect(0,0,512,100);
 for(let i=0;i<520;i++){const a=rnd()*512,y=36+rnd()*26,l=14+rnd()*34;x.strokeStyle=rnd()<.6?rgb(1.75,.10+rnd()*.32):rgb(.4,.12+rnd()*.3);x.lineWidth=.5+rnd()*1.6;x.beginPath();x.moveTo(a,y);x.lineTo(a+(rnd()-.5)*7,Math.min(92,y+l));x.stroke()}
 return pictureOf(c);
}
/** Eyeball with a flat iris behind a bulging cornea. */
function eyeball(r,map,shade){
 const lathe=(rows,seg=40)=>{const p=[],uv=[],ix=[];rows.forEach(([a,z,v])=>{for(let i=0;i<=seg;i++){const t=i/seg*Math.PI*2;p.push(Math.cos(t)*a*r,Math.sin(t)*a*r,z*r);uv.push(i/seg,v)}});
  for(let j=0;j<rows.length-1;j++)for(let i=0;i<seg;i++){const a=j*(seg+1)+i,b=a+seg+1;ix.push(a,b,a+1,b,b+1,a+1)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g};
 const lim=.43,ball=[[.0001,.875,1],[.145,.875,1-34/256],[.176,.875,1-40/256],[.37,.885,1-86/256],[lim,Math.sqrt(1-lim*lim),1-100/256]],wet=[];
 for(let i=1;i<=14;i++){const t=Math.asin(lim)+(2.1-Math.asin(lim))*i/14;ball.push([Math.sin(t),Math.cos(t),1-(100+156*i/14)/256])}
 for(let i=0;i<=20;i++){const t=i/20*1.5,a=Math.sin(t);wet.push([Math.max(1e-4,a)*1.004,Math.cos(t)*1.004+.085*Math.pow(clamp(1-(a/.56)**2),1.35),0])}
 const eye=new T.Group(),lid={value:new T.Vector2()};
 const white=own(new T.MeshStandardMaterial({map,roughness:.42,envMapIntensity:.6}),'eye'+r.toFixed(5),s=>{ // the lids shade the ball, wherever it looks
  s.uniforms.turn=lid;s.vertexShader='uniform vec2 turn;varying float vLid;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  vLid=(position.y*cos(turn.y)+position.z*sin(turn.y))/${r.toFixed(5)};`);
  s.fragmentShader='varying float vLid;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.rgb*=mix(1.,.3,smoothstep(-.1,.3,vLid))*mix(1.,.6,smoothstep(.02,.3,-vLid));');
 });
 eye.add(new T.Mesh(lathe(ball),white),new T.Mesh(lathe(wet),shade));eye.userData.turn=lid;return eye;
}

// --- poses ---------------------------------------------------------------------
const grip=(a,b=a)=>Object.fromEntries(['Left','Right'].flatMap(s=>['Index','Middle','Ring','Pinky'].flatMap((f,i)=>[1,2,3].map(k=>[s+'Hand'+f+k,[(s==='Left'?a:b)*(k===1?.9+i*.06:1.05)]]))));
/** [bend, twist, side] in radians for some joints; twist and side are mirrored, so + is inwards for twist and outwards for side on both. */
export const POSES={
 stand:{LeftShoulder:[0,0,-.07],RightShoulder:[0,0,-.07],LeftArm:[-.1,0,-.62],RightArm:[-.1,0,-.62],LeftForeArm:[-.1],RightForeArm:[-.1],LeftHand:[.05],RightHand:[.05],LeftUpLeg:[0,0,-.07],RightUpLeg:[0,0,-.07],LeftFoot:[0,0,.07],RightFoot:[0,0,.07],...grip(.22)},
 sit:{Spine:[-.1],Spine1:[.04],Neck:[.06],LeftUpLeg:[1.42,0,.1],RightUpLeg:[1.42,0,.1],LeftLeg:[1.15],RightLeg:[1.15],LeftFoot:[-.1],RightFoot:[-.1],LeftArm:[.62,0,-.42],RightArm:[.62,0,-.42],LeftForeArm:[.5],RightForeArm:[.5],...grip(.4)},
};

const cast={};
/** Gives the pictures and shapes back with the last actor that uses them: together they are heavier than ten cars. */
function release(id,{parts,pic}){
 if(--cast[id].users)return;
 delete cast[id];
 for(const {geometry} of parts)geometry.dispose();
 for(const t of Object.values(pic)){t.dispose();t.image?.close?.()}
}
/** Builds an actor. Nothing is unpacked before the first call; the pictures and shapes are shared with the others alive. */
export async function castActor(id,profile){
 if(!load[id])throw Error('Nezināms aktieris: '+id);
 // A portrait has different geometry from the actor and from other portraits.
 const key=profile?Symbol():id;
 const one=cast[key]??={users:0,made:unpack(id,profile)};one.users++;
 let made;try{made=await one.made}catch(e){if(cast[key]===one)delete cast[key];throw e}
 const {info,parts,pic}=made;let gone=false;
 info.headAt={value:1.6};const look3=materials(pic,info,profile),group=new T.Group(),bones={},list=[];group.name=id;
 if(id==='gatis')gatisHair(look3);
 for(const [name,parent,x,y,z,...q] of info.bones){
  const b=new T.Bone();b.name=name;b.position.set(x,y,z);b.quaternion.fromArray(q);b.userData.rest=b.quaternion.clone();b.userData.at=b.position.clone();
  bones[name]=b;list.push(b);(parent<0?group:list[parent]).add(b);
 }
 group.updateMatrixWorld(true);
 const skeleton=new T.Skeleton(list),faces=[],glass=glint(1);
 for(const {row,geometry:g} of parts.flatMap(p=>p.row.name==='hair'?[p,{...p,row:{name:'hair ends',material:'lash',soft:p.row.soft}}]:[p])){
  const m=new T.SkinnedMesh(g,look3[row.material]);m.name=id+' '+row.name;m.bind(skeleton,new T.Matrix4());m.frustumCulled=false;
  m.castShadow=!/lens|lash|hair/.test(row.name);m.receiveShadow=row.name!=='lens';m.userData.moves=true;group.add(m);if(g.userData.shapes){m.userData.shapes=g.userData.shapes;faces.push(m)}
  if(row.name.startsWith('hair')){
   // Gatis also blends the tips of the long locks over the opaque roots.
   const [from,count]=row.name==='hair'?[0,row.soft[1]*3]:[id==='gatis'?0:row.soft[0]*3,Infinity];
   m.onBeforeRender=()=>g.setDrawRange(from,count);
  }
  if(g.userData.shapes?.includes('hangLeft'))m.onBeforeRender=m.onBeforeShadow=()=>hang(m);
 }
 const eyes=info.eyes.map(([x,y,z,r])=>{const e=eyeball(r,pic.iris,glass);e.position.set(x,y,z);e.rotation.order='YXZ';bones.Head.add(e);return e});
 const lids=id==='gatis'?gatisEyes(eyes,profile?.iris):null;
 const creases=pic.portrait?gatisSkin(look3.skin,pic.portrait,profile?.index):null;
 const now={};let gaze=0;
 // Shoulders of hanging and of raised arms have shapes of their own, faded in by where the arm points from the chest. Works with any way of posing.
 const chestUp=new T.Vector3(),chestSide=new T.Vector3(),armWay=new T.Vector3();
 function hang(m){
  chestUp.setFromMatrixColumn(bones.Spine2.matrixWorld,1).normalize();chestSide.setFromMatrixColumn(bones.Spine2.matrixWorld,0).normalize();
  for(const s of ['Left','Right']){armWay.setFromMatrixColumn(bones[s+'Arm'].matrixWorld,1).normalize();const rise=armWay.dot(chestUp),put=(n,k)=>{const i=m.userData.shapes.indexOf(n+s);if(i>=0)m.morphTargetInfluences[i]=k};
   put('hang',T.MathUtils.smoothstep(-rise,.74,.985));put('raise',T.MathUtils.smoothstep(rise,-.6,0)*Math.abs(armWay.dot(chestSide)))}
 }
 function paint(){
  const w={...now},j=w.jaw||0,shut=w.closed||0;
  w.seal=j*shut;w.lidDown=clamp(-gaze/.45)*(1-(w.blink||0));w.lidUp=clamp(gaze/.45)*(1-(w.blink||0));w.squint=(w.squint||0)*(1-(w.blink||0)*.8);
  // A small extension of the lid's existing arc opens the resting eye about 1.5 mm.
  // The full blink still closes it, and looking down relaxes the upper lid.
  w.blink-=(profile ? .075+profile.opening/10 : .13)*(1-w.blink)*(1-w.lidDown);
  lids?.(w);creases?.(w);
  look3.mouth.color.setScalar(.16+.76*clamp(j*2+(w.wide||0)*.6+(w.smile||0)*.5+(w.sneer||0)*.5+(w.tongue||0)*.6-shut*.6)); // little light gets between closed lips
  for(const m of faces)m.userData.shapes.forEach((n,i)=>{if(!/^(hang|raise)/.test(n))m.morphTargetInfluences[i]=w[n]||0});
 }
 function face(weights={}){for(const n of FACE)now[n]=clamp(+weights[n]||0);paint()}
 /** Eye direction in radians: + is the actor's left and up. */
 function look(x=0,y=0,distance=2.7){
  x=clamp(x,-.7,.7);y=clamp(y,-.5,.45);gaze=y;
  if(id==='gatis')y-=.078; // optical centre sits slightly below the equator of his eyeballs
  // Each pupil aims at the same spot. At the window the driver is only half a metre away.
  eyes.forEach(e=>{
   // The portrait sockets open farther towards the temples. Offset each
   // iris about 1 mm outwards from its visual axis (angle kappa).
   const kappa=profile ? .07*Math.sign(e.position.x) : 0;
   const azimuth=Math.atan2(Math.sin(x)*distance-e.position.x,Math.cos(x)*distance)+kappa;
   e.rotation.set(-y,azimuth,0);e.userData.turn.value.set(azimuth,y);
  });paint();
 }
 const turn=new T.Quaternion(),angle=new T.Euler();
 /** Bends joints away from the rest pose: {LeftForeArm:[bend,twist,side]}. A name from POSES also works; `fresh` first returns to rest. */
 function pose(joints,fresh=true){
  if(typeof joints==='string')joints=POSES[joints];
  if(fresh)for(const b of list){b.quaternion.copy(b.userData.rest);b.position.copy(b.userData.at)}
  for(const [name,[bend=0,twist=0,side=0]] of Object.entries(joints)){
   const b=bones[name],s=name.startsWith('Right')?-1:1;b.quaternion.copy(b.userData.rest).multiply(turn.setFromEuler(angle.set(bend,twist*s,side*s)));
  }
 }
 const v=()=>new T.Vector3(),A=v(),B=v(),C=v(),G=v(),P=v(),Q=new T.Quaternion(),R=new T.Quaternion(),M=new T.Matrix4();
 /** Turns a bone so that +Y points along `to` and +Z (the way the joint folds) towards `fold`, both in world space. */
 function aim(bone,to,fold){
  const y=A.copy(to).normalize(),x=B.crossVectors(y,fold).normalize(),z=C.crossVectors(x,y);M.makeBasis(x,y,z);Q.setFromRotationMatrix(M);
  bone.parent.getWorldQuaternion(R).invert();bone.quaternion.copy(R.multiply(Q));bone.updateWorldMatrix(false,true);
 }
 /** Two-joint reach: limb('LeftArm',wrist,elbowSide) or limb('RightLeg',ankle,kneeSide), world space; the last one says where the elbow or knee points. */
 function limb(name,to,towards){
  const side=name.startsWith('Left')?'Left':'Right',arm=name.endsWith('Arm'),up=bones[side+(arm?'Arm':'UpLeg')],low=bones[side+(arm?'ForeArm':'Leg')],end=bones[side+(arm?'Hand':'Foot')];
  group.updateWorldMatrix(true,true);const from=up.getWorldPosition(v()),a=low.position.length(),b=end.position.length(),line=v().subVectors(to,from),d=clamp(line.length(),Math.abs(a-b)+.01,(a+b)*.999);line.normalize();
  const pole=P.copy(towards).addScaledVector(line,-line.dot(towards)).normalize(),along=(a*a+d*d-b*b)/(2*d),out=Math.sqrt(Math.max(0,a*a-along*along));
  const joint=v().copy(from).addScaledVector(line,along).addScaledVector(pole,out),goal=v().copy(from).addScaledVector(line,d);
  const fold=G.copy(pole).negate(),thigh=v().subVectors(joint,from),shin=v().subVectors(goal,joint);
  aim(up,thigh,arm?fold:pole.clone());aim(low,shin,fold.clone());
 }
 group.updateMatrixWorld(true);info.headAt.value=bones.Head.getWorldPosition(v()).y;
 complexion(parts.find(p=>p.row.material==='skin').geometry,eyes,id==='gatis'&&!profile);face();look();
 return {group,bones,face,look,fibres:profile&&[look3.hair,look3.lash],height:info.height,pose,limb,aim,sit:()=>pose('sit'),dispose(){if(gone)return;gone=true;release(key,made);for(const m of Object.values(look3))m.dispose();glass.dispose();for(const e of eyes)for(const m of e.children){m.geometry.dispose();if(m.material!==glass)m.material.dispose()}skeleton.dispose()}};
}
async function source(id){
 const file=await asset((await load[id]()).default),bytes=file instanceof Uint8Array?file:new Uint8Array(file),size=new DataView(bytes.buffer,bytes.byteOffset).getUint32(0,true);
 const info=JSON.parse(new TextDecoder().decode(bytes.subarray(4,4+size)));
 return {bytes,info,body:4+size};
}
async function unpack(id,profile){
 const {bytes,info,body}=await source(id);let at=body;
 const read=reader(await inflate(bytes.subarray(at,at+info.body)));at+=info.body;
 const pic={iris:irisPicture(info.iris)};
 // Use an already bundled, clean-shaven UV atlas beneath the individual faces.
 const base=profile&&await source('eduards');
 const jobs=info.images.map(([name,n])=>{
  let b=bytes.subarray(at,at+n);at+=n;
  if(base&&name==='skin'){
   let start=base.body+base.info.body;
   for(const [part,length] of base.info.images){
    if(part==='skin'){b=base.bytes.subarray(start,start+length);break}
    start+=length;
   }
  }
  return createImageBitmap(new Blob([b],{type:'image/webp'}),{imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none',...light?{resizeWidth:/^(mouth|leather)$/.test(name)?256:512,resizeQuality:'high'}:{}}).then(img=>{
  const t=new T.Texture(img);t.flipY=false;t.colorSpace=/^(detail|clothn)$/.test(name)?T.NoColorSpace:T.SRGBColorSpace;t.anisotropy=8;t.needsUpdate=true;pic[name]=t;
  if(light)t.onUpdate=()=>{t.onUpdate=null;img.close()}; // the graphics card has its own copy
 })});
 if(profile||id==='gatis'&&!light)jobs.push(faceMap(pic,profile?.map));
 const parts=info.meshes.map(row=>({row,geometry:geometry(row,read,info,profile)})).filter(p=>p.geometry);
 await Promise.all(jobs);return {info,parts,pic};
}
