// VW Golf Mk3 1.9 TDI, five doors, turquoise green: black plastic arches and strips, clear twin headlamps,
// five-spoke wheels, a sunroof and a small roof spoiler. It drives like the green one of golf3.js but shares no
// panel with it: here the glass and the rear pillar run into the tail without a ledge. Original geometry on the
// body tools of bodywork.js. Factory size 4.020 x 1.695 x 1.425, wheelbase 2.475 m.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {assembly,buildDash,contactShadow,enamel,lacquer,plain,plate} from './car.js';
import {artwork,coachwork,deckGeometry,deckZ,detail,roofGrid,shell,sideY,sideZ,wallGeometry,wallY} from './bodywork.js';
import {bounds,loft} from './golf3.js';
import {wheelMesh} from './bmw-rims.js';
import {rubberMap} from './bmw-tyres.js';
import {finish} from './car-finish.js';

const pi=Math.PI,RADIUS=.289,TRACK=.732,AXLES=[-1.2375,1.2375];
// The body is drawn this much lower than it stands. `radius` below is the height of the arches in the drawing.
const LIFT=.018;
const base={
 shine:240,crease:.772,crown:4,nose:.10,dome:.010,fold:[.38,.20],flare:.012,fillet:.055,drive:'front',revs:6000,dial:220,
 hatch:{height:.10,side:.35,rear:.55},
 axles:AXLES,radius:.283,arch:.338,track:TRACK,
 plan:[[0,-2.045],[.35,-2.034],[.60,-1.998],[.72,-1.935],[.785,-1.82],[.815,-1.55],[.836,-1],[.8475,-.2],[.847,.6],[.84,1.25],[.825,1.62],[.79,1.83],[.72,1.925],[.5,1.961],[.25,1.9735],[.08,1.975],[0,1.975]],
 front:[[.12,.045],[.17,.006],[.25,0],[.47,0],[.50,.006],[.522,.05],[.6,.058],[.70,.085]],
 side:[[.12,.03],[.19,.012],[.25,.014],[.4,.007],[.56,0],[.67,.004],[.75,.012],[.772,.002],[.793,.009],[.85,.02],[.92,.038]],
 quarter:[[.12,.03],[.19,.012],[.25,.014],[.4,.007],[.56,0],[.67,.004],[.78,.011],[.85,.020],[.92,.038]],
 rear:[[.14,.06],[.20,.022],[.27,.006],[.36,0],[.525,.002],[.552,.046],[.70,.052],[.91,.078]],
 shoulder:[[-2.045,.70],[-1.9,.727],[-1.5,.79],[-1,.85],[-.6,.878],[.3,.892],[1.2,.902],[1.8,.906],[1.975,.904]],
 deck:[[-2.045,.70],[-1.95,.735],[-1.6,.822],[-1.2,.895],[-.9,.935],[-.5,.955],[1.6,.915],[1.975,.905]],
 sill:[[-2.0,.135],[-1.6,.16],[1.6,.16],[1.975,.19]],lean:.43,cowl:-.62,boot:1.80,
 silhouette:[[-1.02,.918,-.80,.875],[-.70,1.142,-.54,1.095],[-.38,1.338,-.25,1.298],[-.17,1.375,-.04,1.335],[.35,1.398,.36,1.355],[.95,1.39,.95,1.348],[1.36,1.372,1.33,1.33],[1.47,1.327,1.435,1.287],[1.672,1.118,1.62,1.095],[1.866,.908,1.79,.906]]
};

/** Polygon with every corner rounded to about radius r, or one radius per corner. */
function rounded(points,r,steps=6){
 return points.flatMap((p,i)=>{
  const n=points.length,to=q=>{const x=q[0]-p[0],y=q[1]-p[1],l=Math.hypot(x,y)||1,k=Math.min(r[i]??r,l*.48)/l;return [p[0]+x*k,p[1]+y*k]};
  const a=to(points[(i+n-1)%n]),b=to(points[(i+1)%n]);
  return Array.from({length:steps+1},(_,j)=>{const t=j/steps,u=1-t;return [u*u*a[0]+2*u*t*p[0]+t*t*b[0],u*u*a[1]+2*u*t*p[1]+t*t*b[1]]});
 });
}
/** Smoothly shaded surface through rows of points. */
function skin(rows){
 const n=rows[0].length,index=[],g=new T.BufferGeometry();
 for(let i=1;i<rows.length;i++)for(let j=1;j<n;j++){const a=(i-1)*n+j-1,b=a+1,c=a+n,d=c+1;index.push(a,c,b,b,c,d)}
 g.setAttribute('position',new T.Float32BufferAttribute(rows.flat(2),3));
 g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(rows.length*n*2),2));
 g.setIndex(index);g.computeVertexNormals();return g;
}

// Lamps in surface coordinates: distance from the centre line along the outline, height.
const head=[[.352,.612],[.366,.652],[.405,.676],[.48,.685],[.62,.688],[.74,.686],[.792,.676],[.802,.63],[.794,.575],[.765,.556],[.66,.550],[.5,.549],[.405,.555],[.364,.577]];
const blink=rounded([[.665,.326],[.665,.401],[.792,.401],[.786,.328]],.014,3),fog=rounded([[.403,.326],[.403,.401],[.655,.401],[.655,.326]],.014,3);
const tail=rounded([[.488,.640],[.503,.765],[.522,.886],[.80,.889],[.905,.872],[.940,.765],[.945,.642],[.80,.638]],[.016,.2,.062,.05,.085,.09,.018,.2],3);
const LAMPS=[[head,0,false],[blink,1,false],[fog,3,false],[tail,2,true]];
const PLATE={hw:.335,y0:.628,y1:.790}; // the pressed recess in the tailgate

