// Škoda Fabia 6Y2. Original outline and panel artwork in metres. The rear screen runs
// straight into the hatch, leaving the tall lamps on the ends of the wings.
import * as T from 'three';
import {artwork,deckZ,detail,sideY,sideZ,wallY} from './bodywork.js';
import {bezel,lampKit,optics,rounded,ruler,scoop,seams,shoulderLine,trimKit} from './audi-s4.js';
import {brakeStrip,spoked} from './audi80.js';
import {badges} from './cabin-parts.js';
import {finish} from './car-finish.js';

const waist=shoulderLine([[-1.85,.702],[-1.2,.762],[-.5,.786],[.5,.819],[1.68,.862]],.009);
export const fabiaBody={
 color:'#be1523',flake:0,coat:.07,shine:330,dome:.018,fold:[.325,.25],lip:.045,crown:5,nose:.32,bow:7,flare:.023,crease:0,
 plate:'FABIA',dial:220,badge:'Fabia',doorX:.718,axles:[-1.231,1.231],radius:.293,arch:.336,track:.7175,rearTrack:.712,
 plan:[[0,-2.025],[.26,-2.012],[.47,-1.98],[.62,-1.928],[.722,-1.841],[.777,-1.691],[.801,-1.391],[.821,-.63],[.823,.41],[.816,1.17],[.8,1.56],[.77,1.738],[.69,1.853],[.57,1.9],[.31,1.928],[0,1.935]],
 front:[[.15,.095],[.22,.04],[.30,.025],[.40,.008],[.51,0],[.55,.019],[.61,.032],[.69,.048],[.78,.086]],
 side:[[.15,.060],[.215,.024],[.27,.019],[.41,.006],[.58,0],[.73,.005],[.84,.016],[.96,.041],[1.03,.064]],
 rear:[[.15,.12],[.24,.050],[.37,.009],[.50,0],[.57,.013],[.61,.052],[.80,.059],[.94,.075],[1.04,.094]],
 shoulder:[[-2.025,.759],[-1.98,.758],[-1.845,.779],[-1.64,.827],[-1.32,.877],[-.92,.912],[-.6,.923],[.24,.949],[.92,.975],[1.57,.999],[1.8,1.005],[1.935,.995]],
 deck:[[-2.025,.759],[-1.96,.798],[-1.82,.843],[-1.48,.897],[-1.22,.923],[-.86,.953],[-.57,.968],[1.58,.995],[1.935,.995]],
 sill:[[-2.025,.176],[-1.65,.18],[1.54,.18],[1.935,.225]],lean:.385,cowl:-.60,boot:1.75,
 hatch:{height:.105,side:.24,rear:.45},
 silhouette:[[-.975,.943,-.75,.91],[-.61,1.186,-.465,1.135],[-.285,1.373,-.21,1.329],[-.09,1.422,-.055,1.375],
  [.43,1.451,.44,1.403],[.98,1.445,.954,1.397],[1.37,1.418,1.32,1.37],[1.51,1.376,1.445,1.333],
  [1.672,1.204,1.57,1.177],[1.82,.992,1.705,1.0]],
 relief(x,z,y){
  if(z<-1.8)return .014*(1-T.MathUtils.smoothstep(x,.285,.355))*T.MathUtils.smoothstep(y,.54,.59);
  if(z>1.8)return -.021*(1-T.MathUtils.smoothstep(x,.294,.376))*T.MathUtils.smoothstep(y,.60,.67)*(1-T.MathUtils.smoothstep(y,.795,.844));
  return waist(z,y);
 }
};

