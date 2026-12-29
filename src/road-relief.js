// Relief of everything the wheels roll on. Strong computers get slopes for the stones in the asphalt,
// the blocks of the pavements and the ironwork, so that the sun, the headlights and the street lamps
// find their edges. The textures are made here from numbers, nothing is downloaded for them.
import {DataTexture,LinearFilter,LinearMipmapLinearFilter,RepeatWrapping,RedFormat,SRGBColorSpace,NoColorSpace} from 'three';
import {winter} from './season.js';

/** Metres of road in one copy of `chippings`. */
export const CHIPPINGS=1.9;
const byte=v=>v<0?0:v>255?255:Math.round(v);
function repeating(data,w,h,{colour=false,anisotropy=16,flipY=false,format}={}){
 const map=new DataTexture(data,w,h,format);
 map.wrapS=map.wrapT=RepeatWrapping;map.magFilter=LinearFilter;map.minFilter=LinearMipmapLinearFilter;
 map.anisotropy=anisotropy;map.generateMipmaps=true;map.flipY=flipY;map.colorSpace=colour?SRGBColorSpace:NoColorSpace;map.needsUpdate=true;
 return map;
}

// Worn asphalt seen from above. Keep the same density of stones (3 to 14 mm)
// when making the smaller, single-channel tile for ordinary graphics.
function stoneField(S,span){
 const height=new Float32Array(S*S),shade=new Float32Array(S*S),px=S/span;
 let seed=6011;
 const random=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
 for(let i=0;i<S*S;i++){height[i]=.10+random()*.2;shade[i]=.22+random()*.2}
 const count=Math.round(118000*(span/CHIPPINGS)**2);
 for(let k=0;k<count;k++){
  const r=(.0017+.0053*random()**2.4)*px,x=random()*S,y=random()*S,a=random()*Math.PI,co=Math.cos(a),si=Math.sin(a);
  // Granite, dark diabase, pale limestone and now and then a reddish one, all ground flat by the tyres.
  const kind=random(),tone=(kind<.5?.44:kind<.72?.27:kind<.94?.66:.84)+(random()-.5)*.16;
  const flat=.62+random()*.38,tall=.42+.5*random(),tip=(random()-.5)*.34,R=Math.ceil(r);
  for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){
   const u=(i*co+j*si)/r,v=(j*co-i*si)/(r*flat);if(u*u+v*v>1.000001)continue;
   const q=((Math.floor(y)+j+S)%S)*S+(Math.floor(x)+i+S)%S;if(tall*(1+tip*u)<=height[q])continue; // even its flat top lies under another stone
   const d=Math.max(Math.hypot(u,v),(Math.abs(u)+Math.abs(v))*.79);
   if(d>=1)continue;
   const h=tall*Math.min(1,(1-d)*2.4)*(1+tip*u);
   if(h>height[q]){height[q]=h;shade[q]=tone*(.72+.28*Math.min(1,(1-d)*3))}
  }
 }
 let mean=0;for(const v of shade)mean+=v/(S*S);
 return {height,shade,mean,px};
}

/** A 64 KiB tile with the same middle grey at every distance. */
export function aggregate(){
 const S=256,{shade,mean}=stoneField(S,.80);
 const data=new Uint8Array(S*S);
 for(let i=0;i<data.length;i++)data[i]=byte((shade[i]-mean+.5)*255);
 return repeating(data,S,S,{format:RedFormat,anisotropy:4});
}

/** Shade in red, slope in green (east) and blue (south), 0.6 at the ends, height in alpha. */
export function chippings(S=1024){
 const {height,shade,mean,px}=stoneField(S,CHIPPINGS);
 const data=new Uint8Array(S*S*4),steep=.0017/(2/px)/.6*127.5;
 for(let j=0;j<S;j++)for(let i=0;i<S;i++){
  const q=j*S+i,up=(j+S-1)%S*S+i,down=(j+1)%S*S+i,left=j*S+(i+S-1)%S,right=j*S+(i+1)%S;
  data[q*4]=byte((shade[q]-mean+.5)*255);
  data[q*4+1]=byte(127.5+(height[right]-height[left])*steep);
  data[q*4+2]=byte(127.5+(height[down]-height[up])*steep);
  data[q*4+3]=byte(height[q]*255);
 }
 return repeating(data,S,S);
}

/**
 * Block paving from its picture and its height: shade in red, slope in green and blue as above. Alpha is
 * nearly 0 in the joints and from 0.3 to 1 on the blocks, the more the browner the block.
 */