function wallArt(body){
 const {length:L,sz,spec}=body,A=artwork(4096,1024,0,L,...wallY,spec.color);
 const {fill,line,sketch,disc,gap,gradient,clip}=A,Z=l=>l.map(([z,y])=>[sz(z),y]),R=l=>l.map(([x,y])=>[L-x,y]);
 // Baked shade below the waist crease and at the sills.
 A.ctx.fillStyle=gradient(0,.16,0,1,[[0,'#00000070'],[.13,'#00000024'],[.3,'#00000000'],[.7,'#ffffff08'],[.725,'#00000020'],[.8,'#00000000'],[1,'#ffffff10']]);
 A.ctx.fillRect(0,.1,L,1);
 // The slim slatted grille.
 fill([[-.03,.566],[-.03,.660],[.36,.656],[.350,.61],[.366,.566]],'#07080a',.08);
 gap([[0,.672],[.33,.670],[.37,.684],[.43,.697],[.62,.701],[.80,.690],[.86,.697]]);
 // Bumper: a wide inlet between two side ducts, above them the lamp units.
 const inlet=rounded([[-.05,.185],[-.05,.262],[.42,.262],[.40,.19]],.022),duct=rounded([[.49,.20],[.465,.268],[.75,.262],[.74,.205]],.022);
 for(const p of [inlet,duct]){fill(p,'#08090a',.08);clip(p,false,()=>{for(let i=0;i<4;i++)line([[0,.198+i*.019],[.8,.198+i*.019]],'#26292c',.005,.2)})}
 fill(rounded([[.393,.316],[.393,.411],[.803,.411],[.795,.320]],.018),'#0a0b0c',.2);
 // Doors.
 gap(Z([[-.80,.87],[-.865,.76],[-.87,.45],[-.86,.27],[-.80,.205]]));
 gap(Z([[.24,.89],[.24,.55],[.235,.28],[.2,.205]]));
 gap(Z([[1.21,.90],[1.21,.84],[1.13,.74],[.98,.66],[.87,.5],[.845,.3],[.79,.205]]));
 gap(Z([[-.82,.205],[0,.203],[.80,.205]]),false);
 for(const z of [.13,1.04])disc(sz(z),.782,.055,'#00000048',.5,{ry:.028});
 // The tailgate opens straight down beside the lamps to the bumper.
 gap([[L,.549],[L-.44,.549],[L-.472,.553],[L-.476,.58],[L-.474,.64],[L-.494,.765],[L-.525,.892],[L-.535,.91]],false);
 // Opening for the pressed number plate recess, which is a panel of its own.
 fill(rounded([[L-PLATE.hw+.006,PLATE.y0+.006],[L-PLATE.hw+.006,PLATE.y1-.006],[L+.1,PLATE.y1-.006],[L+.1,PLATE.y0+.006]],.02),spec.color,1);
 line([[L,.549],[L-.5,.549],[L-.9,.551],[sz(1.55),.555]],'#06100d',.008,.1,{soft:true});
 // A pressed step runs round the rear bumper, dark plastic closes it below.
 line([[L,.385],[L-.6,.385],[L-.88,.388],[sz(1.6),.392]],'#00000060',.009,.25,{soft:true});
 line([[L,.374],[L-.6,.374],[L-.88,.377],[sz(1.6),.381]],'#ffffff30',.008,.5,{soft:true});
 fill([[sz(1.45),.1],[sz(1.45),.25],[L-.8,.262],[L+.05,.265],[L+.05,.1]],'#1b1e20',.16);
 for(const [loop,,rear] of LAMPS){const p=rear?R(loop):loop;fill(p,'#07090d',.2,{soft:true});line(p,'#06080a',.007,.12,{soft:true,close:true})}
 return A.textures();
}
function deckArt(body){
 const A=artwork(1024,2048,-1,1,...deckZ,body.spec.color),{gap,line,fill,rect}=A;
 for(const f of [l=>l,l=>l.map(([x,z])=>[-x,z])]){
  gap(f([[.70,-1.86],[.735,-1.5],[.75,-1.2],[.755,-.9]]));
  line(f([[.33,-1.93],[.42,-1.5],[.52,-1.02]]),'#ffffff14',.018,.6,{soft:true});line(f([[.355,-1.93],[.445,-1.5],[.545,-1.02]]),'#0000000d',.018,.5,{soft:true});
 }
 fill([[-.84,-.86],[-.6,-1.0],[-.3,-1.06],[0,-1.08],[.3,-1.06],[.6,-1.0],[.84,-.86],[.8,-.5],[-.8,-.5]],'#0c0d10',.12);
 for(let i=-12;i<13;i++)line([[i*.045,-1.0+Math.abs(i)*.005],[i*.045,-.95+Math.abs(i)*.005]],'#1f2225',.010,.2);
 rect(-1,1.6,1,1.81,'#0b0d10',.2);
 return A.textures();
}
function sideArt(body){
 const A=artwork(2048,512,...sideZ,...sideY,body.spec.color),{fill,line,gap}=A;
 // Black seals, centre pillar and mirror corner in thin painted frames, a scraper along the waist; behind them the
 // broad pillar of every Golf.
 const black='#08090b',front=rounded([[-.66,.915],[-.52,1.035],[-.23,1.258],[-.05,1.298],[.172,1.308],[.172,.915]],.03);
 const rear=rounded([[.308,.915],[.308,1.314],[.8,1.308],[.97,1.290],[1.04,1.237],[1.17,.99],[1.175,.935],[1.14,.915]],.03);
 fill([[.16,.905],[.32,.905],[.32,1.325],[.16,1.322]],black,.09);
 for(const p of [front,rear]){line(p,black,.036,.09,{close:true});fill(p,'#0a0f12',1);line(p,black,.012,.09,{close:true})}
 fill([[-.70,.90],[-.70,.915],[-.52,1.055],[-.505,.90]],black,.11);
 fill([[.795,.91],[.821,.91],[.821,1.314],[.795,1.314]],black,.09);
 line([[-.71,.902],[.25,.904],[1.17,.912]],black,.018,.09);line([[-.71,.911],[.25,.913],[1.17,.921]],'#30353a',.003,.3);
 gap([[.24,.87],[.24,1.345]],false);
 gap([[1.20,.87],[1.215,.97],[1.10,1.23],[1.0,1.34]]);
 line([[-.25,1.312],[-.03,1.342],[.36,1.36],[.95,1.353],[1.4,1.312]],'#15181a',.007,.12,{soft:true});
 return A.textures();
}
function roofArt(body,n){
 const A=artwork(1024,512,0,n,0,1,body.spec.color),{fill,line,gap}=A;
 fill([[-.02,-.02],[-.02,.995],[2.0,.975],[2.0,-.02]],'#08090b',.2);
 fill([[.08,-.02],[.08,.92],[.15,.94],[1.88,.92],[1.95,.89],[1.95,-.02]],'#0a0f12',1);
 // The rear screen has round corners in a painted frame.
 const pane=(q0,q1,w0,w1,k)=>rounded([[q0*.2,-.3],[q0*.2,w0],[q1*.2,w1],[q1*.2,-.3]],k).map(([q,w])=>[q/.2,w]);
 fill(pane(7.0,8.93,.90,.895,.06),'#08090b',.2);fill(pane(7.09,8.84,.865,.865,.05),'#0a0f12',1);
 for(let i=0;i<13;i++)line([[7.3+i*.112,-.02],[7.3+i*.112,.78]],'#4a332780',.010,1);
 line([[6.72,.97],[7.6,.975],[9,.965]],'#06100d',.010,.1);gap([[6.62,-.02],[6.72,.97]],false);
 // Smoked glass sunroof and the drip mouldings.
 const roof=rounded([[2.78*.2,-.3],[2.78*.2,.60],[4.15*.2,.62],[4.15*.2,-.3]],.05).map(([q,w])=>[q/.2,w]);
 fill(roof,'#12161a',.5);line(roof,'#050607',.05,.1,{close:true});
 line([[2.1,.9],[4,.93],[6.5,.92]],'#08080c',.012,.12);
 return A.textures();
}

