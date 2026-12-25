import * as T from 'three';
import {toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js';
import {artwork,deckHeight,detail,sideY,sideZ,deckZ,wallY} from './bodywork.js';
import {finish} from './car-finish.js';
import {enamel} from './car.js';
import {lampKit,optics,rounded,ruler,scoop,seams,shoulderLine,trimKit} from './audi-s4.js';
import {wheelMesh} from './bmw-rims.js';
import {film} from './superb.js';

// Audi 80 B4 saloon: outline, printed panels, lamps, wheels and trim, drawn like the Audi S4.
// Factory size 4.482 x 1.695 x 1.408, wheelbase 2.597 m. The same shell also makes the rallycross
// car of the boss of the Līgo track: wide bolted arches, blanked lamps, a wing and its own colours.
const pi=Math.PI,step=(v,a,b)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t)};
const waist=shoulderLine([[-2.0,.700],[-1.2,.752],[-.4,.784],[.4,.800],[1.2,.818],[2.05,.842]],.012);
export const audi80Body={
 // Ruby red pearl, matched by eye: a deep cherry.
 color:'#5e0714',flake:.45,coat:.07,shine:300,dome:.010,fold:[.34,.20],lip:.05,crown:6,nose:.30,flare:.016,crease:0,plate:'AUDI 80',dial:240,badge:'80',
 axles:[-1.2985,1.2985],radius:.309,arch:.346,track:.7235,
 plan:[[0,-2.200],[.40,-2.182],[.62,-2.136],[.725,-2.065],[.780,-1.94],[.808,-1.66],[.828,-1.15],[.8475,-.2],[.8475,.6],[.842,1.3],[.828,1.80],[.806,2.06],[.762,2.185],[.66,2.240],[.45,2.266],[.25,2.278],[0,2.282]],
 front:[[.16,.085],[.21,.026],[.30,.008],[.40,0],[.50,.002],[.545,.020],[.60,.030],[.70,.056],[.76,.085]],
 side:[[.16,.050],[.235,.026],[.30,.010],[.45,.003],[.57,0],[.70,.002],[.80,.006],[.90,.014],[1.0,.030]],
 rear:[[.16,.085],[.25,.030],[.33,.008],[.45,0],[.555,.002],[.590,.022],[.80,.036],[.93,.050],[1.02,.075]],
 shoulder:[[-2.200,.712],[-2.05,.734],[-1.85,.778],[-1.5,.838],[-1,.892],[-.7,.908],[-.4,.914],[.3,.926],[1.1,.946],[1.5,.960],[1.9,.970],[2.15,.970],[2.24,.962],[2.282,.944]],
 deck:[[-2.200,.712],[-2.10,.750],[-1.85,.814],[-1.5,.870],[-1.2,.906],[-.9,.932],[-.5,.950],[1.5,.982],[1.9,.992],[2.15,.992],[2.24,.980],[2.282,.944]],
 sill:[[-2.1,.18],[-1.7,.19],[1.7,.19],[2.282,.25]],fillet:.024,lean:.41,cowl:-.62,boot:1.62,
 // Flat screens and a flat roof that meet in tight bends, and a short, high boot.
 silhouette:[[-1.03,.918,-.76,.880],[-.70,1.094,-.52,1.046],[-.345,1.283,-.215,1.250],[-.10,1.366,.01,1.336],[.34,1.404,.36,1.376],[.90,1.392,.90,1.360],[1.13,1.340,1.09,1.306],[1.40,1.202,1.32,1.180],[1.63,1.078,1.52,1.058],[1.79,.992,1.69,.976]],
 // The grille stands proud of the nose; the number plate at the back sits in a hollow of the boot lid.
 relief(x,z,y){
  if(z<-1.95)return .012*(1-step(x,.31,.37))*step(y,.552,.575);
  if(z>2.1)return -.013*(1-step(x,.29,.325))*step(y,.655,.680)*(1-step(y,.815,.840));
  return waist(z,y);
 }
};
const WHITE='#e9ebea',YELLOW='#f2a413',GREY='#8b9196',INK='#0d0e10';
/** The rallycross car: the same shell on larger wheels, further apart. */
export const audi80rBody={...audi80Body,race:true,color:WHITE,plate:'LĪGO 21',radius:.322,arch:.372,track:.775,flare:.020};

/** The openings, each a loop of [distance from the centre line of the nose or tail, height]. */
function openings(body){
 const {F,R,Z,B}=ruler(body),w=body.spec.race?.028:0; // without glass the nose is one black band from side to side
 return {
  head:[[F(.335),.568],[F(.345),.630],[F(.352),.694],[F(.364),.704],[F(.48),.707],[F(.62),.712],[Z(-2.03),.718],[Z(-1.935),.722],[Z(-1.912),.715],[Z(-1.912),.690],[Z(-1.935),.610],[Z(-1.965),.584],[F(.69),.573],[F(.58),.563],[F(.45),.559],[F(.345),.558]],
  grille:[[-.268-w,.566],[0,.564],[.268+w,.566],[.284+w*1.8,.578],[.312+w,.694],[.302+w,.708],[0,.712],[-.302-w,.708],[-.312-w,.694],[-.284-w*1.8,.578]],
  mouth:[[-.420,.232],[0,.229],[.420,.232],[.440,.246],[.440,.306],[.424,.318],[0,.321],[-.424,.318],[-.440,.306],[-.440,.246]],
  fog:[[F(.475),.248],[F(.475),.312],[F(.486),.322],[F(.60),.321],[F(.675),.316],[F(.690),.302],[F(.685),.262],[F(.670),.246],[F(.60),.236],[F(.486),.236]],
  tail:[[R(.352),.640],[R(.350),.70],[R(.356),.78],[R(.370),.842],[R(.392),.853],[R(.52),.857],[R(.64),.858],[R(.72),.857],[B(2.10),.853],[B(2.035),.850],[B(2.018),.838],[B(2.010),.74],[B(2.008),.650],[B(2.022),.636],[R(.72),.631],[R(.60),.629],[R(.45),.628],[R(.364),.628]]
 };
}

