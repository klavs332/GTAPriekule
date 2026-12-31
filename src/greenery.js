// Weeds, wild flowers, bushes and fallen leaves beyond the blades of grass.js. All of it is one
// material with one picture. Bushes can be driven into, so they stand in the town from the start.
// The rest is soft: it comes up tile by tile where the car goes and costs nothing while loading.
import * as T from 'three';
import {H,roadHeight} from './height.js';
import {closest,inside,aabb,trunks} from './town.js';
import {free,claim,patch,dice} from './clear.js';
import {soilAt} from './soil.js';
import {near,cornerAt} from './corners.js';
import {fit} from './in-view.js';
import {island} from './roundabout.js';
import {lotAt} from './places.js';
import {instances} from './instances.js';
import {plantAtlas,tile,BUSH,GARDEN,ROWS,U0,V0,DU,DV} from './plant-atlas.js';
import {bedRuns} from './verges.js';
import {festive} from './season.js';
import {part} from './device.js';
const bush=part('krumi'),wilds=part('nezales'),{pick}=bush;
const light=bush.light&&wilds.light; // both share one material, so it is the simple one only when neither wants more
import {gusts,windTime,windUniforms,blow} from './wind.js';

const KEPT=['pitch','stadium','cemetery','park','grass'],CELL=24,REACH=wilds.pick(0,46,82,112),NEAR=wilds.pick(0,22,36,44),HOUSE=16,FLOWERS=wilds.pick(0,45,70,115);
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
   n.push(x*.55,1,z*.55);uv.push((s*.5+.5)*DU+U0,V0+DV*(h===Y?1:0));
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
/** A garden plant one metre high: cards through its middle that lean apart, so that no two show the same outline. */
const clump=n=>cards(Array.from({length:n},(_,i)=>[i*2.05+.3,.46,.54,(i%3-1)*.12,(i%3-1)*.30+(i%2?-.08:.08),0,1-.09*(i%4)]),.62);
/** The same ten stems at every distance. The middle ones stand up, the outer ones arch out and
 * carry the lowest sprays. The two forms share a metre of height and a metre of radius. */
