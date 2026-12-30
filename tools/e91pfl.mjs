// The Touring from before the 2008 facelift: data/cars/e91pfl.bin, made of the two finished cars.
//   node tools/e91pfl.mjs
// Body from the E91 (Nieve5677), nose, door mirrors and the driver's place from the E90 (DEMON_SCARY1235), both CC BY 4.0,
// see tools/e91.mjs and tools/e90.mjs. The real saloon and Touring share these parts. Every vertex keeps the
// shading it had in its own car, so car_ao.mjs is not needed. Run it again when either of the two files changes.
import {readCar} from './car_file.mjs';
import {shade,workbench} from './car_cut.mjs';
const touring=readCar('e91'),saloon=readCar('e90'),WIDER=1.025; // the nose of the saloon model is 2 cm narrower
// Everything ahead of the front axle, the bonnet, the front wings and the small repeaters in them. The floor stays.
const nose=o=>o.lo[2]<-1.45&&o.hi[2]<0||o.hi[2]<-.78&&o.lo[1]>.5&&o.hi[1]<.7&&Math.abs(o.lo[0]+o.hi[0])/2>.8;
const mirror=o=>Math.min(Math.abs(o.lo[0]),Math.abs(o.hi[0]))>.72&&o.lo[1]>.9&&o.hi[1]<1.1&&o.lo[2]>-.6&&o.hi[2]<-.3;
// The two bonnets end along different lines. The corner behind that of the saloon, in front of the windscreen pillar,
// is cut from the bonnet of the Touring, so it meets its own pillar, and reaches a little under the other bonnet. Planes are [a,b,c,d]: inside where a|x|+by+cz+d>0.
const bonnet=o=>o.lo[0]<-.7&&o.hi[0]>.7&&o.lo[2]<-1.9&&o.hi[2]>-1,CORNER=[[.582,0,1,.3060],[1,0,0,-.70]];
// The panel under the wipers. The bonnet of the saloon is a little lower here, so it goes down too, and it is black like the real one.
const scuttle=(p,o)=>p.group==='cabin'&&p.role==='paint'&&o.lo[0]<-.7&&o.hi[0]>.7&&o.lo[2]<-.95&&o.hi[2]<-.6&&o.hi[1]<1;
// Both arches are lined by the Touring, but the edges of the panels turn in as far as the liner or further, and paint shows through it.
// So those flanges go, and the liner starts right behind the edge of the paint. EDGES: how far that edge is from the axle, in
// millimetres every 15 degrees, from the sill or bumper behind the wheel over the top to the one in front.
const EDGES={front:[[376,369,369,370,370,370,370,369,367,366,364,364,366,370],-1.38],rear:[[380,373,363,360,360,361,354,347,346,347,347,349,353,361],1.38]};
const arch=([x,y,z])=>{const [edge,axle]=z<0?EDGES.front:EDGES.rear,dy=y-.313,dz=z-axle,r=Math.hypot(dy,dz),i=(Math.atan2(dy,dz)*180/Math.PI+15)/15,j=Math.min(12,Math.floor(i));
 return {r,dy,dz,axle,side:Math.abs(x),edge:i<0?0:(edge[j]+(edge[j+1]-edge[j])*(i-j))/1000}};
const flange=(p,at)=>{
 if(p.group!=='body'||p.role!=='paint')return false;
 const q=at.map(arch);if(q.some(c=>!c.edge||c.side<.7||c.r>c.edge+.014))return false;
 const [u,v]=[1,2].map(k=>[0,1,2].map(j=>at[k][j]-at[0][j])),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
 return Math.abs(n[1]*q[0].dy+n[2]*q[0].dz)/q[0].r>.7*Math.hypot(...n);
};
const liner=(p,o)=>p.group==='body'&&p.role==='black'&&o.hi[0]>.85&&o.lo[1]<.2&&o.hi[1]>.6&&o.hi[1]<.7&&o.hi[2]-o.lo[2]>.7&&o.hi[2]<2;
const closer=at=>{
 const [x,y,z]=at,{r,dy,dz,axle,side,edge}=arch(at);if(side<.6||r>.43||r<.33||!edge)return [x,y,z];
 const k=(edge+.009)/r,a=Math.atan2(dy,dz)*180/Math.PI,inset=a>110?.009:.006+.014*Math.max(0,1-a/70);
 return [Math.sign(x)*(side-inset*(side>.8)),.313+dy*k,axle+dz*k];
};
const {take,write}=workbench();
const front=(p,o)=>p.group==='body'&&nose(o),lid=(p,o)=>p.group==='body'&&p.role==='paint'&&bonnet(o);
take(touring,shade('e91'),(p,o)=>lid(p,o)||!front(p,o)&&!(p.group==='cabin'&&(p.role==='fittings'||p.role==='mirror')),{skip:flange,rename:(p,o)=>scuttle(p,o)?'black':p.role,lower:(p,o)=>scuttle(p,o)?.015:0,shape:(p,o)=>liner(p,o)?closer:null,inside:(p,o)=>lid(p,o)?CORNER:scuttle(p,o)?[[-1,0,0,.69]]:null});
// Its ends belong to the pillars and stay as they were.
take(touring,shade('e91'),scuttle,{skip:flange,inside:()=>[[1,0,0,-.69]]});
// The lamps of the saloon have materials of their own in src/e90.js, here called by other names than those of the Touring.
take(saloon,shade('e90'),(p,o)=>p.group==='dash'||p.group==='body'&&nose(o)||p.group==='cabin'&&['paint','mirror'].includes(p.role)&&mirror(o),
 {skip:flange,rename:(p,o)=>p.group==='cabin'&&p.role==='paint'?'fittings':p.group==='body'&&p.role==='reflector'?'bowl':p.role,widen:p=>p.group==='body'?WIDER:1});
write('e91pfl',{...touring.head,credit:[touring.head.credit,saloon.head.credit],pictures:{}});