/** Hand-painted slanting bands of the rallycross car, on the wall in [z, height]. */
function livery(A,{f,r,z,Z}){
 const {fill,line}=A;
 // Silver foot of the doors that climbs towards the tail, and a yellow arrow over it.
 fill(z([[-1.02,.10],[-1.02,.40],[-.62,.44],[.30,.40],[1.02,.30],[1.02,.10]]),GREY,.5);
 fill(z([[-.96,.99],[-.62,.99],[-.05,.30],[-.62,.30]]),GREY,.5);
 fill(z([[-1.92,.735],[-1.50,.850],[-.98,.900],[-.70,.905],[1.42,.575],[-.30,.625],[-.86,.700],[-1.42,.735]]),YELLOW,.5);
 line(z([[-1.92,.728],[-1.42,.728],[-.86,.693],[-.30,.618],[1.42,.568]]),INK,.012,.4);
 fill(z([[1.62,.96],[1.86,.96],[2.12,.30],[1.90,.30]]),GREY,.5);
 // The tail between the blanked lamps is black mesh, white below it.
 fill(r([[0,.628],[.36,.628],[.36,.858],[0,.858]]),INK,.2);
 for(let i=0;i<24;i++)line(r([[.352-i*.015,.632],[.352-i*.015,.854]]),'#3a3e42',.0022,.2);
 for(let i=0;i<15;i++)line(r([[0,.636+i*.0152],[.352,.636+i*.0152]]),'#3a3e42',.0022,.2);
 // Air holes drilled in the corners of the rear bumper, bolts of the tow eye.
 for(const x of [.52,.60,.68])for(const y of [.32,.40,.48]){const [[a,b]]=r([[x,y]]);A.disc(a,b,.022,INK,.1)}
 // Gravel dust and stone chips low on the flanks: a car that has worked for its living.
 const at=(i,k)=>{const v=Math.sin(i*12.9898+k*78.233)*43758.5453;return v-Math.floor(v)};
 for(let i=0;i<160;i++)A.disc(Z(-1.9+3.9*at(i,1)),.20+.30*at(i,2)**2,.002+.004*at(i,3),'#6b645a70',.35);
 A.ctx.fillStyle=A.gradient(0,.18,0,.46,[[0,'#6f665988'],[.5,'#6f665930'],[1,'#6f665900']]);A.ctx.fillRect(-1,.1,12,.40);
}

export function audi80Wall(body){
 const {length:L,spec}=body,{F,R,Z}=ruler(body),open=openings(body),race=spec.race,A=artwork(4096,1024,0,L,...wallY,spec.color);
 const {fill,line,gradient}=A,gap=seams(A),z=l=>l.map(([a,y])=>[Z(a),y]),f=l=>l.map(([x,y])=>[F(x),y]),r=l=>l.map(([x,y])=>[L-R(x),y]);
 if(race)livery(A,{f,r,z,Z});
 A.ctx.fillStyle=gradient(0,.16,0,1.0,[[0,'#00000070'],[.16,'#00000028'],[.34,'#00000000'],[.72,'#ffffff06'],[.86,'#ffffff12'],[1,'#ffffff08']]);
 A.ctx.fillRect(0,.1,L,1);
 // Unpainted plastic closes the car from below.
 const plastic='#15171a';
 if(!race){
  fill([...f([[0,.10],[0,.206],[.50,.208],[.69,.218]]),[Z(-1.90),.226],[Z(-1.64),.232],[Z(-1.64),.10]],plastic,.16);
  fill([[Z(1.64),.10],[Z(1.64),.240],[Z(1.90),.262],...r([[.70,.276],[.40,.284],[0,.284],[0,.10]])],plastic,.16);
 }
 fill(z([[-1.00,.10],[-1.00,.222],[1.00,.222],[1.00,.10]]),plastic,.16);
 // Bumper joints under the lamps, towards both wheel arches.
 gap([...f([[0,.550],[.34,.550],[.60,.555],[.69,.564]]),[Z(-1.95),.572],[Z(-1.78),.576],[Z(-1.625),.562]]);
 gap([...r([[0,.600],[.5,.600],[.72,.602]]),[Z(2.06),.606],[Z(1.85),.598],[Z(1.62),.566]]);
 // Four doors and the filler flap.
 gap(z([[-.770,.878],[-.825,.74],[-.850,.56],[-.852,.40],[-.835,.30],[-.78,.258]]));
 gap(z([[.205,.905],[.206,.5],[.200,.30],[.15,.256]]));
 gap(z([[1.075,.930],[1.085,.86],[1.055,.75],[.985,.63],[.930,.50],[.900,.37],[.888,.258]]));
 gap(z([[-.90,.256],[0,.252],[.90,.258]]),false);
 for(const c of [.075,.945])scoop(A,Z,c,.822+.010*(c>.5));
 if(!race){
  // Shade under the rubbing strips, side repeaters.
  for(const [a,b] of [[-.83,.192],[.218,.915]])line(z([[a,.466],[b,.468]]),'#00000048',.016,.45);
  for(const [e,tint] of [[.004,'#15181b'],[0,'#d98a2a']])fill(rounded([[-1.00-e,.700-e],[-.935+e,.702-e],[-.935+e,.724+e],[-1.00-e,.722+e]],.008).map(([a,y])=>[Z(a),y]),tint,.5);
 }
 const flap=rounded([[1.52,.755],[1.67,.760],[1.67,.880],[1.52,.874]],.03).map(([a,y])=>[Z(a),y]);gap(flap,true,true);
 // The boot lid shuts along the inner part of the lamps and above the bumper.
 gap(r([[.640,.982],[.628,.930],[.622,.862]]));gap(r([[.622,.624],[.606,.612],[.50,.608],[0,.608]]));
 if(!race){
  fill(r([[0,.668],[.292,.668],[.304,.680],[.304,.818],[.292,.828],[0,.828]]),'#00000030',.45);
  gap(r([[0,.834],[.306,.834],[.318,.822],[.318,.674],[.304,.662],[0,.662]]));
 }
 // The lamps, the grille and the intakes are openings: what is behind them is real.
 for(const [name,back] of [['head'],['grille'],['mouth'],['fog'],['tail',true]]){
  if(race&&name==='fog')continue;
  const p=open[name].map(([s,y])=>[back?L-s:Math.max(-.02,s),y]);
  A.fill(p,'#07090d',1,{soft:true});line(p,'#07090c',.0024,.12,{soft:true,close:true});
 }
 return A.textures();
}

