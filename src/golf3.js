// VW Golf Mk3 1.9 TDI, five doors, green. Original geometry: outline, printed panels, optics and trim
// on the body tools of bodywork.js. Factory size 4.020 x 1.695 x 1.425, wheelbase 2.475 m.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {assembly,buildDash,contactShadow,enamel,lacquer,plain,plate} from './car.js';
import {artwork,coachwork,deckGeometry,deckHeight,deckZ,detail,roofGrid,shell,sideY,sideZ,wallGeometry,wallY} from './bodywork.js';
import {wheelMesh} from './bmw-rims.js';
import {rubberMap} from './bmw-tyres.js';
import {finish} from './car-finish.js';
import {behind} from './touring-lamps.js';

const pi=Math.PI,RADIUS=.289,TRACK=.732,AXLES=[-1.2375,1.2375];
const step=T.MathUtils.smoothstep;
const base={
 flake:.45,coat:.045,shine:140,crown:5,nose:.34,lip:.05,flare:.017,fillet:.036,dome:.011,fold:[.36,.20],drive:'front',revs:6000,dial:220,
 axles:AXLES,radius:RADIUS,arch:.333,track:TRACK,
 plan:[[0,-2.055],[.28,-2.047],[.52,-2.014],[.68,-1.952],[.768,-1.845],[.808,-1.60],[.825,-1.15],[.835,-.2],[.835,.6],[.830,1.2],[.813,1.58],[.775,1.80],[.68,1.905],[.5,1.946],[.25,1.961],[0,1.965]],
 // Bumpers stand proud of the lamp panel and of the tailgate.
 front:[[.16,.075],[.20,.034],[.26,.010],[.38,0],[.555,.002],[.582,.030],[.65,.040],[.72,.058],[.77,.078]],
 side:[[.16,.055],[.22,.028],[.27,.012],[.42,.004],[.54,0],[.68,.005],[.80,.016],[.88,.030],[.94,.046]],
 rear:[[.16,.085],[.23,.032],[.30,.008],[.42,0],[.555,.002],[.585,.034],[.70,.036],[.82,.046],[.90,.062],[.95,.080]],
 shoulder:[[-2.055,.744],[-1.9,.766],[-1.7,.797],[-1.4,.840],[-1.1,.873],[-.8,.888],[-.4,.890],[.4,.898],[1.2,.912],[1.7,.922],[1.965,.920]],
 deck:[[-2.055,.742],[-1.95,.784],[-1.8,.823],[-1.5,.880],[-1.2,.927],[-1,.951],[-.5,.975],[1.6,.955],[1.8,.952],[1.9,.938],[1.965,.920]],
 sill:[[-2.05,.19],[-1.65,.2],[1.6,.2],[1.965,.25]],lean:.36,cowl:-.80,boot:1.79,
 // Upright glasshouse with a long flat roof, then a hatch at about fifty degrees.
 silhouette:[[-1.09,.948,-.89,.884],[-.83,1.120,-.70,1.050],[-.62,1.262,-.51,1.196],[-.41,1.372,-.33,1.312],[.12,1.424,.12,1.374],[.80,1.424,.80,1.378],[1.26,1.408,1.25,1.364],[1.49,1.376,1.43,1.332],[1.655,1.175,1.605,1.140],[1.80,.992,1.755,.960],[1.845,.950,1.80,.925]],
 relief(x,z,y){return z>1.8?-.020*(1-step(x,.285,.33))*step(y,.655,.69)*(1-step(y,.815,.835)):0}
};

// Lamps in surface coordinates: distance from the centre line along the outline, height.
const head=[[.402,.655],[.408,.618],[.430,.590],[.470,.576],[.60,.572],[.72,.573],[.798,.577],[.816,.590],[.822,.65],[.816,.712],[.798,.730],[.72,.738],[.60,.741],[.50,.737],[.444,.722],[.410,.692]];
const blink=[[.628,.398],[.70,.398],[.785,.400],[.796,.412],[.796,.444],[.785,.455],[.70,.456],[.628,.456],[.622,.444],[.622,.410]];
const fog=[[.470,.396],[.54,.397],[.606,.398],[.612,.410],[.612,.444],[.606,.456],[.54,.457],[.470,.457],[.462,.444],[.462,.408]];
const tail=[[.505,.690],[.503,.78],[.505,.870],[.520,.896],[.60,.902],[.75,.900],[.850,.890],[.868,.868],[.872,.78],[.864,.690],[.846,.668],[.75,.660],[.60,.658],[.520,.664]];
const LAMPS=[[head,0,false],[blink,1,false],[fog,3,false],[tail,2,true]];
const bounds=loop=>{const x=loop.map(p=>p[0]),y=loop.map(p=>p[1]),a=Math.min(...x),b=Math.max(...x),c=Math.min(...y),d=Math.max(...y);return [(a+b)/2,(c+d)/2,(b-a)/2,(d-c)/2]};