/** All lamps share one material. `optic` is the place on the lens in metres from its middle, and which lamp it is.
 * The lens is a thin skin; `behind` finds what lies some centimetres deeper along the line of sight. Unlike the one in
 * touring-lamps.js it follows the smooth normal: on clear glass the facets would show as dents in the round reflectors. */
function optics(lights){
 const m=finish(new T.MeshPhongMaterial({side:T.DoubleSide,shininess:112}),'alloy'),before=m.onBeforeCompile;
 const half=loop=>`vec2(${bounds(loop).slice(2).map(v=>v.toFixed(4))})`;
 m.defines={NO_SNOW:1};m.name='Golf 3 clear lamps';m.customProgramCacheKey=()=>'golf3-clear-optics';
 m.onBeforeCompile=(sh,r)=>{
  before.call(m,sh,r);sh.uniforms.golfLights=lights;
  sh.vertexShader='attribute vec3 optic;varying vec3 lens;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlens=optic;');
  sh.fragmentShader='varying vec3 lens;uniform vec3 golfLights;\n'+sh.fragmentShader.replace('void main() {',`
  vec2 behind(vec2 p,float depth,vec3 n){
   vec3 X=-dFdx(vViewPosition),Y=-dFdy(vViewPosition),v=normalize(vViewPosition);
   vec3 o=(n-v/max(.34,dot(n,v)))*depth,a=cross(Y,n),b=cross(n,X);float d=dot(X,a);
   return abs(d)<1e-12?vec2(0.):dFdx(p)*(dot(a,o)/d)+dFdy(p)*(dot(b,o)/d);
  }
  // Ribs of the given pitch, gone before they are finer than a pixel.
  float ribs(float v,float pitch){return cos(v*6.2832/pitch)*(1.-smoothstep(.15,.5,fwidth(v)/pitch));}
  // A concave mirror shows the bright sky in its lower half and the dark road in the upper one.
  float bowl(vec2 u){
   float d=length(u);
   return (mix(.13,1.,smoothstep(.62,-.62,u.y))*mix(.38,1.,smoothstep(.14,.36,d))+.5*exp(-d*d*60.)+.35*exp(-abs(d-.96)*26.))*(1.-smoothstep(.97,1.05,d));
  }
  // A round reflector \`at\` in the housing behind clear glass: polished bowl, bulb with a bright cap, chrome ring in front.
  vec3 reflector(vec3 c,vec2 p,vec2 at,float R,float on,float day,vec3 ray,vec3 n){
   vec2 ring=(p+behind(p,.022,n)-at)/R,q=(p+behind(p,.052,n)-at)/(R*.93);
   float e=length(ring),d=length(q),aa=fwidth(e)*1.2+.01,open=1.-smoothstep(1.-aa,1.+aa,e);
   // The far side of the bowl is seen through the ring, so it is shaded where the ring covers it.
   vec3 inside=vec3(.86,.93,1.)*day*(.05+.95*bowl(q*.97))+.10*incident(vec3(ray.x+q.x,-q.y,ray.z),2.);
   float bulb=1.-smoothstep(.17,.22,length(q-vec2(0.,.02))),cap=1.-smoothstep(.10,.14,length(q-vec2(-.02,.05)));
   inside=mix(inside,vec3(.10,.11,.12)*day,bulb*.9)+vec3(.80,.84,.86)*day*cap*.8;
   inside+=vec3(1.,.94,.80)*on*(.55+3.*exp(-d*d*2.8));
   float edge=smoothstep(1.02-aa,1.02,e)*(1.-smoothstep(1.11,1.11+aa,e));
   return mix(mix(c,inside,open),vec3(.80,.86,.90)*day*(.30+.75*smoothstep(-.9,.9,ring.y/max(e,.01))),edge*.85);
  }
  void main() {`).replace('#include <opaque_fragment>',`{
   vec2 p=lens.xy;float k=lens.z;vec3 n=normal;
   float beam=smoothstep(.13,.96,golfLights.y),brake=smoothstep(.35,1.,golfLights.x),day=clamp(irradiance.g*.6,.025,1.);
   vec3 ray=inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix),scene=incident(ray,2.6);
   float sky=smoothstep(-.25,.35,ray.y),skim=pow(1.-clamp(dot(geometryViewDir,normal),0.,1.),4.);
   if(k<.5){
    // Two round reflectors behind clear glass, the smaller for the high beam, in a housing of grey plastic that is open below.
    vec2 q=p/${half(head)},deep=p+behind(p,.045,n);
    float rim=max(abs(q.x),abs(q.y));
    vec3 c=vec3(.66,.72,.76)*day*mix(.62,.20,smoothstep(-.045,.05,deep.y));
    c*=1.-.45*smoothstep(.10,.13,deep.x)*(1.-smoothstep(.13,.16,deep.x));
    c=reflector(c,p,vec2(-.126,-.001),.055,beam*.35,day,ray,n);c=reflector(c,p,vec2(.034,-.001),.0635,beam,day,ray,n);
    outgoingLight=c*(1.-.45*smoothstep(.82,1.,rim))+scene*(.07+.45*skim);
   }else if(k<1.5||k>2.5&&k<3.5){
    vec2 h=k<2.?${half(blink)}:${half(fog)},deep=p+behind(p,.03,n);float rim=max(abs(p.x)/h.x,abs(p.y)/h.y);
    vec3 tint=k<2.?vec3(.95,.31,.02):vec3(.72,.78,.82);
    outgoingLight=tint*day*(.20+.62*bowl(deep/(h*vec2(.94,1.12))))*(.90+.10*ribs(p.x,.0085))*(1.-.5*smoothstep(.82,1.,rim))+tint*beam*(k<2.?.10:.30)+scene*(.06+.3*skim);
   }else if(k>3.5){
    outgoingLight=vec3(.34,.006,.010)*day*(.75+.25*ribs(p.x,.0125))+vec3(1.,.03,.01)*brake*1.7+scene*(.05+.3*skim);
   }else{
    // Amber on top, then the reversing strip with pale ribs behind a red tint, ruby below with the brake lamp inside and
    // the tail lamp outside, each in a chamber of its own.
    vec2 deep=p+behind(p,.040,n),q=p/${half(tail)};
    float aa=max(.0008,fwidth(p.y)),top=.0605,mid=.0035,rim=max(abs(q.x),abs(q.y)),side=p.x+.052;
    float amber=smoothstep(top-aa,top+aa,p.y),pale=smoothstep(mid-aa,mid+aa,p.y)*(1.-amber);
    float seam=max(1.-smoothstep(.0012,.0034+aa,abs(p.y-top)),1.-smoothstep(.001,.003+aa,abs(p.y-mid)));
    seam=max(seam,.6*(1.-smoothstep(.001,.003+fwidth(p.x),abs(side)))*step(p.y,mid));
    float cut=1.+.12*ribs(p.y,.0085)+.06*ribs(p.x,.012);
    vec2 stop=(deep-vec2(-.138,-.060))/vec2(.082,.066),low=(deep-vec2(.045,-.060))/vec2(.092,.066),turn=(deep-vec2(-.03,.092))/vec2(.17,.040);
    vec3 ruby=vec3(.62,.006,.011)*day*(.26+.34*max(bowl(stop),bowl(low))+.12*sky);
    ruby+=vec3(1.,.016,.006)*(beam*(.10+.50*exp(-dot(low,low)*1.4))+brake*(.16+1.5*exp(-dot(stop,stop)*1.5)));
    vec3 strip=mix(vec3(.46,.030,.040),vec3(.84,.56,.55),smoothstep(-.1,.5,ribs(p.y,.0105)))*day*(.42+.42*sky)+vec3(1.,.90,.80)*golfLights.z*1.4*exp(-dot(vec2(deep.x*5.,0.),vec2(deep.x*5.,0.)));
    vec3 c=mix(mix(ruby,strip,pale),vec3(.94,.27,.012)*day*(.32+.36*bowl(turn)+.12*sky),amber);
    outgoingLight=c*mix(cut,1.,pale)*(1.-.72*seam)*(1.-.5*smoothstep(.90,1.,rim))+scene*(.045+.35*skim);
   }
   outgoingLight=rollOff(outgoingLight);
  }
  #include <opaque_fragment>`);
 };
 return m;
}

