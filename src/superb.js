import * as T from 'three';
import {toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js';
import {artwork,deckHeight,detail,sideY,sideZ,deckZ,wallY} from './bodywork.js';
import {finish} from './car-finish.js';
import {enamel} from './car.js';
import {badges} from './cabin-parts.js';
import {bezel,lampKit,optics,rounded,ruler,scoop,seams,shoulderLine,trimKit} from './audi-s4.js';
import {wheelMesh} from './bmw-rims.js';

// Škoda Superb III, plain white for the player and, with `spec.patrol`, in the colours of the Latvian State
// Police. Outline, printed panels with the livery,
// lamps, wheels, trim and the bar on the roof, drawn like the Passat. Factory size 4.869 x 1.864 x 1.469,
// wheelbase 2.841 m. The livery follows press pictures of November 2022; the tail of a marked car is not on
// them, so its stripes are the ones of the front bumper.
const pi=Math.PI,step=(v,a,b)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t)};
const BLUE='#1b4da6',LIME='#c6da12',GREY='#b9bec2';
// The sharp line from the headlamp through the door handles to the tail lamp, and a softer one above the sill.
const waist=shoulderLine([[-2.0,.800],[-1.2,.842],[-.4,.868],[.4,.886],[1.2,.906],[2.3,.935]],.015);
/** The bar on the roof, metres in the car; police-lights.js makes its ends flash. */
export const roofBar={z:.20,y:1.533,x:.40,size:[.36,.060,.27]};
export const superbBody={
 color:'#f2f4f5',flake:0,coat:.07,shine:320,dome:.018,fold:[.40,.26],lip:.05,crown:6,nose:.36,flare:.020,crease:0,plate:'SUPERB',dial:300,badge:'SUPERB',
 axles:[-1.4205,1.4205],radius:.334,arch:.376,track:.792,
 plan:[[0,-2.325],[.35,-2.296],[.58,-2.232],[.72,-2.14],[.812,-1.98],[.872,-1.70],[.905,-1.30],[.924,-.4],[.930,.4],[.928,1.2],[.912,1.8],[.874,2.18],[.80,2.385],[.60,2.495],[.30,2.537],[0,2.544]],
 front:[[.16,.090],[.205,.020],[.24,.004],[.32,.010],[.42,0],[.52,.003],[.62,.014],[.72,.036],[.80,.075]],
 side:[[.16,.060],[.235,.028],[.29,.012],[.36,.016],[.46,.012],[.60,.001],[.72,0],[.82,.004],[.92,.018],[1.0,.036],[1.09,.062]],
 rear:[[.16,.10],[.24,.040],[.33,.010],[.48,0],[.62,.004],[.70,.012],[.745,.034],[.86,.044],[.98,.050],[1.06,.062]],
 shoulder:[[-2.325,.802],[-2.15,.830],[-1.9,.870],[-1.5,.918],[-1,.952],[-.7,.962],[-.4,.970],[.3,.988],[1.1,1.012],[1.5,1.028],[1.9,1.048],[2.25,1.064],[2.42,1.066],[2.544,1.048]],
 deck:[[-2.325,.802],[-2.2,.860],[-1.9,.930],[-1.5,.985],[-1.2,1.012],[-.9,1.032],[-.5,1.04],[1.7,1.08],[2.1,1.102],[2.35,1.108],[2.48,1.096],[2.544,1.048]],
 sill:[[-2.2,.16],[-1.8,.18],[1.8,.18],[2.544,.23]],lean:.52,cowl:-.68,boot:1.86,
 // A coupe-like roof: highest over the front seats, then one long fall into a short boot.
 silhouette:[[-1.10,1.005,-.82,.954],[-.72,1.182,-.54,1.138],[-.36,1.360,-.20,1.318],[-.06,1.430,.08,1.384],[.38,1.466,.40,1.414],[.88,1.450,.86,1.402],[1.28,1.384,1.20,1.342],[1.68,1.262,1.55,1.226],[2.00,1.150,1.86,1.122],[2.16,1.098,2.04,1.072]],
 // The grille stands proud of the bumper; the rear plate sits in a hollow of the tailgate between the lamps.
 relief(x,z,y){
  if(z<-2)return .014*(1-step(x,.37,.43))*step(y,.500,.525);
  if(z>2.3)return -.014*(1-step(x,.30,.345))*step(y,.785,.808)*(1-step(y,.945,.965));
  return waist(z,y);
 }
};