function openings(body){
 const {F,R,Z,B}=ruler(body);
 return {
  head:rounded([[F(.338),.566],[F(.355),.715],[F(.579),.727],[Z(-1.83),.73,.038],[Z(-1.77),.635,.044],[F(.699),.566,.026]],.017),
  grille:rounded([[-.325,.730],[.325,.730],[.288,.557,.035],[-.288,.557,.035]],.016),
  mouth:rounded([[-.345,.347],[.345,.347],[.301,.239],[-.301,.239]],.019),
  vent:rounded([[F(.388),.347],[F(.673),.345],[F(.636),.25],[F(.357),.24]],.018),
  tail:rounded([[R(.544),.588],[R(.548),.946],[R(.662),.969],[B(1.727),.927,.042],[B(1.683),.637,.038],[R(.713),.591]],.018)
 };
}
const doors=[[-.78,.102,.790],[.102,.875,.816]];
export function fabiaWall(body){
 const {length:L,spec}=body,{F,R,Z}=ruler(body),A=artwork(4096,1024,0,L,...wallY,spec.color);
 const {line,fill,ctx,gradient}=A,gap=seams(A),z=points=>points.map(([v,y])=>[Z(v),y]);
 ctx.fillStyle=gradient(0,.15,0,1,[[0,'#00000082'],[.25,'#0000001f'],[.58,'#00000000'],[.86,'#ffffff0d'],[1,'#ffffff05']]);
 ctx.fillRect(0,.1,L,1);
 fill([[0,.12],[0,.204],[Z(-1.5),.191],[Z(1.5),.191],[L,.257],[L,.12]],'#131519',.12);
 gap([[0,.545],[F(.658),.545],[Z(-1.59),.542]]);
 gap([[L,.575],[L-R(.649),.575],[Z(1.58),.572]]);
 gap(z([[-.745,.939],[-.78,.816],[-.79,.511],[-.765,.245]]));
 gap(z([[.108,.96],[.102,.72],[.102,.245]]));
 gap(z([[.99,.99],[.974,.83],[.922,.685],[.836,.524],[.789,.245]]));
 gap(z([[-.765,.245],[.102,.245],[.789,.245]]));
 for(const [,end,y] of doors)scoop(A,Z,end-.137,y);
 fill(z([[-.949,.719],[-.88,.719],[-.88,.741],[-.949,.741]]),'#e89939',.5);
 gap([[L-R(.533),1.01],[L-R(.525),.68],[L-R(.484),.602],[L-R(.42),.602],[L-R(.28),.602],[L,.602]]);
 for(const [name,path] of Object.entries(openings(body))){
  const p=path.map(([s,y])=>[name==='tail'?L-s:s,y]);
  fill(p,'#08090b',1);line(p,'#0c0c0d',.004,.15,{close:true});
 }
 return A.textures();
}
export function fabiaDeck(body){
 const A=artwork(1024,2048,-1,1,...deckZ,body.spec.color),gap=seams(A);
 for(const sign of [-1,1])gap([[.325,-1.97],[.48,-1.905],[.658,-1.842],[.715,-1.65],[.731,-1.22],[.726,-.74]].map(([x,z])=>[sign*x,z]));
 A.fill([[-.745,-.75],[0,-1.015],[.745,-.75],[.7,-.52],[-.7,-.52]],'#0c0d10',.1);
 return A.textures();
}
const frameLine=[[-.744,.919],[-.289,1.257,.1],[-.102,1.348,.09],[.344,1.371,.16],[.944,1.364,.07],[1.241,1.324,.08],[1.255,1.003,.024],[.92,.983],[.1,.948]];
const panes=[
 [[-.566,.948],[-.55,1.015],[-.254,1.244,.08],[-.079,1.321,.06],[.093,1.33],[.069,.961]],
 [[.154,.964],[.176,1.336],[.895,1.337],[.945,.991]],
 [[.982,.993],[.934,1.336],[1.214,1.303,.046],[1.222,1.008]]
];
export function fabiaSide(body){
 const A=artwork(2048,512,...sideZ,...sideY,body.spec.color);
 A.fill(rounded(frameLine),'#0a0c0e',.27);
 for(const pane of panes)A.fill(rounded(pane,.012),'#0d141a',1);
 return A.textures();
}
export function fabiaRoof(body,kind,n){
 const A=artwork(1024,512,0,n,0,1,body.spec.color),{fill,line}=A;
 fill([[0,0],[0,.967],[2.28,.91],[2.28,0]],'#131416',.26);
 fill([[.1,0],[.1,.896],[2.12,.864],[2.19,.816],[2.19,0]],'#0b1014',1);
 line([[2.32,.931],[6.76,.931]],'#0b0c0e',.019,.2);
 fill([[6.83,0],[6.87,.883],[8.95,.889],[8.99,0]],'#101113',.22);
 fill([[7.08,0],[7.1,.807],[8.68,.832],[8.74,0]],'#10161a',1);
 for(let i=0;i<10;i++)line([[7.19+i*.15,0],[7.19+i*.15,.80]],'#50312985',.012,1);
 return A.textures();
}

