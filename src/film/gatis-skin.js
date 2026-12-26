import {asset} from '../stream.js';
import {SRGBColorSpace,TextureLoader,Vector3} from 'three';

// Twice the texel density around the features. The patch covers (192,32) to
// (832,544) in the 1024 px MakeHuman atlas, measured from its upper left.
export async function faceMap(pic,source){
 const {default:url}=await (source?source():import('./actors/gatis-face.jpg'));
 const map=await new TextureLoader().loadAsync(await asset(url));
 map.colorSpace=SRGBColorSpace;map.anisotropy=4;pic.portrait=map;
}

const freckles=`
 // Keep the scatter in unfolded UV space. Only the broad cheek mask is bilateral.
 vec2 spotUV=mat2(.9063,.4226,-.4226,.9063)*vec2(faceUV.x*640.,q.y)/10.5;
 vec2 spotCell=floor(spotUV);
 vec4 fleck=fract(spotCell.xyyx*vec4(.1031,.0973,.1099,.1030)+freckleInfo.x*vec4(.1337,.271,.139,.014));
 fleck+=dot(fleck,fleck.wzxy+31.7);
 fleck=fract((fleck.xxyz+fleck.yzzw)*fleck.zywx);

 // Filter each spot by the pixel footprint before it can sparkle. Its soft
 // edge stays inside the cell even when the footprint covers several cells.
 vec2 footprint=fwidth(spotUV);
 float radius2=pow2(.145+.111*fleck.z*fleck.z);
 float area=radius2+.14*dot(footprint,footprint);
 vec2 delta=fract(spotUV)-(.284+.432*fleck.xy);
 delta.y*=1.+.32*fleck.w;
 float fleckShape=pow2(max(0.,1.-dot(delta,delta)/min(area,.08)))*radius2/area;
 float frecklesOnCheek=cheekPad*smoothstep(237.,259.,q.y)*(1.-smoothstep(308.,353.,q.y));
 float frecklesOnNose=noseOil*smoothstep(211.,249.,q.y)*(1.-smoothstep(273.,306.,q.y));
 float dusting=max(frecklesOnCheek,.77*frecklesOnNose)*flesh*step(fleck.w,freckleInfo.y);
 float pigmentLoad=dusting*fleckShape*freckleInfo.z*(1.-smoothstep(.34,.61,max(footprint.x,footprint.y)));
 colour*=1.-vec3(.66,.89,1.)*pigmentLoad;
`;

// Portrait UV in texels, folded about the bridge of the nose. Keep all masks
// in this space so the fine texture follows the lids and lips as they move.
const portraitColour=`
 float cheekPad=exp(-pow2((q.x-126.)/80.)-pow2((q.y-280.)/59.));
 float noseOil=exp(-pow2(q.x/33.)-pow2((q.y-281.)/52.));
 float lipSkin=1.-smoothstep(.56,1.21,pow2(q.x/56.)+pow2((q.y-391.)/34.));
 float wetLip=lipSkin*smoothstep(380.,405.,q.y);
 float browHeight=180.+browTint.z+10.*pow2((q.x-96.)/76.);
 float browDist=abs(q.y-browHeight);
 float browArea=smoothstep(6.,24.,q.x)*(1.-smoothstep(149.,186.,q.x))*(1.-smoothstep(13.,23.,browDist));
 float browDye=browTint.x+browTint.y*smoothstep(77.,152.,q.x)+.038*browTint.z*smoothstep(4.,14.,browDist);
 vec3 beneath=texture2D(portrait,faceUV+vec2(0.,.079),2.).rgb*vec3(.98,1.145,1.22);
 colour+=max(beneath-colour,vec3(0.))*browArea*browDye;

 // The atlas already has warm cheeks. Preserve fine luminance changes but
 // damp isolated chroma speckles and compensate part of the vertex blush.
 float flesh=smoothstep(.042,.18,softColour.g)*(1.-lipSkin)*(1.-browArea);
 vec3 change=colour-softColour;
 colour-=flesh*(.25*change+.27*(change-vec3(dot(change,vec3(.33,.51,.16)))));
 float redness=smoothstep(.026,.242,softColour.r-1.55*softColour.g)*flesh;
 float flush=(.82*cheekPad+.58*noseOil)*(1.-lipSkin);
 colour*=vec3(1.-.065*redness,1.+.085*redness+.107*flush,1.+.041*redness+.047*flush);
 // Ease the transition from the eye socket to the top of the cheek.
 float trough=exp(-pow2((q.x-88.)/58.)-pow2((q.y-247.)/21.))*flesh;
 colour*=1.+vec3(.075,.105,.14)*trough;
 // Keep the cheek warm without layering the painted red patch over
 // the vertex flush. Fall off gently towards the jaw and the nose.
 colour*=vec3(1.-.032*cheekPad,1.+.028*cheekPad,1.+.04*cheekPad);
 colour*=mix(vec3(1.),vec3(.91,1.24,1.12),lipSkin);
 ${freckles}
`;