export function audi80Deck(body){
 const {race,color}=body.spec,A=artwork(1024,2048,-1,1,...deckZ,color),{fill,line}=A,gap=seams(A);
 if(race){
  // Yellow middle of the bonnet, broad at the glass, with grey edges.
  fill([[-.52,-2.02],[-.62,-.5],[.62,-.5],[.52,-2.02]],GREY,.5);fill([[-.40,-1.95],[-.54,-.5],[.54,-.5],[.40,-1.95]],YELLOW,.5);
 }
 for(const m of [1,-1]){
  const f=l=>l.map(([x,z])=>[m*x,z]);
  gap(f([[.335,-2.185],[.36,-2.12],[.52,-2.06],[.655,-1.955],[.712,-1.78],[.735,-1.5],[.742,-1.1],[.730,-.85]]));
  gap(f([[.642,2.235],[.650,2.16],[.655,2.04],[.652,1.86]]));
  if(race){
   // Air out of the engine bay through mesh, and the red pins that hold the bonnet.
   const vent=f([[.42,-1.66],[.62,-1.60],[.62,-1.22],[.45,-1.28]]);
   fill(vent,INK,.12);
   for(let i=0;i<11;i++)line(f([[.435+i*.017,-1.65],[.455+i*.0155,-1.25]]),'#4a4f54',.0024,.2);
   for(let i=0;i<18;i++)line(f([[.43,-1.64+i*.0215],[.62,-1.60+i*.0215]]),'#4a4f54',.0024,.2);
   A.disc(m*.50,-1.98,.020,'#c1121c',.4);A.disc(m*.50,-1.98,.009,'#d7dadc',.5);
  }
 }
 fill([[-.78,-.78],[-.5,-.95],[0,-1.05],[.5,-.95],[.78,-.78],[.78,-.5],[-.78,-.5]],'#0a0b0d',.12);
 gap([[-.652,1.86],[-.4,1.925],[0,1.945],[.4,1.925],[.652,1.86]]);
 return A.textures();
}

// The side glass: the frame as a whole and the panes in it, corners [z, y, radius]. The rear door
// has a fixed quarter light behind a slim upright.
const glass={
 frame:[[-.745,.888,.014],[-.185,1.222,.05],[.03,1.300,.07],[.38,1.334,.10],[.84,1.322,.10],[1.055,1.278,.06],[1.28,1.156,.04],[1.395,1.062,.03],[1.375,.976,.03],[1.0,.952,.2],[.4,.930,.2]],
 panes:[[[-.555,.924,.012],[-.46,1.020,.03],[-.165,1.192,.04],[.03,1.266,.05],[.150,1.284,.014],[.156,.942,.014]],
  [[.262,.946,.014],[.256,1.297,.014],[.40,1.306,.05],[.78,1.297,.06],[.850,1.286,.014],[.858,.964,.014]],
  [[.908,.967,.014],[.900,1.279,.014],[1.035,1.250,.04],[1.255,1.134,.03],[1.352,1.054,.03],[1.340,.994,.03]]]
};
export function audi80Side(body){
 const {race,color}=body.spec,A=artwork(2048,512,...sideZ,...sideY,race?GREY:color),{fill,line,gap}=A;
 fill(rounded(glass.frame),'#07090b',.34);
 for(const pane of glass.panes)fill(rounded(pane),'#0a0f12',1);
 fill([[-.70,.898],[-.49,1.014],[-.49,.917]],'#0b0d10',.2);
 if(race){
  // A plastic rear pane with a round air hole.
  A.disc(.56,1.075,.062,'#c9cdd0',.4);A.disc(.56,1.075,.052,'#050607',.1);
 }else line(rounded(glass.frame),'#aab1b6',.0080,.45,{close:true});
 gap([[.205,.87],[.205,.925]],false);gap([[1.075,.90],[1.078,.950]],false);
 return A.textures();
}

