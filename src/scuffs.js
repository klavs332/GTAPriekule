// The dent carries a byte of wear per painted vertex. The narrow scratches are
// shaded on the panel itself, so they follow the folds and never float above it.
const done=new WeakMap(),scratches=`
 varying vec4 worn;
 float chip(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
 }
 float grit(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(chip(i),chip(i+vec2(1,0)),f.x),mix(chip(i+vec2(0,1)),chip(i+1.),f.x),f.y);
 }
 vec3 scraped(vec3 coat,vec3 p,float wear,float pixel,float day){
  // Tangential cuts through the varnish, broken up into chips and bright edges.
  vec2 uv=vec2(p.x+p.z,p.y+.043*p.z-.065*p.x);
  float patches=grit(uv*vec2(9.,19.));
  float cuts=grit(uv*vec2(7.,160.));
  float chips=grit(vec2(p.x-p.z,p.y+.13*p.x)*vec2(40.,73.));
  float detail=1.-smoothstep(.003,.018,pixel);
  float grain=mix(.5,chip(floor(uv*370.)),detail);
  float gouge=wear*.41+patches*.33+mix(.47,cuts,.25+.75*detail)*.34+chips*.19+(grain-.5)*.12;
  float bare=smoothstep(.77,.85,gouge);
  float edge=smoothstep(.92,.99,gouge);
  vec3 primer=vec3(.022,.025,.029);
  vec3 steel=vec3(.32,.35,.38)*(.56+.44*grain);
  vec3 scar=mix(primer,steel,edge)*day;
  return mix(coat*(1.-.33*wear),scar,bare*smoothstep(.05,.4,wear));
 }
`;

/** Only the player's paint. A new or repaired panel has no wear buffer. Once for each car: whoever makes its shaders ahead asks first. */
export function scuffPaint(chassis){
 if(done.has(chassis))return done.get(chassis);
 const painted=new Set();done.set(chassis,painted);
 chassis.traverse(o=>{
  const m=o.material;
  if(!m||painted.has(m))return;
  // The Getz keeps wheels, lamps and paint in one material, with a role at each vertex.
  const role=m.userData?.body||(m.isMeshPhongMaterial&&o.geometry.attributes.surface?'getz':null);
  if(!role)return;
  painted.add(m);
  const before=m.onBeforeCompile,key=m.customProgramCacheKey();
  m.defaultAttributeValues={...m.defaultAttributeValues,scuff:[0]};
  m.customProgramCacheKey=()=>key+'-scuff-'+role;
  m.onBeforeCompile=(shader,renderer)=>{
   before.call(m,shader,renderer);
   shader.vertexShader='attribute float scuff; varying vec4 worn;\n'+shader.vertexShader
    .replace('#include <begin_vertex>','#include <begin_vertex>\n worn=vec4(position,scuff);');
   shader.fragmentShader=scratches+shader.fragmentShader.replace('#include <opaque_fragment>',`
    {
     float pixel=length(fwidth(worn.xyz));
     if(worn.w>.01${role==='art'?' && trim.r>.4 && trim.r<.53 && trim.g+trim.b<.02':role==='getz'?' && abs(vSurface.x-1.)<.4':''})
      outgoingLight=scraped(outgoingLight,worn.xyz,worn.w,pixel,nightState[0].w);
    }
    #include <opaque_fragment>`);
  };
 });
 return painted;
}
