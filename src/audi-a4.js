// Audi A4 Avant B6 (8E). Dimensions in metres, nose at -Z. The lamp openings
// and their inserts share the same coordinates along the curved body shell.
import * as T from 'three';
import {artwork,deckZ,sideY,sideZ,wallY} from './bodywork.js';
import {avantRoof,lampKit,optics,rounded,ruler,scoop,seams,shoulderLine,trimKit} from './audi-s4.js';
import {rings} from './audi80.js';
import {loft} from './touring-lamps.js';
import {finish} from './car-finish.js';

const step=T.MathUtils.smoothstep;
const crease=shoulderLine([[-1.987,.762],[-1.40,.808],[-.50,.846],[.4,.866],[1.50,.888],[2.12,.907]],.011);
export const a4Body={
 color:'#2d1045',plate:'A4 B6',badge:'A4',dial:260,shine:380,flake:.55,coat:.06,
 axles:[-1.325,1.325],track:.758,radius:.317,arch:.366,flare:.023,
 dome:.011,fold:[.421,.135],crown:6,lip:.052,nose:.196,crease:0,
 // Roll from the bonnet into the broad front wing, tapering to the door.
 fillet:z=>.021+.060*step(z,-2.202,-1.935)*(1-step(z,-1.58,-.73)),
 plan:[[0,-2.253],[.30,-2.24],[.54,-2.218],[.683,-2.174],[.79,-2.083],[.851,-1.895],[.862,-1.70],[.859,-1.32],[.882,-.45],[.883,.62],[.866,1.32],[.852,1.68],[.837,1.952],[.806,2.095],[.742,2.194],[.62,2.247],[.34,2.283],[0,2.291]],
 front:[[.16,.104],[.203,.053],[.222,.042],[.243,.046],[.335,.032],[.36,.026],[.375,.010],[.40,.005],[.488,0],[.511,.003],[.528,.015],[.555,.051],[.59,.074],[.625,.078],[.714,.094],[.775,.113],[.802,.124]],
 rear:[[.188,.138],[.232,.101],[.324,.055],[.368,.043],[.388,.031],[.435,.012],[.501,0],[.537,.003],[.57,.013],[.59,.046],[.61,.083],[.646,.084],[.756,.091],[.84,.104],[.927,.133],[1,.176]],
 side:[[.16,.056],[.225,.032],[.315,.026],[.435,.009],[.592,0],[.742,.001],[.84,.011],[.913,.018],[1,.052]],
 shoulder:[[-2.253,.781],[-2.16,.800],[-2.046,.821],[-1.92,.840],[-1.50,.883],[-1.0,.914],[-.71,.935],[-.19,.947],[.85,.963],[1.70,.985],[2.12,.986],[2.291,.977]],
 deck:[[-2.253,.781],[-2.12,.817],[-1.95,.859],[-1.52,.922],[-1.18,.951],[-.9,.984],[-.50,1],[1.87,1.01],[2.10,.996],[2.291,.977]],
 sill:[[-2.253,.17],[-1.89,.182],[-1.69,.195],[1.66,.195],[1.92,.218],[2.291,.212]],
 lean:.487,cowl:-.63,boot:1.99,bow:6,tuck:z=>.09*T.MathUtils.smoothstep(z,.7,1.84),
 silhouette:[[-1.056,.980,-.78,.932],[-.72,1.153,-.535,1.09],[-.37,1.329,-.211,1.289],[-.087,1.390,.03,1.351],[.32,1.414,.37,1.373],[.97,1.418,.97,1.373],[1.53,1.399,1.50,1.36],[1.758,1.364,1.72,1.316],[1.887,1.245,1.84,1.205],[1.997,1.114,1.95,1.083],[2.10,.986,2.049,.975]],
 relief(x,z,y){
  if(z<-1.87){
   // Fade the return beside the grille into the bonnet before it reaches the rim.
   const line=.397+.126*(y-.58),blend=step(y,.68,.795);
   const bonnet=.027*(1-step(x,line-.105*blend,line+.039+.156*blend))*step(y,.548,.587);
   // Flat belt below the rounded shoulder of the bumper, swept up at the ends.
   const belt=.002*(1-step(z,-2.09,-1.87))*Math.exp(-(((y-.501-.025*step(x,.41,.8))/.037)**2));
   return bonnet+belt+crease(z,y);
  }
  if(z>2.145)return .012*Math.exp(-(((y-.844)/.02)**2))*(1-T.MathUtils.smoothstep(x,.505,.567));
  return crease(z,y);
 }
};

