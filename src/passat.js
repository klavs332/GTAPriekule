import * as T from 'three';
import {toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js';
import {artwork,detail,sideY,sideZ,deckZ,wallY} from './bodywork.js';
import {finish} from './car-finish.js';
import {bezel,lampKit,optics,rounded,ruler,scoop,seams,shoulderLine,trimKit} from './audi-s4.js';
import {wheelMesh} from './bmw-rims.js';

// VW Passat B5.5 saloon: outline, printed panels, lamps, wheels and trim, drawn like the Audi S4,
// whose platform it shares. Factory size 4.703 x 1.746 x 1.462, wheelbase 2.703 m.
const pi=Math.PI,step=(v,a,b)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t)};
const waist=shoulderLine([[-1.95,.735],[-1.2,.795],[-.4,.826],[.4,.842],[1.2,.862],[2.15,.890]],.010);
export const passatBody={
 // Reflex silver, LA7W, matched by eye.
 color:'#a4a9af',flake:.55,coat:.07,shine:300,dome:.015,fold:[.36,.22],lip:.06,crown:6,nose:.38,flare:.020,crease:0,plate:'PASSAT',dial:260,badge:'PASSAT',
 axles:[-1.3515,1.3515],radius:.316,arch:.354,track:.7575,
 plan:[[0,-2.2965],[.35,-2.270],[.58,-2.200],[.70,-2.10],[.775,-1.95],[.828,-1.62],[.853,-1.15],[.873,-.2],[.873,.6],[.866,1.3],[.845,1.85],[.80,2.15],[.72,2.295],[.5,2.37],[.25,2.40],[0,2.4065]],
 front:[[.16,.090],[.215,.026],[.30,.008],[.42,0],[.48,.006],[.53,.016],[.60,.032],[.70,.064],[.76,.095]],
 side:[[.16,.050],[.235,.026],[.30,.010],[.45,.003],[.58,0],[.72,.004],[.82,.011],[.92,.026],[1.05,.056]],
 rear:[[.16,.10],[.25,.040],[.33,.012],[.45,.002],[.55,0],[.605,.010],[.640,.034],[.80,.048],[.93,.062],[1.05,.090]],
 shoulder:[[-2.2965,.722],[-2.12,.752],[-1.9,.806],[-1.5,.876],[-1,.930],[-.7,.944],[-.4,.952],[.3,.966],[1.1,.988],[1.5,1.006],[1.9,1.022],[2.2,1.026],[2.33,1.018],[2.4065,.990]],
 deck:[[-2.2965,.722],[-2.18,.790],[-1.9,.878],[-1.5,.944],[-1.2,.974],[-.9,.996],[-.5,1.01],[1.6,1.05],[2.0,1.062],[2.2,1.060],[2.33,1.044],[2.4065,.990]],
 sill:[[-2.2,.17],[-1.75,.19],[1.75,.19],[2.4065,.25]],lean:.50,cowl:-.62,boot:1.72,
 // One long arc from the windscreen to a short boot.
 silhouette:[[-1.05,.975,-.77,.928],[-.68,1.155,-.50,1.115],[-.33,1.338,-.18,1.300],[-.05,1.418,.08,1.374],[.38,1.460,.40,1.410],[.86,1.446,.84,1.398],[1.24,1.372,1.16,1.330],[1.60,1.238,1.46,1.204],[1.88,1.118,1.72,1.092],[2.02,1.066,1.90,1.040]],
 // Bumper and grille stand proud around the number plate; the rear plate sits in a hollow of the boot lid.
 relief(x,z,y){
  if(z<-2)return .010*(1-step(x,.29,.32))*step(y,.335,.35)*(1-step(y,.468,.482))+.010*(1-step(x,.34,.41))*step(y,.49,.52);
  if(z>2.2)return -.016*(1-step(x,.29,.325))*step(y,.690,.712)*(1-step(y,.838,.862));
  return waist(z,y);
 }
};