function wallArt(body){
 const {length:L,sz,spec}=body,A=artwork(4096,1024,0,L,...wallY,spec.color);
 const {fill,line,sketch,gap,gradient}=A,Z=l=>l.map(([z,y])=>[sz(z),y]),R=l=>l.map(([x,y])=>[L-x,y]);
 A.ctx.fillStyle=gradient(0,.16,0,1,[[0,'#00000080'],[.14,'#00000030'],[.34,'#00000000'],[.72,'#ffffff08'],[.80,'#ffffff16'],[.86,'#00000010'],[1,'#ffffff10']]);
 A.ctx.fillRect(0,.1,L,1);
 // Unpainted plastic along the foot of both bumpers.
 fill([[-.05,.05],[sz(-1.54),.05],[sz(-1.56),.262],[.62,.272],[.50,.280],[-.05,.280]],'#15171a',.16);
 fill([[L+.05,.05],[sz(1.52),.05],[sz(1.56),.315],[L-.62,.338],[L+.05,.342]],'#15171a',.16);
 // The bumpers end at the arches just below the lamps.
 gap(Z([[-1.56,.566],[-1.70,.570]]).concat([[.70,.572],[.3,.572],[0,.572]]).sort((a,b)=>a[0]-b[0]));
 gap(Z([[1.56,.572],[1.70,.574]]).concat(R([[.72,.576],[.4,.576],[0,.576]])));
 // Grille, a slim black opening between the lamps, and the bonnet's edge above it.
 fill([[-.03,.598],[.44,.598],[.42,.65],[.44,.722],[.30,.728],[-.03,.730]],'#050607',.05);
 gap([[0,.738],[.40,.738],[.60,.747],[.78,.742],[.86,.752],[.95,.775]]);
 // Lower air intake, running out into a slot on either side.
 fill([[-.03,.268],[.72,.272],[.74,.284],[.60,.322],[.42,.330],[-.03,.330]],'#060708',.06);
 for(let i=0;i<3;i++)sketch([[0,.282+.018*i],[.42,.282+.018*i]],'#2a2d2f',.004);
 for(let i=0;i<10;i++)sketch([[.021+i*.042,.268],[.021+i*.042,.330]],'#1c1f21',.004);
 // Doors.
 gap(Z([[-.876,.89],[-.874,.70],[-.868,.46],[-.850,.29],[-.78,.245]]));
 gap(Z([[.250,.915],[.250,.50],[.244,.29],[.20,.245]]));
 gap(Z([[1.246,.92],[1.236,.83],[1.195,.745],[1.10,.670],[.985,.575],[.905,.47],[.868,.36],[.845,.28],[.77,.245]]));
 gap(Z([[-.80,.262],[0,.255],[.80,.262]]),false);
 // The soft edge under the windows and the tuck above the sill.
 for(const [w,o] of [[.030,.7],[.018,.4],[.007,0]])for(const [dy,tint] of [[.012,'#ffffff0c'],[-.012,'#00000014']])
  sketch(new T.CatmullRomCurve3(Z([[-1.62+o*.2,.760],[-1,.806],[0,.822],[1.0,.836],[1.66-o*.2,.842]]).map(([x,y])=>new T.Vector3(x,y+dy,0))).getPoints(40).map(p=>[p.x,p.y]),tint,w);
 line(Z([[-.88,.330],[0,.318],[.88,.330]]),'#ffffff24',.016,.55,{soft:true});line(Z([[-.88,.304],[0,.292],[.88,.304]]),'#00000048',.018,.4,{soft:true});
 // Tailgate, its plate recess and the handle strip above.
 gap(R([[0,.592],[.44,.592],[.474,.606],[.485,.64],[.487,.78],[.494,.895],[.515,.96]]));
 fill([[L-.335,.665],[L-.315,.835],[L+.1,.835],[L+.1,.665]],'#0000004c',.17);line([[L+.1,.835],[L-.315,.835],[L-.335,.665]],'#00000090',.008,.12);line([[L-.335,.660],[L+.1,.660]],'#ffffff30',.005,.5);
 for(const [loop,,rear] of LAMPS){const p=rear?R(loop):loop;fill(p,'#07090d',1,{soft:true});line(p,'#06080a',.007,.12,{soft:true,close:true})}
 return A.textures();
}
function deckArt(body){
 const A=artwork(1024,2048,-1,1,...deckZ,body.spec.color),{gap,line,fill}=A;
 for(const f of [l=>l,l=>l.map(([x,z])=>[-x,z])]){
  gap(f([[.775,-1.88],[.768,-1.5],[.762,-1.2],[.752,-.98]]));
  line(f([[.30,-1.96],[.40,-1.5],[.50,-1.0]]),'#ffffff18',.018,.6,{soft:true});
  line(f([[.325,-1.96],[.425,-1.5],[.525,-1.0]]),'#0000001c',.018,.5,{soft:true});
 }
 fill([[-.9,-.90],[-.5,-1.05],[0,-1.13],[.5,-1.05],[.9,-.90],[.9,-.6],[-.9,-.6]],'#0a0b0d',.12);
 for(let i=-14;i<15;i++)line([[i*.045,-1.045+Math.abs(i)*.004],[i*.045,-.99+Math.abs(i)*.004]],'#1e2124',.010,.2);
 return A.textures();
}
function sideArt(body){
 const A=artwork(2048,512,...sideZ,...sideY,body.spec.color),{fill,line,gap}=A;
 // Black frames and centre pillar, a scraper along the waist and the mirror's plastic corner; behind them the broad C-pillar.
 const black='#08090b',front=[[-.700,.930],[-.560,1.052],[-.430,1.160],[-.310,1.240],[-.200,1.288],[-.07,1.312],[.09,1.322],[.172,1.322],[.184,1.306],[.184,.940],[.170,.930]];
 const back=[[.330,.942],[.330,1.308],[.344,1.324],[.82,1.328],[.965,1.320],[1.022,1.290],[1.098,1.150],[1.172,1.005],[1.176,.968],[1.150,.950],[1.08,.945],[.344,.932]];
 fill([[.17,.918],[.35,.918],[.35,1.338],[.17,1.336]],black,.09);
 for(const p of [front,back]){line(p,black,.040,.09,{close:true});fill(p,'#0a0f12',1);line(p,black,.012,.09,{close:true})}
 fill([[-.735,.915],[-.735,.932],[-.560,1.066],[-.545,.915]],black,.11);
 fill([[.868,.94],[.894,.94],[.894,1.328],[.868,1.328]],black,.09);
 line([[-.74,.916],[.25,.920],[1.17,.932]],black,.018,.09);line([[-.74,.925],[.25,.929],[1.17,.941]],'#30353a',.003,.3);
 gap([[.252,.88],[.252,1.37]],false);
 gap([[1.246,.91],[1.236,1.02],[1.155,1.190],[1.090,1.310],[1.05,1.345]]);
 gap([[-.86,.90],[-.56,1.120],[-.30,1.300],[-.12,1.336],[.25,1.347],[.80,1.351],[1.05,1.345]]);
 return A.textures();
}
function roofArt(body,n){
 const A=artwork(1024,512,0,n,0,1,body.spec.color),{fill,line,gap}=A;
 fill([[-.02,-.02],[-.02,.955],[1.0,.945],[2.55,.915],[2.62,.80],[2.66,-.02]],'#08090b',.1);
 fill([[.10,-.02],[.10,.90],[.2,.915],[2.30,.875],[2.40,.80],[2.44,-.02]],'#0a0f12',1);
 // Black drip mouldings, then the hatch: a wide upright pane in a black surround.
 line([[2.75,.93],[6.7,.93]],'#0b0c0e',.022,.15);
 gap([[6.82,-.02],[6.82,.90],[7.0,.955],[9.96,.965]]);
 fill([[7.12,-.02],[7.12,.865],[7.28,.895],[9.42,.905],[9.56,.88],[9.60,-.02]],'#08090b',.1);
 fill([[7.26,-.02],[7.26,.80],[7.36,.835],[9.26,.855],[9.36,.82],[9.36,-.02]],'#0a0f12',1);
 for(let i=0;i<11;i++)line([[7.52+i*.155,0],[7.52+i*.155,.79]],'#4a332780',.012,1);
 return A.textures();
}

