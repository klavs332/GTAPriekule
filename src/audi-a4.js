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
 dome:.009,fold:[.441,.106],crown:6,lip:.052,nose:.135,fillet:.021,crease:0,
 plan:[[0,-2.253],[.30,-2.24],[.54,-2.213],[.676,-2.182],[.78,-2.087],[.821,-1.895],[.837,-1.70],[.859,-1.32],[.882,-.45],[.883,.62],[.866,1.32],[.852,1.68],[.837,1.952],[.806,2.095],[.742,2.194],[.62,2.247],[.34,2.283],[0,2.291]],
 front:[[.16,.085],[.20,.043],[.23,.039],[.325,.024],[.35,.024],[.372,.011],[.426,.004],[.49,0],[.54,.006],[.58,.024],[.603,.038],[.647,.048],[.75,.085],[.802,.116]],
 rear:[[.188,.138],[.232,.101],[.324,.055],[.368,.043],[.388,.031],[.435,.012],[.501,0],[.537,.003],[.57,.013],[.59,.046],[.61,.083],[.646,.084],[.756,.091],[.84,.104],[.927,.133],[1,.176]],
 side:[[.16,.056],[.225,.032],[.315,.026],[.435,.009],[.592,0],[.742,.001],[.84,.011],[.913,.018],[1,.052]],
 shoulder:[[-2.253,.785],[-2.16,.789],[-2.106,.812],[-1.92,.840],[-1.50,.883],[-1.0,.914],[-.71,.935],[-.19,.947],[.85,.963],[1.70,.985],[2.12,.986],[2.291,.977]],
 deck:[[-2.253,.785],[-2.12,.814],[-1.95,.864],[-1.52,.922],[-1.18,.951],[-.9,.984],[-.50,1],[1.87,1.01],[2.10,.996],[2.291,.977]],
 sill:[[-2.253,.17],[-1.89,.182],[-1.69,.195],[1.66,.195],[1.92,.218],[2.291,.212]],
 lean:.487,cowl:-.63,boot:1.99,bow:6,tuck:z=>.09*T.MathUtils.smoothstep(z,.7,1.84),
 silhouette:[[-1.056,.980,-.78,.932],[-.72,1.153,-.535,1.09],[-.37,1.329,-.211,1.289],[-.087,1.390,.03,1.351],[.32,1.414,.37,1.373],[.97,1.418,.97,1.373],[1.53,1.399,1.50,1.36],[1.758,1.364,1.72,1.316],[1.887,1.245,1.84,1.205],[1.997,1.114,1.95,1.083],[2.10,.986,2.049,.975]],
 relief(x,z,y){
  if(z<-1.87){
   const line=.412+.116*(y-.58);
   return .017*(1-T.MathUtils.smoothstep(x,line,line+.047))*T.MathUtils.smoothstep(y,.52,.61);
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
  head:[[F(.433),.606],[F(.441),.643],[F(.461),.735],[F(.478),.749],[F(.503),.755],[F(.601),.765],[F(.697),.777],[Z(-2.039),.788],[Z(-1.945),.800],[Z(-1.932),.793],[Z(-1.933),.770],[Z(-1.974),.666],[Z(-1.984),.656],[F(.729),.627],[F(.584),.605],[F(.448),.600],[F(.434),.600]],
  // Near-vertical flanks, tight bottom radii and a shallow crown across the grille.
  grille:rounded([[-.411,.761,.047],[.411,.761,.047],[.386,.579],[-.386,.579]],.009),
  mouth:rounded([[-.364,.363],[.364,.363],[.336,.249],[-.336,.249]],.023),
  duct:rounded([[F(.391),.36],[F(.768),.372],[F(.734),.253],[F(.364),.24]],.021),
  // The diagonal of the tailgate starts at the top of the clear chamber.
  tail:[[R(.544),.641],[R(.548),.745],[R(.556),.845],[R(.565),.860],[R(.623),.924],[R(.636),.932],[R(.744),.929],[B(2.061),.925],[B(2.053),.916],[B(2.052),.891],[B(2.065),.655],[B(2.068),.645],[B(2.08),.640],[R(.689),.635],[R(.551),.635]],
  plate:rounded([[-.322,.842],[.322,.842],[.294,.676],[-.294,.676]],.018)
 };
}

