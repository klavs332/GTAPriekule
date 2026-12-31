// The 56 000 trees of the town. Near the car each of them is a real shape from tree-shapes.js with thousands
// of leaves, farther away a simpler one and in the distance a picture that is taken of that very shape while
// the game loads. All three are lit by the same rules: the sun reaches a leaf as far as the crown lets it
// through, leaves glow against the light, and the shade inside is green and never black.
import * as THREE from 'three';
import {H} from './height.js';
import {winter,festive} from './season.js';
import {crowds,countAhead} from './crowds.js';
import {part,light as coarse,touch} from './device.js';
const {basic,pick,light,medium,poor,thrifty,plus}=part('koki'),full=!light&&!medium,view=part('talums'),real=part('kokutalums'),shady=!part('kokuenas').own;
import {levelOf,lookAt} from './picture-level.js';
import {RAIN} from './gloom.js';
import {sight} from './haze.js';
import {gusts,windUniforms,blow} from './wind.js';
import {kinds,AIRY,LEANING,ROUND,POLLARD,seeded,treeShapes} from './tree-shapes.js';
import {barkPictures,leafAtlas} from './tree-pictures.js';
// Where the detailed tree, the simpler one and the picture of it end, in metres. The last lies
// beyond the end of the haze in light.js. Over BLEND metres one dissolves into the next.
const REACH=[...real.step==='maza'?[8,32]:real.pick(real.basic?[8,32]:real.poor||real.own?[24,58]:[36,88],real.thrifty?[30,72]:[46,112],[56,132],[festive?50:60,138]),view.pick(view.basic?130:view.poor?200:258,view.thrifty?300:366,468)],BLEND=pick(10,14,18);
const STEP=3,SPARE=STEP+1; // the lists are renewed after STEP metres, so they hold a little more
const TAU=Math.PI*2,variants=kinds.length;
// The lists begin with the trees ahead: wedges with half of such an angle, each wider than the last, and then the rest. A camera draws
// no more than up to the first wedge that holds its whole view. The point lies BACK metres behind it, as the lists live for STEP metres.
const WEDGES=[16,24,32,40,48,56,64,72,80].map(a=>[Math.sin(a/360*TAU),Math.cos(a/360*TAU)]),SINE=Float64Array.from(WEDGES,w=>w[0]),COSINE=Float64Array.from(WEDGES,w=>w[1]);
const ALL=WEDGES.length,RANKS=ALL+1,BACK=5,BANDS=4; // in a wedge the near ones come first, in so many steps: they hide what is behind
/** The first wedge that something `aside` of its middle and `ahead` of its point touches, or lies in with a `size` of 0. */
function wedge(ahead,aside,size){
 // Outside both edges means outside all the wedges in between. With aside >= 0
 // the expression either decreases or has a single maximum in this quadrant.
 if(aside*COSINE[0]-ahead*SINE[0]<=size)return 0;
 if(aside*COSINE[ALL-1]-ahead*SINE[ALL-1]>size)return ALL;
 let k=1;while(k<ALL-1&&aside*COSINE[k]-ahead*SINE[k]>size)k++;
 return k;
}
const VIEWS=4,TILE=pick(96,128,192,256),GRID=8; // pictures of each tree from so many sides

/** Leaves in summer, linear light: linden, maple, oak, ash, birch, spruce, pine, apple. */
const summer=[[.123,.207,.047],[.107,.184,.042],[.079,.152,.048],[.118,.202,.064],[.148,.228,.054],[.042,.105,.063],[.071,.142,.077],[.112,.185,.054]];
/** Twigs without leaves have the colour of young bark: grey-brown, those of a birch reddish. */
const twigs=[[.240,.188,.136],[.236,.190,.142],[.216,.180,.136],[.224,.196,.148],[.215,.146,.126],null,null,[.232,.172,.130]];

// ---- How a tree is lit ----

const declare=`
 varying vec4 vReach;varying vec2 shown;
 vec4 reach;float leafy;
 // The picture of the leaves holds brightness, hue and tilt. Above .9 the hue means wood.
 vec3 foliage(vec3 t,vec3 base,float other){
  ${festive?`if(base.r>base.g){
   // A bare tree: the hue of its twigs, while the light grey of a trunk stays as it is. In the snow rime on the upper side.
   float d=t.r*t.r*(.5+2.7*dot(base,vec3(.30,.59,.11)));vec3 tone=mix(base/dot(base,vec3(.30,.59,.11)),vec3(1.,.97,.92),smoothstep(.28,.55,d));
   return mix(d*tone,vec3(.66,.72,.80),${winter?'min(1.,t.g*(.35+.95*smoothstep(-.25,.6,dot(reach.xyz,viewMatrix[1].xyz)+.2*reach.w)))':'0.'});
  }`:''}
  float l=t.r*${winter?'1.25':'1.'};
  ${winter?`vec3 wood=vec3(1.,.95,.88)*l*l*1.1,snow=vec3(.66,.72,.80)*(.55+.55*l);
  float up=smoothstep(-.25,.6,dot(reach.xyz,viewMatrix[1].xyz)+.2*reach.w);
  return mix(mix(wood,base*l*1.3,other),snow,min(1.,t.g*mix(1.,.35+1.25*up,other)));`
  :`float wood=smoothstep(.80,.93,t.g),warm=(t.g-.46)*1.45;
  // Young leaves at the tips are warmer. Cool reflected sky colours the older leaves below.
  vec3 age=mix(vec3(.78,.89,1.22),vec3(1.13,1.07,.87),smoothstep(.20,.87,l));
  vec3 leaf=base*age*max(vec3(0.),vec3(1.+warm,1.+warm*.20,1.-warm*.88))*l*1.72;
  return mix(leaf,l*l*mix(vec3(1.,.93,.84),vec3(1.30,.72,.40),other),wood);`}
 }`;