function crown(n,upright,seed){
 const p=[],nn=[],uv=[],c=[],index=[],R=dice(seed),few=n===20;
 const stems=[];
 for(let i=0;i<10;i++){
  const a=i*2.39996+R()*.38,d=i<3?.06+.17*R():.41+.22*R(),y=.64+.13*R()-d*(.45-.18*upright);
  const x=Math.cos(a),z=Math.sin(a),s=(R()-.5)*.24;
  // Old wood forks close to the soil. New shoots enter the ground separately.
  const leader=i<4||i===7,foot=leader?new T.Vector3(x*.08,-.045,z*.08):stems[i%3].at(.12+.18*hash(i,seed));
  const bow=.75*(hash(seed+14,i)-.35),steps=leader?4:3;
  const points=Array.from({length:steps+1},(_,j)=>{
   const t=j/steps,k=t*(1-t),r=(.09+d)*t*(1+bow*(1-t)),turn=s*k*4+.064*Math.sin(t*7+a)*k*4;
   return new T.Vector3((1-t)*foot.x+x*r-z*turn,foot.y+(y-foot.y)*t*(1+.34*k),(1-t)*foot.z+z*r+x*turn);
  });
  const at=t=>{
   const j=Math.min(steps-1,Math.floor(t*steps));
   return points[j].clone().lerp(points[j+1],t*steps-j);
  };
  stems.push({a,at,d,points});
 }
 // Draw tapered stems and start every fork exactly on its parent's centre line.
 if(!few)for(const {points} of stems){
  const r=.008+.015*R();
  points.forEach((v,i)=>{
   const t=i/(points.length-1),k=p.length/3,m=.53+.22*t;
   for(let j=0;j<3;j++){
    const a=2.0944*j,x=Math.cos(a),z=Math.sin(a),w=r*(1-.82*t)*(i?1:1.28);
    p.push(v.x+x*w,v.y,v.z+z*w);nn.push(x,.12,z);c.push(m,m,m);
    uv.push(1+U0+j*.5*DU,V0+t*DV);
    if(i){const a=k+j,b=k+(j+1)%3;index.push(a-3,a,b,b,b-3,a-3)}
   }
  });
 }
 const up=new T.Vector3(),across=new T.Vector3(),face=new T.Vector3(),v=new T.Vector3();
 const fitRadius=v=>{
  const r=Math.max(1,Math.hypot(v.x,v.z));v.x/=r;v.z/=r;
 };
 function foliage(q,side,flip,flowers,lum,warm,normal){
  fitRadius(v);
  p.push(v.x,v.y,v.z);
  nn.push(v.x+.24*normal.x,.12+v.y*.84+.30*normal.y,v.z+.24*normal.z);
  uv.push((flowers?1:-1)*(U0+(.5+.5*side*flip)*DU),V0+DV*q);
  const open=Math.min(1,.53*Math.hypot(v.x,v.z)+.68*v.y+.22*q);
  const m=lum*(.39+1.04*open*open),hue=warm+.28*(open-.64);
  c.push(m*(1+hue),m,m*(1-.56*hue));
 }
 const connect=k=>index.push(k-2,k-1,k+1,k+1,k,k-2);
 if(few){
  // Two overlapping sprays replace each stem. The first reaches the soil.
  for(let i=0;i<n;i++){
   const {a,at,d}=stems[i%10],row=Math.floor(i/10),t=.25+.75*(row+.2+.8*R())/2;
   const base=at(row*.47),turn=a+(R()-.5)*(d<.3?6.28:3.4),rise=.43+upright*.28+1.48*t**3+.46*R()-.77*d;
   up.set(Math.cos(turn),rise,Math.sin(turn)).normalize();
   across.set(-Math.sin(turn),0,Math.cos(turn)).applyAxisAngle(up,(R()-.5)*(2.8-upright));
   face.crossVectors(up,across);if(face.y<0)face.negate();
   const length=.78*(.78+.46*R()),width=length*(.40+.22*R()+upright*.16),flip=R()<.5?-1:1;
   const lum=.83+.30*R(),warm=(R()-.45)*.26,twist=(R()-.5)*.32,flowers=R()<.42&&t>.54;
   for(const q of [0,1])for(const side of [-1,1]){
    const r=q*(row?.51:.22+.84*d),w=side*width*(row?1.38:1.44);
    v.set(base.x+Math.cos(turn)*r-Math.sin(turn)*w,row?base.y:-.045,base.z+Math.sin(turn)*r+Math.cos(turn)*w);
    if(q)v.y=(row?1.16:.76)-d*(.52-.30*upright)+.33*(length-.78)+twist*side*.48;
    fitRadius(v);
    const tuck=1-.36*T.MathUtils.smoothstep(v.y,.53,1.14);
    v.x*=tuck;v.z*=tuck;
    if(v.y>.73)v.y=.73+.30*Math.tanh((v.y-.73)/.30);
    foliage(q,side,flip,flowers,lum,warm,face);
   }
   connect(p.length/3-2);
  }
  return shape(p,nn,uv,c,index);
 }
 // The bud at the tip of a side branch usually grows two smaller shoots on either side.
 // Work in units of the radius; the tall species are stretched vertically when planted.
 const scale=.64-upright*.30,centres=[],firstLeaf=p.length;
 // The forks sit exactly on the bent leaf surface, including where the crown was clipped to its radius.
 const centre=k=>new T.Vector3().fromArray(p,k*3).lerp(v.fromArray(p,(k+1)*3),.5);
 function shoot(base,turn,rise,length,roll,arch,lum,warm,flowers){
  up.set(Math.cos(turn),rise,Math.sin(turn)).normalize();
  across.set(-Math.sin(turn),0,Math.cos(turn)).applyAxisAngle(up,roll);
  face.crossVectors(up,across);if(face.y<0)face.negate();
  const width=length*(.43+.19*R()),flip=R()<.5?-1:1,twist=(R()-.5)*.58;
  for(const q of arch?[0,.5,1]:[0,1]){
   const k=p.length/3;
   for(const side of [-1,1]){
    v.copy(base).addScaledVector(up,q*length).addScaledVector(across,width*side).addScaledVector(face,twist*side*q*width);
    // Even low, tilted leaves must stay joined to their stem at the root.
    const lift=(v.y-base.y+arch*q*(1-q)*4)*scale;
    v.y=q?Math.max(-.014,base.y+lift):base.y+T.MathUtils.clamp(lift,-base.y-.014,base.y+.014);
    if(v.y>.87)v.y=.87+.16*Math.tanh((v.y-.87)/.16);
    foliage(q,side,flip,flowers,lum,warm,face);
   }
   if(q)connect(k);
  }
  if(!festive){
   const tip=centre(p.length/3-2);
   centres.push(arch?centre(p.length/3-4).lerp(tip,.21):base.clone().lerp(tip,.62));
  }
 }
 const many=n/stems.length,groups=Math.ceil(many/3);
 for(let i=0;i<stems.length;i++){
  const {a,at,d}=stems[i],own=.85+.25*R(),tint=(R()-.45)*.28;
  for(let j=0;j<groups;j++){
   const t=.18+.80*(j+.45+.54*R())/groups,turn=a+(j%2?1:-1)*(.18+.97*R())*(d<.3?2.45:1);
   const rise=.03+.15*upright+.77*R()+t*t*(1.74-1.41*d)-.57*d;
   const length=(.47+.18*R())*(1.24-.41*t),lum=own*(.83+.31*R()),warm=tint+.15*(R()-.5);
   const flowers=!festive&&t>.51&&R()<.58,base=at(t*(.60+.40*t));
   shoot(base,turn,rise,length,(R()-.5)*2.65,length*(.08+.20*R()),lum,warm,false);
   const tip=centre(p.length/3-2),knee=centre(p.length/3-4);
   for(let k=1;k<Math.min(3,many-3*j);k++){
    const side=k===1?-1:1,root=knee.clone().lerp(tip,.43*R());
    const slope=rise*.34+(R()-.5)*1.28+.50*t-.03;
    shoot(root,turn+side*(.66+.94*R()),slope,length*(.55+.24*R()),side*(.18+R()*1.42),0,
     lum*(.91+.26*R()),warm+.09*(R()-.5),flowers&&k===1);
   }
   if(flowers){
    const root=knee.clone().lerp(tip,.79);
    const high=Math.min(1.03-root.y,length*(.24+.12*R()));
    for(let k=0;k<2;k++){
     const a=turn+k*1.67+.40*(R()-.5),dx=Math.cos(a),dz=Math.sin(a);
     const w=length*(k?.12:.17),h=high*(k?.68:1),flip=R()<.5?-1:1;
     for(const q of [0,1])for(const side of [-1,1]){
      const reach=q*(k?.07:.13);
      v.set(root.x+dx*reach-dz*w*side,root.y+h*q,root.z+dz*reach+dx*w*side);
      fitRadius(v);p.push(v.x,v.y,v.z);
      nn.push(v.x+dx*.32-dz*side*.34,.40+.62*q,v.z+dz*.32+dx*side*.34);
      uv.push(.5+U0+(.5+.5*side*flip)*DU,V0+DV*q);
      const m=lum*(.68+.72*q)*(k?.91:1);
      c.push(m*(1+warm),m,m*(1-warm));
     }
     connect(p.length/3-2);
    }
   }
  }
 }
 // Small shoots between the forks break up the bare lower outline.
 if(many>=10)for(let i=0;i<stems.length;i++){
  const {a,at}=stems[i];
  shoot(at(.14+.24*R()),a+R()*1.64-.82,R()*.85+.12,.46+.15*R(),(R()-.5)*2.8,.064,.89,.04,false);
 }
 // Bake the shade between branches. The sky is mostly blocked just below a clump.
 // Push the normals out of the densest parts, into the gaps between neighbouring shoots.
 if(!festive)for(let i=firstLeaf;i<p.length;i+=3){
  let cover=0,x=0,z=0;
  for(const a of centres){
   const dx=a.x-p[i],dy=(a.y-p[i+1])/scale,dz=a.z-p[i+2];
   const w=1-(dx*dx+dz*dz+(dy-.14)**2)*4.3;
   if(w>0){cover+=w*w;x-=dx*w*w;z-=dz*w*w}
  }
  const sky=1/(1+cover*(14/n));
  const shade=.49+.67*sky;
  c[i]*=shade*(.92+.08*sky);c[i+1]*=shade;c[i+2]*=shade;
  nn[i]+=.65*x;nn[i+2]+=.65*z;
 }
 return shape(p,nn,uv,c,index);
}

