// Audi A4 Avant B6 (8E). Dimensions in metres, nose at -Z. The lamp openings
// and their inserts share the same coordinates along the curved body shell.
import * as T from 'three';
import {artwork,deckZ,sideY,sideZ,wallY} from './bodywork.js';
import {avantRoof,lampKit,optics,rounded,ruler,scoop,seams,shoulderLine,trimKit} from './audi-s4.js';
import {rings} from './audi80.js';
import {loft} from './touring-lamps.js';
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
  // The cut line is almost straight. The inner edge follows the slant of the
  // grille and the far tip runs up and back into the wing.
  head:[[F(.369),.610],[F(.376),.64],[F(.403),.736],[F(.413),.748],[F(.433),.752],[F(.589),.758],[F(.695),.766],[Z(-2.030),.774],[Z(-1.912),.785],[Z(-1.894),.782],[Z(-1.895),.765],[Z(-1.931),.630],[Z(-1.94),.623],[F(.703),.610],[F(.568),.603],[F(.39),.603],[F(.37),.605]],
  grille:rounded([[-.353,.76],[.353,.76],[.314,.59],[-.314,.59]],.027),
  mouth:rounded([[-.313,.368],[.313,.368],[.28,.206],[-.28,.206]],.022),
  duct:rounded([[F(.36),.37],[F(.692),.367],[F(.656),.225],[F(.335),.207]],.028),
  // The diagonal of the tailgate starts at the top of the clear chamber.
  tail:[[R(.544),.646],[R(.548),.744],[R(.555),.843],[R(.568),.864],[R(.627),.934],[R(.64),.94],[R(.733),.935],[B(2.025),.92],[B(2.012),.917],[B(2.010),.898],[B(2.027),.656],[B(2.031),.646],[B(2.049),.643],[R(.69),.640],[R(.551),.64]],
  plate:rounded([[-.324,.845],[.324,.845],[.306,.642],[-.306,.642]],.027)
 };
}

