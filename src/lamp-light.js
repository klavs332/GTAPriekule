import * as T from 'three';
// Street lamps on strong computers. The light map of the town (night.js) then has four channels and two lists
// below the picture: the strongest lamps of every small square and where each lamp hangs. The shader works out
// the light of those lamps for every point by itself: true pools on the ground, the lit side of walls, fences and
// crowns, and glints on paint. Everything stays in the one texture, so no material needs another one.
const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
export const KEEP=4,CELL=8;
/** Colours in linear light: old sodium lamps, new LED lamps, the tubes of shops and filling stations, and many small Christmas lights. */
export const lampColours=[[1,.55,.20],[1,.86,.66],[.93,1,.94],[.34,.185,.07]];
/** The old poles in the side streets still have sodium lamps, the tall ones and the slim heads at the circle are new. */
export const lampKind=o=>o?.kind==='shop'?2:o?.kind==='hedge'?3:o&&o.radius<.12&&o.height>7?1:0;

/** `grid` is the map made by bakeLamps. Adds room for the lists and returns the size of the whole texture. */
export function lampLists(grid,count){
 const across=Math.ceil(grid.w/CELL),down=Math.ceil(grid.h/CELL),perRow=Math.floor(grid.w/2);
 const cellRows=Math.ceil(across*down/grid.w),lampRows=Math.ceil(count/perRow);
 // An empty row in between keeps the picture and the lists apart when the card blends neighbours.
 Object.assign(grid,{across,down,cellsAt:grid.h+1,lampsAt:grid.h+1+cellRows,perRow,rows:grid.h+1+cellRows+lampRows});
 return grid;
}
/** Houses that stand between a lamp and the ground: [[x,z,X,Z,height of the wall], …] near each lamp. */
function wallsNear(lamp,buildings,reach){
 const out=[];
 for(const b of buildings){
  const [x,z,X,Z]=b.box;
  if(lamp.x<x-reach||lamp.x>X+reach||lamp.z<z-reach||lamp.z>Z+reach)continue;
  const top=(b.measure?.eaves??(b.measure?.height||5)*.8)+.4;
  for(let i=1;i<b.p.length;i++)out.push([...b.p[i-1],...b.p[i],top]);
 }
 return out;
}
/** Share of the lamp `l` that reaches the ground at x,z: 0 behind a house. */
function seen(walls,l,x,z,tall){
 for(const [a,b,c,d,top] of walls){
  const ex=c-a,ez=d-b,fx=x-l.x,fz=z-l.z,det=fx*ez-fz*ex;
  if(Math.abs(det)<1e-6)continue;
  const t=((a-l.x)*ez-(b-l.z)*ex)/det,u=((a-l.x)*fz-(b-l.z)*fx)/det;
  if(t>.02&&t<.985&&u>=0&&u<=1&&tall*(1-t)<top)return 0;
 }
 return 1;
}
/**
 * Works out how much of each lamp reaches every texel around it, once per lamp.
 * Houses do not move, so a lamp that goes out only leaves the sum.
 */
export function lampShade(heads,grid,buildings,reach){
 return heads.map(l=>{
  const walls=wallsNear(l,buildings,reach),tall=Math.max(3,l.o?.height||6);
  const i0=Math.max(0,Math.floor((l.x-reach-grid.x)/grid.sx)),j0=Math.max(0,Math.floor((l.z-reach-grid.z)/grid.sz));
  const i1=Math.min(grid.w-1,Math.floor((l.x+reach-grid.x)/grid.sx)),j1=Math.min(grid.h-1,Math.floor((l.z+reach-grid.z)/grid.sz));
  const w=i1-i0+1,open=new Uint8Array(w*(j1-j0+1)).fill(1);
  if(walls.length)for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)open[(j-j0)*w+i-i0]=seen(walls,l,grid.x+(i+.5)*grid.sx,grid.z+(j+.5)*grid.sz,tall);
  return {i0,j0,w,open};
 });
}
/**
 * Texels under a house, each with the ones next to it that lie outside: [texel, neighbour, neighbour, …].
 * Between the dark inside and the lit street the card would blend, and every wall would get a blotchy foot.
 */
