import * as T from 'three';
import {assembly,enamel,plain} from './car.js';
import {finish} from './car-finish.js';
import {fascias} from './classic-lamps.js';
import {tyreFinish} from './classic-wheels.js';

const {smoothstep:step,lerp:mix}=T.MathUtils;
const pi=Math.PI;
export const axles=[-1.35,1.31],radius=.33;
const arch=.376,end=1.87;

export function classicMaterials(street){
 const coated=(role,color,shine,spec)=>finish(enamel(color,shine,spec),role,
  ['paint','glass','mirror'].includes(role)?street:null);
 const red=coated('paint',0xb90e21,395,0x353535);
 const window=coated('glass',0x09131a,260,0x303030);
 window.transparent=true;window.depthWrite=false;
 const clear=coated('clear',0x97b1bf,215,0x555555);
 clear.transparent=true;clear.depthWrite=false;clear.opacity=.29;clear.side=T.FrontSide;
 return {
  red,window,clear,mirror:coated('mirror',0x85939b,130),
  silver:coated('alloy',0xadb4bc,118,0x777777),steel:coated('hardware',0x42464a,54),
  bright:coated('chrome',0xbac0c4,158,0x858585),disc:coated('rotor',0x606468,65),
  trim:coated('hardware',0x17191c,32,0x151515),shadow:plain(0x0c0d0f),
  rubber:tyreFinish(coated('rubber',0x212123,12,0x1b1b1b)),
  head:coated('alloy',0xb8bec3,138,0xbfbfbf),orange:coated('blinker',0xe17812,88),
  tail:coated('tail',0x9d0212,152,0x797979),reverse:coated('clear',0xddd8cd,88),
 };
}

// Each row shares normals with its neighbours, including across the centre
// of the roof. Split the rows only at a physical fold, seal or panel joint.
export function sheet(parts,material,rows,flip=false,normalAt){
 const index=[],n=rows[0].length;
 for(let j=1;j<rows.length;j++)for(let i=1;i<n;i++){
  const k=j*n+i;
  index.push(k-n-1,k-n,k-1,k-n,k,k-1);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(rows.flat(2),3));
 g.setIndex(flip?index.reverse():index);
 if(normalAt){
  const normal=rows.flat().flatMap(normalAt);
  g.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
 }else g.computeVertexNormals();
 parts.add(g,material);
}
export function line(parts,mat,path,r,sides=5){
 const curve=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)),false,'catmullrom',.23);
 parts.add(new T.TubeGeometry(curve,(path.length-1)*2,r,sides),mat);
}

// Interpolate the original coupe's proportions without creases at the
// stations. Dimensions are half width, shoulder and bonnet/deck height.
const stations=[
 [-end,.876,.709,.76],[-1.71,.898,.752,.786],[-1.42,.911,.778,.816],
 [-1.08,.898,.794,.847],[-.82,.88,.808,.871],[-.38,.875,.819,.888],
 [.25,.88,.837,.902],[.80,.895,.859,.932],[1.2,.913,.88,.952],
 [1.6,.909,.892,.958],[end,.891,.883,.951]
];
function sample(stops,t){
 let i=1;
 while(i<stops.length-1&&stops[i][0]<t)i++;
 const a=stops[i-1],b=stops[i],p=stops[Math.max(i-2,0)],q=stops[Math.min(i+1,stops.length-1)];
 const d=b[0]-a[0],u=(t-a[0])/d;
 return a.slice(1).map((v,j)=>{
  const k=j+1,da=d*(b[k]-p[k])/(b[0]-p[0]),db=d*(q[k]-a[k])/(q[0]-a[0]);
  return mix(v,b[k],u*u*(3-2*u))+u*(1-u)*((1-u)*da-u*db);
 });
}
const section=z=>sample(stations,z);
function flank(side,z,y){
 const [w,b]=section(z),depth=b+.021-y;
 const gap=Math.min(...axles.map(a=>Math.abs(a-z)));
 const d=Math.hypot(gap,Math.max(0,y-radius));
 // A rolled shoulder, gentle tumblehome and pressed arch flare.
 const crown=.054*Math.exp(-depth*30)+.019*Math.exp(-depth*110);
 const waist=.0028*Math.exp(-((depth-.115)**2)/.00031);
 const lower=.033*(1-step(y,.167,.575));
 const flare=(.021+lower*.8)*(1-step(d,arch+.012,arch+.093));
 return [side*(w-crown-waist-lower+flare),y,z];
}
const rail=(s,z)=>flank(s,z,section(z)[1]+.021);