export function audi80Roof(body,kind,n){
 const {race,color}=body.spec,A=artwork(1024,512,0,n,0,1,race?YELLOW:color),{fill,line,gap}=A;
 fill([[-.02,-.02],[-.02,.945],[2.12,.905],[2.12,-.02]],'#090b0e',.3);fill([[.08,-.02],[.08,.88],[.15,.90],[1.99,.86],[2.06,.83],[2.06,-.02]],'#0a0f12',1);
 if(race)fill([[1.74,-.02],[1.74,.89],[2.16,.87],[2.16,-.02]],INK,.4);
 line([[2.4,.93],[4.95,.93]],'#05070b',.012,.1);
 fill([[5.08,-.02],[5.08,.85],[5.20,.89],[8.52,.92],[8.52,-.02]],'#090b0e',.3);fill([[5.16,-.02],[5.16,.79],[5.27,.83],[8.34,.87],[8.44,.84],[8.44,-.02]],'#0a0f12',1);
 for(let i=0;i<(race?0:14);i++)line([[5.38+i*.215,0],[5.38+i*.215,.78]],'#4a332780',.012,1);
 if(race){
  for(let i=0;i<26;i++)line([[5.2+i*.125,0],[5.2+i*.125,.85]],'#7d848a',.010,.3);
  for(let i=0;i<30;i++)line([[5.16,i*.029],[8.42,i*.029]],'#7d848a',.0035,.3);
 }
 gap([[8.54,-.02],[8.54,.92]],false);
 return A.textures();
}

/** The badges on one picture: four rings on the left half, "80" and "quattro" on the right. */
export function audi80Emblem(label){
 const m=label(1024,512,c=>{
  c.clearRect(0,0,1024,512);
  const rings=(w,col,dy)=>{c.lineWidth=w;c.strokeStyle=col;for(let i=0;i<4;i++){c.beginPath();c.arc(97+i*106,256+dy,72,0,2*pi);c.stroke()}};
  rings(26,'#50575d',4);rings(20,'#e6eaed',0);rings(5,'#ffffff',-3);
  c.textAlign='center';c.textBaseline='middle';
  for(const [d,col] of [[5,'#4e565c'],[0,'#dfe5e8']]){c.fillStyle=col;c.font='bold 190px Arial';c.fillText('80',768+d,130+d);c.font='italic bold 104px Arial';c.fillText('quattro',768+d,390+d,390)}
 });
 m.transparent=true;m.side=T.DoubleSide;return m;
}
const picture={rings:[0,.32,.5,.68],eighty:[.62,.54,.88,.96],quattro:[.55,.10,.95,.38]};

/** What is painted on the rallycross car: the number, the name of its track and the wing. */
function letters(label){
 const print=label(1024,1024,c=>{
  c.clearRect(0,0,1024,1024);c.textAlign='center';c.textBaseline='middle';
  // The number board: white, with a number somebody painted by hand.
  c.fillStyle='#f3f4f2';c.fillRect(0,0,512,512);c.strokeStyle=INK;c.lineCap=c.lineJoin='round';c.lineWidth=58;
  c.beginPath();c.moveTo(78,150);c.quadraticCurveTo(120,66,206,96);c.quadraticCurveTo(286,150,196,262);c.lineTo(76,420);c.lineTo(276,414);c.stroke();
  c.beginPath();c.moveTo(332,170);c.lineTo(414,88);c.lineTo(404,424);c.stroke();
  // The flag of Latvia.
  c.fillStyle='#8e1b2e';c.fillRect(540,20,440,220);c.fillStyle='#f3f4f2';c.fillRect(540,108,440,44);
  c.fillStyle=INK;c.font='italic 900 190px Arial';c.fillText('LĪGO',768,390,440);
  c.font='italic bold 150px Arial';c.fillText('quattro',512,640,900);
  c.fillStyle='#f3f4f2';c.font='italic 900 150px Arial';c.fillText('LĪGO TRASE',512,860,960);
 });
 const m=enamel(0xffffff,70,0x222222);if(print.map)m.map=print.map;
 m.transparent=true;m.depthWrite=false;m.side=T.DoubleSide;m.defines={...m.defines,NO_SNOW:1};m.polygonOffset=true;m.polygonOffsetFactor=m.polygonOffsetUnits=-2;
 return m;
}
const number=[0,.502,.498,.998],flag=[.53,.768,.955,.978],ligo=[.53,.51,.97,.73],wingText=[.05,.29,.95,.46],banner=[.02,.07,.98,.25];

