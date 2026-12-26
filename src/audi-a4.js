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
 dome:.023,fold:[.355,.246],crown:6,lip:.052,nose:.185,fillet:.026,crease:0,
 plan:[[0,-2.253],[.30,-2.24],[.52,-2.208],[.671,-2.152],[.758,-2.065],[.811,-1.895],[.837,-1.70],[.859,-1.32],[.882,-.45],[.883,.62],[.866,1.32],[.852,1.68],[.837,1.952],[.806,2.095],[.742,2.194],[.62,2.247],[.34,2.283],[0,2.291]],
 front:[[.16,.085],[.20,.043],[.23,.039],[.325,.024],[.35,.024],[.372,.011],[.426,.002],[.49,0],[.54,.006],[.58,.017],[.603,.028],[.647,.035],[.75,.066],[.802,.093]],
 rear:[[.188,.138],[.232,.101],[.324,.055],[.368,.043],[.388,.031],[.435,.012],[.501,0],[.537,.003],[.57,.013],[.59,.046],[.61,.083],[.646,.084],[.756,.091],[.84,.104],[.927,.133],[1,.176]],
 side:[[.16,.056],[.225,.032],[.315,.026],[.435,.009],[.592,0],[.742,.001],[.84,.011],[.913,.018],[1,.052]],
 shoulder:[[-2.253,.801],[-2.14,.804],[-1.92,.833],[-1.50,.879],[-1.0,.914],[-.71,.935],[-.19,.947],[.85,.963],[1.70,.985],[2.12,.986],[2.291,.977]],
 deck:[[-2.253,.801],[-2.12,.848],[-1.95,.87],[-1.52,.917],[-1.18,.951],[-.9,.984],[-.50,1],[1.87,1.01],[2.10,.996],[2.291,.977]],
 sill:[[-2.253,.17],[-1.89,.182],[-1.69,.195],[1.66,.195],[1.92,.218],[2.291,.212]],
 lean:.487,cowl:-.63,boot:1.99,bow:6,tuck:z=>.09*T.MathUtils.smoothstep(z,.7,1.84),
 silhouette:[[-1.056,.980,-.78,.932],[-.72,1.153,-.535,1.09],[-.37,1.329,-.211,1.289],[-.087,1.390,.03,1.351],[.32,1.414,.37,1.373],[.97,1.418,.97,1.373],[1.53,1.399,1.50,1.36],[1.758,1.364,1.72,1.316],[1.887,1.245,1.84,1.205],[1.997,1.114,1.95,1.083],[2.10,.986,2.049,.975]],
 relief(x,z,y){
  if(z<-1.87){
   const line=.328+.31*(y-.588);
   return .018*(1-T.MathUtils.smoothstep(x,line,line+.037))*T.MathUtils.smoothstep(y,.54,.615);
  }
  if(z>2.145)return .012*Math.exp(-(((y-.844)/.02)**2))*(1-T.MathUtils.smoothstep(x,.505,.567));
  return crease(z,y);
 }
};

function openings(body){
 const {F,Z,R,B}=ruler(body);
 return {
  // The cut line is almost straight. The inner edge follows the slant of the
  // grille and the far tip runs up and back into the wing.
  head:[[F(.359),.613],[F(.363),.636],[F(.404),.742],[F(.421),.755],[F(.437),.758],[F(.589),.760],[F(.681),.763],[Z(-2.030),.764],[Z(-1.915),.774],[Z(-1.892),.764],[Z(-1.893),.750],[Z(-1.942),.637],[Z(-1.949),.632],[F(.703),.619],[F(.568),.612],[F(.382),.608],[F(.362),.610]],
  grille:rounded([[-.362,.778],[.362,.778],[.307,.589],[-.307,.589]],.035),
  mouth:rounded([[-.307,.380],[.307,.380],[.276,.229],[-.276,.229]],.016),
  duct:rounded([[F(.339),.357],[F(.716),.361],[F(.683),.239],[F(.313),.225]],.021),
  // The diagonal of the tailgate starts at the top of the clear chamber.
  tail:[[R(.544),.641],[R(.548),.745],[R(.556),.845],[R(.565),.860],[R(.617),.923],[R(.631),.933],[R(.744),.929],[B(2.060),.92],[B(2.04),.913],[B(2.038),.893],[B(2.065),.655],[B(2.068),.645],[B(2.08),.640],[R(.689),.635],[R(.551),.635]],
  plate:rounded([[-.322,.842],[.322,.842],[.294,.676],[-.294,.676]],.018)
 };
}

