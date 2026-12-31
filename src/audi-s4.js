import * as T from 'three';
import {toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js';
import {artwork,curve,detail,sideY,sideZ,deckZ,wallY} from './bodywork.js';
import {finish} from './car-finish.js';
import {loft} from './touring-lamps.js';

// Audi S4 Avant B5: outline, printed panels, lamps, wheels and trim. cars.js builds it with the
// same tools as the E91. Factory size 4.488 x 1.733 x 1.396, wheelbase 2.607 m.
const pi=Math.PI,step=(v,a,b)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t)};
/** A soft crease along the flank, from the front wing to the tail lamp: above `line` the side steps in by `deep`. */
export const shoulderLine=(points,deep)=>{
 const line=curve(points),from=points[0][0],to=points.at(-1)[0];
 return (z,y)=>{if(z<from||z>to)return 0;const l=line(z);return -deep*step(y,l-.012,l+.040)*step(z,from,from+.5)*(1-step(z,to-.35,to))};
};
const s4Line=shoulderLine([[-1.95,.722],[-1.2,.768],[-.4,.800],[.4,.814],[1.2,.826],[2.0,.838]],.008);
export const s4Body={
 // Santorin blue pearl, LZ5K. Audi gives no screen colour, this one is matched by eye.
 color:'#131a4c',flake:.5,coat:.06,shine:300,dome:.013,fold:[.33,.24],lip:.05,crown:6,nose:.36,flare:.017,crease:0,plate:'QUATTRO',dial:280,badge:'S4',
 axles:[-1.3035,1.3035],radius:.317,arch:.357,track:.747,
 plan:[[0,-2.205],[.35,-2.183],[.58,-2.120],[.70,-2.03],[.775,-1.88],[.826,-1.55],[.848,-1.1],[.8665,-.2],[.8665,.6],[.861,1.3],[.846,1.55],[.816,1.78],[.780,1.95],[.738,2.06],[.660,2.148],[.52,2.208],[.30,2.246],[0,2.262]],
 front:[[.15,.070],[.180,.020],[.23,.004],[.42,0],[.52,.004],[.552,.018],[.575,.042],[.655,.052],[.75,.080]],
 side:[[.16,.055],[.235,.026],[.28,.010],[.45,.003],[.58,0],[.70,.004],[.80,.011],[.88,.024],[.98,.046]],
 rear:[[.16,.04],[.40,.022],[.57,.026],[.66,.048],[.80,.066],[.90,.088],[.99,.140]],
 shoulder:[[-2.205,.732],[-2.05,.750],[-1.85,.796],[-1.5,.856],[-1,.903],[-.7,.918],[-.4,.926],[.3,.940],[1.2,.960],[1.8,.974],[2.1,.974],[2.262,.964]],
 deck:[[-2.205,.732],[-2.10,.790],[-1.85,.862],[-1.5,.920],[-1.2,.950],[-.9,.972],[-.5,.99],[1.9,.99],[2.15,.980],[2.262,.964]],
 sill:[[-2.1,.158],[-1.9,.166],[-1.7,.195],[1.62,.195],[1.80,.33],[2.262,.36]],lean:.50,cowl:-.62,boot:1.97,
 // The roof runs almost level to a small spoiler, then the glass falls at some 45 degrees.
 silhouette:[[-1.02,.968,-.75,.918],[-.67,1.137,-.49,1.097],[-.33,1.310,-.18,1.275],[-.06,1.367,.07,1.328],[.36,1.390,.40,1.350],[.95,1.384,.95,1.345],[1.46,1.365,1.44,1.327],[1.74,1.340,1.69,1.300],[1.872,1.214,1.822,1.180],[2.008,1.080,1.960,1.052],[2.108,.980,2.056,.968]],
 // The house narrows only slightly from the rear doors to the tail: from above the roof is almost straight.
 tuck:z=>.09*step(z,.5,1.7),
 // The grille stands proud of the bumper. Behind the rear wheel the flank turns in under the car,
 // leans in towards the top of the lamp, and leaves room for the bumper, which is a part of its own.
 relief(x,z,y){
  if(z<-1.95)return .014*(1-step(x,.30,.36))*step(y,.555,.59);
  if(z>1.35)return s4Line(z,y)-.055*(1-step(y,.27,.42))-.10*step(z,1.72,1.86)*(1-step(y,.43,.525))-.020*step(z,1.45,2.0)*step(y,.66,.93);
  return s4Line(z,y);
 }
};

/** Outline distances: `X(x)` across the nose (or the tail) and `Z(z)` along the flank. */
export function ruler(body){
 const {plan,length:L,sz}=body;
 const across=rear=>x=>{
  let a=0,b=1.2;
  for(let i=0;i<22;i++){const m=(a+b)/2;plan(rear?L-m:m)[0]<x?a=m:b=m}
  return (a+b)/2;
 };
 const F=across(false),R=across(true);
 return {F,R,Z:sz,B:z=>L-sz(z)};
}
/** Loops of straight lines with their corners rounded: [x, y, radius]. */
export const rounded=(loop,r=.02)=>loop.flatMap(([x,y,q=r],i)=>{
 const n=loop.length,to=([X,Y])=>{const l=Math.hypot(X-x,Y-y),t=Math.min(q,l*.5)/l;return [x+(X-x)*t,y+(Y-y)*t]},a=to(loop[(i+n-1)%n]),b=to(loop[(i+1)%n]);
 return (detail.grid<1?[.1,.5,.9]:[0,.25,.5,.75,1]).map(t=>[0,1].map(k=>a[k]*(1-t)**2+2*[x,y][k]*t*(1-t)+b[k]*t*t));
});
/** Shut lines that sit in a soft shade, so that they still read from across the road. */
export const seams=({line,gap})=>(p,soft=true,close=false)=>{line(p,'#00000030',.020,.5,{soft,close});gap(p,soft,close)};
/** The scoop behind a door handle. */
export const scoop=(A,Z,c,y)=>{for(const [w,h,tint] of [[.112,.034,'#0000002a'],[.100,.027,'#00000048'],[.084,.019,'#00000070']])A.fill(Array.from({length:24},(_,i)=>{const a=2*pi*i/24,q=v=>Math.sign(v)*Math.abs(v)**.7;return [Z(c+w*q(Math.cos(a))),y+h*q(Math.sin(a))]}),tint,.42)};