// Flat ribbed glass over two square reflectors: the main beam next to the grille, the dipped one outside it. The indicator is the amber outer end. The tail is one wide red
// band with ribs, a smoked indicator at the top of the outer half and a clear reversing lamp inside.
const headGlass=`
    float soft=max(fwidth(p.x),.0008),turn=smoothstep(.735-soft,.735+soft,p.x),dip=smoothstep(.505-soft,.505+soft,p.x);
    vec2 c=p-vec2(mix(.425,.620,dip),.636),half_=vec2(mix(.068,.098,dip),.052);
    // Upright flutes in the glass, coarser in the main beam; far away they melt into an even grey.
    float pitch=mix(190.,300.,dip),flute=mix(.5,.5+.5*cos(p.x*pitch*3.14),1.-smoothstep(.002,.007,fwidth(p.x)));
    vec2 q=abs(c)/half_;float square=max(q.x,q.y),rim=1.-smoothstep(.90,1.0,square);
    vec3 mirror=vec3(.93,.97,1.)*day,sky=incident(normalize(ray+vec3((flute-.5)*.8,.25,0.)),2.4);
    float bowl=smoothstep(.0,1.,length(c/half_));
    vec3 inside=(mirror*(.16+.34*bowl*smoothstep(.055,-.055,c.y)+.16*flute)+.34*sky)*mix(.34,1.,rim);
    inside=mix(inside,mirror*.75,.55*exp(-dot(c,c)*2600.));
    vec3 corner=vec3(.95,.36,.04)*(day*(.30+.34*flute)+.10*dot(sky,vec3(.33)));
    vec3 all=mix(inside,corner,turn);
    all*=1.-.7*exp(-abs(p.x-.505)*420.)*(1.-turn)-.7*exp(-abs(p.x-.735)*420.);
    outgoingLight=all+vec3(1.,.95,.86)*beam*(1.-turn)*(.10+1.5*exp(-dot(c,c)*520.)*dip+.35*dip*flute);
`;
const look={key:'audi80-optics',floor:headGlass,tail:`
    float rim=(k-3.)*.05,fw=max(.0006,max(fwidth(p.y),fwidth(p.x)));
    vec3 eyeward=normalize(geometryViewDir);
    vec2 uv=vec2(p.x*46.,p.y*170.),cell=floor(uv),f=abs(fract(uv)-.5)*2.,blur=fwidth(uv);
    float sharp=1.-smoothstep(.22,.75,max(blur.x,blur.y)),chance=mix(.5,fract(sin(dot(cell,vec2(12.99,78.23)))*43758.5),sharp);
    float groove=mix(.8,(1.-.45*smoothstep(.35,1.,f.y))*(1.-.20*smoothstep(.6,1.,f.x)),sharp);
    float sky=clamp(dot(incident(normalize(ray+vec3(chance-.5,.5-chance,.3)*.8*sharp),2.4),vec3(.35)),0.,1.4);
    float upper=smoothstep(.752-fw,.752+fw,p.y);
    vec2 a=(p-vec2(.205,.690))*vec2(9.,20.),b=(p-vec2(.075,.690))*vec2(12.,20.);
    float hot=exp(-dot(a,a)),fog=exp(-dot(b,b));
    vec3 ruby=vec3(.74,.006,.016)*(day*(.15+.16*chance+.10*hot)+.10*sky)*groove+vec3(.018,0.,.001)*day;
    ruby+=vec3(1.,.022,.012)*groove*(beam*(.10+.55*hot+.25*fog)+brake*(.12+2.0*hot*(1.-upper)));
    float white=upper*(1.-smoothstep(.150-fw,.150+fw,p.x)),amber=upper*(1.-white);
    vec3 clear=vec3(.72,.70,.70)*(day*(.14+.34*chance*chance)+.24*sky)*groove+vec3(1.,.98,.93)*s4Lights.z*(.5+1.1*chance)*groove;
    vec3 smoke=vec3(.42,.045,.025)*(day*(.16+.22*chance)+.14*sky)*groove+vec3(.9,.03,.01)*(beam*.06+brake*.12);
    vec3 lamp=mix(mix(ruby,clear,white),smoke,amber);
    lamp*=1.-.65*exp(-abs(p.y-.752)*600.)-.55*upper*exp(-abs(p.x-.150)*600.);
    lamp=mix(lamp,vec3(.05,.008,.010)*day,1.-smoothstep(.0045,.0075,rim));
    outgoingLight=lamp+.035*scene+.62*scene*pow(1.-abs(dot(normal,eyeward)),3.5);
`};

/** Four interlocked rings on the nose or the tail. */
function rings(parts,mat,body,y,r,wire,off,rear,tilt=0){
 const n=detail.grid<1?16:36;
 for(let i=0;i<4;i++){const x=(i-1.5)*r*1.48,p=body.surf(rear?body.length-Math.abs(x):Math.abs(x),y,off+(i%2)*wire*.4);parts.add(new T.TorusGeometry(r,wire,detail.grid<1?4:8,n),mat,[x,p[1],p[2]],[tilt,0,0])}
}

function audi80Lamps(parts,mats,body,lights){
 const {dark,frame,black,chrome}=mats,race=body.spec.race,open=openings(body),{F}=ruler(body),kit=lampKit(parts,body),{form,bar}=kit;
 const grille=form(open.grille,1),mouth=form(open.mouth,1);
 mouth([[-.006,-5],[-.003,3],[.003,2],[.008,-9]],black);mouth([[.006,-6],[.012,-40],[1,-44]],dark);
 for(let i=0;i<3;i++)bar(black,-.430,.430,.252+i*.0225,.0036,-.010,.016);
 if(race){
  // Everything made of glass is out: black plates with the old outline, screwed on.
  grille([[-.004,-3],[-.001,2],[.004,2],[1,2]],mats.blank);
  for(const sign of [-1,1])for(const [name,rear] of [['head',false],['tail',true]]){
   form(open[name],sign,rear)([[-.004,-4],[0,3],[.004,4],[.04,4],[.08,4],[.12,4],[1,4]],mats.blank);
  }
  rings(parts,mats.steel,body,.640,.052,.0070,.010,false,-.08);
  return;
 }
 const lens=optics(lights,look),{low,clear,bowl,cover}=kit;
 // The grille belongs to the bonnet: a chrome frame and black slats, the rings in front of them.
 grille([[-.011,-5],[-.008,7],[-.001,11],[.006,10],[.010,4],[.011,-9]],chrome);
 grille([[.010,-4],[.014,-30],[1,-32]],dark);
 for(let i=0;i<7;i++){const y=.583+i*.0178;bar(black,-.278-(y-.566)*.22,.278+(y-.566)*.22,y,.0032,-.002,.020)}
 rings(parts,chrome,body,.640,.0395,.0058,.012,false,-.08);
 for(const sign of [-1,1]){
  const lamp=form(open.head,sign);
  lamp([[-.002,-8],[-.001,1.5],[.001,2],[.004,-12]],dark);
  lamp([[.002,-2],[.005,-10],[1,-12]],lens,2);
  lamp([[0,2],[.007,6],[.022,9],[.05,10],[1,10]],clear);
  const fog=form(open.fog,sign);
  fog([[-.006,-5],[-.003,3],[.003,2],[.008,-9]],black);fog([[.006,-6],[.012,-34],[1,-38]],dark);
  bowl(lens,sign,1,F(.575),.279,.056,.031);
  form(open.tail,sign,true)([[-.003,-8],[-.0015,1.5],[.001,2],[.003,-8]],dark);
  cover(lens,open.tail,sign,{out:.010,edge:.016,inner:true});
 }
}