// The upper bumper rail and the lower lip come forward of the openings.
// The shoulders continue around to the painted wheel arches.
const nose=[[.15,2.139],[.165,2.162],[.18,2.189],[.204,2.213],[.223,2.216],[.244,2.207],
 [.28,2.197],[.33,2.196],[.412,2.212],[.445,2.217],[.47,2.214],[.495,2.202],
 [.514,2.182],[.54,2.177],[.656,2.16],[.684,2.159],[.705,2.15],[.724,2.134]];
const tail=[[.15,2.132],[.18,2.149],[.245,2.168],[.283,2.181],[.313,2.191],
 [.381,2.203],[.467,2.215],[.55,2.221],[.586,2.218],[.609,2.209],[.632,2.181],
 [.648,2.174],[.688,2.183],[.807,2.18],[.846,2.18],[.872,2.172],[.892,2.159],[.903,2.142]];
export function face(rear,x,y,offset=0){
 const s=rear?1:-1,z=s*end,w=rear?.891:.876,u=Math.abs(x)/w;
 const bend=.109*u*u+.211*u**10;
 const [depth]=sample(rear?tail:nose,y);
 const recess=rear?.053*step(y,.422,.473)*(1-step(y,.609,.652))*(1-step(Math.abs(x),.302,.393)):0;
 const blend=step(u,.61,1);
 return [x+Math.sign(x)*(flank(1,z,y)[0]-w)*blend,y,
  s*(mix(depth,2.19,step(u,.84,1))-bend-recess+offset)];
}