export function fabiaEmblem(label){
 const m=label(512,256,c=>{
  c.save();c.translate(128,128);c.scale(1.27,1.27);badges.skoda(c);
  c.globalCompositeOperation='multiply';c.fillStyle='#38af56';c.beginPath();c.arc(0,0,81,0,Math.PI*2);c.fill();c.restore();
  c.textBaseline='middle';c.textAlign='center';c.font='bold italic 72px Arial';
  for(const [d,color] of [[3,'#22282d'],[0,'#e1e4e6']]){
   c.fillStyle=color;c.fillText('FABIA',384+d,64+d,229);c.fillText('1.4 MPI',384+d,192+d,229);
  }
 });
 m.transparent=true;m.side=T.DoubleSide;return m;
}

// The same ten spokes as the Audi, scaled down to the smaller tyre.
export function*fabiaWheel(wheel,side,mats){
 const scale=fabiaBody.radius/.309;
 yield*spoked(false)({add:(g,m,pos,rot)=>wheel.add(g.scale(scale,scale,scale),m,pos?.map(v=>v*scale),rot)},side,mats);
}
fabiaWheel.whole=.291;

// Vertical red rear cluster with a narrow clear band, amber bulb and a reversing light.
const look={key:'fabia-optics',floor:bezel([[.44,.64,.055],[.587,.645,.069]],.683,[.752,.649],.5),tail:`
 float rib=.87+.13*cos(690.*p.y)*(1.-smoothstep(.002,.007,fwidth(p.y)));
 float edge=1.-smoothstep(.052,.059,abs(p.y-.743));
 float turn=smoothstep(.739,.747,p.y);
 vec2 d=(p-vec2(.108,.861))*vec2(12.,14.);
 float top=exp(-dot(d,d)),bottom=exp(-pow(abs(p.y-.641)*19.,2.));
 vec3 red=vec3(.64,.006,.009)*(day*(.19+.23*top+.13*bottom)+.13*scene.g);
 red+=vec3(1.,.026,.009)*(beam*(.09+.37*top+.24*bottom)+brake*(.15+1.91*top));
 vec3 band=silver*.92+day*vec3(.32,.107,.008)*turn+vec3(1.,.96,.89)*s4Lights.z*(1.-turn);
 outgoingLight=mix(red,band,edge)*rib+.045*scene;
`};

