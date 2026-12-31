// Approaching Zviedru vārti from Vaiņodes iela. The street axes, centre
// and kerb are fixed in the town grid. Individual stones and plants are
// illustrative. Keep the apron traversable for long vehicles.
import {Color,IcosahedronGeometry,Vector2,Vector4} from 'three';
import {roadHeight} from './height.js';
import {mound} from './jump.js';
import {winter,december,festive} from './season.js';
import {light,ultra} from './device.js';
import {numbers} from './number-list.js';

export const island={x:-298.6,z:73,kerb:5.77,apron:8.32};
const tau=2*Math.PI;
// The plants lie flat under the player's car, so that it stands on the bed instead of sinking into it:
// where the car is and which way it points, and the height of its floor with the slope towards the nose.
const under={value:new Vector4(0,0,0,1)},floor={value:new Vector2(-99,0)};
export function rollOver(x,y,z,dir,pitch){under.value.set(x,z,Math.sin(dir),-Math.cos(dir));floor.value.set(y+.13,Math.tan(pitch))}
/** `lift` of a vertex is its height above the soil. */
export function flatten(material){
 const before=material.onBeforeCompile,key=material.customProgramCacheKey;
 material.onBeforeCompile=(shader,renderer)=>{
  before.call(material,shader,renderer);
  Object.assign(shader.uniforms,{under,floor_:floor});
  shader.vertexShader='attribute float lift;uniform vec4 under;uniform vec2 floor_;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   {
    vec2 off=(modelMatrix*vec4(position,1.)).xz-under.xy;
    float along=dot(off,under.zw),across=dot(off,vec2(-under.w,under.z));
    float press=(1.-smoothstep(2.25,2.75,abs(along)))*(1.-smoothstep(.95,1.35,abs(across)))*step(.001,lift);
    transformed.y=mix(position.y,min(position.y,max(position.y-lift+.03,floor_.x+along*floor_.y)),press);
   }`);
 };
 material.customProgramCacheKey=()=>'flattened bed'+key.call(material);
 return material;
}
export function islandGarden({p,c},box){
 const {x:cx,z:cz,kerb,apron}=island,ground=roadHeight(),tint=new Color();
 let seed=1688;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function polar(a,r,h){
   const x=cx+Math.sin(a)*r,z=cz+Math.cos(a)*r;
   return [x,ground(x,z)+mound(x,z)+h,z];
 }
 let lifts=null; // of the plants only, which come last
 function vertex(q,k=1){
   const x=q[0],y=q[1],z=q[2];
   p.push(x,y,z);c.push(tint.r*k,tint.g*k,tint.b*k);
   lifts?.push(Math.max(0,y-ground(x,z)-mound(x,z)-.11));
 }
 function quad(a,b,d,e,k=1){
   vertex(a,k);vertex(b,k);vertex(d);vertex(a,k);vertex(d);vertex(e);
 }
 // The outer ring of cobbles is almost flush with the road. Model the
 // staggered courses in world metres instead of stretching square tiles.
 if(!winter){
   const stones=[0x9e9186,0xb4a799,0x948a87,0xaea199,0xa6a29c,0x878281,0xbcb2a8,0x988b81,0xa5958a];
   const rows=light?10:14,width=(apron-kerb-.08)/rows;
   for(let j=0;j<rows;j++){
     const r=kerb+.08+j*width,n=Math.round(tau*r/(light?.31:.233)),a0=rand();
     const step=tau/n;
     let prev=0;
     for(let i=0;i<n;i++){
       const next=i===n-1?tau:(i+1+(rand()-.5)*.37)*step;
       const a=a0+prev+.004/r,b=a0+next-.004/r;
       const h=.016+rand()*.015,edge=rand()*.009;
       tint.setHex(stones[Math.floor(rand()*stones.length)]).multiplyScalar((.73+rand()*.21)*(j<2?.69+j*.17:1));
       if(ultra){
         // A worn cube: the top is a little domed, its four edges are rounded off into the joint.
         const lift=.012+.008*rand(),s=.021+rand()*.012,low=-.012;
         const rim=[[a,r+.004],[a,r+width-.004],[b,r+width-.006],[b,r+.005]].map(([v,q])=>polar(v,q,h+low));
         const mid=[[a+s/r,r+s],[a+s/r,r+width-s],[b-s/r,r+width-s],[b-s/r,r+s]].map(([v,q],k)=>polar(v,q,h+lift+(k===1?edge:k===2?.006:0)));
         for(let k=0;k<4;k++){const m=(k+1)%4;quad(rim[k],rim[m],mid[m],mid[k],.55)}
         quad(...mid,.94);
       }else quad(polar(a,r+.003,h),polar(a,r+width-.003,h+edge),polar(b,r+width-.007,h+.006),polar(b,r+.004,h),.74);
       prev=next;
     }
   }
 }
 for(let i=0;i<80;i++){
   const a=tau*i/80,[x,y,z]=polar(a,kerb,.059);
   box(x,y,z,.449,.209,.198,i%3?0xb5b0a7:0x9c948b,a);
   // Soil, or snow, over the mound that cars jump from.
   const u=tau*(i-.5)/80,v=tau*(i+.5)/80,rings=7;
   tint.setHex(winter?0xe3e9ee:0x463826);
   for(let j=0;j<rings;j++){
     const r=.04+(kerb-.115)*j/rings,R=.04+(kerb-.115)*(j+1)/rings;
     quad(polar(u,r,.113),polar(u,R,.114),polar(v,R,.114),polar(v,r,.113));
   }
 }
 // Clustered low shrubs. Vary the profile of each crown, keep the low
 // leaves darker, and break up the outline with individual flower heads.
 // Match the irregular outline with continuous normals on each plant.
 // The kerbs and stones in this same batch retain their hard edges.
 const offset=p.length,normals=numbers();lifts=numbers();
 const geo=new IcosahedronGeometry(1,0),dense=new IcosahedronGeometry(1,1);
 // In December only the evergreen cushions are left, and their green is dull.
 const dull=hex=>hex===0x848834?0x59603a:hex===0x3e5729?0x37472f:0x4b4b33;
 function crown(a,r,radius,h,color,bloom,count){
   const [x,y,z]=polar(a,r,.14),turn=rand()*tau,cs=Math.cos(turn),sn=Math.sin(turn);
   const pos=(radius>.37&&!light?dense:geo).attributes.position;
   tint.setHex(winter?0x756b56:december?dull(color):color).multiplyScalar(.66+rand()*.35);
   for(let i=0;i<pos.count;i++){
     const u=pos.getX(i),v=pos.getZ(i),w=pos.getY(i);
     const size=radius*(1+.094*Math.sin(9*u+7*v+turn));
     const dx=cs*u+sn*v,dz=cs*v-sn*u;
     vertex([x+dx*size,y+w*h+.036,z+dz*size],.66+.48*w);
     normals.three(dx,w,dz);
   }
   if(winter)return;
   for(let k=0;k<count;k++){
     const angle=rand()*tau,f=Math.sqrt(rand())*.985;
     const u=Math.sin(angle)*f,v=Math.cos(angle)*f,w=Math.sqrt(1-f*f);
     const X=x+u*radius,Z=z+v*radius,Y=y+h*w+.024+rand()*.064;
     const flower=rand()<(radius<.24?.55:.31)&&!december;
     const s=(flower?.029:.045)*(1+rand()),dx=s*Math.cos(angle),dz=s*Math.sin(angle);
     tint.setHex(flower?bloom:december?dull(color):color).multiplyScalar((.62+rand()*.87)*(.57+w*.68));
     vertex([X-dz,Y-s*.5,Z+dx],.59);vertex([X+dx,Y+s,Z+dz]);vertex([X+dz,Y,Z-dx],.79);
     vertex([X-dx,Y+.75*s,Z-dz]);vertex([X+dx,Y+s,Z+dz]);vertex([X+dz,Y,Z-dx],.68);
     for(let j=0;j<6;j++)normals.three(u,w,v);
   }
 }
 for(let j=0;j<6;j++){
   const r=.27+j*.787,n=Math.round(tau*r/.77);
   for(let i=0;i<n;i++){
     const a=tau*(i+rand()*.18+j*.42)/n,s=.46+rand()*.14;
     const gold=j===5||Math.sin(i*.27+j)>.12;
     crown(a,r+rand()*.15,s,s*.44+.045*(5-j)+.06*rand(),gold?0x848834:0x3e5729,gold?0xe0c553:0x98a448,light?16:47);
   }
 }
 for(let i=0;i<85;i++){
   const a=i*tau/85;
   crown(a,4.52,.245,.21,0x425526,0xcea83f,light?4:11);
 }
 if(!festive)for(let j=0;j<2;j++)for(let i=0;i<114;i++){
   crown((i+j*.5)*tau/114,4.95+j*.333+rand()*.046,.218,.073+rand()*.054,i%5?0x702e31:0x455b21,0xd53546,light?4:11);
 }
 geo.dispose();dense.dispose();
 return {offset,normals:normals.take(),lifts:lifts.take()};
}
