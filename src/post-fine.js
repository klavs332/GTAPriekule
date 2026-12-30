// The picture of the ultra graphics: finer contact shadows, a glow from what is truly bright, light
// shafts, soft leaf edges and a sharp last step. post.js calls it, every other level goes without.
//
// Extra work for each point of the screen, beside what the full level does as well:
//   depth in 1/2, 1/4 and 1/8 size   1.3 reads        shade, half size   (36+13)/4 = 12 reads
//   smoothing of it, half size       2*9/4 = 4.5      onto the town      6 reads
//   glow, six sizes from 1/4 down    about 2.5        shafts, 1/4 size   (4+8+8)/16 = 1.3, only towards the sun
//   last step                        6 to 8 reads
// Together some 30 reads, 150 million at 3440x1440: near 1.5 ms on an RTX 2070, a sixth of a frame at 100 a second.
import * as T from 'three';
import {SUN,nightUniforms,sky} from './night.js';
import {ultra,plus} from './device.js';
import {winter,december} from './season.js';
import {outlineShader} from './cabin-mask.js';

const REACH=230;              // metres: the shade fades out before this
const RADIUS=4.2;             // metres around each point that can take light from it

// HOW BRIGHT a thing is beyond white is lost in an ordinary picture, because light.js rolls the tones off in each
// material. The spare fourth channel keeps it: 1 for ordinary things, less for glints on paint and glass and for lamps.
// What is drawn over them covers it in the same way as the colours, and it is smoothed at the edges with them. The colours
// themselves stay as they were. A fine grain, smaller than one step of the screen, keeps the evening sky free of bands.
if(ultra){
 const {ShaderChunk}=T;
 ShaderChunk.opaque_fragment+=`
#if defined( RE_Direct ) && defined( OPAQUE )
 #define BEYOND_WHITE
 // No wall in the sun gets as far as 1.9, and nothing but a burning lamp is so bright in one pure colour.
 float beyondWhite=max(gl_FragColor.r,max(gl_FragColor.g,gl_FragColor.b));
 beyondWhite=max(0.,max(beyondWhite-1.9,beyondWhite-min(gl_FragColor.r,min(gl_FragColor.g,gl_FragColor.b))-1.2));
#endif
`;
 ShaderChunk.dithering_fragment+=`
 if(linearToOutputTexel(vec4(.25)).r>.3){
  gl_FragColor.rgb+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;
  #ifdef BEYOND_WHITE
   #ifdef USE_FOG
    beyondWhite*=1.-fogFactor;
   #endif
   gl_FragColor.a=1.-beyondWhite/(beyondWhite+3.);
  #endif
 }
`;
 // Leaves and railings: the ramp is centred on the threshold, so that they stay as dense as before.
 ShaderChunk.alphatest_fragment=ShaderChunk.alphatest_fragment.replace('smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a )',
  'clamp( ( diffuseColor.a - alphaTest ) / max( fwidth( diffuseColor.a ), .16 ) + .5, 0., 1. )');
}
/** Prepares one material for softEdges(), before its shader is built for the first time: so it is built only once. */
export function soften(m){
 if(m.userData.soft)return true; // done before, or a copy of one that was
 if(!(m.alphaTest>0)||m.transparent||m.isShaderMaterial||m.blending!==T.NormalBlending)return false;
 m.alphaToCoverage=true;
 // The colours go in as they are. The fourth channel only ever gets back to 1.
 m.blending=T.CustomBlending;m.blendSrc=T.OneFactor;m.blendDst=T.ZeroFactor;m.blendSrcAlpha=m.blendDstAlpha=T.OneFactor;m.needsUpdate=true;
 return m.userData.soft=true;
}
/**
 * What is cut out of its texture (leaves, reeds, railings) gets edges as smooth as everything else: the four samples of
 * a point are covered in part instead of all or nothing. Call it once the town stands.
 */
export function softEdges(scene,renderer){
 const cut=new Set();
 scene.traverse(o=>{
  for(const m of [].concat(o.material||[]))if(soften(m))cut.add(m);
 });
 // three.js gives such materials another threshold in the shadow maps. Theirs should stay.
 const {shadowMap}=renderer,draw=shadowMap.render;
 shadowMap.render=(...a)=>{
  for(const m of cut)m.alphaToCoverage=false;
  try{draw(...a)}finally{for(const m of cut)m.alphaToCoverage=true}
 };
 return cut.size;
}