function panels(parts,mats,lod){
 const {red,trim,shadow,silver}=mats;
 const n=lod?20:36;
 const zs=[-end,-1.8,-.887,1.61,1.75,end];
 for(const [z] of stations)zs.push(z);
 for(const a of axles){
  for(let i=0;i<=n;i++)zs.push(a+arch*Math.cos(i*pi/n));
  zs.push(a-arch-.0002,a+arch+.0002);
 }
 for(let i=0;i<=16;i++)zs.push(-.966+.112*i);
 const sections=[...new Set(zs)].sort((a,b)=>a-b);
 const levels=lod?[0,.04,.11,.21,.39,.63,.88,1]:[0,.012,.03,.063,.102,.15,.182,.205,.226,.29,.45,.63,.8,.93,1];
 for(const s of [-1,1]){
  const skin=sections.map(z=>{
   const high=section(z)[1]+.021,gap=Math.min(...axles.map(a=>Math.abs(a-z)));
   const low=gap<=arch+.00001?radius+Math.sqrt(Math.max(0,arch**2-gap**2)):.165;
   return levels.map(t=>flank(s,z,mix(high,low,t)));
  });
  // The cut-out changes the grid spacing at the spring line. Sample
  // the continuous surface there to avoid pinched reflections.
  sheet(parts,red,skin,s>0,([,y,z])=>{
   const dx=(a,b)=>flank(1,a,b)[0];
   return new T.Vector3(s*.004,dx(z,y-.002)-dx(z,y+.002),
    dx(z-.002,y)-dx(z+.002,y)).normalize().toArray();
  });
  for(const a of axles){
   const around=Array.from({length:n+1},(_,i)=>[Math.cos(pi*i/n),Math.sin(pi*i/n)]);
   around.unshift([1,-.44]);around.push([-1,-.44]);
   const path=(r,inset)=>around.map(([c,t])=>{
    const z=a+c*r,y=radius+t*r;
    const p=flank(s,z,y);p[0]-=s*inset;return p;
   });
   const edge=path(arch,0),inside=path(arch-.005,.018);
   sheet(parts,red,[edge,path(arch-.004,.003),inside]);
   const liner=inside.map(([,y,z])=>[s*.569,y,z]);
   sheet(parts,trim,[inside,liner]);
   sheet(parts,shadow,[liner,liner.map(([x,,z])=>[x,.16,z])]);
  }
  // Body-colour rocker with a dark return underneath.
  const sides=[-.968,-.954,-.907,-.62,-.3,0,.4,.7,.89,.92,.929];
  sheet(parts,red,sides.map(z=>[[.257,.002],[.243,.006],[.211,.022],[.177,.023],[.162,.014],[.16,-.027]]
   .map(([y,d])=>{const p=flank(s,z,y);p[0]+=s*d;return p})));
  parts.box(trim,[s*.85,.158,-.019],[.091,.028,1.895],.008);
  const mark=(z,y,d=.0018)=>{const p=flank(s,z,y);p[0]+=s*d;return p};
  line(parts,trim,[[-.832,.818],[-.854,.782],[-.858,.68],[-.844,.506],[-.809,.33],
   [-.781,.277],[-.745,.256],[-.44,.255],[.08,.255],[.54,.255],[.65,.266],[.7,.299],
   [.74,.383],[.781,.548],[.794,.72],[.796,.831],[.797,.88]].map(([z,y])=>mark(z,y)),.0033,4);
  const grip=mark(.55,.728,.006);
  parts.box(trim,grip,[.016,.043,.186],.008,[0,-s*.032,0]);
  parts.box(red,mark(.55,.735,.019),[.023,.024,.164],.011,[0,-s*.032,0]);
  parts.rod(silver,mark(.669,.738,.003),mark(.669,.738,.008),.009,10);
  if(!lod){
   const cap=Array.from({length:29},(_,i)=>{
    const a=2*pi*i/28;return mark(1.63+.074*Math.cos(a),.724+.074*Math.sin(a));
   });
   if(s>0)line(parts,trim,cap,.0023,4);
   parts.box(mats.orange,mark(-.947,.666,.004),[.018,.027,.077],.008);
  }
 }
 // The front and rear skins turn under the car just inside the sills.
 for(const rear of [false,true]){
  const s=rear?1:-1,w=rear?.891:.876,z=s*end;
  const half=lod?16:31;
  const xs=Array.from({length:half*2+1},(_,i)=>w*(i-half)/half);
  const ys=(rear?tail:nose).map(row=>row[0]);
  const rows=ys.map(y=>xs.map(x=>face(rear,x,y)));
  // Share the upper corners with the wings.
  rows.at(-1)[0]=rail(-1,z);rows.at(-1)[2*half]=rail(1,z);
  sheet(parts,red,rows,!rear);
  const hoodRows=[rows.at(-1)];
  const close=rear?1.612:-.887;
  const grid=sections.filter(t=>rear?t>=close:t<=close);
  if(rear)grid.reverse();
  for(const t of grid){
   const [,,h]=section(t),[edge,shoulder]=rail(1,t);
   const row=xs.map((x,i)=>{
    const u=x/w,f=Math.abs(u),r=f*f;
    const crown=mix(h,shoulder,.31*r+.69*r*r*r);
    const ridge=.009*Math.exp(-((f-.72)**2)/.007);
    const atEnd=step(Math.abs(t),1.68,end);
    const front=hoodRows[0][i];
    return [edge*u,crown+ridge*(1-r),t+atEnd*(front[2]-z)*.34];
   });
   hoodRows.push(row);
  }
  sheet(parts,red,hoodRows,!rear);
  for(const sign of [-1,1]){
   const column=half+sign*Math.round(half*.73);
   const path=hoodRows.map(row=>{const [x,y,z]=row[column];return [x,y+.001,z]});
   line(parts,trim,path,.0026,4);
  }
  // Dark underside visible beneath the bumper from road level.
  sheet(parts,trim,[rows[0],rows[0].map(([x,,vz])=>[x,.155,vz-s*.08])]);
  // Carry the moulded lower strip around each corner to the arch liner.
  const archEnd=axles[rear?1:0]+s*arch;
  for(const sign of [-1,1]){
   const arc=[0,.24,.47,.68,.82,1];
   sheet(parts,trim,[.15,.167,.186].map(y=>arc.map(t=>{
    const p=flank(sign,mix(z,archEnd,t),y);
    p[0]+=sign*.003;
    return p;
   })));
  }
 }
 parts.box(shadow,[0,.198,0],[1.27,.125,3.98],.035);
}

const roof=[
 [-.905,.865,.745,.012],[-.852,.912,.75,.022],[-.711,1.028,.718,.024],
 [-.433,1.218,.655,.028],[-.225,1.328,.604,.025],[-.174,1.348,.597,.028],
 [.04,1.375,.594,.03],[.459,1.378,.595,.03],[.681,1.358,.6,.028],
 [.759,1.337,.606,.026],[.837,1.304,.608,.025],[1.046,1.192,.643,.021],
 [1.357,1.027,.69,.02],[1.527,.963,.716,.019],[1.64,.941,.736,.018]
];
function crown(z,t){
 const [h,w,drop]=sample(roof,z);
 return [w*t,h-drop*t*t,z+.044*t*t*(1-step(z,-.3,0)-step(z,.5,.92))];
}