/** Ten straight spokes on 15 inches. The gravel tyre of the rallycross car is taller, with open blocks. */
const spoked=race=>function(wheel,side,mats){
 const low=detail.grid<1,R=.2015,n=low?30:60,{alloy,dark,disc,chrome}=mats,H=race?322:309,h=H/309;
 const wall=wheelMesh(),tread=wheelMesh(),flank=[[90,200,150,0],[96,210,40,.12],[106,226,9,.25],[109,250,1,.52],[105,276,3,.78],[94,294,0,1]].map(([x,r,...t])=>[x,r>205?200+(r-200)*(H-200)/109:r,...t]);
 const outer=low?[flank[0],flank[1],flank[3],flank[5]]:flank,turn=[0,side<0?pi:0,0];
 wall.sweep(n,outer,-1);wall.sweep(n,[...outer].reverse().map(([x,...t])=>[-x,...t]),1);
 const k=race?-9:0,half=(low?[[94,294*h],[88,H-6+k],[76,H-2+k],[0,H+k]]:[[94,294*h],[88,H-6+k],[76,H-2+k],[55,H-1+k],[51,H-7+k,180],[47,H-1+k],[4,H+k],[0,H-6+k,200]]);
 tread.sweep(n,[...half,...half.slice(0,-1).reverse().map(([x,...t])=>[-x,...t])].map(([x,r,shade=0])=>[x,r,shade,(x+94)/188]),9);
 wheel.add(wall.geometry(),mats.rubber,null,turn);wheel.add(tread.geometry(),mats.tread,null,turn);
 if(race){
  const count=low?18:34;
  for(let i=0;i<count;i++)for(const [x,w,o] of low?[[-.055,.085,0],[.055,.085,.5]]:[[-.076,.040,0],[-.026,.046,.5],[.026,.046,0],[.076,.040,.5]]){
   const a=2*pi*(i+o)/count,r=H/1000-.008;
   wheel.add(new T.BoxGeometry(w,.018,2*pi*r/count*.60),mats.block,[x,r*Math.cos(a),r*Math.sin(a)],[a,0,0]);
  }
 }
 const face=new T.Shape();face.absarc(0,0,R-.010,0,2*pi);
 for(let i=0;i<10;i++){
  const a=(i+.5)*pi/5,P=(r,t)=>new T.Vector2(r*Math.cos(a+t),r*Math.sin(a+t)),hole=new T.Path();
  hole.moveTo(...P(.076,-.13));hole.quadraticCurveTo(...P(.066,0),...P(.076,.13));
  hole.lineTo(...P(.170,.215));hole.quadraticCurveTo(...P(.182,.205),...P(.1825,.13));
  hole.quadraticCurveTo(...P(.185,0),...P(.1825,-.13));hole.quadraticCurveTo(...P(.182,-.205),...P(.170,-.215));
  hole.lineTo(...P(.076,-.13));face.holes.push(hole);
 }
 const g=new T.ExtrudeGeometry(face,{depth:.018,bevelEnabled:true,bevelThickness:.006,bevelSize:.0045,bevelSegments:low?1:2,curveSegments:low?4:7}),p=g.getAttribute('position');
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),out=p.getZ(i)-.018+.088-.012*(1-step(Math.hypot(x,y),.06,.19));
  p.setXYZ(i,side*out,y,side*-x);
 }
 wheel.add(toCreasedNormals(g,.7),alloy);
 const ring=(l,m)=>wheel.add(new T.LatheGeometry(l.map(([r,d])=>new T.Vector2(r,side*d)),n),m,null,[0,0,-pi/2]);
 ring([[R-.017,.088],[R-.022,.06],[R-.03,-.08]],mats.barrel);ring([[R-.004,.084],[R+.003,.098],[R-.003,.105],[R-.012,.100],[R-.018,.082]],alloy);
 wheel.add(new T.CylinderGeometry(.138,.138,.012,n),disc,[side*.03,0,0],[0,0,pi/2]);
 wheel.add(new T.CylinderGeometry(R-.018,R-.018,.004,n),dark,[side*.008,0,0],[0,0,pi/2]);
 for(let i=0;i<5;i++){
  const a=2*pi*i/5+.3,y=.054*Math.cos(a),z=.054*Math.sin(a);
  wheel.add(new T.CylinderGeometry(.0105,.0105,.004,low?7:12),dark,[side*.0775,y,z],[0,0,pi/2]);
  if(!low)wheel.add(new T.CylinderGeometry(.008,.008,.006,6),chrome,[side*.0785,y,z],[0,0,pi/2]);
 }
 wheel.add(new T.CylinderGeometry(.034,.037,.012,low?14:32),alloy,[side*.080,0,0],[0,0,-side*pi/2]);
 const cap=new T.CircleGeometry(.030,low?12:32),uv=cap.getAttribute('uv');for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)/2);
 wheel.add(cap,mats.emblem,[side*.0866,0,0],[0,side*pi/2,0]);
};
export const audi80Wheel=Object.assign(spoked(false),{whole:.306}),audi80rWheel=Object.assign(spoked(true),{whole:.319}); // the height of the hub