/** The openings, each a loop of [distance from the centre line of the nose or tail, height]. */
function openings(body){
 const {F,R,Z,B}=ruler(body),half=[[0,.207],[F(.52),.213],[F(.72),.226],[Z(-1.965),.262],[Z(-1.94),.350],[Z(-1.96),.362],[F(.76),.352],[F(.62),.330],[F(.40),.326],[0,.326]];
 return {
  head:[[F(.386),.636],[F(.385),.700],[F(.397),.742],[F(.415),.754],[F(.56),.770],[F(.70),.789],[Z(-2.03),.809],[Z(-1.915),.823],[Z(-1.880),.818],[Z(-1.882),.785],[Z(-1.925),.705],[Z(-1.965),.664],[F(.775),.650],[F(.62),.638],[F(.47),.623],[F(.402),.617],[F(.390),.623]],
  grille:[[-.255,.522],[0,.512],[.255,.522],[.290,.546],[.360,.716],[.352,.744],[.20,.757],[0,.765],[-.20,.757],[-.352,.744],[-.360,.716],[-.290,.546]],
  mouth:[...half,...half.slice(1,-1).reverse().map(([s,y])=>[-s,y])],
  tail:[[R(.405),.918],[R(.470),.948],[R(.58),.966],[R(.70),.982],[R(.80),.994],[B(2.33),1.004],[B(2.205),1.008],[B(2.165),1.000],[B(2.158),.975],[B(2.172),.88],[B(2.190),.806],[B(2.215),.790],[B(2.36),.786],[R(.80),.784],[R(.68),.788],[R(.59),.806],[R(.50),.850],[R(.42),.902]]
 };
}