function openings(body){
 const {F,Z,R,B}=ruler(body);
 return {
  // Shallow wedge with a pointed inner heel. The top meets the bonnet seam
  // before turning onto the wing, the lower edge is almost straight in profile.
  head:[[F(.442),.618],[F(.460),.672],[F(.486),.732],[F(.498),.747],[F(.516),.751],
   [F(.615),.759],[F(.728),.766],[Z(-2.057),.771],[Z(-2.014),.772],[Z(-1.998),.767],
   [Z(-1.994),.750],[Z(-2.008),.670],[Z(-2.023),.652],[F(.735),.634],[F(.610),.621],
   [F(.492),.614],[F(.451),.612]],
  grille:rounded([[-.411,.757,.045],[.411,.757,.045],[.386,.582],[-.386,.582]],.008),
  mount:rounded([[-.297,.508],[.297,.508],[.292,.376],[-.292,.376]],.012),
  mouth:rounded([[-.369,.365],[.369,.365],[.341,.251],[-.341,.251]],.027),
  duct:rounded([[F(.391),.364],[F(.625),.374],[F(.781),.396],[F(.753),.28],[F(.597),.254],[F(.364),.241]],.013),
  // The diagonal of the tailgate starts at the top of the clear chamber.
  tail:[[R(.544),.641],[R(.548),.745],[R(.556),.845],[R(.565),.860],[R(.623),.924],[R(.636),.932],[R(.744),.929],[B(2.061),.925],[B(2.053),.916],[B(2.052),.891],[B(2.065),.655],[B(2.068),.645],[B(2.08),.640],[R(.689),.635],[R(.551),.635]],
  plate:rounded([[-.322,.842],[.322,.842],[.294,.676],[-.294,.676]],.018)
 };
}

// Follow the roll of the wing to the point where the bonnet texture takes over.
function bonnetSeam(body){
 const s=ruler(body).F(.705),point=(d,h)=>[s+d,body.shoulder(body.plan(s+d)[1])-h];
 return [[s,.765],point(.007,.013),point(.017,.004),point(.031,0)];
}

export function a4Wall(body){
 const {length:L,spec}=body,{F,Z,R}=ruler(body),open=openings(body);
 const A=artwork(4096,1024,0,L,...wallY,spec.color),gap=seams(A),side=list=>list.map(([z,y])=>[Z(z),y]);
 A.ctx.fillStyle=A.gradient(0,.18,0,1,[[0,'#00000085'],[.25,'#00000022'],[.74,'#ffffff00'],[.84,'#ffffff15'],[1,'#ffffff03']]);A.ctx.fillRect(0,.1,L,1);
 gap([[0,.572],[F(.380),.572],[F(.416),.581],[F(.44),.607],...open.head.slice(12,16).reverse().map(([s,y])=>[s,y-.004]),[Z(-1.947),.387],[Z(-1.67),.343]]);
 const edge=[[0,.37],[F(.39),.37],[F(.625),.38],[F(.781),.402],[Z(-1.94),.385],[Z(-1.685),.341]];
 A.fill([[0,.155],...edge,[Z(-1.685),.157]],'#232429',.46);
 gap(edge);
 // A second slim opening just above the lower lip.
 const slot=rounded([[F(.369),.228],[F(.592),.239],[F(.733),.254],[F(.716),.237],[F(.592),.219],[F(.371),.207]],.008);
 A.fill(slot,'#0b0c10',.05);
 A.line([[F(.376),.207],[F(.592),.219],[F(.715),.237]],'#393a40',.003,.46,{soft:true});
 // The washer cap follows the curved bumper, including its rounded shoulder.
 const cap=rounded([[F(.611),.576],[F(.699),.587],[F(.677),.545],[F(.585),.534]],.009);
 A.line(cap,'#090614bc',.0022,.05,{close:true});
 gap(bonnetSeam(body));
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
 const edge=body.surf(...bonnetSeam(body).at(-1));
 for(const sign of [-1,1])gap([[edge[0]-.001,edge[2]-.003],[edge[0]+.016,edge[2]+.057],[.718,-1.83],[.755,-1.54],[.769,-1.11],[.761,-.837]].map(([x,z])=>[sign*x,z]));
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
 const n=low?16:40,power=indicator?1:.79,sq=v=>Math.sign(v)*Math.abs(v)**power;
 const profile=low?[[0,49],[.74,30],[.92,12],[1,11],[1.04,49]]:
  [[0,45],[.15,41],[.23,44],[.36,41],[.54,35],[.72,25],[.84,18],[.90,15],
   [.925,13],[.93,10],[.97,9],[1,11],[1.02,16],[1.035,49]];
 parts.add(loft(profile.map(([r,d])=>Array.from({length:n},(_,i)=>{
  const a=i*2*Math.PI/n,u=r*sq(Math.cos(a)),v=r*sq(Math.sin(a));
  // Flat facets in the high beam bowl, round retaining cup at the indicator.
  const p=at(sign*(s+u*w+(indicator?0:.006*v)),y+v*h,-.002);
  p[2]+=d*.001*(indicator?.77:.93);
  return [...p,r*Math.cos(a),r*Math.sin(a)];
 })),indicator?1.4:1),lens);
}