export function a4Wall(body){
 const {length:L,spec}=body,{F,Z,R}=ruler(body),open=openings(body);
 const A=artwork(4096,1024,0,L,...wallY,spec.color),gap=seams(A),side=list=>list.map(([z,y])=>[Z(z),y]);
 A.ctx.fillStyle=A.gradient(0,.18,0,1,[[0,'#00000085'],[.25,'#00000022'],[.74,'#ffffff00'],[.84,'#ffffff15'],[1,'#ffffff03']]);A.ctx.fillRect(0,.1,L,1);
 gap([[0,.569],[F(.367),.569],[F(.414),.576],[F(.434),.596],[F(.574),.601],[F(.718),.622],[Z(-1.988),.652],[Z(-1.939),.37],[Z(-1.67),.343]]);
 // The lower valance follows the same skin, so its paint cannot cover a fog lamp.
 A.fill([[0,.155],[0,.366],[F(.40),.367],[F(.736),.378],[Z(-1.94),.369],[Z(-1.685),.341],[Z(-1.685),.157]],'#232429',.46);
 gap([[0,.366],[F(.4),.367],[F(.736),.378],[Z(-1.94),.369]],false);
 const seam=F(.734);
 gap([[F(.720),.779],[seam,body.shoulder(body.plan(seam)[1])]],false);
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
 // End the bonnet seam exactly where it passes from the deck to the wing.
 const seam=ruler(body).F(.734),edge=body.surf(seam,body.shoulder(body.plan(seam)[1]));
 for(const sign of [-1,1])gap([[edge[0]+.004,edge[2]-.01],[.732,-1.83],[.755,-1.54],[.769,-1.11],[.761,-.837]].map(([x,z])=>[sign*x,z]));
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
 const n=low?16:36,power=indicator?.96:.81,sq=v=>Math.sign(v)*Math.abs(v)**power;
 const profile=low?[[0,57],[.75,28],[.95,9],[1,8],[1.055,65]]:
  [[0,58],[.18,54],[.28,56],[.52,46],[.78,28],[.95,10],[.98,7],[1,7],[1.04,13],[1.045,68]];
 parts.add(loft(profile.map(([r,d])=>Array.from({length:n},(_,i)=>{
  const a=i*2*Math.PI/n,u=r*sq(Math.cos(a)),v=r*sq(Math.sin(a));
  const p=at(sign*(s+u*w),y+v*h,-.002);
  p[2]+=d*.001*(indicator?.54:.753);
  return [...p,u,v];
 })),indicator?1.4:1),lens);
}

// The projector looks straight along the road. Only the outer bezel wraps
// around the wing. Each ring gives radius and recess behind the clear cover.
function projector(parts,lens,at,sign,low){
 const s=.689,y=.709,centre=at(sign*s,y,0),n=low?20:40;
 const rings=low?[[0,14],[.55,26],[.68,29],[.98,8],[1.08,42]]:
  [[0,14],[.21,15],[.39,18],[.55,23],[.618,29],[.647,29],[.68,25],[.73,24],[.79,19],[.94,8],[.984,7],[1.02,10],[1.05,16],[1.06,50]];
 parts.add(loft(rings.map(([r,d])=>Array.from({length:n},(_,i)=>{
  const a=i*2*Math.PI/n,u=r*Math.cos(a),v=r*Math.sin(a);
  const [x,h,z]=at(sign*(s+u*.064),y+v*.055,0),t=T.MathUtils.smoothstep(r,.5,.95);
  return [T.MathUtils.lerp(centre[0]+sign*u*.055,x,t),h,T.MathUtils.lerp(centre[2],z,t)+d*.001,u,v];
 })),0),lens);
}