const lighting=`
 void RE_Direct_Tree(const in IncidentLight directLight,const in vec3 geometryPosition,const in vec3 geometryNormal,const in vec3 geometryViewDir,const in vec3 geometryClearcoatNormal,const in LambertMaterial material,inout ReflectedLight reflectedLight){
  vec3 to=directLight.direction,lit=directLight.color*RECIPROCAL_PI*material.diffuseColor;
  float through=clamp(reach.w+dot(reach.xyz,to),0.,1.),facing=dot(geometryNormal,to);
  // Wood is lit from one side only, leaves on both: against the light they glow yellowish green.
  vec3 wood=lit*max(0.,facing)*sqrt(through);
  float with=clamp(.5+.5*dot(geometryViewDir,to),0.,1.),front=smoothstep(-.75,1.,facing);
  vec3 leaves=lit*through*front*(.62+.55*with);
  ${festive?'':`
  // The sun filters through thin leaves, strongest around gaps in the canopy.
  float rim=(1.-with)*(1.-with),scatter=(.23+.82*rim+.32*max(0.,-facing));
  leaves+=lit*vec3(1.22,1.16,.45)*scatter*through*(.28+.86*through);
  ${plus?`// Light passing through a single layer of leaves concentrates around
  // the solar disc. Twigs and leaves deep inside the crown stay dark.
  float green=smoothstep(.0,.065,material.diffuseColor.g-material.diffuseColor.b);
  leaves+=lit*vec3(1.65,1.20,.30)*green*rim*rim*rim*through*through;`:''}
  ${light?'':`
  // The waxy upper surface catches small glints. Fade them before individual
  // leaves become subpixel, and broaden the reflection on wet foliage.
  float gloss=max(0.,dot(geometryNormal,normalize(geometryViewDir+to+vec3(1e-5))));
  float wet=nightState[${RAIN}].y;
  leaves+=directLight.color*(.043+.064*wet)*pow(gloss,23.-8.*wet)*through*(1.-smoothstep(12.,52.,-geometryPosition.z));`}
  `}
  reflectedLight.directDiffuse+=mix(wood,leaves,leafy);
 }
 #undef RE_Direct
 #define RE_Direct RE_Direct_Tree
`;
/** The parts of the light that both the shape and the picture of it share. */
function lit(shader){
 // Leaves must not shade themselves and their neighbours by the coarse shadow maps, that is known better already.
 const lights=THREE.ShaderChunk.lights_fragment_begin
  // Check both sides in the shadow map without turning the leaf towards
  // the sun for the hemisphere light, street lamps and headlights.
  .replace('dot(geometryNormal,directLight.direction)>0.','(leafy>.5||dot(geometryNormal,directLight.direction)>0.)')
  .replace('geometryNormal*.3-vViewPosition','geometryNormal*.3+directLight.direction*leafy*2.2-vViewPosition')
  // The wide soft shadow of ultra reads 64 texels. On thousands of leaves nobody would see it, so they take the short way.
  .replace('softShadow(','sunShadow(').replace('vDirectionalShadowCoord[0],shadowLean,','vDirectionalShadowCoord[0],')
  .replace('vDirectionalShadowCoord[0],beyond','vDirectionalShadowCoord[0]-vec4(0.,0.,leafy*.0042,0.),beyond');
 if(!lights.includes('leafy*.0042')||!lights.includes('leafy*2.2'))console.error('trees.js: the shadows in light.js have changed, leaves shade themselves');
 shader.fragmentShader=declare+shader.fragmentShader
  .replace('#include <color_fragment>','')
  .replace('#include <lights_lambert_pars_fragment>','#include <lights_lambert_pars_fragment>\n'+lighting)
  .replace('#include <normal_fragment_maps>','')
  .replace('#include <lights_fragment_begin>',lights)
  .replace('#include <aomap_fragment>',`
   // The sky above the crown, less of it farther inside, where the light has passed through other leaves.
   float open=clamp(reach.w*1.05+dot(reach.xyz,viewMatrix[1].xyz)*.42,0.,1.);
   reflectedLight.indirectDiffuse*=mix(vec3(1.),mix(${festive?'vec3(.62)':'vec3(.47,.59,.65)'},vec3(1.12),open),max(leafy,.75));
   ${festive?'':`#if NUM_DIR_LIGHTS > 0
   // Under a crown it is not dark: the sun that falls on it comes down green through many leaves.
   reflectedLight.indirectDiffuse+=directionalLights[0].color*RECIPROCAL_PI*diffuseColor.rgb*vec3(.95,1.04,.58)*leafy*(.09+.20*open);
   #endif`}
   #if NUM_HEMI_LIGHTS > 0
   // Smooth leaves mirror a little of the sky.
   ${plus&&!festive?`// A waxy leaf seen at a grazing angle reflects a strip of sky.
   float edge=1.-min(1.,abs(dot(geometryViewDir,geometryNormal)));
   reflectedLight.indirectDiffuse+=hemisphereLights[0].skyColor*(.003+.026*edge*edge*edge)*open*leafy;`:
   'reflectedLight.indirectDiffuse+=hemisphereLights[0].skyColor*.007*open*leafy;'}
   #endif`);
}
const alphaRule=(soft,layer='0.',blend=false)=>`
  vec2 stepX=dFdx(at),stepY=dFdy(at);
  float small=.5*log2(max(1e-8,max(dot(stepX,stepX),dot(stepY,stepY))));
  ${festive?`if(vColor.r>vColor.g){
   // Twigs thinner than a point cover just a part of it, so the sky stays in between. In the far pictures
   // grain fills the steps between four samples.
   a=small<0.?clamp((a-.5)*exp2(-small)+.5,0.,1.):a*(.78+.08*min(small,3.));
   float level=fract(grain+${layer});
   ${soft?'diffuseColor.a=clamp((a-.06)*1.1+(level-.5)*.18,0.,1.);if(diffuseColor.a<.07)discard;':blend?'if(a<.02)discard;diffuseColor.a=min(a,1.);':'if(a<.10+.80*level)discard;'}
  }else`:''}{
   // Thin leaves would vanish as the picture shrinks: every level of it holds on to what it covers.
   a*=1.+.12*max(0.,small);
   ${soft?'diffuseColor.a=clamp((a-.42)/max(fwidth(a),.02)+.5,0.,1.);if(diffuseColor.a<.04)discard;':'if(a<.42)discard;'}
  }`;
const grain=`
  // The next level of detail fills in first and only then the previous one dissolves, so the sky never shows through.
  float grain=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  if(grain>=shown.x||grain<shown.y)discard;`;
const fading=`
  float away=distance(instanceMatrix[3].xz,eye);
  shown=vec2(smoothstep(span.x,span.y,away),smoothstep(span.z,span.w,away));
  ${plus?`// The list overlaps the next level. If fully faded, clip the entire
  // instance before evaluating the wind, twigs and bark. Shadows have their own shader.
  if(shown.x<=0.||shown.y>=1.){gl_Position=vec4(2.,2.,2.,1.);return;}`:''}`;
// Individual trees of a species share their mesh. Vary the reach and
// droop of whole limbs continuously, including their leaves and shadows.
const growth=light?'':`
  float seed=dot(instanceMatrix[3].xz,vec2(.73,.41));
  float lobe=sin(seed+dot(position,vec3(4.,8.,-6.)));
  transformed.xz*=1.+.068*lobe;
  transformed.y+=.135*lobe*dot(position.xz,position.xz);`;
// Gusts travel over the town from the south-west. The crown leans with them, more towards the top.
const wind=`
  vec2 from=instanceMatrix[3].xz;
  float phase=dot(from,vec2(.13,.09)),own=fract(phase*3.7)*6.283,tall=length(instanceMatrix[1].xyz);
  float gust=.2+1.1*gusts(from,time);
  // Metres in the world.
  vec2 lean=(vec2(.80,.60)*(.35+sin(time*.95+phase)+.4*sin(time*2.1+own))+vec2(-.60,.80)*.45*sin(time*.71+own))*gust*tall*.0036*position.y*position.y;`;

/** `soft` blends the edges of the leaves over the samples of a pixel instead of cutting them. A picture of the light level has only one sample. */
function material(map,soft,more){
 const m=new THREE.MeshLambertMaterial({map,side:THREE.DoubleSide,...more});
 m.defines={NO_SNOW:1,TREE_CANOPY:!festive};
 if(soft){
  // The transparency only says how many samples a leaf covers. What the canvas holds stays opaque.
  Object.assign(m,{alphaToCoverage:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.ZeroFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor});
 }
 return m;
}
const uniforms={...windUniforms,eye:{value:new THREE.Vector2()}};
/** Shadows need the same outline. */
function shadowOf(name,vertex,cut){
 const m=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide});
 m.customProgramCacheKey=()=>name;
 m.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,uniforms);
  vertex(shader);
  shader.fragmentShader=cut.head+shader.fragmentShader.replace('#include <map_fragment>',cut.body).replace('#include <alphatest_fragment>','');
 };
 return m;
}