/** The openings, each a loop of [distance from the centre line of the nose or tail, height]. */
function openings(body){
 const {F,R,Z,B}=ruler(body);
 return {
  head:[[F(.366),.548],[F(.376),.600],[F(.398),.660],[F(.420),.682],[F(.55),.698],[F(.66),.714],[Z(-2.04),.732],[Z(-1.955),.742],[Z(-1.918),.738],[Z(-1.915),.712],[Z(-1.945),.650],[Z(-1.99),.606],[F(.70),.578],[F(.62),.560],[F(.50),.541],[F(.390),.531],[F(.370),.535]],
  grille:[[-.262,.516],[0,.506],[.262,.516],[.296,.546],[.338,.664],[.330,.688],[0,.700],[-.330,.688],[-.338,.664],[-.296,.546]],
  middle:[[-.225,.222],[0,.219],[.225,.222],[.240,.236],[.232,.312],[.218,.324],[0,.326],[-.218,.324],[-.232,.312],[-.240,.236]],
  duct:[[F(.282),.232],[F(.276),.312],[F(.290),.325],[F(.50),.326],[F(.66),.322],[F(.705),.308],[F(.700),.270],[F(.66),.236],[F(.58),.222],[F(.296),.219]],
  tail:[[R(.492),.645],[R(.502),.74],[R(.530),.84],[R(.566),.915],[R(.606),.952],[R(.660),.962],[R(.725),.955],[B(2.255),.930],[B(2.222),.85],[B(2.196),.74],[B(2.184),.655],[B(2.190),.637],[B(2.215),.631],[R(.70),.628],[R(.60),.627],[R(.505),.628],[R(.493),.632]]
 };
}

export function passatWall(body){
 const {length:L,spec}=body,{F,R,Z,B}=ruler(body),open=openings(body),A=artwork(4096,1024,0,L,...wallY,spec.color);
 const {fill,line,gradient}=A,gap=seams(A),z=l=>l.map(([a,y])=>[Z(a),y]),f=l=>l.map(([x,y])=>[F(x),y]),r=l=>l.map(([x,y])=>[L-R(x),y]);
 A.ctx.fillStyle=gradient(0,.16,0,1.05,[[0,'#00000070'],[.16,'#00000028'],[.34,'#00000000'],[.72,'#ffffff06'],[.86,'#ffffff12'],[1,'#ffffff08']]);
 A.ctx.fillRect(0,.1,L,1);
 // Unpainted plastic closes the car from below: under the chin, the sills and the tail.
 const plastic='#15171a';
 fill([...f([[0,.10],[0,.204],[.50,.206],[.70,.216]]),[Z(-1.94),.226],[Z(-1.70),.232],[Z(-1.70),.10]],plastic,.16);
 fill(z([[-1.02,.10],[-1.02,.226],[1.02,.226],[1.02,.10]]),plastic,.16);
 fill([[Z(1.70),.10],[Z(1.70),.240],[Z(1.95),.262],...r([[.70,.282],[.40,.292],[0,.292],[0,.10]])],plastic,.16);
 line([[Z(1.70),.246],[Z(1.95),.268],...r([[.70,.288],[.40,.298],[0,.298]])],'#00000050',.010,.4);
 // Bumper joints: under the lamps to the front arch, and from the tail lamps to the rear one.
 gap([...f([[.314,.519],[.36,.521],[.50,.530],[.62,.549],[.70,.567]]),[Z(-1.99),.594],[Z(-1.92),.606],[Z(-1.76),.600],[Z(-1.59),.586]]);
 gap([...r([[0,.622],[.5,.622],[.70,.622]]),[Z(2.17),.630],[Z(1.95),.622],[Z(1.78),.606],[Z(1.595),.588]]);
 // Doors and filler flap. The front door starts right behind the wheel.
 gap(z([[-.790,.925],[-.850,.76],[-.880,.56],[-.885,.40],[-.87,.30],[-.82,.268]]));
 gap(z([[.150,.955],[.152,.5],[.148,.30],[.09,.266]]));
 gap(z([[1.105,.978],[1.108,.90],[1.075,.77],[.995,.64],[.935,.50],[.905,.37],[.895,.268]]));
 gap(z([[-.93,.266],[0,.262],[.93,.268]]),false);
 for(const c of [-.010,.945])scoop(A,Z,c,.852+.008*(c>.5));
 // Shade under the mouldings.
 for(const [a,b,y] of [[-.85,.138,.481],[.164,.93,.485]])line(z([[a,y],[b,y+.003]]),'#00000048',.016,.45);
 line([...f([[.31,.423],[.5,.425],[.70,.429]]),[Z(-1.76),.431]],'#00000048',.016,.45);line([[Z(1.75),.487],...r([[.70,.483],[.4,.481],[0,.479]])],'#00000048',.016,.45);
 for(const [e,tint] of [[.004,'#15181b'],[0,'#d6c7a8']])A.fill(rounded([[-1.012-e,.742-e],[-.942+e,.744-e],[-.942+e,.768+e],[-1.012-e,.766+e]],.010).map(([a,y])=>[Z(a),y]),tint,.5);
 const flap=Array.from({length:14},(_,i)=>{const a=2*pi*i/14;return [Z(1.735+.082*Math.cos(a)),.815+.082*Math.sin(a)]});gap(flap,true,true);
 // Boot lid with the hollow for the number plate.
 gap(r([[.505,.622],[.492,.66],[.505,.76],[.540,.875],[.585,.950],[.622,.990],[.637,1.035]]));
 fill(r([[0,.700],[.292,.700],[.304,.712],[.304,.842],[.292,.852],[0,.852]]),'#00000030',.45);
 gap(r([[0,.858],[.306,.858],[.318,.846],[.318,.704],[.304,.692],[0,.692]]));
 // The lamps, the grille and the intakes are openings: what is behind them is real.
 for(const [name,back] of [['head'],['grille'],['middle'],['duct'],['tail',true]]){
  const p=open[name].map(([s,y])=>[back?L-s:Math.max(-.02,s),y]);
  A.fill(p,'#07090d',1,{soft:true});line(p,'#07090c',.0024,.12,{soft:true,close:true});
 }
 return A.textures();
}