const look={key:'a4-b6-xenon',reflector:`
    if(k<.5){
     // Polished chrome, dark gasket, inner retaining ring and coated glass.
     float glint=exp(-174.*dot(p-vec2(.21,.32),p-vec2(.21,.32)));
     vec3 bulb=day*vec3(.002,.006,.014)+scene*.073;
     bulb+=vec3(.35,.64,1.)*day*(glint*2.+.13*exp(-abs(p.y+.42)*13.)+.23*exp(-abs(d-.606)*46.));
     bulb+=vec3(.76,.88,1.)*beam*3.1*exp(-d*d*3.);
     vec3 ring=(.72*scene+silver)*(.085+.41*smoothstep(.72,.91,d))*(1.-.78*smoothstep(.955,1.05,d));
     ring+=vec3(.8,.92,1.)*day*(exp(-abs(d-.683)*79.)+1.6*exp(-abs(d-.925)*65.));
     outgoingLight=mix(bulb,ring,smoothstep(.63,.65,d));
    }else{
     // The folds of the high beam mirror catch strips of sky and road.
     float row=floor(p.y*4.);
     float slope=(fract(p.y*4.)-.5)*.84;
     float fluting=.33*cos(p.x*24.+row);
     vec3 bend=incident(normalize(ray+vec3(fluting,slope-.71*p.y,.23)),.8);
     float streak=abs(slope+.32*sin(row*2.+p.x*2.7));
     float flash=exp(-streak*11.)*(.46+.33*sin(row*16.+5.*p.x))+.33*exp(-abs(p.x+.32)*29.);
     float seam=abs(fract(p.x*3.5+.125*row)-.5);
     float shield=.18+.82*smoothstep(-.7,.67,-p.y+fluting);
     vec3 mirror=.41*bend+day*vec3(.86,.91,1.)*shield*(.042+flash*1.39+.22*exp(-seam*22.));
     vec3 cone=mix(mirror,silver*.86+.17*scene,smoothstep(.91,.97,d));
     vec3 bulb=k>1.2?vec3(.87,.18,.008):vec3(.14,.16,.18);
     outgoingLight=mix(cone,bulb*day*(.24+.78*smoothstep(-.16,.19,p.y))+.21*scene,1.-smoothstep(.17,.22,d));
     outgoingLight+=silver*(exp(-abs(d-.23)*64.)+exp(-abs(d-.93)*80.));
     if(k>1.1&&k<1.3)outgoingLight=outgoingLight*.19+scene*.074;
     if(k>1.3)outgoingLight*=.45+.32*smoothstep(-.4,.42,-p.y);
     if(k<1.1)outgoingLight=outgoingLight*.74+vec3(.91,.96,1.)*beam*.30*exp(-d*d*2.);
    }
`,floor:`
    // Graphite surround above a narrow fluted parking lamp at the bottom.
    float x=p.x,y=p.y,ledge=.628+.058*smoothstep(.53,1.04,x);
    float base=1.-smoothstep(ledge,ledge+.004,y);
    float shade=1.-smoothstep(.739,.786,y);
    vec3 graphite=vec3(.003,.006,.009)*day+.028*scene+.025*silver;
    float focus=1.-smoothstep(.002,.006,fwidth(x));
    float rib=pow(.5+.5*cos(x*786.),3.)*focus;
    float seam=exp(-abs(y-ledge)*685.);
    float facet=.5+.5*cos(x*156.+.89*sin(y*190.));
    float inner=1.-smoothstep(.455,.495,x-.18*(y-.62));
    vec3 corner=silver*(.074+.37*rib)+.09*scene;
    vec3 mask=mix(graphite,corner,max(inner,smoothstep(.782,.937,x)));
    vec3 lower=(.185*silver+.15*scene)*(.25+.51*facet+.22*rib);
    lower+=vec3(.9,.91,1.)*day*(.008+.045*rib)*exp(-abs(y-ledge+.018)*44.);
    float lip=exp(-abs(y-ledge+.028)*515.);
    outgoingLight=mix(mask,lower,base)*(.32+.68*shade)*(1.-.89*seam)+silver*.49*lip;
`,tail:`
    // Raised rim and a stepped prismatic window, all measured from the hatch.
    float fw=max(.0006,max(fwidth(p.x),fwidth(p.y))),rim=(k-3.)*.05;
    float x=p.x-.079*(p.y-.64),y=p.y+.005*p.x;
    float fade=1.-smoothstep(.002,.008,fw);
    float side=smoothstep(.214-fw,.218+fw,x);
    float clearDist=min(min(x-.009,.209-x),min(y-.747,.846-y));
    float clearPane=smoothstep(-fw,fw,clearDist);
    float band=cos((y-.793)*135.);
    float ribs=cos(448.*x+.70*sin(y*104.))*fade;
    float prisms=cos(780.*y+.38*ribs)*fade;
    float focus=exp(-abs(x-.112)*9.);
    float fillet=exp(-abs(clearDist)*300.);
    float top=exp(-abs(y-.89)*39.);
    float bottom=exp(-abs(y-.686)*43.);
    float ridges=exp(-abs(y-.913)*450.)+exp(-abs(y-.666)*450.);
    float seam=max(exp(-abs(x-.216)*480.),fillet);
    // Red reflectors under the moulded cap.
    float shelf=exp(-abs(y-.885)*120.)+exp(-abs(y-.683)*140.)+.52*exp(-abs(y-.714)*165.);
    float lensEdge=min(.203-x,min(y-.849,.918-y));
    shelf+=.97*exp(-abs(lensEdge-.009)*226.)*smoothstep(.016,.09,x);
    float returns=(.14+.155*ribs+.03*prisms)*smoothstep(.77,.90,y)+.13*bottom;
    float reflector=mix(.138+focus*(.66*top+.68*bottom+.40*shelf)+.062*ridges,.33+returns,side);
    vec3 ruby=vec3(1.,.001,.014)*day*reflector;
    ruby+=vec3(1.,.017,.009)*(beam*(.055+.42*bottom+.14*side)+brake*(.1+2.7*top*focus+.21*side));
    // Two rows of clear diffusers separated by a narrow bright lip.
    float centre=exp(-abs(y-.793)*380.);
    float striation=(.33+.122*ribs+.038*prisms)*(.91-.44*band+.16*sin(310.*y));
    striation+=.27*exp(-abs(y-.816)*189.)+.17*exp(-abs(y-.765)*290.);
    vec3 sparkle=incident(normalize(ray+vec3(.37*ribs,.26*prisms,.16)),1.8);
    vec3 clearLamp=day*vec3(.72,.85,1.)*(striation+.46*centre+.77*fillet)+sparkle*(.10+.35*striation);
    clearLamp+=vec3(1.,.96,.89)*s4Lights.z*(.20+1.74*striation);
    vec3 inner=mix(ruby,clearLamp,clearPane)*(1.-.75*seam);
    float fresnel=pow(max(0.,1.-abs(dot(normal,geometryViewDir))),3.);
    vec3 glass=incident(ray,.6)*(.052+.35*fresnel+.16*smoothstep(.814,.919,y));
    glass+=day*vec3(.81,.22,.21)*(.12*exp(-abs(rim-.012)*500.)+.16*exp(-abs(y-.924)*210.));
    outgoingLight=mix(vec3(.053,.0005,.002)*day,inner,smoothstep(.002,.008,rim))+glass;
`};