/** The shapes near the car. */
function shapeMaterial(leaves,bark,thin=false){
 const soft=!coarse&&!thin,m=material(leaves,soft),size=`vec2(${leaves.image.width||4096}.,${leaves.image.height||1024}.)`;
 // Strong computers see a twig from its edge as fine as the picture is, the others with one look: in winter many bare crowns stand behind each other.
 const finer=winter?'-.3':'-.5',leafLook=full?`texture2D(map,vMapUv,${finer})`:`textureLod(map,vMapUv,${levelOf('map','dFdx(vMapUv)','dFdy(vMapUv)',true)}${finer})`;
 m.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,uniforms,{bark:{value:bark}});
  shader.vertexShader=gusts+'uniform float time;uniform vec2 eye;attribute vec4 span,look,glow;varying vec4 vReach,vLook;varying vec3 vBark,vSpot;varying vec2 shown;\n'+shader.vertexShader
   .replace('#include <color_vertex>',`#include <color_vertex>
    vLook=vec4(min(look.x,2.),look.yzw);vBark=vec3(0.);shown=vec2(1.,0.);vSpot=position;vReach=glow;
    #ifdef USE_INSTANCING
    ${fading}
    mat3 turned=mat3(instanceMatrix);
    vec3 grown=vec3(length(turned[0]),length(turned[1]),length(turned[2]));
    vSpot=turned*position;
    vReach.xyz=(viewMatrix*vec4(turned[0]/grown.x*glow.x+turned[1]/grown.y*glow.y+turned[2]/grown.z*glow.z,0.)).xyz;
    if(look.x>1.5){
     // Bark repeats every .7 by 1.4 metres. Each stem has a grey or a brown of its own.
     float layer=floor(look.x),thick=fract(look.x)/18.*grown.x;
     float own=fract(sin(dot(instanceMatrix[3].xz,vec2(12.99,78.23)))*4375.85),brown=fract(own*17.3);
     vBark=vec3(uv.x*max(1.,floor(6.283*thick/.7+.5))+own,uv.y*grown.y/1.4+brown,layer-2.);
     vLook.yzw*=mix(vec3(.94,1.,1.05),vec3(1.10,.99,.86),brown)*(.78+.44*own);
    }
    #endif`)
   .replace('#include <begin_vertex>',`#include <begin_vertex>
    #ifdef USE_INSTANCING
    {
     ${growth}
     ${wind}
     // Boughs rock, more at their ends, and the tips of the leaves tremble. It follows from the place
     // in the tree, so every level of detail moves alike. The roots stay put.
     float out_=dot(position.xz,position.xz),bough=dot(position,vec3(7.,5.,-6.))+own;
     lean+=vec2(.8,.5)*gust*tall*.028*out_*sin(time*1.7+bough);
     transformed.y+=gust*.020*out_*sin(time*1.3+bough*1.3);
     if(look.x<1.5){float tip=fract(look.w)*2.,k=floor(look.w);transformed+=tip*(.0007+.0012*gust)*sin(time*vec3(3.1,4.3,3.7)+own+vec3(k,k*1.7,k*2.3));}
     transformed.x+=dot(lean,instanceMatrix[0].xz)/dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz);
     transformed.z+=dot(lean,instanceMatrix[2].xz)/dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz);
     if(shown.x<=0.||shown.y>=1.)transformed=vec3(0.); // nothing left of it
    }
    #endif`);
  shader.fragmentShader='varying vec4 vLook;varying vec3 vBark,vSpot;uniform mediump sampler2DArray bark;\n'+shader.fragmentShader
   .replace('#include <map_fragment>',`${grain}
    reach=vReach;leafy=step(vLook.x,1.5);
    vec2 barkX=dFdx(vBark.xy),barkY=dFdy(vBark.xy);
    // The bark only where there is wood: most of a crown has none.
    vec4 t=${leafLook},skin=vec4(.5);if(leafy<.5)skin=${lookAt('bark','vBark','barkX','barkY')};
    float a=t.a;vec2 at=vMapUv*${size};
    vec2 slope=vec2(0.);
    if(leafy>.5){
     t.rgb/=max(t.a,.06);
     ${winter?'t.r*=vLook.y;':'if(t.g<.8)t.g=clamp(t.g+vLook.z*.5,0.,.8);t.r*=vLook.y;'}
     diffuseColor.rgb=foliage(t.rgb,vColor,${winter?'vLook.x':'0.'});
    }`+`else{
     a=1.;
     // An old birch is black and furrowed at its foot.
     float foot=vBark.z>.5&&vBark.z<1.5?1.-smoothstep(.15,.55,vSpot.y*.42-(skin.r-.5)*.5+skin.a*.25):0.;
     ${light?'':'if(foot>0.)skin=mix(skin,textureGrad(bark,vec3(vBark.xy,0.),barkX,barkY),foot);'}
     float rough=skin.r*1.62;
     ${light?'':`// Mottling over several metres breaks up the repeating furrows.
     vec4 coarse=textureGrad(bark,vec3(vBark.xy*vec2(1.,.34),vBark.z),barkX*vec2(1.,.34),barkY*vec2(1.,.34));
     rough*=clamp(.65+.58*coarse.r,.65,1.22);
     skin.a=min(1.,skin.a*.76+coarse.a*.62);`}
     diffuseColor.rgb=mix(vLook.yzw,vec3(.13,.12,.105),foot)*max(.08,rough*1.24-.24)*1.25;
     ${light?'':'slope=(skin.gb-.5)*2.;'}
     ${plus?`// Fine fissures cross the broad ridges. Reuse this species' bark,
     // including the pale paper on birch stems, only within a few metres.
     float detail=1.-smoothstep(3.,14.,vViewPosition.z);
     if(detail>0.){
      vec2 scale=vec2(4.,2.);
      vec3 ridges=textureGrad(bark,vec3(vBark.xy*scale+.31,vBark.z),barkX*scale,barkY*scale).rgb;
      slope+=(ridges.gb-.5)*.8*detail;
      diffuseColor.rgb*=1.+detail*(ridges.r-.5)*.42;
     }`:''}
     ${winter?`// Snow lies on the limbs and the wind has pressed some of it into the bark on one side of the trunk.
     float lies=dot(normalize(vNormal),viewMatrix[1].xyz),blown=.5+.5*dot(normalize(vSpot.xz+vec2(1e-4)),vec2(.45,-.89));
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.66,.72,.80),max(.85*smoothstep(.30,.80,lies+(rough-.7)*.25),.50*smoothstep(.62,1.05,blown+(.7-rough)*.35)));`:`
     // Grey lichen in patches higher up, moss at the foot, mostly on one side and in the clefts.
     float side=.5+.5*dot(normalize(vSpot.xz+vec2(1e-4)),vec2(.45,-.89));
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.32,.33,.24)*rough,skin.a*.64*smoothstep(.4,2.5,vSpot.y));
     float moss=(1.-smoothstep(.0,.28+1.65*side*side,vSpot.y+.64*(rough-.6)-.48*skin.a))*(.30+.70*side)*(vBark.z>.5&&vBark.z<1.5?.45:.90);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.090,.127,.034)*(.34+.99*rough),moss);`}
     diffuseColor.rgb*=.58+.42*smoothstep(.0,.48,vSpot.y);
    }
    if(leafy>.5){
     // A spray seen from its edge would be a hard streak.
     vec3 flat_=cross(dFdx(vViewPosition),dFdy(vViewPosition));
     float angle=abs(dot(flat_,vViewPosition))*inversesqrt(max(1e-12,dot(flat_,flat_)*dot(vViewPosition,vViewPosition)));
     ${light||festive?'':`// Close broad leaves show the distortion first. A far crown needs its full cover.
     if(vLook.x<.5){
      float close=1.-smoothstep(12.,34.,vViewPosition.z);
      angle*=1.-.32*close;
      // A thin twig must still join the leaves to the wood behind them.
      a*=1.+.82*close*smoothstep(.67,.92,t.g);
     }`}
     a*=smoothstep(.06,.30,angle);${alphaRule(soft,'vLook.w*.618',thin)}
    }
   `)
   .replace('#include <normal_fragment_begin>',`
    vec3 normal=normalize(vNormal),nonPerturbedNormal=normal;
    if(leafy>.5){
     // Every leaf is tilted its own way.
     vec3 aside=normalize(cross(normal,viewMatrix[1].xyz)+vec3(1e-4));
     normal=normalize(normal+aside*(t.b-.5)*1.7+viewMatrix[1].xyz*(t.r-.6)*.5);
    }${light?'':`else{
     vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);vec2 u=dFdx(vBark.xy),v=dFdy(vBark.xy);
     vec3 q=cross(dy,normal),r=cross(normal,dx),T=q*u.x+r*v.x,B=q*u.y+r*v.y;
     float k=max(dot(T,T),dot(B,B));
     normal=normalize(normal-(T*slope.x+B*slope.y)*(k==0.?0.:inversesqrt(k))*1.25);
    }`}`);
  lit(shader);
 };
 return m;
}

