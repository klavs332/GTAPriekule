// Where feet, wheels and water have been at work on the lawns of the ultra graphics: worn lines at doors, gates and
// stops, corners cut on foot, wheels beside narrow streets, damp soil at walls and trunks, gravel thrown out of the
// drives. Everything follows from the map. It is a second picture for each detailed tile, painted like the first
// one (ground.js): red is trodden, green is damp, blue is gravel lying about. Physics know nothing of it.
import {CanvasTexture,DataTexture,LinearFilter,LinearMipmapLinearFilter,NoColorSpace} from 'three';
import {ultra} from './device.js';
import {winter,december} from './season.js';
import {town,blocked,closest,inside} from './town.js';
import {obstacles} from './impacts.js';
import {groundPatches} from './clear.js';
import {gravelYards} from './forecourts.js';
import {kindOf} from './soil.js';
import {houses} from './flats.js';
import {kerbed} from './road-wear.js';

export const treads=ultra&&!winter&&!december;
const W=160,RES=1024,SEEN=512; // pixels of the picture, and of the copy the blades of grass ask
const chance=(x,z)=>{const k=Math.sin(x*127.1+z*311.7)*43758.5453;return k-Math.floor(k)};
const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};

let cells=null;
/** `what` is [trodden, damp, gravel], each 0 to 1, `w` the width in metres where half of it is left. */
function line(p,w,what,closed=false){
 let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const [x,z] of p){a=Math.min(a,x);b=Math.min(b,z);c=Math.max(c,x);d=Math.max(d,z)}
 const item={p,w,what,closed};
 for(let i=Math.floor((a-w)/W);i<=Math.floor((c+w)/W);i++)for(let j=Math.floor((b-w)/W);j<=Math.floor((d+w)/W);j++){
  const k=1000*i+j;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(item);
 }
}
const spot=(x,z,w,what)=>line([[x,z],[x+.01,z]],w,what);
/** From a to b on foot: never quite straight. Nothing when a wall, a fence or a tree is in the way. */
function trail(a,b,w,much,round=1){
 const l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<1.5)return true;
 const nx=(a[1]-b[1])/l,nz=(b[0]-a[0])/l,bow=(chance(a[0],b[1])-.5)*Math.min(3,l*.16)*round,n=Math.ceil(l/1.2),p=[];
 for(let i=0;i<=n;i++){
  const t=i/n,s=bow*Math.sin(Math.PI*t)+.16*Math.sin(t*l*.9+a[0])*Math.sin(Math.PI*t),x=a[0]+(b[0]-a[0])*t+nx*s,z=a[1]+(b[1]-a[1])*t+nz*s;
  if(t*l>1.4&&(1-t)*l>1.4&&blocked(x,z,.3))return false;
  p.push([x,z]);
 }
 // Trodden through in one place, only pressed down in another.
 for(let i=1;i<p.length;i++)line([p[i-1],p[i]],w*(.85+.3*chance(i,l)),[much*(.78+.22*Math.sin(i*.55+l)),.12,0]);
 return true;
}