/** 195/50 R15. Millimetres: across, radius, shade, place on the picture. */
function tyre(low){
 const n=low?26:52,wall=wheelMesh(),tread=wheelMesh();
 const side=[[80,193,150,0],[90,201,34,.12],[95,212,9,.25],[97,238,1,.52],[94,262,3,.78],[85,277,0,1]];
 wall.sweep(n,low?[side[0],side[1],side[3],side[5]]:side,-1);
 wall.sweep(n,[side[5],side[3],side[1],side[0]].map(([x,...t])=>[-x,...t]),1);
 const half=low?[[85,277],[78,284.5],[67,288],[0,289]]:[[85,277],[78,284.5],[67,288],[47,288.5],[43,282,180],[39,288.5],[4,289],[0,283,200]];
 const crown=[...half,...half.slice(0,-1).reverse().map(([x,...t])=>[-x,...t])];
 tread.sweep(n,crown.map(([x,r,ao])=>[x,r,ao,(x+85)/170]),9);
 return [wall.geometry(),tread.geometry()];
}
/** The rim with five broad spokes that widen towards it, right-hand side: [alloy, dark parts]. Cap and bolts stand no
 * higher than the disc which cast-wheels.js lays over the spokes at speed. */
function rim(low,sides){
 const R=.200,X=-.014,alloy=[],n=low?48:56,lathe=(p,k=n)=>new T.LatheGeometry(p.map(([r,x])=>new T.Vector2(r,x)),k).rotateZ(-pi/2);
 alloy.push(lathe([[R-.017,.086+X],[R-.014,.104+X],[R-.007,.111+X],[R-.001,.108+X],[R+.002,.100+X],[R-.004,.088+X]]));
 const L=low?4:12,W=low?4:10;
 for(let i=0;i<5;i++){
  const a=2*pi*i/5,rows=[];
  for(let k=0;k<=L;k++){
   const t=k/L,q=.045+(R-.056)*t,w=.0215+.012*(1-t)**3+.017*t**3.2,x=.094+X-.006*Math.sin(pi*t)+.003*t*t;
   rows.push(Array.from({length:W+1},(_,j)=>{const v=j/W*2-1,b=a+v*w/q;return [x-.026*Math.abs(v)**3.2,q*Math.cos(b),q*Math.sin(b)]}));
  }
  alloy.push(skin(rows));
 }
 alloy.push(lathe([[.078,.069+X],[.068,.095+X],[0,.095+X]],sides(40)));
 const barrel=lathe([[R-.016,.088+X],[R-.022,.06+X],[R-.028,-.09]]),dark=[barrel,new T.CylinderGeometry(R-.02,R-.02,.004,n).rotateZ(pi/2).translate(-.030,0,0),
  new T.CylinderGeometry(.034,.036,.010,sides(32)).rotateZ(-pi/2).translate(.092+X,0,0)];
 if(!low)for(let i=0;i<5;i++){const a=2*pi*(i+.5)/5;dark.push(new T.CylinderGeometry(.0085,.0085,.006,8).rotateZ(pi/2).translate(.094+X,.055*Math.cos(a),.055*Math.sin(a)))}
 return [alloy,dark];
}