export function a4Wall(body){
 const {length:L,spec}=body,{F,Z,R}=ruler(body),open=openings(body);
 const A=artwork(4096,1024,0,L,...wallY,spec.color),gap=seams(A),side=list=>list.map(([z,y])=>[Z(z),y]);
 A.ctx.fillStyle=A.gradient(0,.18,0,1,[[0,'#00000085'],[.25,'#00000022'],[.74,'#ffffff00'],[.84,'#ffffff15'],[1,'#ffffff03']]);A.ctx.fillRect(0,.1,L,1);
 gap([[0,.569],[F(.36),.569],[F(.64),.573],[Z(-1.93),.606],[Z(-1.56),.607]]);
 gap([[L,.59],[L-R(.49),.59],[L-R(.534),.604],[L-R(.545),.635],[L-R(.689),.635],[Z(2.031),.64],[Z(2.016),.563],[Z(2.001),.34],[Z(1.945),.318],[Z(1.67),.312]]);
 gap([[L,.844],[L-R(.32),.843],[L-R(.555),.843]],false);
 gap([[L,.605],[L-R(.48),.605],[L-R(.53),.612],...open.tail.slice(0,6).map(([s,y])=>[L-s+.004,y+.003]),[L-R(.70),.976],[Z(2.080),.996]]);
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
 for(const sign of [-1,1])gap([[.69,-2.046],[.723,-1.88],[.76,-1.52],[.774,-1.15],[.762,-.86]].map(([x,z])=>[sign*x,z]));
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

// Dark xenon housing. The dipped beam has a convex glass lens, the high beam
// a broad segmented bowl. The indicator sits in a smaller cup around the bend.
function reflector(parts,lens,at,sign,s,y,w,h,low,indicator=false){
 const n=low?16:36,power=indicator?.94:.72,sq=v=>Math.sign(v)*Math.abs(v)**power;
 const profile=low?[[0,57],[.75,28],[.95,9],[1,8],[1.055,65]]:
  [[0,58],[.18,54],[.28,56],[.52,46],[.78,28],[.95,10],[.98,7],[1,7],[1.04,13],[1.045,68]];
 parts.add(loft(profile.map(([r,d])=>Array.from({length:n},(_,i)=>{
  const a=i*2*Math.PI/n,u=r*sq(Math.cos(a)),v=r*sq(Math.sin(a));
  const p=at(sign*(s+u*w),y+v*h,-.002);
  p[2]+=d*.001*(indicator?.6:1);
  return [...p,u,v];
 })),indicator?1.4:1),lens);
}

const look={key:'a4-b6-xenon',reflector:`
    if(k<.5){
     // Cobalt anti-reflection coating under the polished retaining ring.
     float glass=1.-smoothstep(.48,.57,d);
     float glint=exp(-100.*dot(p-vec2(.13,.22),p-vec2(.13,.22)));
     vec3 bulb=day*vec3(.008,.025,.060)+scene*.24+vec3(.40,.64,1.)*(glint+.15*exp(-16.*d*d))*day;
     bulb+=vec3(.74,.87,1.)*beam*3.1*exp(-d*d*3.);
     outgoingLight=mix(surface,bulb,glass)+silver*.65*exp(-abs(d-.83)*38.);
    }else{
     float cell=floor(p.x*7.)+floor(p.y*4.)*31.;
     float facet=fract(sin(cell*56.1)*352.44);
     vec3 bend=incident(normalize(ray+vec3(.72*facet-.35,-.84*p.y,.24)),2.);
     vec3 mirror=.40*bend+day*vec3(.91,.97,1.)*(.06+.51*facet)*(.32+.68*smoothstep(-.8,.72,-p.y));
     float edge=smoothstep(.87,.98,d);
     vec3 cone=mix(mirror,silver*1.35,edge);
     float centre=1.-smoothstep(.17,.24,d);
     vec3 bulb=k>1.2?vec3(.97,.28,.022):vec3(.65,.73,.77);
     outgoingLight=mix(cone,bulb*day*(.32+.51*facet)+.24*scene,centre);
     outgoingLight+=silver*exp(-abs(d-.245)*50.)+vec3(.91,.96,1.)*beam*(k>1.2?0.:.30)*exp(-d*d*2.);
    }
`,floor:`
    float ledge=.617+.045*max(0.,p.x-.56);
    float base=1.-smoothstep(ledge,ledge+.007,p.y);
    float flank=1.-smoothstep(.397,.441,p.x-.22*(p.y-.62));
    vec3 graphite=vec3(.008,.011,.016)*day+.065*scene+.045*silver;
    float rib=pow(.5+.5*cos(p.x*490.),3.)*(1.-smoothstep(.002,.006,fwidth(p.x)));
    float turn=smoothstep(.727,.749,p.x)*(1.-smoothstep(.053,.070,abs(p.y-.694)));
    vec3 bezel=silver*(.060+.26*rib)+.055*scene;
    outgoingLight=mix(mix(graphite,bezel,turn),.36*silver+.11*scene,max(base,flank));
`,tail:`
    // The full height red return and the two red chambers meet a clear
    // window with two banks of flutes. Coordinates in metres from the hatch.
    float fw=max(.0006,max(fwidth(p.x),fwidth(p.y))),rim=(k-3.)*.05;
    float x=p.x-.056*(p.y-.64),y=p.y-.008*p.x;
    float side=smoothstep(.226-fw,.230+fw,x);
    float left=.008+.48*max(0.,y-.84);
    float clearPane=smoothstep(left-fw,left+fw,x)*(1.-side)
      *smoothstep(.744-fw,.744+fw,y)*(1.-smoothstep(.841-fw,.841+fw,y));
    float upper=smoothstep(.84-fw,.84+fw,y);
    vec2 uv=vec2(x,y)*mix(vec2(81.,135.),vec2(57.,106.),clearPane);
    vec2 tile=floor(uv),q=abs(fract(uv)-.5)*2.;
    float rnd=fract(sin(dot(tile,vec2(17.37,58.17)))*633.51);
    float focus=1.-smoothstep(.002,.007,fw);
    float prism=mix(.50,(.47+.40*rnd)*(1.-.49*q.y*q.y)*(1.-.39*q.x*q.x),focus);
    float ribs=focus*cos(uv.x*6.2832);
    float band=cos((y-.793)*135.);
    vec3 reflected=incident(normalize(ray+vec3(.35*ribs,.32*q.y,.12)*focus),2.6);
    float arc=length((vec2(x,y)-vec2(.125,.885))*vec2(8.7,22.));
    float cup=exp(-arc*arc),lower=exp(-pow(abs(y-.690)*30.,2.));
    float seam=max(exp(-abs(x-.230)*465.),max(exp(-abs(y-.742)*450.),exp(-abs(y-.843)*450.))*(1.-side));
    float radial=exp(-abs(arc-.76)*9.);
    float back=mix(.12+.30*lower,.30+.46*cup+.13*radial,upper)+.12*prism;
    back+=.095*band+.10*exp(-abs(y-.917)*210.);
    vec3 ruby=vec3(.66,.002,.014)*day*mix(back,.37+.19*prism+.11*ribs*smoothstep(.76,.87,y),side);
    ruby+=vec3(1.,.017,.009)*(.56+.66*prism)*(beam*(.07+.45*lower+.12*side)+brake*(.09+1.95*cup+.18*side));
    float centre=exp(-abs(y-.795)*355.);
    float streak=(.36+.32*prism+.125*ribs)*(.65+.41*exp(-abs(x-.109)*9.)+.25*centre-.29*band);
    vec3 clearLamp=day*vec3(.75,.85,1.)*streak+reflected*(.15+.21*prism)+vec3(1.,.96,.89)*s4Lights.z*(.36+1.43*prism);
    vec3 inner=mix(ruby,clearLamp,clearPane)*(1.-.62*seam);
    float border=smoothstep(.003,.009,rim);
    outgoingLight=mix(vec3(.096,.001,.005)*day,inner,border)+scene*(.068+.32*pow(max(0.,1.-abs(dot(normal,geometryViewDir))),3.));
`};

function*lamps(parts,mats,body,lights){
 const {chrome,dark,black,paint}=mats,{F}=ruler(body),o=openings(body);
 const {form,bar,bowl,cover,clear,at,low}=lampKit(parts,body),lens=optics(lights,look);
 const grille=form(o.grille,1),mouth=form(o.mouth,1);
 grille([[-.009,-4],[-.007,5],[-.003,9],[.005,8],[.008,0],[.009,-12]],chrome);
 grille([[.006,-4],[.012,-35],[1,-38]],dark);
 mouth([[-.006,-6],[0,3],[.006,2],[.009,-9],[.016,-30],[1,-34]],black);
 for(let i=0;i<8;i++){
  const w=.306+i*.005;
  bar(mats.trim,-w,w,.604+i*.020,.0025,.001,.022);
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
  yield;
  const lamp=form(o.head,sign);
  lamp([[-.002,-6],[-.001,2],[.001,2],[.003,-6]],dark);
  lamp([[.002,-3],[.004,-2],[.006,-5]],mats.frame);
  lamp([[.004,-6],[.009,-20],[.016,-50],[.030,-74],[1,-78]],lens,2);
  yield;
  reflector(parts,lens,at,sign,.503,.687,.069,.057,low);
  bowl(lens,sign,0,.646,.689,.059,.055);
  reflector(parts,lens,at,sign,.813,.695,.055,.041,low,true);
  lamp([[0,2],[.009,6],[.032,10],[1,11]],clear);
  yield;
  const duct=form(o.duct,sign);
  duct([[-.006,-5],[0,3],[.008,0],[.014,-29],[1,-32]],black);
  for(let i=0;i<5;i++){
   const y=.24+.025*i,end=.596-Math.sqrt(Math.max(0,.053**2-(y-.29)**2));
   bar(mats.trim,sign*F(.35+.004*i),sign*F(end),y,.003,-.009,.013);
   bar(mats.trim,sign*F(1.192-end),sign*F(.648+.006*i),y,.003,-.009,.013);
  }
  const fog=at(sign*F(.596),.29,.002);
  parts.add(new T.TorusGeometry(.046,.008,low?4:8,low?16:32),black,fog,[0,-sign*.38,0]);
  // Keep the whole reflector within the 32 mm deep recess.
  const n=low?14:28;
  const cup=loft([[0,.021],[.4,.018],[.93,.003],[1,0]].map(([r,d])=>Array.from({length:n},(_,i)=>{
   const a=i*2*Math.PI/n,u=r*Math.cos(a),v=r*Math.sin(a);
   return [.042*u,.042*v,d,u,v];
  })),1);
  parts.add(cup,lens,fog,[0,-sign*.38,0]);
  parts.add(new T.SphereGeometry(.041,low?12:24,low?6:12).scale(1,1,.29),clear,fog,[0,-sign*.38,0]);
  yield;
  const tail=form(o.tail,sign,true);
  tail([[-.003,-6],[-.001,2],[.002,2],[.004,-9]],dark);
  cover(lens,o.tail,sign,{inner:true,out:.0095,edge:.018});
  parts.box(mats.frame,at(.13*sign,.829,-.008,true),[.047,.008,.015],.003);
 }
 rings(parts,chrome,body,.908,.0275,.004,.006,true,.21);
}

export function*a4Trim(args){
 const {lights,parts,mats,body,band,decal,plate,roofEdge,sides,over}=args;
 const {sz:S,length:L}=body,{paint,black}=mats,{low,frame,moulding,grip,mirror}=trimKit(parts,over,body,roofEdge);
 mats.rail.color.set(0xabb1b6);finish(mats.rail,'alloy');finish(mats.mirror,'mirror');
 yield;yield*lamps(parts,mats,body,lights);yield;
 for(const sign of [-1,1]){
  mirror(mats,paint,[.977,1.008,-.586],[.104,.068],sign);
  yield;
  frame(mats.rail,surround,.013,.0045,sign);
  if(!low)for(const pane of panes)frame(black,pane,.010,.0025,sign);
  yield;
  for(const z of [.107,.964])grip(paint,S(z),.823+(z+.2)*.021,sign,.086,.022);
  moulding(paint,S(-.71),S(.247),.315,.367,.014,sign,.004);
  moulding(paint,S(.267),S(.927),.319,.371,.014,sign,.003);
  band(black,S(-.938),S(.94),.194,.229,.013,sign);
  band(black,S(1.72),L,.224,.305,.005,sign);
  yield;
  const x=sign*.49;
  parts.add(new T.CylinderGeometry(.036,.036,.16,sides(28),1,true),mats.steel,[x,.245,2.175],[Math.PI/2,0,0]);
  parts.add(new T.TorusGeometry(.034,.003,low?4:8,sides(32)),mats.chrome,[x,.245,2.255]);
  parts.add(new T.CircleGeometry(.033,sides(28)),mats.floor,[x,.245,2.25]);
 }
 decal(mats.dark,false,0,.463,.55,.13,.01);decal(plate,false,0,.463,.52,.112,.018);
 decal(mats.dark,true,0,.733,.536,.125,-.013);decal(plate,true,0,.733,.52,.112,-.010);
 mats.emblem.userData.old=[.62,.54,.88,.96];
 decal(mats.emblem,true,-.427,.687,.098,.043,.005,mats.emblem.userData.old);
 decal(mats.emblem,true,.424,.687,.126,.037,.006,[.55,.10,.95,.38]);
 yield;yield*avantRoof({...args,aerial:false});
}