// The projector looks straight along the road. Only the outer bezel wraps
// around the wing. Each ring gives radius and recess behind the clear cover.
function projector(parts,lens,at,sign,low){
 const s=.724,y=.706,centre=at(sign*s,y,0),n=low?20:40;
 const rings=low?[[0,14],[.55,26],[.68,29],[.98,8],[1.08,42]]:
  [[0,20],[.18,21],[.33,23],[.48,26],[.59,32],[.612,33],[.64,33],[.688,24],
   [.704,22],[.75,22],[.805,17],[.91,12],[.965,10],[1,11],[1.02,14],[1.033,47]];
 parts.add(loft(rings.map(([r,d])=>Array.from({length:n},(_,i)=>{
  const a=i*2*Math.PI/n,u=r*Math.cos(a),v=r*Math.sin(a);
  const [x,h,z]=at(sign*(s+u*.057),y+v*.052,0),t=T.MathUtils.smoothstep(r,.5,.95);
  return [T.MathUtils.lerp(centre[0]+sign*u*.052,x,t),h,T.MathUtils.lerp(centre[2],z,t)+d*.001,u,v];
 })),0),lens);
}

const look={key:'a4-b6-xenon',reflector:`
    // Chrome reflects the horizon across the curve of each rolled edge.
    vec3 metal=incident(ray,.55)*1.24+day*vec3(.76,.83,.94)*(.018+.74*exp(-abs(ray.y-.16)*19.));
    if(k<.5){
     // The front element is convex. The second reflection is the coated rear face.
     float glint=exp(-290.*dot(p-vec2(.15,.32),p-vec2(.15,.32)));
     vec3 glass=incident(ray,.85)*(.048+.21*d*d)+vec3(.003,.008,.019)*day;
     glass+=vec3(.56,.74,1.)*day*(glint+.16*exp(-abs(p.y+.39)*30.)+.18*exp(-abs(d-.565)*65.));
     glass+=vec3(.76,.88,1.)*beam*3.1*exp(-d*d*3.);
     float cut=smoothstep(.639,.665,d)*(1.-.87*smoothstep(.989,1.02,d));
     vec3 ring=metal*(.19+.44*smoothstep(-.4,.4,p.x-p.y))+.10*silver;
     // Horizontal reflections on the exposed flank of the projector barrel.
     float stripe=sin(p.y*11.+ray.z*2.);
     vec3 barrel=metal*(.19+.57*stripe*stripe)+silver*.19;
     barrel+=day*(.28*exp(-abs(p.y-.38)*31.)+.78*exp(-abs(p.y+.42)*42.));
     ring=mix(ring,barrel,smoothstep(.999,1.011,d));
     ring+=day*vec3(.89,.94,1.)*(.46*exp(-abs(d-.752)*146.)+.92*exp(-abs(d-.96)*130.));
     outgoingLight=mix(glass,ring*(.028+.972*cut+.75*smoothstep(1.013,1.028,d)),smoothstep(.59,.62,d));
    }else{
     // A horizontal cutoff reflected across the stepped main beam mirror.
     // Each step sees a slightly different strip of the sky above the road.
     float layer=floor((p.y+.12)*3.2);
     float phase=fract((p.y+.12)*3.2);
     float cut=p.y+.15*p.x+.063*sin(p.x*5.)+.16*ray.y;
     float ridge=exp(-abs(phase-.5)*46.)*smoothstep(.15,.55,abs(p.y));
     float flute=sin(21.*p.x+layer)*.12;
     vec3 bend=incident(normalize(ray+vec3(flute,.27*(phase-.5)-.45*p.y,.23)),.62);
     float bright=smoothstep(-.25,-.13,cut)*(1.-smoothstep(.07,.16,cut));
     float glint=exp(-abs(cut-.47)*45.)+.74*exp(-abs(cut+.6)*29.);
     float bottom=smoothstep(.68,.88,-p.y);
     float lip=exp(-abs(d-.916)*107.)+.36*exp(-abs(d-.98)*120.);
     vec3 bowl=(.094+.24*phase+.61*bright)*bend;
     bowl+=day*vec3(.88,.94,1.)*(.013+.19*bright+.55*glint+.36*ridge+.14*bottom);
     bowl=mix(bowl,metal*.51+.118*silver,smoothstep(.847,.922,d))+silver*lip;
     vec3 tint=k>1.3?vec3(.46,.104,.012):vec3(.038,.044,.052);
     bowl=mix(bowl,day*tint*(.27+.79*smoothstep(-.16,.19,p.y))+.09*scene,1.-smoothstep(.14,.20,d));
     bowl+=silver*.38*exp(-abs(d-.21)*90.);
     if(k>1.3)bowl*=.18+.50*smoothstep(.73,.98,d);
     if(k>1.1&&k<1.3)bowl*=.14;
     if(k<1.1)bowl+=vec3(.91,.96,1.)*beam*.30*exp(-d*d*2.);
     outgoingLight=mix(bowl,.26*metal+.19*silver,smoothstep(1.,1.02,d));
    }
`,floor:`
    float x=p.x,y=p.y;
    float ledge=.632+.037*smoothstep(.49,.97,x);
    float base=1.-smoothstep(ledge,ledge+.004,y);
    float fade=1.-smoothstep(.001,.006,fwidth(x));
    float rib=cos(x*602.+sin(y*224.))*fade;
    float lip=exp(-abs(y-ledge+.014)*540.);
    // The mirrored shelf picks up the undersides of the three inserts.
    float fold=cos(x*109.+sin(y*181.));
    float inset=abs(y-ledge+.009);
    float shadow=min(abs(x-.603),min(abs(x-.724),abs(x-.858)));
    float rim=exp(-abs(shadow-.046)*185.);
    vec3 bounce=incident(normalize(ray+vec3(.11*fold,.06*rib,.2)),1.12);
    vec3 graphite=.016*scene+vec3(.002,.003,.004)*day;
    vec3 lower=(.18*bounce+.095*silver)*(.33+.17*fold+.055*rib+.36*rim);
    lower+=silver*(.19*exp(-abs(y-ledge)*580.)+.43*lip+.63*rim*exp(-inset*54.));
    float end=smoothstep(.864,.933,x);
    vec3 mask=mix(graphite,(.16+.086*rib)*silver+.14*scene,end);
    mask+=silver*.35*exp(-abs(y-.735-.071*(x-.455))*390.);
    // The wedge beside the main reflector has a polished ramp and a dark return.
    if(k>2.1){
     float edge=x-.44-(y-.615)*.455;
     float crease=edge-.026+.12*(y-.66);
     mask=(.42*scene+.31*silver)*(.22+.78*smoothstep(-.004,.003,-crease));
     mask+=silver*.82*exp(-abs(crease)*450.);
     mask+=silver*.32*smoothstep(-.005,.005,y-.72+.43*edge);
    }
    outgoingLight=mix(mask,lower,base)*(1.-.72*smoothstep(.735,.779,y));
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

function*lamps(parts,mats,body,lights,sport){
 const {dark,black,paint}=mats,{F}=ruler(body),o=openings(body);
 const {form,bar,cover,clear,at,low}=lampKit(parts,body),lens=optics(lights,look);
 clear.opacity=.22;
 // Let the nose reflect its surroundings like the bezels inside the lamps.
 const chrome=finish(new T.MeshPhongMaterial({color:0x62656a,side:T.DoubleSide,shininess:270,specular:0xaaaaaa}),'chrome');
 chrome.defines={NO_SNOW:1};
 const grille=form(o.grille,1),mouth=form(o.mouth,1);
 // The B6 S4 has two separate framed grilles with upright silver-edged bars.
 if(sport)grille([[.004,4],[.009,5],[.012,2],[.013,-7]],mats.rail);
 grille([[-.005,-4],[-.004,2],[-.002,6],[.002,6],[.005,0],[.007,-12]],chrome);
 grille([[.005,-4],[.012,-22],[1,-25]],dark);
 // The number plate sits in a separate body-coloured carrier with a narrow joint.
 const mount=form(o.mount,1);
 mount([[-.002,-4],[-.001,1],[.003,1],[.005,-4]],dark);
 mount([[.001,0],[.004,4],[.009,5],[1,5]],paint);
 if(!low){
  const tow=form(rounded([[.443,.476],[.513,.48],[.505,.433],[.437,.427]],.008),1);
  tow([[-.001,0],[0,1.2],[.002,1]],dark);
  tow([[.001,.8],[.005,1.5],[1,1.5]],paint);
 }
 mouth([[-.006,-4],[-.003,3],[.001,4],[.004,0]],chrome);
 mouth([[.002,0],[.009,-9],[.016,-30],[1,-34]],black);
 for(let i=0;i<6;i++){
  const w=.38+i*.0039;
  bar(mats.trim,-w,w,.598+i*.028,.0046,.002,.020);
  bar(sport?mats.rail:mats.steel,-w,w,.60+i*.028,sport?.0022:.0014,.003,.004);
  if(i<4)bar(mats.trim,-w+.043,w-.043,.265+i*.026,.0032,.001,.014);
 }
 if(sport)for(let i=-6;i<=6;i++){
  const post=(dx,d)=>[.592,.628,.67,.713,.747].map(y=>at(i*.058+dx,y,d));
  parts.strip(mats.steel,post(-.004,.005),post(.004,.005));
  parts.strip(mats.rail,post(-.004,.005),post(-.002,.006));
  for(const x of [-.004,.004])parts.strip(mats.trim,post(x,-.018),post(x,.005));
 }
 if(!low)for(let i=-5;i<=5;i++){
  const post=d=>[.591,.673,.75].map(y=>at(i*.065+d,y,-.006));
  if(!sport)parts.strip(mats.trim,post(-.0022),post(.0022));
  const rib=d=>[.264,.312,.354].map(y=>at(i*.059+d,y,-.009));
  parts.strip(mats.trim,rib(-.0016),rib(.0016));
 }
 // Broad, dark inner walls give the four rings depth from a three-quarter view.
 for(let i=0;i<4;i++){
  const x=(i-1.5)*.066,p=at(x,.669,.017+.002*(i%2));
  parts.add(new T.TorusGeometry(.045,.0047,low?4:12,low?16:40).scale(1,1,1.85),chrome,p,[.21,0,0]);
 }
 const pocket=form(o.plate,1,true);
 pocket([[-.004,-3],[0,1],[.008,-8],[.018,-24],[1,-25]],paint);
 const lip=(y,d)=>Array.from({length:35},(_,i)=>at((i-17)*.018,y,d,true));
 parts.strip(mats.dark,lip(.833,.004),lip(.826,-.017));
 parts.strip(paint,lip(.846,.005),lip(.833,.004));
 for(const sign of [-1,1]){
  yield;
  const lamp=form(o.head,sign);
  lamp([[-.002,-6],[-.001,1],[.001,1],[.003,-6]],dark);
  lamp([[.002,-3],[.004,-2],[.006,-5]],mats.frame);
  lamp([[.004,-4],[.009,-12],[.016,-28],[.030,-53],[1,-68]],lens,2);
  if(!low){
   const ramp=form([[.447,.615],[.508,.740],[.521,.744],[.538,.727],[.526,.663],[.518,.623]],sign);
   ramp([[0,-12],[.004,-9],[.014,-16],[1,-27]],lens,2.2);
  }
  yield;
  reflector(parts,lens,at,sign,.603,.694,.056,.051,low);
  projector(parts,lens,at,sign,low);
  reflector(parts,lens,at,sign,.858,.705,.034,.030,low,true);
  cover(clear,o.head,sign,{rear:false,out:.002,edge:.032});
  yield;
  const duct=form(o.duct,sign);
  duct([[-.006,-5],[0,6],[.008,3],[.014,-29],[1,-32]],black);
  // The slats slope up around the outer corners and end at the fog bezel.
  const fx=.668,fy=.317;
  for(let i=0;i<4;i++){
   const y=.259+.027*i,reach=Math.sqrt(Math.max(0,.049**2-(y+.021-fy)**2));
   const slat=(from,to)=>{
    const start=F(from),end=F(to);
    const row=(dy,d)=>Array.from({length:low?5:10},(_,k)=>{
     const s=T.MathUtils.lerp(start,end,k/(low?4:9));
     return at(sign*s,y+dy+.032*((s-.37)/.45)**2,d);
    });
    parts.strip(mats.trim,row(.003,.002),row(-.003,.002));
    parts.strip(mats.trim,row(.003,-.012),row(.003,.002));
   };
   slat(.377+.006*i,fx-reach);
   slat(fx+reach,.745+.007*i);
  }
  const fog=at(sign*F(fx),fy,-.005);
  parts.add(new T.TorusGeometry(.042,.011,low?4:8,low?16:32),black,fog,[0,-sign*.38,0]);
  // Keep the whole reflector within the 32 mm deep recess.
  const n=low?14:28;
  const cup=loft([[0,.018],[.4,.016],[.93,.003],[1,0]].map(([r,d])=>Array.from({length:n},(_,i)=>{
   const a=i*2*Math.PI/n,u=r*Math.cos(a),v=r*Math.sin(a);
   return [.037*u,.037*v,d,u,v];
  })),1.15);
  parts.add(cup,lens,fog,[0,-sign*.38,0]);
  parts.add(new T.SphereGeometry(.037,low?12:24,low?6:12).scale(1,1,.29),clear,fog,[0,-sign*.38,0]);
  yield;
  const tail=form(o.tail,sign,true);
  tail([[-.003,-6],[-.001,2],[.002,2],[.004,-9]],dark);
  cover(lens,o.tail,sign,{inner:true,out:.007,edge:.015});
  parts.box(mats.frame,at(.13*sign,.829,-.008,true),[.047,.008,.015],.003);
 }
 rings(parts,mats.chrome,body,.906,.026,.0042,.007,true,-.38);
}

export function*a4Trim(args){
 const {lights,parts,mats,body,band,decal,plate,roofEdge,sides,over}=args;
 const {sz:S,length:L}=body,{paint,black}=mats,{low,frame,moulding,grip,mirror}=trimKit(parts,over,body,roofEdge);
 mats.trim.color.set(0x26292d);mats.rail.color.set(0xabb1b6);finish(mats.rail,'alloy');finish(mats.mirror,'mirror');
 const sport=args.kit==='sport';
 yield;yield*lamps(parts,mats,body,lights,sport);yield;
 for(const sign of [-1,1]){
  mirror(mats,sport?mats.rail:paint,[.977,1.008,-.586],[.104,.068],sign);
  yield;
  frame(mats.rail,surround,.013,.0045,sign);
  if(!low)for(const pane of panes)frame(black,pane,.010,.0025,sign);
  yield;
  for(const z of [.107,.964])grip(paint,S(z),.823+(z+.2)*.021,sign,.086,.022);
  moulding(paint,S(-.732),S(.248),.421,.457,.011,sign,.004);
  moulding(paint,S(.267),S(.923),.425,.461,.011,sign,.003);
  band(sport?paint:black,S(-.938),S(.94),.194,.289,.011,sign);
  band(mats.trim,S(1.72),L,.214,.381,.007,sign);
  band(mats.trim,S(1.72),L,.369,.38,.008,sign);
  yield;
  const x=sign*.49;
  parts.add(new T.CylinderGeometry(.036,.036,.16,sides(28),1,true),mats.steel,[x,.263,2.135],[Math.PI/2,0,0]);
  parts.add(new T.TorusGeometry(.034,.003,low?4:8,sides(32)),mats.chrome,[x,.263,2.215]);
  parts.add(new T.CircleGeometry(.033,sides(28)),mats.floor,[x,.263,2.21]);
 }
 decal(mats.dark,false,0,.442,.53,.119,.009);decal(plate,false,0,.442,.52,.112,.012);
 decal(mats.dark,true,0,.757,.54,.125,-.021);decal(plate,true,0,.757,.52,.112,-.016);
 mats.emblem.userData.old=[.62,.54,.88,.96];
 decal(mats.emblem,true,-.427,.703,.098,.043,.005,mats.emblem.userData.old);
 const tdi=args.label(512,128,c=>{
  c.clearRect(0,0,512,128);c.textAlign='center';c.textBaseline='middle';c.font='italic bold 118px Arial';
  for(const [d,color] of [[5,'#32383f'],[0,'#e1e6ea']]){c.fillStyle=color;c.fillText('2.5 TDI',256+d,66+d,478)}
 });
 tdi.transparent=true;tdi.side=T.DoubleSide;
 decal(tdi,true,.424,.703,.154,.038,.006);
 decal(mats.emblem,true,.424,.666,.119,.032,.006,[.55,.10,.95,.38]);
 yield;yield*avantRoof({...args,aerial:false});
}
