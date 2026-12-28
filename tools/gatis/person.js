import {asset} from '../../src/stream.js';
// The people of the new scenes, built by tools/kino/cilveki.py from Microsoft Rocketbox (MIT, see people/LICENSE.txt).
//
// Every bone stands unturned at rest: its turn in the room of the figure is how far it has turned from the rest pose. He looks along +Z.
// The bones, face() and look() are named as in src/film/actors.js, so puppet() works with both.
import * as T from 'three';
import {light,level} from '../../src/device.js';
import {refine,groom,attachHair,complexion,portraitLight,skinLight,workwear} from './portrait.js';
const load={gatis:()=>import('../../src/kino/people/gatis.bin'),tomass:()=>import('../../src/kino/people/tomass.bin'),janis:()=>import('../../src/kino/people/janis.bin'),ivars:()=>import('../../src/kino/people/ivars.bin'),martins:()=>import('../../src/kino/people/martins.bin'),
 karlis:()=>import('../../src/kino/people/karlis.bin'),liga:()=>import('../../src/kino/people/liga.bin'),anna:()=>import('../../src/kino/people/anna.bin'),ilze:()=>import('../../src/kino/people/ilze.bin')};
export const PEOPLE=Object.keys(load);
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export const inflate=async bytes=>new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
export async function open(file){
 file=await asset(file);const bytes=file instanceof Uint8Array?file:new Uint8Array(file),size=new DataView(bytes.buffer,bytes.byteOffset).getUint32(0,true);
 return {bytes,at:4+size,info:JSON.parse(new TextDecoder().decode(bytes.subarray(4,4+size)))};
}
/** Smooth normals of the points, whatever seams the pictures have. */
function normals(p,tris,pair,out,soft=false){
 out.fill(0);
 for(let t=0;t<tris.length;t+=3){
  const a=pair[tris[t]]*3,b=pair[tris[t+1]]*3,c=pair[tris[t+2]]*3,ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2];
  const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;for(const i of [a,b,c]){out[i]+=x;out[i+1]+=y;out[i+2]+=z}
 }
 for(let i=0;i<out.length;i+=3){const l=Math.hypot(out[i],out[i+1],out[i+2])||1;out[i]/=l;out[i+1]/=l;out[i+2]/=l}
 if(soft){
  // Average on welded points, including opposite sides of UV seams. Use
  // unit normals so large facets do not dominate the edges of the lips.
  const blend=out.slice();
  for(let t=0;t<tris.length;t+=3){
   const a=pair[tris[t]]*3,b=pair[tris[t+1]]*3,c=pair[tris[t+2]]*3;
   for(let j=0;j<3;j++){
    const v=(out[a+j]+out[b+j]+out[c+j])*.15;
    blend[a+j]+=v;blend[b+j]+=v;blend[c+j]+=v;
   }
  }
  for(let i=0;i<out.length;i+=3){
   const len=Math.hypot(blend[i],blend[i+1],blend[i+2])||1;
   for(let j=0;j<3;j++)out[i+j]=blend[i+j]/len;
  }
 }
 return out;
}
async function unpack(id){
 const close=id==='gatis'&&level==='full';
 const model=close?await import('../../src/kino/people/gatis4.bin'):await load[id]();
 const {bytes,info,at:from}=await open(model.default);let at=from;
 const raw=await inflate(bytes.subarray(at,at+=info.body));let k=0;
 // Columns one after the other, as numpy wrote them.
 const read=(Kind,rows,wide=1)=>{const n=rows*wide*Kind.BYTES_PER_ELEMENT,a=new Kind(raw.slice(k,k+n).buffer);k+=n;if(wide===1)return a;const out=new Kind(rows*wide);for(let j=0;j<wide;j++)for(let i=0;i<rows;i++)out[i*wide+j]=a[j*rows+i];return out};
 const n=info.points,v=info.vertices,q=read(Uint16Array,n,3),bones=read(Uint8Array,n,4),shares=read(Uint8Array,n,4),pair=read(Uint16Array,v),st=read(Uint16Array,v,2),tris=read(Uint16Array,info.indices);
 const p=new Float32Array(n*3);for(let i=0;i<p.length;i++)p[i]=q[i]/65535*info.span+info.at[i%3];
 const wide=(a,w,Kind=Float32Array)=>{const o=new Kind(v*w);for(let i=0;i<v;i++)for(let j=0;j<w;j++)o[i*w+j]=a[pair[i]*w+j];return o};
 const g=new T.BufferGeometry(),flat=normals(p,tris,pair,new Float32Array(n*3),close),uv=new Float32Array(v*2);
 for(let i=0;i<v*2;i++)uv[i]=st[i]/65535*info.uv[2+i%2]+info.uv[i%2];
 g.setAttribute('position',new T.BufferAttribute(wide(p,3),3));g.setAttribute('normal',new T.BufferAttribute(wide(flat,3),3));g.setAttribute('uv',new T.BufferAttribute(uv,2));
 g.setAttribute('skinIndex',new T.BufferAttribute(wide(bones,4,Uint8Array),4));g.setAttribute('skinWeight',new T.BufferAttribute(wide(shares,4,Uint8Array),4,true));g.setIndex(new T.BufferAttribute(tris,1));
 const pos=[],nor=[],moved=new Float32Array(n*3),bent=new Float32Array(n*3);
 for(const [,count,big] of info.morphs){
  const use=read(Uint16Array,count),d=read(Int16Array,count,3),full=new Float32Array(n*3);for(let i=0;i<count;i++)for(let j=0;j<3;j++)full[use[i]*3+j]=d[i*3+j]/32000*big;
  pos.push(new T.BufferAttribute(wide(full,3),3));
  if(light)continue;
  for(let i=0;i<p.length;i++)moved[i]=p[i]+full[i];normals(moved,tris,pair,bent,close);for(let i=0;i<p.length;i++)bent[i]-=flat[i];nor.push(new T.BufferAttribute(wide(bent,3),3));
 }
 g.morphAttributes.position=pos;if(nor.length)g.morphAttributes.normal=nor;g.morphTargetsRelative=true;
 // The face is a mesh of its own: only it has morphs, and the shadow map is too coarse for it, it would draw hard patches.
 const cut=(rows,face)=>{const o=new T.BufferGeometry();for(const k in g.attributes)o.setAttribute(k,g.attributes[k]);let n=0;const list=[];for(const [,start,count] of rows){list.push(tris.subarray(start,start+count));if(rows.length>1)o.addGroup(n,count,o.groups.length);n+=count}
  const ix=new Uint16Array(n);let at=0;for(const l of list){ix.set(l,at);at+=l.length}o.setIndex(new T.BufferAttribute(ix,1));if(face){Object.assign(o.morphAttributes,g.morphAttributes);o.morphTargetsRelative=true}return o};
 const faces=info.rows.filter(([n])=>n==='head'),rest=info.rows.filter(([n])=>n!=='head'),shapes={head:cut(faces,true),rest:cut(rest),names:rest.map(([n])=>n)};
 const pic={};
 await Promise.all(info.images.map(([name,size])=>{
  const b=bytes.subarray(at,at+=size);
  return createImageBitmap(new Blob([b],{type:'image/webp'}),{imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none',...light?{resizeWidth:512,resizeQuality:'high'}:{}}).then(img=>{
   const t=pic[name]=new T.Texture(img);t.flipY=false;t.colorSpace=/n$/.test(name)&&name!=='opacity'?T.NoColorSpace:T.SRGBColorSpace;t.anisotropy=8;t.wrapS=t.wrapT=T.RepeatWrapping;t.needsUpdate=true;
   if(light)t.onUpdate=()=>{t.onUpdate=null;img.close()};
  });
 }));
 if(close){
  shapes.rest=refine(shapes.rest);
  shapes.hair=groom(shapes.head,pic.head.image);
 }
 return {info,shapes,pic};
}
/** The lamps of the film crew: they light only people and go with the camera. `key` comes from `way` (to the right, up, towards the camera), `shape` 0..1 takes the light of the sky from the other side, `fill` softens that, `rim` draws the edge against the light. The game never sees them. */
export const lamps={key:{value:new T.Color(0)},way:{value:new T.Vector3(.78,.38,.5)},shape:{value:0},fill:{value:new T.Color(0)},rim:{value:new T.Color(0)},from:{value:new T.Vector3(-.62,.42,-.66)}};
const LAMPS=`{
 #ifdef KINO_CLOSE
 vec3 N=normalize(normal);
 #else
 vec3 N=normalize(vNormal);
 #endif
 vec3 V=normalize(vViewPosition);
 float lit=dot(N,normalize(kinoWay)),round=smoothstep(-.35,.75,lit);
 outgoingLight*=1.-kinoShape*(1.-round);
 outgoingLight+=diffuseColor.rgb*kinoKey*mix(vec3(max(lit,0.)),clamp((lit+KINO_SOFT)/(1.+KINO_SOFT),0.,1.),.8);
 outgoingLight+=kinoKey*KINO_SHINE*pow(max(dot(N,normalize(normalize(kinoWay)+V)),0.),26.)*(1.-roughnessFactor);
 outgoingLight+=diffuseColor.rgb*kinoFill*(.35+.65*clamp(dot(N,normalize(vec3(.45,.25,.85)))*.6+.4,0.,1.));
 float edge=pow(1.-clamp(dot(N,V),0.,1.),2.6)*smoothstep(-.05,.7,dot(N,normalize(kinoFrom)));
 outgoingLight+=kinoRim*edge*(.05+.75*diffuseColor.rgb);
 #if defined(KINO_CLOSE) && defined(WET)
 ${portraitLight}
 #elif defined(WET)
 vec3 R=reflect(-V,N);outgoingLight+=vWet*kinoFill*(9.*smoothstep(.965,.985,dot(R,normalize(vec3(-.42,.50,.75))))+2.*smoothstep(.97,.99,dot(R,normalize(vec3(.5,.2,.84)))));
 #endif
 }
 {float l=dot(outgoingLight,vec3(.3,.59,.11));outgoingLight*=1./(1.+.55*max(0.,l-.34)/.34);} // film never burns a face white
 #include <opaque_fragment>`;