export function superbWall(body){
 const {length:L,spec}=body,{F,R,Z}=ruler(body),open=openings(body),A=artwork(4096,1024,0,L,...wallY,spec.color);
 const {fill,line,gradient}=A,gap=seams(A),z=l=>l.map(([a,y])=>[Z(a),y]),f=l=>l.map(([x,y])=>[F(x),y]),r=l=>l.map(([x,y])=>[L-R(x),y]);
 // The livery: slanted stripes of reflective film, the lime ones always in front. Lettering is a part of its own, or it would be mirrored.
 const band=(tint,...p)=>fill(p,tint,.5);
 if(spec.patrol){
 band(LIME,...z([[-1.52,1.06],[-1.24,1.06],[-1.10,.66],[-1.38,.66]]));
 band(GREY,...z([[-1.20,.86],[-1.12,.86],[-1.05,.68],[-1.13,.68]]));
 band(BLUE,...z([[-.63,.945],[-.40,.945],[-.36,.800],[-.59,.800]]));
 band(BLUE,...z([[-.54,.375],[-.31,.375],[-.26,.10],[-.49,.10]]));
 band(LIME,...z([[.78,1.06],[.98,1.06],[1.20,.10],[1.00,.10]]));
 band(BLUE,...z([[1.02,1.06],[1.25,1.06],[1.47,.10],[1.24,.10]]));
 band(LIME,...[[.42,.660],[.60,.660],[.52,.30],[.34,.30]]);
 band(BLUE,...[[.80,.690],[1.02,.690],[.88,.30],[.66,.30]]);
 band(LIME,[L-.38,.765],[L-.57,.765],[L-.49,.33],[L-.30,.33]);
 band(BLUE,[L-.75,.795],[L-.99,.795],[L-.86,.33],[L-.62,.33]);
 }
 A.ctx.fillStyle=gradient(0,.16,0,1.05,[[0,'#00000078'],[.14,'#00000030'],[.30,'#00000000'],[.72,'#ffffff06'],[.86,'#ffffff12'],[1,'#ffffff08']]);
 A.ctx.fillRect(0,.1,L,1);
 // Black plastic closes the car from below: the sills and a diffuser at the tail, with a bright strip along it.
 const plastic='#15171a';
 fill(z([[-1.04,.10],[-1.04,.212],[1.04,.212],[1.04,.10]]),plastic,.16);
 fill([[Z(1.79),.10],[Z(1.79),.255],[Z(2.12),.300],...r([[.74,.330],[.50,.338],[0,.338],[0,.10]])],plastic,.16);
 line([[Z(2.02),.292],[Z(2.12),.306],...r([[.74,.336],[.50,.344],[0,.344]])],'#c5cacd',.012,.5);
 // Reflectors in the rear bumper.
 fill(r([[.52,.405],[.78,.412],[.78,.442],[.54,.434]]),'#a01018',.45);
 // A crease with shade below along the foot of the doors.
 line(z([[-.98,.335],[-.4,.322],[1.02,.372]]),'#00000038',.020,.5);line(z([[-.98,.352],[-.4,.339],[1.02,.389]]),'#ffffff50',.008,.5);
 // Bumper joints: from the lamps to the wheel arches.
 gap([...f([[.395,.606],[.47,.611],[.62,.627],[.76,.640]]),[Z(-1.975),.655],[Z(-1.90),.668],[Z(-1.795),.668]]);
 gap([...r([[0,.752],[.58,.752],[.70,.764]]),[Z(2.36),.770],[Z(2.16),.774],[Z(1.98),.752],[Z(1.76),.688]]);
 // Doors, sill and filler flap.
 gap(z([[-.860,.945],[-.905,.78],[-.925,.58],[-.915,.38],[-.86,.250]]));
 gap(z([[.205,.980],[.212,.55],[.205,.32],[.15,.250]]));
 gap(z([[1.185,1.008],[1.190,.93],[1.140,.79],[1.055,.66],[.995,.53],[.965,.40],[.955,.250]]));
 gap(z([[-.96,.246],[0,.242],[.96,.248]]),false);
 for(const c of [.055,1.035])scoop(A,Z,c,.898+.016*(c>.5));
 const flap=rounded([[1.62,.800],[1.80,.806],[1.80,.946],[1.62,.940]],.03).map(([a,y])=>[Z(a),y]);gap(flap,true,true);
 // The tailgate goes round the inner part of the lamps and down to the bumper.
 gap(r([[.672,1.055],[.660,.99],[.655,.79],[.645,.765],[.60,.752]]));
 fill(r([[0,.790],[.305,.790],[.330,.812],[.330,.942],[.312,.958],[0,.958]]),'#00000026',.45);
 // The lamps, the grille and the intake are openings: what is behind them is real.
 for(const [name,back] of [['head'],['grille'],['mouth'],['tail',true]]){
  const p=open[name].map(([s,y])=>[back?L-s:Math.max(-.02,s),y]);
  A.fill(p,'#07090d',1,{soft:true});line(p,'#07090c',.0024,.12,{soft:true,close:true});
 }
 return A.textures();
}

export function superbDeck(body){
 const A=artwork(1024,2048,-1,1,...deckZ,body.spec.color),{fill}=A,gap=seams(A);
 for(const m of [1,-1]){
  const f=l=>l.map(([x,z])=>[m*x,z]);
  // The lime stripe climbs over the wing and runs in along the windscreen.
  if(body.spec.patrol)fill(f([[1,-1.55],[1,-1.26],[.70,-1.02],[.30,-.98],[.30,-1.13],[.62,-1.20]]),LIME,.5);
  gap(f([[.40,-2.30],[.435,-2.20],[.60,-2.12],[.72,-2.02],[.790,-1.84],[.822,-1.5],[.832,-1.1],[.818,-.85]]));
  gap(f([[.672,2.50],[.690,2.36],[.705,2.22],[.712,2.08],[.70,2.0]]));
 }
 fill([[-.86,-.83],[-.55,-1.02],[0,-1.13],[.55,-1.02],[.86,-.83],[.86,-.5],[-.86,-.5]],'#0a0b0d',.12);
 return A.textures();
}

