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

const load={gatis:()=>import('./actors/gatis.bin'),tomass:()=>import('./actors/tomass.bin'),
 vija:()=>import('./actors/vija.bin'),velta:()=>import('./actors/velta.bin'),arvids:()=>import('./actors/arvids.bin'),eduards:()=>import('./actors/eduards.bin'),eriks:()=>import('./actors/eriks.bin'),klavs:()=>import('./actors/klavs.bin'),domis:()=>import('./actors/domis.bin')};
/** What face() understands, 0..1 each. Left is his own left. */
const FACE=['jaw','closed','round','wide','bite','tongue','smile','smileLeft','smileRight','press','lipIn','frown','chin','puff','sneer','browDown','browUp','browLeft','browRight','browInner','eyeWide','cheek','squint','blink'];
// Nobody smiles or lifts his brows alike on both sides: [left, right] of what a scene asks for.
const CROOKED={gatis:{smile:[1.16,.86],brow:[.72,1.22]},tomass:{smile:[.88,1.12],brow:[1.16,.82]},vija:{smile:[1.08,.94],brow:[1.1,.92]},velta:{smile:[.9,1.06],brow:[.84,1.14]},
 arvids:{smile:[1.14,.84],brow:[1.2,.8]},eduards:{smile:[.86,1.12],brow:[.9,1.1]},eriks:{smile:[1.18,.86],brow:[.86,1.16]},klavs:{smile:[.82,1.14],brow:[1.2,.76]},domis:{smile:[1.12,.88],brow:[.84,1.16]}};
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
function geometry(row,read,info){
 const {points:n,vertices:v,span,at}=row,q=read(Uint16Array,n,3,true),bones=read(Uint8Array,n,4),shares=read(Uint8Array,n,4);
 const pair=read(Uint16Array,v,1,true),st=read(Uint16Array,v,2,true),tris=read(Uint16Array,row.triangles*3,1,true);
 const own=row.normal&&read(Int8Array,v,3),tint=row.color,color=tint&&read(Uint8Array,v,tint);
 const p=new Float32Array(n*3);for(let i=0;i<p.length;i++)p[i]=q[i]/65535*span+at[i%3];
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
   for(let i=0;i<count;i++)for(let k=0;k<3;k++)full[use[i]*3+k]=d[i*3+k]*big/32000;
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
function complexion(g,eyes,beard,soft=0){
 if(g.hasAttribute('color'))return;
 const [a,b]=eyes.map(e=>e.getWorldPosition(new T.Vector3())),half=a.distanceTo(b)*.5,mid=a.lerp(b,.5);
 const p=g.attributes.position,rgb=new Uint8Array(p.count*3).fill(255);
 for(let i=0;i<p.count;i++){
  const y=(p.getY(i)-mid.y)/half,z=(p.getZ(i)-mid.z)/half,x=Math.abs(p.getX(i)-mid.x)/half;
  if(y>3||y< -4.5||x>2.8||z< -2.6)continue;
  const spot=(u,v,w,h)=>Math.exp(-(((x-u)/w)**2+((y-v)/h)**2));
  const front=T.MathUtils.smoothstep(z,-1.3,.12),socket=spot(1,.15,.65,.41),nose=spot(.24,-1.54,.35,.15);
  const smile=spot(.78,-2.16,.19,.4),lip=spot(0,-2.69,.55,.19),temple=spot(1.95,.5,.5,1.08);
  const shade=front*(.25*socket+(.41-.12*soft)*nose+(.14-.1*soft)*smile+(.21-.08*soft)*lip)+(.19-.1*soft)*temple;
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
// Light creeps a little past the edge of the shadow in skin, and comes out red. Over the dull sheen lies a thin wet one, broken by the pores.
const softEdge=s=>chunk(s,'lights_physical_pars_fragment',c=>c.replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert',
 'float bend=dot(geometryNormal,directLight.direction);{vec3 middle=normalize(directLight.direction+geometryViewDir);float v=1.-max(0.,dot(geometryViewDir,middle));reflectedLight.directSpecular+=irradiance*(.028+.6*v*v*v*v*v)*smoothstep(.72,.30,material.roughness)*2.6*pow(max(0.,dot(geometryNormal,middle)),64.);}reflectedLight.directDiffuse+=mix(vec3(dotNL),clamp((bend+vec3(.30,.14,.11))/(1.+vec3(.30,.14,.11)),0.,1.),.75)*directLight.color*BRDF_Lambert').replace('void RE_Direct_Physical','float thin=0.;\nvoid RE_Direct_Physical')
 .replace(/}\s*void RE_IndirectDiffuse/,' reflectedLight.directDiffuse+=thin*vec3(.055,.019,.011)*directLight.color*clamp(.35-bend,0.,1.);\n}\nvoid RE_IndirectDiffuse')); // the sun shines through an ear
/** What the shaders have to know about the face of one actor. */
const mask=()=>({headAt:{value:1.6},eyeBall:{value:[new T.Vector4(),new T.Vector4()]},eyeWay:{value:[new T.Vector3(0,0,1),new T.Vector3(0,0,1)]},foldLeft:{value:[new T.Vector3(),new T.Vector3()]},foldRight:{value:[new T.Vector3(),new T.Vector3()]},folds:{value:null},grain:{value:null},shut:{value:0}});
// Whatever the shapes add up to, lids slide over the ball and over the bulge of the cornea, which moves with the gaze.
const lidded=(s,face,thick='.036')=>{
 s.uniforms.eyeBall=face.eyeBall;s.uniforms.eyeWay=face.eyeWay;
 s.vertexShader='uniform vec4 eyeBall[2];uniform vec3 eyeWay[2];\n'+s.vertexShader.replace('#include <morphtarget_vertex>',`#include <morphtarget_vertex>
 for(int i=0;i<2;i++){
  vec3 d=transformed-eyeBall[i].xyz;float r=eyeBall[i].w,l=length(d);
  if(l<r*1.4&&d.z>0.){
   d/=l;float ahead=max(0.,dot(d,eyeWay[i])),bulge=.078*pow(max(0.,1.-(1.-ahead*ahead)/.32),1.35);
   float flesh=clamp(length(position-eyeBall[i].xyz)/r-1.036,0.,.16)*.55; // what lay deeper stays deeper
   transformed=eyeBall[i].xyz+d*max(l,r*(1.+${thick}+bulge+flesh)*smoothstep(0.,.25,d.z));
  }
 }`);
};
/** Lids, folds, pores and the shade under the chin. The folds of the picture: red forehead and chin, green between the brows and below the corners of the mouth, blue around the eyes and beside the nose. */
const skinLook=(face,soft=0)=>s=>{
 for(const n of ['headAt','foldLeft','foldRight','folds','grain'])s.uniforms[n]=face[n];
 lidded(s,face);softEdge(s);
 s.vertexShader='uniform float headAt;uniform vec3 foldLeft[2],foldRight[2];varying float vNeck;varying vec3 vFold;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 vNeck=(1.-smoothstep(headAt-.045,headAt+.015,position.y))*step(headAt-.3,position.y)*step(abs(position.x),.17);
 {float half_=abs(eyeBall[0].x-eyeBall[1].x)*.5,up=smoothstep(-1.1,-.75,(position.y-eyeBall[0].y)/half_),left=smoothstep(-.35,.35,position.x/half_);
 vFold=mix(mix(foldRight[1],foldRight[0],up),mix(foldLeft[1],foldLeft[0],up),left)*step(headAt-.02,position.y);}`);
 s.fragmentShader='varying float vNeck;varying vec3 vFold;uniform sampler2D folds,grain;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 thin=texture2D(bumpMap,vBumpMapUv).b;float fold=dot(texture2D(folds,vec2(vMapUv.x,(vMapUv.y-.375)/.625)).rgb-.5,vFold);
 diffuseColor.rgb*=(.88-${(.46-.3*soft).toFixed(3)}*vNeck)*(1.+vec3(.58,.92,.96)*clamp(fold,-.42,.1));${light?'':`
 float pore=texture2D(grain,vMapUv*26.).x-.68;diffuseColor.rgb*=1.+vec3(.20,.30,.32)*${(1-.6*soft).toFixed(3)}*pore;`}`);
 chunk(s,'bumpmap_pars_fragment',c=>c.replace(/vec2 dHdxy_fwd\(\) \{[^}]*\}/,`float reliefAt(vec2 p){return bumpScale*texture2D(bumpMap,p).x+.0017*dot(texture2D(folds,vec2(p.x,(p.y-.375)/.625)).rgb-.5,vFold);}
 vec2 dHdxy_fwd(){
  // Closer than one texel the step stays a texel wide, or the relief would show its squares.
  vec2 a=dFdx(vBumpMapUv),b=dFdy(vBumpMapUv);float m=max(1.,.0011/max(length(a),1e-7)),n=max(1.,.0011/max(length(b),1e-7)),h=reliefAt(vBumpMapUv);
  vec2 d=vec2((reliefAt(vBumpMapUv+a*m)-h)/m,(reliefAt(vBumpMapUv+b*n)-h)/n);
  ${light?'':`vec2 p=vBumpMapUv*26.;float g=texture2D(grain,p).x;d+=${(.0002*(1-.6*soft)).toFixed(6)}*vec2(texture2D(grain,p+a*26.).x-g,texture2D(grain,p+b*26.).x-g);
  p*=.37;g=texture2D(grain,p).x;d+=${(.00022*(1-.6*soft)).toFixed(6)}*vec2(texture2D(grain,p+a*9.62).x-g,texture2D(grain,p+b*9.62).x-g);`}
  return d;
 }`).replace(/normalize\( (dFd[xy]\( surf_pos\.xyz \)) \)/g,'$1')); // slopes in metres, as real as the mesh
 chunk(s,'normal_fragment_maps',c=>c.replace('dHdxy_fwd()','dHdxy_fwd()*smoothstep(.12,.5,abs(dot(normalize(vViewPosition),normal)))'));
};
let grainMade=null;
/** Pores and the fine net between them, a tile of 15 mm that every face shares. */
function grainPicture(){
 if(grainMade)return grainMade;
 const N=256,C=24,data=new Uint8Array(N*N);let seed=11;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
 const spots=Array.from({length:C*C},()=>[rnd(),rnd(),.35+.65*rnd()]);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const u=x/N*C,w=y/N*C,cx=Math.floor(u),cy=Math.floor(w);let a=9,b=9,deep=0;
  for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const [px,py,k]=spots[(cy+j+C)%C*C+(cx+i+C)%C],d=Math.hypot(cx+i+px-u,cy+j+py-w);deep=Math.max(deep,k*Math.exp(-((d/.27)**2)));if(d<a){b=a;a=d}else if(d<b)b=d}
  data[y*N+x]=255*clamp(.55+.35*Math.min(1,(b-a)*1.6)-.62*deep);
 }
 const t=grainMade=new T.DataTexture(data,N,N,T.RedFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t;
}
// A strand covers its edge points in part, as leaves do (post-fine.js). Without it the hair is cut in squares.
const FINE={alphaToCoverage:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.ZeroFactor,blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneFactor};
// Both faces of a hair ribbon take the light of the head beneath.
const bothSides=s=>{
 // A strand shines along a line across it: a pale one from its surface and, deeper towards the tip, one in its own colour.
 chunk(s,'lights_physical_pars_fragment',c=>c.replace('void RE_Direct_Physical','vec3 strand=vec3(0.,1.,0.);float sleek=1.;\nvoid RE_Direct_Physical').replace(/reflectedLight\.directSpecular \+= [^;]*;/,`vec3 middle=normalize(directLight.direction+geometryViewDir);float p=dot(normalize(strand+geometryNormal*.12),middle),q=dot(normalize(strand-geometryNormal*.16),middle);
 reflectedLight.directSpecular+=directLight.color*smoothstep(-.15,.5,dot(geometryNormal,directLight.direction))*sleek*(vec3(.050)*pow(sqrt(max(0.,1.-p*p)),70.)+material.diffuseColor*.42*pow(sqrt(max(0.,1.-q*q)),16.));`));
 chunk(s,'normal_fragment_maps',c=>c+`
 {vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition);vec2 g=vec2(dFdx(vMapUv.y),dFdy(vMapUv.y)),h=vec2(dFdx(vMapUv.x),dFdy(vMapUv.x));float det=h.x*g.y-h.y*g.x;vec3 way=(b*h.x-a*h.y)*sign(det);if(dot(way,way)>1e-16)strand=normalize(way);sleek=.55+.9*texture2D(map,vMapUv).r;}`);
 chunk(s,'normal_fragment_begin',c=>c.replace(/float faceDirection = [^;]*;/,'float faceDirection=1.;'));
 // the roots stand in the skin: ask for the shadow a little above it
 s.vertexShader=s.vertexShader.replace('#include <shadowmap_vertex>','#ifdef USE_SHADOWMAP\n worldPosition.xyz+=inverseTransformDirection(transformedNormal,viewMatrix)*.014;\n#endif\n#include <shadowmap_vertex>');
};