export function blocks(picture,relief){
 const S=picture.width,c=document.createElement('canvas');c.width=c.height=S;
 const g=c.getContext('2d',{willReadFrequently:true});
 const read=image=>{g.drawImage(image,0,0,S,S);return g.getImageData(0,0,S,S).data};
 const height=read(relief).slice(),colour=read(picture),data=new Uint8Array(S*S*4),R=20,around=new Float32Array(S*S),row=new Float32Array(S*S);
 // Mean height round each point, first along the rows and then down the columns.
 for(const [from,to,step,line] of [[q=>height[q*4],row,1,S],[q=>row[q],around,S,1]])for(let a=0;a<S;a++){
  let sum=0;const at=i=>a*line+((i+S)%S)*step;
  for(let i=-R;i<=R;i++)sum+=from(at(i));
  for(let i=0;i<S;i++){to[at(i)]=sum/(2*R+1);sum+=from(at(i+R+1))-from(at(i-R))}
 }
 for(let j=0;j<S;j++)for(let i=0;i<S;i++){
  const q=j*S+i,h=k=>height[k*4];
  const joint=Math.min(1,Math.max(0,(around[q]-h(q)-9)/16));
  data[q*4]=colour[q*4+1];
  data[q*4+1]=byte(127.5+(h(j*S+(i+1)%S)-h(j*S+(i+S-1)%S))*2.6);
  data[q*4+2]=byte(127.5+(h((j+1)%S*S+i)-h((j+S-1)%S*S+i))*2.6);
  data[q*4+3]=byte((1-joint)*(166+(colour[q*4]-colour[q*4+2]-20)*3.4));
 }
 return repeating(data,S,S);
}

/** Light of the low sun thrown back by a rough surface: GGX with the roughness `r`, for the sun colour `c`. */
export const glint=`
 vec3 glint(vec3 n,vec3 v,vec3 l,float r,vec3 c){
  vec3 h=normalize(v+l);
  float nl=max(0.,dot(n,l)),nv=max(.04,dot(n,v)),nh=max(0.,dot(n,h)),a=r*r,a2=a*a,d=nh*nh*(a2-1.)+1.;
  float shade=.5/(nl*sqrt(nv*nv*(1.-a2)+a2)+nv*sqrt(nl*nl*(1.-a2)+a2)+1e-4);
  return c*nl*a2/(3.1416*d*d)*shade*(.04+.96*pow(1.-max(0.,dot(v,h)),5.));
 }
`;

/**
 * Slopes of a picture that lies on a mesh, for `relief` below. `height(k)` and `gloss(k)` are 0 to 1 for the
 * pixel k, counted from the top left; `steep` is how much of the full slope one step of a whole height makes.
 */
export function slopes(w,h,height,gloss,steep){
 const data=new Uint8Array(w*h*4),high=new Float32Array(w*h);
 for(let k=0;k<w*h;k++)high[k]=height(k);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const k=y*w+x,left=y*w+(x+w-1)%w,right=y*w+(x+1)%w,up=Math.max(0,y-1)*w+x,down=Math.min(h-1,y+1)*w+x;
  data[k*4]=byte(127.5+(high[right]-high[left])*steep*127.5);
  data[k*4+1]=byte(127.5+(high[up]-high[down])*steep*127.5);
  data[k*4+2]=byte(gloss(k)*255);
  data[k*4+3]=255;
 }
 return repeating(data,w,h,{flipY:true});
}
/** Puts such slopes on a Lambert material and lets the sun glance off it. `strength` is the slope at the ends. */
export function relief(material,map,strength){
 const before=material.onBeforeCompile;
 material.normalMap=map;
 material.customProgramCacheKey=()=>'relief'+strength+before;
 material.onBeforeCompile=(s,renderer)=>{
  before.call(material,s,renderer);
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+glint)
   .replace('#include <normal_fragment_maps>',`
    vec3 lie=texture2D(normalMap,vNormalMapUv).xyz;
    normal=normalize(tbn*vec3((.5-lie.xy)*${(2*strength).toFixed(3)},1.));
    // The rest of this chunk stays: in winter it lays the snow, see season.js.
    #undef USE_NORMALMAP_TANGENTSPACE
    #include <normal_fragment_maps>`);
  if(!winter)s.fragmentShader=s.fragmentShader
   .replace('#include <aomap_fragment>',`#include <aomap_fragment>
    #if NUM_DIR_LIGHTS > 0
    {
     vec3 sun=directionalLights[0].direction;
     vec3 full=directionalLights[0].color*max(0.,dot(geometryNormal,sun))*BRDF_Lambert(material.diffuseColor);
     float lit=clamp(dot(reflectedLight.directDiffuse,vec3(1.))/max(1e-4,dot(full,vec3(1.))),0.,1.);
     reflectedLight.directDiffuse+=glint(geometryNormal,geometryViewDir,sun,mix(.88,.42,lie.z),directionalLights[0].color)*lit*(.35+.65*lie.z);
    }
    #endif`);
 };
}