function plan(roads,walks,corners){
 cells=new Map();
 for(const b of town.buildings){
  let area=0;b.p.forEach(([x,z],i)=>{const [u,v]=b.p.at(i-1);area+=u*z-x*v});
  b.p.forEach((q,i)=>{
   const o=b.p.at(i-1),l=Math.hypot(q[0]-o[0],q[1]-o[1]);if(l<.4)return;
   // The eaves drip on it, and on the north side the sun never dries it.
   const north=Math.max(0,(q[0]-o[0])/l*Math.sign(area)),k=.8+.5*chance(o[0],q[1]);
   line([o,q],1.1+1.5*north*k,[.36,.5+.5*north,0]);line([o,q],.85*k,[.74,.7,.12]);
   if(l>3&&chance(q[0],q[1])<.45)spot(...q,1.9,[.8,1,.2]); // below a downpipe
  });
 }
 // Doors, and the way from there to the street or to the shed.
 const homes=[],sheds=[];
 for(const b of town.buildings){
  if(houses.has(b.i)){for(const [x,z,nx,nz] of houses.get(b.i).doors)spot(x+nx*1.6,z+nz*1.6,3.4,[.85,.1,.1]);continue}
  const d=b.doorPoint;if(!d)continue;
  spot(...d,b.shed?2:2.7,[.95,.2,.1]);
  (b.shed||!b.address?sheds:homes).push(b);
  if(b.path){
   const p=b.path;line(p,1.8,[.72,.1,0]);spot(...p[0],2.6,[.75,.2,.15]);if(p[1])spot(...p[1],2.4,[.85,.25,.1]);
   // The bends of the path are cut.
   for(let i=1;i<p.length-1;i++){
    const [o,m,q]=[p[i-1],p[i],p[i+1]],u=[o[0]-m[0],o[1]-m[1]],v=[q[0]-m[0],q[1]-m[1]],k=Math.hypot(...u),l=Math.hypot(...v);
    if(k<1||l<1||(u[0]*v[0]+u[1]*v[1])/(k*l)<-.8)continue;
    const s=Math.min(1.9,k*.45,l*.45);trail([m[0]+u[0]/k*s,m[1]+u[1]/k*s],[m[0]+v[0]/l*s,m[1]+v[1]/l*s],.55,.9);
   }
  }else if(b.address){
   const q=closest(...d,false,r=>r.name&&r.w>=3&&r.k!=='raceway');
   if(q.s&&q.d>4&&q.d<32){
    // Straight to the street, or round whatever stands there.
    const u=q.s.dx/(Math.hypot(q.s.dx,q.s.dz)||1),v=q.s.dz/(Math.hypot(q.s.dx,q.s.dz)||1);
    for(const [along,round] of [[0,1],[0,-2],[3,1],[-3,1],[6,2],[-6,2]])if(trail(d,[q.x+u*along,q.z+v*along],.6,.95,round))break;
   }
  }
 }
 for(const b of sheds){
  let best=null;for(const h of homes){const d=Math.hypot(h.doorPoint[0]-b.doorPoint[0],h.doorPoint[1]-b.doorPoint[1]);if(d<28&&(!best||d<best.d))best={d,h}}
  if(best&&chance(b.x,b.z)<.8)trail(b.doorPoint,best.h.doorPoint,.55,.9);
 }
 for(const {p,w,kind,i} of town.frontPaths){
  const loose=kind==='drive'&&!(i%2);
  line(p,w+(kind==='drive'?.7:.5),[.7,.12,loose?.75:.1]);
  for(const q of [p[0],p.at(-1)])spot(...q,w+1.3,[.72,.25,loose?.6:.1]);
 }
 for(const {p,fill} of groundPatches){const k=kindOf(fill);if(k<2)line(p,k?.9:.6,[.72,.15,k?.8:.15],true)}
 for(const rings of gravelYards)for(const r of rings)line(r,1.3,[.6,.1,.85],true);
 for(const {p} of walks)line(p,.6,[.62,.05,0],true);
 for(const [p,w] of town.streams)if(w)line(p,w+4.5,[.1,.8,0]);
 for(const o of obstacles)if(o.stopCode){
  // People wait here, a step from the edge, and walk up and down.
  const q=closest(o.x,o.z),[a,b]=q.s?[q.s.a,q.s.b]:[[0,0],[1,0]],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,u=(b[0]-a[0])/l,v=(b[1]-a[1])/l;
  line([[o.x-u*2.2,o.z-v*2.2],[o.x+u*2.2,o.z+v*2.2]],1.9,[.92,.25,.15]);line([[o.x-u*5,o.z-v*5],[o.x+u*5,o.z+v*5]],.8,[.62,.1,0]);
 }
 for(const c of corners){
  const [r,s]=c.roads,a=c.edge[0],b=c.edge.at(-1);
  if(c.bend||!r.name||!s.name||r.outside||r.k==='raceway'||s.k==='raceway')continue;
  // The short way on foot, inside the arc of the asphalt. Where there is no kerb a rear wheel runs over the edge too.
  if(c.R>=3.5&&chance(...c.node)<.65)trail(a,b,.55,.9);
  if(!kerbed(r)&&!kerbed(s))line(c.arc(c.R-.45),.75,[.8,.35,.3]);
 }
 for(const r of roads){
  if(r.w<3||r.track||r.circle||r.bridge||r.k==='raceway'||r.k==='airfield'||r.i<0||kerbed(r))continue;
  const narrow=(r.real||r.w)<5.6,loose=r.dirt?.95:r.edge==='sand'?.7:.38,busy=r.name&&!r.outside?1:.7;
  for(let i=1;i<r.p.length;i++){
   const [x,z]=r.p[i-1],[u,v]=r.p[i],l=Math.hypot(u-x,v-z);if(l<.2)continue;
   const a=(u-x)/l,b=(v-z)/l,n=Math.max(1,Math.round(l/1.8));
   for(const side of [-1,1])for(let j=0;j<n;j++){
    // The same places as the bare strips of road-wear.js: there cars pull over to let another one pass.
    const at=(d,s)=>[x+a*d-b*s*side,z+b*d+a*s*side],d0=j*l/n,d1=d0+l/n,d=(d0+d1)/2;
    const out=Math.max(0,Math.sin(d*.113+r.i%7+side)*.62+Math.sin(d*.291+side*2)*.38),e=r.w/2,wander=.12*Math.sin(d*.31+side)+out*.22;
    line([at(d0,e+.1),at(d1,e+.1)],1.25+out*.5,[.46+.3*out,.08,loose*(.6+.5*out)]);
    if(out>.12){const t=smooth(.12,.5,out)*busy*(narrow?1:.72);line([at(d0,e+.58+wander),at(d1,e+.58+wander)],.42,[.98*t,.75*smooth(.5,.85,out),.25*loose])}
   }
  }
 }
 for(const t of town.trees){
  const [x,z,h]=t,r=t.crown?t.crown[0]:h*.5;
  spot(x,z,Math.min(5,r*1.15),[.16,.55,0]);spot(x,z,.75+h*.045,[.8,.75,0]);
 }
}