function materials(pic,info,face){
 face.folds.value=pic.folds;face.grain.value=light?null:grainPicture();
 const std=(o,key,edit)=>own(new T.MeshStandardMaterial(o),key,edit);
 // The garments' normal map carries roughness in blue; what is very smooth there is metal. The threads are too fine for the
 // pictures: a twill is woven in here, and fades before it could flicker.
 const seam=s=>{
  chunk(s,'map_fragment',c=>c+`
  vec2 yarn=vMapUv*${(info.name==='gatis'?1900:2300).toFixed(1)};float thin=1.-smoothstep(.12,.42,max(length(dFdx(yarn)),length(dFdy(yarn))));
  vec2 twill=vec2(sin((yarn.x+yarn.y)*3.1416),sin((yarn.x-yarn.y)*6.2832));thin*=.35+.65*smoothstep(.01,.03,diffuseColor.b-diffuseColor.r);float wool=1.-step(.5,1.-smoothstep(.26,.34,texture2D(normalMap,vNormalMapUv).b));
  diffuseColor.rgb*=1.+wool*(thin*(.10*twill.x+.05*twill.y)+.9*pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),3.));`);
  chunk(s,'roughnessmap_fragment',()=>'float roughnessFactor=roughness*texture2D(normalMap,vNormalMapUv).b;');
  chunk(s,'metalnessmap_fragment',()=>'float metalnessFactor=.6*(1.-wool);');
  chunk(s,'normal_fragment_maps',c=>c.replace(/vec3 mapN = [^;]*;/,'vec3 mapN;mapN.xy=texture2D(normalMap,vNormalMapUv).xy*2.-1.;mapN.z=sqrt(max(.05,1.-dot(mapN.xy,mapN.xy)));mapN.xy+=wool*thin*.10*vec2(cos((yarn.x+yarn.y)*3.1416));'));
 };
 const palm=s=>{ // hands have a picture like the garments', but are skin
  softEdge(s);chunk(s,'roughnessmap_fragment',()=>'float roughnessFactor=roughness*texture2D(normalMap,vNormalMapUv).b;');chunk(s,'map_fragment',c=>c+'\n diffuseColor.rgb*=.88;');
  chunk(s,'normal_fragment_maps',c=>c.replace(/vec3 mapN = [^;]*;/,'vec3 mapN;mapN.xy=texture2D(normalMap,vNormalMapUv).xy*2.-1.;mapN.z=sqrt(max(.05,1.-dot(mapN.xy,mapN.xy)));'));
 };
 return {
  // The mesh is in metres. Only a fraction of a millimetre separates the pores from the skin.
  skin:own(new T.MeshPhysicalMaterial({map:pic.skin,vertexColors:true,bumpMap:pic.detail,bumpScale:.0009*(1-.5*(info.look?.soft||0)),roughnessMap:pic.detail,roughness:1.08,specularIntensity:.7,envMapIntensity:.82}),'skin'+(info.look?.soft||''),skinLook(face,info.look?.soft)),
  ...(pic.hand?{hands:own(new T.MeshPhysicalMaterial({map:pic.hand,vertexColors:true,normalMap:pic.handn,roughness:1.08,specularIntensity:.55,envMapIntensity:.82}),'hands',palm)}:{}),
  hair:std({...FINE,map:pic.hair,vertexColors:true,side:T.DoubleSide,alphaTest:.5,roughness:.6,envMapIntensity:.6},'hair',bothSides),
  // the soft ends of the hair, blended over the solid part; lashes are all soft
  lash:std({map:pic.hair,vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,depthFunc:T.LessDepth,alphaTest:.02,roughness:.6,envMapIntensity:.6},'lash',s=>{bothSides(s);s.uniforms.shut=face.shut;lidded(s,face,'.044+.07*shut');s.vertexShader='uniform float shut;\n'+s.vertexShader}),
  // A whole head of hair: solid, and once more only blended, for a soft edge.
  ...(pic.wig?{wig:std({...FINE,map:pic.wig,side:T.DoubleSide,alphaTest:.6,roughness:.66,envMapIntensity:.5},'hair',bothSides),wigsoft:std({map:pic.wig,side:T.DoubleSide,transparent:true,depthWrite:false,depthFunc:T.LessDepth,alphaTest:.02,roughness:.66,envMapIntensity:.5},'hair',bothSides)}:{}),
  // What light gets in here has come through lips and cheeks, not straight from a blue sky.
  mouth:std({map:pic.mouth,vertexColors:true,side:T.DoubleSide,roughness:.26,color:0xd8d0cc,envMapIntensity:.35},'mouth',s=>chunk(s,'lights_fragment_end',c=>c+'\n reflectedLight.directSpecular*=.6*vColor.r*vColor.r;reflectedLight.indirectSpecular*=.45*vColor.r*vColor.r;reflectedLight.indirectDiffuse*=vec3(1.24,1.,.80);')),
  cloth:std({map:pic.cloth,normalMap:pic.clothn,roughness:1,side:T.DoubleSide,...(info.look?{normalScale:new T.Vector2(1.2,1.2)}:{})},'cloth',seam),
  leather:std({map:pic.leather,bumpMap:pic.leather,bumpScale:.0035,roughness:info.name==='gatis'?.6:.34}),
  frame:std({color:info.look?.frame||0x08080a,roughness:.22,side:T.DoubleSide}),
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
 x.fillStyle='#c6bcb4';x.fillRect(0,0,512,256); // sclera below y=96 px, iris above
 for(let i=0;i<70;i++){let a=rnd()*512,y=256;x.strokeStyle=`rgba(190,70,60,${.05+rnd()*.13})`;x.lineWidth=.5+rnd();x.beginPath();x.moveTo(a,y);while(y>125+rnd()*70){y-=9;a+=(rnd()-.5)*12;x.lineTo(a,y)}x.stroke()}
 const pink=x.createLinearGradient(0,256,0,110);pink.addColorStop(0,'rgba(214,130,115,.75)');pink.addColorStop(.5,'rgba(224,165,150,.22)');pink.addColorStop(1,'rgba(230,220,215,0)');x.fillStyle=pink;x.fillRect(0,100,512,156);
 const h=x.createLinearGradient(0,0,0,100);h.addColorStop(0,'#030303');h.addColorStop(.34,'#050505');h.addColorStop(.38,rgb(.55));h.addColorStop(.52,rgb(.92));h.addColorStop(.8,rgb(.70));h.addColorStop(.93,rgb(.24));h.addColorStop(1,rgb(.45,0));x.fillStyle=h;x.fillRect(0,0,512,100);
 for(let i=0;i<520;i++){const a=rnd()*512,y=36+rnd()*26,l=14+rnd()*34;x.strokeStyle=rnd()<.6?rgb(1.45,.08+rnd()*.26):rgb(.4,.12+rnd()*.3);x.lineWidth=.5+rnd()*1.6;x.beginPath();x.moveTo(a,y);x.lineTo(a+(rnd()-.5)*7,Math.min(92,y+l));x.stroke()}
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
  s.uniforms.turn=lid;s.vertexShader='uniform vec2 turn;varying float vLid,vSide;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  vLid=(position.y*cos(turn.y)+position.z*sin(turn.y))/${r.toFixed(5)};vSide=(position.x*cos(turn.x)+position.z*sin(turn.x))/${r.toFixed(5)};`);
  s.fragmentShader='varying float vLid,vSide;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.rgb*=mix(1.,.3,smoothstep(-.1,.3,vLid))*mix(1.,.6,smoothstep(.02,.3,-vLid))*mix(vec3(1.),vec3(.62,.44,.40),smoothstep(.34,.80,abs(vSide)));');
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
export async function castActor(id){
 if(!load[id])throw Error('Nezināms aktieris: '+id);
 const one=cast[id]??={users:0,made:unpack(id)};one.users++;
 let made;try{made=await one.made}catch(e){if(cast[id]===one)delete cast[id];throw e}
 const {info,parts,pic}=made;let gone=false;
 const mien=mask(),look3=materials(pic,info,mien),group=new T.Group(),bones={},list=[];group.name=id;
 for(const [name,parent,x,y,z,...q] of info.bones){
  const b=new T.Bone();b.name=name;b.position.set(x,y,z);b.quaternion.fromArray(q);b.userData.rest=b.quaternion.clone();b.userData.at=b.position.clone();
  bones[name]=b;list.push(b);(parent<0?group:list[parent]).add(b);
 }
 // Bones nobody poses follow their joint, whoever turned it: half of its bend, or its bend without the twist (of the hand: the twist alone).
 const lazy=list.flatMap(b=>{const m=/^(.*)(Root|Half)$/.exec(b.name);return m?[{b,from:bones[m[1]],half:m[2]==='Half',hand:m[1].endsWith('Hand')}]:[]}),Q0=new T.Quaternion(),Q1=new T.Quaternion(),one4=new T.Quaternion();
 function follow(){
  for(const {b,from,half,hand} of lazy){
   const rest=from.userData.rest;Q0.copy(rest).invert().multiply(from.quaternion);if(Q0.w<0)Q0.set(-Q0.x,-Q0.y,-Q0.z,-Q0.w);
   Q1.set(0,Q0.y,0,Q0.w);if(Q1.lengthSq()<1e-6)Q1.identity();Q1.normalize(); // the twist about the bone
   b.quaternion.copy(rest);b.position.copy(from.position);
   if(hand){b.quaternion.multiply(Q1);if(half)b.quaternion.multiply(Q1.invert().multiply(Q0).slerp(one4,.5))}
   else{Q0.multiply(Q1.invert());if(half)Q0.slerp(one4,.5);b.quaternion.multiply(Q0)}
  }
 }
 const settle=group.updateMatrixWorld;group.updateMatrixWorld=function(force){follow();settle.call(this,force)};
 group.updateMatrixWorld(true);
 const skeleton=new T.Skeleton(list),faces=[],glass=glint(1);
 for(const {row,geometry:g} of parts.flatMap(p=>p.row.name==='hair'?[p,{...p,row:{name:'hair ends',material:'lash',soft:p.row.soft}}]:p.row.name==='wig'?[p,{...p,row:{name:'wig ends',material:'wigsoft'}}]:[p])){
  if(row.split&&!g.groups.length){g.addGroup(0,row.split*3,0);g.addGroup(row.split*3,Infinity,1)}
  const m=new T.SkinnedMesh(g,row.split?[look3[row.material],look3.hands]:look3[row.material]);m.name=id+' '+row.name;m.bind(skeleton,new T.Matrix4());m.frustumCulled=false;
  m.castShadow=!/lens|lash|hair|wig ends|glasses/.test(row.name);m.receiveShadow=row.name!=='lens';m.userData.moves=true;group.add(m);if(g.userData.shapes){m.userData.shapes=g.userData.shapes;faces.push(m)}
  if(row.name.startsWith('hair')){const [from,count]=row.name==='hair'?[0,row.soft[1]*3]:[row.soft[0]*3,Infinity];m.onBeforeRender=()=>g.setDrawRange(from,count)} // short hair is only blended, long hair is solid, its outer part both
  if(g.userData.shapes?.includes('hangLeft'))m.onBeforeRender=m.onBeforeShadow=()=>hang(m);
 }
 const eyes=info.eyes.map(([x,y,z,r])=>{const e=eyeball(r,pic.iris,glass);e.position.set(x,y,z);e.rotation.order='YXZ';bones.Head.add(e);return e});
 group.updateMatrixWorld(true);eyes.forEach((e,i)=>{const p=e.getWorldPosition(new T.Vector3());mien.eyeBall.value[i].set(p.x,p.y,p.z,info.eyes[i][3]);e.userData.way=mien.eyeWay.value[i]});
 /** Skin folds where the muscles push it together. A little of it stays in the resting face. */
 function folds(w){
  const g=id==='gatis',own=info.look?.rest,r=(i,his,other)=>own?own[i]:g?his:other,c=(x,most=1.25)=>Math.min(most,Math.max(0,x)),down=c(r(1,.32,.12)+w.browDown*1.05+w.browInner*.4+w.sneer*.35);
  [[mien.foldLeft,w.browLeft,w.smileLeft],[mien.foldRight,w.browRight,w.smileRight]].forEach(([f,brow,smile])=>{
   f.value[0].set(c(r(0,.30,.14)+brow*.9+w.browInner*.5+w.eyeWide*.25-w.browDown*.2),down,c(r(2,.30,.16)+smile*.7+w.squint*.7+w.cheek*.8+w.sneer*.3));
   f.value[1].set(c(r(3,.1,.1)+w.chin*1.1+w.press*.5+w.frown*.5),c(r(4,.12,.05)+w.frown*1.1+w.press*.35),c(r(5,.24,.16)+smile*.88+w.sneer*.8+w.cheek*.4+w.wide*.25-w.puff-w.round*.4,1.2));
  });
 }
 const now={};let gaze=0;
 // Shoulders of hanging and of raised arms have shapes of their own, faded in by where the arm points from the chest. Works with any way of posing.
 const chestUp=new T.Vector3(),chestSide=new T.Vector3(),armWay=new T.Vector3();
 function hang(m){
  chestUp.setFromMatrixColumn(bones.Spine2.matrixWorld,1).normalize();chestSide.setFromMatrixColumn(bones.Spine2.matrixWorld,0).normalize();
  for(const s of ['Left','Right']){armWay.setFromMatrixColumn(bones[s+'Arm'].matrixWorld,1).normalize();const rise=armWay.dot(chestUp),put=(n,k)=>{const i=m.userData.shapes.indexOf(n+s);if(i>=0)m.morphTargetInfluences[i]=k};
   put('hang',T.MathUtils.smoothstep(-rise,.74,.985));put('raise',T.MathUtils.smoothstep(rise,-.6,0)*Math.abs(armWay.dot(chestSide)))}
 }
 const [smileL,smileR]=CROOKED[id].smile,[browL,browR]=CROOKED[id].brow;
 /** From what a scene asks for to the shapes of the file. Halves stay halves; what adds up beyond a whole levels off, as muscles do. */
 function paint(){
  const w={...now},j=w.jaw||0,shut=w.closed||0,open=1-(w.blink||0),level=x=>x<.7?x:.7+.45*(1-Math.exp((.7-x)/.45));
  w.smileLeft=level(w.smile*smileL+w.smileLeft);w.smileRight=level(w.smile*smileR+w.smileRight);
  w.browLeft=level(w.browUp*browL+w.browLeft);w.browRight=level(w.browUp*browR+w.browRight);
  w.browDown=level(w.browDown+.3*w.squint+.35*w.sneer)*(1-.45*Math.min(1,w.browInner));
  const lifted=Math.max(w.smileLeft,w.smileRight);
  w.cheek=clamp(w.cheek-.35*lifted);w.seal=j*Math.max(shut,.8*w.lipIn,.7*w.puff);
  w.lidDown=clamp(-gaze/.45)*open;w.lidUp=clamp(gaze/.45)*open;w.squint=w.squint*(1-(w.blink||0)*.8)*(1-.3*w.cheek);w.eyeWide*=open*(1-.6*w.squint);
  // A small extension of the lid's existing arc opens the resting eye about 1.5 mm.
  // The full blink still closes it, and looking down relaxes the upper lid.
  mien.shut.value=w.blink**2; // lashes lie on the cheek, not in it
  w.blink-=.17*open*(1-w.lidDown);
  look3.mouth.color.setScalar(.16+.76*clamp(j*2+(w.wide||0)*.6+lifted*.5+(w.sneer||0)*.5+(w.tongue||0)*.6-shut*.6)); // little light gets between closed lips
  for(const m of faces)m.userData.shapes.forEach((n,i)=>{if(!/^(hang|raise)/.test(n))m.morphTargetInfluences[i]=w[n]||0});
  folds(w);
 }
 function face(weights={}){for(const n of FACE)now[n]=clamp(+weights[n]||0);paint()}
 /** Eye direction in radians: + is the actor's left and up. */
 function look(x=0,y=0,distance=2.7){
  x=clamp(x,-.7,.7);y=clamp(y,-.5,.45);gaze=y;
  // Each pupil aims at the same spot. At the window the driver is only half a metre away.
  eyes.forEach(e=>{
   const azimuth=Math.atan2(Math.sin(x)*distance-e.position.x,Math.cos(x)*distance);
   e.rotation.set(-y,azimuth,0);e.userData.turn.value.set(azimuth,y);e.userData.way.set(0,0,1).applyQuaternion(e.quaternion);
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
 group.updateMatrixWorld(true);mien.headAt.value=bones.Head.getWorldPosition(v()).y;
 complexion(parts.find(p=>p.row.material==='skin').geometry,eyes,id==='gatis',info.look?.soft);face();look();
 return {group,bones,face,look,height:info.height,pose,limb,aim,sit:()=>pose('sit'),dispose(){if(gone)return;gone=true;release(id,made);for(const m of Object.values(look3))m.dispose();glass.dispose();for(const e of eyes)for(const m of e.children){m.geometry.dispose();if(m.material!==glass)m.material.dispose()}skeleton.dispose()}};
}
async function unpack(id){
 const file=(await load[id]()).default,bytes=file instanceof Uint8Array?file:new Uint8Array(file),size=new DataView(bytes.buffer,bytes.byteOffset).getUint32(0,true);
 const info=JSON.parse(new TextDecoder().decode(bytes.subarray(4,4+size)));let at=4+size;
 const read=reader(await inflate(bytes.subarray(at,at+info.body)));at+=info.body;
 const pic={iris:irisPicture(info.iris)};
 const jobs=info.images.map(([name,n])=>{const b=bytes.subarray(at,at+n);at+=n;return createImageBitmap(new Blob([b],{type:'image/webp'}),{imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none',...light?{resizeWidth:/^(mouth|leather)$/.test(name)?256:512,resizeQuality:'high'}:{}}).then(img=>{
  const t=new T.Texture(img);t.flipY=false;t.colorSpace=/^(detail|clothn|handn|folds)$/.test(name)?T.NoColorSpace:T.SRGBColorSpace;t.anisotropy=8;t.needsUpdate=true;pic[name]=t;
  if(light)t.onUpdate=()=>{t.onUpdate=null;img.close()}; // the graphics card has its own copy
 })});
 const parts=info.meshes.map(row=>({row,geometry:geometry(row,read,info)}));
 await Promise.all(jobs);return {info,parts,pic};
}
