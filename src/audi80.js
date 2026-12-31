import * as T from 'three';
import {toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js';
import {artwork,detail,sideY,sideZ,deckZ,wallY} from './bodywork.js';
import {finish} from './car-finish.js';
import {enamel} from './car.js';
import {lampKit,optics,rounded,ruler,scoop,seams,shoulderLine,trimKit} from './audi-s4.js';
import {wheelMesh} from './bmw-rims.js';

// Audi 80 B4 saloon: outline, printed panels, lamps, wheels and trim, drawn like the Audi S4.
// Factory size 4.482 x 1.695 x 1.408, wheelbase 2.597 m. The rallycross car is in audi80r.js.
const pi=Math.PI,step=(v,a,b)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t)};
const waist=shoulderLine([[-2.0,.700],[-1.2,.752],[-.4,.784],[.4,.800],[1.2,.818],[2.05,.842]],.012);
export const audi80Body={
 // Ruby red pearl, matched by eye: a deep cherry.
 color:'#5e0714',flake:.45,coat:.07,shine:300,dome:.020,pressed:true,fold:[.352,.196],lip:.06,crown:5,nose:.24,bow:6,flare:.032,crease:0,plate:'AUDI 80',dial:240,badge:'80',
 axles:[-1.2985,1.2985],radius:.309,arch:.340,track:.7235,
 // The nose and the tail bow gently and run round into the wings, the lamps follow them.
 plan:[[0,-2.206],[.25,-2.198],[.42,-2.179],[.57,-2.139],[.685,-2.066],[.757,-1.945],[.799,-1.74],[.824,-1.35],[.8475,-.5],[.8475,.6],[.842,1.2],[.826,1.68],[.797,1.95],[.748,2.10],[.665,2.196],[.53,2.248],[.30,2.277],[0,2.284]],
 front:[[.16,.110],[.21,.052],[.28,.018],[.385,.006],[.53,.006],[.562,.030],[.62,.034],[.70,.046],[.76,.066]],
 side:[[.16,.056],[.235,.030],[.30,.013],[.45,.003],[.57,0],[.70,.004],[.80,.012],[.90,.027],[1.0,.050]],
 rear:[[.16,.105],[.25,.040],[.33,.013],[.40,.006],[.535,.006],[.568,.028],[.80,.040],[.93,.056],[1.02,.080]],
 shoulder:[[-2.206,.766],[-2.185,.765],[-2.15,.748],[-2.05,.764],[-1.85,.808],[-1.5,.858],[-1,.896],[-.7,.908],[-.4,.914],[.3,.926],[1.1,.946],[1.5,.960],[1.9,.970],[2.15,.970],[2.24,.962],[2.284,.948]],
 deck:[[-2.206,.766],[-2.10,.788],[-1.85,.842],[-1.5,.891],[-1.2,.918],[-.9,.936],[-.5,.950],[1.5,.982],[1.9,.996],[2.15,.996],[2.24,.982],[2.284,.948]],
 sill:[[-2.1,.19],[-1.7,.19],[1.7,.19],[2.282,.23]],fillet:.045,lean:.41,cowl:-.62,boot:1.62,
 // The roof is one long arch between the screens, over a short, high boot.
 silhouette:[[-1.03,.918,-.76,.880],[-.70,1.092,-.52,1.040],[-.345,1.278,-.205,1.240],[-.09,1.366,.02,1.332],[.36,1.408,.38,1.368],[.88,1.392,.88,1.354],[1.15,1.334,1.10,1.300],[1.42,1.206,1.34,1.176],[1.65,1.078,1.54,1.058],[1.79,.992,1.69,.976]],
 // The grille stands proud of the nose, two ridges run back from it. The panel with the number plate lies deeper than the lamps.
 relief(x,z,y){
  if(z<-1.95)return .024*(1-step(x,.32,.40))*step(y,.550,.590);
  if(z>2.1)return -.010*(1-step(x,.335,.350))*step(y,.638,.653)*(1-step(y,.834,.849));
  return waist(z,y);
 }
};