export function indoors(grid,buildings){
 const {x:X,z:Z,w,h,sx,sz}=grid,inside=new Uint8Array(w*h);
 for(const b of buildings){
  const [x,z,U,V]=b.box,p=b.p;
  for(let j=Math.max(0,Math.floor((z-Z)/sz));j<=Math.min(h-1,(V-Z)/sz);j++)for(let i=Math.max(0,Math.floor((x-X)/sx));i<=Math.min(w-1,(U-X)/sx);i++){
   const u=X+(i+.5)*sx,v=Z+(j+.5)*sz;let odd=false;
   for(let k=0,l=p.length-1;k<p.length;l=k++){const [a,c]=p[k],[d,e]=p[l];if(c>v!==e>v&&u<(d-a)*(v-c)/(e-c)+a)odd=!odd}
   if(odd)inside[j*w+i]=1;
  }
 }
 const out=[];
 for(let j=2;j<h-2;j++)for(let i=2;i<w-2;i++){
  const k=j*w+i;if(!inside[k])continue;
  const near=[];for(let v=-1;v<2;v++)for(let u=-1;u<2;u++)if(!inside[k+v*w+u])near.push(k+v*w+u);
  if(near.length)out.push([k,...near]);
 }
 return out;
}
/** Light that falls out of the windows onto the lawn: the fourth channel. One window in every three metres of wall, about half of them lit. */
export function windowGlow(grid,buildings){
 const {x:X,z:Z,w,h,sx,sz}=grid,sum=new Float32Array(w*h),far=6.5;
 for(const b of buildings){
  const role=b.survey?.role,shop=role==='shop'||!!b.shop;
  if(!shop&&role!=='house'&&role!=='flats'&&!/^11/.test(b.cad?.use||''))continue;
  const p=b.p,area=p.reduce((s,[x,z],i)=>{const [u,v]=p[(i+1)%p.length];return s+x*v-u*z},0),out=area>0?1:-1;
  for(let i=0;i<p.length;i++){
   const [a,c]=p[i],[u,v]=p[(i+1)%p.length],len=Math.hypot(u-a,v-c);if(len<2.4)continue;
   const dx=(u-a)/len,dz=(v-c)/len,nx=dz*out,nz=-dx*out,n=Math.max(1,Math.round(len/3));
   for(let k=0;k<n;k++){
    const px=a+dx*len*(k+.5)/n,pz=c+dz*len*(k+.5)/n,chance=Math.sin(px*12.9898+pz*78.233)*43758.5453;
    const level=shop?.8:chance-Math.floor(chance)<.5?.5:0;if(!level)continue;
    for(let j=Math.max(0,Math.floor((pz-far-Z)/sz));j<=Math.min(h-1,(pz+far-Z)/sz);j++)for(let q=Math.max(0,Math.floor((px-far-X)/sx));q<=Math.min(w-1,(px+far-X)/sx);q++){
     const ex=X+(q+.5)*sx-px,ez=Z+(j+.5)*sz-pz,d2=ex*ex+ez*ez,ahead=ex*nx+ez*nz;
     // The sill keeps the strip right under the window dark.
     if(d2<far*far&&ahead>0)sum[j*w+q]+=level*(1-smooth(far*.5,far,Math.sqrt(d2)))*Math.min(1,ahead/1.6)*(ahead/(Math.sqrt(d2)+.3))/(1+d2*.13);
    }
   }
  }
 }
 return sum;
}
/** Writes both lists. `heads` with `o.down` give no light. */
export function writeLists(grid,heads,reach){
 const {data,w,across,down,cellsAt,lampsAt,perRow,sx,sz}=grid,half=T.DataUtils.toHalfFloat,none=half(-1);
 data.fill(none,cellsAt*w*4,lampsAt*w*4);
 const strength=new Float32Array(across*down*KEEP);
 heads.forEach((l,n)=>{
  const at=((lampsAt+Math.floor(n/perRow))*w+n%perRow*2)*4,u=l.x-grid.x,v=l.z-grid.z,tall=Math.max(3,l.o?.height||6);
  // Halves count exactly to 2048, so a place in the town takes two of them.
  [Math.floor(u/16),u%16,Math.floor(v/16),v%16,l.y,lampKind(l.o),tall*tall].forEach((x,i)=>data[at+i]=half(x));
  if(l.o?.down)return;
  const a=CELL*sx,b=CELL*sz;
  for(let j=Math.max(0,Math.floor((v-reach)/b));j<=Math.min(down-1,(v+reach)/b);j++)
   for(let i=Math.max(0,Math.floor((u-reach)/a));i<=Math.min(across-1,(u+reach)/a);i++){
    const d=Math.hypot(Math.max(0,i*a-u,u-(i+1)*a),Math.max(0,j*b-v,v-(j+1)*b));if(d>=reach)continue;
    const cell=j*across+i,e=(1-smooth(reach*.6,reach,d))/(1+d*d/(tall*tall)),base=(cellsAt*w+cell)*4;
    for(let k=0;k<KEEP;k++)if(e>strength[cell*KEEP+k]){
     for(let m=KEEP-1;m>k;m--){strength[cell*KEEP+m]=strength[cell*KEEP+m-1];data[base+m]=data[base+m-1]}
     strength[cell*KEEP+k]=e;data[base+k]=half(n);break;
    }
   }
 });
}
/** GLSL: `state` are the numbers of the slots in nightState, `reach` in metres. */
export const lampCode=({lists,reach})=>`
// How the lists lie in the texture: nightState[${lists}] = columns of squares, first row of squares, first row of lamps, share of the map.
bool lampSquare(vec3 p,out vec2 q,out vec4 ids){
 q=(p.xz-nightState[1].xy)*nightState[1].zw;
 if(nightState[0].z<=0.||q.x<=0.||q.y<=0.||q.x>=1.||q.y>=nightState[${lists}].w)return false;
 ivec2 size=textureSize(lampMap,0),c=ivec2(q*vec2(size))/${CELL};
 int n=c.y*int(nightState[${lists}].x)+c.x;
 ids=texelFetch(lampMap,ivec2(n%size.x,int(nightState[${lists}].y)+n/size.x),0);
 return ids.x>=0.;
}
/** The map itself at p: light, height of the lamp, share the houses leave over, light from windows. */
vec4 lampHere(vec3 p){
 vec2 q=(p.xz-nightState[1].xy)*nightState[1].zw;
 return q.x<=0.||q.y<=0.||q.x>=1.||q.y>=nightState[${lists}].w?vec4(0.):textureLod(lampMap,q,0.);
}
/** The way to a lamp, its colour times the light that arrives at p from it. */
vec3 lampRay(float id,vec3 p,out vec3 way){
 int n=int(id+.5),row=textureSize(lampMap,0).x/2;ivec2 at=ivec2(n%row*2,int(nightState[${lists}].z)+n/row);
 vec4 a=texelFetch(lampMap,at,0),b=texelFetch(lampMap,at+ivec2(1,0),0);
 way=vec3(a.x*16.+a.y+nightState[1].x,b.x,a.z*16.+a.w+nightState[1].y)-p;
 float d=length(way);way/=max(d,.01);
 // New lamps throw their light down and along the street and end sharply, old bulbs also shine a little upwards.
 float down=way.y,fresh=step(.5,b.y)*step(b.y,2.5);
 float aim=mix(smoothstep(-.42,.42,down),smoothstep(.03,.30,down)*mix(1.5,1.,smoothstep(.55,.98,down)),fresh);
 vec3 tint=b.y<.5?vec3(${lampColours[0]}):b.y<1.5?vec3(${lampColours[1]}):b.y<2.5?vec3(${lampColours[2]}):vec3(${lampColours[3]});
 // The ground lies at least the height of the lamp away and never gets more than 1. A wall right beside the lamp would
 // get many times that and burn out to white: it stays the brightest spot, but keeps its colour and its plaster.
 float full=b.z/(d*d+.3),e=aim*full;
 if(e>.95)e=.95+.15*(1.-exp((.95-e)/.15));
 e*=1.-.30*smoothstep(1.05,2.6,full);
 return tint*e*(1.-smoothstep(${(reach*.6).toFixed(1)},${reach.toFixed(1)},d))*nightState[0].z;
}
`;
