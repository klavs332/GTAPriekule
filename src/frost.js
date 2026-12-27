import {light,medium,ultra} from './device.js';
// Snow as a surface, shared by everything that lies under it: how it settles on things, its soft unevenness, the
// blue in its shade and the glitter of single crystals. Only used in winter, by every lit material.
const RICH=!light&&!medium;
export const frostCode=`
float frostHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float frostNoise(vec2 p){
 vec2 i=floor(p),f=p-i;f*=f*(3.-2.*f);
 return mix(mix(frostHash(i),frostHash(i+vec2(1.,0.)),f.x),mix(frostHash(i+vec2(0.,1.)),frostHash(i+1.),f.x),f.y);
}
/** The height of settled snow: two layers turned against each other, so that no rows show. */
float softSnow(vec2 p){return frostNoise(p*1.9)*.6+frostNoise(mat2(.8,.6,-.6,.8)*p*4.3+5.)*.4;}
/** How much brighter crystals make this spot, for the final step of the light. */
float snowGlint=0.;
${RICH?`
/** Crystals that flash and go out as the eye moves. "p" lies in the plane of the snow, in metres. */
float crystals(vec2 p,vec3 eye,float away){
 // The grains keep the size of about two pixels, so that they neither swim nor flicker in the distance.
 float foot=max(.004,sqrt(length(dFdx(p))*length(dFdy(p)))*1.5),level=log2(foot/.004),step_=floor(level),sum=0.;
 for(int k=0;k<2;k++){
  float size=.004*exp2(step_+float(k)),share=k==0?1.-fract(level):fract(level);
  vec2 cell=floor(p/size),r=vec2(frostHash(cell),frostHash(cell+91.7));
  float flash=fract(r.x*17.+dot(eye,vec3(r.x-.5,r.y,r.x*r.y*2.-.5))*9.);
  sum+=share*smoothstep(.988,1.,flash)*r.y;
 }
 return sum*smoothstep(${ultra?'30.,7.':'20.,5.'},away);
}`:''}
`;
/** For the end of <normal_fragment_maps>: snow on every upward face. */
export const settledSnow=`
#ifndef NO_SNOW
 {
  vec3 snowSpot=cameraPosition-vViewPosition*mat3(viewMatrix);
  float snowUp=dot(normalize(normal),vec3(viewMatrix[1].xyz));
  ${RICH?`
  // It ends in tongues and crumbs, slides off steep faces and leaves the edges of things showing through.
  vec2 lie=snowSpot.xz+snowSpot.y*vec2(.37,.23);
  float clump=frostNoise(lie*2.3)*.6+frostNoise(lie*9.1)*.4,away=length(vViewPosition);
  float cover=.97*smoothstep(.22,.50,snowUp+(clump-.5)*.42*smoothstep(60.,20.,away));
  if(cover>.01){
   vec3 fresh=mix(vec3(.72,.785,.865),vec3(.80,.845,.89),clump);
   diffuseColor.rgb=mix(diffuseColor.rgb,fresh,cover);
   // A thick, rounded blanket instead of a painted face.
   float dent=smoothstep(26.,9.,away);
   if(dent>0.){
    vec2 e=vec2(.09,0.);float here=softSnow(lie);
    vec3 lean=vec3(softSnow(lie+e)-here,0.,softSnow(lie+e.yx)-here);
    normal=normalize(normal-mat3(viewMatrix)*lean*.42*dent*cover);
   }
   snowGlint=cover*crystals(lie,normalize(vViewPosition)*mat3(viewMatrix),away);
  }`:`
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.80,.87),.96*smoothstep(.26,.56,snowUp));`}
 }
#endif
`;
/** The ground of ground.js in winter: `paint` is the painted map, `world` the place in metres, `pond` the code of the ice on ponds (water.js). */
export const groundSnow=pond=>`
    float crust=texture2D(dirt,world*.11).g-.345,drift=texture2D(asphalt,world*.013).g-.312;
    float cleared=smoothstep(.29,.335,paint.b-paint.r);
    float lane=(1.-grass)*(1.-field)*(1.-wet)*(1.-stone);
    ${RICH?`
    float away=length(vViewPosition),near=smoothstep(34.,10.,away);
    // Wind has laid the fresh snow in long low waves, with soft lumps where grass and stones lie under it.
    float ripple=frostNoise(world*vec2(.55,.21)+frostNoise(world*.13)*3.),clods=frostNoise(world*2.7),bits=frostNoise(world*11.);
    vec3 fresh=vec3(.845,.880,.925)+crust*.10+drift*.30+(ripple-.5)*.045+(clods-.5)*.03;
    // Along walls, fences and hedges the sky is half hidden (alpha of the map): there the snow lies deeper and bluer.
    fresh+=(1.-terrain.a)*vec3(-.02,.0,.03);
    // Ploughed streets: pressed to grey ice in the wheel tracks, brown slush at their rims, loose snow in between.
    float rut=smoothstep(.75,.60,paint.g)*lane,rim=lane*smoothstep(.0,.35,rut)*smoothstep(1.,.65,rut);
    vec3 packed=paint+crust*.42+grain*.24+mottling*.24+(clods-.5)*.05;
    vec3 slush=vec3(.66,.64,.605)+crust*.7+grain*.35+(bits-.5)*.12;
    packed=mix(packed,slush,clamp(rim*.45+lane*smoothstep(.45,.85,frostNoise(world*vec2(.35,.9)+7.))*.34,0.,.75));
    vec3 bare=vec3(.42,.435,.455)+grain*.5+crust*.4;
    packed=mix(packed,bare,rut*smoothstep(.42,.80,frostNoise(world*.62+3.)*.65+bits*.35)*.62);
    snowIce=clamp(rut*(.45+.55*ripple),0.,1.);
    vec3 ice=mix(vec3(.56,.66,.73),fresh,.30+.6*smoothstep(-.05,.1,drift+crust*.5));float icy=0.;
    ${pond}
    color=mix(mix(fresh,packed,lane),ice,wet*(1.-lane));
    color=mix(color,vec3(.55,.52,.42),.30*grass*smoothstep(.12,.28,crust+grain*.6-drift*.6)*(.4+.6*bits));
    ${ultra?'':`if(near>0.){
     vec2 e=vec2(.05,0.);
     float steep=mix(.95,.55,lane);
     vec2 tilt=vec2(frostNoise((world+e)*2.7)-clods,frostNoise((world+e.yx)*2.7)-clods)*steep+vec2(frostNoise((world+e*.3)*11.)-bits,frostNoise((world+e.yx*.3)*11.)-bits)*steep*.5;
     snowTilt=vec3(tilt.x,0.,tilt.y)*near;
    }`}
    snowGlint=(1.-lane*.8)*(1.-wet)*crystals(world,normalize(vViewPosition)*mat3(viewMatrix),away);`:`
    vec3 fresh=vec3(.845,.875,.915)+crust*.16+drift*.34;
    // Ploughed roads keep a polished, greyer lane; grit shows through the ruts.
    vec3 packed=paint+crust*.55+grain*.30+mottling*.28;
    vec3 ice=mix(vec3(.60,.68,.74),fresh,.42+.5*smoothstep(-.05,.1,drift+crust*.5));
    ice=mix(ice,vec3(.29,.43,.53)+grain*.25+crust*.38+drift*.25,cleared);
    color=mix(mix(fresh,packed,lane),ice,wet*(1.-lane));
    // Dead grass tips where the cover is thin.
    color=mix(color,vec3(.55,.52,.42),.30*grass*smoothstep(.10,.26,crust+grain*.6-drift*.6));`}
`;
export const groundSnowDeclare=RICH?'float snowIce=0.;vec3 snowTilt=vec3(0.);\n':'';
/** After <normal_fragment_begin>: the unevenness worked out with the colour. Ultra has finer lumps from a texture in ground.js. */
export const groundSnowNormal=RICH&&!ultra?'normal=normalize(normal-mat3(viewMatrix)*snowTilt);':'';
/** Ice shines at the low winter sun, and at night at the lamps. */
export const iceGloss=RICH?`
    if(snowIce>.03){
     #if NUM_DIR_LIGHTS > 0
     vec3 sun=directionalLights[0].direction,midway=normalize(sun+geometryViewDir);
     vec3 full=directionalLights[0].color*max(.001,dot(geometryNormal,sun))*BRDF_Lambert(material.diffuseColor);
     float lit=clamp(dot(reflectedLight.directDiffuse,vec3(1.))/max(1e-4,dot(full,vec3(1.))),0.,1.),sharp=mix(18.,90.,snowIce);
     reflectedLight.directDiffuse+=directionalLights[0].color*lit*snowIce*(.03+.97*pow(1.-max(0.,dot(geometryViewDir,midway)),5.))*(sharp+8.)*.04*pow(max(0.,dot(geometryNormal,midway)),sharp);
     #endif
     float low=pow(1.-clamp(dot(geometryNormal,geometryViewDir),0.,1.),4.);
     #ifdef USE_FOG
     reflectedLight.indirectDiffuse+=fogColor*cover*snowIce*low*.30;
     #endif
    }
    ${ultra?`float slick=max(snowIce,icy);
    if(slick>.03&&nightState[0].x>0.){
     vec3 spot=cameraPosition-vViewPosition*mat3(viewMatrix);
     reflectedLight.directDiffuse+=nightGloss(spot,normalize(cameraPosition-spot),normalize(geometryNormal*mat3(viewMatrix)),slick)*1.2;
    }`:''}`:'';