/** Paints a tile a part at a time and returns {map,seen}. */
export function*paintWorn(X,Z,{roads,walks,corners}){
 if(!cells){plan(roads,walks,corners);yield}
 const c=document.createElement('canvas');c.width=c.height=RES;
 const g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#000';g.fillRect(0,0,RES,RES);
 g.scale(RES/W,RES/W);g.translate(-X*W,-Z*W);g.lineCap=g.lineJoin='round';
 g.globalCompositeOperation='lighten'; // the strongest counts, it does not add up
 let n=0;
 for(const {p,w,what,closed} of cells.get(1000*X+Z)||[]){
  if(++n%30===0){g.getImageData(0,0,1,1);yield} // drawn now and not all at the end
  g.beginPath();for(const q of p)g.lineTo(q[0],q[1]);if(closed)g.closePath();
  for(let k=1;k<=8;k++){const t=k/8;g.lineWidth=w*(1.75-1.5*t);g.strokeStyle='rgb('+what.map(q=>Math.round(q*t*255))+')';g.stroke()}
 }
 yield;
 const small=document.createElement('canvas');small.width=small.height=SEEN;
 const s=small.getContext('2d',{willReadFrequently:true});s.drawImage(c,0,0,SEEN,SEEN);s.getImageData(0,0,1,1);yield;
 const data=s.getImageData(0,0,SEEN,SEEN).data,seen=new Uint8Array(SEEN*SEEN);
 for(let i=0;i<seen.length;i++)seen[i]=data[i*4];
 const map=new CanvasTexture(c);map.colorSpace=NoColorSpace;map.anisotropy=8;
 return {map,seen};
}
/** How trodden a place of the tile is, 0 to 255. `u` and `v` go from 0 to 1. */
export const wornAt=(seen,u,v)=>seen[Math.floor(v*SEEN)*SEEN+Math.floor(u*SEEN)];
/** A tile without such a picture. */
export const unworn=()=>{const t=new DataTexture(new Uint8Array([0,0,0,255]),1,1);t.minFilter=t.magFilter=LinearFilter;t.needsUpdate=true;return t};

// ---- the shader ----

// `foot` is the picture, `rough` breaks its edges up. It fades out where a path would be thinner than a pixel.
export const FEET=treads?`
    vec3 foot=vec3(0.);float rough=0.,soggy=0.,tread=0.;
    if(grass>.004){
      float seen=1.-smoothstep(80.,160.,away);
      vec2 wx=vec2(gx.x,-gx.y)/${W}.,wy=vec2(gy.x,-gy.y)/${W}.; // the tile lies the other way up
      foot=texture2DGradEXT(wornMap,vMapUv,wx,wy).rgb*seen;
      rough=(tufts.r-.5)*.62+(fine.g-.5)*.46;
      tread=foot.r*(.90+rough);
      soggy=smoothstep(.22,.80,foot.g+rough*.75*step(.02,foot.g));
      // Hummocks, hollows and molehills nobody has levelled. A path lies a little lower than the turf beside it.
      const float STEP=.22;
      vec2 dip=foot.r-vec2(texture2DGradEXT(wornMap,vMapUv+vec2(STEP/${W}.,0.),wx,wy).r,texture2DGradEXT(wornMap,vMapUv-vec2(0.,STEP/${W}.),wx,wy).r)*seen;
      slope+=grass*(1.-.6*foot.r)*((texture2D(clumps,world*.047).rg-.5)*.40+(tufts.rg-.5)*.38+(fine.rg-.5)*.13*(1.-smoothstep(12.,50.,away)));
      slope+=grass*clamp(dip*.8,-.35,.35)*(1.-smoothstep(25.,80.,away));
    }
`:'';
// In the meadow, before the earth is laid over it.
export const TREAD=treads?`
      worn=max(worn,smoothstep(.16,.78,tread));
      // Beside a path the grass is short and has gone yellow, and where it stays damp it is deep green.
      meadow=mix(meadow,vec3(.525,.490,.325)*(1.+height*.7),.46*smoothstep(.14,.46,tread)*(1.-.7*soggy));
      meadow*=mix(vec3(1.),vec3(.62,.70,.56),.8*soggy);
`:'';
export const MUD=treads?`
      // Packed soil is smooth and pale. Wet it is dark and brown.
      earth=mix(earth,vec3(dot(earth,vec3(.34)))*vec3(1.09,1.0,.83)*1.03,.45*smoothstep(.62,.95,tread));
      earth*=mix(vec3(1.),vec3(.66,.60,.53),soggy);
`:'';
// Stones that were thrown out of the gravel lie on the grass and on the earth one by one.
export const SPILL=treads?`
      if(foot.b>.05&&away<70.){
        vec2 lean4;vec4 thrown=pebbles(world*.87+5.,gx*.87,gy*.87,lean4);
        float lies=smoothstep(0.,.10,thrown.z+rough*.5-mix(1.06,.60,foot.b))*(1.-smoothstep(40.,70.,away));
        meadow=mix(meadow*(1.-.22*lies),mix(vec3(.37,.355,.32),vec3(.74,.71,.645),thrown.w),lies*.82);
        slope=mix(slope,lean4*.9,lies*.7*grass);
      }
`:'';