// The shadow and colour passes share the same tile. Encode the kind of
// shoot in spare u ranges instead of another attribute or draw call.
const plantUV=`#include <uv_vertex>
 float kind=0.;
 #ifdef USE_INSTANCING_COLOR
 kind=floor(instanceColor.r+.5);
 float pic=kind;
 if(uv.x>1.){pic=${tile.miza}.;vMapUv.x-=1.;}
 else if(uv.x>.5){
  vMapUv.x-=.5;
  if(kind==${tile.cerini}.)pic=${tile['cerinu ziedi']}.;
  if(kind==${tile.jasmins}.)pic=${tile['jasminu ziedi']}.;
 }
 else if(uv.x<0.){
  vMapUv.x=-vMapUv.x;
  if(kind==${tile.cerini}.)pic=${tile['cerinu lapas']}.;
  if(kind>=${tile.jasmins}.&&kind<=${tile.hortenzija}.)pic=kind-${tile.jasmins-tile['jasminu lapas']}.;
 }
 vMapUv+=vec2(mod(pic,8.)*.125,-floor(pic/8.)*${(1/ROWS).toFixed(7)});
 #endif`;

// Each shrub turns a little as it grows, keeping its measured radius.
// The town shadow is cached for several metres, so it follows this rest
// shape. The live sprays sway to either side of it in the colour pass.
const plantPose=`#include <begin_vertex>
 ${light?'':`#ifdef USE_INSTANCING_COLOR
 if(kind>=${BUSH}.&&kind<${GARDEN}.){
  float lean=sin(dot(instanceMatrix[3].xz,vec2(.73,.41))),turn=.36*position.y*lean;
  transformed.y+=.32*lean*(position.x-.46*position.z)*position.y*(1.-position.y);
  float c=cos(turn),s=sin(turn);
  transformed.xz=mat2(c,s,-s,c)*transformed.xz;
 }
 #endif`}`;