/** Raised parts of both cars: lamps, mirrors, handles, plates, badges; then what only one of them has. */
export function audi80Trim(tools){
 const {lights,parts,mats,body,roofEdge,over}=tools,{sz:S,spec}=body,paint=mats.paint,{low,frame,moulding,grip,mirror}=trimKit(parts,over,body,roofEdge),noSnow=m=>{m.defines={...m.defines,NO_SNOW:1};return m};
 finish(mats.mirror,'mirror');
 const stop=mats.tailstrip,before=stop.onBeforeCompile;
 stop.customProgramCacheKey=()=>'s4-stop';
 stop.onBeforeCompile=(sh,r)=>{
  before.call(stop,sh,r);sh.uniforms.s4Lights=lights;
  sh.fragmentShader='uniform vec3 s4Lights;\n'+sh.fragmentShader.replace('#include <opaque_fragment>','outgoingLight+=vec3(1.7,.036,.011)*smoothstep(.25,1.,s4Lights.x);\n#include <opaque_fragment>');
 };
 if(spec.race){mats.blank=noSnow(enamel(0x101113,40,0x333333));mats.block=noSnow(enamel(0x17181a,6,0x0c0c0c));mats.yellow=noSnow(enamel(0xe0920c,90,0x404040));mats.white=noSnow(enamel(0xd9dbda,90,0x404040))}
 audi80Lamps(parts,mats,body,lights);
 for(const sign of [-1,1]){
  mirror(mats,spec.race?mats.blank:paint,[.940,.945,-.560],[.098,.064],sign);
  if(!low)for(const pane of glass.panes)frame(mats.black,rounded(pane),.011,.0025,sign);
  for(const c of [.075,.945])grip(spec.race?mats.black:paint,S(c),.826+.010*(c>.5),sign);
 }
 (spec.race?raceTrim:roadTrim)({...tools,stop,low,frame,moulding});
}

function roadTrim({parts,mats,body,decal,plate,roofEdge,over,sides,stop,frame,moulding}){
 const {sz:S,length:L}=body,{F}=ruler(body),{black}=mats;
 for(const sign of [-1,1]){
  frame(mats.rail,rounded(glass.frame),.012,.0045,sign);
  // Black rubbing strips on the doors and both bumpers.
  for(const [a,b,y0,rise] of [[S(-.838),S(.190),.468,.002],[S(.220),S(.918),.470,.002],[0,S(-1.70),.416,.006],[S(1.700),L,.470,-.006]])moulding(black,a,b,y0,y0+.046,.013,sign,rise);
 }
 decal(mats.dark,false,0,.405,.55,.126,.014);decal(plate,false,0,.405,.52,.112,.020);
 decal(mats.dark,true,0,.748,.542,.126,.006);decal(plate,true,0,.748,.52,.112,.010);
 decal(mats.emblem,true,-.430,.898,.085,.069,.004,picture.eighty);decal(mats.emblem,true,.440,.892,.150,.052,.004,picture.quattro);
 rings(parts,mats.chrome,body,.895,.0290,.0044,.005,true,.10);
 // The exhaust ends low on the left.
 parts.add(new T.CylinderGeometry(.027,.027,.20,sides(28),1,true),mats.steel,[-.42,.222,2.19],[pi/2,0,0]);
 parts.add(new T.CircleGeometry(.026,sides(20)),mats.floor,[-.42,.222,2.24]);
 // On the roof, away in the driver's view: the aerial. The third brake lamp stands behind the rear window.
 const e=roofEdge(4.9);over.box(black,[0,e.yc+.008,e.zc],[.030,.020,.06],.008);over.rod(mats.dark,[0,e.yc+.014,e.zc+.01],[0,e.yc+.135,e.zc+.20],.0032,5);
 const w=roofEdge(8.20);over.box(stop,[0,w.yc+.004,w.zc],[.26,.012,.014],.004,[.45,0,0]);
}