// Soft colour beneath the short hairs. The cheek line sweeps back up
// from the chin. Tomass only has a small patch at the tip of his chin.
const stubble=`
 float jaw=temple.y-6.*pow2(temple.x);
 float beard=(1.-smoothstep(1.642,1.666,jaw))*smoothstep(1.615,1.637,temple.y);
 float tuft=exp(-pow2(temple.x/.018)-pow2((temple.y-1.651)/.009));
 float shadow=dot(beardTint,vec2(beard,tuft))*smoothstep(.057,.111,temple.z);
 // Long strands need a soft undercoat over the whole jaw. Apply after the
 // portrait replaces the vertex colour so it still shows in close-ups.
 if(beardTint.x>.5){
  float side=smoothstep(.018,.069,abs(temple.x));
  float chin=smoothstep(1.593,1.62,temple.y)*(1.-smoothstep(1.664+.029*side,1.678+.037*side,temple.y));
  shadow=beardTint.x*chin*smoothstep(.116-.084*side,.141-.078*side,temple.z);
 }
 diffuseColor.rgb*=1.-vec3(1.,.93,.82)*shadow*clamp(1.-grain*3.,.6,1.45);
`;

const pigment=gallery=>`
 vec2 faceUV=(vMapUv*1024.-vec2(192.,480.))/vec2(640.,512.);
 vec2 edge=smoothstep(vec2(.02),vec2(.17,.13),min(faceUV,1.-faceUV));
 float coverage=edge.x*edge.y;
 vec3 colour=texture2D(portrait,faceUV,-.45).rgb;
 // Warmth comes from both the atlas and the vertex flush.
 colour*=vec3(.98,1.145,1.22);
 vec2 q=vec2(abs(faceUV.x-.5)*640.,(1.-faceUV.y)*512.);
 vec3 softColour=texture2D(portrait,faceUV,2.).rgb*vec3(.98,1.145,1.22);
 float grain=colour.g-softColour.g;
 ${gallery?portraitColour:''}
 // The portrait replaces the atlas, so it needs the same material tint.
 diffuseColor.rgb=mix(diffuseColor.rgb,colour*diffuse,.94*coverage);

 // The short furrows between the brows deepen with the scowl. Cheek
 // folds travel with the smile morph. Distances are in atlas texels.
 float frown=exp(-pow2((q.x-8.-.19*(176.-q.y))/2.7)-pow2((q.y-178.)/27.));
 float cheek=exp(-pow2((q.x-62.-.56*(q.y-350.))/4.6)-pow2((q.y-351.)/31.));
 float crease=(expression.x*frown+expression.y*cheek)*coverage;
 float forehead=exp(-pow2(q.x/141.)-pow2((q.y-138.)/33.))*coverage;
 // Carry the cheek grain across the jaw/neck seam. Rest coordinates keep
 // it fixed in the skin when the head turns.
 vec2 neckUV=vec2(temple.x*.65+temple.z,temple.y)*2.65;
 vec2 pores=vec2(.222,.51)+.086*abs(fract(neckUV/.17)*2.-1.);
 float detail=texture2D(portrait,pores).g-.256;
 float ear=smoothstep(.072,.086,abs(temple.x))*(1.-smoothstep(.021,.046,length(temple.yz-vec2(1.735,.044))));
 float border=(1.-coverage)*smoothstep(1.53,1.66,temple.y);
 ${gallery?stubble:''}
 diffuseColor.rgb*=1.-.33*crease;
 diffuseColor.rgb*=mix(vec3(1.),${gallery?'vec3(.97,.87,.82)':'vec3(.94,.77,.71)'},ear);
 diffuseColor.rgb*=1.+border*.92*detail;
 diffuseColor.rgb+=grain*coverage*(${gallery?'.066+(.18*expression.z-.19)*forehead':'.09+(.55*expression.z-.55)*forehead'});
 diffuseColor.rgb=max(diffuseColor.rgb,vec3(.001));
`;

// Fine relief catches the key light. Fade it away when the face gets small,
// or at grazing angles where texture derivatives can be very large.
const relief=`
 float nearFace=(1.-smoothstep(.85,2.4,length(vViewPosition)));
 float skin=nearFace*coverage*smoothstep(.02,.2,colour.g);
 float relief=grain*.63-crease*.06;
 vec2 slope=vec2(dFdx(relief),dFdy(relief));
 normal=perturbNormalArb(-vViewPosition,normal,clamp(slope,vec2(-.09),vec2(.09))*skin,faceDirection);
 roughnessFactor=clamp(roughnessFactor-skin*(.076+grain*.29),.36,1.);
`;