function plantVertex(source){
 return source.replace('#include <uv_vertex>',plantUV).replace('#include <begin_vertex>',plantPose);
}
function plantDepth(){
 const m=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});
 m.onBeforeCompile=shader=>{shader.vertexShader=plantVertex(shader.vertexShader)};
 return m;
}

/** The colour of an instance carries its tile, its brightness and its warmth. */
function plantMaterial(time){
 const material=new T.MeshLambertMaterial({map:plantAtlas(),vertexColors:true,side:T.DoubleSide,alphaTest:.40});
 material.defines={NO_SNOW:1};
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,windUniforms,{time});
  const facing=light||festive?'':'varying float spray;\n';
  shader.vertexShader=facing+'uniform float time;\n'+gusts+plantVertex(shader.vertexShader)
   .replace('#include <color_vertex>',`#include <color_vertex>
    ${light||festive?'':`spray=step(${BUSH-.5},kind)*step(kind,${GARDEN-.5})*step(uv.x,1.);`}
    #ifdef USE_INSTANCING_COLOR
    vColor.rgb=color*instanceColor.g*vec3(1.+instanceColor.b,1.,1.-instanceColor.b);
    #endif`)
   .replace('#include <project_vertex>',`
    #ifdef USE_INSTANCING
    {
     vec2 from=instanceMatrix[3].xz;
     float high=max(0.,position.y)*length(instanceMatrix[1].xyz),garden=step(${GARDEN-.5},kind),bush=step(${BUSH-.5},kind)-garden;
     // Weeds come up out of the ground at the end of their reach instead of appearing.
     float end=mix(${REACH.toFixed(1)},${FLOWERS.toFixed(1)},garden);
     if(bush<.5)transformed*=1.-smoothstep(end*.74,end*.97,distance(cameraPosition.xz,from));
     // The gusts of the trees, a fast nod of each plant and, in a bush, of each spray.
     float gust=.2+1.1*gusts(from,time),own=dot(from,vec2(.9,1.3));
     float nod=sin(time*mix(2.3,1.5,bush)+own+bush*dot(position,vec3(3.,1.7,-2.6)));
     vec2 lean=vec2(.8,.6)*high*gust*mix((.05+.10*nod)*min(1.,high),.014*nod,bush);
     transformed.x+=dot(lean,instanceMatrix[0].xz)/dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz);
     transformed.z+=dot(lean,instanceMatrix[2].xz)/dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz);
    }
    #endif
    #include <project_vertex>`);
  shader.fragmentShader=facing+shader.fragmentShader.replace('#include <map_fragment>',`
    vec4 leaves=texture2D(map,vMapUv,-.7);
    diffuseColor.rgb*=min(vec3(1.),leaves.rgb/max(leaves.a,.08));
    // Thin stems must not dissolve in the distance.
    diffuseColor.a*=leaves.a*(1.+.022*vViewPosition.z);
    ${light||festive?'':`// A spray seen edge-on would be a hard line. Only thin the ones in the foreground.
    if(spray>.5){
     vec3 sheet=cross(dFdx(vViewPosition),dFdy(vViewPosition));
     float face=abs(dot(sheet,vViewPosition))*inversesqrt(max(1.e-14,dot(sheet,sheet)*dot(vViewPosition,vViewPosition)));
     diffuseColor.a*=mix(smoothstep(.12,.49,face),1.,smoothstep(8.,22.,vViewPosition.z));
    }`}`)
   .replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
    normal=normalize(vNormal);
    ${light||festive?'':`// Catch the light differently on each half of a leaf.
    if(spray>.5){
     vec3 sky=viewMatrix[1].xyz;
     float tilt=clamp((leaves.g-.15)*2.1,-.23,.42);
     float yaw=clamp((leaves.r-.61*leaves.g)*4.5,-.35,.35);
     normal=normalize(normal+sky*tilt+cross(normal,sky)*yaw);
    }`}`)
   // Thin leaves and petals glow against the sun.
   .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
    #if NUM_DIR_LIGHTS > 0
    {float against=max(0.,-dot(geometryViewDir,directionalLights[0].direction));reflectedLight.directDiffuse*=1.+vec3(.75,.85,.35)*against*against;}
    #endif`);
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