/** Twin reflectors behind fluted glass, amber indicators and the chambered tail lamp share one material.
 * The lens is a thin skin; `behind` finds what lies some centimetres deeper along the line of sight. */
function optics(lights){
 const m=finish(new T.MeshPhongMaterial({side:T.DoubleSide,shininess:112}),'alloy'),before=m.onBeforeCompile;
 const half=loop=>`vec2(${bounds(loop).slice(2).map(v=>v.toFixed(4))})`;
 m.defines={NO_SNOW:1};m.name='Golf 3 lamps';m.customProgramCacheKey=()=>'golf3-optics';
 m.onBeforeCompile=(sh,r)=>{
  before.call(m,sh,r);sh.uniforms.golfLights=lights;
  sh.vertexShader='attribute vec3 optic;varying vec3 lens;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlens=optic;');
  sh.fragmentShader='varying vec3 lens;uniform vec3 golfLights;\n'+sh.fragmentShader.replace('void main() {',`${behind}
  // Ribs of the given pitch, gone before they are finer than a pixel.
  float ribs(float v,float pitch){return cos(v*6.2832/pitch)*(1.-smoothstep(.15,.5,fwidth(v)/pitch));}
  // A concave mirror shows the bright sky in its lower half and the dark road in the upper one.
  float bowl(vec2 u){
   float d=length(u);
   return (mix(.13,1.,smoothstep(.62,-.62,u.y))*mix(.38,1.,smoothstep(.14,.36,d))+.5*exp(-d*d*60.)+.35*exp(-abs(d-.96)*26.))*(1.-smoothstep(.97,1.05,d));
  }
  void main() {`).replace('#include <opaque_fragment>',`{
   vec2 p=lens.xy;float k=lens.z,rim=max(abs(p.x),abs(p.y));
   float beam=smoothstep(.13,.96,golfLights.y),brake=smoothstep(.35,1.,golfLights.x),day=clamp(irradiance.g*.6,.025,1.);
   vec3 ray=inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix),scene=incident(ray,2.6);
   float sky=smoothstep(-.25,.35,ray.y),skim=pow(1.-clamp(dot(geometryViewDir,normal),0.,1.),4.);
   if(k<.5){
    vec2 q=p*${half(head)},deep=q+behind(q,.055);
    float flute=ribs(q.x,.0105);deep.x+=.006*ribs(q.x+.0026,.0105);
    vec2 low=(deep-vec2(.082,-.002))/.078,high=(deep-vec2(-.096,-.002))/.070;
    float mirror=bowl(low)*.86+bowl(high)*.74,cup=max(1.-smoothstep(.97,1.05,length(low)),1.-smoothstep(.97,1.05,length(high)));
    vec3 c=vec3(.84,.92,1.)*day*(.76*mirror+(1.-cup)*mix(.26,.07,smoothstep(-.05,.05,deep.y)));
    c*=(.90+.10*flute)*(1.-.55*smoothstep(.80,1.,rim));
    c+=vec3(1.,.93,.78)*beam*(.30+2.8*exp(-dot(low,low)*1.6)+.9*exp(-dot(high,high)*2.4))*(.8+.2*flute);
    outgoingLight=c+scene*(.07+.4*skim);
   }else if(k<1.5||k>2.5){
    vec2 q=p*vec2(.085,.03),deep=q+behind(q,.03);
    vec3 tint=k<2.?vec3(.95,.31,.02):vec3(.70,.76,.80);
    outgoingLight=tint*day*(.20+.62*bowl(deep/vec2(.074,.034)))*(.88+.12*ribs(q.x,.007))*(1.-.5*smoothstep(.8,1.,rim))+tint*beam*.10+scene*(.06+.3*skim);
   }else{
    // Amber on top, the clear reversing lamp at the inner edge below it, then ruby with the reflector strip at its foot.
    vec2 q=p*${half(tail)},deep=q+behind(q,.040);
    float aa=max(.0012,fwidth(q.y)),top=.040,mid=-.010,foot=-.088,part=-.030;
    float amber=smoothstep(top-aa,top+aa,q.y),white=(1.-smoothstep(part-aa,part+aa,q.x))*smoothstep(mid-aa,mid+aa,q.y)*(1.-amber),strip=1.-smoothstep(foot-aa,foot+aa,q.y);
    float seam=max(1.-smoothstep(.0012,.0034+aa,abs(q.y-top)),1.-smoothstep(.001,.003+aa,abs(q.y-foot)));
    seam=max(seam,(1.-smoothstep(.001,.003+aa,abs(q.y-mid)))*step(q.x,part));seam=max(seam,(1.-smoothstep(.001,.003+aa,abs(q.x-part)))*step(mid,q.y)*step(q.y,top));
    float cut=1.+.13*ribs(q.y,.0085)+.07*ribs(q.x,.012);
    vec2 stop=(deep-vec2(.045,-.030))/.066,turn=(deep-vec2(.03,.076))/vec2(.10,.042),back=(deep-vec2(-.105,.015))/vec2(.075,.032);
    vec3 ruby=vec3(.62,.006,.011)*day*(.26+.36*bowl(stop)+.12*sky);
    ruby+=vec3(1.,.016,.006)*(beam*(.13+.42*exp(-dot(stop,stop)*1.5))+brake*(.40+2.*exp(-dot(stop,stop)*1.1)));
    ruby=mix(ruby,vec3(.34,.004,.008)*day*(.55+.55*sky+.3*ribs(q.x,.006)*ribs(q.y,.006))+vec3(.35,.004,.002)*(beam*.25+brake*.5),strip);
    vec3 c=mix(ruby,vec3(.94,.27,.012)*day*(.30+.36*bowl(turn)+.12*sky),amber);
    c=mix(c,vec3(.80,.82,.80)*day*(.30+.55*bowl(back))+vec3(1.,.96,.86)*golfLights.z*1.7,white);
    outgoingLight=c*cut*(1.-.72*seam)*(1.-.5*smoothstep(.90,1.,rim))+scene*(.045+.35*skim);
   }
   outgoingLight=rollOff(outgoingLight);
  }
  #include <opaque_fragment>`);
 };
 return m;
}