export function passatDeck(body){
 const A=artwork(1024,2048,-1,1,...deckZ,body.spec.color),{fill}=A,gap=seams(A);
 for(const m of [1,-1]){
  const f=l=>l.map(([x,z])=>[m*x,z]);
  gap(f([[.38,-2.255],[.42,-2.17],[.56,-2.09],[.665,-1.98],[.725,-1.80],[.752,-1.5],[.762,-1.1],[.752,-.85]]));
  gap(f([[.590,2.262],[.612,2.21],[.645,2.13],[.660,2.03],[.662,1.93]]));
 }
 fill([[-.80,-.78],[-.5,-.97],[0,-1.08],[.5,-.97],[.80,-.78],[.80,-.5],[-.80,-.5]],'#0a0b0d',.12);
 gap([[-.662,1.93],[-.4,2.005],[0,2.030],[.4,2.005],[.662,1.93]]);
 return A.textures();
}

// The side glass: the frame as a whole and the three panes in it, corners [z, y, radius].
const glass={
 frame:[[-.758,.930,.014],[-.47,1.088,.13],[-.17,1.266,.14],[.07,1.336,.11],[.40,1.368,.14],[.84,1.355,.2],[1.14,1.301,.14],[1.37,1.205,.10],[1.478,1.110,.07],[1.462,1.018,.05],[1.1,.990,.2],[.4,.968,.2]],
 panes:[[[-.565,.965,.012],[-.43,1.064,.05],[-.15,1.240,.13],[.055,1.305,.07],[.104,1.314,.014],[.108,.982,.014]],
  [[.208,.986,.014],[.204,1.328,.014],[.40,1.345,.09],[.82,1.333,.10],[1.012,1.299,.018],[1.062,1.006,.018]],
  [[1.142,1.012,.018],[1.098,1.282,.018],[1.33,1.187,.09],[1.440,1.095,.05],[1.428,1.036,.04]]]
};
export function passatSide(body){
 const A=artwork(2048,512,...sideZ,...sideY,body.spec.color),{fill,line,gap}=A;
 fill(rounded(glass.frame),'#07090b',.34);
 for(const pane of glass.panes)fill(rounded(pane),'#0a0f12',1);
 fill([[-.71,.940],[-.49,1.060],[-.49,.956]],'#0b0d10',.2);
 // The bright line all around the side windows.
 line(rounded(glass.frame),'#d3d8dc',.0095,.5,{close:true});
 gap([[.150,.92],[.150,.972]],false);gap([[1.105,.95],[1.108,.990]],false);
 return A.textures();
}