export function a4Wall(body){
 const {length:L,spec}=body,{F,Z,R}=ruler(body),open=openings(body);
 const A=artwork(4096,1024,0,L,...wallY,spec.color),gap=seams(A),side=list=>list.map(([z,y])=>[Z(z),y]);
 A.ctx.fillStyle=A.gradient(0,.18,0,1,[[0,'#00000085'],[.25,'#00000022'],[.74,'#ffffff00'],[.84,'#ffffff15'],[1,'#ffffff03']]);A.ctx.fillRect(0,.1,L,1);
 gap([[0,.577],[F(.294),.577],[F(.349),.602],[F(.55),.608],[F(.717),.616],[Z(-1.95),.626],[Z(-1.885),.357],[Z(-1.67),.342]]);
 // The lower valance follows the same skin, so its paint cannot cover a fog lamp.
 A.fill([[0,.155],[0,.391],[F(.302),.39],[F(.355),.355],[Z(-1.89),.356],[Z(-1.685),.341],[Z(-1.685),.157]],'#232429',.46);
 gap([[0,.391],[F(.305),.389],[F(.356),.353],[Z(-1.88),.357]],false);
 gap([[F(.32),.586],[F(.349),.606],[F(.391),.74],[F(.406),.77]],false);
 gap([[F(.641),.762],[F(.656),.785],[F(.659),.815]],false);
 gap([[L,.381],[L-R(.604),.385],[Z(2.06),.389],[Z(1.69),.384]],false);
 gap([[L,.59],[L-R(.49),.59],[L-R(.525),.604],[L-R(.545),.631],[L-R(.69),.631],[Z(2.068),.637],[Z(2.06),.557],[Z(2.029),.403],[Z(1.991),.389],[Z(1.69),.384]]);
 gap([[L,.844],[L-R(.32),.843],[L-R(.550),.843]],false);
 gap([[L,.605],[L-R(.48),.605],[L-R(.525),.613],...open.tail.slice(0,6).map(([s,y])=>[L-s+.004,y+.003]),[L-R(.697),.965],[Z(2.09),.985]]);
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
 for(const sign of [-1,1])gap([[.619,-2.121],[.695,-1.83],[.736,-1.54],[.764,-1.11],[.761,-.837]].map(([x,z])=>[sign*x,z]));
 A.fill([[-.8,-.81],[0,-1.073],[.8,-.81],[.80,-.55],[-.8,-.55]],'#0a0b0d',.12);
 gap([[-.69,2.056],[-.57,2.068],[0,2.102],[.57,2.068],[.69,2.056]],false);
 return A.textures();
}

const surround=rounded([[-.756,.94],[-.523,1.081,.08],[-.19,1.269,.16],[.056,1.33,.16],[.395,1.352,.15],[1.12,1.351,.18],[1.512,1.326,.115],[1.783,.997,.040],[1.79,.991],[1.123,.985],[.35,.963]]);
const panes=[
 [[-.593,.968],[-.469,1.075,.076],[-.172,1.246,.16],[.047,1.305,.131],[.217,1.32],[.217,.98]],
 [[.326,.983],[.326,1.327],[.71,1.331],[.928,1.325],[1.049,1.002]],
 [[1.168,1.006],[1.042,1.325],[1.487,1.297,.088],[1.743,1.016,.023]]
].map(p=>rounded(p,.014));
export function a4Side(body){
 const A=artwork(2048,512,...sideZ,...sideY,body.spec.color);
 A.fill(surround,'#08090b',.37);
 for(const pane of panes)A.fill(pane,'#090e11',1);
 A.line(surround,'#9b9fa3',.009,.45,{close:true});
 A.gap([[.273,.947],[.27,1.343]],false);A.gap([[.99,1.342],[1.119,.978]],false);
 A.fill([[1.719,1.329],[1.872,1.181],[2.045,.972],[2.22,.977],[2.22,1.41],[1.756,1.41]],'#0a0b0c',.4);
 return A.textures();
}