// The side glass: the frame as a whole and the three panes in it, corners [z, y, radius].
const glass={
 frame:[[-.808,.958,.014],[-.50,1.115,.13],[-.18,1.292,.15],[.08,1.366,.12],[.42,1.394,.16],[.86,1.380,.22],[1.20,1.318,.16],[1.50,1.205,.10],[1.640,1.118,.045],[1.560,1.052,.05],[1.1,1.018,.2],[.4,.996,.2]],
 panes:[[[-.610,.992,.012],[-.46,1.092,.05],[-.16,1.268,.14],[.065,1.336,.08],[.158,1.352,.014],[.162,1.008,.014]],
  [[.262,1.012,.014],[.258,1.364,.014],[.44,1.371,.09],[.84,1.357,.12],[1.098,1.316,.018],[1.160,1.040,.018]],
  [[1.236,1.046,.018],[1.176,1.292,.018],[1.46,1.190,.09],[1.578,1.116,.030],[1.534,1.070,.03]]]
};
export function superbSide(body){
 const A=artwork(2048,512,...sideZ,...sideY,body.spec.color),{fill,line,gap}=A;
 fill(rounded(glass.frame),'#07090b',.34);
 for(const pane of glass.panes)fill(rounded(pane),'#0a0f12',1);
 fill([[-.76,.966],[-.53,1.086],[-.53,.984]],'#0b0d10',.2);
 line(rounded(glass.frame),'#d3d8dc',.0095,.5,{close:true});
 gap([[.205,.95],[.205,1.000]],false);gap([[1.185,.98],[1.190,1.022]],false);
 return A.textures();
}

export function superbRoof(body,kind,n){
 const A=artwork(1024,512,0,n,0,1,body.spec.color),{fill,line,gap}=A;
 fill([[-.02,-.02],[-.02,.945],[2.12,.905],[2.12,-.02]],'#090b0e',.3);fill([[.08,-.02],[.08,.88],[.15,.90],[1.99,.86],[2.06,.83],[2.06,-.02]],'#0a0f12',1);
 line([[2.4,.93],[5.75,.93]],'#05070b',.012,.1);
 fill([[5.85,-.02],[5.85,.85],[5.98,.89],[8.72,.92],[8.72,-.02]],'#090b0e',.3);fill([[5.94,-.02],[5.94,.79],[6.05,.83],[8.52,.87],[8.62,.84],[8.62,-.02]],'#0a0f12',1);
 for(let i=0;i<14;i++)line([[6.15+i*.165,0],[6.15+i*.165,.78]],'#4a332780',.012,1);
 gap([[8.74,-.02],[8.74,.92]],false);
 return A.textures();
}

/** The badges on one picture: the winged arrow on the left half, "ŠKODA", "SUPERB" and "4x4" on the right. */
export function superbEmblem(label){
 const m=label(1024,512,c=>{
  c.clearRect(0,0,1024,512);
  c.save();c.translate(256,256);c.scale(2.54,2.54);badges.skoda(c);c.restore();
  c.textBaseline='middle';c.textAlign='center';
  for(const [d,col] of [[4,'#565d62'],[0,'#e3e7ea']]){
   c.fillStyle=col;c.font='bold 96px Arial';[...'ŠKODA'].forEach((q,i)=>c.fillText(q,566+i*101+d,84+d));
   c.font='bold 100px Arial';c.fillText('SUPERB',768+d,250+d,440);c.fillText('4x4',768+d,420+d,200);
  }
 });
 m.transparent=true;m.side=T.DoubleSide;return m;
}
const picture={maker:[.505,.72,.995,.95],model:[.52,.40,.98,.62],four:[.64,.07,.86,.29]};

/** Lettering of the livery: POLICIJA, the motto of the police under it, and the frame of the number plate. */
function letters(label){
 const print=label(1024,512,c=>{
  c.clearRect(0,0,1024,512);c.textAlign='center';c.textBaseline='middle';c.fillStyle=c.strokeStyle=BLUE;
  c.font='bold 236px "Montserrat","Arial",sans-serif';c.lineWidth=7;c.lineJoin='round';c.fillText('POLICIJA',512,128,980);c.strokeText('POLICIJA',512,128,980);
  c.font='bold 62px Arial';c.fillText('MŪSU DARBS – JŪSU DROŠĪBA!',512,304,880);
  c.fillStyle='#0c0d0f';c.fillRect(0,360,1024,152);c.fillStyle='#e8ebee';c.font='bold 92px Arial';c.fillText('VALSTS POLICIJA',512,438,860);
 });
 const m=enamel(0xffffff,70,0x222222);if(print.map)m.map=print.map;
 m.transparent=true;m.depthWrite=false;m.side=T.DoubleSide;m.defines={...m.defines,NO_SNOW:1};m.polygonOffset=true;m.polygonOffsetFactor=m.polygonOffsetUnits=-2;
 return m;
}
const word=[0,.505,1,.995],motto=[.06,.34,.94,.475],frameText=[0,.005,1,.29];

