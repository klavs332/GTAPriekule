import * as T from 'three';
import {artwork,deckHeight,wallY,deckZ,sideY,sideZ} from './bodywork.js';
import {finish} from './car-finish.js';
import {enamel} from './car.js';
import {lampKit,rounded,ruler,scoop,seams,shoulderLine,trimKit} from './audi-s4.js';
import {film} from './superb.js';
import {brakeStrip,rings,spoked} from './audi80.js';

// The rallycross Audi 80 of the boss of the Līgo track: wide bolted arches, blanked lamps, a wing and its
// own colours. It has a shell of its own, so that work on the road car in audi80.js leaves it alone.
const pi=Math.PI,step=(v,a,b)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t)};
const waist=shoulderLine([[-2.0,.700],[-1.2,.752],[-.4,.784],[.4,.800],[1.2,.818],[2.05,.842]],.012);
const WHITE='#e9ebea',YELLOW='#f2a413',GREY='#8b9196',INK='#0d0e10';
export const audi80rBody={
 race:true,color:WHITE,flake:.45,coat:.07,shine:300,dome:.010,fold:[.34,.20],lip:.05,crown:6,nose:.30,flare:.020,crease:0,plate:'LĪGO 21',dial:240,badge:'80',
 axles:[-1.2985,1.2985],radius:.322,arch:.372,track:.775,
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

/** The openings, each a loop of [distance from the centre line of the nose or tail, height]. */
function openings(body){
 const {F,R,Z,B}=ruler(body),w=.028; // without glass the nose is one black band from side to side
 return {
  head:[[F(.335),.568],[F(.345),.630],[F(.352),.694],[F(.364),.704],[F(.48),.707],[F(.62),.712],[Z(-2.03),.718],[Z(-1.935),.722],[Z(-1.912),.715],[Z(-1.912),.690],[Z(-1.935),.610],[Z(-1.965),.584],[F(.69),.573],[F(.58),.563],[F(.45),.559],[F(.345),.558]],
  grille:[[-.268-w,.566],[0,.564],[.268+w,.566],[.284+w*1.8,.578],[.312+w,.694],[.302+w,.708],[0,.712],[-.302-w,.708],[-.312-w,.694],[-.284-w*1.8,.578]],
  mouth:[[-.420,.232],[0,.229],[.420,.232],[.440,.246],[.440,.306],[.424,.318],[0,.321],[-.424,.318],[-.440,.306],[-.440,.246]],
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

export function audi80rWall(body){
 const {length:L,spec}=body,{F,R,Z}=ruler(body),open=openings(body),A=artwork(4096,1024,0,L,...wallY,spec.color);
 const {fill,line,gradient}=A,gap=seams(A),z=l=>l.map(([a,y])=>[Z(a),y]),f=l=>l.map(([x,y])=>[F(x),y]),r=l=>l.map(([x,y])=>[L-R(x),y]);
 livery(A,{f,r,z,Z});
 A.ctx.fillStyle=gradient(0,.16,0,1.0,[[0,'#00000070'],[.16,'#00000028'],[.34,'#00000000'],[.72,'#ffffff06'],[.86,'#ffffff12'],[1,'#ffffff08']]);
 A.ctx.fillRect(0,.1,L,1);
 fill(z([[-1.00,.10],[-1.00,.222],[1.00,.222],[1.00,.10]]),'#15171a',.16);
 // Bumper joints under the lamps, towards both wheel arches.
 gap([...f([[0,.550],[.34,.550],[.60,.555],[.69,.564]]),[Z(-1.95),.572],[Z(-1.78),.576],[Z(-1.625),.562]]);
 gap([...r([[0,.600],[.5,.600],[.72,.602]]),[Z(2.06),.606],[Z(1.85),.598],[Z(1.62),.566]]);
 // Four doors and the filler flap.
 gap(z([[-.770,.878],[-.825,.74],[-.850,.56],[-.852,.40],[-.835,.30],[-.78,.258]]));
 gap(z([[.205,.905],[.206,.5],[.200,.30],[.15,.256]]));
 gap(z([[1.075,.930],[1.085,.86],[1.055,.75],[.985,.63],[.930,.50],[.900,.37],[.888,.258]]));
 gap(z([[-.90,.256],[0,.252],[.90,.258]]),false);
 for(const c of [.075,.945])scoop(A,Z,c,.822+.010*(c>.5));
 const flap=rounded([[1.52,.755],[1.67,.760],[1.67,.880],[1.52,.874]],.03).map(([a,y])=>[Z(a),y]);gap(flap,true,true);
 // The boot lid shuts along the inner part of the lamps and above the bumper.
 gap(r([[.640,.982],[.628,.930],[.622,.862]]));gap(r([[.622,.624],[.606,.612],[.50,.608],[0,.608]]));
 // The lamps, the grille and the intakes are openings: what is behind them is real.
 for(const [name,back] of [['head'],['grille'],['mouth'],['tail',true]]){
  const p=open[name].map(([s,y])=>[back?L-s:Math.max(-.02,s),y]);
  A.fill(p,'#07090d',1,{soft:true});line(p,'#07090c',.0024,.12,{soft:true,close:true});
 }
 return A.textures();
}

export function audi80rDeck(body){
 const A=artwork(1024,2048,-1,1,...deckZ,body.spec.color),{fill,line}=A,gap=seams(A);
 // Yellow middle of the bonnet, broad at the glass, with grey edges.
 fill([[-.52,-2.02],[-.62,-.5],[.62,-.5],[.52,-2.02]],GREY,.5);fill([[-.40,-1.95],[-.54,-.5],[.54,-.5],[.40,-1.95]],YELLOW,.5);
 for(const m of [1,-1]){
  const f=l=>l.map(([x,z])=>[m*x,z]);
  gap(f([[.335,-2.185],[.36,-2.12],[.52,-2.06],[.655,-1.955],[.712,-1.78],[.735,-1.5],[.742,-1.1],[.730,-.85]]));
  gap(f([[.642,2.235],[.650,2.16],[.655,2.04],[.652,1.86]]));
  // Air out of the engine bay through mesh, and the red pins that hold the bonnet.
  const vent=f([[.42,-1.66],[.62,-1.60],[.62,-1.22],[.45,-1.28]]);
  fill(vent,INK,.12);
  for(let i=0;i<11;i++)line(f([[.435+i*.017,-1.65],[.455+i*.0155,-1.25]]),'#4a4f54',.0024,.2);
  for(let i=0;i<18;i++)line(f([[.43,-1.64+i*.0215],[.62,-1.60+i*.0215]]),'#4a4f54',.0024,.2);
  A.disc(m*.50,-1.98,.020,'#c1121c',.4);A.disc(m*.50,-1.98,.009,'#d7dadc',.5);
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
export function audi80rSide(body){
 const A=artwork(2048,512,...sideZ,...sideY,GREY),{fill,line,gap}=A;
 fill(rounded(glass.frame),'#07090b',.34);
 for(const pane of glass.panes)fill(rounded(pane),'#0a0f12',1);
 fill([[-.70,.898],[-.49,1.014],[-.49,.917]],'#0b0d10',.2);
 // A plastic rear pane with a round air hole.
 A.disc(.56,1.075,.062,'#c9cdd0',.4);A.disc(.56,1.075,.052,'#050607',.1);
 gap([[.205,.87],[.205,.925]],false);gap([[1.075,.90],[1.078,.950]],false);
 return A.textures();
}

export function audi80rRoof(body,kind,n){
 const A=artwork(1024,512,0,n,0,1,YELLOW),{fill,line,gap}=A;
 fill([[-.02,-.02],[-.02,.945],[2.12,.905],[2.12,-.02]],'#090b0e',.3);fill([[.08,-.02],[.08,.88],[.15,.90],[1.99,.86],[2.06,.83],[2.06,-.02]],'#0a0f12',1);
 fill([[1.74,-.02],[1.74,.89],[2.16,.87],[2.16,-.02]],INK,.4);
 line([[2.4,.93],[4.95,.93]],'#05070b',.012,.1);
 fill([[5.08,-.02],[5.08,.85],[5.20,.89],[8.52,.92],[8.52,-.02]],'#090b0e',.3);fill([[5.16,-.02],[5.16,.79],[5.27,.83],[8.34,.87],[8.44,.84],[8.44,-.02]],'#0a0f12',1);
 for(let i=0;i<26;i++)line([[5.2+i*.125,0],[5.2+i*.125,.85]],'#7d848a',.010,.3);
 for(let i=0;i<30;i++)line([[5.16,i*.029],[8.42,i*.029]],'#7d848a',.0035,.3);
 gap([[8.54,-.02],[8.54,.92]],false);
 return A.textures();
}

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

/** Everything made of glass is out: black plates with the old outline, screwed on. */
function blanked(parts,mats,body){
 const {dark,black,blank}=mats,open=openings(body),{form,bar}=lampKit(parts,body),grille=form(open.grille,1),mouth=form(open.mouth,1);
 mouth([[-.006,-5],[-.003,3],[.003,2],[.008,-9]],black);mouth([[.006,-6],[.012,-40],[1,-44]],dark);
 for(let i=0;i<3;i++)bar(black,-.430,.430,.252+i*.0225,.0036,-.010,.016);
 grille([[-.004,-3],[-.001,2],[.004,2],[1,2]],blank);
 for(const sign of [-1,1])for(const [name,rear] of [['head',false],['tail',true]]){
  form(open[name],sign,rear)([[-.004,-4],[0,3],[.004,4],[.04,4],[.08,4],[.12,4],[1,4]],blank);
 }
 rings(parts,mats.steel,body,.640,.052,.0070,.010,false,-.08);
}

export const audi80rWheel=Object.assign(spoked(true),{whole:.319}); // the height of the hub

export function*audi80rTrim(tools){
 const {lights,parts,mats,body,roofEdge,over,sides,label}=tools,{sz:S,length:L,spec}=body,{low,frame,grip,mirror}=trimKit(parts,over,body,roofEdge),noSnow=m=>{m.defines={...m.defines,NO_SNOW:1};return m};
 finish(mats.mirror,'mirror');
 const stop=brakeStrip(mats,lights);
 mats.blank=noSnow(enamel(0x101113,40,0x333333));mats.block=noSnow(enamel(0x17181a,6,0x0c0c0c));mats.yellow=noSnow(enamel(0xe0920c,90,0x404040));mats.white=noSnow(enamel(0xd9dbda,90,0x404040));
 yield;blanked(parts,mats,body);yield;
 const {blank,white,yellow,black}=mats,print=letters(label);
 for(const sign of [-1,1]){
  mirror(mats,blank,[.940,.945,-.560],[.098,.064],sign);
  if(!low)for(const pane of glass.panes)frame(black,rounded(pane),.011,.0025,sign);
  for(const c of [.075,.945])grip(black,S(c),.826+.010*(c>.5),sign);
  yield;
 }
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
  yield;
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
 yield;
 // A yellow lip right across the bonnet throws the air and the gravel over the windscreen.
 const lip=(z,h,w)=>Array.from({length:13},(_,i)=>{const t=i/6-1,x=t*w;return [x,deckHeight(body,x,z)+h*(1-Math.abs(t)**6),z]});
 const rows=[[-1.945,.050,.405],[-1.965,.000,.400],[-1.915,.052,.410],[-1.78,.026,.420],[-1.62,.000,.430]].map(q=>lip(...q));
 for(const [a,b] of [[2,0],[3,2],[4,3],[0,1]])parts.strip(yellow,rows[a],rows[b]);
 yield;
 // The wing across the boot, in one rising blade.
 const blade=(z,y)=>Array.from({length:11},(_,i)=>{const t=i/5-1;return [t*.685,y-.055*Math.abs(t)**4,z-.075*t*t]});
 const wing=[[1.99,1.040],[2.03,1.061],[2.16,1.085],[2.245,1.105],[2.250,1.091],[2.16,1.063],[2.03,1.035],[1.99,1.040]].map(q=>blade(...q));
 for(let k=1;k<wing.length;k++)parts.strip(white,wing[k-1],wing[k]);
 parts.add(film((u,v)=>{const t=(u*2-1)*.55;return [t*.685,1.102+(1.067-1.102)*(1-v)-.055*Math.abs(t)**4+.004,2.232-.10*v-.075*t*t]},wingText,low?6:14,2),print);
 for(const s of [-1,1])parts.box(white,[s*.685,1.010,2.05],[.016,.140,.24],.006,[-.10,0,0]);
 parts.box(stop,[0,1.073,2.238],[.30,.012,.014],.004);
 rings(parts,mats.steel,body,.905,.034,.0050,.006,true,.10);
 yield;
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