/** The openings, each a loop of [distance from the centre line of the nose or tail, height]. */
export function openings(body){
 const {F,R,Z,B}=ruler(body),mirrored=l=>[...l,...l.toReversed().map(([x,y,r])=>[-x,y,r])];
 return {
  // The outer end slants: the lamp reaches further round the corner at its foot than at its top.
  head:rounded([[F(.374),.582],[F(.366),.700],[F(.60),.706],[F(.69),.707],[Z(-1.985),.703],[Z(-1.940),.588],[F(.69),.582]],.010),
  grille:rounded(mirrored([[.318,.742,.024],[.290,.572,.030]]),.012),
  mouth:rounded(mirrored([[.300,.350],[.286,.284]]),.014),
  slot:rounded([[F(.345),.285],[F(.350),.350],[F(.655),.350],[F(.640),.290]],.014),
  tail:rounded([[R(.352),.652],[R(.352),.838],[R(.70),.840],[B(2.02),.834],[B(1.985),.828],[B(1.992),.661],[B(2.03),.651],[R(.70),.649]],.012)
 };
}

export function audi80Wall(body){
 const {length:L,spec}=body,{F,R,Z}=ruler(body),open=openings(body),A=artwork(4096,1024,0,L,...wallY,spec.color);
 const {fill,line,gradient}=A,gap=seams(A),z=l=>l.map(([a,y])=>[Z(a),y]),f=l=>l.map(([x,y])=>[F(x),y]),r=l=>l.map(([x,y])=>[L-R(x),y]);
 A.ctx.fillStyle=gradient(0,.16,0,1.0,[[0,'#00000070'],[.16,'#00000028'],[.34,'#00000000'],[.72,'#ffffff06'],[.86,'#ffffff12'],[1,'#ffffff08']]);
 A.ctx.fillRect(0,.1,L,1);
 // Unpainted plastic: the sills between the wheels, and a thin lip under both bumpers.
 const plastic='#15171a';
 fill([...f([[0,.10],[0,.204],[.50,.204],[.69,.206]]),[Z(-1.90),.208],[Z(-1.62),.208],[Z(-1.62),.10]],plastic,.16);
 fill([[Z(1.62),.10],[Z(1.62),.222],[Z(1.90),.236],...r([[.70,.244],[.40,.248],[0,.248],[0,.10]])],plastic,.16);
 fill(z([[-1.02,.10],[-1.02,.272],[1.02,.272],[1.02,.10]]),plastic,.16);line(z([[-1.02,.274],[1.02,.274]]),'#05070b',.005,.1);
 // Bumper joints: a shade under the lamps, towards both wheel arches.
 gap([...f([[0,.549],[.34,.549],[.69,.549]]),[Z(-1.95),.550],[Z(-1.60),.550]]);
 gap([...r([[0,.556],[.72,.556]]),[Z(2.06),.556],[Z(1.60),.554]]);
 // Four doors and the filler flap.
 gap(z([[-.770,.878],[-.825,.74],[-.850,.56],[-.852,.40],[-.840,.275]]));
 gap(z([[.205,.905],[.206,.5],[.203,.275]]));
 gap(z([[1.075,.930],[1.085,.86],[1.055,.75],[.985,.63],[.930,.50],[.900,.37],[.890,.275]]));
 for(const c of [.075,.945])scoop(A,Z,c,.822+.010*(c>.5));
 // Shade under the rubbing strips, side repeaters, the round badge in front of the door.
 for(const [a,b] of [[-.94,.196],[.214,.915]])line(z([[a,.474],[b,.476]]),'#00000048',.014,.45);
 for(const [e,tint] of [[.004,'#15181b'],[0,'#d98a2a']])fill(rounded([[-1.00-e,.700-e],[-.935+e,.702-e],[-.935+e,.724+e],[-1.00-e,.722+e]],.008).map(([a,y])=>[Z(a),y]),tint,.5);
 const flap=rounded([[1.50,.745],[1.67,.750],[1.67,.880],[1.50,.874]],.03).map(([a,y])=>[Z(a),y]);gap(flap,true,true);
 // The boot lid shuts inside the outer third of the lamps and down to the bumper.
 gap(r([[.640,.982],[.634,.930],[.630,.844]]));gap(r([[.630,.645],[.628,.560]]));
 // Between the lamps lies one black panel with the number plate.
 const panel=r([[0,.648],[.356,.648],[.356,.842],[0,.842]]);
 fill(panel,'#1b1e21',.26);line(r([[0,.842],[.356,.842]]),'#00000060',.008,.3);
 // The lamps, the grille and the intakes are openings: what is behind them is real.
 for(const [name,back] of [['head'],['grille'],['mouth'],['slot'],['tail',true]]){
  const p=open[name].map(([s,y])=>[back?L-s:Math.max(-.02,s),y]);
  A.fill(p,'#07090d',1);line(p,'#07090c',.0024,.12,{close:true});
 }
 return A.textures();
}