// Full LED lamps: a white line of daylight along the lower edge that turns up at the outer end. The tail lens
// is dark crystal with a red guide of light all the way round it, and a clear band for reversing.
const look={key:'superb-optics',floor:bezel([[.66,.716,.050],[.53,.700,.046]],1.6,[1.7,.7],.24)+`
    float foot=.632+.052*smoothstep(.40,.95,p.x)+.02*smoothstep(.9,1.05,p.x);
    float guide=exp(-pow((p.y-foot)*150.,2.))*smoothstep(.40,.43,p.x)*(1.-smoothstep(.98,1.0,p.x));
    guide+=exp(-pow((p.x-.985-.30*(p.y-.70))*120.,2.))*smoothstep(.69,.70,p.y)*(1.-smoothstep(.79,.80,p.y));
    outgoingLight+=vec3(.93,.97,1.)*guide*(.55*day+.55+.9*beam);
`,tail:`
    float rim=(k-3.)*.05,fw=max(.0006,max(fwidth(p.y),fwidth(p.x)));
    vec3 eyeward=normalize(geometryViewDir);
    // Cut glass: slanted prisms, each with a piece of the surroundings of its own.
    vec2 uv=vec2(p.x*60.+p.y*34.,p.y*92.),cell=floor(uv),f=abs(fract(uv)-.5)*2.;
    vec2 blur=fwidth(uv);float sharp=1.-smoothstep(.22,.75,max(blur.x,blur.y));
    float chance=mix(.5,fract(sin(dot(cell,vec2(12.99,78.23)))*43758.5),sharp);
    float groove=mix(.8,(1.-.40*smoothstep(.4,1.,f.y))*(1.-.30*smoothstep(.5,1.,f.x)),sharp);
    float sky=clamp(dot(incident(normalize(ray+vec3(chance-.5,.5-chance,.3)*.8*sharp),2.4),vec3(.35)),0.,1.4);
    float low=.858+.05*smoothstep(.0,.30,.30-p.x),band=smoothstep(low-fw,low+fw,p.y)*(1.-smoothstep(.922-fw,.922+fw,p.y))*smoothstep(.07,.075,p.x)*(1.-smoothstep(.40,.405,p.x));
    float guide=exp(-pow((rim-.0125)*420.,2.));
    vec3 ruby=vec3(.72,.006,.016)*(day*(.12+.16*chance)+.10*sky)*groove+vec3(.018,0.,.001)*day;
    ruby+=vec3(1.,.022,.012)*(guide*(.20*day+1.3*beam+1.5*brake)+groove*(.05*beam+(.35+.9*chance)*brake));
    vec3 clear=vec3(.72,.70,.70)*(day*(.12+.36*chance*chance)+.24*sky)*groove+vec3(1.,.98,.93)*s4Lights.z*(.5+1.1*chance)*groove;
    vec3 lamp=mix(ruby,clear,band)*(1.-.7*exp(-abs(p.x-.262)*900.));
    outgoingLight=lamp+.035*scene+.62*scene*pow(1.-abs(dot(normal,eyeward)),3.5);
`};