const kindsOfBush=festive?{cerini:'kaili zari',piladzis:'kaili zari',pluskoks:'kaili zari',mezroze:'kaili zari',grimonis:'sarkani zari'}:null;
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
 return (x,z,r)=>{const list=grid.at(x,z);for(let i=0;i<list.length;i++){const {p,d}=list[i];if(Math.hypot(p[0]-x,p[1]-z)<d+r)return false}return true};
}
/** Whether a point is in a zone of these kinds on the map. */
function zone(town,...names){
 const list=town.zones.filter(([k])=>names.includes(k)).map(([,p])=>({p,box:aabb(p)}));
 return (x,z)=>{for(let i=0;i<list.length;i++){const {p,box}=list[i];if(x>box[0]&&x<box[2]&&z>box[1]&&z<box[3]&&inside(x,z,p))return true}return false};
}
/** Clusters of one kind along ditches, railways and fences, behind sheds and between plots. */
function plantBushes(town,put){
 const open=sights(town),yard=zone(town,...KEPT,'industrial'),R=dice(77031);R();
 const quiet=r=>r.w>=2.4;
 function plant(x,z,name,size=1){
  const [low,high,share,up,bright,warm]=bushes[name],h=(low+(high-low)*R())*size,yaw=R()*6.283,tone=.88+.24*R(),r=h*share*(.9+.25*R());
  if(!open(x,z,r)||!free(x,z,r+.15)||soilAt(x,z)===0)return false;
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
const weeds={pienene:[.12,.21,1.25,1],celmallapa:[.13,.24,1.25,1],abolins:[.12,.20,1.6,1],dadzis:[.7,1.35,1.05,1],natre:[.6,1.15,.85,1],burkskis:[.6,1.1,.95,1],
 biskresins:[.6,1.0,.8,1],usne:[.6,1.15,.75,1],'gara zale':[.45,.95,.95,1],skarene:[.5,.95,1,1],margrietina:[.35,.6,1.05,1],cigorins:[.5,.9,.95,1],ugunspuke:[.8,1.4,.75,1],
 skabene:[.55,.95,.75,1],vibotne:[.7,1.2,.8,1],pelaskis:[.35,.6,1,1],'sausa zale':[.35,.8,1,1],'sausi cemuri':[.6,1.1,.9,1]};
const low=['pienene','celmallapa','abolins','pienene','celmallapa'];
// Plants that like the same ground stand together, always in grass.
const company=festive?[['sausa zale','sausi cemuri'],['sausi cemuri','sausa zale']]:[
 ['biskresins','pelaskis','vibotne'],['cigorins','margrietina','pelaskis'],['burkskis','natre','dadzis'],['usne','skabene','margrietina'],
 ['margrietina','abolins','pelaskis'],['ugunspuke','vibotne','biskresins'],['skabene','pelaskis','cigorins']];
const grasses=festive?['sausa zale']:['gara zale','skarene','gara zale','skarene','sausa zale'];
const damp=festive?company[0]:['natre','burkskis','sausa zale','ugunspuke','natre'],nook=festive?company[1]:['natre','dadzis','burkskis'];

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
 if(!festive)for(const o of trunks)if(o.tree&&o.tree.type%8<6||o.tree?.type>=12)into(trees,o.x,o.z,o);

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
   // Nothing breaks through asphalt or paving. Only the old factory yards are worn enough for that.
   if((soilAt(x,z)||yard(x,z))&&free(x,z,Math.min(.3,w*.32),'path'===name?'':'fence hedge'))add(weed,x,ground(x,z)-.03,z,yaw,w,h,tile[name],tone,warm,false);
  }
  for(const p of pieces.get(id)||[]){
   const R=dice(p.seed);R();const lawn=kept(p.x,p.z),w=lawn?0:open(p.x,p.z),{kind}=p,tight=kind==='fence';
   for(const side of [-1,1])for(let m=R()*.5;m<p.len;m+=(tight?.45:.42-.16*w)*(.6+.8*R())){
    const a=R(),b=R(),c=R(),e=R(),X=p.x+p.dx*m,Z=p.z+p.dz*m;
    // A strip along the edge, and far from the houses a meadow behind it.
    const o=p.off+(tight?a*.45:a*a*(1.5+7*w)),x=X-p.dz*o*side,z=Z+p.dx*o*side;
    // Overgrown stretches, the company that grows in them, and drifts of one kind.
    const patch=.6*cloud(x,z,9)+.4*cloud(x+50,z-70,2.6),group=cloud(x-300,z+90,38),drift=cloud(x+700,z+20,5);
    const set=tight?lawn?grasses:nook:kind==='water'?damp:company[Math.floor(Math.min(.999,Math.max(0,(group-.15)/.7))*company.length)];
    const flower=set[Math.floor(Math.min(.999,Math.max(0,(drift-.2)/.6+(c-.5)*.35))*set.length)],grass=grasses[Math.floor(c*grasses.length)];
    // Old factory yards are drawn as worn paving. A little comes up between the stones.
    if(yard(x,z)){if(!festive&&b<.10)sow(x,z,low[Math.floor(c*3)],R,.8);continue}
    if(kind==='road'||kind==='lane'){
     const edge=o-p.off<.9;
     if((edge||w<.4)&&!festive&&b<(edge?.24:.10)*(patch>.4?1:.4)+.10*w){
      // Rosettes come up in small families, never one alone.
      const name=low[Math.floor(c*low.length)];sow(x,z,name,R);
      for(let i=0,n=1+Math.floor(e*3.4);i<n;i++){const q=R()*6.283,l=.22+.5*R();sow(x+Math.cos(q)*l,z+Math.sin(q)*l,name,R,.7+.4*R())}
      continue;
     }
     // On a mown street lawn only the forgotten corners grow tall.
     // By the houses it is mown every other week: hardly anything but grass gets tall there.
     if(lawn||patch<.70-.38*w||festive&&b>.42)continue;
     const flowers=w<.3?e>.90:e>=.42+.5*cloud(x,z,4)*w;
     sow(x,z,flowers?flower:grass,R,(edge?.50:.60)+.45*w+.1*e);
     if(w<.3)continue;
     // Few plants come up alone.
     if(c<.55){const q=a*40;sow(x+Math.cos(q)*.42,z+Math.sin(q)*.42,c<.2?grass:flower,R,.7+.3*w);if(c<.25)sow(x-Math.sin(q)*.5,z+Math.cos(q)*.5,flower,R,.6+.3*w)}
    }else if(patch>(tight?.46:.36)&&b<.8)sow(x,z,e<.4?grass:flower,R,tight?.55+.35*e:.85);
   }
   yield;
  }
  for(const o of trees.get(id)||[]){
   const {tree}=o,R=dice(Math.round(o.x*911+o.z*353));R();
   const m=tree.matrix?.elements||tree.packed,at=tree.matrix?0:tree.at,crown=Math.min(5,Math.hypot(m[at],m[at+2])*.42),birch=tree.type===4||tree.type===5||tree.type===14;
   // A few single leaves and twigs under every tree, thinner outwards and most of them to one side, where
   // the wind left them. Each tile has two dozen leaves with grass between them, so no heap has an outline.
   if(R()<.85){
    const n=2+Math.floor(crown*(birch?.9:1.3)*(.5+R())),side=R()*6.283;
    for(let i=0;i<n;i++){
     const a=R()*6.283,d=.3+crown*1.25*Math.pow(R(),.8),s=.85+.5*R(),x=o.x+Math.cos(a)*d+Math.cos(side)*crown*.35,z=o.z+Math.sin(a)*d+Math.sin(side)*crown*.35,yaw=R()*6.283,tone=.7+.35*R();
     if(cloud(x,z,1.7)>.30&&free(x,z,s*.45,'fence hedge claim'))add(leaves,x,ground(x,z)+.028,z,yaw,s,1,tile[birch?'berza lapas':'lielas lapas'],tone,0,true);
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

 const flat=shape([-.5,0,-.5,.5,0,-.5,.5,0,.5,-.5,0,.5],[0,1,0,0,1,0,0,1,0,0,1,0],[U0,V0+DV,U0+DU,V0+DV,U0+DU,V0,U0,V0],Array(12).fill(1),[0,2,1,0,3,2]);
 const third=Math.PI/3,layer=(name,geometry,most)=>{
  const mesh=new T.InstancedMesh(geometry,material,most);
  mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(most*3),3);
  for(const a of [mesh.instanceMatrix,mesh.instanceColor])a.setUsage(T.DynamicDrawUsage);
  mesh.name='Priekule · '+name;mesh.receiveShadow=true;mesh.matrixAutoUpdate=false;mesh.count=0;scene.add(mesh);
  return {mesh,most,n:0};
 };
 const close=layer('nezāles',cards([[0,.42,.52,-.10,-.20],[third,.42,.52,-.10,-.22],[third*2,.42,.52,-.10,-.18]],.66),wilds.pick(1,1400,3200,5200));
 const distant=layer('nezāles tālumā',cards([[.3,.5,.55,0,0],[1.9,.5,.55,0,0]],.70),wilds.pick(1,1200,3600,8000)),fallen=layer('nobirušas lapas',flat,wilds.pick(1,300,900,1500));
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
   pour(d<NEAR?close:distant,cell.weed,wilds.medium?.5:d>NEAR*1.6?.6:d>NEAR?.8:1);
   if(d<REACH*.72)pour(fallen,cell.leaves);
  }
  for(const {mesh,n} of [close,distant,fallen]){
   mesh.count=n;mesh.visible=n>0;if(!n)continue;
   fit(mesh,1);
   for(const a of [mesh.instanceMatrix,mesh.instanceColor]){a.clearUpdateRanges();a.addUpdateRange(0,n*a.itemSize);a.needsUpdate=true}
  }
 };
}