/** Tools for raised trim on the sides: window frames, mouldings, handles, mirrors. */
export function trimKit(parts,over,body,roofEdge){
 const low=detail.grid<1,{spec}=body,n=spec.silhouette.length-1,put=(sign,s,y,d)=>{const p=body.surf(s,y,d);return [sign*p[0],p[1],p[2]]};
 /** A point on the glasshouse, like the flank that roofGrid makes. */
 const house=(z,y,out)=>{
  let a=0,b=n;for(let i=0;i<18;i++){const m=(a+b)/2;roofEdge(m).ze<z?a=m:b=m}
  const {ye,x}=roofEdge(a),foot=Math.min(ye,body.edge(z)-.004),r=Math.min(1,Math.max(0,(ye-y)/Math.max(.001,ye-foot)));
  return [x+(ye-y)*(spec.lean+(spec.tuck?.(z)||0))+.012*Math.sin(pi*r)+out,y,z];
 };
 /** A raised strip along a closed loop [z, y] of the glasshouse. */
 function frame(mat,loop,width,out,sign){
  // The glass bulges between sill and roof, so upright edges need points along the way.
  const list=loop.filter((p,i)=>Math.hypot(p[0]-loop.at(i-1)[0],p[1]-loop.at(i-1)[1])>.002).flatMap((p,i,l)=>{
   const q=l[(i+1)%l.length],k=Math.max(1,Math.ceil(Math.max(Math.abs(q[1]-p[1])/(low?.12:.05),Math.abs(q[0]-p[0])/.25)));
   return Array.from({length:k},(_,j)=>[p[0]+(q[0]-p[0])*j/k,p[1]+(q[1]-p[1])*j/k]);
  }),m=list.length;
  over.add(loft([[-1,-.003],[-.62,out],[.62,out],[1,-.003]].map(([w,o])=>list.map(([z,y],i)=>{
   const a=list.at(i-1),b=list[(i+1)%m],l=Math.hypot(b[0]-a[0],b[1]-a[1]),p=house(z-(b[1]-a[1])/l*w*width/2,y+(b[0]-a[0])/l*w*width/2,o);
   return [sign*p[0],p[1],p[2]];
  }))),mat);
 }
 /** A moulding with a rounded face and round ends between two outline distances. */
 function moulding(mat,s0,s1,y0,y1,off,sign,rise=0){
  const h=(y1-y0)/2,m=Math.max(3,Math.ceil((s1-s0)/(low?.12:.06))),ends=low?[0,.4]:[0,.1,.35,.7],open=[s0<.01,s1>body.length-.01];
  const cols=[...ends.map(e=>[e*h,open[0]?1:e]),...Array.from({length:m+1},(_,i)=>[h+(s1-s0-2*h)*i/m,1]),...ends.toReversed().map(e=>[s1-s0-e*h,open[1]?1:e])];
  const rows=low?[[-1,-.3],[-.7,1],[.7,1],[1,-.3]]:[[-1,-.3],[-.9,.55],[-.6,.94],[0,1],[.6,.94],[.9,.55],[1,-.3]];
  parts.add(sheet(rows.map(([v,o])=>cols.map(([d,e])=>{const k=Math.sqrt(1-(1-e)**2);return put(sign,s0+d,(y0+y1)/2+rise*d/(s1-s0)+v*h*k,off*(o<0?o:o*(.3+.7*k)))}))),mat);
 }
 /** A bow handle: a bar that leaves the door at one end and comes back at the other. */
 function grip(mat,s,y,sign,half=.086,height=.034){
  const m=low?6:12,k=low?6:10;
  parts.add(loft(Array.from({length:m+1},(_,i)=>{
   const u=i/m*2-1,lift=(1-Math.abs(u)**3.4),r=.55+.45*(1-u*u)**.5;
   return Array.from({length:k},(_,j)=>{const a=2*pi*j/k;return put(sign,s+u*half,y+.0150*r*Math.sin(a),-.004+height*lift+.0095*r*Math.cos(a))});
  })),mat);
 }
 /** A door mirror: a shell with a curved nose and a flat back that holds the glass, on a black foot. */
 function mirror(mats,shell,[x,y,z],[a,b],sign,soft=.61){
  const k=low?16:30,turn=-.16,c=Math.cos(turn),s=Math.sin(turn),sq=(v,e)=>Math.sign(v)*Math.abs(v)**e;
  // u runs outboard. The shell gets slimmer and sweeps back towards its outer end.
  const ring=([d,r])=>Array.from({length:k},(_,i)=>{
   const t=2*pi*i/k,u=r*sq(Math.cos(t),soft-.01),v=r*sq(Math.sin(t),soft+.01),X=a*u,Y=b*(v*(1-.17*u)+.05*u)*(v<0?.94:1),Z=d+(d<.02?.020*u*u*Math.sign(u)+.010*u:0);
   return [x*sign+sign*(X*c-Z*s),y+Y,z+X*s+Z*c];
  });
  const rows=low?[[.036,.90],[.040,.99],[.004,.99],[-.034,.80],[-.052,.40],[-.055,0]]:[[.030,.90],[.039,.925],[.041,.97],[.036,1],[.014,1.005],[-.008,.975],[-.028,.88],[-.043,.70],[-.052,.44],[-.055,.2],[-.0555,0]];
  parts.add(loft(rows.map(ring)),shell);
  parts.add(loft([[.032,.915],[.0325,0]].map(ring)),mats.mirror);
  const arm=(X,Y,Z,h,w)=>Array.from({length:low?8:14},(_,i)=>{const t=2*pi*i/(low?8:14);return [sign*X,Y+h*sq(Math.sin(t),.7),Z+w*sq(Math.cos(t),.7)]});
  parts.add(loft([arm(x-a-.075,y-.046,z+.004,.030,.062),arm(x-a-.02,y-.043,z+.006,.024,.046),arm(x-a*.55,y-b*.62,z+.004,.022,.034)]),mats.black);
 }
 return {low,put,house,frame,moulding,grip,mirror};
}
/** The openings, each a loop of [distance from the centre line of the nose or tail, height]. */
function openings(body){
 const {F,R,Z,B}=ruler(body);
 return {
// Flat along the top, a slanted inner edge, and an outer end that rounds off down to the bumper.
  head:[[F(.388),.579],[F(.374),.584],[F(.380),.612],[F(.404),.704],[F(.415),.717],[F(.55),.727],[F(.66),.729],[Z(-2.02),.722],[Z(-1.955),.702],[Z(-1.912),.668],[Z(-1.890),.632],[Z(-1.888),.612],[Z(-1.905),.603],[F(.66),.588],[F(.52),.580]],
  grille:[[-.290,.580],[0,.577],[.290,.580],[.304,.592],[.327,.706],[.316,.723],[0,.729],[-.316,.723],[-.327,.706],[-.304,.592]],
  middle:[[-.246,.206],[0,.204],[.246,.206],[.262,.220],[.262,.364],[.252,.375],[0,.377],[-.252,.375],[-.262,.364],[-.262,.220]],
  // The outer intakes end before the corner of the car, and their lower outer corner is well rounded.
  duct:[[F(.302),.222],[F(.302),.364],[F(.312),.375],[F(.50),.376],[F(.640),.373],[F(.656),.360],[F(.657),.325],[F(.646),.275],[F(.620),.234],[F(.585),.213],[F(.50),.207],[F(.316),.207]],
  tail:[[R(.5415),.625],[R(.5445),.68],[R(.5535),.76],[R(.568),.82],[R(.588),.866],[R(.618),.889],[R(.655),.898],[R(.70),.902],[B(2.04),.904],[B(1.990),.904],[B(1.982),.9025],[B(1.9805),.896],[B(1.976),.75],[B(1.9735),.625],[B(1.975),.6185],[B(1.982),.617],[R(.70),.6165],[R(.55),.616],[R(.5435),.6165],[R(.5415),.619]],
  // A wide shallow recess, for the long European plate.
  plate:[[-.310,.655],[0,.655],[.310,.655],[.322,.666],[.326,.840],[.315,.852],[0,.854],[-.315,.852],[-.326,.840],[-.322,.666]]
 };
}

export function s4Wall(body){
 const {length:L,spec}=body,{F,R,Z,B}=ruler(body),open=openings(body),A=artwork(4096,1024,0,L,...wallY,spec.color);
 const {fill,line,gradient}=A,gap=seams(A),z=l=>l.map(([a,y])=>[Z(a),y]),f=l=>l.map(([x,y])=>[F(x),y]),r=l=>l.map(([x,y])=>[L-R(x),y]);
 A.ctx.fillStyle=gradient(0,.16,0,1,[[0,'#00000080'],[.14,'#00000030'],[.32,'#00000000'],[.72,'#ffffff06'],[.86,'#ffffff12'],[1,'#ffffff08']]);
 A.ctx.fillRect(0,.1,L,1);
 // Bumper joint under the lamps and up to the front wheel arch.
 gap([...f([[0,.566],[.30,.566],[.62,.572]]),[Z(-1.92),.592],[Z(-1.72),.594],[Z(-1.545),.588]]);
 line(f([[0,.548],[.4,.548],[.66,.552]]),'#ffffff20',.012,.6,{soft:true});
 // The three intakes share one dark lower edge.
 line([...f([[0,.166],[.5,.167],[.70,.174]]),[Z(-1.80),.186]],'#07090c',.016,.1,{soft:true});
 // The panel with the intakes is a part of its own: a fine joint runs round each frame.
 for(const m of [open.duct,open.middle]){
  const xs=m.map(p=>p[0]),a=Math.min(...xs),b=Math.max(...xs),c=(a+b)/2;
  line(m.map(([x,y])=>[Math.max(-.02,c+(x-c)*(1+.038/(b-a))),y+(y>.29?.019:-.019)]),'#05070b',.0030,.1,{soft:true,close:true});
 }
 // Doors, sill and filler flap.
 gap(z([[-.665,.915],[-.70,.76],[-.695,.46],[-.665,.27],[-.58,.236]]));
 gap(z([[.280,.938],[.280,.5],[.274,.27],[.21,.236]]));
 gap(z([[1.085,.960],[1.110,.87],[1.150,.77],[1.152,.705],[1.110,.640],[1.012,.56],[.938,.46],[.908,.36],[.900,.236]]));
 gap(z([[-.93,.268],[0,.262],[.93,.268]]),false);
 for(const c of [.110,.925])scoop(A,Z,c,.876);
 // Shade under the mouldings.
 line(z([[-.65,.452],[.26,.452]]),'#00000040',.014,.5);line(z([[.30,.455],[.885,.455]]),'#00000040',.014,.5);
 for(const [e,tint] of [[.004,'#0a0c10'],[0,'#d6c7a8']])fill(rounded([[-.905-e,.800-e],[-.835+e,.803-e],[-.835+e,.827+e],[-.905-e,.824+e]],.009).map(([a,y])=>[Z(a),y]),tint,.5);
 gap(z([[1.440,.764],[1.555,.765],[1.570,.780],[1.576,.874],[1.563,.889],[1.446,.888],[1.431,.873],[1.426,.779]]),true,true);
 // Joint between wing and bumper, from the lamp to the wheel arch.
 line(z([[1.60,.615],[1.70,.617],[1.98,.617]]),'#05070b',.008,.05);
 // The tailgate goes round the lamp: over its top, down its inner edge and across above the bumper.
 gap([...r([[0,.572],[.455,.573],[.500,.578],[.527,.594],[.5385,.620],[.5415,.68],[.5505,.76],[.565,.821],[.5855,.868],[.617,.8915],[.655,.901],[.70,.905]]),[Z(2.04),.907],[Z(1.992),.907],[Z(1.981),.9085],[Z(1.979),.920],[Z(1.977),.985]]);
 // The lamps, the grille and the intakes are openings: what is behind them is real.
 for(const [name,back] of [['head'],['grille'],['middle'],['duct'],['tail',true],['plate',true]]){
  const p=open[name].map(([s,y])=>[back?Math.min(L+.02,L-s):Math.max(-.02,s),y]);
  A.fill(p,'#07090d',1,{soft:true});line(p,'#07090c',name==='tail'?.005:.0022,.12,{soft:true,close:true});
 }
 return A.textures();
}