export function audi80Deck(body){
 const A=artwork(1024,2048,-1,1,...deckZ,body.spec.color),{fill}=A,gap=seams(A);
 for(const m of [1,-1]){
  const f=l=>l.map(([x,z])=>[m*x,z]);
  gap(f([[.335,-2.185],[.36,-2.135],[.52,-2.09],[.665,-1.98],[.715,-1.80],[.735,-1.5],[.742,-1.1],[.730,-.85]]));
  gap(f([[.640,2.235],[.650,2.16],[.655,2.04],[.652,1.86]]));
 }
 fill([[-.78,-.78],[-.5,-.95],[0,-1.05],[.5,-.95],[.78,-.78],[.78,-.5],[-.78,-.5]],'#0a0b0d',.12);
 gap([[-.652,1.86],[-.4,1.925],[0,1.945],[.4,1.925],[.652,1.86]]);
 return A.textures();
}

// The side glass: the frame as a whole and the panes in it, corners [z, y, radius]. Straight edges and
// tight corners; the rear door ends in a pointed quarter light behind a slim upright.
export const glass={
 frame:[[-.750,.888,.010],[-.100,1.282,.05],[.02,1.318,.05],[.38,1.338,.10],[.90,1.330,.06],[1.045,1.298,.03],[1.425,1.030,.02],[1.420,.976,.014],[1.0,.952,.2],[.4,.930,.2]],
 panes:[[[-.560,.924,.010],[-.560,.978,.010],[-.085,1.262,.04],[.03,1.290,.05],[.158,1.300,.010],[.162,.940,.010]],
  [[.248,.944,.010],[.244,1.306,.010],[.40,1.312,.05],[.880,1.304,.012],[.925,.965,.012]],
  [[.968,.968,.010],[.926,1.300,.008],[1.030,1.276,.02],[1.385,1.026,.014],[1.382,.992,.010]]]
};
export function audi80Side(body){
 const A=artwork(2048,512,...sideZ,...sideY,body.spec.color),{fill,line,gap}=A;
 fill(rounded(glass.frame),'#07090b',.34);
 for(const pane of glass.panes)fill(rounded(pane),'#0a0f12',1);
 fill([[-.715,.898],[-.568,.982],[-.568,.914]],'#0b0d10',.2);
 line(rounded(glass.frame),'#0b0d10',.0100,.2,{close:true});
 gap([[.205,.87],[.205,.925]],false);gap([[1.075,.90],[1.078,.950]],false);
 return A.textures();
}

export function audi80Roof(body,kind,n){
 const A=artwork(1024,512,0,n,0,1,body.spec.color),{fill,line,gap}=A;
 fill([[-.02,-.02],[-.02,.945],[2.32,.915],[2.32,-.02]],'#090b0e',.3);fill([[.08,-.02],[.08,.89],[.15,.91],[2.20,.875],[2.26,.85],[2.26,-.02]],'#0a0f12',1);
 line([[2.5,.93],[4.95,.93]],'#05070b',.012,.1);
 fill([[5.08,-.02],[5.08,.87],[5.18,.91],[8.52,.94],[8.52,-.02]],'#090b0e',.3);fill([[5.16,-.02],[5.16,.83],[5.25,.87],[8.36,.90],[8.44,.87],[8.44,-.02]],'#0a0f12',1);
 for(let i=0;i<14;i++)line([[5.38+i*.215,0],[5.38+i*.215,.80]],'#4a332780',.012,1);
 gap([[8.54,-.02],[8.54,.92]],false);
 return A.textures();
}