function superbLamps(parts,mats,body,lights,medal){
 const {dark,frame,black,chrome}=mats,open=openings(body),lens=optics(lights,look),{F}=ruler(body),{low,clear,at,form,bar,bowl,cover}=lampKit(parts,body);
 const grille=form(open.grille,1);
 grille([[-.016,-5],[-.013,8],[-.004,15],[.005,13],[.010,5],[.011,-9]],frame);
 grille([[.010,-4],[.014,-36],[1,-38]],dark);
 // Upright double slats, black with a bright front edge.
 for(let i=-9;i<=9;i++){
  const s=i*.0345,a=Math.abs(s),y0=a<.245?.530:.530+(a-.245)*2.5,y1=.744-a*.03;
  const post=(o,d,w)=>[y0,(y0+y1)/2,y1].map(y=>{const [x,h,z]=at(s*(1+.10*(y-.64)),y,d*.001);return [x+o*w,h,z]});
  parts.strip(black,post(-1,-1,.0085),post(1,-1,.0085));
  for(const o of [-1,1]){parts.strip(black,post(o,-1,.0085),post(o,-26,.0085));if(!low||o>0)parts.strip(frame,post(o*.55-.24,1.2,.0085),post(o*.55+.24,1.2,.0085))}
 }
 // One wide mouth with a black honeycomb and the slim fog lamps at its ends; a painted lip runs below it.
 const mouth=form(open.mouth,1);
 mouth([[-.006,-5],[-.003,3],[.003,2],[.008,-9]],black);mouth([[.006,-6],[.012,-40],[1,-44]],dark);
 for(let i=0;i<4;i++)bar(black,-F(.70),F(.70),.232+i*.0225,.0036,-.010,.016);
 for(const sign of [-1,1]){
  const lamp=form(open.head,sign);
  lamp([[-.002,-8],[-.001,1.5],[.001,2],[.004,-12]],dark);
  lamp([[.002,-2],[.006,-14],[.010,-42],[.024,-54],[1,-56]],lens,2);
  lamp([[0,2],[.007,6],[.022,9],[.05,10],[1,10]],clear);
  bowl(lens,sign,0,F(.625),.716,.050,.040);bowl(lens,sign,1,F(.510),.700,.046,.038);
  bar(frame,sign*F(.50),sign*F(.755),.292,.012,-.006,.020);bar(mats.floor,sign*F(.485),sign*F(.77),.292,.019,-.009,.010);
  form(open.tail,sign,true)([[-.003,-8],[-.0015,1.5],[.001,2],[.003,-8]],dark);
  cover(lens,open.tail,sign,{out:.012,edge:.020,inner:true});
 }
 // The badge lies on the bonnet, right above the grille, tilted as the metal under it.
 const z=-2.172,lie=Math.atan2(deckHeight(body,0,z+.03)-deckHeight(body,0,z-.03),.06),turn=lie-pi/2,y=deckHeight(body,0,z);
 const off=n=>[0,y+n*Math.cos(lie),z-n*Math.sin(lie)];
 parts.add(new T.CylinderGeometry(.041,.042,.012,low?16:36),dark,off(0),[-lie,0,0]);
 parts.add(new T.TorusGeometry(.0405,.0024,low?5:8,low?20:40),chrome,off(.006),[turn,0,0]);
 parts.add(medal(.0405,low?16:36),mats.emblem,off(.0066),[turn,pi,0,'YXZ']);
 // Two small blue lamps in the lower corners of the grille.
 if(body.spec.patrol)for(const s of [-1,1]){const p=at(s*.262,.565,.004);parts.box(mats.barBlue,p,[.062,.020,.016],.005,[0,-s*.08,0])}
}