export function passatRoof(body,kind,n){
 const A=artwork(1024,512,0,n,0,1,body.spec.color),{fill,line,gap}=A;
 fill([[-.02,-.02],[-.02,.945],[2.12,.905],[2.12,-.02]],'#090b0e',.3);fill([[.08,-.02],[.08,.88],[.15,.90],[1.99,.86],[2.06,.83],[2.06,-.02]],'#0a0f12',1);
 line([[2.4,.93],[5.75,.93]],'#05070b',.012,.1);
 fill([[5.85,-.02],[5.85,.85],[5.98,.89],[8.72,.92],[8.72,-.02]],'#090b0e',.3);fill([[5.94,-.02],[5.94,.79],[6.05,.83],[8.52,.87],[8.62,.84],[8.62,-.02]],'#0a0f12',1);
 for(let i=0;i<14;i++)line([[6.15+i*.165,0],[6.15+i*.165,.78]],'#4a332780',.012,1);
 gap([[8.74,-.02],[8.74,.92]],false);
 return A.textures();
}

// The indicator is the clear ribbed outer end of the headlamp. The tail lens is deep red with two
// round lamps in it and a clear ribbed band between them, which holds the reversing lamp.
const look={key:'passat-optics',floor:bezel([[.612,.640,.066],[.474,.612,.062]],.775,[.86,.672],.30),tail:`
    // p.x runs from the inner corner outwards, p.y is the height, lens.z grows from 3 at the rim inwards.
    float rim=(k-3.)*.05,fw=max(.0006,max(fwidth(p.y),fwidth(p.x)));
    // What lies behind the lens shifts with the point of view: m is what the eye meets 40 mm further in.
    vec3 ax=dFdx(-vViewPosition),ay=dFdy(-vViewPosition),ca=cross(ay,normal),cb=cross(normal,ax);
    float area=dot(ax,ca);vec3 eyeward=normalize(geometryViewDir);
    vec3 alongX=(ca*dFdx(p.x)+cb*dFdy(p.x))/area,alongY=(ca*dFdx(p.y)+cb*dFdy(p.y))/area;
    vec2 m=p-clamp(vec2(dot(eyeward,alongX),dot(eyeward,alongY))/max(.35,abs(dot(eyeward,normal))),-1.6,1.6)*.040;
    float low=.762+.05*(p.x-.1),band=smoothstep(low-fw,low+fw,p.y)*(1.-smoothstep(.838-fw,.838+fw,p.y));
    // Fine prisms, each with a piece of the surroundings of its own.
    vec2 uv=p*mix(vec2(190.),vec2(150.,60.),band),cell=floor(uv),f=abs(fract(uv)-.5)*2.,blur=fwidth(p)*190.;
    float sharp=1.-smoothstep(.22,.75,max(blur.x,blur.y)),chance=mix(.5,fract(sin(dot(cell,vec2(12.99,78.23)))*43758.5),sharp);
    float groove=mix(.80,(1.-.40*smoothstep(.35,1.,f.y))*(1.-.35*smoothstep(.5,1.,f.x)),sharp);
    float sky=clamp(dot(incident(normalize(ray+vec3(chance-.5,.5-chance,.3)*.8*sharp),2.4),vec3(.35)),0.,1.4);
    // Two round lamps: a bowl deep inside with a bright ring at its mouth.
    vec2 A=vec2(.128,.893),B=vec2(.112,.697);
    float a=length(p-A)/.044,b=length(p-B)/.050,mouth=min(a,b),aa=max(.02,fwidth(mouth));
    float deep=min(length(m-A)/.044,length(m-B)/.050),round=1.-smoothstep(1.-aa,1.+aa,mouth);
    float bowl=.09+.34*exp(-deep*deep*3.2)+.14*smoothstep(.55,.95,deep);
    float ring=exp(-pow((mouth-1.)*11.,2.));
    float light=mix(day*(.085+.10*chance+.07*smoothstep(.64,.95,p.y))+.11*sky,day*bowl+.05*sky,round)*mix(groove,1.,round);
    vec3 ruby=vec3(.80,.006,.018)*light+vec3(.016,0.,.001)*day+vec3(.95,.10,.10)*ring*(.10*day+.10*sky);
    ruby+=vec3(1.,.022,.012)*(beam*(.06*groove+round*(.10+.70*exp(-deep*deep*3.)))+brake*(.10*groove+round*(.25+2.1*exp(-deep*deep*2.4))));
    // The clear band: reversing lamp on the inside, indicator with an amber bulb on the outside.
    vec2 w=(m-vec2(.062,.800))*vec2(17.,34.),q=(m-vec2(.172,.800))*vec2(17.,34.);
    float white=exp(-dot(w,w)),amber=exp(-dot(q,q)),outside=smoothstep(-fw,fw,p.x-.115);
    vec3 clear=vec3(.72,.70,.70)*(day*(.16+.34*chance*chance+.30*white*(1.-outside))+.24*sky)*groove;
    clear=mix(clear,vec3(.80,.30,.05)*day*.55,.45*amber*outside)+vec3(1.,.98,.93)*s4Lights.z*(1.-outside)*(.35+1.7*white)*(.7+.5*chance);
    float seams=exp(-abs(p.y-low)*620.)+exp(-abs(p.y-.838)*620.)+exp(-abs(p.x-.115)*700.)*band;
    vec3 lamp=mix(ruby,clear,band)*(1.-.6*min(1.,seams));
    lamp=mix(lamp,vec3(.30,.008,.016)*day*.40+vec3(.4,.01,.008)*(beam*.08+brake*.18),1.-smoothstep(.0050,.0080,rim));
    // The polished outer skin.
    outgoingLight=lamp+.035*scene+.62*scene*pow(1.-abs(dot(normal,eyeward)),3.5);
`};