/** The badges on one picture: four rings on the left half, "80" and "quattro" on the right. */
export function audi80Emblem(label,model='80'){
 const m=label(1024,512,c=>{
  c.clearRect(0,0,1024,512);
  const rings=(w,col,dy)=>{c.lineWidth=w;c.strokeStyle=col;for(let i=0;i<4;i++){c.beginPath();c.arc(97+i*106,256+dy,72,0,2*pi);c.stroke()}};
  rings(26,'#50575d',4);rings(20,'#e6eaed',0);rings(5,'#ffffff',-3);
  c.textAlign='center';c.textBaseline='middle';
  for(const [d,col] of [[5,'#4e565c'],[0,'#dfe5e8']]){c.fillStyle=col;if(model==='80'){c.save();c.translate(768+d,130+d);c.scale(1.35,.86);c.font='190px Arial';c.fillText(model,0,0);c.restore()}else{c.font='bold 190px Arial';c.fillText(model,768+d,130+d)}c.font='italic bold 104px Arial';c.fillText('quattro',768+d,390+d,390)}
 });
 m.transparent=true;m.side=T.DoubleSide;return m;
}
const picture={rings:[0,.32,.5,.68],eighty:[.62,.54,.88,.96],quattro:[.55,.10,.95,.38]};

// Flat ribbed glass over two square reflectors: the main beam next to the grille, the dipped one outside it,
// and a clear indicator round the corner. The tail lamp is red all over: ribs across it, a bright round
// reflector in the outer part, and a smoked reversing lamp as an upright strip at its inner end.
const headGlass=`
    float soft=max(fwidth(p.x),.0008),turn=smoothstep(.668-soft,.668+soft,p.x),dip=smoothstep(.495-soft,.495+soft,p.x);
    vec2 c=p-vec2(mix(.425,.580,dip),.642),half_=vec2(mix(.062,.080,dip),.057);
    // Upright flutes in the glass, coarser in the main beam; far away they melt into an even grey.
    float pitch=mix(190.,300.,dip),flute=mix(.5,.5+.5*cos(p.x*pitch*3.14),1.-smoothstep(.002,.007,fwidth(p.x)));
    vec2 q=abs(c)/half_;float square=max(q.x,q.y),rim=1.-smoothstep(.90,1.0,square);
    vec3 mirror=vec3(.93,.97,1.)*day,sky=incident(normalize(ray+vec3((flute-.5)*.8,.25,0.)),2.4);
    float bowl=smoothstep(.0,1.,length(c/half_));
    vec3 inside=(mirror*(.10+.30*bowl*smoothstep(.055,-.055,c.y)+.16*flute)+.34*sky)*mix(.30,1.,rim);
    inside=mix(inside,mirror*.75,.55*exp(-dot(c,c)*2600.));
    // Clear glass, level ribs, and an amber bulb that only just shows.
    float level=mix(.5,.5+.5*cos(p.y*900.),1.-smoothstep(.002,.006,fwidth(p.y)));
    vec2 bulb=(p-vec2(.745,.636))*vec2(26.,30.);
    vec3 corner=mix(mirror*(.20+.24*level)+.30*sky,vec3(.80,.36,.10)*day*.55,.45*exp(-dot(bulb,bulb)));
    vec3 all=mix(inside,corner,turn);
    all*=1.-.35*exp(-abs(p.x-.495)*420.)*(1.-turn)-.92*exp(-abs(p.x-.668)*230.);
    outgoingLight=all+vec3(1.,.95,.86)*beam*(1.-turn)*(.10+1.5*exp(-dot(c,c)*520.)*dip+.35*dip*flute);
`;
const look={key:'audi80-road-optics',floor:headGlass,tail:`
    float rim=(k-3.)*.05,fw=max(.0006,max(fwidth(p.y),fwidth(p.x)));
    vec3 eyeward=normalize(geometryViewDir);
    vec2 uv=vec2(p.x*46.,p.y*170.),cell=floor(uv),f=abs(fract(uv)-.5)*2.,blur=fwidth(uv);
    float sharp=1.-smoothstep(.22,.75,max(blur.x,blur.y)),chance=mix(.5,fract(sin(dot(cell,vec2(12.99,78.23)))*43758.5),sharp);
    float groove=mix(.8,(1.-.45*smoothstep(.35,1.,f.y))*(1.-.20*smoothstep(.6,1.,f.x)),sharp);
    float sky=clamp(dot(incident(normalize(ray+vec3(chance-.5,.5-chance,.3)*.8*sharp),2.4),vec3(.35)),0.,1.4);
    float smoked=1.-smoothstep(.082-fw,.082+fw,p.x);
    vec2 a=(p-vec2(.185,.746))*vec2(14.,14.),b=(p-vec2(.370,.746))*vec2(13.,11.);
    float wing=smoothstep(.281-fw,.281+fw,p.x);
    float hot=exp(-dot(a,a)),fog=exp(-dot(b,b));
    vec3 ruby=vec3(.62,.005,.014)*(day*(mix(.09,.20,wing)+.12*chance+.10*hot+.16*wing*fog)+.10*sky)*groove+vec3(.016,0.,.001)*day;
    ruby+=vec3(1.,.022,.012)*groove*(beam*(.08+.50*hot+.20*fog)+brake*(.10+1.9*hot+.5*fog));
    vec3 clear=vec3(.17,.14,.14)*(day*(.12+.14*chance*chance)+.20*sky)*groove+vec3(1.,.98,.93)*s4Lights.z*(.5+1.1*chance)*groove;
    vec3 lamp=mix(ruby,clear,smoked);
    // Seams: reversing lamp to lid lamp, and lid lamp to wing lamp.
    lamp*=1.-.75*exp(-abs(p.x-.082)*500.)-.85*exp(-abs(p.x-.281)*420.);
    lamp=mix(lamp,vec3(.05,.008,.010)*day,1.-smoothstep(.0030,.0055,rim));
    outgoingLight=lamp+.035*scene+.62*scene*pow(1.-abs(dot(normal,eyeward)),3.5);
`};

