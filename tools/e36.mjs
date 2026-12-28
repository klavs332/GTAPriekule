// Danik Semyvol (daniksemyvol), BMW E36 (CC BY 4.0).
// https://sketchfab.com/3d-models/bmw-e36-20e97631ea1f40c5ac4d6afa974858d8
//   node tools/car_model.mjs .work/e36/danik.glb e36 && node tools/car_ao.mjs e36
// The source is smooth and has the lamps, the grille, the cabin and the wheels, but no gaps between its panels, no lamp
// bulbs and no 328i: the gaps are laid on the lacquer here, see SEAMS, the rest is drawn in src/e36.js.
import * as T from 'three';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {joined,loose,share,thin} from './car_pieces.mjs';
// The factory's size: 4.433 x 1.698 m, 2.700 m between the axles. The body sits as low as on the M suspension.
const RADIUS=.316,BASE=2.700,HUB=[-.7516,[-2.930,2.458]],LONG=BASE/(HUB[1][1]-HUB[1][0]),WIDE=.5177,HIGH=.4990;
const place=g=>g.rotateY(-Math.PI/2).translate(0,-HUB[0],-(HUB[1][0]+HUB[1][1])/2).scale(WIDE,HIGH,LONG).translate(0,RADIUS,0);

/** Gaps between the panels: seen from the side (z,y) on both flanks, from above (x,z) or along the car (x,y) from the front or the rear. */
const both=(from,line,more)=>from==='top'||from==='rear'||from==='front'?[{from,line,...more},{from,line:line.map(([x,b])=>[-x,b]),...more}]:[{from:'left',line,...more},{from:'right',line,...more}];
const SEAMS=[
 // Front door with its frame, rear door with its own; between them the B pillar.
 ...both('side',[[-.628,.885],[-.662,.85],[-.682,.79],[-.692,.70],[-.695,.52],[-.692,.38],[-.682,.30],[-.655,.268],[-.60,.260],[.33,.258]]),
 ...both('side',[[.362,.892],[.372,.80],[.374,.65],[.372,.45],[.366,.32],[.352,.270],[.33,.258]]),
 ...both('side',[[.33,.258],[.86,.262],[.905,.272],[.930,.31],[.948,.39],[.970,.47],[1.012,.555],[1.085,.635],[1.165,.715],[1.232,.81],[1.280,.895]]),
 ...both('side',[[1.280,.895],[1.322,.955],[1.340,1.02],[1.318,1.07],[1.20,1.168],[1.065,1.275],[.98,1.308],[.80,1.320],[.50,1.324],[.20,1.318],[-.005,1.303],[-.165,1.245],[-.475,1.026],[-.628,.900]],{up:true}),
 // Bonnet, up the wings and across over the lamps and the kidneys.
 ...both('top',[[.735,-.76],[.748,-.84],[.752,-.98],[.746,-1.30],[.733,-1.56],[.712,-1.73],[.688,-1.815],[.645,-1.856],[.58,-1.874],[.35,-1.944],[.285,-1.984],[.22,-1.997],[0,-2.006]]),
 // Boot lid: under the rear window, along the quarters, over the lamps and down beside them.
 ...both('top',[[0,1.938],[.27,1.916],[.55,1.838],[.640,1.775],[.655,1.80],[.650,1.95],[.640,2.19]]),
 ...both('rear',[[.655,.955],[.662,.90],[.645,.870],[.60,.863],[.475,.863],[.452,.845],[.430,.76],[.412,.665],[.40,.648]]),
 // Bumpers.
 ...both('rear',[[.76,.628],[.70,.641],[.40,.648],[0,.648]]),...both('side',[[1.70,.596],[1.95,.602],[2.12,.611],[2.20,.622]]),
 ...both('front',[[.79,.524],[.60,.521],[.30,.514],[.262,.500]]),...both('side',[[-1.655,.523],[-1.80,.525],[-1.92,.525]]),
 // The flap of the tank is on the right.
 {from:'right',closed:true,wide:.0035,line:[[1.67,.735],[1.73,.730],[1.79,.735],[1.796,.795],[1.79,.855],[1.73,.860],[1.67,.855],[1.664,.795]]}
];
/** Cuts triangles along the waist, so that the driver's view keeps a clean edge of the door. `up` wants what lies above. */
export function split(g,y,z0,z1,up){
 const n=g.index?g.toNonIndexed():g,P=n.attributes.position,names=Object.keys(n.attributes),out=Object.fromEntries(names.map(k=>[k,[]]));
 const read=i=>Object.fromEntries(names.map(k=>{const a=n.attributes[k];return [k,Array.from({length:a.itemSize},(_,c)=>a.getComponent(i,c))]}));
 const mid=(a,b,t)=>Object.fromEntries(names.map(k=>[k,a[k].map((v,i)=>v+(b[k][i]-v)*t)]));
 const cut=(poly,d)=>{const r=[];poly.forEach((a,i)=>{const b=poly[(i+1)%poly.length],p=d(a),q=d(b);if(p>=0)r.push(a);if(p*q<0)r.push(mid(a,b,p/(p-q)))});return r};
 const emit=poly=>{for(let i=2;i<poly.length;i++)for(const v of [poly[0],poly[i-1],poly[i]])for(const k of names)out[k].push(...v[k])};
 const Y=v=>v.position[1]-y,A=v=>v.position[2]-z0,B=v=>z1-v.position[2],not=f=>v=>-f(v);
 for(let i=0;i<P.count;i+=3){
  const t=[read(i),read(i+1),read(i+2)],high=cut(t,Y),inside=cut(cut(high,A),B);
  if(up)emit(inside);else{emit(cut(t,not(Y)));emit(cut(high,not(A)));emit(cut(cut(high,A),not(B)))}
 }
 const r=new T.BufferGeometry();for(const k of names)r.setAttribute(k,new T.BufferAttribute(new Float32Array(out[k]),n.attributes[k].itemSize));return r;
}
/** A dark line `wide` metres broad on the lacquer, along the points `line`, seen from `from`. */
function seam(target,{from,line,wide=.0045,closed=false}){
 const way={left:new T.Vector3(1,0,0),right:new T.Vector3(-1,0,0),top:new T.Vector3(0,-1,0),front:new T.Vector3(0,0,1),rear:new T.Vector3(0,0,-1)}[from];
 const at=(a,b)=>from==='top'?new T.Vector3(a,3,b):from==='front'||from==='rear'?new T.Vector3(a,b,from==='front'?-4:4):new T.Vector3(from==='left'?-3:3,b,a);
 const curve=new T.CatmullRomCurve3(line.map(([a,b])=>new T.Vector3(a,b,0)),closed,'centripetal'),n=Math.ceil(curve.getLength()/.012),ray=new T.Raycaster(),spots=[];
 for(let i=0;i<=n;i++){
  const p=curve.getPointAt(i/n);ray.set(at(p.x,p.y),way);const hit=ray.intersectObject(target,true)[0];if(!hit){spots.push(null);continue}
  const {a,b,c}=hit.face,N=hit.object.geometry.attributes.normal,q=hit.barycoord??T.Triangle.getBarycoord(hit.point,...[a,b,c].map(v=>new T.Vector3().fromBufferAttribute(hit.object.geometry.attributes.position,v)),new T.Vector3());
  const m=new T.Vector3();[[a,q.x],[b,q.y],[c,q.z]].forEach(([v,w])=>m.addScaledVector(new T.Vector3().fromBufferAttribute(N,v),w));m.normalize();if(m.dot(way)>0)m.negate();
  spots.push({p:hit.point.clone().addScaledVector(m,.0011),n:m});
 }
 const pos=[],nor=[],idx=[];
 for(let i=0;i<spots.length;i++){
  const s=spots[i];if(!s){pos.push(0,0,0,0,0,0);nor.push(0,1,0,0,1,0);continue}
  const a=spots[i-1]??s,b=spots[i+1]??s,along=b.p.clone().sub(a.p).normalize(),side=along.cross(s.n).normalize().multiplyScalar(wide/2);
  for(const k of [-1,1]){const v=s.p.clone().addScaledVector(side,k);pos.push(v.x,v.y,v.z);nor.push(s.n.x,s.n.y,s.n.z)}
  const o=spots[i+1];if(o&&o.p.distanceTo(s.p)<.05){const j=i*2;idx.push(j,j+1,j+2,j+1,j+3,j+2)}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(pos),3));g.setAttribute('normal',new T.BufferAttribute(new Float32Array(nor),3));
 g.setAttribute('uv',new T.BufferAttribute(new Float32Array(pos.length/3*2),2));
 // Both ways round: the strip must not vanish on one flank.
 g.setIndex([...idx,...idx.flatMap((v,i)=>i%3===0?[idx[i],idx[i+2],idx[i+1]]:[])]);return g;
}
const box=g=>{g.computeBoundingBox();return {c:g.boundingBox.getCenter(new T.Vector3()),s:g.boundingBox.getSize(new T.Vector3())}};