function passatLamps(parts,mats,body,lights,medal){
 const {dark,frame,black}=mats,open=openings(body),lens=optics(lights,look),{F}=ruler(body),{low,clear,at,form,bar,bowl,cover}=lampKit(parts,body);
 const grille=form(open.grille,1);
 grille([[-.013,-5],[-.010,7],[-.002,12],[.006,11],[.010,4],[.011,-9]],frame);
 grille([[.010,-4],[.014,-32],[1,-34]],dark);
 // Black slats, each with a bright front edge.
 for(let i=0;i<4;i++){
  const y=.541+i*.0365,edge=.284+(y-.541)*.33;
  bar(black,-edge,edge,y,.0085,-.003,.022);bar(frame,-edge,edge,y+.0035,.0026,.0025,.006);
 }
 const badge=at(0,.606,.018);
 parts.add(new T.CylinderGeometry(.064,.066,.012,low?18:40),dark,[0,badge[1]-.0018,badge[2]+.007],[pi/2+.25,0,0]);
 parts.add(new T.TorusGeometry(.0635,.0036,low?5:8,low?20:44),mats.chrome,badge,[.25,0,0]);
 parts.add(medal(.063,low?18:40),mats.emblem,[0,badge[1]+.0006,badge[2]-.0012],[-.25,pi,0,'YXZ']);
 const middle=form(open.middle,1);
 middle([[-.008,-5],[-.004,3],[.003,2],[.009,-9]],mats.paint);middle([[.006,-6],[.012,-40],[1,-44]],dark);
 for(let i=0;i<4;i++)bar(black,-.232,.232,.240+i*.0220,.0038,-.008,.016);
 for(const sign of [-1,1]){
  const lamp=form(open.head,sign);
  lamp([[-.002,-8],[-.001,1.5],[.001,2],[.004,-12]],dark);
  lamp([[.002,-2],[.006,-16],[.010,-52],[.024,-66],[1,-68]],lens,2);
  lamp([[0,2],[.007,6],[.022,9],[.05,10],[1,10]],clear);
  bowl(lens,sign,0,F(.596),.640,.063,.062);bowl(lens,sign,1,F(.468),.612,.060,.058);
  // The outer intakes hold the fog lamps.
  const duct=form(open.duct,sign);
  duct([[-.008,-5],[-.004,3],[.003,2],[.009,-9]],mats.paint);duct([[.006,-6],[.012,-40],[1,-44]],dark);
  for(let i=0;i<4;i++)bar(black,sign*F(.286),sign*F(.520),.240+i*.0220,.0038,-.008,.016);
  bowl(lens,sign,1,F(.605),.273,.040,.036);
  form(open.tail,sign,true)([[-.003,-8],[-.0015,1.5],[.001,2],[.003,-8]],dark);
  cover(lens,open.tail,sign,{out:.011,edge:.018,inner:true});
 }
}

