// DR1KING100K, Volkswagen Golf 3, CC BY 4.0.
// https://sketchfab.com/3d-models/volkswagen-golf-3-52d725e512c240bc8841a701d2bc2237
//   node tools/car_model.mjs .work/golf3/golf3.glb golf3 && node tools/car_ao.mjs golf3
// Only the body, the lamps and what shows of the cabin through the glass, back to how the car left the factory.
// The lip, the wheels, the bucket seats, the gauges and the engine are left out: src/golf3.js makes the rest.
import {BufferGeometry} from 'three';
import {seenOnly} from './car_seen.mjs';
const cabin='cabin';
/** [name, role, group]. The first that fits counts; what fits none is dropped. */
const table=[
 [/^(R_BUMPER_SUB0\.(796|001)|Geometry_008-mesh\.074|Geometry_099-mesh\.00[12])$/,'paint'],
 [/^(R_BUMPER_SUB1\.001|vw_gtivr6_98_lod0_body_body|R_BUMPER_SUB1\.003|GLASS_SUB0\.(211|001|004)|R_BUMPER_SUB1\.032|IDKLMAO|BODY_GTI_SUB4\.00[12]|doorlock_left|BASE_SUB10|Geometry_025-mesh\.368|Geometry_116-mesh|FRONTDOOR\.001)$/,'black'],
 [/^vw_gtivr6_98_lod0_body_body/,'black'],
 [/_Handle$/,'black'],[/^Side_Skirts$/,'black'],
 [/^(PLASTIC|WINDOWMASK(\.001)?|PLASTIC\.00[56]|PLASTIC_3\.|Mirror_(Left|Right)_Base|Wipers|wiper_left_2|WINDOWS_mat1\.001|Rubber$|R_BUMPER_SUB1\.004)/,'black',cabin],
 [/^PLASTIC_1$/,'floor'],[/^(BASE_SUB11|Body_(Right|Left)_Side_In)$/,'floor'],
 [/^(FRONTLIGHT_BODY_SUB0\.00[14])$/,'black'],[/^FRONTLIGHT_BODY_SUB1$/,'floor'],[/^(mascara\.00[12]|Geometry_025-mesh\.42[12])$/,'reflector'],
 [/^Main_(Highbeams|Headlights)$/,'headlight'],[/^vidro_frente$/,'clear'],
 [/^Geometry_10[0-3]-mesh$/,'amber'],[/^Geometry_033-mesh\.0(07|11|15|17)$/,'reflector'],[/^Geometry_033-mesh\.02[0-3]$/,'clear'],
 [/^(Reverse|linhas_pretas|Turn_Rear_(Left|Right)|Rear_Brake)$/,'tail','body'],[/^(plastico_farol|REARLIGHT_BODY_SUB3)$/,'black'],
 [/^Brake_Midlight$/,'stop',cabin],
 [/^(chrome10\.001|Geometry_120-mesh|Text)$/,'chrome'],[/^Mirror_(Left|Right)$/,'mirror',cabin],
 [/^(Window_(R|L)_Front|Window_Rear_(R|L|RR|RL)_Out|Window_Windshield|WINDOWS_mat3\.001)$/,'glass',cabin],
 [/^GLASS_SUB0\.014$/,'sunroof',cabin],
 [/^Seats_Rear$/,'seat',cabin],
 [/^(Door_(Trim|Leather)|BASE_SUB4|Side_Plastic|LEATHER_|Roof_Inside_Sides|Plastic_Trim_Inside|vw_gtivr6_98_cockpit_interior_(plastic|bump_leather2))/,'trim',cabin]
];
export const golf3Role=p=>({role:p.role,group:p.group});
/** Each triangle gets the number of the loose panel it belongs to, and the box of that panel. */
function panelsOf(a,x){
 const ids=new Map(),up=[],id=[];
 for(let i=0;i<a.count;i++){const k=[a.getX(i),a.getY(i),a.getZ(i)].map(v=>v.toFixed(4)).join();if(!ids.has(k)){ids.set(k,up.length);up.push(up.length)}id.push(ids.get(k))}
 const top=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i},boxes=new Map();
 for(let i=0;i<x.length;i+=3){up[top(id[x[i]])]=top(id[x[i+1]]);up[top(id[x[i+1]])]=top(id[x[i+2]])}
 const of=i=>top(id[x[i]]);
 for(let i=0;i<x.length;i++){
  const r=top(id[x[i]]),q=[a.getX(x[i]),a.getY(x[i]),a.getZ(x[i])];if(!boxes.has(r))boxes.set(r,{lo:[9,9,9],hi:[-9,-9,-9]});
  const b=boxes.get(r);for(let k=0;k<3;k++){b.lo[k]=Math.min(b.lo[k],q[k]);b.hi[k]=Math.max(b.hi[k],q[k])}
 }
 return i=>boxes.get(of(i));
}
// Below this line metres of the source: nose towards +Z, front axle at 1.185, rear axle at -1.285.
/** Where a triangle goes that is not what its whole mesh is. `c` is its middle, `b` the box of its panel. */
function sort(name,role,c,b){
 const x=Math.abs(c[0]),[lo,hi]=[b.lo,b.hi];
 if(name==='R_BUMPER_SUB0.796'){
  const out=Math.max(-lo[0],hi[0]);
  if(out>.95)return ['fittings',cabin];                     // mirror housings
  if(hi[1]<.49&&lo[1]>.37&&hi[2]-lo[2]<1.1&&out>.84)return ['black']; // rub strips on the doors
  if(c[2]>1.45&&hi[2]>1.99&&c[1]>.3505+(2.05-c[2])*.021&&c[1]<.4175)return ['black']; // top of the front bumper, down to its crease
 }
 if(name==='Geometry_008-mesh.074'&&x<.352&&c[1]>.476)return ['black'];  // the grille
 if(name==='IDKLMAO'&&c[1]<.165&&c[2]>.7)return null;         // what held the lip
 if(name==='PLASTIC_1'){
  if(hi[1]>.80&&lo[1]>.7)return ['black'];                  // the scuttle
  if(!(lo[1]<.17&&hi[1]<.24&&lo[2]>1.78))return null;       // engine parts, not the ducts of the bumper
 }
 return [role];
}
const LIFT=.105,K=2.475/2.47;
// The overhangs are drawn in evenly towards the bumpers, to the factory's 4.02 m.
const along=z=>{const f=(z-1.185)*K,r=(-1.285-z)*K;return f>0?-1.2375-(f-.062*f*f):r>0?1.2375+(r-.125*r*r):-(z+.05)*K};
function prepare(pieces){
 const items=[];let roof=null;
 for(const p of pieces){
  const hit=table.find(([re])=>re.test(p.name));if(!hit)continue;
  p.g.scale(100,100,100);
  const a=p.g.attributes.position,n=p.g.attributes.normal,x=p.g.index.array,box=panelsOf(a,x);
  for(let i=0;i<n.count;i++){const l=Math.hypot(n.getX(i),n.getY(i),n.getZ(i))||1;n.setXYZ(i,n.getX(i)/l,n.getY(i)/l,n.getZ(i)/l)}
  const groups=new Map();
  for(let i=0;i<x.length;i+=3){
   const c=[0,1,2].map(k=>(a.getComponent(x[i],k)+a.getComponent(x[i+1],k)+a.getComponent(x[i+2],k))/3),to=sort(p.name,hit[1],c,box(i));
   if(!to)continue;
   let [role,group=hit[2]]=to;
   // The skin turned in under the car and inside the wheel arches is dark, as with undercoating.
   if(role==='paint'){
    const inner=[0,1,2].every(k=>{const v=x[i+k],z=a.getZ(v),y=a.getY(v);return Math.abs(a.getX(v))<.76&&(Math.hypot(z-1.185,y-.26)<.36||Math.hypot(z+1.285,y-.26)<.36)});
    if(inner)role='floor';
   }
   const key=role+' '+(group||'');if(!groups.has(key))groups.set(key,{role,group,index:[]});
   groups.get(key).index.push(x[i],x[i+1],x[i+2]);
  }
  if(p.name==='R_BUMPER_SUB0.796')roof=roofFit(a);
  for(const {role,group,index} of groups.values()){
   const g=new BufferGeometry();g.setAttribute('position',a.clone());g.setAttribute('normal',n.clone());g.setAttribute('uv',p.g.attributes.uv);g.setIndex(index);
   items.push({role,group,g,name:p.name});
  }
 }
 for(const {g,name} of items){
  const a=g.attributes.position,n=g.attributes.normal;
  for(let i=0;i<a.count;i++){
   let x=a.getX(i),y=a.getY(i),z=a.getZ(i);
   // The open sunroof is shut: its panel follows the roof around it.
   if(name==='GLASS_SUB0.014'){y=roof(x,z)-.002;const e=.01,s=(roof(x+e,z)-roof(x-e,z))/2/e,t=(roof(x,z+e)-roof(x,z-e))/2/e,l=Math.hypot(s,1,t);n.setXYZ(i,-s/l,1/l,-t/l)}
   // The deep sills of the sporty versions become the plain ones.
   if(name==='Side_Skirts')y=.215-(.215-y)*.55;
   a.setXYZ(i,-x*.99,y+LIFT,along(z));n.setXYZ(i,-n.getX(i),n.getY(i),-n.getZ(i));
  }
  if(name==='GLASS_SUB0.014'){const x=g.index.array,out=[];for(let i=0;i<x.length;i+=3){const [p,q,r]=[x[i],x[i+1],x[i+2]],s=(a.getZ(q)-a.getZ(p))*(a.getX(r)-a.getX(p))-(a.getX(q)-a.getX(p))*(a.getZ(r)-a.getZ(p));if(Math.abs(s)>1e-9)out.push(p,...(s>0?[q,r]:[r,q]))}g.setIndex(out)}
 }
 seenOnly(items.map(p=>({g:p.g,clear:['glass','clear'].includes(p.role)})));
 pieces.splice(0,pieces.length,...items);
}
/** Height of the roof skin around the opening, a smooth surface through its points. */
function roofFit(a){
 const f=(x,z)=>[1,x*x,x**4,z,z*z],n=5,M=Array.from({length:n},()=>new Array(n+1).fill(0));
 for(let i=0;i<a.count;i++){
  const x=a.getX(i),y=a.getY(i),z=a.getZ(i);if(y<1.27||Math.abs(x)>.47||z>.2||z<-.6)continue;
  const v=f(x,z);for(let r=0;r<n;r++){for(let c=0;c<n;c++)M[r][c]+=v[r]*v[c];M[r][n]+=v[r]*y}
 }
 for(let i=0;i<n;i++){let p=i;for(let r=i;r<n;r++)if(Math.abs(M[r][i])>Math.abs(M[p][i]))p=r;[M[i],M[p]]=[M[p],M[i]];for(let r=0;r<n;r++)if(r!==i){const k=M[r][i]/M[i][i];for(let c=i;c<=n;c++)M[r][c]-=k*M[i][c]}}
 const w=M.map((r,i)=>r[n]/r[i]);return (x,z)=>f(x,z).reduce((s,v,i)=>s+v*w[i],0);
}
export const golf3={
 prepare,belt:.925,cabin:[-.95,1.95],pictures:{},radius:.289,track:.732,base:2.475,
 // Share of the triangles to keep nearby and far away, and the error allowed in metres.
 ease:{paint:[.95,.0004,.24,.010],glass:[1,0,.5,.008],clear:[1,0,.4,.008],tail:[1,0,.3,.006],trim:[.3,.008,.05,.06],seat:[.6,.004,.1,.05],
  reflector:[.7,.0012,.25,.006],headlight:[.8,.001,.35,.004],black:[.75,.0006,.16,.009],chrome:[.6,.0005,.12,.006],mirror:[1,0,.4,.008],fittings:[1,0,.25,.008],
  amber:[.7,.001,.2,.006],floor:[.6,.003,.1,.03],stop:[1,0,1,.01],sunroof:[1,0,.5,.004]}
};