export function s4Deck(body){
 const A=artwork(1024,2048,-1,1,...deckZ,body.spec.color),{fill}=A,gap=seams(A);
 for(const m of [1,-1]){
  const f=l=>l.map(([x,z])=>[m*x,z]);
  gap(f([[.690,-1.99],[.706,-1.90],[.728,-1.78],[.752,-1.5],[.760,-1.1],[.745,-.85]]));
 }
 fill([[-.80,-.76],[-.5,-.95],[0,-1.06],[.5,-.95],[.80,-.76],[.80,-.5],[-.80,-.5]],'#0a0b0d',.12);
 fill([[-1,2.05],[1,2.05],[1,2.128],[-1,2.128]],'#0b0d10',.2);
 return A.textures();
}

// The side glass: the frame as a whole and the three panes in it, corners [z, y, radius].
const s4Glass={
 frame:[[-.728,.922,.014],[-.47,1.075,.12],[-.17,1.252,.13],[.07,1.308,.10],[.40,1.332,.12],[.95,1.328,.15],[1.36,1.316,.10],[1.487,1.303,.075],[1.752,1.000,.026],[1.742,.976,.02],[1.2,.966,.2],[.4,.946,.2]],
 panes:[[[-.545,.957,.012],[-.43,1.055,.05],[-.14,1.228,.13],[.07,1.283,.09],[.225,1.298,.014],[.225,.966,.014]],
  [[.335,.970,.014],[.335,1.305,.014],[.55,1.310],[.888,1.306,.018],[1.008,.988,.018]],
  [[1.135,.991,.018],[1.017,1.301,.018],[1.34,1.292,.08],[1.462,1.277,.06],[1.702,1.004,.022]]]
};
export function s4Side(body){
 const A=artwork(2048,512,...sideZ,...sideY,body.spec.color),{fill,line,gap}=A;
 fill(rounded(s4Glass.frame),'#07090b',.34);
 for(const pane of s4Glass.panes)fill(rounded(pane),'#0a0f12',1);
 fill([[-.70,.930],[-.50,1.050],[-.50,.945]],'#0b0d10',.2);
 line(rounded(s4Glass.frame),'#aab1b6',.0085,.45,{close:true});
 gap([[.280,.92],[.280,1.32]],false);gap([[.962,1.32],[1.072,.99],[1.085,.94]],true);
 // The rear screen wraps round the corner; the tailgate shuts along its edge.
 fill([[1.676,1.40],[1.676,1.300],[1.808,1.178],[1.946,1.050],[2.040,.95],[2.2,.95],[2.2,1.4]],'#080a0c',.45);
 gap([[1.664,1.318],[1.676,1.300],[1.808,1.178],[1.946,1.050],[2.036,.955]],false);
 return A.textures();
}

export function s4Roof(body,kind,n){
 const A=artwork(1024,512,0,n,0,1,body.spec.color),{fill,line,gap}=A;
 fill([[-.02,-.02],[-.02,.945],[2.05,.915],[2.05,-.02]],'#090b0e',.3);fill([[.08,-.02],[.08,.88],[.15,.90],[1.93,.87],[2.0,.84],[2.0,-.02]],'#0a0f12',1);
 // Steel roof with a small glass sunroof over the front seats.
 fill([[3.15,-.02],[3.15,.47],[3.25,.53],[4.1,.53],[4.2,.47],[4.2,-.02]],'#07090b',.3);fill([[3.2,-.02],[3.2,.44],[3.29,.49],[4.06,.49],[4.15,.44],[4.15,-.02]],'#0a0f12',1);
 line([[2.3,.93],[7.0,.93]],'#05070b',.012,.1);
 // All glass, edge to edge, with a printed black border.
 fill([[7.05,-.02],[7.05,1.02],[10.02,1.02],[10.02,-.02]],'#080a0c',.45);fill([[7.18,-.02],[7.18,.90],[7.28,.935],[9.70,.955],[9.84,.93],[9.84,-.02]],'#0a0f12',1);
 for(let i=0;i<14;i++)line([[7.5+i*.145,0],[7.5+i*.145,.84]],'#4a332780',.012,1);
 gap([[7.0,-.02],[7.0,.92],[7.08,1]],false);
 return A.textures();
}

/** The badges on one picture: four rings on the left half, "S4" and "quattro" on the right. */
export function s4Emblem(label){
 const m=label(1024,512,c=>{
  c.clearRect(0,0,1024,512);
  const rings=(w,col,dy)=>{c.lineWidth=w;c.strokeStyle=col;for(let i=0;i<4;i++){c.beginPath();c.arc(97+i*106,256+dy,72,0,2*pi);c.stroke()}};
  rings(26,'#50575d',4);rings(20,'#e6eaed',0);rings(5,'#ffffff',-3);
  // A tall red blade, and low, broad letters that start in front of it.
  c.save();c.translate(560,40);c.transform(1,0,-.28,1,50,0);
  c.fillStyle='#7d0c12';c.fillRect(0,8,150,172);c.fillStyle='#d21822';c.fillRect(0,8,150,160);
  c.font='bold 150px Arial';c.textBaseline='alphabetic';
  for(const [d,col] of [[6,'#3d4348'],[0,'#dfe4e7']])for(const [w,x] of [['S',92],['4',246]]){c.save();c.translate(x+d,176+d);c.scale(1.36,1);c.fillStyle=c.strokeStyle=col;c.lineWidth=5;c.fillText(w,0,0);c.strokeText(w,0,0);c.restore()}
  c.restore();
  c.font='italic bold 104px Arial';for(const [d,col] of [[4,'#4e565c'],[0,'#dfe5e8']]){c.fillStyle=col;c.fillText('quattro',566+d,420+d,390)}
 });
 m.transparent=true;m.side=T.DoubleSide;m.userData.old=picture.s4;return m;
}
export const picture={rings:[0,.32,.5,.68],s4:[.52,.56,.99,.98],quattro:[.53,.09,.98,.45]};