/** 205/55 R16 on the factory's seven-spoke alloy. */
export function passatWheel(wheel,side,mats){
 const low=detail.grid<1,R=.2135,n=low?30:60,{alloy,dark,disc,chrome}=mats;
 // Millimetres: across, radius, shade, place on the picture.
 const wall=wheelMesh(),tread=wheelMesh(),flank=[[90,212,150,0],[96,221,40,.12],[105,232,9,.25],[108,256,1,.52],[105,280,3,.78],[94,301,0,1]];
 const outer=low?[flank[0],flank[1],flank[3],flank[5]]:flank,turn=[0,side<0?pi:0,0];
 wall.sweep(n,outer,-1);wall.sweep(n,[...outer].reverse().map(([x,...t])=>[-x,...t]),1);
 const half=low?[[94,301],[88,310],[76,314],[0,316]]:[[94,301],[88,310],[76,314],[55,315],[51,309,180],[47,315],[4,316],[0,310,200]];
 tread.sweep(n,[...half,...half.slice(0,-1).reverse().map(([x,...t])=>[-x,...t])].map(([x,r,shade=0])=>[x,r,shade,(x+94)/188]),9);
 wheel.add(wall.geometry(),mats.rubber,null,turn);wheel.add(tread.geometry(),mats.tread,null,turn);
 const face=new T.Shape();face.absarc(0,0,R-.010,0,2*pi);
 for(let i=0;i<7;i++){
  // Broad spokes: the windows between them start narrow at the hub and end round at the rim.
  const a=(i+.5)*2*pi/7,P=(r,t)=>new T.Vector2(r*Math.cos(a+t),r*Math.sin(a+t)),hole=new T.Path();
  hole.moveTo(...P(.079,-.12));hole.quadraticCurveTo(...P(.070,0),...P(.079,.12));
  hole.bezierCurveTo(...P(.11,.19),...P(.14,.215),...P(.168,.225));hole.quadraticCurveTo(...P(.190,.225),...P(.1925,.13));
  hole.quadraticCurveTo(...P(.196,0),...P(.1925,-.13));hole.quadraticCurveTo(...P(.190,-.225),...P(.168,-.225));
  hole.bezierCurveTo(...P(.14,-.215),...P(.11,-.19),...P(.079,-.12));face.holes.push(hole);
 }
 const g=new T.ExtrudeGeometry(face,{depth:.018,bevelEnabled:true,bevelThickness:.006,bevelSize:.0045,bevelSegments:low?1:2,curveSegments:low?4:7}),p=g.getAttribute('position');
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),out=p.getZ(i)-.018+.088;
  p.setXYZ(i,side*out,y,side*-x);
 }
 wheel.add(toCreasedNormals(g,.7),alloy);
 const ring=(l,m)=>wheel.add(new T.LatheGeometry(l.map(([r,d])=>new T.Vector2(r,side*d)),n),m,null,[0,0,-pi/2]);
 ring([[R-.017,.088],[R-.022,.06],[R-.03,-.08]],mats.barrel);ring([[R-.004,.084],[R+.003,.098],[R-.003,.105],[R-.012,.100],[R-.018,.082]],alloy);
 wheel.add(new T.CylinderGeometry(.144,.144,.012,n),disc,[side*.03,0,0],[0,0,pi/2]);
 wheel.add(new T.CylinderGeometry(R-.018,R-.018,.004,n),dark,[side*.008,0,0],[0,0,pi/2]);
 for(let i=0;i<5;i++){
  const a=2*pi*i/5+.3,y=.056*Math.cos(a),z=.056*Math.sin(a);
  wheel.add(new T.CylinderGeometry(.0115,.0115,.004,low?7:12),dark,[side*.0875,y,z],[0,0,pi/2]);
  if(!low)wheel.add(new T.CylinderGeometry(.008,.008,.006,6),chrome,[side*.0875,y,z],[0,0,pi/2]);
 }
 wheel.add(new T.CylinderGeometry(.034,.037,.012,low?14:32),alloy,[side*.090,0,0],[0,0,-side*pi/2]);
 const cap=new T.CircleGeometry(.030,low?12:32),uv=cap.getAttribute('uv');for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)/2);
 wheel.add(cap,mats.emblem,[side*.0966,0,0],[0,side*pi/2,0]);
}
passatWheel.whole=.313; // brings its own tyre: the height of the hub