// ---- Gardens ----

const beds=[['peonija','lupina','samtene'],['floksis','rudbekija','samtene'],['hosta','astilbe','floksis'],['rudbekija','klingerite','floksis'],['rozu krums','klingerite','samtene'],['lupina','peonija','hosta'],['peonija','floksis','hosta']];
/** Metres that a tile is high, from and to (low plants fill only half of theirs), its width as a share of that, metres between two plants. */
const flowers={peonija:[.68,.90,1,.62],floksis:[.70,.95,.72,.40],samtene:[.44,.56,1,.32],hosta:[.42,.55,1.2,.58],'rozu krums':[.66,.95,.95,.66],lupina:[.74,1.02,.72,.46],rudbekija:[.56,.76,.9,.42],klingerite:[.46,.60,1,.38],astilbe:[.55,.76,.85,.44],salvija:[.36,.46,.95,.3],begonija:[.40,.48,.95,.3]};
/**
 * Flower beds as people here have them: along the wall of the house that looks to the street and inside
 * the front hedge. Earth, groups of one kind, tall ones at the back and an edging of low ones in front.
 */
function plantBeds(town,put){
 const own=new Set(['house','detached','residential','yes']);
 function bed(at,from,to,deep,seed){
  const R=dice(seed);R();
  // The longest stretch where everything fits.
  let best=null,start=null;
  for(let s=from;s<=to+.01;s+=.32){
   const ok=s<=to-.2&&free(...at(s,0),deep*.42);
   if(ok)start??=s;
   if((!ok||s+.32>to+.01)&&start!==null){const end=ok?s:s-.32;if(!best||end-start>best[1]-best[0])best=[start,end];start=null}
  }
  if(!best||best[1]-best[0]<1.9)return;
  let [a,b]=best;const most=2.2+R()*4.2;if(b-a>most){a+=(b-a-most)*R();b=a+most}
  const rim=(s,v)=>at(s+(R()-.5)*.16,v+(R()-.5)*.12),front=[],back=[];
  for(let s=a-.25,n=Math.ceil((b-a+.5)/.55),i=0;i<=n;i++){s=a-.25+(b-a+.5)*i/n;front.push(rim(s,-deep*.52-(i&&i<n?.05:-.1)));back.unshift(at(s,deep*.50))}
  patch([...front,...back],['#5f4f3c','#66543f','#5a4a38'][Math.floor(R()*3)],'#7a7a4c');
  for(let s=a;s<=b;s+=.4)claim(...at(s,0),deep*.5);
  const [tall,mid,low]=beds[Math.floor(R()*beds.length)];
  function row(name,v,spread){
   const [low_,high,share,step]=flowers[name];
   for(let s=a+step*.3*R();s<=b;s+=step*(.82+.36*R())){
    // Now and then a gap, or a different one.
    if(R()<.10)continue;
    const h=low_+(high-low_)*R(),[x,z]=at(s,v+(R()-.5)*spread);
    put({x,z,yaw:R()*6.283,r:h*share*(.9+.25*R()),h,kind:tile[name],tone:.9+.2*R(),warm:(R()-.5)*.05});
   }
  }
  // Not one kind from end to end: two groups share the back.
  row(R()<.5?tall:mid,deep*.20,deep*.2);row(low,-deep*.27,.06);
 }
 for(const b of town.buildings){
  if(!b.address||b.name||b.shop||b.shed||!own.has(b.kind)||b.l>24||b.n>2)continue;
  const R=dice(b.i^40961);R();if(R()>.62)continue;
  const q=closest(b.x,b.z,false,r=>r.w>=3);if(!q.s||q.d>45)continue;
  const X=(q.x-b.x)/q.d,Z=(q.z-b.z)/q.d;let best=null;
  for(const e of b.edges||[]){
   const l=Math.hypot(e.dx,e.dz);if(l<3.2)continue;
   let n=[e.dz/l,-e.dx/l];const m=[e.a[0]+e.dx/2,e.a[1]+e.dz/2];
   if((m[0]-b.x)*n[0]+(m[1]-b.z)*n[1]<0)n=[-n[0],-n[1]];
   const face=n[0]*X+n[1]*Z+R()*.35;if(!best||face>best.face)best={face,l,n,e};
  }
  if(!best||best.face<.4)continue;
  const {l,n,e}=best,deep=.75+.35*R(),door=b.doorPoint,t=[e.dx/l,e.dz/l],at=(s,v)=>[e.a[0]+t[0]*s+n[0]*(.30+deep/2-v),e.a[1]+t[1]*s+n[1]*(.30+deep/2-v)];
  const cut=door?(door[0]-e.a[0])*t[0]+(door[1]-e.a[1])*t[1]:-9,near=door&&Math.abs((door[0]-e.a[0])*n[0]+(door[1]-e.a[1])*n[1])<1.5&&cut>0&&cut<l;
  if(near){bed(at,.35,cut-1.25,deep,b.i^7);bed(at,cut+1.25,l-.35,deep,b.i^8)}else bed(at,.35,l-.35,deep,b.i^9);
 }
 for(const {pt,a,b,seed} of bedRuns)if(dice(seed^5)()<.45){const from=Math.min(a,b),to=Math.max(a,b);bed((s,v)=>pt(s,1.18+v*(from<0?-1:1)*-1),from+.4,to-.3,.8,seed^11)}
}
/** The round bed at Zviedru vārti: gold in the middle and two red rings along the kerb, between the low cushions of roundabout.js. */
function plantIsland(put){
 const R=dice(5521);R();
 const one=(a,r,name,size)=>{const [low,high,share]=flowers[name],h=(low+(high-low)*R())*size;put({x:island.x+Math.sin(a)*r,z:island.z+Math.cos(a)*r,yaw:R()*6.283,r:h*share*(.95+.2*R()),h,kind:tile[name],tone:.86+.24*R(),warm:(R()-.5)*.04,lift:.13+Math.max(0,.33-.075*r)})};
 for(let r=.4;r<4.5;r+=.62)for(let i=0,n=Math.round(6.283*r/.56);i<n;i++)one(6.283*(i+.4*R())/n+r,r+R()*.2,r>3.9||R()<.72?'samtene':'rudbekija',r>3.9?.9:1.15);
 for(const [r,name] of [[4.92,'salvija'],[5.24,'begonija']])for(let i=0,n=Math.round(6.283*r/.30);i<n;i++)one(6.283*(i+.35*R())/n,r+R()*.05,name,.85);
}
/** The shrubs that the survey found in the streets and yards. A car brushes through them as before. */
function surveyedShrubs(town,put){
 for(const [x,z,h,r] of town.streetYards.shrubs){
  const R=dice(Math.round(x*417+z*633));R();
  // The scan sees the crown of a shrub, not where the asphalt begins below it.
  if(cornerAt(x,z,.9))continue;
  const q=closest(x,z);let most=q.s?Math.max(.4,(q.d-q.s.r.w/2-.1)/1.6):9;
  if(lotAt(x,z,r*1.6+.6))most=Math.min(most,.55); // beside a paved lot
  if(lotAt(x,z,1.5))continue;
  const tall=['cerini','pluskoks','jasmins','cerini','grimonis'],low=['spireja','hortenzija','grimonis','jasmins','spireja'],name=(h>1.7?tall:low)[Math.floor(R()*5)];
  put({x,z,yaw:R()*6.283,r:Math.min(most,r*(.92+.2*R())),h:h*(.9+.18*R()),up:h>1.7?1:0,kind:tile[festive?name==='grimonis'?'sarkani zari':'kaili zari':name],tone:.88+.22*R(),warm:(R()-.5)*.05});
 }
}