function*lamps(parts,mats,body,lights){
 const {dark,black,chrome,steel}=mats,open=openings(body),lens=optics(lights,look);
 const {F}=ruler(body),{clear,at,form,bar,bowl,cover}=lampKit(parts,body);
 const grille=form(open.grille,1);
 grille([[-.011,-5],[-.009,6],[-.004,12],[.006,9],[.01,-8]],chrome);
 grille([[.008,-5],[.015,-31],[1,-35]],dark);
 for(let i=-9;i<=9;i++){
  const post=(offset,d)=>[.569,.645,.72].map(y=>at(i*(.029+.021*(y-.57))+offset,y,d));
  parts.strip(steel,post(-.004,0),post(.004,0));
  for(const s of [-1,1])parts.strip(black,post(s*.004,0),post(s*.004,-.027));
 }
 yield;
 const intake=(loop,sign,a,b)=>{
  const rim=form(loop,sign);
  rim([[-.004,-5],[0,2],[.005,-10],[.012,-34],[1,-36]],black);
  for(let i=0;i<3;i++)bar(mats.trim,a,b,.266+i*.028,.004,-.008,.015);
 };
 intake(open.mouth,1,-.302,.302);
 for(const sign of [-1,1]){
  intake(open.vent,sign,sign*F(.394),sign*F(.629));
  const lamp=form(open.head,sign);
  lamp([[-.004,-8],[-.002,2],[.002,2],[.004,-12]],dark);
  lamp([[.002,-3],[.006,-17],[.022,-61],[1,-62]],lens,2);
  lamp([[0,2],[.008,6],[.024,10],[.052,11],[1,11]],clear);
  bowl(lens,sign,0,F(.563),.645,.066,.059);bowl(lens,sign,1,F(.437),.64,.052,.049);
  yield;
  form(open.tail,sign,true)([[-.004,-6],[-.002,2],[.002,2],[.004,-7]],dark);
  cover(lens,open.tail,sign,{inner:true,out:.012,edge:.016});
  yield;
 }
}
export function*fabiaTrim({lights,parts,mats,body,decal,plate,roofEdge,roofPoint,over,badge}){
 const {black,dark,emblem}=mats,{sz:Z,length:L}=body;
 const {low,frame,moulding,grip,mirror}=trimKit(parts,over,body,roofEdge);
 finish(mats.mirror,'mirror');
 yield*lamps(parts,mats,body,lights);
 for(const sign of [-1,1]){
  mirror(mats,mats.paint,[.913,.974,-.547],[.092,.062],sign);
  frame(black,rounded(frameLine),.012,.004,sign);yield;
  if(!low)for(const pane of panes)frame(black,rounded(pane,.012),.009,.003,sign);
  for(const [start,end,y] of doors){
   grip(black,Z(end-.137),y,sign,.08,.029);
   moulding(black,Z(start+.01),Z(end-.01),.439,.507,.015,sign,.005);
  }
  moulding(black,.289,Z(-1.591),.427,.515,.017,sign);
  moulding(black,Z(1.595),L,.436,.525,.018,sign);
  yield;
 }
 // The flank artwork is mirrored. Only the right wing has a fuel filler.
 const steps=low?14:32;
 parts.line(dark,Array.from({length:steps+1},(_,i)=>{
  const a=i/steps*Math.PI*2;
  return body.surf(Z(1.356+.075*Math.cos(a)),.796+.075*Math.sin(a),.001).slice(0,3);
 }),.002,4);
 for(const [rear,y] of [[false,.451],[true,.73]]){
  decal(dark,rear,0,y,.542,.13,.01);decal(plate,rear,0,y,.52,.112,.014);
 }
 decal(emblem,false,0,.714,.086,.086,.023,badge);
 decal(emblem,true,0,.903,.08,.08,.008,badge);
 decal(emblem,true,-.408,.67,.144,.034,.005,[.51,.51,.99,.99]);
 decal(emblem,true,.411,.67,.103,.028,.005,[.51,.01,.99,.49]);
 parts.rod(mats.steel,[-.37,.192,1.715],[-.37,.187,1.925],.026,16);
 parts.rod(dark,[-.37,.187,1.92],[-.37,.187,1.926],.022,16);
 const e=roofEdge(5.63);
 over.box(black,[0,e.yc+.012,e.zc],[.038,.029,.087],.01);
 over.rod(black,[0,e.yc+.017,e.zc],[0,e.yc+.181,e.zc+.26],.0035,6);
 const [x,y,z]=roofPoint(7,0);
 over.box(brakeStrip(mats,lights),[x,y+.004,z+.008],[.304,.024,.016],.006,[.72,0,0]);
 const wiper=(q,t)=>{const [x,y,z]=roofPoint(q,t);return [x,y+.008,z+.012]};
 over.rod(black,wiper(8.83,0),wiper(8.49,.513),.008,8);
 over.rod(black,wiper(8.49,.242),wiper(8.49,.82),.006,8);
}