/** Raised parts: mirrors, handles, mouldings, plates, badges, aerial, wipers, exhaust. */
export function passatTrim({lights,parts,mats,body,decal,plate,roofEdge,sides,medal,over}){
 const {sz:S,length:L}=body,{F}=ruler(body),paint=mats.paint,{low,frame,moulding,grip,mirror}=trimKit(parts,over,body,roofEdge);
 finish(mats.mirror,'mirror');
 const stop=mats.tailstrip,before=stop.onBeforeCompile;
 stop.customProgramCacheKey=()=>'s4-stop';
 stop.onBeforeCompile=(sh,r)=>{
  before.call(stop,sh,r);sh.uniforms.s4Lights=lights;
  sh.fragmentShader='uniform vec3 s4Lights;\n'+sh.fragmentShader.replace('#include <opaque_fragment>','outgoingLight+=vec3(1.7,.036,.011)*smoothstep(.25,1.,s4Lights.x);\n#include <opaque_fragment>');
 };
 passatLamps(parts,mats,body,lights,medal);
 for(const sign of [-1,1]){
  mirror(mats,paint,[.968,.998,-.590],[.106,.070],sign);
  frame(mats.chrome,rounded(glass.frame),.013,.0045,sign);
  if(!low)for(const pane of glass.panes)frame(mats.black,rounded(pane),.011,.0025,sign);
  for(const c of [-.010,.945])grip(paint,S(c),.856+.008*(c>.5),sign);
  // Body-coloured mouldings with a chrome insert on doors and bumpers.
  for(const [a,b,y0,rise] of [[S(-.850),S(.137),.484,.003],[S(.165),S(.930),.488,.003],[F(.300),S(-1.755),.426,.008],[S(1.745),L,.490,-.008]]){
   moulding(paint,a,b,y0,y0+.052,.012,sign,rise);moulding(mats.chrome,a+.012,b===L?L:b-.012,y0+.030,y0+.043,.0165,sign,rise);
  }
 }
 decal(mats.dark,false,0,.408,.56,.128,.006);decal(plate,false,0,.408,.52,.112,.014);
 decal(mats.dark,true,0,.774,.542,.126,.006);decal(plate,true,0,.774,.52,.112,.010);
 decal(mats.emblem,true,-.400,.905,.165,.037,.004,[.52,.56,.98,.92]);decal(mats.emblem,true,.420,.905,.072,.034,.004,[.60,.08,.90,.44]);
 const back=body.surf(L,.925,.005),n=sides(40);
 parts.add(new T.CylinderGeometry(.050,.052,.010,n),mats.dark,[0,back[1],back[2]-.006],[pi/2-.12,0,0]);
 parts.add(new T.TorusGeometry(.0495,.0030,sides(8)<8?4:7,n),mats.chrome,[0,back[1],back[2]],[-.12,0,0]);
 parts.add(medal(.049,n),mats.emblem,[0,back[1]+.0002,back[2]+.0016],[-.12,0,0]);
 // The exhaust ends out of sight, low on the left.
 parts.add(new T.CylinderGeometry(.027,.027,.16,sides(28),1,true),mats.steel,[-.46,.225,2.25],[pi/2,0,0]);
 // On the roof, away in the driver's view: the aerial. The third brake lamp stands behind the rear window.
 const e=roofEdge(5.75);over.box(mats.black,[0,e.yc+.008,e.zc],[.034,.022,.07],.009);over.rod(mats.dark,[0,e.yc+.014,e.zc+.01],[0,e.yc+.135,e.zc+.20],.0032,5);
 const w=roofEdge(8.45);over.box(stop,[0,w.yc+.004,w.zc],[.30,.012,.014],.004,[.45,0,0]);
}