// Dark xenon housing. The dipped beam has a convex glass lens, the high beam
// a broad segmented bowl. The indicator sits in a smaller cup around the bend.
function reflector(parts,lens,at,sign,s,y,w,h,low,indicator=false){
 const n=low?16:36,power=indicator?.92:.69,sq=v=>Math.sign(v)*Math.abs(v)**power;
 const profile=low?[[0,57],[.75,28],[.95,9],[1,8],[1.055,65]]:
  [[0,58],[.18,54],[.28,56],[.52,46],[.78,28],[.95,10],[.98,7],[1,7],[1.04,13],[1.045,68]];
 parts.add(loft(profile.map(([r,d])=>Array.from({length:n},(_,i)=>{
  const a=i*2*Math.PI/n,u=r*sq(Math.cos(a)),v=r*sq(Math.sin(a));
  const p=at(sign*(s+u*w),y+v*h,-.002);
  p[2]+=d*.001*(indicator?.54:.753);
  return [...p,u,v];
 })),indicator?1.4:1),lens);
}

const look={key:'a4-b6-xenon',reflector:`
    if(k<.5){
     // Polished chrome, dark gasket, inner retaining ring and coated glass.
     float glint=exp(-174.*dot(p-vec2(.21,.32),p-vec2(.21,.32)));
     vec3 bulb=day*vec3(.003,.010,.023)+scene*.098;
     bulb+=vec3(.35,.64,1.)*day*(glint*3.+.24*exp(-abs(p.y+.42)*13.)+.23*exp(-abs(d-.606)*46.));
     bulb+=vec3(.76,.88,1.)*beam*3.1*exp(-d*d*3.);
     vec3 ring=(.88*scene+silver)*(.14+.45*smoothstep(.72,.91,d))*(1.-.78*smoothstep(.955,1.05,d));
     ring+=vec3(.8,.92,1.)*day*(exp(-abs(d-.683)*79.)+1.6*exp(-abs(d-.925)*65.));
     outgoingLight=mix(bulb,ring,smoothstep(.63,.65,d));
    }else{
     // The folds of the high beam mirror catch strips of sky and road.
     float row=floor(p.y*5.5);
     float slope=(fract(p.y*5.5)-.5)*.84;
     float fluting=.19*cos(p.x*39.+row);
     vec3 bend=incident(normalize(ray+vec3(fluting,slope-.71*p.y,.23)),.8);
     float streak=abs(slope+.32*sin(row*2.+p.x*2.7));
     float flash=exp(-streak*11.)*(.46+.33*sin(row*16.+5.*p.x))+.33*exp(-abs(p.x+.32)*29.);
     vec3 mirror=.66*bend+day*vec3(.87,.94,1.)*(.018+1.14*flash);
     vec3 cone=mix(mirror,silver*.86+.17*scene,smoothstep(.91,.97,d));
     vec3 bulb=k>1.2?vec3(.87,.18,.008):vec3(.14,.16,.18);
     outgoingLight=mix(cone,bulb*day*(.24+.78*smoothstep(-.16,.19,p.y))+.21*scene,1.-smoothstep(.17,.22,d));
     outgoingLight+=silver*exp(-abs(d-.23)*64.)+vec3(.91,.96,1.)*beam*(k>1.2?0.:.30)*exp(-d*d*2.);
    }
`,floor:`
    float ledge=.630+.034*max(0.,p.x-.56);
    float base=1.-smoothstep(ledge,ledge+.006,p.y);
    float flank=1.-smoothstep(.402,.444,p.x-.33*(p.y-.62));
    vec3 graphite=vec3(.003,.005,.009)*day+.043*scene+.032*silver;
    float rib=pow(.5+.5*cos(p.x*490.),3.)*(1.-smoothstep(.002,.006,fwidth(p.x)));
    float turn=smoothstep(.752,.915,p.x);
    // Moulded bridge between the two bowls, with a folded chrome return.
    float valley=length((p-vec2(.616,.701))*vec2(14.,13.));
    float arch=exp(-abs(valley-.96)*14.);
    graphite+=silver*(.045+.39*arch)+scene*.042;
    vec3 bezel=silver*(.125+.46*rib)+.16*scene;
    float scallop=.5+.5*sin(p.x*125.+sin(p.x*34.)*4.);
    vec3 trim=(.61*silver+.54*scene)*(.46+.50*scallop);
    outgoingLight=mix(mix(graphite,bezel,turn),trim,max(base,flank));
`,tail:`
    // Raised rim and a stepped prismatic window, all measured from the hatch.
    float fw=max(.0006,max(fwidth(p.x),fwidth(p.y))),rim=(k-3.)*.05;
    float x=p.x-.091*(p.y-.64),y=p.y+.017*p.x;
    float fade=1.-smoothstep(.002,.008,fw);
    float side=smoothstep(.206-fw,.210+fw,x);
    float clearDist=min(min(x-.009,.202-x),min(y-.747,.846-y));
    float clearPane=smoothstep(-fw,fw,clearDist);
    float upper=smoothstep(.84-fw,.84+fw,y);
    float band=cos((y-.793)*135.);
    float ribs=cos(496.*x+1.6*sin(y*86.))*fade;
    float prisms=cos(780.*y+.38*ribs)*fade;
    float focus=exp(-abs(x-.112)*9.);
    float fillet=exp(-abs(clearDist)*300.);
    float top=exp(-abs(y-.89)*39.);
    float bottom=exp(-abs(y-.686)*43.);
    float ridges=exp(-abs(y-.913)*450.)+exp(-abs(y-.666)*450.);
    float seam=max(exp(-abs(x-.209)*480.),fillet);
    // Red reflectors under the moulded cap.
    float shelf=exp(-abs(y-.885)*120.)+exp(-abs(y-.683)*140.)+.52*exp(-abs(y-.714)*165.);
    float lensEdge=min(.194-x,min(y-.849,.918-y));
    shelf+=.97*exp(-abs(lensEdge-.009)*226.)*smoothstep(.016,.09,x);
    float returns=(.21+.175*ribs+.045*prisms)*smoothstep(.755,.90,y);
    float reflector=mix(.138+focus*(.66*top+.68*bottom+.40*shelf)+.062*ridges,.48+returns,side);
    vec3 ruby=vec3(1.,.001,.014)*day*reflector;
    ruby+=vec3(1.,.017,.009)*(beam*(.055+.42*bottom+.14*side)+brake*(.1+2.7*top*focus+.21*side));
    // Two rows of clear diffusers separated by a narrow bright lip.
    float centre=exp(-abs(y-.793)*380.);
    float striation=(.45+.17*ribs+.064*prisms)*(.98-.35*band+.22*sin(310.*y));
    vec3 sparkle=incident(normalize(ray+vec3(.37*ribs,.26*prisms,.16)),1.8);
    vec3 clearLamp=day*vec3(.72,.85,1.)*(striation+.46*centre+.77*fillet)+sparkle*(.10+.35*striation);
    clearLamp+=vec3(1.,.96,.89)*s4Lights.z*(.20+1.74*striation);
    vec3 inner=mix(ruby,clearLamp,clearPane)*(1.-.75*seam);
    float fresnel=pow(max(0.,1.-abs(dot(normal,geometryViewDir))),3.);
    vec3 glass=incident(ray,.6)*(.042+.28*fresnel+.10*smoothstep(.822,.918,y));
    glass+=day*vec3(.81,.22,.21)*(.12*exp(-abs(rim-.012)*500.)+.16*exp(-abs(y-.924)*210.));
    outgoingLight=mix(vec3(.053,.0005,.002)*day,inner,smoothstep(.002,.008,rim))+glass;
`};