export function greenery(scene,town){
 const material=plantMaterial(windTime),depthMaterial=plantDepth(),tone=new T.Color(),reach=pick(80,130,190,240);
 const far=[crown(20,0,41),crown(20,.6,42)],kinds=['zemie krūmi','augstie krūmi'].map((name,i)=>instances(scene,{name,near:bush.light?far[i]:crown(pick(20,50,100,150),i*.6,41+i),far:bush.light?null:far[i],material,depthMaterial,lod:pick(80,30,45,60),reach,shadow:pick(0,30,45,60)}));
 plantBushes(town,({x,z,yaw,r,h,up,kind,tone:t,warm})=>kinds[up].put({x,z,y:H(x,z)-.05,yaw,scale:r,sy:h,color:tone.setRGB(kind,t,warm),
  // As wide as its leaves are thick; the tips of the sprays brush past.
  solid:{kind:'hedge',radius:r*.78,height:h}}));
 surveyedShrubs(town,({x,z,yaw,r,h,up,kind,tone:t,warm})=>kinds[up].put({x,z,y:H(x,z)-.05,yaw,scale:r,sy:h,color:tone.setRGB(kind,t,warm)}));
 if(!wilds.light&&!festive){
  const garden=instances(scene,{name:'puķes dobēs',near:clump(wilds.pick(3,3,4,6)),far:clump(2),material,depthMaterial,lod:wilds.pick(1,16,26,38),reach:FLOWERS,shadow:wilds.pick(0,0,0,24)});
  const put=({x,z,yaw,r,h,kind,tone:t,warm,lift=-.03})=>garden.put({x,z,y:H(x,z)+lift,yaw,scale:r,sy:h,color:tone.setRGB(kind,t,warm)});
  plantBeds(town,put);plantIsland(put);
  kinds.push(garden);
 }
 const soft=wilds.light?()=>{}:meadow(scene,town,material);
 return (x,z)=>{
  blow();
  for(const k of kinds)k.update(x,z);
  soft(x,z);
 };
}