// One material for the reflectors, the lamp floors and the tail lenses. The third coordinate
// says what a surface is: 0 low beam, 1 high beam, 2 lamp floor, 3 tail lens.
// `look` is what differs between two cars: the shading of the lamp floor and of the tail lens.
/** The lamp floor: dark smoked metal round the bowls [s, height, radius], ribbed clear indicator from `outer` on with an amber bulb. */
export const bezel=(bowls,outer,[bx,by],tone=.17)=>`
    float outer=smoothstep(${outer-.004},${outer+.004},p.x+.10*(p.y-.65));
    float ribs=.5+.5*cos(p.x*560.)*(1.-smoothstep(.002,.007,fwidth(p.x)));
    // The bowls keep the light off the floor around them.
    float shade=1.;${bowls.map(([s,y,r])=>`shade*=mix(.18,1.,smoothstep(${r.toFixed(3)},${(r*1.55).toFixed(4)},length(p-vec2(${s.toFixed(4)},${y}))));`).join('')}
    vec2 bulb=(p-vec2(${bx},${by}))*34.;
    vec3 smoked=(${tone.toFixed(3)}*silver+.006*day)*shade;
    vec3 corner=mix(silver*.52+day*.03,vec3(.86,.30,.03)*day*.8,.8*exp(-dot(bulb,bulb)))*(.45+.62*ribs);
    float wall=exp(-abs(p.x+.10*(p.y-.65)-${outer.toFixed(3)})*420.);
    outgoingLight=mix(smoked,corner,outer)*(1.-.75*wall)+vec3(1.,.95,.86)*beam*.05;
`;
// The facelift lamp of 1999: bright metal all over. From the inside: a faceted main beam reflector,
// a plate round the xenon ball, and a clear ribbed indicator with an amber bulb. Below .5 m it is the fog lamp.
const s4Lamp={ball:[.612,.655],main:[.482,.650],turn:.722,fog:.632};
const s4Floor=`
    vec2 c=p-vec2(${s4Lamp.main[0]},${s4Lamp.main[1]}),a=p-vec2(${s4Lamp.ball[0]},${s4Lamp.ball[1]});
    float soft=max(fwidth(p.x),.0008),lean=p.x-.10*(p.y-.65);
    float plate=smoothstep(.548-soft,.548+soft,lean),turn=smoothstep(${s4Lamp.turn}-soft,${s4Lamp.turn}+soft,lean);
    // Facets: broad steps across the reflector, each with its own piece of sky.
    vec2 cell=vec2(floor(c.x*62.),floor(c.y*34.+.5));float chance=fract(sin(dot(cell,vec2(12.99,78.23)))*43758.5);
    float sharp=1.-smoothstep(.004,.012,soft);chance=mix(.5,chance,sharp);
    float hollow=smoothstep(.0,.085,length(c*vec2(1.,1.25)));
    vec3 mirror=vec3(.93,.97,1.)*day;
    // What the curved metal shows: dark road in the lower half of a hollow, sky in the upper one.
    vec3 bent=incident(normalize(ray+vec3((chance-.5)*1.1-c.x*9.,-c.y*16.+(chance-.5)*.7,.3)),2.4);
    float curve_=smoothstep(.055,-.045,c.y+.018*sin(c.x*55.));
    vec3 main=mirror*(.05+.16*hollow+.62*curve_*curve_*(.45+.75*chance))+.62*bent;
    main=mix(main,mirror*.62+.2*bent,.85*(1.-smoothstep(.013,.013+soft,length(c))));main*=1.-.6*exp(-pow((length(c)-.017)*260.,2.));
    main*=1.-.55*(1.-smoothstep(.0015,.004+soft,abs(abs(c.y)-.052)));
    vec3 round_=mirror*(.30+.34*smoothstep(.06,-.06,a.y))*mix(.35,1.,smoothstep(.052,.070,length(a)))+.35*scene;
    vec2 bulb=(p-vec2(.795,.655))*vec2(30.,34.);
    float ribs=mix(.5,.5+.5*cos(p.x*420.),1.-smoothstep(.002,.006,fwidth(p.x)));
    vec3 side=mix(mirror*(.22+.36*ribs*(.6+.5*smoothstep(.70,.61,p.y)))+.28*scene,vec3(.95,.36,.03)*day*.75,.85*exp(-dot(bulb,bulb)));
    vec3 all=mix(mix(main,round_,plate),side,turn);
    all*=1.-.65*(1.-smoothstep(.001,.0025+soft,abs(lean-.548)))-.65*(1.-smoothstep(.001,.0025+soft,abs(lean-${s4Lamp.turn})));
    all+=vec3(1.,.96,.88)*beam*(.10+.55*exp(-dot(c,c)*420.)*(1.-plate));
    // The fog lamp: a small ribbed bowl.
    if(p.y<.5){
     vec2 o=p-vec2(${s4Lamp.fog},.3395);float d=length(o)/.0225;
     all=mix(mirror*(.10+.50*smoothstep(.25,1.,d)*(.6+.4*smoothstep(.02,-.02,o.y)))+.35*scene+mirror*.5*exp(-d*d*22.),vec3(.012)*day+.12*scene,smoothstep(.93,1.02,d))+vec3(1.,.95,.84)*beam*.5*exp(-d*d*2.);
    }
    outgoingLight=all;
`;
const s4Look={key:'s4-optics',floor:s4Floor,tail:`
    // Two chambers. The one at the back holds a red lamp, a smoky indicator, a clear reversing lamp
    // and a ribbed red foot; the one round the corner is a red mosaic. p.x runs from the lowest inner
    // corner outwards in metres, p.y is the height, and lens.z grows from 3 at the rim inwards.
    float rim=(k-3.)*.05,fw=max(.0006,max(fwidth(p.y),fwidth(p.x)));
    // What lies behind the lens shifts with the point of view: m is what the eye meets 45 mm further in.
    vec3 ax=dFdx(-vViewPosition),ay=dFdy(-vViewPosition),ca=cross(ay,normal),cb=cross(normal,ax);
    float area=dot(ax,ca);vec3 eyeward=normalize(geometryViewDir);
    vec3 alongX=(ca*dFdx(p.x)+cb*dFdy(p.x))/area,alongY=(ca*dFdx(p.y)+cb*dFdy(p.y))/area;
    vec2 m=p-clamp(vec2(dot(eyeward,alongX),dot(eyeward,alongY))/max(.35,abs(dot(eyeward,normal))),-1.6,1.6)*.045;
    // The inner edge leans outwards and turns over at the top; the windows follow it.
    float bend=max(0.,p.y-.80),x=p.x-.084*(p.y-.617)-6.3*bend*bend,y=p.y;
    float across=p.x-.084*(p.y-.617);
    float side=smoothstep(-fw,fw,across-.226),foot=1.-smoothstep(-fw,fw,y-.704),top=smoothstep(-fw,fw,y-.814);
    float inside=smoothstep(-fw,fw,x-.011)*(1.-side);
    float clearLamp=inside*smoothstep(-fw,fw,y-.708)*(1.-smoothstep(-fw,fw,y-.751));
    float smoky=inside*smoothstep(-fw,fw,y-.762)*(1.-smoothstep(-fw,fw,y-.811));
    // Prisms: fine squares, long ribs in the foot, broken streaks in the reversing lamp.
    vec2 size=mix(vec2(205.,205.),vec2(26.,150.),foot*(1.-side));size=mix(size,vec2(58.,265.),clearLamp);size=mix(size,vec2(188.,180.),side);
    vec2 uv=vec2(x,y)*size;
    float ribbed=step(.5,foot*(1.-side)+clearLamp);
    uv.x+=ribbed*fract(sin(floor(uv.y)*91.7)*437.5)*3.;
    vec2 cell=floor(uv),f=abs(fract(uv)-.5)*2.;
    vec2 blur=fwidth(vec2(x,y))*size;float sharp=1.-smoothstep(.22,.75,max(blur.x,blur.y));
    float chance=fract(sin(dot(cell,vec2(12.99,78.23)))*43758.5),other=fract(chance*57.3);
    // Along a rib the light flows on from one piece to the next instead of stopping at a joint.
    float next=fract(sin(dot(cell+vec2(1.,0.),vec2(12.99,78.23)))*43758.5),flow=fract(uv.x);
    chance=mix(chance,mix(chance,next,flow*flow*(3.-2.*flow)),ribbed);
    other=mix(other,1.-chance,ribbed);f.x*=1.-ribbed;
    float groove=mix(.80,(1.-.42*smoothstep(.35,1.,f.y))*(1.-.32*smoothstep(.5,1.,f.x)),sharp);
    chance=mix(.5,chance,sharp);other=mix(.5,other,sharp);
    // Every prism mirrors a piece of the surroundings of its own.
    vec3 glint=incident(normalize(ray+vec3(chance-.5,other-.35,.5-chance*other)*.9*sharp),2.4);
    float sky=clamp(dot(glint,vec3(.35)),0.,1.4);
    vec2 a=(m-vec2(.120,.862))*vec2(8.,24.),b=(m-vec2(.115,.655))*vec2(8.,22.),c=(m-vec2(.115,.786))*vec2(17.,30.),w=(m-vec2(.110,.730))*vec2(11.,34.);
    float bowlA=exp(-dot(a,a)),bowlB=exp(-dot(b,b)),bulb=exp(-dot(c,c)),bowlC=exp(-dot(w,w));
    // A bright ring of the upper reflector shows as an arc.
    float arc=exp(-pow((length((m-vec2(.115,.835))*vec2(1.,1.9))-.085)*48.,2.));
    float upper=day*(.22+.34*bowlA+.26*arc+.20*chance)+.20*sky;
    float lower=day*(.10+.52*bowlB*(.25+1.3*chance)+.12*chance)+.07*sky;
    float flank=day*(.13+.34*smoothstep(.66,.87,y)+.34*chance*chance)+.16*sky*smoothstep(.62,.82,y);
    float light=mix(mix(mix(day*.20,upper,top),lower,foot),flank,side)*groove;
    vec3 ruby=mix(vec3(.66,.003,.013),vec3(.72,.010,.028),max(top,side*smoothstep(.70,.86,y)))*light+vec3(.022,0.,.001)*day;
    ruby+=vec3(1.,.020,.012)*groove*(beam*(.07+.55*bowlB+.16*side*(.5+chance))+brake*(.07+1.9*bowlA+.16*bowlB+.24*side*(.5+chance)));
    vec3 dusk=mix(vec3(.50,.085,.055),vec3(.95,.27,.03),clamp(bulb*1.1,0.,1.))*(day*(.20+.42*bulb+.26*chance)+.15*sky)*groove+vec3(.9,.03,.01)*(beam*.06+brake*.14);
    float streak=mix(.42,.06+1.35*chance*chance,sharp);
    vec3 clear=vec3(.80,.80,.78)*day*streak*(.42+.75*bowlC)*groove+mix(glint,vec3(sky),.8)*(.08+.30*other)+vec3(1.,.98,.93)*s4Lights.z*(.45+1.6*bowlC)*(.6+.8*chance)*groove;
    vec3 lamp=mix(mix(ruby,dusk*.85,smoky),clear,clearLamp);
    // Welded seams between the chambers, and a plain smooth border all round.
    float seams=exp(-abs(y-.7575)*420.)*(1.-side)*.45+exp(-abs(y-.7055)*900.)*(1.-side)*.4+exp(-abs(y-.8125)*900.)*(1.-side)*.35+exp(-abs(across-.226)*650.)*.40;
    lamp*=1.-min(.55,seams)*(1.-clearLamp);
    float border=1.-smoothstep(.0055,.0085,rim);
    lamp=mix(lamp,vec3(.40,.012,.024)*day*.42+vec3(.5,.01,.008)*(beam*.10+brake*.22)+.05*scene,border);
    // The polished outer skin.
    outgoingLight=lamp+.035*scene+.62*scene*pow(1.-abs(dot(normal,eyeward)),3.5);
`};
export function optics(lights,look=s4Look){
 const m=finish(new T.MeshPhongMaterial({side:T.DoubleSide,shininess:110}),'alloy');
 m.defines={NO_SNOW:1};
 const before=m.onBeforeCompile;
 m.customProgramCacheKey=()=>look.key;
 m.onBeforeCompile=(sh,r)=>{
  before.call(m,sh,r);
  sh.uniforms.s4Lights=lights;
  sh.vertexShader='attribute vec3 optic;varying vec3 lens;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlens=optic;');
  sh.fragmentShader='varying vec3 lens;uniform vec3 s4Lights;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
   float k=lens.z;vec2 p=lens.xy;
   float beam=smoothstep(.13,.96,s4Lights.y),brake=smoothstep(.25,1.,s4Lights.x);
   float day=clamp(irradiance.g*.64,.025,1.);
   vec3 ray=inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix);
   vec3 scene=incident(ray,2.4);
   vec3 silver=vec3(.94,.97,1.)*day*(.05+.36*smoothstep(-.19,.25,ray.y))+.35*scene;
   if(k<1.5){
    // A deep mirror bowl. Little daylight gets to its bottom, the rim is bright.
    float d=length(p);
    vec3 surface=(.62*silver+.55*scene)*mix(.20,.95,smoothstep(.25,.98,d));
    if(k<.5){
     // Projector: a dark glass ball in a bright ring.
     vec3 ball=vec3(.012,.020,.034)*day+.30*scene+day*.9*exp(-150.*dot(p-vec2(.14,.20),p-vec2(.14,.20)));
     surface=mix(ball,surface*mix(.35,1.,smoothstep(.56,.70,d)),smoothstep(.52,.56,d));
     surface+=silver*.8*exp(-pow((d-.58)*38.,2.));
    }else surface+=day*.55*exp(-90.*dot(p,p))+vec3(.55,.62,.70)*day*.10*exp(-9.*dot(p,p));
    surface+=vec3(1.,.96,.88)*beam*(k<.5?3.2:.7)*exp(-d*d*(k<.5?5.:3.));
    outgoingLight=surface*(1.-.6*smoothstep(1.02,1.09,d));
    ${look.reflector??''}
   }else if(k<2.5){${look.floor}}else{${look.tail}}
   #include <opaque_fragment>
  `);
 };
 return m;
}

/** Tools for everything set into an opening of the body: frames, bars, reflectors, lenses. */
export function lampKit(parts,body){
 const low=detail.grid<1;
 const clear=finish(new T.MeshPhongMaterial({color:0x82919c,side:T.DoubleSide,transparent:true,opacity:.17,depthWrite:false,shininess:220}),'clear');
 clear.defines={NO_SNOW:1};clear.forceSinglePass=true;
 // Distances left of the middle are negative.
 const at=(s,y,d,rear)=>{const a=Math.abs(s),p=body.surf(rear?body.length-a:a,y,d);return [(s<0?-1:1)*p[0],y,p[2]]};
 const form=(loop,sign,rear)=>{
  const pts=loop.map(([s,y])=>new T.Vector3(s*sign,y,0)),path=new T.CatmullRomCurve3(pts,true,'centripetal').getPoints(loop.length*(low?2:4)).slice(0,-1);
  const xs=path.map(p=>p.x),ys=path.map(p=>p.y),cx=(Math.min(...xs)+Math.max(...xs))/2,cy=(Math.min(...ys)+Math.max(...ys))/2;
  // Every ring keeps an even distance from the edge, so long narrow openings get narrow frames.
  const w=(Math.max(...xs)-Math.min(...xs))/2,h=(Math.max(...ys)-Math.min(...ys))/2;
  return (profile,m,tag)=>parts.add(loft(profile.map(([inset,d])=>path.map(p=>{
   const s=cx+(p.x-cx)*Math.max(0,1-inset/w),y=cy+(p.y-cy)*Math.max(0,1-inset/h);
   return [...at(s,y,d*.001,rear),Math.abs(s),y];
  })),tag),m);
 };
 const row=(from,to,y,d,h=0)=>Array.from({length:low?9:17},(_,i)=>at(from+(to-from)*i/(low?8:16),y+h,d));
 /** A flat bar across an opening: face, and a top that runs back into it. */
 const bar=(m,from,to,y,t,d,deep)=>{parts.strip(m,row(from,to,y,d,t),row(from,to,y,d,-t));parts.strip(m,row(from,to,y,d-deep,t),row(from,to,y,d,t));parts.strip(m,row(from,to,y,d,-t),row(from,to,y,d-deep,-t))};
 /** A round reflector at distance s and height y. */
 function bowl(lens,sign,id,s,y,rx,ry){
  const section=(id?low?[[0,46],[.5,38],[.96,8],[1.07,12],[1.09,62]]:[[0,34],[.10,37],[.13,48],[.35,45],[.6,35],[.82,21],[.95,10],[1,7],[1.05,9],[1.08,15],[1.09,62]]
   :low?[[0,16],[.5,28],[.6,40],[.96,8],[1.07,12],[1.09,62]]:[[0,16],[.2,17.5],[.38,22],[.5,29],[.55,36],[.60,36],[.80,22],[.95,10],[1,7],[1.05,9],[1.08,15],[1.09,62]]),n=low?18:32;
  parts.add(loft(section.map(([r,d])=>Array.from({length:n},(_,i)=>{
   const a=2*pi*i/n,u=r*Math.cos(a),v=r*Math.sin(a),p=at(sign*(s+rx*u),y+ry*v,-.004);
   p[2]+=d*.001;return [...p,u,v];
  })),id),lens);
 }
 /**
  * The lens of a lamp. It turns the corner of the car, so it is a grid that follows the body closely.
  * It bulges by `out` within `edge` of its rim. With `inner` the picture is measured from its inner edge.
  */
 function cover(lens,loop,sign,{out=.0085,edge:soft=.014,inner=false,rear=true}={}){
  const edge=new T.CatmullRomCurve3(loop.map(([s,y])=>new T.Vector3(s,y,0)),true,'centripetal').getPoints(120),u0=Math.min(...edge.map(p=>p.x))+.0006,u1=Math.max(...edge.map(p=>p.x))-.0006;
  const cols=low?14:34,rows=low?6:12,mesh=[];
  for(let i=0;i<=cols;i++){
   const t=i/cols,s=u0+(u1-u0)*(t*t*(3-2*t)*.6+t*.4),cut=[];
   for(let j=1;j<edge.length;j++){const a=edge[j-1],b=edge[j];if((a.x<s)!==(b.x<s))cut.push(a.y+(b.y-a.y)*(s-a.x)/(b.x-a.x))}
   const y0=Math.min(...cut),y1=Math.max(...cut);
   mesh.push(Array.from({length:rows+1},(_,j)=>{
    const v=j/rows,e=v*v*(3-2*v)*.5+v*.5,y=y0+(y1-y0)*e,rim=Math.min(s-u0,u1-s,y-y0,y1-y);
    return [...at(sign*s,y,.001+out*Math.sqrt(1-(1-Math.min(1,rim/soft))**2),rear),inner?s-u0:s,y,inner?3+Math.min(.02,Math.max(0,rim))*20:3];
   }));
  }
  const pos=[],coords=[],index=[],n=rows+1;
  for(const column of mesh)for(const q of column){pos.push(q[0],q[1],q[2]);coords.push(q[3],q[4],q[5])}
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){const a=i*n+j;index.push(...((sign>0)===rear?[a,a+n,a+1,a+1,a+n,a+n+1]:[a,a+1,a+n,a+1,a+n+1,a+n]))}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  if(rear)g.setAttribute('optic',new T.Float32BufferAttribute(coords,3));
  g.setIndex(index);g.computeVertexNormals();parts.add(g,lens);
 }
 return {low,clear,at,form,bar,bowl,cover};
}

function*s4Lamps(parts,mats,body,lights){
 const {paint,dark,frame,black}=mats,open=openings(body),lens=optics(lights),{F}=ruler(body),{low,clear,at,form,bar,bowl,cover}=lampKit(parts,body);
 const grille=form(open.grille,1);
 grille([[-.008,-4],[-.007,5],[-.002,10],[.003,9],[.006,3],[.007,-9]],frame);
 grille([[.006,-4],[.014,-32],[1,-34]],dark);
 // Bright uprights in front of thin black slats.
 for(let i=0;i<9;i++){
  const y=.590+i*.0153,edge=.300+(y-.578)*.19;
  bar(black,-edge,edge,y,.0014,-.004,.018);
 }
 for(let i=-7;i<=7;i++){
  const s=i*.0405,line=d=>[.582,.60,.625,.65,.675,.70,.724].map(y=>at(s,y,d));
  parts.strip(mats.rail,line(.004).map(([x,y,z])=>[x-.0021,y,z]),line(.004).map(([x,y,z])=>[x+.0021,y,z]));
  if(!low)for(const m of [-1,1])parts.strip(black,line(m<0?-.012:.0038).map(([x,y,z])=>[x+m*.0017,y,z]),line(m<0?.0038:-.012).map(([x,y,z])=>[x+m*.0017,y,z]));
 }
 yield;
 // The number plate sits in a shallow recess of the tailgate, lit by two small lamps under its upper edge.
 const pocket=form(open.plate,1,true);
 pocket([[-.004,-3],[0,1],[.003,.5],[.007,-5],[.016,-13],[.030,-15],[1,-15]],paint);
 for(const x of [-.13,.13]){const p=at(x,.838,-.010,true);parts.box(mats.frame,p,[.045,.007,.012],.003)}
 {const p=at(0,.818,-.013,true);parts.add(new T.CylinderGeometry(.0085,.0095,.006,low?10:20),mats.chrome,p,[pi/2,0,0]);parts.box(dark,[p[0],p[1],p[2]+.003],[.0022,.009,.002])}
 // The four rings stand in front of the bars.
 for(let i=0;i<4;i++){
  const p=at((i-1.5)*.057,.652,.013);
  parts.add(new T.TorusGeometry(.0390,.0056,low?5:8,low?20:40),mats.chrome,p,[-.10,0,0]);
 }
 const middle=form(open.middle,1);
 // Every intake has a raised painted frame, a bar across the middle and a black mesh.
 const collar=[[-.015,-5],[-.012,4],[-.006,7],[.001,6],[.005,0],[.008,-12]],slats=[.226,.246,.266,.322,.341,.360];
 const mesh=(from,to,ys)=>{
  for(const y of ys)bar(black,from,to(y),y,.0018,-.014,.012);
  if(!low)for(let i=1,n=Math.round(Math.abs(to(.34)-from)/.030);i<n;i++){const s=from+(to(.34)-from)*i/n;for(const [a,b] of [[.212,.286],[.306,.372]]){if(a<.3&&Math.abs(s)>Math.abs(to(.226)))continue;const l=w=>[a,b].map(y=>{const p=at(s,y,-.016);return [p[0]+w,p[1],p[2]]});parts.strip(black,l(-.0016),l(.0016))}}
 };
 middle(collar,paint);middle([[.006,-6],[.012,-40],[1,-44]],dark);
 bar(paint,-.260,.260,.296,.009,.003,.03);
 mesh(-.256,()=>.256,slats);
 for(const sign of [-1,1]){
  yield;
  const lamp=form(open.head,sign);
  lamp([[-.002,-8],[-.001,1.5],[.001,2],[.004,-12]],dark);
  lamp([[.002,-2],[.006,-16],[.010,-52],[.024,-66],[1,-68]],lens,2);
  lamp([[0,2],[.007,6],[.022,9],[.05,10],[1,10]],clear);
  const duct=form(open.duct,sign);
  duct(collar,paint);duct([[.006,-6],[.012,-40],[1,-44]],dark);
  bar(paint,sign*F(.300),sign*F(.652),.296,.009,.003,.03);
  mesh(sign*F(.308),y=>sign*F(y>.3?.560:y>.24?.622:.600),slats);
  // The xenon ball in its ring, and a fog lamp in a black housing at the outer end of the intake.
  bowl(lens,sign,0,s4Lamp.ball[0],s4Lamp.ball[1],.050,.052);
  const fog=(a,b,c,d)=>form(rounded([[F(a),c],[F(b),c],[F(b),d],[F(a),d]],.014),sign);
  fog(.562,.650,.308,.371)([[0,-30],[.001,-7],[.004,-6],[1,-8]],black);
  const eye=fog(.592,.640,.317,.362);
  eye([[-.002,-9],[0,-3],[.002,-3],[.004,-6]],mats.dark);eye([[.003,-5],[.007,-5.5],[1,-6]],lens,2);eye([[0,-3],[.008,1],[1,2]],clear);
  const tail=form(open.tail,sign,true);
  tail([[-.003,-8],[-.0015,1.5],[.001,2],[.003,-8]],dark);
  cover(lens,open.tail,sign,{out:.011,edge:.020,inner:true});
 }
}

/** The six-arm Avus wheel: one casting with six rounded windows, dished towards the hub. */
export function*avus(wheel,side,mats){
 const low=detail.grid<1,R=.236,n=low?30:60,{alloy,dark,disc,chrome}=mats;
 const face=new T.Shape();face.absarc(0,0,R-.012,0,2*pi);
 for(let i=0;i<6;i++){
  // A window is narrow at the hub and broad at the rim, the arm between two of them flares both ways.
  const a=(i+.5)*pi/3,P=(r,t)=>new T.Vector2(r*Math.cos(a+t),r*Math.sin(a+t)),hole=new T.Path();
  hole.moveTo(...P(.084,-.17));hole.quadraticCurveTo(...P(.072,0),...P(.084,.17));
  hole.bezierCurveTo(...P(.12,.30),...P(.155,.32),...P(.184,.355));hole.quadraticCurveTo(...P(.206,.385),...P(.209,.29));
  hole.quadraticCurveTo(...P(.213,0),...P(.209,-.29));hole.quadraticCurveTo(...P(.206,-.385),...P(.184,-.355));
  hole.bezierCurveTo(...P(.155,-.32),...P(.12,-.30),...P(.084,-.17));face.holes.push(hole);
 }
 yield;
 const g=new T.ExtrudeGeometry(face,{depth:.020,bevelEnabled:true,bevelThickness:.006,bevelSize:.0045,bevelSegments:low?1:2,curveSegments:low?4:7}),p=g.getAttribute('position');
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),r=Math.hypot(x,y);
  // Shape plane to wheel plane; the arms swell out between hub and rim.
  const out=p.getZ(i)-.020+.080+.013*Math.sin(pi*Math.min(1,Math.max(0,(r-.05)/.19)));
  p.setXYZ(i,side*out,y,side*-x);
 }
 yield;wheel.add(toCreasedNormals(g,.7),alloy);yield;
 // A shallow groove along the middle of every arm.
 for(let i=0;i<6;i++){
  const a=i*pi/3,q=(r,w)=>[side*(.0868+.013*Math.sin(pi*(r-.05)/.19)),r*Math.sin(a)+w*Math.cos(a),-side*(r*Math.cos(a)-w*Math.sin(a))];
  if(!low)wheel.strip(mats.steel,[.098,.13,.16,.188].map((r,j)=>q(r,-[.002,.004,.006,.009][j])),[.098,.13,.16,.188].map((r,j)=>q(r,[.002,.004,.006,.009][j])));
 }
 const rim=[[R-.004,.086],[R+.004,.102],[R-.003,.110],[R-.013,.104],[R-.019,.084]],barrel=[[R-.017,.09],[R-.022,.06],[R-.03,-.08]];
 const ring=(l,m)=>wheel.add(new T.LatheGeometry(l.map(([r,d])=>new T.Vector2(r,side*d)),n),m,null,[0,0,-pi/2]);
 ring(barrel,mats.barrel);ring(rim,alloy);
 wheel.add(new T.CylinderGeometry(.160,.160,.012,n),disc,[side*.03,0,0],[0,0,pi/2]);
 wheel.add(new T.CylinderGeometry(R-.018,R-.018,.004,n),dark,[side*.008,0,0],[0,0,pi/2]);
 for(let i=0;i<5;i++){
  const a=2*pi*i/5+.3,y=.056*Math.cos(a),z=.056*Math.sin(a);
  wheel.add(new T.CylinderGeometry(.0115,.0115,.004,low?7:12),dark,[side*.0885,y,z],[0,0,pi/2]);
  if(!low)wheel.add(new T.CylinderGeometry(.008,.008,.006,6),chrome,[side*.0885,y,z],[0,0,pi/2]);
 }
 wheel.add(new T.CylinderGeometry(.034,.037,.012,low?14:32),alloy,[side*.090,0,0],[0,0,-side*pi/2]);
 const cap=new T.CircleGeometry(.030,low?12:32),uv=cap.getAttribute('uv');for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)/2);
 wheel.add(cap,mats.emblem,[side*.0966,0,0],[0,side*pi/2,0]);
}

/** An open sheet through rows of points. */
function sheet(rows){
 const n=rows[0].length,index=[],g=new T.BufferGeometry();
 for(let k=1;k<rows.length;k++)for(let i=1;i<n;i++){const d=k*n+i,c=d-1,b=d-n,a=b-1;index.push(a,c,b,b,c,d)}
 g.setAttribute('position',new T.Float32BufferAttribute(rows.flat(2),3));g.setIndex(index);g.computeVertexNormals();return g;
}
// The rear bumper from above at its widest, from the wheel arch to the middle.
const bumperPlan=[[.862,1.60],[.858,1.67],[.848,1.78],[.827,1.90],[.790,2.01],[.735,2.095],[.655,2.158],[.52,2.212],[.32,2.256],[.15,2.276],[0,2.281]];
// Where the twin pipes leave: middle, half width, and how high the cut-out reaches.
const outlet={x:-.415,w:.098,y:.338,pipes:[-.456,-.374],height:.279};
/** The rear bumper: a skin of its own with a shelf on top, round corners and a lower edge well under the car. */
function*s4Bumper(parts,mats,body){
 const {sz}=body,low=detail.grid<1,axle=body.spec.axles[1],edge=body.spec.arch+.004;
 const path=new T.CatmullRomCurve3(bumperPlan.map(([x,z])=>new T.Vector3(x,0,z)),false,'centripetal');path.arcLengthDivisions=600;
 // [how far in from the widest line, height above the upper edge or an absolute height].
 const profile=[[.085,.005],[.052,.004],[.034,.001],[.026,-.002],[.019,-.0055],[.013,-.0105],[.008,-.017],[.0035,-.026],[.001,-.036],[0,0,.525],[.003,0,.492],[.011,0,.458],[.024,0,.424],[.031,0,.410],[.033,0,.405],[.042,0,.401],[.042,0,.394],[.0365,0,.389],[.048,0,.370],[.066,0,.345],[.088,0,.322],[.112,0,.303],[.136,0,.291],[.160,0,.285],[.24,0,.292]].filter((_,i)=>!low||[0,2,4,6,8,9,11,12,18,20,22,23,24].includes(i));
 // Even steps, and a few more where the edge of the cut-out is steep.
 const steps=Array.from({length:(low?18:52)+1},(_,i)=>i/(low?18:52)),find=x=>{let a=0,b=1;for(let i=0;i<20;i++){const m=(a+b)/2;path.getPointAt(m).x>x?a=m:b=m}return a};
 for(const d of low?[-1,-.9,0,.9,1]:[-1.01,-1,-.99,-.96,-.9,-.8,-.6,.6,.8,.9,.96,.99,1,1.01])steps.push(find(-outlet.x+d*outlet.w));
 steps.sort((a,b)=>a-b);
 const shelf=profile.findIndex(p=>p[2]),column=(u,sign)=>{
  const p=path.getPointAt(u),t=path.getTangentAt(u),l=Math.hypot(t.x,t.z),nx=u===1?0:t.z/l,nz=u===1?1:-t.x/l;
  const d=Math.abs(sign*p.x-outlet.x)/outlet.w,top=.571+.047*step(p.x,.488,.548);
  return {sign,x:p.x,z:p.z,nx,nz,top,notch:d<1?.284+(outlet.y-.284)*(1-d**3.2)**.42:0,low:1-step(p.z,1.70,2.12),own:step(p.z,1.68,1.88),corner:.52+.48*2*Math.abs(nx*nz)};
 };
 const cells=[...steps.map(u=>[u,-1]),...steps.slice(0,-1).reverse().map(u=>[u,1])];
 const point=(c,k)=>{
  const [inset,dy,fix]=profile[k];
  const free=fix?fix-c.low*(.43-Math.min(.43,fix))*.45:c.top+dy,y=Math.max(free,c.notch),i=inset*(k<shelf?c.own:c.corner),q=[c.x-c.nx*i,c.z-c.nz*i];
  // At the arch it is flush with the wing, and cut along the wheel opening.
  const z=Math.max(c.z,axle+Math.sqrt(Math.max(0,edge**2-(y-body.spec.radius)**2)));
  const s=body.surf(sz(z),Math.min(y,c.top),.003);
  return [c.sign*(s[0]+(q[0]-s[0])*c.own),y,s[2]+(q[1]-s[2])*c.own];
 };
 yield;
 const skin=sheet(profile.map((_,k)=>cells.map(([u,sign])=>point(column(u,sign),k)))),normal=skin.getAttribute('normal');
 // Uneven steps give uneven normals, and the shelf mirrors the skyline: there they come from the shape itself.
 const a=new T.Vector3(),b=new T.Vector3(),e=new T.Vector3();
 for(let k=0;k<shelf+3;k++){if(k%4===0)yield;cells.forEach(([u,sign],i)=>{
  const c=column(u,sign),d=.012;if(!c.own)return;
  a.set(...point(column(Math.min(1,u+d),sign),k)).sub(e.set(...point(column(Math.max(0,u-d),sign),k)));
  if(u===1)a.set(-sign,0,0);
  b.set(...point(c,k+1)).sub(e.set(...point(c,Math.max(0,k-1))));
  a.cross(b).multiplyScalar(sign).normalize();normal.setXYZ(k*cells.length+i,a.x,a.y,a.z);
 })}
 parts.add(skin,mats.paint);
 // A dark floor closes the car from below, and the cut-out is dark inside.
 parts.box(mats.floor,[0,.36,1.80],[1.36,.02,.34]);parts.box(mats.floor,[0,.36,2.02],[1.02,.02,.20]);
 parts.box(mats.floor,[outlet.x,.35,2.07],[2*outlet.w+.02,.10,.05]);
}

/** Raised parts: rails, mirrors, handles, mouldings, plates, badges, wiper, exhaust. */
export function*s4Trim({lights,parts,mats,body,band,decal,plate,roofEdge,sides,over}){
 const {sz:S,length:L}=body,{F}=ruler(body),paint=mats.paint,{box}=parts,{low,frame,moulding,grip,mirror}=trimKit(parts,over,body,roofEdge);
 // Satin aluminium: rails, mirror caps, window frames.
 mats.rail.color.set(0xb9bfc3);finish(mats.rail,'alloy');finish(mats.mirror,'mirror');
 yield;yield*s4Lamps(parts,mats,body,lights);yield;
 for(const sign of [-1,1]){
  mirror(mats,mats.rail,[.962,.990,-.590],[.104,.068],sign);
  yield;frame(mats.rail,rounded(s4Glass.frame),.014,.0045,sign);yield;
  if(!low)for(const pane of s4Glass.panes)frame(mats.black,rounded(pane),.011,.0025,sign);
  yield;
  for(const c of [.110,.925])grip(paint,S(c),.880,sign);
  yield;
  // Body-coloured rubbing strips on both doors and a deeper sill.
  moulding(paint,S(-.655),S(.266),.458,.504,.013,sign,.003);moulding(paint,S(.294),S(.893),.462,.508,.013,sign,.002);
  band(paint,S(-.90),S(.90),.198,.244,.016,sign);
  // Headlamp washers in the bumper.
  box(paint,(p=>[sign*p[0],p[1],p[2]])(body.surf(F(.50),.530,-.002)),[.084,.030,.018],.008,[0,-sign*.24,-sign*.05]);
  // Twin round tailpipes in a cut-out on the left, rolled at the end and black inside.
  const pipe=[outlet.pipes[sign<0?0:1],outlet.height];
  parts.add(new T.CylinderGeometry(.0385,.0385,.20,sides(36),1,true),mats.steel,[...pipe,2.112],[pi/2,0,0]);
  parts.add(new T.TorusGeometry(.0365,.0032,sides(8)<8?5:8,sides(40)),mats.chrome,[...pipe,2.212]);
  parts.add(new T.CylinderGeometry(.0335,.0335,.11,sides(30),1,true),mats.dark,[...pipe,2.158],[pi/2,0,0]);
  parts.add(new T.CircleGeometry(.0335,sides(30)),mats.floor,[...pipe,2.106]);
  yield;
 }
 decal(mats.dark,false,0,.464,.55,.128,.010);decal(plate,false,0,.464,.52,.112,.018);
 decal(mats.dark,true,0,.728,.530,.122,-.0125);decal(plate,true,0,.728,.52,.112,-.0095);
 decal(mats.emblem,false,.232,.652,.084,.037,.016,picture.s4);
 decal(mats.emblem,true,-.452,.690,.112,.050,.004,picture.s4);
 for(let i=0;i<4;i++){const x=(i-1.5)*.0418,p=body.surf(L-Math.abs(x),.913,.005);parts.add(new T.TorusGeometry(.0230,.0040,sides(8)<8?4:7,sides(36)),mats.chrome,[x,p[1],p[2]],[-.34,0,0])}
 yield;yield*s4Bumper(parts,mats,body);yield;
 yield*avantRoof({lights,parts,mats,roofEdge,sides,over});
}

/** Roof rails, wiper, high stop light and trailing edge follow the Avant roof profile. */
export function*avantRoof({lights,parts,mats,roofEdge,sides,over,aerial=true}){
 const paint=mats.paint;
 for(const sign of [-1,1]){
  yield;const rail=[];
  for(let i=0;i<=16;i++){const e=roofEdge(3.0+i*.242),lift=Math.min(1,i/1.6,(16-i)/1.6);rail.push(new T.Vector3(sign*(e.x-.030),e.ye+.006+.040*Math.sin(lift*pi/2),e.ze))}
  over.add(new T.TubeGeometry(new T.CatmullRomCurve3(rail),sides(56),.0155,sides(10)<7?5:9),mats.rail);
  for(const q of [3.08,4.95,6.80]){const e=roofEdge(q),mid=q>4&&q<6;over.box(mats.rail,[sign*(e.x-.030),e.ye+(mid?.016:.004),e.ze],mid?[.026,.044,.11]:[.030,.022,.15],.010)}
 }
 const stop=mats.tailstrip,before=stop.onBeforeCompile;
 stop.customProgramCacheKey=()=>'s4-stop';
 stop.onBeforeCompile=(sh,r)=>{
  before.call(stop,sh,r);sh.uniforms.s4Lights=lights;
  sh.fragmentShader='uniform vec3 s4Lights;\n'+sh.fragmentShader.replace('#include <opaque_fragment>','outgoingLight+=vec3(1.7,.036,.011)*smoothstep(.25,1.,s4Lights.x);\n#include <opaque_fragment>');
 };
 yield;
 // The roof goes with the cabin: from the driver's seat nothing of it shows.
 // Spoiler: the roof skin runs on over the glass and ends in a rolled lip with the high brake lamp.
 const n=sides(48),skin=(q,t,up=0,back=0)=>{
  const e=roofEdge(q),a=Math.abs(t),w=a*a,end=1-step(a,.80,1)*.55;
  return [t*e.x,e.yc+(e.ye-e.yc)*(.5*w+.5*a**9)+up*end,e.zc+(e.ze-e.zc)*w+back*end];
 },across=f=>Array.from({length:n+1},(_,i)=>f(.985*(i/n*2-1)));
 over.add(sheet([across(t=>skin(6.55,t,.0015)),across(t=>skin(6.8,t,.006)),across(t=>skin(7,t,.008)),across(t=>skin(7,t,.004,.024)),across(t=>skin(7,t,-.003,.040)),across(t=>skin(7,t,-.011,.045)),across(t=>skin(7,t,-.026,.043)),across(t=>skin(7,t,-.031,.034)),across(t=>skin(7.16,t,-.010))]),paint);
 // The high brake lamp is a slim bar behind the upper edge of the glass.
 const lamp=(q)=>Array.from({length:9},(_,i)=>{const p=skin(q,.27*(i/4-1));return [p[0],p[1]+.003,p[2]+.003]});
 over.strip(stop,lamp(7.36),lamp(7.50));
 // Roof aerial: a thick rubber foot and a thin whip leaning back.
 if(aerial){
  over.rod(mats.dark,[0,1.366,1.585],[0,1.452,1.650],.0062,6);over.rod(mats.dark,[0,1.450,1.648],[0,1.605,1.765],.0026,5);
  over.add(new T.CylinderGeometry(.008,.019,.024,sides(18)),mats.black,[0,1.374,1.588]);
 }
 // The wiper rests along the foot of the glass, its spindle in the middle.
 const foot=(t,q,out)=>{const p=skin(q,t);return [p[0],p[1]+out,p[2]+out]};
 const spindle=foot(.0,9.62,.012),elbow=foot(-.36,9.72,.017);
 parts.add(new T.CylinderGeometry(.021,.025,.034,sides(20)),mats.black,spindle,[pi/4,0,0]);
 parts.rod(mats.black,spindle,elbow,.0105,8);parts.rod(mats.dark,foot(-.03,9.80,.010),foot(-.72,9.72,.010),.0068,6);
}