function sort(pieces){
 let lacquer;const out=[],put=(group,role,g)=>out.push({part:{group,role},g});
 for(const {name,material:m,g} of joined(pieces.map(p=>({...p,g:place(p.g)})))){
  if(/^Body/.test(name)){
   if(m==='Paint'){lacquer=g;put('cabin','paint',mergeVertices(split(g,.884,-.95,1.65,true)));put('body','paint',mergeVertices(split(g,.884,-.95,1.65,false)))}
   else if(m==='Plastic')for(const l of loose(g)){const {c}=box(l);put(c.y>.80?'cabin':'body',Math.abs(c.x)<.3&&c.z<-1.8&&c.y>.5?'grille':'black',l)}
   else if(m==='Window')for(const l of loose(g)){const {c}=box(l);put(c.y>.8?'cabin':'body',c.y>.8?'glass':'clear',l)}
   else if(m==='Window_Mask')put('cabin','mask',g);
   else if(m==='Brakelight')put('body','tail',g);
   else if(m==='Signal')for(const [k,l] of Object.entries(share(g,p=>p.z<0?'amber':'turn')))put('body',k,l);
   else if(m==='Rearlight')put('body','reverse',g);
   else if(m==='Chrome')for(const l of loose(g)){const {c}=box(l);if(c.z>0)put('body','bed',l);else put('body',Math.abs(c.x)<.3&&c.y>.5?'chrome':'reflector',l)}
   else if(m==='Interior')for(const l of loose(g)){const {c,s}=box(l);put(c.y>.55||s.y>.6?'cabin':'body',c.y>.55||s.y>.6?'trim':'floor',l)}
  }else if(/^Mirrors/.test(name))put('cabin',{Paint:'paint',Plastic:'black',Mirror:'mirror'}[m],g);
  else if(/^Wheels_F/.test(name)&&m==='Aluminum'){
   // The front wheel on the right serves all four.
   const one=share(g,p=>p.x>0?'rim':null).rim,{c}=box(one);one.translate(-c.x,-RADIUS,BASE/2);put('wheel','rim',thin(one,.00005));
  }
 }
 const target=new T.Group();for(const g of [lacquer,...out.filter(p=>p.part.role==='black').map(p=>p.g)])target.add(new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide})));
 for(const s of SEAMS)put(s.up?'cabin':'body','seam',seam(target,s));
 for(const x of [-.71,.71])for(const z of [-BASE/2,BASE/2])out.push({name:'hub',part:null,g:new T.BoxGeometry(.2,RADIUS*2,RADIUS*2).translate(x,RADIUS,z)});
 return out;
}
export const e36={
 sort,belt:.86,cabin:[-.95,1.65],pictures:{},scale:[1,1,1],drop:0,radius:RADIUS,
 ease:{paint:[.88,.0002,.17,.014],glass:[1,0,.4,.01],mask:[1,0,.4,.01],clear:[1,0,.3,.01],black:[.75,.0005,.18,.012],grille:[.9,.0004,.15,.01],chrome:[.6,.0004,.15,.01],reflector:[.5,.0006,.08,.014],bed:[.5,.001,.1,.02],
  tail:[1,0,.4,.006],turn:[1,0,.4,.006],amber:[1,0,.4,.006],reverse:[1,0,.5,.006],mirror:[1,0,.4,.01],trim:[.5,.002,.1,.03],floor:[.4,.004,.1,.03],rim:[.28,.0007,.07,.02,.022],seam:[1,0,.5,.01]}
};