// Printed panels are the same for all light models in one colour.
const shared=new Map();

/** Everything cars.js needs to finish the car. `tucked` hides the part of a steered tyre that would cut the wing,
 * `emblem` is the badge picture: roundel on its left half, the name on the right. */
export function buildTurquoise({remote,color,number,tucked,emblem,medal}){
 const low=detail.grid<1,sides=n=>low?Math.max(6,Math.round(n*.3)):n;
 const spec={...base,color:'#'+new T.Color(color).getHexString()},body=shell(spec),{surf,sz:S,length:L}=body;
 const group=new T.Group(),chassis=new T.Group(),outside=new T.Group(),cabin=new T.Group();
 group.name='VW Golf 3 turquoise';group.add(chassis);chassis.add(outside,cabin);outside.position.y=cabin.position.y=LIFT;
 const lights={value:new T.Vector3(.25,0,0)},noSnow=m=>{m.defines={...m.defines,NO_SNOW:1};return m};
 const art=(name,draw)=>{
  if(!remote)return draw();
  const key=spec.color+name+detail.art;
  if(!shared.has(key)){const maps=draw();for(const m of maps)m.userData.shared=true;shared.set(key,maps)}
  return shared.get(key);
 };
 const add=(geometry,material,parent=outside,hull=true)=>{const mesh=new T.Mesh(geometry,material);mesh.userData.hull=hull;parent.add(mesh);return mesh};
 const opaque=(maps,arches)=>coachwork(maps,{shine:spec.shine,arches,lights});
 const wall=opaque(art('wall',()=>wallArt(body)),[...AXLES,spec.radius+.006,spec.arch]);
 add(wallGeometry(body),wall).name='Golf 3 turquoise body';
 const lids=opaque(art('deck',()=>deckArt(body)));
 add(deckGeometry(body,-3,spec.cowl),lids);
 // The shelf behind the glass stays just below the rim, or its edge shows as a bright thread.
 add(deckGeometry(body,spec.boot,3),lids).position.y=-.03;
 const glasshouse=roofGrid(body),{point:roofAt,n}=glasshouse,roofMaps=art('roof',()=>roofArt(body,n)),sideMaps=art('side',()=>sideArt(body));
 for(const [g,maps] of [[glasshouse.top,roofMaps],...glasshouse.sides.map(g=>[g,sideMaps])]){
  add(g,opaque(maps),cabin);add(g,coachwork(maps,{glass:true,lights}),cabin,false).renderOrder=3;
 }
 const std=(c,shine,spec)=>noSnow(enamel(c,shine,spec));
 const mats={
  paint:noSnow(finish(enamel(spec.color,460,0x303030),'paint')),black:std(0x16181b,34,0x3a3a3a),dark:std(0x0b0c0d,6,0x080808),slat:std(0x2b2e31,50,0x4a4a4a),floor:plain(0x070809),
  chrome:noSnow(lacquer(0xcfd5da)),emblem,mirror:std(0x46525a,70,0x808080),steel:std(0x5c6063,30,0x555555),
  seat:std(0x26282d,8,0x141414),bolster:std(0x1a1c21,8,0x111111),trim:std(0x191b1e,8,0x131313),alloy:finish(std(0xb9bdc0,70,0x999999),'alloy'),disc:std(0x4a4d50,30,0x444444),lens:optics(lights),amber:std(0xd9781c,90,0x777777)
 };
 // `over` rides with the roof and is out of sight in the driver's view, like the mirror housings.
 const parts=assembly(outside),over=assembly(cabin),{box,strip}=parts;
 const at=(s,y,off,sign)=>{const p=surf(s,y,off);return [sign*p[0],p[1],p[2]]};
 /** Moulding between two outline distances. Broad strips have a flat face with rounded edges. */
 function band(mat,s0,s1,y0,y1,off,sign,rise=0){
  const m=Math.max(4,Math.ceil((s1-s0)/(low?.10:.04))),K=low?6:10,k=y1-y0>.06?.34:.6;
  const g=skin(Array.from({length:K+1},(_,i)=>{
   const a=pi*i/K,v=.5-.5*Math.cos(a),o=-.004+(off+.004)*Math.max(0,Math.sin(a))**k;
   return Array.from({length:m+1},(_,j)=>{const f=j/m,end=Math.min(1,Math.min(s0<.02?1:f,s1>L-.03?1:1-f)*m);
    return at(s0+(s1-s0)*f,y0+(y1-y0)*v+rise*f,o*(end===0?-.2:end),sign)});
  })),p=g.getAttribute('position'),q=g.getAttribute('normal');
  // Both halves meet on the centre line without a visible fold.
  for(let i=0;i<p.count;i++)if(Math.abs(p.getX(i))<2e-3){const l=Math.hypot(q.getY(i),q.getZ(i))||1;q.setXYZ(i,0,q.getY(i)/l,q.getZ(i)/l)}
  parts.add(g,mat);
 }
 function decal(mat,rear,x,y,w,h,off,[u0,v0,u1,v1]=[0,0,1,1]){
  const pos=[],uv=[],rows=h>.1&&!low?4:2;
  for(let i=0;i<10;i++)for(let j=0;j<rows;j++)for(const [a,b] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
   const u=(i+a)/10,v=(j+b)/rows,X=x+(u-.5)*w*(rear?1:-1);
   pos.push(...at(rear?L-Math.abs(X):Math.abs(X),y+(v-.5)*h,off,Math.sign(X)||1));uv.push(u0+(u1-u0)*u,v0+(v1-v0)*v);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.computeVertexNormals();parts.add(g,mat);
 }
 const plates=plate(number);
 for(const sign of [-1,1]){
  for(const [loop,kind,rear] of LAMPS){
   const [cx,cy]=bounds(loop),path=kind?loop:new T.CatmullRomCurve3(loop.map(([s,y])=>new T.Vector3(s,y,0)),true,'centripetal').getPoints(loop.length*(low?2:3)).slice(0,-1).map(p=>[p.x,p.y]),clear=low?3.5:0;
   const ring=([k,d])=>path.map(([X,Y])=>{const s=cx+(X-cx)*k,y=cy+(Y-cy)*k;return [...at(rear?L-s:s,y,(d+(d>0?clear:0))*.001,sign),s-cx,y-cy]});
   // A black gasket, then the glass, bulging a little.
   parts.add(loft([[1.03,-9],[1.012,2.5],[.985,2.5],[.965,-6]].map(ring)),mats.dark);
   parts.add(loft([[.992,low?1:-4],[.965,2.5],[.86,5],[.60,7],[.30,8],[0,8]].map(ring),kind),mats.lens);
  }
  // Wheel arch liners and the wide black plastic arches over them.
  for(const axle of AXLES){
   const y0=spec.radius+.006,lip=[],liner=[],N=low?16:32;
   for(let i=0;i<=26;i++){
    const a=-.28+(pi+.56)*i/26,z=axle+spec.arch*Math.cos(a),y=y0+spec.arch*Math.sin(a);
    if(y<.18)continue;
    lip.push(at(S(z),y,-.004,sign));liner.push([sign*.45,y,z]);
   }
   strip(mats.floor,lip,liner);
   parts.add(skin([[-.010,-.030],[-.007,.004],[0,.0135],[.012,.0195],[.027,.021],[.038,.016],[.046,.007],[.050,-.006]].map(([d,off])=>Array.from({length:N+1},(_,i)=>{
    const a=-.30+(pi+.60)*i/N,q=spec.arch+d;return at(S(axle+q*Math.cos(a)),y0+q*Math.sin(a),off,sign)}))),mats.black);
   box(mats.floor,[sign*.44,.42,axle],[.03,.46,.74]);
  }
  // Rub strips along the doors and round both bumpers, the lip under the front one.
  for(const [a,b] of [[-.895,.23],[.25,.892]])band(mats.black,S(a),S(b),.455,.505,.015,sign,.004);
  band(mats.black,0,S(-1.56),.452,.522,.018,sign,.004);band(mats.black,S(1.55),L,.466,.538,.019,sign);
  band(mats.black,0,S(-1.63),.118,.172,.02,sign,.012);
  for(let i=0;i<4;i++)band(mats.slat,0,.345,.577+i*.0215,.586+i*.0215,.008,sign);
  band(mats.amber,S(-1.01),S(-.93),.690,.722,.010,sign);
  for(const [z,y] of [[.03,.782],[.94,.79]]){band(mats.dark,S(z-.012),S(z+.212),y-.025,y+.025,.004,sign);band(mats.black,S(z),S(z+.2),y-.015,y+.015,.027,sign)}
  // Painted mirror housings on black feet.
  const g=new T.SphereGeometry(1,sides(24)+4,sides(16)+4),p=g.getAttribute('position'),sq=(v,e)=>Math.sign(v)*Math.abs(v)**e;
  for(let i=0;i<p.count;i++){const x=sq(p.getX(i),.50),y=sq(p.getY(i),.55),z=p.getZ(i)*(p.getZ(i)>0?1.7:1);p.setXYZ(i,x*.102,(y+.06*x*sign)*.064*(1-.10*x*sign),Math.min(z,.38)*.082)}
  g.computeVertexNormals();over.add(g,mats.paint,[sign*.925,.965,-.640],[0,-sign*.18,0]);
  over.add(new RoundedBoxGeometry(.172,.094,.008,2,.004),mats.mirror,[sign*.929,.963,-.606],[0,-sign*.18,0]);
  over.box(mats.black,[sign*.822,.922,-.640],[.10,.05,.075],.018,[0,0,sign*.2]);
 }
 box(mats.floor,[0,.205,0],[1.42,.05,1.76]);box(mats.floor,[0,.29,-1.36],[.82,.2,.95]);box(mats.floor,[0,.29,1.36],[.82,.2,.95]);
 decal(mats.dark,false,0,.375,.535,.122,.008);decal(plates,false,0,.375,.52,.112,.013);decal(plates,true,0,.700,.52,.112,-.020);
 // Roundels in the grille and over the handle of the tailgate, the name low on the right.
 const roundel=(rear,y,r,off)=>{const g=medal(r,sides(40)),p=g.getAttribute('position');for(let i=0;i<p.count;i++){const x=p.getX(i),h=y+p.getY(i),q=surf(rear?L-Math.abs(x):Math.abs(x),h,off);p.setXYZ(i,rear?x:-x,h,q[2])}g.computeVertexNormals();parts.add(g,emblem)};
 roundel(false,.612,.052,.016);roundel(true,.857,.037,.009);
 decal(emblem,true,.62,.592,.128,.064,.004,[.52,.52,.98,.98]);
 // Tailgate handle with its lock, and the pressed recess for the plate, painted like the panel beside it.
 parts.add(new RoundedBoxGeometry(.63,.036,.034,low?1:4,.011),mats.paint,at(L,.797,.004,1),[-.06,0,0]);decal(mats.dark,true,0,.798,.044,.020,.0225);
 const {hw,y0,y1}=PLATE,loops=[[0,.0006],[.005,.0002],[.009,-.005],[.013,-.017],[.019,-.0255],[.028,-.027]].map(([d,off])=>
  rounded([[-hw+d,y0+d],[hw-d,y0+d],[hw-d,y1-d],[-hw+d,y1-d]],.034-d,low?3:6).concat([[-hw+d,y0+.034]]).map(([x,y])=>at(L-Math.abs(x),y,off,Math.sign(x)||1)));
 loops.push(loops[5].map(([x])=>at(L-Math.min(.24,Math.abs(x)),(y0+y1)/2,-.027,Math.sign(x)||1)));
 const recess=skin(loops),rp=recess.getAttribute('position'),ruv=recess.getAttribute('uv');
 for(let i=0;i<rp.count;i++)ruv.setXY(i,(L-.41)/L,(rp.getY(i)-wallY[0])/(wallY[1]-wallY[0]));
 add(recess,wall,outside,false);
 // Fuel flap, on the right only.
 parts.add(new T.TubeGeometry(new T.CatmullRomCurve3(rounded([[1.455,.655],[1.585,.655],[1.585,.785],[1.455,.785]],.028,3).map(([z,y])=>new T.Vector3(...at(S(z),y,-.0005,1))),true),low?20:48,.0022,4,true),mats.dark);
 parts.add(new T.CylinderGeometry(.021,.021,.16,sides(24),1,true),mats.steel,[-.42,.187,1.89],[pi/2,0,0]);
 parts.add(new T.CircleGeometry(.0195,sides(24)),mats.floor,[-.42,.187,1.915]);
 // Wipers in front, and one on the rear screen, lifted along its slope.
 for(const [x,z,X,Z] of [[-.58,-.87,.02,-.93],[.04,-.96,.62,-.86]])over.line(mats.dark,[[x,.935,z],[(x+X)/2,.972,(z+Z)/2],[X,.95,Z]],.007,low?4:6);
 const on=(q,x,h)=>{const p=roofAt(q,Math.abs(x)/roofAt(q,1)[0]);return [x,p[1]+h*.65,p[2]+h*.76]};
 over.add(new T.CylinderGeometry(.017,.021,.026,sides(20)),mats.black,on(8.95,-.10,.008),[.86,0,0]);
 over.line(mats.black,[on(8.95,-.10,.022),on(8.82,-.03,.030),on(8.72,.10,.026),on(8.70,.22,.020)],.0075,low?4:8);
 over.line(mats.dark,[on(8.76,-.04,.010),on(8.70,.18,.012),on(8.72,.42,.010)],.0065,low?4:6);
 // The black spoiler over the screen, with the third brake lamp in its edge.
 const m=low?12:40;
 over.add(skin([[6.45,0,.001],[6.72,.004,.009],[6.95,.022,.012],[7.0,.046,.006],[7.0,.052,-.004],[7.0,.046,-.014],[7.15,.018,-.012],[7.3,.002,-.001]].map(([q,dz,dy])=>Array.from({length:m+1},(_,i)=>{
  const u=i/m*2-1,a=.955*Math.abs(u),k=(1-Math.abs(u)**10)**.8,p=roofAt(q+(1-k)*.25,a);return [Math.sign(u)*p[0],p[1]+dy*k-(1-k)*.002,p[2]+dz*k]}))),mats.black);
 const stop=new T.PlaneGeometry(.26,.013,12,1),sp=stop.getAttribute('position'),tag=[];
 for(let i=0;i<sp.count;i++){const x=sp.getX(i),r=roofAt(7,Math.abs(x)/roofAt(7,1)[0]);tag.push(x,sp.getY(i),4);sp.setXYZ(i,x,r[1]-.004+sp.getY(i),r[2]+.0535)}
 stop.setAttribute('optic',new T.Float32BufferAttribute(tag,3));stop.computeVertexNormals();over.add(stop,mats.lens);
 parts.finish();over.finish();

 // Seats, wheel and dashboard seen through the glass.
 const inside=assembly(cabin);
 for(const x of [-.36,.36]){
  inside.box(mats.seat,[x,.58,.12],[.48,.17,.5],.06);inside.box(mats.seat,[x,.83,.40],[.39,.54,.12],.05,[.2,0,0]);
  for(const s of [-1,1])inside.box(mats.bolster,[x+s*.205,.82,.375],[.07,.48,.16],.03,[.2,0,0]);
  inside.box(mats.bolster,[x,1.175,.475],[.24,.14,.08],.034,[.12,0,0]);
 }
 inside.box(mats.bolster,[0,.73,.90],[1.24,.12,.46],.05);inside.box(mats.bolster,[0,.90,1.15],[1.24,.40,.13],.055,[.28,0,0]);
 inside.box(mats.trim,[0,.80,-.50],[1.38,.2,.40],.07);inside.box(mats.trim,[0,.52,.2],[.2,.28,1.2],.04);
 for(const s of [-1,1])inside.box(mats.trim,[s*.735,.65,.22],[.04,.42,1.75],.015);
 inside.box(mats.trim,[0,.905,1.42],[1.2,.018,.42],.008);
 inside.add(new T.TorusGeometry(.18,.014,10,sides(40)),mats.trim,[-.355,.91,-.2],[-.35,0,0]);
 inside.box(mats.trim,[-.355,.905,-.205],[.2,.07,.03],.012,[-.35,0,0]);
 inside.box(mats.trim,[0,1.225,-.18],[.22,.06,.02],.008);
 inside.finish();

 const rubber=['rubber','tread'].map(k=>{
  const m=tucked(noSnow(enamel(0x434446,k==='tread'?6:8,k==='tread'?0x080808:0x111111)),{...spec,radius:spec.radius+LIFT},chassis);
  m.map=rubberMap(k==='tread'?'tread':'tyre');return finish(m,'rubber');
 });
 const [side,crown]=tyre(low),[alloy,dark]=rim(low,sides);
 const wheels=[-1,1].flatMap(sign=>AXLES.map(z=>{
  const pivot=new T.Group(),wheel=assembly(pivot),turn=[0,sign<0?pi:0,0],front=z<0;group.add(pivot);pivot.position.set(sign*TRACK,RADIUS,z);
  wheel.add(side.clone(),rubber[0],null,turn);wheel.add(crown.clone(),rubber[1],null,turn);
  for(const g of alloy)wheel.add(g.clone(),mats.alloy,null,turn);for(const g of dark)wheel.add(g.clone(),mats.dark,null,turn);
  // Discs in front, drums behind.
  if(front)wheel.add(new T.CylinderGeometry(.128,.128,.012,sides(40)),mats.disc,[sign*.030,0,0],[0,0,pi/2]);
  else wheel.add(new T.CylinderGeometry(.105,.112,.05,sides(40)),mats.dark,[sign*.018,0,0],[0,0,-sign*pi/2]);
  wheel.add(medal(.028,sides(28)),emblem,[sign*.0838,0,0],[0,sign*pi/2,0]);
  if(front){const caliper=assembly(pivot);caliper.box(mats.steel,[sign*.036,.02,.112],[.045,.12,.05],.012);caliper.finish()}
  const rolling=wheel.finish();
  for(const o of rolling.children)if(o.material.userData.follow)o.onBeforeRender=o.material.userData.follow;
  return {pivot,rolling,front};
 }));
 let dash=null;
 if(!remote){
  // Closes the engine bay in the driver's view, just ahead of the dashboard.
  const scuttle=new T.Mesh(new T.PlaneGeometry(1.44,.5),plain(0x25262a));scuttle.position.set(0,body.deck(spec.cowl)+LIFT-.262,spec.cowl+.03);chassis.add(scuttle);
  dash=buildDash(chassis,{shadow:plain(0x101114),red:mats.paint},{revs:spec.revs,redline:4800,speed:spec.dial,mirrorArms:true});
 }
 contactShadow(group,[-2.04,1.97],.855,{axles:AXLES,track:TRACK});
 return {group,chassis,cabin,dash,wheels,lights,spec:{...spec,radius:RADIUS},rearView:2.08,paint:mats.paint.color};
}
