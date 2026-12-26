// Audi A4 Avant B6 (8E). Dimensions in metres, nose at -Z. The lamp openings
// and their inserts share the same coordinates along the curved body shell.
import * as T from 'three';
import {artwork,deckZ,sideY,sideZ,wallY} from './bodywork.js';
import {avantRoof,bezel,lampKit,optics,rounded,ruler,scoop,seams,shoulderLine,trimKit} from './audi-s4.js';
import {rings} from './audi80.js';
import {finish} from './car-finish.js';

const crease=shoulderLine([[-2.15,.758],[-1.40,.808],[-.50,.846],[.4,.866],[1.50,.888],[2.12,.907]],.011);
export const a4Body={
 color:'#35184f',plate:'A4 B6',badge:'A4',dial:260,shine:380,flake:.55,coat:.06,
 axles:[-1.325,1.325],track:.758,radius:.317,arch:.366,flare:.023,
 dome:.017,fold:[.365,.217],crown:6,lip:.062,nose:.32,fillet:.031,crease:0,
 plan:[[0,-2.253],[.30,-2.232],[.54,-2.18],[.69,-2.11],[.786,-1.978],[.838,-1.74],[.857,-1.32],[.882,-.45],[.883,.62],[.864,1.32],[.854,1.68],[.83,1.943],[.785,2.095],[.712,2.185],[.59,2.233],[.34,2.278],[0,2.291]],
 front:[[.16,.058],[.19,.018],[.28,.014],[.39,.011],[.45,0],[.52,.004],[.56,.017],[.59,.04],[.70,.052],[.80,.086]],
 rear:[[.193,.134],[.25,.072],[.325,.034],[.385,.01],[.504,0],[.56,.004],[.590,.028],[.61,.062],[.76,.074],[.912,.09],[1,.137]],
 side:[[.16,.05],[.21,.03],[.30,.018],[.43,.011],[.62,0],[.78,.004],[.87,.011],[.94,.027],[1,.055]],
 shoulder:[[-2.253,.785],[-2.14,.795],[-1.92,.831],[-1.50,.881],[-1.0,.92],[-.71,.935],[-.19,.948],[.85,.974],[1.7,.995],[2.291,.991]],
 deck:[[-2.253,.785],[-2.12,.843],[-1.95,.886],[-1.52,.936],[-1.18,.964],[-.9,.988],[-.50,1],[1.87,1.01],[2.10,1.007],[2.291,.991]],
 sill:[[-2.253,.17],[-1.89,.182],[-1.69,.195],[1.66,.195],[1.92,.218],[2.291,.212]],
 lean:.487,cowl:-.63,boot:1.99,bow:6,tuck:z=>.09*T.MathUtils.smoothstep(z,.7,1.84),
 silhouette:[[-1.056,.980,-.78,.932],[-.72,1.153,-.535,1.09],[-.37,1.329,-.211,1.289],[-.087,1.390,.03,1.351],[.32,1.414,.37,1.373],[.97,1.418,.97,1.373],[1.53,1.399,1.50,1.36],[1.811,1.368,1.762,1.327],[1.943,1.246,1.889,1.206],[2.052,1.113,1.993,1.087],[2.137,1.002,2.075,.984]],
 relief(x,z,y){
  if(z<-2)return .013*(1-T.MathUtils.smoothstep(x,.315,.385))*T.MathUtils.smoothstep(y,.56,.61);
  return crease(z,y);
 }
};

function openings(body){
 const {F,Z,R,B}=ruler(body);
 return {
  // A shallow wave below the projector, sweeping back over the wing at the indicator.
  head:[[F(.37),.601],[F(.375),.635],[F(.4),.742],[F(.42),.759],[F(.589),.771],[F(.69),.775],[Z(-2.039),.769],[Z(-1.961),.75],[Z(-1.92),.694],[Z(-1.914),.649],[Z(-1.925),.634],[F(.724),.61],[F(.63),.591],[F(.58),.588],[F(.51),.599],[F(.391),.595]],
  grille:rounded([[-.353,.76],[.353,.76],[.314,.59],[-.314,.59]],.027),
  mouth:rounded([[-.313,.368],[.313,.368],[.28,.206],[-.28,.206]],.022),
  duct:rounded([[F(.36),.37],[F(.692),.367],[F(.656),.225],[F(.335),.207]],.028),
  // The lens runs from the hatch seam round the shoulder, tapering to a vertical edge.
  tail:[[R(.514),.613],[R(.519),.711],[R(.534),.827],[R(.555),.908],[R(.575),.932],[R(.676),.935],[B(2.12),.929],[B(2.009),.91],[B(1.953),.876],[B(1.946),.823],[B(1.947),.639],[B(1.964),.62],[R(.68),.608],[R(.53),.604]],
  plate:rounded([[-.324,.845],[.324,.845],[.306,.642],[-.306,.642]],.027)
 };
}