/** 235/45 R18 on ten slim spokes in pairs, all leaning one way. */
export function*superbWheel(wheel,side,mats){
 const low=detail.grid<1,R=.2345,n=low?30:60,{alloy,dark,disc,chrome}=mats;
 const wall=wheelMesh(),tread=wheelMesh(),flank=[[98,233,150,0],[105,241,40,.12],[114,251,9,.25],[117,275,1,.52],[113,298,3,.78],[102,319,0,1]];
 const outer=low?[flank[0],flank[1],flank[3],flank[5]]:flank,turn=[0,side<0?pi:0,0];
 wall.sweep(n,outer,-1);wall.sweep(n,[...outer].reverse().map(([x,...t])=>[-x,...t]),1);
 const half=low?[[102,319],[96,328],[83,332],[0,334]]:[[102,319],[96,328],[83,332],[59,333],[55,327,180],[51,333],[4,334],[0,328,200]];
 tread.sweep(n,[...half,...half.slice(0,-1).reverse().map(([x,...t])=>[-x,...t])].map(([x,r,shade=0])=>[x,r,shade,(x+102)/204]),9);
 wheel.add(wall.geometry(),mats.rubber,null,turn);wheel.add(tread.geometry(),mats.tread,null,turn);
 yield;
 const face=new T.Shape();face.absarc(0,0,R-.010,0,2*pi);
 // Windows between the spokes: a narrow one inside a pair, a broad one between two pairs.
 for(let i=0;i<5;i++)for(const [mid,half,from] of [[0,.085,.118],[pi/5,.235,.082]]){
  const a=i*2*pi/5+mid,P=(r,t)=>{const b=a+t*Math.min(1,.45+(r-.08)*5)+(r-.08)*1.9;return new T.Vector2(r*Math.cos(b),r*Math.sin(b))},hole=new T.Path(),m=6;
  hole.moveTo(...P(from,-half));
  for(let k=1;k<=m;k++)hole.lineTo(...P(from,-half+2*half*k/m));
  for(let k=1;k<=m;k++)hole.lineTo(...P(from+(.211-from)*k/m,half));
  for(let k=1;k<=m;k++)hole.lineTo(...P(.211,half-2*half*k/m));
  for(let k=1;k<m;k++)hole.lineTo(...P(.211+(from-.211)*k/m,-half));
  hole.closePath();face.holes.push(hole);
 }
 yield;
 const g=new T.ExtrudeGeometry(face,{depth:.016,bevelEnabled:true,bevelThickness:.005,bevelSize:.0035,bevelSegments:low?1:2,curveSegments:low?4:7}),p=g.getAttribute('position');
 yield;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),out=p.getZ(i)-.016+.094-.010*(1-step(Math.hypot(x,y),.05,.20));
  p.setXYZ(i,side*out,y,side*-x);
 }
 yield;wheel.add(toCreasedNormals(g,.7),alloy);yield;
 const ring=(l,m)=>wheel.add(new T.LatheGeometry(l.map(([r,d])=>new T.Vector2(r,side*d)),n),m,null,[0,0,-pi/2]);
 ring([[R-.017,.094],[R-.022,.06],[R-.03,-.08]],mats.barrel);ring([[R-.004,.090],[R+.003,.104],[R-.003,.111],[R-.012,.106],[R-.018,.088]],alloy);
 yield;
 wheel.add(new T.CylinderGeometry(.170,.170,.012,n),disc,[side*.03,0,0],[0,0,pi/2]);
 wheel.add(new T.CylinderGeometry(R-.018,R-.018,.004,n),dark,[side*.008,0,0],[0,0,pi/2]);
 yield;
 for(let i=0;i<5;i++){
  const a=2*pi*i/5+.3,y=.056*Math.cos(a),z=.056*Math.sin(a);
  wheel.add(new T.CylinderGeometry(.0115,.0115,.004,low?7:12),dark,[side*.0885,y,z],[0,0,pi/2]);
  if(!low)wheel.add(new T.CylinderGeometry(.008,.008,.006,6),chrome,[side*.0885,y,z],[0,0,pi/2]);
 }
 wheel.add(new T.CylinderGeometry(.034,.037,.014,low?14:32),alloy,[side*.088,0,0],[0,0,-side*pi/2]);
 const cap=new T.CircleGeometry(.030,low?12:32),uv=cap.getAttribute('uv');for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)/2);
 wheel.add(cap,mats.emblem,[side*.0956,0,0],[0,side*pi/2,0]);
}
superbWheel.whole=.334; // brings its own tyre: the height of the hub

/** A sheet of lettering that lies on the body: `at(u,v)` gives its points. */
export function film(at,[u0,v0,u1,v1],cols,rows=4){
 const g=new T.PlaneGeometry(1,1,cols,rows),p=g.getAttribute('position'),uv=g.getAttribute('uv');
 for(let i=0;i<p.count;i++){const u=uv.getX(i),v=uv.getY(i);p.setXYZ(i,...at(u,v));uv.setXY(i,u0+(u1-u0)*u,v0+(v1-v0)*v)}
 g.computeVertexNormals();return g;
}