/** Rings of the same length joined into one skin; `tag` keeps local lens coordinates beside each point. */
function loft(rows,tag){
 const pos=[],coords=[],index=[],n=rows[0].length;
 for(const row of rows)for(const p of row){pos.push(p[0],p[1],p[2]);if(tag!=null)coords.push(p[3],p[4],tag)}
 const at=i=>pos.slice(i*3,i*3+3).join(),apart=(a,b)=>at(a)!==at(b);
 for(let k=1;k<rows.length;k++)for(let i=0;i<n;i++){
  const a=k*n+i,b=k*n+(i+1)%n;
  if(apart(a-n,b-n))index.push(a-n,b-n,a);
  if(apart(a,b))index.push(b-n,b,a);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 if(tag!=null)g.setAttribute('optic',new T.Float32BufferAttribute(coords,3));
 g.setIndex(index);g.computeVertexNormals();return g;
}

/** 185/60 R14. Millimetres: across, radius, shade, place on the picture. */
function tyre(low){
 const n=low?26:52,wall=wheelMesh(),tread=wheelMesh();
 const side=[[78,181,150,0],[86,189,34,.12],[91,201,9,.25],[93,236,1,.52],[90,260,3,.78],[81,275,0,1]];
 wall.sweep(n,low?[side[0],side[1],side[3],side[5]]:side,-1);
 wall.sweep(n,[side[5],side[3],side[1],side[0]].map(([x,...t])=>[-x,...t]),1);
 const half=low?[[81,275],[75,284],[65,287.5],[0,289]]:[[81,275],[75,284],[65,287.5],[46,288],[42,282,180],[38,288],[4,289],[0,283,200]];
 const crown=[...half,...half.slice(0,-1).reverse().map(([x,...t])=>[-x,...t])];
 tread.sweep(n,crown.map(([x,r,ao])=>[x,r,ao,(x+81)/162]),9);
 return [wall.geometry(),tread.geometry()];
}
/** The full-width plastic cover: nine raised spokes run out from the dished centre to a rolled rim, right-hand side. */
function cover(low){
 const holes=9,per=low?6:12,n=holes*per,open=low?3:7,A=.094,B=.160;
 const rings=[[0,.0705],[.030,.0705],[.035,.065],[.060,.0625],[.086,.0665],[A,.0675],[.127,.0700],[B,.0725],[.167,.0785],[.177,.0815],[.1835,.078],[.185,.066]];
 const pos=[],index=[],slot=j=>((j%per)+per)%per<open;
 // Spokes are domed across, so that each catches the light on one flank.
 const point=(r,x,j)=>{
  const a=2*pi*j/n,k=((j%per)+per)%per,u=(k-open)/(per-open)*2-1,rise=k>=open||k===0?.0075*Math.sqrt(Math.max(0,1-(k?u*u:1)))*step(r,.050,.10)*(1-step(r,.150,.176)):0;
  pos.push(x+rise,r*Math.cos(a),r*Math.sin(a));return pos.length/3-1;
 };
 for(const [r,x] of rings)for(let j=0;j<n;j++)point(r,x,j);
 for(let i=1;i<rings.length;i++)for(let j=0;j<n;j++){
  if(rings[i-1][0]>=A&&rings[i][0]<=B&&slot(j))continue;
  const a=(i-1)*n+j,b=(i-1)*n+(j+1)%n,c=a+n,d=b+n;index.push(a,b,c,b,d,c);
 }
 // The slots have depth.
 for(let h=0;h<holes;h++){
  const j0=h*per,j1=j0+open,edge=[];
  for(let j=j0;j<=j1;j++)edge.push([A,.0675,j]);
  edge.push([.127,.0700,j1]);
  for(let j=j1;j>=j0;j--)edge.push([B,.0725,j]);
  edge.push([.127,.0700,j0]);
  const ring=edge.map(([r,x,j])=>[point(r,x,j),point(r,x-.020,j)]);
  ring.forEach(([a,b],i)=>{const [c,d]=ring[(i+1)%ring.length];index.push(a,c,b,c,d,b)});
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(index);g.computeVertexNormals();return g;
}

// Printed panels are the same for all light models in one colour.
const shared=new Map();

/** Everything cars.js needs to finish the car. `tucked` hides the part of a steered tyre that would cut the wing,
 * `emblem` is the badge picture: roundel on its left half, GOLF and TDI on the right. */
export function buildGolf3({remote,color,number,tucked,emblem,medal}){
 const low=detail.grid<1,sides=n=>low?Math.max(6,Math.round(n*.3)):n;
 const spec={...base,color:'#'+new T.Color(color).getHexString()},body=shell(spec),{surf,sz:S,length:L}=body;
 const group=new T.Group(),chassis=new T.Group(),outside=new T.Group(),cabin=new T.Group();
 group.name='VW Golf 3';group.add(chassis);chassis.add(outside,cabin);
 const lights={value:new T.Vector3(.25,0,0)},noSnow=m=>{m.defines={...m.defines,NO_SNOW:1};return m};
 const art=(name,draw)=>{
  if(!remote)return draw();
  const key=spec.color+name+detail.art;
  if(!shared.has(key)){const maps=draw();for(const m of maps)m.userData.shared=true;shared.set(key,maps)}
  return shared.get(key);
 };
 const add=(geometry,material,parent=outside,hull=true)=>{const mesh=new T.Mesh(geometry,material);mesh.userData.hull=hull;parent.add(mesh);return mesh};
 const opaque=(maps,arches)=>coachwork(maps,{flake:spec.flake,coat:spec.coat,shine:spec.shine,arches,lights});
 add(wallGeometry(body),opaque(art('wall',()=>wallArt(body)),[...AXLES,RADIUS+.006,spec.arch])).name='Golf 3 body';
 const lids=opaque(art('deck',()=>deckArt(body)));
 add(deckGeometry(body,-3,spec.cowl),lids);add(deckGeometry(body,spec.boot,3),lids);
 const glasshouse=roofGrid(body),{edge:roofEdge,n}=glasshouse,roofMaps=art('roof',()=>roofArt(body,n)),sideMaps=art('side',()=>sideArt(body));
 for(const [g,maps] of [[glasshouse.top,roofMaps],...glasshouse.sides.map(g=>[g,sideMaps])]){
  add(g,opaque(maps),cabin);add(g,coachwork(maps,{glass:true,lights}),cabin,false).renderOrder=3;
 }
 const std=(c,shine,spec)=>noSnow(enamel(c,shine,spec));
 const mats={
  paint:noSnow(lacquer(new T.Color(spec.color).getHex(),false,spec)),black:std(0x15171a,18,0x2a2a2a),dark:std(0x0b0c0d,6,0x080808),slat:std(0x2b2e31,50,0x4a4a4a),lip:std(spec.color,14,0x181818),floor:plain(0x070809),
  chrome:noSnow(lacquer(0xcfd5da)),emblem,mirror:std(0x46525a,70,0x808080),steel:std(0x5c6063,30,0x555555),
  seat:std(0x31353a,8,0x141414),bolster:std(0x202327,8,0x111111),trim:std(0x191b1e,8,0x131313),cover:finish(std(0xb4b9bd,60,0x888888),'alloy'),lens:optics(lights),amber:std(0xd9781c,90,0x777777)
 };
 // The mirror housings give way to those of the cockpit in the driver's view.
 const parts=assembly(outside),shells=assembly(cabin),{box,strip}=parts;
 const at=(s,y,off,sign)=>{const p=surf(s,y,off);return [sign*p[0],p[1],p[2]]};
 /** Raised moulding with a rounded face between two outline distances. */
 function band(mat,s0,s1,y0,y1,off,sign,rise=0){
  const rows=[[0,-.004],[.14,off*.82],[.5,off],[.86,off*.82],[1,-.004]],m=Math.max(4,Math.ceil((s1-s0)/(low?.10:.05)));
  const lines=rows.map(([v,o])=>Array.from({length:m+1},(_,i)=>{
   const f=i/m,end=Math.min(1,Math.min(s0<.02?1:f,s1>L-.03?1:1-f)*m);
   return at(s0+(s1-s0)*f,y0+(y1-y0)*v+rise*f,o*(end===0?-.2:end),sign)}));
  for(let i=1;i<lines.length;i++)strip(mat,lines[i-1],lines[i]);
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
 const badge=[0,0,.5,1],plates=plate(number);
 for(const sign of [-1,1]){
  for(const [loop,kind,rear] of LAMPS){
   const [cx,cy,hw,hh]=bounds(loop),curve=new T.CatmullRomCurve3(loop.map(([s,y])=>new T.Vector3(s,y,0)),true,'centripetal'),path=curve.getPoints(loop.length*(low?2:3)).slice(0,-1);
   const ring=([k,d])=>path.map(p=>{const s=cx+(p.x-cx)*k,y=cy+(p.y-cy)*k;return [...at(rear?L-s:s,y,d*.001,sign),(s-cx)/hw,(y-cy)/hh]});
   parts.add(loft([[1.03,-9],[1.01,3],[.975,3],[.955,-6]].map(ring)),mats.dark);
   parts.add(loft((kind%2?[[.985,-3],[.95,3],[.6,5],[0,6]]:[[.985,-4],[.955,4],[.80,8],[.55,11],[.28,13],[0,13]]).map(ring),kind),mats.lens);
  }
  // Arch lips, liners and the sides of the engine bay.
  for(const axle of AXLES){
   const y0=RADIUS+.006,lip=[],liner=[];
   for(let i=0;i<=26;i++){
    const a=-.28+(pi+.56)*i/26,z=axle+spec.arch*Math.cos(a),y=y0+spec.arch*Math.sin(a);
    if(y<.2)continue;
    lip.push(at(S(z),y,-.004,sign));liner.push([sign*.45,y,z]);
   }
   strip(mats.floor,lip,liner);
   parts.add(new T.TubeGeometry(new T.CatmullRomCurve3(lip.map(p=>new T.Vector3(...p))),sides(44),.007,low?4:6),mats.lip);
   box(mats.floor,[sign*.44,.44,axle],[.03,.46,.74]);
  }
  // Rub strips: round both bumpers and along the doors at the same height.
  band(mats.black,0,S(-1.585),.462,.552,.020,sign);band(mats.black,S(1.585),L,.462,.552,.020,sign);
  band(mats.black,S(-.862),S(.238),.488,.545,.015,sign);band(mats.black,S(.264),S(.915),.488,.545,.015,sign);
  band(mats.black,0,S(-1.60),.196,.222,.016,sign,.006);band(mats.black,S(-.88),S(.88),.200,.226,.004,sign);
  for(const y of [.618,.645,.672,.699,.724])band(mats.slat,0,.405,y-.0045,y+.0045,.015,sign);
  band(mats.amber,S(-1.00),S(-.925),.690,.722,.010,sign);
  // Door handles and mirrors in bare plastic.
  for(const z of [-.005,.955]){band(mats.dark,S(z-.005),S(z+.205),.748,.796,.006,sign);band(mats.black,S(z+.01),S(z+.19),.762,.788,.026,sign)}
  const g=new T.SphereGeometry(1,sides(24)+4,sides(16)+4),p=g.getAttribute('position'),sq=(v,e)=>Math.sign(v)*Math.abs(v)**e;
  for(let i=0;i<p.count;i++){const x=sq(p.getX(i),.55),y=sq(p.getY(i),.6),z=p.getZ(i)*(p.getZ(i)>0?1.7:1);p.setXYZ(i,x*.098,(y+.08*x*sign)*.062*(1-.12*x*sign),Math.min(z,.38)*.075)}
  g.computeVertexNormals();shells.add(g,mats.black,[sign*.915,.975,-.665],[0,-sign*.16,0]);
  shells.add(new RoundedBoxGeometry(.160,.088,.008,2,.004),mats.mirror,[sign*.917,.973,-.634],[0,-sign*.16,0]);
  shells.box(mats.black,[sign*.815,.935,-.665],[.10,.045,.07],.016,[0,0,sign*.2]);
 }
 box(mats.floor,[0,.215,0],[1.42,.05,1.78]);box(mats.floor,[0,.30,-1.36],[.82,.2,.95]);box(mats.floor,[0,.30,1.36],[.82,.2,.95]);
 decal(mats.dark,false,0,.396,.536,.120,.010);decal(plates,false,0,.396,.52,.112,.015);
 decal(mats.dark,true,0,.748,.536,.120,.006);decal(plates,true,0,.748,.52,.112,.011);
 // Roundels in the grille and over the rear plate, lettering at the foot of the tailgate glass.
 const disc=(rear,y,r,off)=>{const g=medal(r,sides(36)),p=g.getAttribute('position');for(let i=0;i<p.count;i++){const x=p.getX(i),h=y+p.getY(i),q=surf(rear?L-Math.abs(x):Math.abs(x),h,off);p.setXYZ(i,rear?x:-x,h,q[2])}g.computeVertexNormals();return g};
 parts.add(disc(false,.664,.053,.018),emblem);
 parts.add(disc(true,.872,.036,.010),emblem);
 decal(emblem,true,-.385,.868,.128,.046,.004,[.52,.52,.98,.98]);decal(emblem,true,.385,.868,.115,.041,.004,[.52,.02,.98,.48]);
 // Fuel flap, on the right only.
 parts.add(new T.TubeGeometry(new T.CatmullRomCurve3([[1.40,.70],[1.53,.70],[1.545,.77],[1.53,.84],[1.40,.84],[1.385,.77]].map(([z,y])=>new T.Vector3(...at(S(z),y,-.0005,1))),true,'catmullrom',.25),low?18:42,.0022,4,true),mats.dark);
 // Wipers, the bent aerial at the back of the roof and a plain tail pipe.
 for(const [x,z,X,Z] of [[-.50,-.95,.08,-1.01],[.08,-1.01,.62,-.88]])parts.line(mats.dark,[[x,.955,z-.03],[(x+X)/2,.985,(z+Z)/2-.01],[X,.975,Z]],.007,low?4:6);
 const hatch=q=>{const e=roofEdge(q);return [e.yc,e.zc]},[wy,wz]=hatch(9.45),[ty,tz]=hatch(8.75);
 parts.rod(mats.dark,[0,wy+.012,wz+.010],[.40,ty-.012,tz-.01],.007,low?4:6);box(mats.dark,[0,wy+.004,wz+.008],[.07,.045,.045],.012);
 parts.add(new T.ConeGeometry(.024,.035,sides(12)),mats.dark,[0,1.405,1.30]);parts.rod(mats.dark,[0,1.415,1.30],[0,1.635,1.62],.0032,low?4:6);
 parts.add(new T.CylinderGeometry(.021,.021,.16,sides(24),1,true),mats.steel,[-.42,.205,1.875],[pi/2,0,0]);
 parts.add(new T.CircleGeometry(.0195,sides(24)),mats.floor,[-.42,.205,1.90]);
 parts.finish();shells.finish();

 // Seats, wheel and dashboard seen through the glass.
 const inside=assembly(cabin);
 for(const x of [-.36,.36]){
  inside.box(mats.seat,[x,.60,.12],[.48,.17,.5],.06);inside.box(mats.seat,[x,.85,.40],[.39,.54,.12],.05,[.2,0,0]);
  for(const s of [-1,1])inside.box(mats.bolster,[x+s*.205,.84,.375],[.07,.48,.16],.03,[.2,0,0]);
  inside.box(mats.bolster,[x,1.195,.475],[.24,.14,.08],.034,[.12,0,0]);
 }
 inside.box(mats.bolster,[0,.75,.90],[1.24,.12,.46],.05);inside.box(mats.bolster,[0,.93,1.15],[1.24,.40,.13],.055,[.28,0,0]);
 inside.box(mats.trim,[0,.82,-.50],[1.38,.2,.40],.07);inside.box(mats.trim,[0,.54,.2],[.2,.28,1.2],.04);
 for(const s of [-1,1])inside.box(mats.trim,[s*.725,.67,.22],[.04,.42,1.75],.015);
 inside.box(mats.trim,[0,.93,1.42],[1.2,.018,.42],.008);
 inside.add(new T.TorusGeometry(.18,.014,10,sides(40)),mats.trim,[-.355,.93,-.2],[-.35,0,0]);
 inside.box(mats.trim,[-.355,.925,-.205],[.2,.07,.03],.012,[-.35,0,0]);
 inside.box(mats.trim,[0,1.245,-.18],[.22,.06,.02],.008);
 inside.finish();

 const rubber=['rubber','tread'].map(k=>{
  const m=tucked(noSnow(enamel(0x434446,k==='tread'?6:8,k==='tread'?0x080808:0x111111)),spec,chassis);
  m.map=rubberMap(k==='tread'?'tread':'tyre');return finish(m,'rubber');
 });
 const [wall,crown]=tyre(low),cap=cover(low);
 const wheels=[-1,1].flatMap(side=>AXLES.map(z=>{
  const pivot=new T.Group(),wheel=assembly(pivot),turn=[0,side<0?pi:0,0];group.add(pivot);pivot.position.set(side*TRACK,RADIUS,z);
  wheel.add(wall.clone(),rubber[0],null,turn);wheel.add(crown.clone(),rubber[1],null,turn);
  wheel.add(cap.clone(),mats.cover,null,turn);
  wheel.add(new T.CylinderGeometry(.182,.182,.005,sides(40)),mats.dark,[side*.048,0,0],[0,0,pi/2]);
  wheel.add(medal(.027,sides(28)),emblem,[side*.0715,0,0],[0,side*pi/2,0]);
  const rolling=wheel.finish();
  for(const o of rolling.children)if(o.material.userData.follow)o.onBeforeRender=o.material.userData.follow;
  return {pivot,rolling,front:z<0};
 }));
 let dash=null;
 if(!remote){
  // Closes the engine bay in the driver's view, just ahead of the dashboard.
  const scuttle=new T.Mesh(new T.PlaneGeometry(1.44,.5),plain(0x25262a));scuttle.position.set(0,body.deck(-.60)+spec.dome-.272,-.596);chassis.add(scuttle);
  dash=buildDash(chassis,{shadow:plain(0x101114),red:mats.paint},{revs:spec.revs,redline:4800,speed:spec.dial,mirrorArms:true});
 }
 contactShadow(group,[-2.05,1.96],.845,{axles:AXLES,track:TRACK});
 return {group,chassis,cabin,dash,wheels,lights,spec,rearView:2.08,paint:mats.paint.color};
}