export function a4Wall(body){
 const {length:L,spec}=body,{F,Z,R}=ruler(body),open=openings(body);
 const A=artwork(4096,1024,0,L,...wallY,spec.color),gap=seams(A),side=list=>list.map(([z,y])=>[Z(z),y]);
 A.ctx.fillStyle=A.gradient(0,.18,0,1,[[0,'#00000085'],[.25,'#00000022'],[.74,'#ffffff00'],[.84,'#ffffff15'],[1,'#ffffff03']]);A.ctx.fillRect(0,.1,L,1);
 gap([[0,.569],[F(.36),.569],[F(.64),.573],[Z(-1.93),.606],[Z(-1.56),.607]]);
 gap([[L,.587],[L-R(.5),.587],[Z(2.08),.599],[Z(1.56),.605]]);
 gap([[L,.605],[L-R(.47),.605],...open.tail.slice(0,8).map(([s,y])=>[L-s+.004,y+.004]),[Z(1.976),.932],[Z(1.99),.998]]);
 gap(side([[-.719,.94],[-.755,.82],[-.747,.51],[-.71,.277],[-.632,.235]]));
 gap(side([[.273,.961],[.267,.64],[.252,.31],[.218,.235]]));
 gap(side([[1.123,.98],[1.16,.832],[1.152,.716],[1.032,.581],[.944,.436],[.918,.235]]));
 gap(side([[-.963,.236],[0,.233],[.955,.236]]));
 gap(side(rounded([[1.456,.742],[1.603,.742],[1.603,.873],[1.456,.873]],.026)),false,true);
 for(const z of [.107,.964])scoop(A,Z,z,.82+(z+.2)*.021);
 A.fill(side(rounded([[-.97,.777],[-.9,.78],[-.9,.799],[-.97,.796]],.009)),'#d7cdb5',.44);
 for(const [key,loop] of Object.entries(open)){
  const back=key==='tail'||key==='plate',p=loop.map(([s,y])=>[back?Math.min(L+.02,L-s):Math.max(-.02,s),y]);
  A.fill(p,'#08090c',1,{soft:true});A.line(p,'#06070a',.004,.12,{soft:true,close:true});
 }
 return A.textures();
}
export function a4Deck(body){
 const A=artwork(1024,2048,-1,1,...deckZ,body.spec.color),gap=seams(A);
 for(const sign of [-1,1])gap([[.707,-2.038],[.733,-1.88],[.76,-1.52],[.774,-1.15],[.762,-.86]].map(([x,z])=>[sign*x,z]));
 A.fill([[-.8,-.81],[0,-1.073],[.8,-.81],[.80,-.55],[-.8,-.55]],'#0a0b0d',.12);
 A.fill([[-1,2.074],[1,2.074],[1,2.151],[-1,2.151]],'#0b0d10',.2);
 return A.textures();
}

const surround=rounded([[-.756,.94],[-.523,1.081,.08],[-.19,1.269,.16],[.056,1.33,.16],[.395,1.352,.15],[1.12,1.351,.18],[1.512,1.326,.115],[1.818,1.009,.055],[1.79,.991],[1.123,.985],[.35,.963]]);
const panes=[
 [[-.593,.968],[-.469,1.075,.076],[-.172,1.246,.16],[.047,1.305,.131],[.217,1.32],[.217,.98]],
 [[.326,.983],[.326,1.327],[.71,1.331],[.928,1.325],[1.049,1.002]],
 [[1.168,1.006],[1.042,1.325],[1.487,1.297,.088],[1.76,1.016,.031]]
].map(p=>rounded(p,.014));
export function a4Side(body){
 const A=artwork(2048,512,...sideZ,...sideY,body.spec.color);
 A.fill(surround,'#08090b',.37);
 for(const pane of panes)A.fill(pane,'#090e11',1);
 A.line(surround,'#9b9fa3',.009,.45,{close:true});
 A.gap([[.273,.947],[.27,1.343]],false);A.gap([[.99,1.342],[1.119,.978]],false);
 A.fill([[1.756,1.34],[1.902,1.188],[2.075,.977],[2.22,.977],[2.22,1.41],[1.756,1.41]],'#0a0b0c',.4);
 return A.textures();
}

