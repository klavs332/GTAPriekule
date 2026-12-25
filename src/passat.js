import * as T from 'three';
import {toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js';
import {artwork,detail,sideY,sideZ,deckZ,wallY} from './bodywork.js';
import {lampKit,optics,ruler} from './audi-s4.js';
import {wheelMesh} from './bmw-rims.js';

// VW Passat B5.5 saloon: outline, printed panels, lamps, wheels and trim, drawn like the Audi S4,
// whose platform it shares. Factory size 4.703 x 1.746 x 1.462, wheelbase 2.703 m.
const pi=Math.PI,step=(v,a,b)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t)};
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
  return 0;
 }
};

/** The openings, each a loop of [distance from the centre line of the nose or tail, height]. */
function openings(body){
 const {F,R,Z,B}=ruler(body);
 return {
  head:[[F(.362),.532],[F(.375),.590],[F(.408),.660],[F(.430),.678],[F(.55),.692],[F(.66),.708],[Z(-2.06),.724],[Z(-2.00),.722],[Z(-1.955),.690],[Z(-1.925),.625],[Z(-1.925),.585],[Z(-1.99),.562],[F(.66),.540],[F(.50),.526],[F(.385),.522]],
  grille:[[-.262,.516],[0,.506],[.262,.516],[.296,.546],[.338,.664],[.330,.688],[0,.700],[-.330,.688],[-.338,.664],[-.296,.546]],
  duct:[[F(.235),.200],[F(.235),.286],[F(.255),.300],[F(.60),.300],[F(.69),.290],[F(.71),.262],[F(.66),.214],[F(.60),.200],[F(.30),.192]],
  tail:[[R(.500),.640],[R(.512),.74],[R(.545),.86],[R(.592),.935],[R(.640),.958],[R(.700),.950],[B(2.265),.905],[B(2.215),.80],[B(2.185),.70],[B(2.180),.648],[B(2.20),.636],[R(.70),.630],[R(.515),.630]]
 };
}

export function passatWall(body){
 const {length:L,spec}=body,{F,R,Z,B}=ruler(body),open=openings(body),A=artwork(4096,1024,0,L,...wallY,spec.color);
 const {fill,line,gap,gradient}=A,z=l=>l.map(([a,y])=>[Z(a),y]),f=l=>l.map(([x,y])=>[F(x),y]),r=l=>l.map(([x,y])=>[L-R(x),y]);
 A.ctx.fillStyle=gradient(0,.16,0,1.05,[[0,'#00000070'],[.16,'#00000028'],[.34,'#00000000'],[.72,'#ffffff06'],[.86,'#ffffff12'],[1,'#ffffff08']]);
 A.ctx.fillRect(0,.1,L,1);
 // Unpainted plastic: the chin, the sills and the valance.
 const plastic='#191b1e';
 fill([...f([[0,.10],[0,.318],[.60,.318],[.70,.312]]),[Z(-1.94),.300],[Z(-1.70),.292],[Z(-1.70),.10]],plastic,.16);
 fill(z([[-1.02,.10],[-1.02,.318],[1.02,.318],[1.02,.10]]),plastic,.16);line(z([[-1.0,.320],[1.0,.320]]),'#00000060',.006,.3);
 fill([[Z(1.70),.10],[Z(1.70),.300],[Z(1.95),.322],...r([[.70,.334],[0,.338],[0,.10]])],plastic,.16);
 // Bumper joints: under the lamps to the front arch, and from the tail lamps to the rear one.
 gap([...f([[.350,.512],[.50,.518],[.66,.532]]),[Z(-1.99),.553],[Z(-1.90),.570],[Z(-1.76),.572],[Z(-1.70),.566]]);
 gap([...r([[0,.622],[.5,.622],[.70,.622]]),[Z(2.17),.630],[Z(1.95),.622],[Z(1.78),.606],[Z(1.70),.590]]);
 // Doors and filler flap. The front door starts right behind the wheel.
 gap(z([[-.790,.925],[-.850,.76],[-.880,.56],[-.885,.40],[-.86,.325]]));
 gap(z([[.150,.955],[.152,.5],[.150,.325]]));
 gap(z([[1.105,.978],[1.108,.90],[1.075,.77],[.995,.64],[.935,.50],[.905,.325]]));
 // The soft shoulder: light above, shade below.
 line(z([[-1.7,.735],[-1,.795],[-.4,.812],[.4,.825],[1.2,.845],[2.0,.870]]),'#00000018',.032,.5,{soft:true});
 line(z([[-1.7,.762],[-1,.822],[-.4,.840],[.4,.853],[1.2,.873],[2.0,.897]]),'#ffffff12',.026,.55,{soft:true});
 for(const c of [-.010,.945]){const a=z([[c-.060,.803],[c+.060,.808]]);line(a,'#02040a80',.042,.4)}
 A.fill(z([[-1.005,.742],[-.945,.744],[-.945,.772],[-1.005,.770]]),'#e4e6e4',.8);
 const flap=Array.from({length:14},(_,i)=>{const a=2*pi*i/14;return [Z(1.735+.082*Math.cos(a)),.815+.082*Math.sin(a)]});gap(flap,true,true);
 // Boot lid with the hollow for the number plate.
 gap(r([[.505,.622],[.492,.66],[.505,.76],[.540,.875],[.585,.950],[.62,.995]]));
 fill(r([[0,.700],[.292,.700],[.304,.712],[.304,.842],[.292,.852],[0,.852]]),'#00000030',.45);
 gap(r([[0,.858],[.306,.858],[.318,.846],[.318,.704],[.304,.692],[0,.692]]));
 // The lamps, the grille and the intakes are openings: what is behind them is real.
 for(const [name,back] of [['head'],['grille'],['duct'],['tail',true]]){
  const p=open[name].map(([s,y])=>[back?L-s:Math.max(-.02,s),y]);
  A.fill(p,'#07090d',1,{soft:true});line(p,'#07090c',.003,.12,{soft:true,close:true});
 }
 return A.textures();
}