// ---- The picture of a tree for the distance ----

/** Takes the pictures: [brightness, hue, light from everywhere], and [direction of the light, needles or orange bark]. */
function portraits(renderer,shapes,leaves,bark){
 const S=TILE,target=new THREE.WebGLRenderTarget(S*GRID,S*GRID,{count:2,depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});
 for(const t of target.textures)t.anisotropy=1;
 if(!renderer)return target;
 const large=new THREE.WebGLRenderTarget(S*2,S*2,{count:2,samples:4}),scene=new THREE.Scene(),camera=new THREE.OrthographicCamera();
 const draw=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,side:THREE.DoubleSide,uniforms:{map:{value:leaves},bark:{value:bark}},
  vertexShader:`in vec4 look,glow;out vec4 vLook,vGlow;out vec3 vBark;out vec2 at;
  void main(){at=uv;vGlow=glow;vLook=vec4(min(look.x,2.),look.yzw);vBark=look.x>1.5?vec3(uv.x*2.,uv.y*12.,floor(look.x)-2.):vec3(0.);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`layout(location=0) out vec4 one;layout(location=1) out vec4 two;
  in vec4 vLook,vGlow;in vec3 vBark;in vec2 at;uniform sampler2D map;uniform mediump sampler2DArray bark;
  void main(){
   vec4 t=texture(map,at,-.5),skin=texture(bark,vBark);
   if(vLook.x<1.5){
    vec2 q=at*vec2(textureSize(map,0)),X=dFdx(q),Y=dFdy(q);
    ${festive?'bool bare=vLook.x<.5;if(bare&&t.a*1.02<fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+vLook.w*.618))discard;\n    if(!bare)':''}if(t.a*(1.+.12*max(0.,.5*log2(max(dot(X,X),dot(Y,Y)))))<.42)discard;
    t.rgb/=max(t.a,.06);t.r*=vLook.y;
    ${winter?'':'if(t.g<.8)t.g=clamp(t.g+vLook.z*.5,0.,.8);'}
    one=vec4(min(1.,t.r*.8),t.g,vGlow.w,1.);two=vec4(vGlow.xyz*.4+.5,vLook.x);
   }else{
    vec3 c=vLook.yzw*skin.r*2.;float l=sqrt(dot(c,vec3(.34,.36,.30)));
    one=vec4(min(1.,l*.8),${winter?'.38':'1.'},vGlow.w,1.);two=vec4(vGlow.xyz*.4+.5,${winter?'0.':'clamp((c.r/c.g-1.25)*1.6,0.,1.)'});
   }
  }`});
 const shrink=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,depthTest:false,depthWrite:false,blending:THREE.NoBlending,uniforms:{a:{value:large.textures[0]},b:{value:large.textures[1]},corner:{value:new THREE.Vector2()}},
  vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`layout(location=0) out vec4 one;layout(location=1) out vec4 two;uniform sampler2D a,b;uniform vec2 corner;
  void main(){
   ivec2 p=ivec2(gl_FragCoord.xy-corner)*2;one=two=vec4(0.);
   for(int i=0;i<4;i++){ivec2 q=p+ivec2(i&1,i>>1);one+=texelFetch(a,q,0)*.25;two+=texelFetch(b,q,0)*.25;}
  }`});
 const mesh=new THREE.Mesh(shapes[0],draw),quad=new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3)),shrink),stage=new THREE.Scene();
 mesh.frustumCulled=quad.frustumCulled=false;scene.add(mesh);stage.add(quad);
 function take(){
  const {autoClear}=renderer,alpha=renderer.getClearAlpha(),clear=renderer.getClearColor(new THREE.Color());
  renderer.setClearColor(0,0);renderer.autoClear=false;
  renderer.setRenderTarget(target);renderer.clear();
  // Both atlases are only sampled once they are complete. Three otherwise
  // rebuilds the entire mip chain after every single view.
  for(const t of target.textures)t.generateMipmaps=false;
  shapes.forEach((shape,type)=>{
   mesh.geometry=shape;const {half}=shape.userData;
   Object.assign(camera,{left:-half,right:half,bottom:-.03,top:1.12,near:.1,far:9});camera.updateProjectionMatrix();
   for(let view=0;view<VIEWS;view++){
    const a=view*TAU/VIEWS,k=type*VIEWS+view,x=k%GRID*S,y=Math.floor(k/GRID)*S;
    camera.position.set(Math.cos(a)*4,0,Math.sin(a)*4);camera.lookAt(0,0,0);
    renderer.setRenderTarget(large);renderer.clear();renderer.render(scene,camera);
    target.viewport.set(x,y,S,S);target.scissor.set(x,y,S,S);target.scissorTest=true;shrink.uniforms.corner.value.set(x,y);
    if(k===shapes.length*VIEWS-1)for(const t of target.textures)t.generateMipmaps=true;
    renderer.setRenderTarget(target);renderer.render(stage,camera);
   }
  });
  target.viewport.set(0,0,S*GRID,S*GRID);target.scissorTest=false;
  renderer.setRenderTarget(null);renderer.setClearColor(clear,alpha);renderer.autoClear=autoClear;
 }
 take();
 renderer.domElement.addEventListener('webglcontextrestored',()=>setTimeout(take));
 return target;
}
// It turns to the eye, or in the shadow maps to the light, and shows the two nearest sides of the tree.
const plateVertex=shadow=>shader=>{
 shader.vertexShader=gusts+'uniform float time;uniform vec2 eye;attribute vec4 span;attribute vec2 plate;varying vec4 vReach;varying vec2 shown;varying vec4 sides;varying vec3 turn;\n'+shader.vertexShader
  .replace('#include <begin_vertex>',`
   vec3 heart=instanceMatrix[3].xyz,X=instanceMatrix[0].xyz,Y=instanceMatrix[1].xyz,Z=instanceMatrix[2].xyz;
   vec3 grown=vec3(length(X),length(Y),length(Z));
   shown=vec2(1.,0.);vReach=vec4(0.);
   ${shadow?'vec2 to=normalize(vec2(viewMatrix[0][2],viewMatrix[2][2]));':`${fading}
   vec2 to=normalize(cameraPosition.xz-heart.xz);`}
   vec3 right=vec3(to.y,0.,-to.x);
   vec2 inside=vec2(dot(X,vec3(to.x,0.,to.y))/grown.x,dot(Z,vec3(to.x,0.,to.y))/grown.z);
   turn=vec3(X.x/grown.x,X.z/grown.x,0.);
   float k=fract(atan(inside.y,inside.x)/6.2831853+1.)*${VIEWS}.,first=floor(k);
   vec2 across=vec2(dot(X/grown.x,right),dot(Z/grown.z,right));
   float wide=plate.y*length(vec2(grown.x*across.x,grown.z*across.y));
   vec2 one=uv*.996+.002,cell=vec2(mod(first,${VIEWS}.),mod(first+1.,${VIEWS}.))+plate.x*${VIEWS}.;
   sides=vec4(mod(cell.x,${GRID}.)+one.x,floor(cell.x/${GRID}.)+one.y,mod(cell.y,${GRID}.)+one.x,floor(cell.y/${GRID}.)+one.y)/${GRID}.;
   turn.z=smoothstep(.38,.62,fract(k));
   ${shadow?'vec2 lean=vec2(0.);':wind.replaceAll('position.y','high').replace('vec2 from','float high=uv.y;vec2 from')}
   vec3 place=heart+right*(uv.x*2.-1.)*wide+Y*(uv.y*1.15-.03)+vec3(lean.x,0.,lean.y);
   if(shown.x<=0.||shown.y>=1.)place=heart;
   vec3 transformed=place;`)
  .replace('#include <project_vertex>','vec4 mvPosition=viewMatrix*vec4(place,1.);gl_Position=projectionMatrix*mvPosition;')
  .replace('#include <worldpos_vertex>','vec4 worldPosition=vec4(place,1.);');
};
function plateMaterial(target){
 const soft=!coarse,m=material(target.textures[0],soft),[,second]=target.textures;
 m.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,uniforms,{second:{value:second}});
  plateVertex(false)(shader);
  shader.fragmentShader='varying vec4 sides;varying vec3 turn;uniform sampler2D second;\n'+shader.fragmentShader
   .replace('#include <map_fragment>',`${grain}
    float other=fract(grain*7.+.31);
    vec2 to=other<turn.z?sides.zw:sides.xy,gx=dFdx(sides.xy),gy=dFdy(sides.xy);
    // These pictures have no anisotropy, so this is the very same as textureGrad, only cheaper.
    float level=${levelOf('map','gx*.8','gy*.8')};
    vec4 t=textureLod(map,to,level);
    // Samples beyond the edge would see the neighbouring picture as a thin line above the tree.
    float a=t.a*(1.-smoothstep(.945,.975,vMapUv.y))*step(abs(vMapUv.x-.5),.499);vec2 at=sides.xy*${TILE*GRID}.;
    ${plus?alphaRule(soft):''}
    // Sample the lighting atlas only for fragments that survived the silhouette.
    vec4 d=textureLod(second,to,level);
    t.rgb/=max(t.a,.02);d/=max(t.a,.02);
    leafy=1.;reach.w=t.b;vec3 way=(d.xyz-.5)*2.5;
    way=vec3(way.x*turn.x-way.z*turn.y,way.y,way.x*turn.y+way.z*turn.x);
    reach.xyz=(viewMatrix*vec4(way,0.)).xyz;
    diffuseColor.rgb=foliage(vec3(t.r*1.25,t.g,0.),vColor,d.a);
    ${plus?'':alphaRule(soft)}
   `)
   .replace('#include <normal_fragment_begin>','vec3 normal=normalize(reach.xyz+viewMatrix[1].xyz*(t.r-.45)*.9+vec3(1e-4)),nonPerturbedNormal=normal;');
  lit(shader);
 };
 return m;
}

const wave=(x,z,size,shift)=>.5+.27*(Math.sin(x/size+shift)*Math.cos(z/size*1.13-shift*2)+Math.sin((x*.6-z*.8)/size*.71+shift*3)*.85);
/** Woods are not mixed evenly: here stand spruces, there birches or pines, each some 100 metres wide. */
function stand(x,z,height,sample){
 const wild=THREE.MathUtils.smoothstep(height,7,12),needles=.17+wild*.42*(wave(x,z,61,1.3)**2-.10);
 if(sample<needles)return sample/needles<THREE.MathUtils.smoothstep(wave(x,z,83,4.1),.45,.70)*wild*.85?7:6;
 const rest=(sample-needles)/(1-needles),birches=.24+wild*.45*(wave(x,z,47,2.6)-.45);
 return rest<birches?4+Math.floor(rest/birches*1.999):Math.min(3,Math.floor((rest-birches)/(1-birches)*4));
}

function grove(trees,trunks){
  const random = seeded();
  // Each type has its own meshes, so the three groups can move independently.
  const groups=Array.from({length:3},()=>({cells:new Map(),meshes:[],generation:0,x:0,z:0,dx:0,dz:-1,loose:false})),cellSize=100;
  const groupOf=type=>groups[type%groups.length];
  const kindOf=new Uint8Array(trees.length);
  const key = (i,j) => i * 1000 + j;
  const matrix = new THREE.Matrix4();
  // A tree only needs an editable matrix after an impact. Keep the original transforms and tints together instead of
  // a Matrix4 and Color per tree: the browser looks at every object each time it cleans up its memory, and there are 113 thousand trees.
  const packed=new Float32Array(trees.length*19),places=trees.order; // `order` comes from town.js
  const dirty=new Set(),fall=new THREE.Matrix4(),axis=new THREE.Vector3();
  function pose(angle,dx,dz,shift,lift){
    const tree=this.tree;
    tree.matrix??=new THREE.Matrix4().fromArray(packed,tree.at);
    if(angle===0)tree.matrix.copy(tree.home||tree.matrix); // felled, but it has not begun to lean yet
    else{
      tree.home??=tree.matrix.clone();
      fall.makeRotationAxis(axis.set(dz,0,-dx),angle);
      tree.matrix.multiplyMatrices(fall,tree.home);
      tree.matrix.setPosition(tree.x+dx*shift,tree.home.elements[13]+lift,tree.z+dz*shift);
    }
    dirty.add(tree);
  }
  let order=0;
  for (let index=0;index<trees.length;index++) {
    const treePoint=trees[index],x=treePoint[0],z=treePoint[1],height=treePoint[2], measured=treePoint.crown;
    // Skip the eight random draws of each discarded LiDAR return.
    while(order<(places&&places[index]>=0?places[index]:index)){for(let j=0;j<8;j++)random();order++}
    order++;
    const id = key(Math.floor(x/cellSize),Math.floor(z/cellSize));
    const sample = random();
    const avenue=x> -120&&x<122&&Math.abs(z+831-x*.17)<13;
    const birchRow=avenue&&sample>.37;
    const park=(x+55)**2+(z+510)**2<69**2||(x-1209)**2+(z+393)**2<54**2;
    const columnar=x>439&&x<450&&z>-786&&z<-764;
    let type = columnar?6:birchRow?4+Math.floor(sample*2):park?Math.floor(sample*4):stand(x,z,height,sample);
    if(measured&&!columnar&&!birchRow){
      const [diameter,bottom]=measured;
      type=diameter<.39*height&&sample<.44?6+Math.floor(sample*4):
        diameter<.62*height&&sample>.66?4+Math.floor((sample-.66)*5.8):
        (bottom<height*.19?8:0)+Math.floor(sample*4);
    }
    // Both sides of Galvenā are lined with deciduous trees. The open
    // lawns by the ponds have a mix of birches and lower spreading crowns.
    const pond=z> -690&&z< -450&&x> -208&&x< -172;
    if(avenue)type=birchRow?14:sample>.13?13:ROUND;
    if(pond)type=sample>.78&&x!==-185.2?14:ROUND;
    if(x> -201&&x< -190&&z> -840&&z< -807)type=sample>.32?ROUND:14;
    const grove=(x+307)**2+(z-77)**2<63**2;
    // Low trees with a round crown in the yards are apples and cherries.
    if(measured&&height<7.5&&type<12&&type!==6&&sample<.6||!measured&&height<6&&type<4&&sample<.3)type=11;
    if(grove&&height>10){
      // Narrow, high branches around the brick tower. Broader, lower
      // spreading crowns opposite the school, interspersed with birch.
      type=z<51?13:z>111&&z<119?14:sample<.85?ROUND:14;
    }
    if(treePoint.pollard)type=POLLARD;
    if(treePoint.spruce)type=6;
    const preset=treePoint.kind>=0;
    if(preset)type=treePoint.kind;
    const fallback=(.77 + .38*random()) * height*(columnar?.49:avenue||treePoint.pollard?.82:type===6?.80:1);
    // Choose the outline from the available width. Use the same estimate
    // where there is no survey, without rerolling the rest of the town.
    let diameter=measured?.[0];
    if(!preset&&(type===AIRY||type===LEANING||pond&&type===ROUND)){
      diameter??=fallback*(pond?kinds[ROUND].across:.757);
      type=diameter<.64*height?LEANING:diameter<.75*height?AIRY:ROUND;
    }
    kindOf[index]=type;
    const proportion=kinds[type].across;
    const width=diameter!=null?THREE.MathUtils.clamp(diameter/proportion,height*.44,height*1.6):fallback;
    // Turned, as wide and as tall as the tree and set in its place. The rest of the matrix stays zero.
    const at=index*19,turn=random()*TAU,c=Math.cos(turn),s=Math.sin(turn),depth=width*(.82+.31*random());
    packed[at]=c*width;packed[at+2]=-s*width;packed[at+5]=height;packed[at+8]=s*depth;packed[at+10]=c*depth;
    packed[at+12]=x;packed[at+13]=H(x,z)-.06;packed[at+14]=z;packed[at+15]=1;
    const early=random()<.012&&type%8<6;
    const hue=random(),value=random(),silver=random();
    // Every tree has a tone of its own: some are yellower, some deeper, some already turn in August.
    const bare=festive&&twigs[kinds[type].leaf],own=bare||summer[kinds[type].leaf],red=own[0],green=own[1],blue=own[2],warm=(early?.55:0)+(hue-.42)*(kinds[type].cone||kinds[type].bare?.14:.30),deep=.80+.34*value;
    if(bare){packed[at+16]=red*deep*(1+.08*hue);packed[at+17]=green*deep;packed[at+18]=blue*deep*(1-.10*hue+.06*silver)} // always more red than green, by that the shaders know them
    else if(winter){packed[at+16]=red*.8;packed[at+17]=green*.8;packed[at+18]=blue*.9}
    else{packed[at+16]=red*deep*(1+warm);packed[at+17]=green*deep*(1+warm*.10);packed[at+18]=blue*deep*(1+.35*silver-.55*warm)}
    // Give the hot fields a fixed place. On phones keep the smaller records for trees never approached.
    const tree=touch?{x,z,type,at,packed}:{x,z,type,at,packed,generation:0,count:0,drawn:undefined};
    const {cells}=groupOf(type);
    if(!cells.has(id))cells.set(id,[]);
    cells.get(id).push(tree);
    if(trunks){trunks[index].tree=tree;trunks[index].pose=pose}
  }
  return {groups,groupOf,cellSize,key,packed,dirty,matrix,kindOf};
}
const ends=[REACH[0],REACH[1],REACH[2]-BLEND/2-SPARE];
export function treesAhead(trees,trunks){
  const plan=grove(trees,trunks);
  plan.room=countAhead(trees,plan.kindOf,variants,ends.map(to=>to+BLEND/2+SPARE));
  return plan;
}
export function vegetation(scene, trees, trunks, renderer=null, simple=null, plan=grove(trees,trunks)) {
  const {groups,groupOf,cellSize,key,packed,dirty,matrix}=plan;
  const batches=[],halves=[],sizes=[],room=plan.room?plan.room():crowds(trees,plan.kindOf,variants);
  // The last level is gone at its reach.
  const limits=simple?[135]:ends;
  // The largest view with trees since the last update is what the player sees, not a reflection or a mirror.
  let main=null,seen=null,widest=0,pass=-1;
  /** The first wedge of the group that holds everything the camera can see, ALL when none does. */
  function wedgeOf(group,camera){
    const p=camera.projectionMatrix.elements,m=camera.matrixWorld.elements,{dx,dz}=group;
    if(group.loose||p[11]!==-1||p[1]||p[4]||p[12]||p[13])return ALL;
    const x=m[12]-group.x,z=m[14]-group.z;
    let most=wedge(x*dx+z*dz,Math.abs(x*dz-z*dx),0);
    // A wedge that holds the camera and the directions of all four corners holds all in between, however it is tilted.
    for(let i=0;i<4&&most<ALL;i++){
      const a=((i&1)*2-1+p[8])/p[0],b=((i&2)-1+p[9])/p[5],x=m[0]*a+m[4]*b-m[8],z=m[2]*a+m[6]*b-m[10];
      most=Math.max(most,wedge(x*dx+z*dz,Math.abs(x*dz-z*dx),0));
    }
    return most;
  }
  function before(renderer,scene,camera){
    if(camera!==seen||plus&&(!renderer.info||pass!==renderer.info.render.frame)){
      seen=camera;
      if(plus){
        pass=renderer.info?.render.frame;
        for(const group of groups)group.wedge=wedgeOf(group,camera);
      }
      const {width,height}=renderer.getRenderTarget()||renderer.domElement;
      if(camera.isPerspectiveCamera&&width*height>widest){widest=width*height;main=camera}
    }
    this.count=this.upTo[plus?this.group.wedge:wedgeOf(this.group,camera)];
  }
  function after(){this.count=this.upTo[ALL]} // the shadow maps take all of them
  const fresh={x:0,z:0,dx:0,dz:-1,loose:false};
  /** Where the trees ahead begin for the camera as it is now. */
  function aim(group){
    if(!main)return;
    const m=main.matrixWorld.elements,long=Math.sqrt(m[8]*m[8]+m[10]*m[10]);
    if(long>.1){group.dx=-m[8]/long;group.dz=-m[10]/long}
    group.x=m[12]-group.dx*BACK;group.z=m[14]-group.dz*BACK;
  }
  const slots=new Uint8Array(variants*limits.length); // which list holds a type at a level
  /** A list for `types`, which all belong to one group. */
  function add(mesh,lod,types){
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(mesh.instanceMatrix.count*3),3);
    mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    mesh.name='Priekule · koki';
    mesh.count=0;
    mesh.upTo=new Int32Array(RANKS); // how many there are up to each wedge
    if(!simple){mesh.onBeforeRender=before;mesh.onAfterRender=after}
    scene.add(mesh);
    for(const type of types)slots[type+variants*lod]=batches.length;
    mesh.group=groupOf(types[0]);mesh.group.meshes.push(mesh);mesh.at=batches.length;batches.push(mesh);
  }
  if(simple){
    kinds.forEach((kind,type)=>{
      const {geometry,material}=simple(kind);
      add(new THREE.InstancedMesh(geometry,material,room(type,limits[0]+BLEND/2+SPARE)),0,[type]);
    });
  }else{
    const leaves=leafAtlas(),bark=barkPictures();
    // The same for every tree of a mesh.
    const constant=(...v)=>new THREE.InstancedBufferAttribute(new Float32Array(v),v.length,false,1e6);
    const pairs=kinds.map((_,type)=>treeShapes(type)),shapes=[0,1].map(lod=>pairs.map(p=>p[lod])),target=portraits(renderer,shapes[0],leaves,bark);
    for(const [g,far] of pairs)halves.push(Math.max(g.userData.half,far.userData.half));
    const solid=shapeMaterial(leaves,bark),flat=plateMaterial(target);
    // Seen from the contact shadows in post.js a crown of thin twigs is a dark cave, and black would be all in it. So they
    // are drawn right after those shadows, before the blur of speed, and blended: all are of one colour, so their order does not matter.
    const late={transparent:true,forceSinglePass:true},thin=festive&&Object.assign(shapeMaterial(leaves,bark,true),late,{depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,customProgramCacheKey:()=>'thin twigs'}),thinFlat=festive&&Object.assign(plateMaterial(target),late);
    const solidShadow=shadowOf('tree shape',shader=>{shader.vertexShader='attribute vec4 look;varying float wood;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n wood=step(1.5,look.x);'+growth)},
      {head:'varying float wood;\n',body:'if(wood<.5&&texture2D(map,vMapUv,-.5).a<.40)discard;'});
    const flatShadow=shadowOf('tree picture',plateVertex(true),{head:'varying vec4 sides;\n',body:'if(texture2D(map,sides.xy).a<.40)discard;'});
    const place=(lod,geometry,material,types)=>{
      const from=lod?limits[lod-1]:-2*BLEND,to=limits[lod];
      geometry.setAttribute('span',constant(from-BLEND/2,from,to,to+BLEND/2));
      const mesh=new THREE.InstancedMesh(geometry,material,types.reduce((sum,type)=>sum+room(type,to+BLEND/2+SPARE),0));
      // From far to near the bare ones. The others after the houses and cars, from near to far: a leaf costs the card more than a wall,
      // so it is worked out only where nothing stands before it. Still before the ground (.5), which costs as much.
      mesh.renderOrder=leafless(types[0])?1.62-lod*.01:.3+lod*.01;
      mesh.customDepthMaterial=lod<2?solidShadow:flatShadow;
      mesh.castShadow=shady&&lod!==1; // the middle ones stand beyond the town map, and the far map takes them anyway
      mesh.receiveShadow=lod===0||lod===1&&!light;
      add(mesh,lod,types);return mesh;
    };
    const leafless=type=>festive&&!!twigs[kinds[type].leaf];
    for(let lod=0;lod<2;lod++)for(let type=0;type<variants;type++)place(lod,shapes[lod][type],leafless(type)?[solid,thin]:solid,[type]);
    // The pictures all lie in one atlas, so each group needs only one list of them and not one for every type: a phone feels every single draw.
    for(let g=0;g<groups.length;g++)for(const bare of [false,true]){
      const types=[...kinds.keys()].filter(type=>type%groups.length===g&&leafless(type)===bare);
      if(!types.length)continue;
      const geometry=new THREE.BufferGeometry();
      geometry.setAttribute('position',new THREE.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3));
      geometry.setAttribute('normal',new THREE.Float32BufferAttribute([0,1,0,0,1,0,0,1,0,0,1,0],3));
      geometry.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));
      geometry.setIndex([0,1,2,0,2,3]);
      const mesh=place(2,geometry,bare?thinFlat:flat,types);
      // Which picture each tree shows and half its width.
      mesh.plate=new THREE.InstancedBufferAttribute(new Float32Array(mesh.instanceMatrix.count*2),2).setUsage(THREE.DynamicDrawUsage);
      geometry.setAttribute('plate',mesh.plate);
      // Distant billboards turn in the shader and cover the whole neighbourhood.
      mesh.boundingSphere=new THREE.Sphere(new THREE.Vector3(),1e5);
    }
    sizes.push(...shapes[0].map(shape=>shape.userData.half));
  }
  // Bound the detailed trees as a group for each camera (including the sun).
  // Allow for growth and wind in the vertex shader, even on a tilted trunk.
  const crown=new THREE.Sphere();
  function includeTree(mesh,index){
    const g=mesh.geometry;
    if(!g.boundingSphere)g.computeBoundingSphere();
    mesh.getMatrixAt(index,matrix);
    crown.copy(g.boundingSphere);
    crown.radius+=.2;
    crown.applyMatrix4(matrix);
    mesh.boundingSphere.union(crown);
  }
  // Count each placement once, recording the tree and its bin for the second pass. In a blend
  // a tree occurs more than once, in level order, so its falling trunk still moves all copies.
  const near=[];let bins=new Uint16Array(1024);
  const tally=new Int32Array(variants*limits.length*RANKS*BANDS);
  const band=(away,lod)=>Math.min(BANDS-1,Math.floor(away/limits[lod]*BANDS));
  function refill(group,x,z){
    const {cells,meshes}=group,generation=++group.generation,room=BLEND/2+SPARE;
    aim(group);group.loose=false;
    // Most trees need only the last level, well beyond both detailed shapes.
    const last=limits.length-1,farOnly=last?limits[last-1]+room:0;
    for(const mesh of meshes)tally.fill(0,mesh.at*RANKS*BANDS,(mesh.at+1)*RANKS*BANDS);
    const far=simple?limits[0]+BLEND/2+SPARE:REACH[2]*sight.share, around=Math.ceil(far/cellSize), i = Math.floor(x/cellSize), j = Math.floor(z/cellSize);
    let n=0;
    for (let a = i-around; a <= i+around; ++a) for (let b = j-around; b <= j+around; ++b) {
      // Even at the nearest corner or edge, this cell cannot reach the view.
      const gapX=Math.max(0,a*cellSize-x,x-(a+1)*cellSize),gapZ=Math.max(0,b*cellSize-z,z-(b+1)*cellSize);
      if(gapX*gapX+gapZ*gapZ>far*far)continue;
      const cell = cells.get(key(a,b));
      if (!cell) continue;
      for (let c=0;c<cell.length;c++) {
        const tree=cell[c],dx=tree.x-x,dz=tree.z-z,d=dx*dx+dz*dz;
        if (d > far*far) continue;
        const away=Math.sqrt(d);
        let rank=ALL;
        if(!simple){
          const m=tree.matrix?tree.matrix.elements:packed,at=tree.matrix?0:tree.at,u=m[at+12]-group.x,v=m[at+14]-group.z;
          // Half the crown with its outermost leaves and a metre for the wind. A felled one lies as far as it was high.
          let size=halves[tree.type]*1.25*Math.sqrt(Math.max(m[at]*m[at]+m[at+2]*m[at+2],m[at+8]*m[at+8]+m[at+10]*m[at+10]))+1;
          if(tree.home)size=2*(size+tree.home.elements[5]);
          rank=wedge(u*group.dx+v*group.dz,Math.abs(u*group.dz-v*group.dx),size);
        }
        tree.generation=generation;tree.count=0;
        for(let lod=away>farOnly?last:0;lod<limits.length;lod++){
          if(lod&&away<limits[lod-1]-room||away>limits[lod]+room)continue;
          if(n===bins.length){const more=new Uint16Array(n*2);more.set(bins);bins=more}
          const bin=(slots[tree.type+variants*lod]*RANKS+rank)*BANDS+band(away,lod);
          tally[bin]++;
          bins[n]=bin;near[n++]=tree;
        }
      }
    }
    for(const mesh of meshes){
      let sum=0;const at=mesh.at*RANKS*BANDS,most=mesh.instanceMatrix.count;
      for(let k=0;k<RANKS*BANDS;k++){
        const some=tally[at+k];tally[at+k]=sum;sum+=some;
        if(k%BANDS===BANDS-1)mesh.upTo[(k-BANDS+1)/BANDS]=Math.min(sum,most);
      }
      mesh.count=mesh.upTo[ALL];
    }
    for(let i=0;i<n;i++){
      const tree=near[i],drawn=tree.drawn??=[];
      const bin=bins[i],mesh=batches[Math.floor(bin/(RANKS*BANDS))],index=tally[bin]++;
      if(index>=mesh.count)continue;
      drawn[tree.count++]=mesh;drawn[tree.count++]=index; // in pairs
      // Some thousand trees every three metres, so the numbers are copied right here.
      const to=mesh.instanceMatrix.array,tint=mesh.instanceColor.array,at=index*16,rgb=index*3;
      if(tree.matrix)tree.matrix.toArray(to,at);
      else for(let k=0;k<16;k++)to[at+k]=packed[tree.at+k];
      for(let k=0;k<3;k++)tint[rgb+k]=packed[tree.at+16+k];
      if(mesh.plate){const show=mesh.plate.array;show[index*2]=tree.type;show[index*2+1]=sizes[tree.type]}
    }
    for (const mesh of meshes) {
      mesh.visible = mesh.count > 0;
      if (!mesh.visible) continue;
      if(!simple&&!mesh.plate){
        mesh.boundingSphere??=new THREE.Sphere();
        mesh.boundingSphere.makeEmpty();
        for(let i=0;i<mesh.count;i++)includeTree(mesh,i);
      }
      for (const attr of [mesh.instanceMatrix,mesh.instanceColor,mesh.plate]) {
        if(!attr)continue;
        attr.clearUpdateRanges();
        attr.addUpdateRange(0,mesh.count*attr.itemSize);
        attr.needsUpdate = true;
      }
    }
  }
  let px=Infinity,pz=Infinity,travel=0,next=0;
  const stride=STEP/groups.length;
  return (x,z)=>{
    blow();
    uniforms.eye.value.set(x,z);
    seen=null;widest=0;
    const moved=Math.sqrt((px-x)**2+(pz-z)**2);
    px=x;pz=z;
    if(moved>=STEP){
      // Initial view or a jump across town. No old group may be left behind.
      for(const group of groups)refill(group,x,z);
      travel=0;dirty.clear();return;
    }
    // A fallen tree moves immediately even when its group is not due yet.
    const falling=dirty.size>0;
    for(const tree of dirty)if(tree.generation===groupOf(tree.type).generation){
      groupOf(tree.type).loose=true; // it may fall into the picture from the side
      for(let k=0;k<tree.count;k+=2){
        const mesh=tree.drawn[k],index=tree.drawn[k+1];
        mesh.setMatrixAt(index,tree.matrix);
        // Keep the new pose inside until the next refill tightens the bounds.
        if(!simple&&!mesh.plate)includeTree(mesh,index);
        mesh.instanceMatrix.addUpdateRange(index*16,16);
        mesh.instanceMatrix.needsUpdate=true;
      }
    }
    dirty.clear();
    travel+=moved;
    if(travel<stride){
      // He looks elsewhere, or the camera came after him across town: put the trees there first, one group in a frame.
      // Until then more of them are drawn, never fewer.
      if(!main||falling)return;
      aim(fresh);const least=wedgeOf(fresh,main)+2;
      for(const group of groups)if(wedgeOf(group,main)>least||(group.x-fresh.x)**2+(group.z-fresh.z)**2>100){refill(group,x,z);return}
      return;
    }
    while(travel>=stride){
      refill(groups[next],x,z);
      next=(next+1)%groups.length;travel-=stride;
    }
  };
}