function*lamps(parts,mats,body,lights){
 const {chrome,dark,black,paint}=mats,{F}=ruler(body),o=openings(body);
 const {form,bar,cover,clear,at,low}=lampKit(parts,body),lens=optics(lights,look);
 const grille=form(o.grille,1),mouth=form(o.mouth,1);
 grille([[-.008,-4],[-.006,2],[-.004,6],[.002,6],[.006,0],[.009,-12]],chrome);
 grille([[.005,-4],[.012,-22],[1,-25]],dark);
 mouth([[-.006,-4],[-.003,3],[.001,4],[.004,0]],chrome);
 mouth([[.002,0],[.009,-9],[.016,-30],[1,-34]],black);
 for(let i=0;i<6;i++){
  const w=.38+i*.0039;
  bar(black,-w,w,.598+i*.028,.0034,.002,.013);
  bar(mats.steel,-w,w,.60+i*.028,.00085,.003,.003);
  if(i<4)bar(mats.trim,-w+.043,w-.043,.266+i*.026,.0037,.001,.014);
 }
 if(!low)for(let i=-6;i<=6;i++){
  const post=d=>[.591,.673,.75].map(y=>at(i*.057+d,y,-.007));
  parts.strip(mats.trim,post(-.0016),post(.0016));
 }
 rings(parts,chrome,body,.669,.046,.0048,.013,false,.341);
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
  lamp([[.004,-4],[.009,-10],[.016,-23],[.030,-48],[1,-56]],lens,2);
  yield;
  reflector(parts,lens,at,sign,.553,.699,.068,.054,low);
  projector(parts,lens,at,sign,low);
  reflector(parts,lens,at,sign,.827,.723,.051,.040,low,true);
  lamp([[0,2],[.009,4],[.032,6],[1,8]],clear);
  // Flush washer covers on the painted face below the xenon lamps.
  const washer=form(rounded([[F(.610),.577],[F(.697),.589],[F(.703),.538],[F(.612),.524]],.01),sign);
  washer([[-.001,-.5],[0,.8],[.001,.8]],mats.dark);
  washer([[.0008,.5],[.003,1.3],[.011,1.35],[.019,1.4],[1,1.4]],paint);
  yield;
  const duct=form(o.duct,sign);
  duct([[-.006,-5],[0,6],[.008,3],[.014,-29],[1,-32]],black);
  for(let i=0;i<4;i++){
   const y=.262+.028*i,end=.658-Math.sqrt(Math.max(0,.053**2-(y-.304)**2));
   bar(mats.trim,sign*F(.376+.006*i),sign*F(end),y,.003,.003,.015);
   bar(mats.trim,sign*F(1.316-end),sign*F(.73+.006*i),y,.003,.003,.015);
  }
  const fog=at(sign*F(.658),.304,.002);
  parts.add(new T.TorusGeometry(.046,.008,low?4:8,low?16:32),black,fog,[0,-sign*.38,0]);
  // Keep the whole reflector within the 32 mm deep recess.
  const n=low?14:28;
  const cup=loft([[0,.021],[.4,.018],[.93,.003],[1,0]].map(([r,d])=>Array.from({length:n},(_,i)=>{
   const a=i*2*Math.PI/n,u=r*Math.cos(a),v=r*Math.sin(a);
   return [.042*u,.042*v,d,u,v];
  })),1.15);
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
 mats.trim.color.set(0x26292d);mats.rail.color.set(0xabb1b6);finish(mats.rail,'alloy');finish(mats.mirror,'mirror');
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
 decal(mats.dark,false,0,.452,.545,.126,.008);decal(plate,false,0,.452,.52,.112,.013);
 decal(mats.dark,true,0,.757,.54,.125,-.021);decal(plate,true,0,.757,.52,.112,-.016);
 mats.emblem.userData.old=[.62,.54,.88,.96];
 decal(mats.emblem,true,-.427,.703,.098,.043,.005,mats.emblem.userData.old);
 decal(mats.emblem,true,.424,.703,.126,.037,.006,[.55,.10,.95,.38]);
 yield;yield*avantRoof({...args,aerial:false});
}
