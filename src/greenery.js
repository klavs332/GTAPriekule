// Weeds, wild flowers, bushes and fallen leaves beyond the blades of grass.js. All of it is one
// material with one picture. Bushes can be driven into, so they stand in the town from the start.
// The rest is soft: it comes up tile by tile where the car goes and costs nothing while loading.
import * as T from 'three';
import {H,roadHeight} from './height.js';
import {closest,inside,aabb,trunks} from './town.js';
import {free,claim,dice} from './clear.js';
import {near} from './corners.js';
import {fit} from './in-view.js';
import {instances} from './instances.js';
import {plantAtlas,tile} from './plant-atlas.js';
import {winter} from './season.js';
import {light,medium,calm,pick} from './device.js';

const BUSH=24,KEPT=['pitch','stadium','cemetery','park','grass'],CELL=24,REACH=pick(0,46,82),NEAR=pick(0,22,36),HOUSE=16;
const hash=(i,j)=>{let r=Math.imul(i,374761393)+Math.imul(j,668265263);r=Math.imul(r^r>>>13,1274126177);return ((r^r>>>16)>>>0)/4294967296};
/** Smooth noise between 0 and 1 with patches of about `size` metres. */
function cloud(x,z,size){
 const u=x/size,v=z/size,i=Math.floor(u),j=Math.floor(v),s=u-i,t=v-j,a=s*s*(3-2*s),b=t*t*(3-2*t);
 return (hash(i,j)*(1-a)+hash(i+1,j)*a)*(1-b)+(hash(i,j+1)*(1-a)+hash(i+1,j+1)*a)*b;
}

/** Upright cards: [turn, half width at the foot, half width at the top, step aside at the foot, at the top, from, to]. */
function cards(list,shade){
 const p=[],n=[],uv=[],c=[],index=[];
 for(const [a,w,W,o,O,y=0,Y=1] of list){
  const k=p.length/3,cs=Math.cos(a),sn=Math.sin(a);
  for(const [s,h,wide,off] of [[-1,y,w,o],[1,y,w,o],[1,Y,W,O],[-1,Y,W,O]]){
   const x=cs*s*wide-sn*off,z=sn*s*wide+cs*off;p.push(x,h,z);
   n.push(x*.55,1,z*.55);uv.push((s*.5+.5)*.121+.002,.752+.246*(h===Y?1:0));
   const m=h===Y?1:shade;c.push(m,m,m);
  }
  index.push(k,k+1,k+2,k,k+2,k+3);
 }
 return shape(p,n,uv,c,index);
}
function shape(p,n,uv,c,index){
 const g=new T.BufferGeometry();
 for(const [name,data,size] of [['position',p,3],['normal',n,3],['uv',uv,2],['color',c,3]])g.setAttribute(name,new T.Float32BufferAttribute(data,size));
 g.setIndex(index);g.normalizeNormals();return g;
}
/** A bush one metre high and in radius: a few stems of their own height, each with sprays growing outwards, dark inside. */
function crown(n,upright,seed){
 const p=[],nn=[],uv=[],c=[],index=[],R=dice(seed);R();
 const out=new T.Vector3(),across=new T.Vector3(),up=new T.Vector3(),v=new T.Vector3(),few=n<21;
 const stems=Array.from({length:5},(_,i)=>{const a=i*2.51+R(),d=i?.36+.16*R():.08;return [Math.cos(a)*d,Math.sin(a)*d,i?.55+.33*R():1]});
 for(let i=0;i<n;i++){
  const [X,Z,tall]=stems[i%5],t=(Math.floor(i/5)+.5)/Math.ceil(n/5),a=i*2.4+R()*.9,flat=Math.sqrt(1-(t*.92)**2);
  const size=(few?.92:.62)*(.8+.45*R())*(.8+.25*tall);
  out.set(X*1.1+Math.cos(a)*flat*.8,.12+t*.9+upright*.3,Z*1.1+Math.sin(a)*flat*.8).normalize();
  up.copy(out);up.y+=.35;up.normalize();
  across.set(-out.z,(R()-.5)*.7,out.x).addScaledVector(out,(R()-.5)*1.2);
  across.addScaledVector(up,-across.dot(up)).normalize();
  // Each spray hangs a little over at its end.
  const x=X+out.x*.10,z=Z+out.z*.10,y=Math.max(0,tall*(.10+.86*t)-size*up.y*.62),k=p.length/3,own=.8+.4*R(),flip=R()<.5;
  for(const [s,q] of [[-1,0],[1,0],[1,1],[-1,1]]){
   v.set(x,y,z).addScaledVector(across,s*size*(few?.46:.38)).addScaledVector(up,q*size);
   v.y=Math.max(-.02,v.y-q*size*.06);p.push(v.x,v.y,v.z);
   nn.push(v.x,.35+v.y*.9,v.z);uv.push(((flip?-s:s)*.5+.5)*.121+.002,.752+.246*q);
   const m=own*(.42+.88*Math.min(1,Math.hypot(v.x,v.z)*.5+Math.max(0,v.y)*.62));c.push(m,m,m);
  }
  index.push(k,k+1,k+2,k,k+2,k+3);
 }
 return shape(p,nn,uv,c,index);
}