/** Four interlocked rings on the nose or the tail. */
export function rings(parts,mat,body,y,r,wire,off,rear,tilt=0){
 const n=detail.grid<1?16:36;
 for(let i=0;i<4;i++){const x=(i-1.5)*r*1.48,p=body.surf(rear?body.length-Math.abs(x):Math.abs(x),y,off+(i%2)*wire*.4);parts.add(new T.TorusGeometry(r,wire,detail.grid<1?4:8,n),mat,[x,p[1],p[2]],[tilt,0,0])}
}

/** The black band of a bumper between two outline distances: a flat face with bevelled edges and a square end. */
function band(parts,mat,body,s0,s1,y0,y1,off,sign){
 const m=Math.ceil((s1-s0)/(detail.grid<1?.12:.045)),rows=[[0,-.004],[.03,off*.65],[.10,off],[.62,off],[.68,off*.86],[.94,off*.80],[1,-.004]];
 const line=([v,o])=>Array.from({length:m+3},(_,i)=>{const k=Math.min(m,Math.max(0,i-1)),shut=(i===0&&s0>.01)||(i===m+2&&s1<body.length-.01),p=body.surf(s0+(s1-s0)*k/m,y0+(y1-y0)*v,shut?-.004:o);return [sign*p[0],p[1],p[2]]}),lines=rows.map(line);
 for(let i=1;i<lines.length;i++)parts.strip(mat,lines[i-1],lines[i]);
}

function audi80Lamps(parts,mats,body,lights){
 const {dark,black,chrome,bumper:slat}=mats,open=openings(body),{F}=ruler(body),{form,bar,clear,cover}=lampKit(parts,body);
 mats.fogs??=enamel(0x8f9695,130,0x8a8c8c);
 const grille=form(open.grille,1),mouth=form(open.mouth,1),lens=optics(lights,look);
 mouth([[-.004,-5],[-.002,3],[.003,2],[.008,-9]],black);mouth([[.006,-6],[.012,-40],[1,-44]],dark);
 for(let i=0;i<2;i++)bar(black,-.288,.288,.306+i*.021,.0036,-.010,.016);
 // The grille belongs to the bonnet: a thin chrome frame and black slats, the rings in front of them.
 grille([[-.007,-5],[-.005,6],[-.001,9],[.002,8],[.004,3],[.005,-9]],chrome);
 grille([[.004,-4],[.010,-30],[1,-32]],dark);
 for(let i=0;i<8;i++){const y=.588+i*.0200;bar(slat,-.282-(y-.572)*.16,.282+(y-.572)*.16,y,.0036,-.002,.020)}
 rings(parts,chrome,body,.657,.0430,.0056,.012,false,-.08);
 for(const sign of [-1,1]){
  const lamp=form(open.head,sign),slot=form(open.slot,sign);
  lamp([[-.004,-8],[-.003,1.5],[.001,2],[.004,-12]],dark);
  lamp([[.002,-2],[.005,-10],[1,-12]],lens,2);
  lamp([[0,2],[.007,5],[.022,7],[.05,8],[1,8]],clear);
  slot([[-.004,-5],[-.002,3],[.003,2],[.008,-9]],black);slot([[.006,-6],[.012,-34],[1,-38]],dark);
  // Clear lamps for the fog sit flush in the black band of the bumper.
  if(detail.grid===1)band(parts,dark,body,F(.352),F(.598),.420,.502,.0185,sign);band(parts,mats.fogs,body,F(.360),F(.590),.428,.494,.0215,sign);
  for(let i=0;i<2;i++)bar(black,sign*F(.360),sign*F(.640),.307+i*.021,.0034,-.010,.014);
  form(open.tail,sign,true)([[-.003,-8],[-.0015,1.5],[.001,2],[.003,-8]],dark);
  cover(lens,open.tail,sign,{out:.010,edge:.012,inner:true});
 }
}