// Behind clear polycarbonate: silver mask, a ribbed indicator at the outer tip,
// separate main beam and xenon projector. Tail coordinates start at the hatch seam.
const look={key:'a4-b6-optics',floor:bezel([[.478,.68,.069],[.635,.68,.064]],.737,[.815,.689],.35),tail:`
    float fw=max(.0006,max(fwidth(p.x),fwidth(p.y))),rim=(k-3.)*.05;
    float x=p.x-.126*(p.y-.61),y=p.y-.023*p.x;
    float edge=smoothstep(.001,.009+fw,rim);
    // Fluted white band between two red chambers, with a red return at the corner.
    float band=smoothstep(.716-fw,.719+fw,y)*(1.-smoothstep(.774-fw,.776+fw,y))
              *smoothstep(.005,.011+fw,x)*(1.-smoothstep(.270,.277+fw,x));
    vec2 grid=vec2(x,y)*mix(vec2(166.,185.),vec2(64.,245.),band);
    vec2 cell=floor(grid),q=fract(grid)-.5;
    float spark=fract(sin(dot(cell,vec2(31.62,74.55)))*3624.41);
    float crisp=1.-smoothstep(.0015,.005,fw);
    float prism=mix(.63,(.52+.58*spark)*(1.-1.4*dot(q,q)),crisp);
    float join=1.-.56*exp(-abs(y-.791)*380.)-.5*exp(-abs(y-.662)*380.);
    vec2 upper=vec2((x-.125)*9.,(y-.853)*16.),lower=vec2((x-.125)*10.,(y-.690)*30.);
    float bowl=exp(-dot(upper,upper)),running=exp(-dot(lower,lower));
    // Curved reflector behind the top chamber and a separate strip of
    // horizontal prisms. Fade the fine texture before it aliases at distance.
    float inner=1.-smoothstep(.258,.268,x);
    float ribs=mix(.5,.5+.5*cos(y*725.),1.-smoothstep(.002,.006,fw));
    float arc=length(upper),reflector=inner*(1.-smoothstep(.94,1.08,arc));
    float facets=.5+.5*cos(arc*24.+3.*sin(upper.x*9.));
    float returnLight=.5+.5*cos(x*133.);
    float depth=.15+.40*prism+.16*ribs+.14*returnLight;
    depth=mix(depth,.18+.38*prism+.26*facets+.45*bowl,reflector);
    depth*=1.-.52*exp(-abs(x-.265)*255.)-.36*exp(-abs(y-.704)*270.);
    vec3 ruby=vec3(.45,.002,.006)*day*depth;
    ruby+=vec3(1.,.017,.006)*(.52+.70*prism)*(.48*beam*(.17+.8*running+.52*bowl)+brake*(.28+2.25*bowl));
    vec3 white=vec3(.84,.89,.94)*(day*(.025+.35*prism+.14*ribs)+s4Lights.z*(.44+prism)*exp(-80.*x*x));
    outgoingLight=mix(ruby*join,white,band)*(.19+.81*edge)+scene*(.075+.15*band)+silver*.045;
`};