/** The colour of an instance carries its tile, its brightness and its warmth. */
function plantMaterial(time){
 const material=new T.MeshLambertMaterial({map:plantAtlas(),vertexColors:true,side:T.DoubleSide,alphaTest:.40});
 material.defines={NO_SNOW:1};
 material.onBeforeCompile=shader=>{
  shader.uniforms.time=time;
  shader.vertexShader='uniform float time;\n'+shader.vertexShader
   .replace('#include <uv_vertex>',`#include <uv_vertex>
    float kind=0.;
    #ifdef USE_INSTANCING_COLOR
    kind=floor(instanceColor.r+.5);
    vMapUv+=vec2(mod(kind,8.)*.125,-floor(kind/8.)*.25);
    #endif`)
   .replace('#include <color_vertex>',`#include <color_vertex>
    #ifdef USE_INSTANCING_COLOR
    vColor.rgb=color*instanceColor.g*vec3(1.+instanceColor.b,1.,1.-instanceColor.b);
    #endif`)
   .replace('#include <begin_vertex>',`#include <begin_vertex>
    #ifdef USE_INSTANCING
    {
     vec2 from=instanceMatrix[3].xz;
     float high=max(0.,position.y)*length(instanceMatrix[1].xyz),bush=step(${BUSH-.5},kind);
     // Weeds come up out of the ground at the end of their reach instead of appearing.
     if(bush<.5)transformed*=1.-smoothstep(${(REACH*.74).toFixed(1)},${(REACH*.97).toFixed(1)},distance(cameraPosition.xz,from));
     // The gusts of the trees, a fast nod of each plant and, in a bush, of each spray.
     float gust=.55+.45*sin(time*.37-dot(from,vec2(.031,.022))),own=dot(from,vec2(.9,1.3));
     float nod=sin(time*mix(2.3,1.5,bush)+own+bush*dot(position,vec3(3.,1.7,-2.6)));
     vec2 lean=vec2(.8,.6)*high*gust*mix((.05+.10*nod)*min(1.,high),.006+.016*nod,bush);
     transformed.x+=dot(lean,instanceMatrix[0].xz)/dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz);
     transformed.z+=dot(lean,instanceMatrix[2].xz)/dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz);
    }
    #endif`);
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
    vec4 leaves=texture2D(map,vMapUv,-.7);
    diffuseColor.rgb*=min(vec3(1.),leaves.rgb/max(leaves.a,.08));
    // Thin stems must not dissolve in the distance.
    diffuseColor.a*=leaves.a*(1.+.022*vViewPosition.z);`)
   .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);');
 };
 return material;
}

// 0 beside a house, where people mow, to 1 far from all of them.
function wilderness(town){
 const cells=new Set(),key=(i,j)=>i*4096+j;
 for(const {box:[a,b,c,d]} of town.buildings)for(let i=Math.floor(a/HOUSE);i<=Math.floor(c/HOUSE);i++)for(let j=Math.floor(b/HOUSE);j<=Math.floor(d/HOUSE);j++)cells.add(key(i,j));
 return (x,z)=>{
  const i=Math.floor(x/HOUSE),j=Math.floor(z/HOUSE);let d=5;
  for(let a=-4;a<=4;a++)for(let b=-4;b<=4;b++)if(cells.has(key(i+a,j+b)))d=Math.min(d,Math.hypot(a,b));
  return Math.min(1,Math.max(0,(d-1.5)/3));
 };
}

// ---- Bushes ----

const kindsOfBush=winter?{cerini:'kaili zari',piladzis:'kaili zari',pluskoks:'kaili zari',mezroze:'kaili zari',grimonis:'sarkani zari'}:null;
/** [height from, to, radius as a share of the height, upright, brightness, warmth] */
const bushes={cerini:[1.9,3.1,.50,1,1.0,0],piladzis:[2.4,3.7,.40,1,1.12,.03],pluskoks:[1.7,2.9,.56,0,1.12,.02],grimonis:[1.3,2.1,.62,0,1.12,.0],mezroze:[1.0,1.6,.70,0,1.05,0]};
/** Where a driver has to see who is coming: every junction with the metres to keep open. */
function sights(town){
 const nodes=new Map(),grid=near(32);
 for(const r of town.roads){
  if(r.w<3||r.k==='raceway')continue;
  r.p.forEach((p,i)=>{
   const k=p[0].toFixed(1)+','+p[1].toFixed(1),n=nodes.get(k)||{p,arms:0,lane:0};
   n.arms+=i&&i<r.p.length-1?2:1;if(r.w<4.5)n.lane=1;nodes.set(k,n);
  });
 }
 for(const {p,arms,lane} of nodes.values())if(arms>2)grid.add(p,p,26,{p,d:lane?15:26});
 for(const {bend,node} of town.corners||[])if(bend)grid.add(node,node,20,{p:node,d:20});
 return (x,z,r)=>!grid.at(x,z).some(({p,d})=>Math.hypot(p[0]-x,p[1]-z)<d+r);
}
/** Whether a point is in a zone of these kinds on the map. */
function zone(town,...names){
 const list=town.zones.filter(([k])=>names.includes(k)).map(([,p])=>({p,box:aabb(p)}));
 return (x,z)=>list.some(({p,box:[a,b,c,d]})=>x>a&&x<c&&z>b&&z<d&&inside(x,z,p));
}
/** Clusters of one kind along ditches, railways and fences, behind sheds and between plots. */
function plantBushes(town,put){
 const open=sights(town),yard=zone(town,...KEPT,'industrial'),R=dice(77031);R();
 const quiet=r=>r.w>=2.4;
 function plant(x,z,name,size=1){
  const [low,high,share,up,bright,warm]=bushes[name],h=(low+(high-low)*R())*size,yaw=R()*6.283,tone=.88+.24*R(),r=h*share*(.9+.25*R());
  if(!open(x,z,r)||!free(x,z,r+.15))return false;
  const q=closest(x,z,false,quiet),gap=q.s?q.d-q.s.r.w/2-r:9;
  if(yard(x,z)||gap<1.7||gap<4.5&&h>2.2)return false;
  claim(x,z,r*.9);
  put({x,z,yaw,r,h,up,kind:tile[kindsOfBush?.[name]||name],tone:bright*tone,warm});return true;
 }
 // A thicket grows along a line, never in step.
 function thicket(x,z,dx,dz,n,name){
  let done=0;
  for(let i=0;i<n;i++){const d=(i-(n-1)/2)*(1.5+R()*1.1),s=(R()-.5)*1.7;done+=plant(x+dx*d-dz*s,z+dz*d+dx*s,R()<.86?name:'mezroze',.8+.3*R())}
  return done;
 }
 const choose=list=>list[Math.floor(R()*list.length)];
 function along(p,off,every,chance,names,most){
  for(let i=1;i<p.length;i++){
   const [a,b]=p[i-1],[c,d]=p[i],len=Math.hypot(c-a,d-b);if(len<.5)continue;
   const dx=(c-a)/len,dz=(d-b)/len;
   for(let m=every*R();m<len;m+=every*(.6+.8*R())){
    const side=R()<.5?-1:1,o=side*(off[0]+(off[1]-off[0])*R()),pick=R(),n=1+Math.floor(R()*R()*most+.4);
    const x=a+dx*m-dz*o,z=b+dz*m+dx*o;
    // Long stretches stay open.
    if(R()<chance&&cloud(x,z,60)>.42)thicket(x,z,dx,dz,n,names[Math.floor(pick*names.length)]);
   }
  }
 }
 for(const [p,w] of town.streams)if(w)along(p,[w/2+2.4,w/2+5],15,.75,['grimonis','pluskoks','grimonis','piladzis'],6);
  else along(p,[3.2,6.5],13,.75,['mezroze','piladzis','pluskoks','grimonis'],6);
 for(const p of town.fences)along(p,[1.3,1.9],14,.7,['cerini','pluskoks','cerini'],3);
 for(const [,p] of town.streetYards.fences)along(p,[1.4,2],11,.7,['cerini','grimonis','mezroze'],2);
 for(const r of town.roads)if(!r.circle&&!r.bridge){
  if(r.k==='track'||r.k==='path')along(r.p,[r.w/2+2.4,r.w/2+6],24,.55,['mezroze','grimonis','pluskoks','piladzis'],5);
  else if(['unclassified','secondary','primary'].includes(r.k))along(r.p,[r.w/2+4.6,r.w/2+10],27,.5,['mezroze','piladzis','grimonis','pluskoks'],5);
 }
 // Elder and lilac at the back corners of sheds and houses.
 for(const b of town.buildings){
  if(b.name||b.shop||R()>(b.shed?.42:.34))continue;
  const back=b.p.map(p=>{const q=closest(...p,false,quiet);return {p,d:q.s?q.d:99}}).sort((a,b)=>b.d-a.d)[0];
  const dx=back.p[0]-b.x,dz=back.p[1]-b.z,len=Math.hypot(dx,dz)||1,o=1.5+R()*.8;
  if(back.d>12)thicket(back.p[0]+dx/len*o,back.p[1]+dz/len*o,-dz/len,dx/len,1+Math.floor(R()*3),b.shed?choose(['pluskoks','pluskoks','cerini']):choose(['cerini','cerini','grimonis']));
 }
 // On the line between two neighbours.
 const homes=town.buildings.filter(b=>b.address&&!b.shed&&!b.shop),grid=near(48);
 for(const b of homes)grid.add([b.x,b.z],[b.x,b.z],2,b);
 for(const b of homes)for(const o of grid.at(b.x,b.z)){
  const dx=o.x-b.x,dz=o.z-b.z,len=Math.hypot(dx,dz);
  if(o.i<=b.i||len<20||len>46||R()<.55)continue;
  const s=(R()-.5)*24;thicket((b.x+o.x)/2-dz/len*s,(b.z+o.z)/2+dx/len*s,-dz/len,dx/len,2+Math.floor(R()*3),choose(['cerini','grimonis','cerini','mezroze','piladzis']));
 }
}

// ---- Weeds, flowers and leaves ----

/** Height from and to in metres, width as a share of the height, brightness. */
const weeds={pienene:[.20,.34,1.35,1.05],celmallapa:[.18,.32,1.25,1],abolins:[.17,.28,1.6,1],dadzis:[.7,1.35,1.05,1],natre:[.6,1.15,.85,1],burkskis:[.6,1.1,.95,1],
 biskresins:[.6,1.0,.8,1],usne:[.6,1.15,.75,1],'gara zale':[.45,.95,.95,1],skarene:[.5,.95,1,1],margrietina:[.35,.6,1.05,1],cigorins:[.5,.9,.95,1],ugunspuke:[.8,1.4,.75,1],
 skabene:[.55,.95,.75,1],vibotne:[.7,1.2,.8,1],pelaskis:[.35,.6,1,1],'sausa zale':[.35,.8,1,1],'sausi cemuri':[.6,1.1,.9,1]};
const low=['pienene','celmallapa','abolins','pienene','celmallapa'];
// Plants that like the same ground stand together, always in grass.
const company=winter?[['sausa zale','sausi cemuri'],['sausi cemuri','sausa zale']]:[
 ['biskresins','pelaskis','vibotne'],['cigorins','margrietina','pelaskis'],['burkskis','natre','dadzis'],['usne','skabene','margrietina'],
 ['margrietina','abolins','pelaskis'],['ugunspuke','vibotne','biskresins'],['skabene','pelaskis','cigorins']];
const grasses=winter?['sausa zale']:['gara zale','skarene','gara zale'];
const damp=winter?company[0]:['natre','burkskis','ugunspuke'],nook=winter?company[1]:['natre','dadzis','burkskis'];

function meadow(scene,town,material){
 const open=wilderness(town),yard=zone(town,'industrial'),kept=zone(town,...KEPT),ground=roadHeight(),pieces=new Map(),trees=new Map(),cells=new Map(),queue=[];
 const key=(x,z)=>Math.floor(x/CELL)*4096+Math.floor(z/CELL),into=(map,x,z,item)=>{const k=key(x,z);let l=map.get(k);if(!l)map.set(k,l=[]);l.push(item)};
 let serial=0;
 // Lines that weeds follow, cut into short pieces: what the plants keep from its middle, and how it is overgrown.
 function line(p,off,kind){
  for(let i=1;i<p.length;i++){
   const [a,b]=p[i-1],[c,d]=p[i],len=Math.hypot(c-a,d-b),n=Math.ceil(len/7);if(len<.3)continue;
   for(let k=0;k<n;k++){const x=a+(c-a)*k/n,z=b+(d-b)*k/n;into(pieces,x,z,{x,z,dx:(c-a)/len,dz:(d-b)/len,len:len/n,off,kind,seed:++serial*7919})}
  }
 }
 for(const r of town.roads)if(!r.circle&&!r.bridge&&r.k!=='raceway'&&(r.w>=2.4||r.k==='path'))line(r.p,r.w/2+.95,r.w>=4.5?'road':'lane');
 for(const [p,w] of town.streams)line(p,(w||2.3)/2+1.3,w?'water':'rail');
 for(const p of town.fences)line(p,.32,'fence');
 for(const [,p] of town.streetYards.fences)line(p,.32,'fence');
 for(const b of town.buildings)if(b.shed)line([...b.p,b.p[0]],.45,'fence');
 if(!winter)for(const o of trunks)if(o.tree&&o.tree.type%8<6||o.tree?.type>=12)into(trees,o.x,o.z,o);

 const pose=new T.Object3D();pose.rotation.order='YXZ';
 // A generator, so that one tile can be spread over several frames.
 function* grow(id){
  const weed=[],leaves=[],cell={weed:null,leaves:null};
  const add=(list,x,y,z,yaw,w,h,kind,tone,warm,flat)=>{
   pose.position.set(x,y,z);pose.rotation.set(0,yaw,0);
   if(flat){
    const e=.5,gx=(ground(x+e,z)-ground(x-e,z)),gz=(ground(x,z+e)-ground(x,z-e)),c=Math.cos(yaw),s=Math.sin(yaw);
    pose.rotation.set(-Math.atan(gx*s+gz*c),yaw,Math.atan(gx*c-gz*s));
   }
   pose.scale.set(w,h,w);pose.updateMatrix();list.push([pose.matrix.clone().elements,kind,tone,warm]);
  };
  function sow(x,z,name,R,size=1){
   const [a,b,wide,bright]=weeds[name],h=(a+(b-a)*R())*size,w=h*wide*(.85+.3*R()),yaw=R()*6.283,tone=bright*(.86+.28*R()),warm=.03+(R()-.4)*.14;
   if(free(x,z,Math.min(.3,w*.32),'path'===name?'':'fence hedge'))add(weed,x,ground(x,z)-.03,z,yaw,w,h,tile[name],tone,warm,false);
  }
  for(const p of pieces.get(id)||[]){
   const R=dice(p.seed);R();const lawn=kept(p.x,p.z),w=lawn?0:open(p.x,p.z),{kind}=p,tight=kind==='fence';
   for(const side of [-1,1])for(let m=R()*.5;m<p.len;m+=(tight?.45:.42-.16*w)*(.6+.8*R())){
    const a=R(),b=R(),c=R(),e=R(),X=p.x+p.dx*m,Z=p.z+p.dz*m;
    // A strip along the edge, and far from the houses a meadow behind it.
    const o=p.off+(tight?a*.45:a*a*(1.5+7*w)),x=X-p.dz*o*side,z=Z+p.dx*o*side;
    // Overgrown stretches, the company that grows in them, and drifts of one kind.
    const patch=.6*cloud(x,z,9)+.4*cloud(x+50,z-70,2.6),group=cloud(x-300,z+90,38),drift=cloud(x+700,z+20,5);
    const set=tight?nook:kind==='water'?damp:company[Math.floor(Math.min(.999,Math.max(0,(group-.15)/.7))*company.length)];
    const flower=set[Math.floor(Math.min(.999,Math.max(0,(drift-.2)/.6+(c-.5)*.35))*set.length)],grass=grasses[Math.floor(c*grasses.length)];
    // Old factory yards are drawn as worn paving. A little comes up between the stones.
    if(yard(x,z)){if(!winter&&b<.10)sow(x,z,low[Math.floor(c*3)],R,.8);continue}
    if(kind==='road'||kind==='lane'){
     const edge=o-p.off<.9;
     if((edge||w<.4)&&!winter&&b<(edge?.24:.10)*(patch>.4?1:.4)+.10*w){sow(x,z,low[Math.floor(c*low.length)],R);continue}
     // On a mown street lawn only the forgotten corners grow tall.
     if(lawn||patch<.585-.265*w||winter&&b>.42)continue;
     // Mown now and then by the houses, never out of town.
     sow(x,z,e<.42+.5*cloud(x,z,4)*w?grass:flower,R,(edge?.62:.75)+.28*w+.1*e);
     // Few plants come up alone.
     if(c<.55){const q=a*40;sow(x+Math.cos(q)*.42,z+Math.sin(q)*.42,c<.2?grass:flower,R,.7+.3*w);if(c<.25)sow(x-Math.sin(q)*.5,z+Math.cos(q)*.5,flower,R,.6+.3*w)}
    }else if(patch>(tight?.46:.36)&&b<.8)sow(x,z,e<.4?grass:flower,R,tight?.55+.35*e:.85);
   }
   yield;
  }
  for(const o of trees.get(id)||[]){
   const {tree}=o,R=dice(Math.round(o.x*911+o.z*353));R();
   const m=tree.matrix.elements,crown=Math.min(5,Math.hypot(m[0],m[2])*.42),birch=tree.type===4||tree.type===5||tree.type===14;
   // Not under every tree, and most of them to one side, where the wind left them.
   if(R()<.66){
    const n=1+Math.floor(R()*3.6);
    for(let i=0;i<n;i++){
     const a=R()*6.283,d=.5+crown*.75*Math.sqrt(R()),s=1.1+1.5*R(),x=o.x+Math.cos(a)*d+.8,z=o.z+Math.sin(a)*d*.8+.5,yaw=R()*6.283,tone=.75+.4*R();
     if(free(x,z,s*.47,'fence hedge claim'))add(leaves,x,ground(x,z)+.045,z,yaw,s,1,tile[birch?'berza lapas':'lielas lapas'],tone,0,true);
    }
   }
   if(R()<.22){const a=R()*6.283,d=o.radius+.22;sow(o.x+Math.cos(a)*d,o.z+Math.sin(a)*d,['gara zale','burkskis','natre','gara zale'][Math.floor(R()*4)],R,.6)}
   yield;
  }
  for(const [name,list] of [['weed',weed],['leaves',leaves]]){
   // Shuffled by brightness, which is random, so that the first half is an even thinning.
   if(name==='weed')list.sort((a,b)=>a[3]-b[3]);
   const matrix=new Float32Array(list.length*16),color=new Float32Array(list.length*3);
   list.forEach(([m,kind,tone,warm],i)=>{matrix.set(m,i*16);color.set([kind,tone,warm],i*3)});
   cell[name]={matrix,color,n:list.length};
  }
  cells.set(id,cell);
 }

 const flat=shape([-.5,0,-.5,.5,0,-.5,.5,0,.5,-.5,0,.5],[0,1,0,0,1,0,0,1,0,0,1,0],[.002,.998,.123,.998,.123,.752,.002,.752],Array(12).fill(1),[0,2,1,0,3,2]);
 const third=Math.PI/3,layer=(name,geometry,most)=>{
  const mesh=new T.InstancedMesh(geometry,material,most);
  mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(most*3),3);
  for(const a of [mesh.instanceMatrix,mesh.instanceColor])a.setUsage(T.DynamicDrawUsage);
  mesh.name='Priekule · '+name;mesh.receiveShadow=true;mesh.matrixAutoUpdate=false;mesh.count=0;scene.add(mesh);
  return {mesh,most,n:0};
 };
 const close=layer('nezāles',cards([[0,.42,.52,-.10,-.20],[third,.42,.52,-.10,-.22],[third*2,.42,.52,-.10,-.18]],.66),pick(1,1400,3200));
 const distant=layer('nezāles tālumā',cards([[.3,.5,.55,0,0],[1.9,.5,.55,0,0]],.70),pick(1,1200,3600)),fallen=layer('nobirušas lapas',flat,pick(1,300,900));
 if(!pieces.size)return ()=>{};
 function pour(l,part,share=1){
  const n=Math.min(Math.ceil(part.n*share),l.most-l.n);if(n<=0)return;
  l.mesh.instanceMatrix.array.set(part.matrix.subarray(0,n*16),l.n*16);l.mesh.instanceColor.array.set(part.color.subarray(0,n*3),l.n*3);l.n+=n;
 }
 const gap=(id,x,z)=>{const i=Math.floor(id/4096+.5),j=id-i*4096;return Math.hypot(Math.max(0,i*CELL-x,x-(i+1)*CELL),Math.max(0,j*CELL-z,z-(j+1)*CELL))};
 let X=Infinity,Z=Infinity,work=null,fresh=false;
 const around=[];
 return (x,z)=>{
  const jump=Math.hypot(x-X,z-Z);
  if(jump>6){
   X=x;Z=z;fresh=true;around.length=0;queue.length=0;
   for(let i=Math.floor((x-REACH)/CELL);i<=Math.floor((x+REACH)/CELL);i++)for(let j=Math.floor((z-REACH)/CELL);j<=Math.floor((z+REACH)/CELL);j++){
    const id=i*4096+j,d=gap(id,x,z);if(d>=REACH)continue;
    around.push([d,id]);if(!cells.has(id)&&id!==work?.id)queue.push([d,id]);
   }
   around.sort((a,b)=>a[0]-b[0]);queue.sort((a,b)=>b[0]-a[0]);
   if(cells.size>900)for(const id of cells.keys())if(gap(id,x,z)>400)cells.delete(id);
  }
  // Under a millisecond a frame. A new place is filled at once.
  if(queue.length||work){
   const until=performance.now()+(jump>60?1e4:.6);
   do{
    if(!work){if(!queue.length)break;const id=queue.pop()[1];work={id,step:grow(id)}}
    if(work.step.next().done){work=null;fresh=true}
   }while(performance.now()<until);
  }
  if(!fresh)return;
  fresh=false;for(const l of [close,distant,fallen])l.n=0;
  for(const [d,id] of around){
   const cell=cells.get(id);if(!cell)continue;
   pour(d<NEAR?close:distant,cell.weed,medium?.5:d>NEAR*1.6?.6:d>NEAR?.8:1);
   if(d<REACH*.72)pour(fallen,cell.leaves);
  }
  for(const {mesh,n} of [close,distant,fallen]){
   mesh.count=n;mesh.visible=n>0;if(!n)continue;
   fit(mesh,1);
   for(const a of [mesh.instanceMatrix,mesh.instanceColor]){a.clearUpdateRanges();a.addUpdateRange(0,n*a.itemSize);a.needsUpdate=true}
  }
 };
}

export function greenery(scene,town){
 const time={value:0},material=plantMaterial(time),tone=new T.Color(),reach=pick(80,130,190);
 const far=[crown(20,0,41),crown(20,.6,42)],kinds=['zemie krūmi','augstie krūmi'].map((name,i)=>instances(scene,{name,near:light?far[i]:crown(pick(20,50,80),i*.6,41+i),far:light?null:far[i],material,lod:pick(80,30,45),reach,shadow:pick(0,30,45)}));
 plantBushes(town,({x,z,yaw,r,h,up,kind,tone:t,warm})=>kinds[up].put({x,z,y:H(x,z)-.05,yaw,scale:r,sy:h,color:tone.setRGB(kind,t,warm),
  // As wide as its leaves are thick; the tips of the sprays brush past.
  solid:{kind:'hedge',radius:r*.78,height:h}}));
 const soft=light?()=>{}:meadow(scene,town,material);
 return (x,z)=>{
  if(!calm)time.value=performance.now()/1000%6283;
  for(const k of kinds)k.update(x,z);
  soft(x,z);
 };
}