/** Ten straight spokes on 15 inches, or five broad `arms`. The gravel tyre of the rallycross car is taller, with open blocks. */
export const spoked=(race,arms=10)=>function*(wheel,side,mats){
 const low=detail.grid<1,R=.2015,n=low?30:60,{alloy,dark,disc,chrome}=mats,H=race?322:309,h=H/309;
 const wall=wheelMesh(),tread=wheelMesh(),flank=[[90,200,150,0],[96,210,40,.12],[106,226,9,.25],[109,250,1,.52],[105,276,3,.78],[94,294,0,1]].map(([x,r,...t])=>[x,r>205?200+(r-200)*(H-200)/109:r,...t]);
 const outer=low?[flank[0],flank[1],flank[3],flank[5]]:flank,turn=[0,side<0?pi:0,0];
 wall.sweep(n,outer,-1);wall.sweep(n,[...outer].reverse().map(([x,...t])=>[-x,...t]),1);
 const k=race?-9:0,half=(low?[[94,294*h],[88,H-6+k],[76,H-2+k],[0,H+k]]:[[94,294*h],[88,H-6+k],[76,H-2+k],[55,H-1+k],[51,H-7+k,180],[47,H-1+k],[4,H+k],[0,H-6+k,200]]);
 tread.sweep(n,[...half,...half.slice(0,-1).reverse().map(([x,...t])=>[-x,...t])].map(([x,r,shade=0])=>[x,r,shade,(x+94)/188]),9);
 wheel.add(wall.geometry(),mats.rubber,null,turn);wheel.add(tread.geometry(),mats.tread,null,turn);
 yield;
 if(race){
  const count=low?18:34;
  for(let i=0;i<count;i++)for(const [x,w,o] of low?[[-.055,.085,0],[.055,.085,.5]]:[[-.076,.040,0],[-.026,.046,.5],[.026,.046,0],[.076,.040,.5]]){
   const a=2*pi*(i+o)/count,r=H/1000-.008;
   wheel.add(new T.BoxGeometry(w,.018,2*pi*r/count*.60),mats.block,[x,r*Math.cos(a),r*Math.sin(a)],[a,0,0]);
  }
 }
 const face=new T.Shape();face.absarc(0,0,R-.010,0,2*pi);
 for(let i=0;i<arms;i++){
  const a=(i+.5)*2*pi/arms,P=(r,t)=>new T.Vector2(r*Math.cos(a+t),r*Math.sin(a+t)),hole=new T.Path();
  if(arms<8){
   // Five broad arms with round windows between them.
   hole.moveTo(...P(.094,-.24));hole.quadraticCurveTo(...P(.082,0),...P(.094,.24));hole.quadraticCurveTo(...P(.100,.35),...P(.114,.37));
   hole.lineTo(...P(.158,.455));hole.quadraticCurveTo(...P(.176,.46),...P(.1775,.34));hole.quadraticCurveTo(...P(.183,0),...P(.1775,-.34));
   hole.quadraticCurveTo(...P(.176,-.46),...P(.158,-.455));hole.lineTo(...P(.114,-.37));hole.quadraticCurveTo(...P(.100,-.35),...P(.094,-.24));face.holes.push(hole);continue;
  }
  hole.moveTo(...P(.076,-.13));hole.quadraticCurveTo(...P(.066,0),...P(.076,.13));
  hole.lineTo(...P(.170,.215));hole.quadraticCurveTo(...P(.182,.205),...P(.1825,.13));
  hole.quadraticCurveTo(...P(.185,0),...P(.1825,-.13));hole.quadraticCurveTo(...P(.182,-.205),...P(.170,-.215));
  hole.lineTo(...P(.076,-.13));face.holes.push(hole);
 }
 yield;
 const g=new T.ExtrudeGeometry(face,{depth:.018,bevelEnabled:true,bevelThickness:arms<8?.010:.006,bevelSize:arms<8?.0075:.0045,bevelSegments:low?1:arms<8?4:2,curveSegments:low?4:7}),p=g.getAttribute('position');
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),out=p.getZ(i)-.018+.088-.012*(1-step(Math.hypot(x,y),.06,.19));
  p.setXYZ(i,side*out,y,side*-x);
 }
 yield;wheel.add(toCreasedNormals(g,.7),alloy);yield;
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
export const audi80Wheel=Object.assign(spoked(false,5),{whole:.306}); // the height of the hub