function raceTrim({parts,mats,body,roofEdge,over,sides,label,low,stop}){
 const {sz:S,length:L,spec}=body,{blank,white,yellow,black}=mats,print=letters(label);
 for(const sign of [-1,1]){
  // Wide arches of glass fibre, riveted over the wings.
  for(const axle of spec.axles){
   const m=low?14:30,y0=spec.radius+.006,profile=[[.108,-.003],[.100,.010],[.070,.040],[.030,.066],[-.004,.072],[-.012,.066],[-.012,.010]];
   const at=(i,[r,off])=>{
    const a=-.12+(pi+.24)*i/m,z=axle+(spec.arch+r)*Math.cos(a),y=Math.max(.17,y0+(spec.arch+r)*Math.sin(a)),end=1-.35*Math.abs(Math.cos(a))**6;
    // The strip leaves the panel sideways only, so it keeps its width round the nose.
    const p=body.surf(S(z),Math.min(y,body.shoulder(z)-.012),0);return [sign*(p[0]+off*end),y,z];
   };
   for(let k=1;k<profile.length;k++)parts.strip(white,Array.from({length:m+1},(_,i)=>at(i,profile[k-1])),Array.from({length:m+1},(_,i)=>at(i,profile[k])));
   if(!low)for(let i=2;i<m;i+=4){const p=at(i,[.088,.024]);parts.box(blank,p,[.010,.014,.014],.003)}
  }
  // Rubber flaps behind the wheels.
  parts.box(blank,[sign*.79,.245,-.855],[.20,.23,.010],.003,[-.10,0,0]);parts.box(blank,[sign*.79,.250,1.745],[.24,.26,.010],.003,[-.12,0,0]);
  // The number is read towards the nose on the right side and towards the tail on the left one.
  const flank=(z0,z1,y0,y1,d=.004)=>(u,v)=>{const p=body.surf(S(sign>0?z1+(z0-z1)*u:z0+(z1-z0)*u),y0+(y1-y0)*v,d);return [sign*p[0],p[1],p[2]]};
  parts.add(film(flank(-.36,.14,.395,.795),number,low?4:8,low?4:8),print);
  parts.add(film(flank(1.13,1.43,.825,.905),ligo,4,3),print);
  parts.add(film(flank(.62,.82,.70,.80),flag,3,2),print);
  // Feet of the wing.
  parts.box(white,[sign*.50,1.020,2.09],[.030,.10,.16],.010,[-.10,0,0]);
 }
 // A yellow lip right across the bonnet throws the air and the gravel over the windscreen.
 const lip=(z,h,w)=>Array.from({length:13},(_,i)=>{const t=i/6-1,x=t*w;return [x,deckHeight(body,x,z)+h*(1-Math.abs(t)**6),z]});
 const rows=[[-1.945,.050,.405],[-1.965,.000,.400],[-1.915,.052,.410],[-1.78,.026,.420],[-1.62,.000,.430]].map(q=>lip(...q));
 for(const [a,b] of [[2,0],[3,2],[4,3],[0,1]])parts.strip(yellow,rows[a],rows[b]);
 // The wing across the boot, in one rising blade.
 const blade=(z,y)=>Array.from({length:11},(_,i)=>{const t=i/5-1;return [t*.685,y-.055*Math.abs(t)**4,z-.075*t*t]});
 const wing=[[1.99,1.040],[2.03,1.061],[2.16,1.085],[2.245,1.105],[2.250,1.091],[2.16,1.063],[2.03,1.035],[1.99,1.040]].map(q=>blade(...q));
 for(let k=1;k<wing.length;k++)parts.strip(white,wing[k-1],wing[k]);
 parts.add(film((u,v)=>{const t=(u*2-1)*.55;return [t*.685,1.102+(1.067-1.102)*(1-v)-.055*Math.abs(t)**4+.004,2.232-.10*v-.075*t*t]},wingText,low?6:14,2),print);
 for(const s of [-1,1])parts.box(white,[s*.685,1.010,2.05],[.016,.140,.24],.006,[-.10,0,0]);
 parts.box(stop,[0,1.073,2.238],[.30,.012,.014],.004);
 rings(parts,mats.steel,body,.905,.034,.0050,.006,true,.10);
 // The banner over the windscreen, to be read from the front, and the hatch on the roof that lets in air.
 const strip=roofEdge(1.94),up=roofEdge(1.75);
 over.add(film((u,v)=>{const x=(.5-u)*.80,w=(x/strip.x)**2,e=v;return [x,up.yc+(strip.yc-up.yc)*e+(up.ye-up.yc)*.5*w+.006,up.zc+(strip.zc-up.zc)*e+(up.ze-up.zc)*w-.006]},banner,low?6:14,2),print);
 const h=roofEdge(3.1);over.box(yellow,[0,h.yc+.022,h.zc],[.30,.060,.26],.020,[.05,0,0]);over.box(mats.floor,[0,h.yc+.030,h.zc-.128],[.25,.034,.012],.004);
 // One straight pipe at the back, to the right of the middle.
 parts.add(new T.CylinderGeometry(.044,.044,.26,sides(32),1,true),mats.steel,[.22,.262,2.24],[pi/2,0,0]);
 parts.add(new T.TorusGeometry(.0435,.0034,low?4:8,sides(32)),mats.chrome,[.22,.262,2.370]);
 parts.add(new T.CircleGeometry(.042,sides(24)),mats.floor,[.22,.262,2.30]);
 // Tow eyes.
 for(const z of [-2.225,2.300])parts.add(new T.TorusGeometry(.030,.0075,low?4:8,low?12:24),mats.barrel,[-.34,.30,z],[0,pi/2,0]);
 // A cage behind the glass.
 if(!low)for(const s of [-1,1]){over.rod(black,[s*.50,.95,-.62],[s*.46,1.25,-.12],.017,6);over.rod(black,[s*.46,1.25,-.12],[s*.46,1.27,.62],.017,6);over.rod(black,[s*.46,1.27,.62],[s*.52,.92,1.42],.017,6);over.rod(black,[s*.46,1.27,.62],[s*.62,.55,.62],.017,6)}
}