export function passatDeck(body){
 const A=artwork(1024,2048,-1,1,...deckZ,body.spec.color),{gap,line,fill}=A;
 for(const m of [1,-1]){
  const f=l=>l.map(([x,z])=>[m*x,z]);
  gap(f([[.38,-2.255],[.42,-2.17],[.56,-2.09],[.665,-1.98],[.725,-1.80],[.752,-1.5],[.762,-1.1],[.752,-.85]]));
  line(f([[.36,-2.12],[.47,-1.65],[.565,-1.05]]),'#ffffff1c',.018,.6,{soft:true});
  gap(f([[.62,2.33],[.665,2.20],[.690,2.05],[.690,1.93]]));
 }
 fill([[-.80,-.78],[-.5,-.97],[0,-1.08],[.5,-.97],[.80,-.78],[.80,-.5],[-.80,-.5]],'#0a0b0d',.12);
 gap([[-.690,1.93],[-.4,2.005],[0,2.030],[.4,2.005],[.690,1.93]]);
 return A.textures();
}

export function passatSide(body){
 const A=artwork(2048,512,...sideZ,...sideY,body.spec.color),{fill,line,gap}=A;
 const frame=[[-.75,.935],[-.47,1.080],[-.17,1.262],[.07,1.332],[.40,1.364],[.84,1.352],[1.14,1.298],[1.36,1.205],[1.455,1.125],[1.468,1.050],[1.430,1.006],[1.1,.992],[.4,.970]];
 fill(frame,'#0a0c0f',.3);
 for(const pane of [
  [[-.560,.962],[-.43,1.058],[-.15,1.236],[.055,1.302],[.108,1.311],[.118,.980]],
  [[.196,.984],[.182,1.326],[.40,1.344],[.82,1.332],[1.030,1.296],[1.072,1.004]],
  [[1.130,1.010],[1.092,1.280],[1.13,1.268],[1.32,1.190],[1.418,1.110],[1.432,1.052],[1.405,1.024]]])fill(pane,'#0a0f12',1);
 fill([[-.71,.940],[-.49,1.060],[-.49,.956]],'#101317',.35);
 // The bright line all around the side windows.
 line(frame,'#d3d8dc',.0095,.5,{soft:true,close:true});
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
const look={key:'passat-optics',floor:`
    float outer=smoothstep(.765,.775,p.x);
    float cut=.5+.5*cos(p.x*620.)*(1.-smoothstep(.002,.007,fwidth(p.x)));
    vec2 bulb=(p-vec2(.84,.640))*28.;
    vec3 corner=mix(silver*1.15+day*.18,vec3(.95,.42,.08)*day,.6*exp(-dot(bulb,bulb)));
    outgoingLight=mix(1.05*silver+.08*day,corner*(.66+.45*cut),outer);
`,tail:`
    vec2 uv=p*vec2(210.,230.),cut=cos(uv*6.283)*(1.-smoothstep(vec2(.12),vec2(.51),fwidth(uv)));
    float ribs=.95+.09*cut.x+.10*cut.y,fw=max(.0008,fwidth(p.y));
    float a=length((p-vec2(.672,.878))*vec2(1.,1.06))/.054,b=length((p-vec2(.688,.712))*vec2(1.,1.06))/.060;
    float aa=max(.012,fwidth(a)),ring=min(abs(a-1.),abs(b-1.)),round=1.-smoothstep(1.-aa,1.+aa,min(a,b));
    float low=.752+.10*(p.x-.69),band=smoothstep(low-fw,low+fw,p.y)*(1.-smoothstep(.842-fw,.842+fw,p.y))*(1.-round);
    vec3 ruby=vec3(.52,.006,.012)*day*(.30+.08*ribs);
    // Each round lamp is a bowl: darker below, a bright spot above the bulb.
    float bowl=min(a,b);
    ruby=mix(ruby,vec3(.60,.007,.013)*day*(.20+.32*smoothstep(-.6,.9,(a<b?p.y-.878:p.y-.712)*18.)+.30*exp(-bowl*bowl*7.)),round);
    ruby+=vec3(1.,.03,.012)*round*(beam*(.10+.75*exp(-bowl*bowl*3.))+brake*step(b,a)*(.3+2.2*exp(-bowl*bowl*3.)));
    ruby+=vec3(1.,.03,.012)*beam*.07;
    vec3 clear=vec3(.55,.49,.50)*day*(.40+.30*cut.x)+vec3(1.,.98,.93)*s4Lights.z*1.7*(1.-smoothstep(.70,.72,p.x));
    outgoingLight=mix(ruby*ribs,clear,band)*(1.-.45*(1.-smoothstep(0.,.055+aa,ring)))+.10*scene;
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
 for(const sign of [-1,1]){
  const lamp=form(open.head,sign);
  lamp([[-.006,-12],[-.003,3],[.003,3],[.006,-12]],dark);
  lamp([[.003,-4],[.008,-16],[.012,-46],[.030,-58],[1,-60]],lens,2);
  lamp([[0,2],[.007,7],[.022,10],[.05,11],[1,11]],clear);
  bowl(lens,sign,0,F(.632),.622,.066,.064);bowl(lens,sign,1,F(.487),.607,.064,.060);
  const duct=form(open.duct,sign);
  duct([[-.008,-6],[-.004,2],[.002,1],[.008,-9]],black);duct([[.006,-6],[.012,-40],[1,-44]],dark);
  for(let i=0;i<5;i++)bar(black,sign*F(.24),sign*F(i?.70:.66),.212+i*.0185,.0040,-.004,.016);
  form(open.tail,sign,true)([[-.004,-8],[-.002,2],[.002,3],[.005,-8]],dark);
  cover(lens,open.tail,sign);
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

/** Raised parts: mirrors, handles, mouldings, plates, badges, aerial, wipers, exhaust. */
export function passatTrim({lights,parts,mats,body,band,pod,decal,plate,roofEdge,sides,medal,RoundedBoxGeometry,over}){
 const {sz:S,length:L}=body,{F}=ruler(body),paint=mats.paint,{box}=parts;
 const stop=mats.tailstrip,before=stop.onBeforeCompile;
 stop.customProgramCacheKey=()=>'s4-stop';
 stop.onBeforeCompile=(sh,r)=>{
  before.call(stop,sh,r);sh.uniforms.s4Lights=lights;
  sh.fragmentShader='uniform vec3 s4Lights;\n'+sh.fragmentShader.replace('#include <opaque_fragment>','outgoingLight+=vec3(1.7,.036,.011)*smoothstep(.25,1.,s4Lights.x);\n#include <opaque_fragment>');
 };
 passatLamps(parts,mats,body,lights,medal);
 for(const sign of [-1,1]){
  pod(paint,[sign*.970,1.000,-.585],[.104,.064,.082],-sign*.18,sign,.14);
  parts.add(new RoundedBoxGeometry(.168,.090,.010,3,.005),mats.mirror,[sign*.975,.995,-.551],[0,-sign*.18,0]);
  box(mats.black,[sign*.850,.955,-.575],[.13,.045,.08],.018,[0,0,sign*.2]);
  for(const c of [-.010,.945])band(paint,S(c-.072),S(c+.072),.800,.824,.022,sign);
  // Black strips with a bright upper edge on doors and bumpers.
  for(const [a,b,y0,y1,rise] of [[S(-.845),S(.138),.520,.560,.004],[S(.164),S(.925),.526,.566,.004],[F(.305),S(-1.745),.418,.460,.006],[L,S(1.745),.506,.548,-.004]]){
   const [s0,s1,r]=a<b?[a,b,rise]:[b,a,-rise],y=a<b?0:rise;
   band(mats.black,s0,s1,y0+y,y1+y,.013,sign,r);band(mats.frame,s0,s1,y1+y-.011,y1+y-.001,.0155,sign,r);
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