/** The third brake lamp glows with the others. */
export function brakeStrip(mats,lights){
 const stop=mats.tailstrip,before=stop.onBeforeCompile;
 stop.customProgramCacheKey=()=>'s4-stop';
 stop.onBeforeCompile=(sh,r)=>{
  before.call(stop,sh,r);sh.uniforms.s4Lights=lights;
  sh.fragmentShader='uniform vec3 s4Lights;\n'+sh.fragmentShader.replace('#include <opaque_fragment>','outgoingLight+=vec3(1.7,.036,.011)*smoothstep(.25,1.,s4Lights.x);\n#include <opaque_fragment>');
 };
 return stop;
}

/** Raised parts: lamps, mirrors, handles, bumpers, plates, badges. */
export function*audi80Trim({lights,parts,mats,body,decal,plate,roofEdge,over,sides}){
 const {sz:S,length:L}=body,{black}=mats,{low,frame,moulding,grip,mirror}=trimKit(parts,over,body,roofEdge);
 finish(mats.mirror,'mirror');
 const stop=brakeStrip(mats,lights),grey=mats.bumper=enamel(0x1c1e20,18,0x202020);grey.defines={...grey.defines,NO_SNOW:1};
 yield;audi80Lamps(parts,mats,body,lights);yield;
 for(const sign of [-1,1]){
  // Mirrors, handles and window seals are plain black plastic.
  mirror(mats,black,[.940,.945,-.560],[.108,.074],sign,.40);yield;
  if(!low)for(const pane of glass.panes)frame(black,rounded(pane),.009,.0025,sign);
  yield;frame(black,rounded(glass.frame),.012,.0045,sign);yield;
  for(const c of [.075,.945])grip(black,S(c),.826+.010*(c>.5),sign);
  yield;
  // Slim strips on the doors, and a broad black band round both bumpers.
  for(const [a,b] of [[S(-.945),S(-.858)],[S(-.842),S(.196)],[S(.214),S(.914)]])moulding(black,a,b,.482,.520,.012,sign);
  band(parts,grey,body,0,S(-1.632),.404,.516,.016,sign);band(parts,grey,body,S(1.632),L,.406,.520,.016,sign);
 }
 yield;
 decal(mats.dark,false,0,.460,.55,.126,.019);decal(plate,false,0,.460,.52,.112,.024);
 decal(mats.dark,true,0,.740,.542,.126,.004);decal(plate,true,0,.740,.52,.112,.008);
 decal(mats.emblem,true,-.455,.908,.078,.063,.004,picture.eighty);decal(mats.emblem,true,.455,.906,.150,.052,.004,picture.quattro);
 rings(parts,mats.chrome,body,.910,.0290,.0040,.005,true,.10);
 // The exhaust ends low on the left.
 parts.add(new T.CylinderGeometry(.030,.030,.20,sides(28),1,true),mats.steel,[-.42,.222,2.19],[pi/2,0,0]);
 parts.add(new T.CircleGeometry(.029,sides(20)),mats.floor,[-.42,.222,2.24]);
 // On the roof, away in the driver's view: the aerial. The third brake lamp stands behind the rear window.
 const e=roofEdge(4.9);over.box(black,[0,e.yc+.008,e.zc],[.030,.020,.06],.008);over.rod(mats.dark,[0,e.yc+.014,e.zc+.01],[0,e.yc+.135,e.zc+.20],.0032,5);
 const w=roofEdge(8.20);over.box(stop,[0,w.yc+.004,w.zc],[.26,.012,.014],.004,[.45,0,0]);
}