/** Raised parts: mirrors, handles, plates, badges, lettering, exhausts and the bar on the roof. */
export function*superbTrim({lights,parts,mats,body,decal,plate,roofEdge,sides,medal,over,label}){
 const {sz:S,length:L}=body,paint=mats.paint,{low,frame,grip,mirror}=trimKit(parts,over,body,roofEdge),noSnow=m=>{m.defines={...m.defines,NO_SNOW:1};return m};
 finish(mats.mirror,'mirror');
 mats.barBlue=noSnow(enamel(0x123fc4,120,0x8899bb));mats.barRed=noSnow(enamel(0xa8101a,120,0xbb8888));mats.barClear=noSnow(enamel(0x23272c,140,0x8a9096));
 const stop=mats.tailstrip,before=stop.onBeforeCompile;
 stop.customProgramCacheKey=()=>'s4-stop';
 stop.onBeforeCompile=(sh,r)=>{
  before.call(stop,sh,r);sh.uniforms.s4Lights=lights;
  sh.fragmentShader='uniform vec3 s4Lights;\n'+sh.fragmentShader.replace('#include <opaque_fragment>','outgoingLight+=vec3(1.7,.036,.011)*smoothstep(.25,1.,s4Lights.x);\n#include <opaque_fragment>');
 };
 yield;superbLamps(parts,mats,body,lights,medal);yield;
 const patrol=body.spec.patrol,print=patrol&&letters(label);
 for(const sign of [-1,1]){
  mirror(mats,paint,[1.045,1.030,-.600],[.112,.072],sign);
  yield;frame(mats.chrome,rounded(glass.frame),.012,.0045,sign);yield;
  if(!low)for(const pane of glass.panes)frame(mats.black,rounded(pane),.011,.0025,sign);
  yield;
  for(const c of [.055,1.035])grip(paint,S(c),.902+.016*(c>.5),sign);
  // It reads towards the nose on the right side and towards the tail on the left one.
  const flank=(z0,z1,y0,y1)=>(u,v)=>{const p=body.surf(S(sign>0?z1+(z0-z1)*u:z0+(z1-z0)*u),y0+(y1-y0)*v,.003);return [sign*p[0],p[1],p[2]]};
  if(patrol)parts.add(film(flank(-.60,.76,.500,.775),word,low?10:30),print);
  if(patrol&&!low)parts.add(film(flank(-.36,.52,.420,.486),motto,20,2),print);
  yield;
  // Flat exhaust trims at both ends of the diffuser.
  const pipe=[sign*.50,.262,2.440];
  parts.box(mats.chrome,pipe,[.150,.052,.10],.016,[0,sign*.12,0]);parts.box(mats.floor,[pipe[0]-sign*.004,pipe[1],pipe[2]+.012],[.128,.034,.10],.012,[0,sign*.12,0]);
 }
 yield;
 // Across the bonnet, to be read from the front.
 if(patrol)parts.add(film((u,v)=>{const x=.50-u,z=-1.78+.21*v;return [x,deckHeight(body,x,z)+.004,z]},word,low?10:24),print);
 decal(mats.dark,false,0,.432,.56,.150,.008);decal(plate,false,0,.444,.52,.112,.016);if(patrol)decal(print,false,0,.373,.50,.026,.014,frameText);
 decal(mats.dark,true,0,.875,.542,.128,.006);decal(plate,true,0,.875,.52,.112,.010);
 decal(mats.emblem,true,0,1.000,.46,.042,.004,picture.maker);decal(mats.emblem,true,-.500,.775,.15,.030,.004,picture.model);decal(mats.emblem,true,.530,.775,.07,.028,.004,picture.four);
 if(patrol)decal(print,true,0,.620,.62,.112,.004,word);
 // On the roof, away in the driver's view: the bar with its feet, and the aerial. The high brake lamp stands behind the rear window.
 if(patrol){
 const {z,y,x,size:[w,h,d]}=roofBar;
 for(const s of [-1,1]){
  over.box(mats.black,[s*.47,y-.062,z],[.09,.070,.10],.012);
  over.box(s<0?mats.barRed:mats.barBlue,[s*x,y,z],[w,h,d],.020);
 }
 over.box(mats.black,[0,y-.034,z],[1.12,.016,d*.92],.006);over.box(mats.barClear,[0,y,z],[2*x-w+.02,h*.94,d*.96],.012);
 }
 const e=roofEdge(5.75);over.box(mats.black,[0,e.yc+.012,e.zc],[.030,.040,.11],.012);
 const q=roofEdge(8.45);over.box(stop,[0,q.yc+.004,q.zc],[.30,.012,.014],.004,[.45,0,0]);
}