function*lamps(parts,mats,body,lights){
 const {chrome,dark,black,paint}=mats,{F}=ruler(body),o=openings(body);
 const {form,bar,bowl,cover,clear,at,low}=lampKit(parts,body),lens=optics(lights,look);
 const grille=form(o.grille,1),mouth=form(o.mouth,1);
 grille([[-.009,-4],[-.007,5],[-.003,9],[.005,8],[.008,0],[.009,-12]],chrome);
 grille([[.006,-4],[.012,-22],[1,-25]],dark);
 mouth([[-.007,-5],[-.004,4],[.001,5],[.004,0]],chrome);
 mouth([[.002,0],[.009,-9],[.016,-30],[1,-34]],black);
 for(let i=0;i<8;i++){
  const w=.304+i*.006;
  bar(mats.trim,-w,w,.606+i*.022,.003,.001,.022);
  bar(mats.steel,-w,w,.607+i*.022,.00065,.002,.003);
  if(i<5)bar(mats.trim,-w+.032,w-.032,.251+i*.025,.0045,.001,.014);
 }
 if(!low)for(let i=-7;i<=7;i++){
  const post=d=>[.603,.673,.75].map(y=>at(i*.041+d,y,-.004));
  parts.strip(mats.trim,post(-.003),post(.003));
 }
 rings(parts,chrome,body,.687,.04,.0061,.018,false,-.25);
 const pocket=form(o.plate,1,true);
 pocket([[-.004,-3],[0,1],[.008,-8],[.018,-24],[1,-25]],paint);
 const lip=(y,d)=>Array.from({length:35},(_,i)=>at((i-17)*.018,y,d,true));
 parts.strip(mats.dark,lip(.833,.004),lip(.826,-.017));
 parts.strip(paint,lip(.846,.005),lip(.833,.004));
 for(const sign of [-1,1]){
  yield;
  const lamp=form(o.head,sign);
  lamp([[-.002,-6],[-.001,2],[.001,2],[.003,-6]],dark);
  lamp([[.002,-3],[.004,-2],[.006,-5]],mats.frame);
  lamp([[.004,-6],[.009,-16],[.016,-29],[.030,-47],[1,-53]],lens,2);
  yield;
  reflector(parts,lens,at,sign,.493,.696,.069,.056,low);
  bowl(lens,sign,0,.618,.701,.054,.054);
  reflector(parts,lens,at,sign,.816,.704,.053,.042,low,true);
  lamp([[0,2],[.009,5],[.032,7],[1,8]],clear);
  // Flush washer covers on the painted face below the xenon lamps.
  const washer=form(rounded([[F(.523),.548],[F(.616),.548],[F(.624),.502],[F(.531),.502]],.01),sign);
  washer([[-.002,-.5],[-.001,1],[.001,1]],mats.dark);
  washer([[0,.5],[.003,2],[1,2]],paint);
  yield;
  const duct=form(o.duct,sign);
  duct([[-.006,-5],[0,6],[.008,3],[.014,-29],[1,-32]],black);
  for(let i=0;i<4;i++){
   const y=.25+.027*i,end=.596-Math.sqrt(Math.max(0,.053**2-(y-.29)**2));
   bar(mats.trim,sign*F(.326+.006*i),sign*F(end),y,.004,.003,.015);
   bar(mats.trim,sign*F(1.192-end),sign*F(.68+.005*i),y,.004,.003,.015);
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
  cover(lens,o.tail,sign,{inner:true,out:.007,edge:.015});
  parts.box(mats.frame,at(.13*sign,.829,-.008,true),[.047,.008,.015],.003);
 }
 rings(parts,chrome,body,.906,.026,.0042,.007,true,-.38);
}

export function*a4Trim(args){
 const {lights,parts,mats,body,band,decal,plate,roofEdge,sides,over}=args;
 const {sz:S,length:L}=body,{paint,black}=mats,{low,frame,moulding,grip,mirror}=trimKit(parts,over,body,roofEdge);
 mats.trim.color.set(0x303238);mats.rail.color.set(0xabb1b6);finish(mats.rail,'alloy');finish(mats.mirror,'mirror');
 yield;yield*lamps(parts,mats,body,lights);yield;
 for(const sign of [-1,1]){
  mirror(mats,paint,[.977,1.008,-.586],[.104,.068],sign);
  yield;
  frame(mats.rail,surround,.013,.0045,sign);
  if(!low)for(const pane of panes)frame(black,pane,.010,.0025,sign);
  yield;
  for(const z of [.107,.964])grip(paint,S(z),.823+(z+.2)*.021,sign,.086,.022);
  moulding(paint,S(-.732),S(.248),.421,.457,.011,sign,.004);
  moulding(paint,S(.267),S(.923),.425,.461,.011,sign,.003);
  band(black,S(-.938),S(.94),.194,.289,.011,sign);
  band(mats.trim,S(1.72),L,.214,.381,.007,sign);
  band(mats.trim,S(1.72),L,.369,.38,.008,sign);
  yield;
  const x=sign*.49;
  parts.add(new T.CylinderGeometry(.036,.036,.16,sides(28),1,true),mats.steel,[x,.263,2.135],[Math.PI/2,0,0]);
  parts.add(new T.TorusGeometry(.034,.003,low?4:8,sides(32)),mats.chrome,[x,.263,2.215]);
  parts.add(new T.CircleGeometry(.033,sides(28)),mats.floor,[x,.263,2.21]);
 }
 decal(mats.dark,false,0,.463,.55,.13,.01);decal(plate,false,0,.463,.52,.112,.018);
 decal(mats.dark,true,0,.757,.54,.125,-.021);decal(plate,true,0,.757,.52,.112,-.016);
 mats.emblem.userData.old=[.62,.54,.88,.96];
 decal(mats.emblem,true,-.427,.703,.098,.043,.005,mats.emblem.userData.old);
 decal(mats.emblem,true,.424,.703,.126,.037,.006,[.55,.10,.95,.38]);
 yield;yield*avantRoof({...args,aerial:false});
}