function lamps(parts,mats,body,lights){
 const {chrome,dark,black,paint}=mats,{F}=ruler(body),o=openings(body);
 const {form,bar,bowl,cover,clear,at,low}=lampKit(parts,body),lens=optics(lights,look);
 const grille=form(o.grille,1),mouth=form(o.mouth,1);
 grille([[-.009,-4],[-.007,5],[-.003,9],[.005,8],[.008,0],[.009,-12]],chrome);
 grille([[.006,-4],[.012,-35],[1,-38]],dark);
 mouth([[-.006,-6],[0,3],[.006,2],[.009,-9],[.016,-30],[1,-34]],black);
 for(let i=0;i<8;i++){
  const w=.306+i*.005;
  bar(mats.trim,-w,w,.604+i*.020,.0035,.001,.022);
  if(i<7)bar(mats.trim,-w+.032,w-.032,.221+i*.022,.0026,-.005,.014);
 }
 if(!low)for(let i=-6;i<=6;i++){
  const post=d=>[.603,.673,.75].map(y=>at(i*.045+d,y,-.007));
  parts.strip(black,post(-.002),post(.002));
 }
 rings(parts,chrome,body,.675,.042,.0057,.014,false,-.14);
 const pocket=form(o.plate,1,true);
 pocket([[-.004,-3],[0,1],[.009,-7],[.021,-17],[1,-17]],paint);
 for(const sign of [-1,1]){
  const lamp=form(o.head,sign);
  lamp([[-.004,-9],[-.002,1.5],[.002,2],[.006,-14]],dark);
  lamp([[.003,-3],[.007,-22],[.013,-57],[.028,-72],[1,-75]],lens,2);
  bowl(lens,sign,1,.478,.679,.069,.061);
  bowl(lens,sign,0,.635,.68,.063,.061);
  lamp([[0,2],[.009,6],[.032,10],[1,11]],clear);
  const duct=form(o.duct,sign);
  duct([[-.006,-5],[0,3],[.008,0],[.014,-29],[1,-32]],black);
  for(let i=0;i<5;i++){
   const y=.24+.025*i,end=.596-Math.sqrt(Math.max(0,.053**2-(y-.29)**2));
   bar(mats.trim,sign*F(.35+.004*i),sign*F(end),y,.003,-.009,.013);
   bar(mats.trim,sign*F(1.192-end),sign*F(.648+.006*i),y,.003,-.009,.013);
  }
  const fog=at(sign*F(.596),.29,.002);
  parts.add(new T.TorusGeometry(.046,.008,low?4:8,low?16:32),black,fog,[0,-sign*.38,0]);
  // The round glass protrudes slightly from the grille, in front of the reflector.
  parts.add(new T.SphereGeometry(.041,low?12:24,low?6:12).scale(1,1,.29),mats.frame,fog,[0,-sign*.38,0]);
  const tail=form(o.tail,sign,true);
  tail([[-.003,-6],[-.001,2],[.002,2],[.004,-9]],dark);
  cover(lens,o.tail,sign,{inner:true,out:.0095,edge:.018});
  parts.box(mats.frame,at(.13*sign,.829,-.008,true),[.047,.008,.015],.003);
 }
 rings(parts,chrome,body,.908,.0275,.004,.006,true,.21);
}

export function a4Trim(args){
 const {lights,parts,mats,body,band,decal,plate,roofEdge,sides,over}=args;
 const {sz:S,length:L}=body,{paint,black}=mats,{low,frame,moulding,grip,mirror}=trimKit(parts,over,body,roofEdge);
 mats.rail.color.set(0xabb1b6);finish(mats.rail,'alloy');finish(mats.mirror,'mirror');
 lamps(parts,mats,body,lights);
 for(const sign of [-1,1]){
  mirror(mats,paint,[.977,1.008,-.586],[.104,.068],sign);
  frame(mats.rail,surround,.013,.0045,sign);
  if(!low)for(const pane of panes)frame(black,pane,.010,.0025,sign);
  for(const z of [.107,.964])grip(paint,S(z),.823+(z+.2)*.021,sign);
  moulding(paint,S(-.71),S(.247),.315,.367,.014,sign,.004);
  moulding(paint,S(.267),S(.927),.319,.371,.014,sign,.003);
  band(black,S(-.938),S(.94),.194,.229,.013,sign);
  moulding(paint,.287,S(-1.69),.437,.49,.012,sign,.007);
  moulding(paint,S(1.7),L,.438,.489,.013,sign);
  band(black,S(1.72),L,.224,.32,.005,sign);
  const x=sign*.49;
  parts.add(new T.CylinderGeometry(.036,.036,.16,sides(28),1,true),mats.steel,[x,.245,2.175],[Math.PI/2,0,0]);
  parts.add(new T.TorusGeometry(.034,.003,low?4:8,sides(32)),mats.chrome,[x,.245,2.255]);
  parts.add(new T.CircleGeometry(.033,sides(28)),mats.floor,[x,.245,2.25]);
 }
 decal(mats.dark,false,0,.463,.55,.13,.01);decal(plate,false,0,.463,.52,.112,.018);
 decal(mats.dark,true,0,.733,.536,.125,-.013);decal(plate,true,0,.733,.52,.112,-.010);
 mats.emblem.userData.old=[.62,.54,.88,.96];
 decal(mats.emblem,true,-.416,.818,.09,.04,.005,mats.emblem.userData.old);
 decal(mats.emblem,true,.418,.816,.114,.032,.006,[.55,.10,.95,.38]);
 avantRoof({...args,aerial:false});
}