const PORES=`float hash1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float pore(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash1(i),hash1(i+vec2(1,0)),f.x),mix(hash1(i+vec2(0,1)),hash1(i+vec2(1,1)),f.x),f.y);}
vec2 grain(vec2 u){float w=length(fwidth(u))*520.,k=1.-smoothstep(.5,1.4,w);if(k<=0.)return vec2(0.);u*=520.;float a=pore(u)+.5*pore(u*.43);return k*.24*vec2(pore(u+vec2(.5,0.))+.5*pore(u*.43+vec2(.3,0.))-a,pore(u+vec2(0.,.5))+.5*pore(u*.43+vec2(0.,.3))-a);}
`;
// Lines that only a moved brow shows: across the forehead when it goes up, two between the brows when they are drawn together.
const FOLDS=`vec2 wrinkle(vec2 q,vec2 f){
 float x=q.x-.5,side=1.-smoothstep(.055,.105,abs(x)),y=q.y-.35*x*x-.004*sin(x*60.);
 float up=f.x*side*smoothstep(.165,.19,y)*(1.-smoothstep(.232,.248,y)),phase=(y-.17)*6.2832/.0165;
 float line=up*.75*cos(phase)*smoothstep(-.3,1.,sin(phase)+.6);
 float d=abs(x)-.0105,dy=(q.y-.254)/.013,mid=f.y*exp(-dy*dy),cut=mid*1.1*(d/.0035)*exp(-d*d/(.0035*.0035))*sign(x);
 return vec2(cut,line);}
`;
const CLOTH=`vec2 weave(vec2 u){vec2 p=u*vec2(620.,620.);float w=length(fwidth(p)),k=1.-smoothstep(.35,1.1,w);if(k<=0.)return vec2(0.);float t=(p.x+p.y);return k*.20*vec2(cos(t*6.2832)+.4*cos(p.x*12.566),cos(t*6.2832)-.4*cos(p.y*12.566));}
`;
const chunk=(s,name,edit)=>{s.fragmentShader=s.fragmentShader.replace(`#include <${name}>`,edit(T.ShaderChunk[name]))};
/** `skin`: light creeps a little past the edge of the shadow and comes out red. The blue of the normal map tells how much it shines. */
function surface(pic,name,close,eyes=[],folds={value:new T.Vector2()}){
 const skin=name==='head',eye=eyes.map(i=>`abs(skinIndex.x-${i}.)<.5`).join('||')||'false',n=pic[name+'n'],m=new T.MeshStandardMaterial({map:pic[name],roughness:skin?.56:.97,envMapIntensity:skin?.8:.6,...n?{normalMap:n,normalScale:new T.Vector2(skin?.8:1.5,skin?.8:1.5)}:{},
  ...name==='opacity'?{alphaTest:.35,side:T.DoubleSide,roughness:.6}:{}});
 if(close&&skin)m.normalScale.setScalar(.66);
 m.name='Cilvēks · '+name;m.defines={...m.defines,NO_SNOW:1,...close?{KINO_CLOSE:1}:{},...skin?{WET:1}:{}};
 m.onBeforeCompile=s=>{
  s.uniforms.kinoFill=lamps.fill;s.uniforms.kinoRim=lamps.rim;s.uniforms.kinoFrom=lamps.from;s.uniforms.kinoKey=lamps.key;s.uniforms.kinoWay=lamps.way;s.uniforms.kinoShape=lamps.shape;if(skin)s.uniforms.kinoFold=folds;
  s.fragmentShader=CLOTH+s.fragmentShader;
  s.fragmentShader='uniform vec3 kinoFill,kinoRim,kinoFrom,kinoKey,kinoWay;uniform float kinoShape;\n#define KINO_SOFT '+(skin?'vec3(.42,.18,.12)':'vec3(.12)')+'\n#define KINO_SHINE '+(skin?(close?'.095':'.22'):'.03')+'\n'+s.fragmentShader.replace('#include <opaque_fragment>',LAMPS);
  if(skin){ // wet eyes under the shade of the lids, and pores
   s.vertexShader='varying float vWet;\n'+s.vertexShader.replace('#include <skinning_vertex>',`#include <skinning_vertex>\n vWet=(${eye})?1.:0.;`);
   s.fragmentShader='varying float vWet;\nuniform vec2 kinoFold;\n'+PORES+FOLDS+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.59,.11))),diffuseColor.rgb,mix(.80,1.,vWet));
 diffuseColor.rgb*=mix(1.,.94+.12*pore(vMapUv*46.),1.-vWet)*mix(1.,mix(1.,.5,smoothstep(.10,.55,normalize(vNormal).y)),vWet);`);
  }
  if(close&&skin){
   const vary='varying vec3 vRest,vCornea;\n';
   s.vertexShader=vary+s.vertexShader.replace('#include <skinnormal_vertex>',`
    // Blend out the hard folds at the base of the low-poly neck before
    // skinning, so the softer throat follows the head and collar bones.
    float throatWeight=.89*(1.-smoothstep(1.567,1.63,position.y))*smoothstep(.006,.05,position.z);
    vec3 throatNormal=normalize(vec3(position.x,.014, max(.014,position.z-.012)));
    objectNormal=normalize(mix(objectNormal,throatNormal,throatWeight));
    #include <skinnormal_vertex>
    vRest=position;
    // The visible centre of each iris sits slightly temporal to its
    // visual axis. Its shiny dome has a tighter radius than the sclera.
    if(${eye}){
     vRest-=vec3(sign(position.x)*.0357,1.7623,.1090);
    }
    vCornea=normalMatrix*mat3(skinMatrix)*vRest;`);
   s.fragmentShader=vary+s.fragmentShader;
  }
  if(close)s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',(skin?complexion:workwear)+'\n#include <color_fragment>');
  if(n){
   const detailUV=close?'mix(vNormalMapUv,throat,neck)':'vNormalMapUv';
   const relief=skin?
    (close?'mapN.xy*=(1.-.48*cover)*(1.-neck);':'')+
    `mapN.xy+=grain(${detailUV})+wrinkle(vec2(vNormalMapUv.x,1.-vNormalMapUv.y),kinoFold);mapN.xy*=1.-vWet;`:
    'mapN.xy+=weave(vNormalMapUv)'+(close?'*(1.-hand)':'')+';';
   chunk(s,'roughnessmap_fragment',()=>`float roughnessFactor=clamp(roughness*(${skin?'1.12-.9':'1.08-.6'}*texture2D(normalMap,vNormalMapUv).b),.22,1.);${close&&skin?'roughnessFactor=mix(.56+.22*roughnessFactor-.055*blush,.69,neck);':''}${skin?'roughnessFactor=mix(roughnessFactor,.09,vWet);':''}`);
   chunk(s,'normal_fragment_maps',c=>c.replace(/vec3 mapN = [^;]*;/,`vec3 mapN;mapN.xy=texture2D(normalMap,vNormalMapUv).xy*2.-1.;${relief}mapN.z=sqrt(max(.05,1.-dot(mapN.xy,mapN.xy)));`))}
  if(name!=='opacity')chunk(s,'lights_physical_pars_fragment',c=>c.replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert',close&&skin?
   skinLight:skin?
   'float bend=dot(geometryNormal,directLight.direction);reflectedLight.directDiffuse+=mix(vec3(dotNL),clamp((bend+vec3(.34,.13,.09))/(1.+vec3(.34,.13,.09)),0.,1.),.75)*directLight.color*BRDF_Lambert':'reflectedLight.directDiffuse += irradiance * BRDF_Lambert'));
 };
 m.customProgramCacheKey=()=>'cilveks-'+(close?'close-':'')+(skin?eyes.join('.'):'')+(skin?'s':name==='opacity'?'o':'b')+(n?1:0);return m;
}
// The recorded shapes are shy. A film face needs more of them.
const FORCE={smile:1.7,browDown:1.8,browUp:1.7,browInner:1.6,squint:1.4,sneer:1.4,frown:1.5,press:1.4};
const PORTRAIT_FORCE={...FORCE,browDown:1.23,browInner:1.14,browUp:1.35,squint:1.22};
const TWO=['smile','browDown','browUp','blink'],cast={};
function raise(info,group,bones,list){
 for(const [name,parent,x,y,z] of info.bones){const b=new T.Bone();b.name=name;b.position.set(x,y,z);b.userData.rest=new T.Quaternion();b.userData.at=b.position.clone();bones[name]=b;list.push(b);(parent<0?group:list[parent]).add(b)}
 for(const s of ['Left','Right'])bones[s+'Eye'].userData.turn=true; // puppet() takes the place of the eyes from them
 group.updateMatrixWorld(true);
}
/** Only the bones, without shape and pictures: for tests. */
export async function bare(id){const {info}=await open((await load[id]()).default),group=new T.Group(),bones={};raise(info,group,bones,[]);return {group,bones,height:info.height,face(){},look(){},dispose(){}}}
/** Builds one figure. The shapes and pictures are shared by all that are alive. */
export async function person(id,{shades=true}={}){
 if(!load[id])throw Error('Nezināms cilvēks: '+id);
 const one=cast[id]??={users:0,made:unpack(id)};one.users++;
 let made;try{made=await one.made}catch(e){if(cast[id]===one)delete cast[id];throw e}
 const {info,shapes,pic}=made,group=new T.Group(),bones={},list=[];let gone=false;group.name=id;
 raise(info,group,bones,list);
 const folds={value:new T.Vector2()},mats=[surface(pic,'head',!!shapes.hair,info.bones.map(([n],i)=>/Eye$/.test(n)?i:-1).filter(i=>i>=0),folds),...shapes.names.map(n=>surface(pic,n,!!shapes.hair))],skeleton=new T.Skeleton(list),add=(g,m,name)=>{const o=new T.SkinnedMesh(g,m);o.name=id+' '+name;o.bind(skeleton,new T.Matrix4());o.frustumCulled=false;o.castShadow=shades;o.receiveShadow=name!=='seja';o.userData.moves=true;group.add(o);return o};
 const mesh=add(shapes.head,mats[0],'seja');add(shapes.rest,mats.length>2?mats.slice(1):mats[1],'ķermenis');
 if(shapes.hair)mats.push(attachHair(bones.Head,shapes.hair,mesh));
 const force=shapes.hair?PORTRAIT_FORCE:FORCE;
 const slot=Object.fromEntries(info.morphs.map(([n],i)=>[n,i])),now={};let gaze=0;
 function paint(){
  const w={...now},put=(n,x)=>{if(n in slot)mesh.morphTargetInfluences[slot[n]]=clamp(x)*(force[n.replace(/Left$|Right$/,'')]||1)};
  for(const k of TWO)for(const s of ['Left','Right'])put(k+s,Math.max(w[k]||0,w[k+s]||0));
  const shut=w.blink||0;
  for(const k in slot)if(!/Left$|Right$|^lid/.test(k))put(k,w[k]||0);
  put('closed',(w.closed||0)*(w.jaw||0));put('squint',(w.squint||0)*(1-shut*.7));put('lidDown',clamp(-gaze/.42)*(1-shut));put('lidUp',clamp(gaze/.42)*(1-shut));
  folds.value.set(clamp((w.browUp||0)*.8+(w.browInner||0)-.12),clamp((w.browDown||0)*1.2-.15));
 }
 const actor={group,bones,mesh,height:info.height,id,
  /** Weights 0..1. Those of both sides (smile, browUp, browDown, blink) also take ...Left and ...Right. */
  face(weights={}){for(const k in now)delete now[k];Object.assign(now,weights);paint()},
  /** Where the eyes look, in radians: + is his left and up. */
  look(x=0,y=0,distance=2.7){
   x=clamp(x,-.6,.6);y=clamp(y,-.42,.36);gaze=y;
   const reach=distance*Math.cos(y),ahead=reach*Math.cos(x),up=distance*Math.sin(y);
   for(const s of ['Left','Right']){
    const b=bones[s+'Eye'],across=reach*Math.sin(x)-b.position.x;
    b.quaternion.setFromEuler(new T.Euler(-Math.atan2(up,Math.hypot(across,ahead)),Math.atan2(across,ahead),0,'YXZ'));
   }
   paint();
  },
  dispose(){if(gone)return;gone=true;skeleton.dispose();for(const m of mats)m.dispose();if(--one.users)return;delete cast[id];shapes.head.dispose();shapes.rest.dispose();shapes.hair?.forEach(g=>g.dispose());for(const t of Object.values(pic)){t.dispose();t.image?.close?.()}}
 };
 actor.face();actor.look();return actor;
}