// In the portraits the red channel supplies actual pore and lip height.
// A freckle in the colour texture should not leave a pit in the cheek.
const portraitRelief=`
 float nearFace=1.-smoothstep(.77,2.18,length(vViewPosition));
 float facing=smoothstep(.18,.66,abs(dot(normalize(vViewPosition),normal)));
 float skin=nearFace*coverage*facing*smoothstep(.018,.14,colour.g)*(1.-.87*browArea);
 float heightDetail=texture2D(bumpMap,vBumpMapUv).r-.62;
 float relief=heightDetail*(.46+.28*lipSkin)+clamp(grain,-.046,.046)*.28-.041*crease;
 vec2 slope=vec2(dFdx(relief),dFdy(relief));
 normal=perturbNormalArb(-vViewPosition,normal,clamp(slope,vec2(-.051),vec2(.051))*skin,faceDirection);
 // A soft sheen over the nose and forehead. Cheeks stay mostly matte.
 float oil=.069*noseOil+.036*forehead+.12*wetLip;
 float finish=.603+.036*cheekPad+.095*browArea-.071*lipSkin-oil;
 roughnessFactor=mix(roughnessFactor,clamp(mix(finish,roughnessFactor,.38)+heightDetail*.32,.394,.8),coverage);
`;

export function gatisSkin(material,map,index=-1){
 const gallery=index>=0;
 material.specularIntensity=gallery?.51:.72;
 const expression={value:new Vector3()},base=material.onBeforeCompile;
 material.customProgramCacheKey=()=>gallery?'actor-portrait-skin':'actor-gatis-skin';
 material.onBeforeCompile=s=>{
  base(s);
  Object.assign(s.uniforms,{portrait:{value:map},expression});
  if(gallery){
   // Lighten the underpainting below individual hairs. Gatis has a lower,
   // wider painted brow. Eduards' brows fade especially at the temples.
   const tint=index===0?[.078,.053,6]:index===1?[.1,.22,0]:[.093,.052,0];
   s.uniforms.browTint={value:new Vector3(...tint)};
   s.uniforms.beardTint={value:[index===0?.31:index===6?.94:0,index===5?.23:0]};
   // Seed, density and contrast on each face.
   const spots=[[7,.25,.32],[13,.55,.54],[23,.3,.36],[31,.5,.51],[43,.22,.31],[59,.44,.44],[71,.18,.27]];
   s.uniforms.freckleInfo={value:new Vector3(...spots[index])};
   s.fragmentShader='uniform vec3 freckleInfo;uniform vec2 beardTint;uniform vec3 browTint;\n'+s.fragmentShader;
  }
  s.vertexShader='varying vec3 temple;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n temple=position;');
  s.fragmentShader='varying vec3 temple;uniform sampler2D portrait;uniform vec3 expression;\n'+s.fragmentShader
   .replace('#include <map_fragment>','#include <map_fragment>\n'+pigment(gallery))
   .replace('#include <clearcoat_normal_fragment_begin>',(gallery?portraitRelief:relief)+'\n#include <clearcoat_normal_fragment_begin>');
 };
 return w=>expression.value.set(w.browDown,Math.max(w.sneer,w.smile),w.browUp);
}

// Round off the corners of the ears before computing the normals. Work on
// the welded points so the two sides of each UV seam stay together.
export function roundEars(p,tris,pair){
 const near=new Map();
 for(let i=0;i<p.length;i+=3){
  if(Math.abs(p[i])>.078&&Math.abs(p[i+1]-1.733)<.034&&Math.abs(p[i+2]-.044)<.028)near.set(i,new Set());
 }
 for(let t=0;t<tris.length;t+=3){
  for(let k=0;k<3;k++){
   const a=pair[tris[t+k]]*3,b=pair[tris[t+(k+1)%3]]*3;
   near.get(a)?.add(b);near.get(b)?.add(a);
  }
 }
 for(const factor of [.52,.42]){
  const original=p.slice();
  for(const [i,ring] of near){
   // The second pass is only for the rim. Keep the inner folds.
   if(!ring.size||factor<.5&&Math.abs(p[i+1]-1.733)<.018&&Math.abs(p[i])<.093)continue;
   for(let k=0;k<3;k++){
    let pull=0;
    for(const j of ring)pull+=original[j+k]-original[i+k];
    p[i+k]+=factor*pull/ring.size;
   }
  }
 }
}