export function classicCabin(parent,mats,lod){
 const parts=assembly(parent),{red,trim,silver,window,shadow}=mats;
 const zs=[];
 for(let i=0;i<roof.length-1;i++){
  const a=roof[i][0],b=roof[i+1][0],n=lod?1:Math.ceil((b-a)/.1);
  for(let k=0;k<n;k++)zs.push(mix(a,b,k/n));
 }
 zs.push(roof.at(-1)[0]);
 const half=lod?6:13;
 const rows=zs.map(z=>Array.from({length:half*2+1},(_,i)=>crown(z,i/half-1)));
 for(const [lo,hi,m] of [[-.905,-.852,trim],[-.852,-.225,window],[-.225,.837,red],[.837,1.527,window],[1.527,1.64,red]]){
  const section=rows.filter((_,i)=>zs[i]>=lo&&zs[i]<=hi);
  sheet(parts,m,section,true);
 }
 for(const s of [-1,1]){
  const edge=zs.map(z=>crown(z,s));
  const top=edge.map(([x,y,z])=>[x+s*.057,y-.027,z]);
  const base=top.map(([,y,t])=>{
   const z=t+.199*step(t,.465,.782)*(1-step(t,.782,1.52));
   const p=rail(s,z);return [p[0]+s*.005,p[1]+.009,z];
  });
  const door=(i,t)=>top[i].map((v,k)=>mix(v,base[i][k],t)+(k===0?s*.012*Math.sin(pi*t):0));
  const across=zs.map((_,i)=>[door(i,0),door(i,.33),door(i,.67),door(i,1)]);
  sheet(parts,red,[edge,edge.map(([x,y,z])=>[x+s*.031,y-.005,z]),top],s<0);
  const split=zs.indexOf(.759);
  sheet(parts,red,across.slice(0,2),s>0);
  sheet(parts,window,across.slice(1,split+1),s>0);
  sheet(parts,red,across.slice(split),s>0);
  line(parts,trim,top.slice(1,split+1),.012);
  line(parts,trim,base.slice(0,split+1),.012);
  line(parts,silver,base.slice(0,split+1).map(([x,y,z])=>[x+s*.011,y+.002,z]),.003);
  line(parts,red,edge,.008);
  // A raked B pillar separates the door glass from the fixed quarter.
  const pillar=t=>{
   const i=zs.findIndex(z=>z>=.459);
   const [x,y,z]=door(i,t);return [x+s*.008,y,z+t*.06];
  };
  const path=[0,.25,.5,.75,1].map(pillar);
  sheet(parts,trim,[path,path.map(([x,y,z])=>[x,y,z+.064])]);
  line(parts,trim,across[split],.009);
  // Roll the shoulder flange back inwards below the side glass.
  const sill=zs.map((_,i)=>rail(s,base[i][2]));
  sheet(parts,red,[base,sill,sill.map(([x,y,z])=>[x-s*.048,y-.04,z])]);
  // Exterior mirrors align with the cockpit mirror cameras.
  parts.rod(trim,[s*.779,.883,-.568],[s*.958,.964,-.604],.029,9);
  parts.box(trim,[s*.982,.967,-.59],[.208,.113,.125],.046);
  parts.box(red,[s*.987,.983,-.606],[.217,.1,.118],.044);
  parts.box(mats.mirror,[s*.987,.975,-.518],[.178,.079,.012],.005,[-.055,-s*.093,0]);
  // Seat tops, head restraints and a dark inner door card through the glass.
  parts.box(shadow,[s*.36,.787,.516],[.456,.559,.154],.064,[-.21,0,0]);
  parts.box(trim,[s*.36,1.104,.562],[.255,.165,.112],.044,[-.19,0,0]);
  parts.box(shadow,[s*.748,.659,.303],[.125,.36,1.978],.038);
 }
 for(const row of [rows[0],rows.at(-1)]){
  sheet(parts,red,[row,row.map(([x,y,z])=>[x,y-.065,z+Math.sign(z)*.067])]);
 }
 for(const z of [-.852,-.225,.837,1.527])line(parts,trim,rows[zs.indexOf(z)],.008);
 if(!lod)for(const x of [-.31,.32]){
  const path=[-.3,0,.3].map(d=>crown(-.804,(x+d)/.737));
  line(parts,trim,path.map(([u,y,z])=>[u,y+.005,z-.005]),.008);
 }
 parts.box(shadow,[0,.746,-.568],[1.49,.18,.51],.05);
 parts.box(shadow,[0,.813,1.208],[1.44,.208,.75],.07);
 parts.box(shadow,[0,1.367,.653],[.044,.023,.102],.01);
 parts.rod(trim,[0,1.373,.655],[0,1.564,.803],.004,6);
 const cabin=parts.finish();
 for(const mesh of cabin.children)if(mesh.material===window){mesh.renderOrder=3;mesh.castShadow=false}
 return cabin;
}

export function classicBody(parent,mats,lod,plate){
 const parts=assembly(parent);
 panels(parts,mats,lod);
 fascias(parts,mats,lod,face,plate);
 const group=parts.finish();
 for(const mesh of group.children){
  mesh.castShadow=mesh.material===mats.red;
  if(mesh.material===mats.clear)mesh.renderOrder=2;
 }
}