const common=`
 uniform vec4 lens; // near, far, and the slopes of the view to the right and up
 float metres(float d){return lens.x*lens.y/(lens.y-d*(lens.y-lens.x));}
 vec2 pack(float z){float v=clamp(z/${REACH}.,0.,1.)*255.;return vec2(floor(v)/255.,fract(v));}
 float unpack(vec2 v){return (v.x*255.+v.y)*${(REACH/255).toFixed(8)};}
 float grain(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
`;
/** `kit` holds what post.js uses as well: {renderer,shader,paint,depth,view,shift,image,glow,texel}. */
export function fineEffects({renderer,shader,paint,depth,view,shift,image,texel}){
 const near=[0,1,2].map(()=>({value:null})),shade={value:null},direction={value:new T.Vector2()},whole={value:new T.Vector2()};
 // --- contact shadows ---------------------------------------------------
 // Distances in metres at half size, then every second of them, twice. Far samples read the small ones.
 const flatten=shader({depth,image,lens:view},`uniform highp sampler2D depth;uniform sampler2D image;${common}${outlineShader}
  // Behind the outline of the cabin nobody knows the town: like the open sky it shades nothing.
  float at(ivec2 p){p=clamp(p,ivec2(0),textureSize(depth,0)-1);return outline(texelFetch(image,p,0).rgb)?lens.y:metres(texelFetch(depth,p,0).r);}
  void main(){
   ivec2 p=ivec2(gl_FragCoord.xy)*2;float z=at(p);
   // Hair-thin gaps between the parts of a trunk or a wall would become dark dashes. They are filled from both sides.
   vec2 x=vec2(at(p-ivec2(2,0)),at(p+ivec2(2,0))),y=vec2(at(p-ivec2(0,2)),at(p+ivec2(0,2)));
   if(z>max(y.x,y.y)*1.008&&abs(y.x-y.y)<.02*z)z=.5*(y.x+y.y);
   else if(z>max(x.x,x.y)*1.008&&abs(x.x-x.y)<.02*z)z=.5*(x.x+x.y);
   gl_FragColor=vec4(z);
  }`);
 const halve=shader({image},`uniform highp sampler2D image;
  void main(){gl_FragColor=texelFetch(image,ivec2(gl_FragCoord.xy)*2,0);}`);
 // For each slice through a point the highest things on both sides are found. What they leave open of
 // the sky, weighed by the angle to the surface, is the light that arrives. Open ground stays at exactly 1.
 const slices={value:5};
 const look=shader({slices,near0:near[0],near1:near[1],near2:near[2],whole,lens:view,shift,image},`uniform vec2 shift;
  uniform highp sampler2D near0,near1,near2;uniform vec2 whole;${common}
  ${plus?`// One diffuse bounce from nearby surfaces, using the same samples as the
  // horizon search. The sky and the cabin outline were excluded by flatten().
  uniform int slices;uniform sampler2D image;
  vec3 bounce(vec3 delta,vec3 normal,float distance_,vec2 pixel){
   float cosine=dot(normal,delta)/max(.001,distance_);
   if(cosine<.06||distance_>=2.6)return vec3(0.);
   vec3 c=texelFetch(image,ivec2(pixel)*2,0).rgb;
   return c*c*(cosine-.06)*(1.-smoothstep(.65,2.6,distance_));
  }`:''}
  ivec2 edge;
  vec3 spot(ivec2 p,float d){return vec3((vec2(p*2)+.5)/whole*2.-1.+shift,-1.)*vec3(lens.zw,1.)*d;}
  vec3 at(ivec2 p){p=clamp(p,ivec2(0),edge);return spot(p,texelFetch(near0,p,0).r);}
  float bent(ivec2 p,ivec2 way,float z){
   ivec2 q=p+way*2;
   if(q.x<0||q.y<0||q.x>edge.x||q.y>edge.y)return 1e9;
   return abs(2./texelFetch(near0,p+way,0).r-1./texelFetch(near0,q,0).r-1./z);
  }
  vec3 around(vec2 q,float away){
   if(q.x<0.||q.y<0.||q.x>=float(edge.x+1)||q.y>=float(edge.y+1))return vec3(0.,0.,1e5); // nobody knows
   ivec2 p=ivec2(q);
   if(away<20.)return spot(p,texelFetch(near0,p,0).r);
   if(away<60.){p>>=1;return spot(p*2,texelFetch(near1,p,0).r);}
   p>>=2;return spot(p*4,texelFetch(near2,p,0).r);
  }
  void main(){
   edge=textureSize(near0,0)-1;
   ivec2 p=ivec2(gl_FragCoord.xy);
   vec3 c=at(p);float far=-c.z;
   if(far>${REACH-2}.){gl_FragColor=${plus?'vec4(.75,0.,0.,0.)':'vec4(.75,1.,1.,1.)'};return;}
   // The surface goes on to that side on which the next two points lie in one line with this one.
   // Without the second point every kerb gets a black seam.
   ivec2 x=ivec2(1,0),y=ivec2(0,1);
   vec3 n=normalize(cross(bent(p,x,far)<bent(p,-x,far)?at(p+x)-c:c-at(p-x),bent(p,y,far)<bent(p,-y,far)?at(p+y)-c:c-at(p-y))),v=normalize(-c);
   float tall=float(edge.y+1),scale=lens.w*far*2./tall; // metres in a point of the half picture
   float pixels=min(${RADIUS.toFixed(1)}/scale,.30*tall),reach=pixels*scale;
   float turn=grain(floor(gl_FragCoord.xy)),shift=fract(turn*7.13+grain(floor(gl_FragCoord.yx)+37.)),open=0.;
   ${plus?'vec3 spill=vec3(0.);':''}
   for(int i=0;i<SLICES;i++){
    float angle=(float(i)+turn)*${Math.PI.toFixed(7)}/float(SLICES);
    vec2 way=vec2(cos(angle),sin(angle));
    vec3 flatWay=vec3(way,0.),ortho=flatWay-dot(flatWay,v)*v,axis=normalize(cross(ortho,v)),across=n-axis*dot(n,axis);
    float size=length(across),slant=clamp(dot(across,v)/max(size,1e-4),0.,1.);
    float tilt=sign(dot(ortho,across))*acos(slant);
    float s=sin(tilt),low0=-s,low1=s,top0=low0,top1=low1;
    for(int j=0;j<STEPS;j++){
     float t=(float(j)+shift)/float(STEPS),away=1.2+t*t*pixels;
     vec2 step_=way*away;
     vec3 a=around(gl_FragCoord.xy+step_,away)-c,b=around(gl_FragCoord.xy-step_,away)-c;
     float da=length(a),db=length(b);
     ${plus?`if(j==3&&far<48.){
      spill+=bounce(a,n,da,gl_FragCoord.xy+step_)+bounce(b,n,db,gl_FragCoord.xy-step_);
     }`:''}
     // Beyond the reach nothing counts. A thin post in front of a far wall lets the light pass behind it.
     float wa=clamp((reach-da)/(reach*.62),0.,1.),wb=clamp((reach-db)/(reach*.62),0.,1.);
     float ha=mix(low0,dot(a,v)/da,wa),hb=mix(low1,dot(b,v)/db,wb);
     top0=ha>top0?ha:mix(top0,ha,.14*wa);top1=hb>top1?hb:mix(top1,hb,.14*wb);
    }
    float h0=-acos(clamp(top1,-1.,1.)),h1=acos(clamp(top0,-1.,1.));
    open+=size*(slant+2.*h0*s-cos(2.*h0-tilt)+slant+2.*h1*s-cos(2.*h1-tilt))*.25;
   }
   // Slices along the view weigh more than those across it, so a point can come out above 1. Room for that until it is smoothed.
   gl_FragColor=vec4(min(1.,open/float(SLICES)*.75),${plus?'spill*(1.-smoothstep(24.,48.,far))/float(SLICES)':'pack(far),1.'});
  }`,{defines:{SLICES:plus?'slices':3,STEPS:plus?8:6}});
 // Along the surface itself: a road seen at a grazing angle is smoothed as well as a wall.
 // In Ultra+ the other three channels carry reflected light. Read the
 // matching depth directly from the first level instead of packing it again.
 const distanceAt=plus?`uniform highp sampler2D near0;
  float zAt(vec4 s,ivec2 p){return texelFetch(near0,p,0).r;}`:
  'float zAt(vec4 s,ivec2 p){return unpack(s.gb);}';
 const smooth=shader({shade,direction,lens:view,near0:near[0]},`
  uniform sampler2D shade;uniform vec2 direction;${common}${distanceAt}
  void main(){
   ivec2 p=ivec2(gl_FragCoord.xy),edge=textureSize(shade,0)-1,way=ivec2(direction);
   vec4 c=texelFetch(shade,p,0),f=texelFetch(shade,min(p+way,edge),0),b=texelFetch(shade,max(p-way,ivec2(0)),0);
   float z=zAt(c,p),front=zAt(f,min(p+way,edge)),back=zAt(b,max(p-way,ivec2(0)));
   float up=front-z,down=z-back,slope=down==0.||up!=0.&&abs(up)<abs(down)?up:down;
   slope=clamp(slope,-.05*z,.05*z);
   vec4 sum=c;float weight=1.,room=.03+.012*z;
   for(int i=-4;i<=4;i++){
    if(i==0)continue;
    ivec2 tap=clamp(p+way*i,ivec2(0),edge);vec4 s=i==1?f:i==-1?b:texelFetch(shade,tap,0);
    float depthAt=${plus?'i==1?front:i==-1?back:':''}zAt(s,tap);
    float k=float(i),w=(1.-abs(k)*.16)*max(0.,1.-abs(depthAt-z-slope*k)/room);
    sum+=s*w;weight+=w;
   }
   gl_FragColor=${plus?'sum/weight':'vec4(sum.r/weight,c.gb,1.)'};
  }`);
 // Back to full size along the edges of things and onto the town. Only the light of the sky is shaded, so
 // sunlit surfaces lose less, and bright ones throw part of the light back into their own corners.
 const multiply=shader({depth,shade,image,lens:view,near0:near[0]},`
  uniform highp sampler2D depth;uniform sampler2D shade,image;${common}${distanceAt}${outlineShader}
  void main(){
   ivec2 p=ivec2(gl_FragCoord.xy);
   vec4 seen=texelFetch(image,p,0);if(outline(seen.rgb))discard;
   float z=metres(texelFetch(depth,p,0).r);
   if(z>${REACH-3}.)discard;
   vec2 q=gl_FragCoord.xy*.5-.5,f=fract(q);ivec2 o=ivec2(floor(q)),edge=textureSize(shade,0)-1;
   vec4 sum=vec4(0.);float weight=0.;
   for(int i=0;i<4;i++){
    ivec2 k=ivec2(i&1,i>>1),tap=clamp(o+k,ivec2(0),edge);vec4 s=texelFetch(shade,tap,0);
    float w=(k.x==1?f.x:1.-f.x)*(k.y==1?f.y:1.-f.y)/(.01+abs(zAt(s,tap)-z)/z)+1e-4;
    sum+=s*w;weight+=w;
   }
   vec3 c=seen.rgb,own=clamp(c*c*1.15,0.,.9);
   // The first bit is only the roughness of what is flat, more so far away.
   float open=min(1.,sum.r/weight*(1.375+.0008*z)),lit=smoothstep(.42,.86,dot(c,vec3(.3,.59,.11)));
   vec3 back=max(vec3(open),((open*(2.0404*own-.3324)+(-4.7951*own+.6417))*open+(2.7552*own+.6903))*open);
   // Leaves and grass let some of it through.
   lit=max(lit,min(1.,(c.g-max(c.r*.95,c.b))*12.)*.7);
   back=mix(vec3(1.),pow(back,vec3(POWER)),(1.-.55*lit)*(1.-smoothstep(${(REACH*.45).toFixed(1)},${REACH-5}.,z)));
   ${plus?`// A lit wall or grass returns some of the missing skylight in its own colour.
   vec3 bounceLight=min(vec3(1.),sum.gba*(2.4/weight));
   back+=(1.-back)*bounceLight*.72;`:''}
   if(min(back.r,min(back.g,back.b))>.996)discard;
   gl_FragColor=vec4(back,1.);
  }`,{defines:{POWER:plus?'1.35':'1.'},blending:T.CustomBlending,blendSrc:T.ZeroFactor,blendDst:T.SrcColorFactor});

 // --- glow --------------------------------------------------------------
 // From everything beyond white, the sun in the gaps of the crowns, and at night from every lamp as on the other levels.
 // [0] the darkest tone that counts, its strength, the strength of what is beyond white, the strength of the sun
 const glare={value:new T.Vector4()},sun={value:new T.Vector4()},tint={value:new T.Color()};
 const bright=shader({image,depth,texel,glare,sun,lens:view,shift},`uniform vec2 shift;
  uniform sampler2D image;uniform highp sampler2D depth;uniform vec2 texel;uniform vec4 glare,sun;${common}
  void main(){
   vec3 sum=vec3(0.);float weight=0.;vec2 size=vec2(textureSize(image,0));
   for(int i=0;i<4;i++){
    vec2 at=(gl_FragCoord.xy+vec2(i&1,i>>1)*.5-.25)*texel;
    vec4 c=texture2D(image,at);
    float h=1.-c.a,much=min(8.,3.*h/max(.05,1.-h));
    vec3 e=c.rgb*(smoothstep(glare.x,1.,max(c.r,max(c.g,c.b)))*glare.y+much*glare.z);
    if(glare.w>0.&&texelFetch(depth,ivec2(at*size),0).r>=.99999){
     vec3 way=normalize(vec3((at*2.-1.+shift)*lens.zw,-1.));float off=1.-dot(way,sun.xyz);
     e+=c.rgb*glare.w*(exp(-off*5200.)+.05*exp(-off*420.));
    }
    // One glittering point must not flash through the whole glow.
    float w=1./(1.+max(e.r,max(e.g,e.b)));
    sum+=e*w;weight+=w;
   }
   gl_FragColor=vec4(sum/weight,1.);
  }`);
 const spread=shader({image,texel},`
  uniform sampler2D image;uniform vec2 texel;
  void main(){
   vec2 at=gl_FragCoord.xy*texel,h=1./vec2(textureSize(image,0));
   vec3 sum=texture2D(image,at).rgb*.125;
   for(int i=0;i<4;i++){
    vec2 k=vec2(i&1,i>>1)*2.-1.;
    sum+=texture2D(image,at+k*h).rgb*.125+texture2D(image,at+k*h*2.).rgb*.03125
     +texture2D(image,at+(i<2?vec2(k.x,0.):vec2(0.,k.x))*h*2.).rgb*.0625;
   }
   gl_FragColor=vec4(sum,1.);
  }`);
 const widen=shader({image,texel},`
  uniform sampler2D image;uniform vec2 texel;
  void main(){
   vec2 at=gl_FragCoord.xy*texel,h=1./vec2(textureSize(image,0));vec3 sum=texture2D(image,at).rgb*4.;
   for(int i=0;i<4;i++){
    vec2 k=vec2(i&1,i>>1)*2.-1.;
    sum+=texture2D(image,at+k*h).rgb+texture2D(image,at+(i<2?vec2(k.x,0.):vec2(0.,k.x))*h).rgb*2.;
   }
   gl_FragColor=vec4(sum/16.,1.);
  }`,{blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor});

 // --- light shafts ------------------------------------------------------
 // The open sky around the sun, drawn out away from it: the haze shines where the light gets through the crowns.
 const heart={value:new T.Vector4()},stride={value:0}; // place of the sun on the screen, and its strength
 const gaps=shader({image,depth,texel,sun,lens:view,shift},`uniform vec2 shift;
  uniform sampler2D image;uniform highp sampler2D depth;uniform vec2 texel;uniform vec4 sun;${common}
  void main(){
   float sum=0.;vec2 size=vec2(textureSize(depth,0));
   for(int i=0;i<4;i++){
    vec2 at=(gl_FragCoord.xy+vec2(i&1,i>>1)*.5-.25)*texel;
    if(texelFetch(depth,ivec2(at*size),0).r<.99999)continue;
    vec3 way=normalize(vec3((at*2.-1.+shift)*lens.zw,-1.));
    float off=acos(clamp(dot(way,sun.xyz),-1.,1.));
    sum+=dot(texture2D(image,at).rgb,vec3(.3,.59,.11))*(.55*exp(-off*2.6)+.45*exp(-off*off*30.));
   }
   gl_FragColor=vec4(vec3(sum*.25),1.);
  }`);
 const draw=shader({image,texel,heart,stride,whole},`
  uniform sampler2D image;uniform vec2 texel,whole;uniform vec4 heart;uniform float stride;${common}
  void main(){
   vec2 at=gl_FragCoord.xy*texel,way=heart.xy-at;
   // At most a good half of the height of the picture, wherever the sun is.
   way*=min(1.,.62/length(way*vec2(whole.x/whole.y,1.)));
   float sum=0.,weight=0.,shift=grain(floor(gl_FragCoord.xy));
   for(int i=0;i<8;i++){
    float t=(float(i)+(stride<.5?.5:shift))*stride*.125,w=1.-.72*t;vec2 q=at+way*t;
    weight+=w;
    if(q.x>=0.&&q.y>=0.&&q.x<=1.&&q.y<=1.)sum+=texture2D(image,q).r*w;
   }
   gl_FragColor=vec4(vec3(sum/weight),1.);
  }`);

 // --- all of it, sharp --------------------------------------------------
 const glow={value:null},shafts={value:null},sharp={value:0};
 /** The last step: `bend` is the lens of post.js. Everything is read through it, the neighbours for the sharpness as well. */
 const finish=(uniforms,glsl='')=>shader({image,glow,shafts,depth,lens:view,heart,tint,sharp,whole,...uniforms},`
  uniform sampler2D image,glow,shafts;uniform highp sampler2D depth;uniform vec4 heart;uniform vec3 tint;uniform float sharp;uniform vec2 whole;${common}
  ${glsl}
  ${plus?'#define whole vec2(textureSize(image,0))':''}
  #define PLACE(o) ${glsl?'lensAt((gl_FragCoord.xy+o)/whole)':'((gl_FragCoord.xy+o)/whole)'}
  void main(){
   vec2 at=PLACE(vec2(0.));
   vec3 c=texture2D(image,at).rgb;
   if(sharp>0.){
    // Soft edges become crisper, those that are strong already hardly, and nothing gets brighter or darker than around it.
    vec3 a=texture2D(image,PLACE(vec2(1.,0.))).rgb,b=texture2D(image,PLACE(vec2(-1.,0.))).rgb,d=texture2D(image,PLACE(vec2(0.,1.))).rgb,e=texture2D(image,PLACE(vec2(0.,-1.))).rgb;
    vec3 low=min(c,min(min(a,b),min(d,e))),high=max(c,max(max(a,b),max(d,e)));
    float room=min(min(low.g,1.-high.g),min(min(low.r,1.-high.r),min(low.b,1.-high.b))+.12)/max(.02,high.g);
    float w=-sharp*sqrt(clamp(room,0.,1.));
    c=clamp((c+(a+b+d+e)*w)/(1.+4.*w),low*.97,high*1.03);
   }
   vec3 g=texture2D(glow,at).rgb;
   if(heart.z>0.){
    // Between the eye and what is near there is little air to shine.
    float z=metres(texelFetch(depth,ivec2(at*vec2(textureSize(depth,0))),0).r);
    g+=tint*(texture2D(shafts,at).r*heart.z*(1.-exp(-z*.022))*(z>600.?.4:1.)); // the sky has its own
   }
   ${plus?`
   // A soft shoulder for bright paint, slightly cooler skylight in the shadows.
   float lightness=dot(c,vec3(.2126,.7152,.0722));
   c+=c*(1.-c)*(.49*(2.*lightness-1.)+vec3(-.058,.01,.085)*(1.-lightness));
   g*=1.24;
   `:''}
   c+=(1.-c)*g/(1.+g);
   #ifdef FILM
   c=film(at,c);
   #endif
   gl_FragColor=vec4(c+(grain(gl_FragCoord.xy)-.5)/255.,1.);
  }`);

 let flats=[],half=[],rings=[],beams=[];
 const target=(w,h,options)=>new T.WebGLRenderTarget(Math.max(1,Math.ceil(w)),Math.max(1,Math.ceil(h)),{depthBuffer:false,generateMipmaps:false,...options});
 const away=new T.Vector3(),ahead=new T.Vector3();
 return {
  /** Its shade is multiplied onto the town with this. */
  multiply,finish,slices,
  /** Compile them for this one: programs differ between the screen and textures. */
  get sample(){return half[0]},
  materials:[flatten,halve,look,smooth,bright,spread,widen,gaps,draw],
  /** Distances in metres at half size, valid once the shade has been drawn in this frame. */
  near:near[0],
  prepare(w,h){
   const exact={type:T.FloatType,format:T.RedFormat,minFilter:T.NearestFilter,magFilter:T.NearestFilter},soft={type:T.HalfFloatType};
   const w2=Math.ceil(w/2),h2=Math.ceil(h/2);
   flats=[1,2,4].map(k=>target(Math.ceil(w2/k),Math.ceil(h2/k),exact));
   half=[0,1].map(()=>target(w2,h2,{minFilter:T.NearestFilter,magFilter:T.NearestFilter}));
   rings=[4,8,16,32,64,128].map(k=>target(w/k,h/k,soft));
   beams=[0,1].map(()=>target(w/4,h/4,{type:T.HalfFloatType,format:T.RedFormat}));
   flats.forEach((t,i)=>near[i].value=t.texture);
   whole.value.set(w,h);
  },
  free(){for(const t of [...flats,...half,...rings,...beams])t.dispose();flats=[];half=[];rings=[];beams=[]},
  measure(){paint(flatten,flats[0])},
  shade(){
   paint(flatten,flats[0]);
   const {value}=image;
   for(const i of [1,2]){image.value=flats[i-1].texture;paint(halve,flats[i])}
   image.value=value;paint(look,half[0]);
   shade.value=half[0].texture;direction.value.set(1,0);paint(smooth,half[1]);
   shade.value=half[1].texture;direction.value.set(0,1);paint(smooth,half[0]);
   shade.value=half[0].texture;
  },
  /** Whether the light is ahead, so that the distances of the finished picture are needed. */
  aim(camera){
   const s=nightUniforms.nightState.value,up=T.MathUtils.clamp((1.12-sky.sunset)/.2,0,1)*(december?0:winter?.84:(1-sky.rain)*(1-.8*sky.mist));
   away.fromArray(s,SUN*4);camera.getWorldDirection(ahead);
   const facing=away.dot(ahead);
   away.transformDirection(camera.matrixWorldInverse);
   sun.value.set(away.x,away.y,away.z,up);
   const deep=Math.max(.05,-away.z);
   heart.value.set(.5+.5*away.x/deep/view.value.z,.5+.5*away.y/deep/view.value.w,0,0);
   heart.value.z=.8*up*T.MathUtils.smoothstep(facing,.30,.88);
   const low=Math.min(1,sky.sunset);
   tint.value.setRGB(1,.94-.30*low,.82-.50*low);
   return heart.value.z>.002;
  },
  shine(source,towards){
   const dark=Math.max(sky.night,sky.warm*.6);
   glare.value.set(.985-.12*dark,.10+.7*dark,(december?.03:winter?.05:.07-.04*sky.rain)+.2*dark,towards?sun.value.w*(december?0:winter?2.1:3.2*(1-sky.rain)):0);
   if(plus){glare.value.x-=.05*dark;glare.value.y*=1.35;glare.value.z*=1.25}
   image.value=source;paint(bright,rings[0]);
   for(let i=1;i<rings.length;i++){image.value=rings[i-1].texture;paint(spread,rings[i])}
   for(let i=rings.length-1;i>0;i--){image.value=rings[i].texture;paint(widen,rings[i-1])}
   glow.value=rings[0].texture;
   if(towards){
    image.value=source;paint(gaps,beams[0]);
    image.value=beams[0].texture;stride.value=1;paint(draw,beams[1]);
    image.value=beams[1].texture;stride.value=.125;paint(draw,beams[0]);
    shafts.value=beams[0].texture;
   }
   sharp.value=plus?.145:.10;
  },
  rest(){glow.value=null;heart.value.z=0;sharp.value=.10}
 };
}
