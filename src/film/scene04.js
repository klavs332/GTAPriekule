// A tyre change at Baznīcas 18. The camera has been set down in the path of the old wheel.
// The front left hub is above (0,0), the nose looks along -X. Only a picture of the car goes on the lift.
import * as T from 'three';
import {shops,spot} from '../places.js';
import {makeCar} from '../cars.js';
import {portraitActor} from './team/actor.js';
import {team} from './team/profiles.js';
import {groom} from './team/groom.js';
import {clamp,during,keyed,mix,puppet,rise,turned} from './puppet.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {bay} from './tyre-bay.js';
import {shade} from './props.js';
import {mouths} from './voice.js';
import slogan from './voices/asakas-riepas.mp3';
import click from './voices/klikskis.mp3';
import thud from './voices/nolikt.mp3';
import slam from './voices/cirtiens.mp3';
import cloth from './voices/drebes.mp3';
import glass from './voices/stikls.mp3';

export const id='asas-riepas',title='Ašās riepas',length=15.375,shop=shops.find(s=>s.id==='riepas');
const PI=Math.PI,v=(...a)=>new T.Vector3(...a),HIT=5.5,GROUND=5.875,STOP=9.125;
const cut=new URLSearchParams(globalThis.location?.search).get('riepas');
const night=cut==='nakts',onboard=cut==='rats';
export const hour=night?21.35:onboard?11:19.64;
// Source seconds and screen seconds. Give both five-bolt passes room, keep the
// bounce, dialogue and fall at real speed. Sound uses the inverse map.
const edit=[[0,0],[1.125,1.5],[2.04,3],[2.46,3.54],[2.82,3.9],[3.04,4.62],
 [3.75,5.75],[4.46,7.125],[4.96,7.96],[HIT,8.5],[STOP,12.125]];
function convert(t,i){
 for(let j=1;j<edit.length;j++){
  const a=edit[j-1],b=edit[j];
  if(t<=b[i])return mix(a[1-i],b[1-i],(t-a[i])/(b[i]-a[i]));
 }
 return t+(i?-3:3);
}
const screen=t=>convert(t,0),action=t=>convert(t,1);
export const sign={from:screen(STOP)+1.5,to:length,text:'Āšākās riepas Priekulē'};
export const stamp={from:screen(STOP),to:sign.from,name:'RIEPAS',trade:'UZLIKTAS',deed:'OPERATORS NOGĀZTS',firm:'SERVISS “AŠĀS RIEPAS”',number:'0018',
 lines:[['Riepu montāža','4 gab.'],['Kameras remonts','1 gab.']]};
export const speech=[{t:screen(6.34),end:screen(8.96),who:'klavs',text:sign.text,clip:'slogan'}];
const mouth=mouths(speech,{slogan:[.8,
 'ā.07 š.22 ā.30 k.45 ā.52 s.70 _.82 r.96 i1.10 e1.22 p1.34 a1.42 s1.50 _1.58 p1.68 r1.74 i1.84 e1.98 k2.08 u2.17 l2.26 ē2.31 _2.49']});
const LAND=2.57,BOUNCE=.25,HALF_G=9.81/2;
const bolts=[1.22,1.39,1.56,1.73,1.9,3.81,3.94,4.07,4.2,4.33];
// A short bleed from the lift valve, then the pawl seats.
function valve(ctx){
 const hz=24000,b=ctx.createBuffer(1,.79*hz,hz),out=b.getChannelData(0);
 let seed=93,low=0;
 for(let i=0;i<out.length;i++){
  const t=i/hz,n=(seed=seed*16807%2147483647)/1073741824-1;
  low+=.09*(n-low);
  out[i]=during(t,0,.033,.34,.78)*(.06*(n-low)+.21*low+.023*Math.sin(2*PI*t*(95+31*t)));
 }
 return b;
}
// The hammer and its run-down, triggered on the same frames as the kick of the socket.
function airGun(ctx){
 const hz=24000,b=ctx.createBuffer(1,.24*hz,hz),out=b.getChannelData(0);
 let seed=18,low=0,phase=0;
 for(let i=0;i<out.length;i++){
  const t=i/hz,n=(seed=seed*16807%2147483647)/1073741824-1,spin=during(t,0,.04,.12,.23),hit=Math.exp(-100*(t%.039));
  low+=.35*(n-low);phase+=(155+245*spin)*2*PI/hz;
  out[i]=during(t,0,.003,.13,.24)*((n-low)*(.055+.33*hit)+low*.16+Math.sin(phase)*(.06+.13*hit));
 }
 return b;
}
// Tread on rough concrete, heard only when the camera drops to ground level.
function rolling(ctx){
 const hz=24000,b=ctx.createBuffer(1,1.08*hz,hz),out=b.getChannelData(0);
 let seed=5,low=0;
 for(let i=0;i<out.length;i++){
  const t=i/hz,n=(seed=seed*16807%2147483647)/1073741824-1;
  low+=.041*(n-low);
  out[i]=during(t,0,.2,1.02,1.08)*(.24+t*t)*(low+.04*Math.sin(t*408)+.026*n);
 }
 return b;
}
// The compressor winds down when the last nut is tight. The portable
// camera instead picks up the shock through its case and a short burst of hiss.
function locationSound(ctx){
 const hz=24000,duration=night?screen(4.4):.48;
 const b=ctx.createBuffer(1,Math.round(duration*hz),hz),out=b.getChannelData(0);
 let seed=127,low=0,phase=0;
 for(let i=0;i<out.length;i++){
  const t=i/hz,n=(seed=seed*16807%2147483647)/1073741824-1;
  low+=.041*(n-low);
  if(night){
   phase+=2*PI*(47+.36*Math.sin(3*t))*(1-.64*rise(t,duration-.53,duration))/hz;
   out[i]=during(t,0,.19,duration-.43,duration)*(.034*Math.sin(phase)+.014*Math.sin(2*phase)+.065*low);
  }else{
   out[i]=Math.exp(-t*12)*(.22*Math.sin(2*PI*t*(112-92*t))+.09*n)+.031*n*during(t,.29,.31,.34,.47);
  }
 }
 return b;
}
export const clips={...(night||onboard?{locationSound}:{}),valve,airGun,rolling,slogan,click,thud,slam,glass,cloth};
export const where={lift:20,gun:-12,road:26};
export const cues=[
 ...(night||onboard?[{t:night?0:HIT,clip:'locationSound',at:night?'lift':null}]:[]),
 {t:.16,clip:'valve',at:'lift'},{t:4.42,clip:'valve',gain:.7,at:'lift'},
 {t:2.96,clip:'click',gain:.46},{t:3.14,clip:'cloth',gain:.6},{t:.14,clip:'cloth'},{t:.87,clip:'thud',gain:.7},...bolts.map(t=>({t,clip:'airGun',at:'gun',gain:night?1:.86})),
 {t:LAND,clip:'thud'},{t:LAND+BOUNCE,clip:'thud',gain:.32},{t:3.54,clip:'slam',gain:.65},{t:4.46,clip:'rolling',at:'road',gain:.57},{t:4.96,clip:'rolling'},{t:4.59,clip:'thud'},{t:HIT-.03,clip:'slam',gain:1.6},
 {t:HIT+.07,clip:'glass',gain:.57},{t:GROUND,clip:'cloth'},{t:STOP,clip:'click'}].map(c=>({...c,t:screen(c.t)})).sort((a,b)=>a.t-b.t);

// The wheel rolls without slipping, diagonally towards the lens. One short bounce on the paving.
const angle=.36,dx=-Math.cos(angle),dz=Math.sin(angle),distance=t=>1.48*Math.max(0,t-2.52);
const lens=[dx*(distance(HIT)+.32),.31,.45+dz*(distance(HIT)+.32)];
const wheelAt=t=>{
 const d=distance(t),drop=clamp((t-2.33)/(LAND-2.33)),s=clamp((t-LAND)/BOUNCE);
 return [dx*d,.28*(1-drop*drop)+HALF_G*BOUNCE*BOUNCE*s*(1-s),.45*rise(t,2.08,2.43)+dz*d];
};
export function view(time){
 const t=action(time),shot=camera(t);
 if(onboard&&t<STOP){
  shot.rec='● REC   00:00:'+String(Math.floor(time)).padStart(2,'0')+':'+String(Math.floor(time*24)%24).padStart(2,'0');
  shot.cracked=t>=HIT;
 }
 return shot;
}
function camera(t){
 const base={roll:0,focus:5,open:.28,steady:0,grade:1,bars:1,away:true,lift:night?.14:.03};
 if(t<1.125){
  const u=rise(t,0,1.125),veil=1-rise(t,0,.16);
  if(night)return {...base,eye:[-2.85+.9*u,.19+.52*u,3.66-.7*u],at:[.67,1.08-.42*u,0],fov:42,veil,focus:3.4};
  if(onboard)return {...base,eye:[-1.42,.12,1.81],at:[.56,1.14-.42*u,.1],fov:60,veil,roll:-.08,focus:2};
  return {...base,eye:[1.15-2.86*u,1.46-.96*u,7.15-2.98*u],at:[.81,1.74-.65*u*u,-.21],fov:36,roll:.045*(1-u),veil:1-rise(t,0,.16)};
 }
 if(t<2.04||t>=3.75&&t<4.46){
  const k=t<2.04?t-1.125:t-3.75,shake=bolts.reduce((a,b)=>a+Math.exp(-Math.abs(t-b)*28),0);
  const fastening=t>3.75;
  if(onboard)return {...base,eye:[-.87,.68+.045*Math.sin(t*7),1.96],at:[.28,.72,.24],fov:42,focus:1.88,roll:-.027+.009*shake};
  if(night&&k<.32)return {...base,eye:[-.72,.37+.56*k,.64],at:[.01,.6,.16],fov:24,focus:.86,open:.72,roll:.09-.027*shake};
  if(fastening)return {...base,eye:[-.42+.29*k,1.21,.93],at:[.028,.63,.1],fov:34,focus:1.03,open:.55,roll:-.045+.02*shake};
  return {...base,eye:[-.68+.2*k,.43+.17*k,1.06],at:[.075,.61+.012*shake,.17],fov:34-5*k,roll:-.085+.014*shake,focus:1.1,open:.6};
 }
 if(t<2.46){
  const u=rise(t,2.1,2.66);
  if(onboard)return {...base,eye:[-1.4,.25,1.63],at:[.21,.69,.27],fov:49,focus:1.95};
  if(night)return {...base,eye:[-.6-.33*u,1.38,1.45],at:[.12,.6,.28],fov:40,focus:1.52};
  return {...base,eye:[-1.31+.8*u,.58+.23*u,1.95],at:[.17-.26*u,.69,.25],fov:39,roll:.03,focus:1.9};
 }
 // Cut down to the contact patch just before the tyre lands.
 if(t>=2.86&&t<3.04&&!onboard){
  const u=rise(t,2.86,3.04);
  return {...base,eye:[-.22+.27*u,.53+.14*u,.94],at:[.018,.61,.018],fov:30,focus:.93,open:.7};
 }
 if(t<3.04){
  const [x,y,z]=wheelAt(t),u=rise(t,2.46,3.04);
  if(onboard)return {...base,eye:[x-.84,.18+.18*y,z+.64],at:[x,.34+y,z],fov:51,roll:-.16*u,focus:1};
  return {...base,eye:[-.68+x*.72,.085+.055*u,1.34],at:[x-.06,.24+.4*y,z],fov:36,
   focus:1.04-.29*u,open:.46,roll:.04*(1-u)};
 }
 if(t<3.75){
  const u=rise(t,3.04,3.64);
  if(onboard)return {...base,eye:[-1.2,.26,1.9],at:[.09,.61,.17],fov:37,focus:2.1};
  if(night)return {...base,eye:[-1.42+.41*u,.64+.16*u,.96],at:[-.18+.18*u,.48+.17*u,.24],fov:42,focus:1.25,open:.62};
  return {...base,eye:[-1.4,.51+.16*u,1.37],at:[-.12,.46+.16*u,.27],fov:37,roll:.09*(1-u),focus:1.55,open:.56};
 }
 // Track beside the rim, then let the wheel overtake the camera and fill the lens.
 if(t<4.96){
  const [x,,z]=wheelAt(t),u=rise(t,4.46,4.96);
  if(onboard)return {...base,eye:[x-.72,.22,z+.51],at:[x,.34,z],fov:57,roll:-.24-.55*Math.sin(u*PI),focus:.78};
  if(night)return {...base,eye:[x-.66,.71-.54*u,z+1.33],at:[x+.2,.39,z],fov:39,focus:1.48};
  return {...base,eye:[x-1.08+.36*u,.16-.06*u,z+.76],at:[x-.1,.32,z],
   fov:39+4*u,focus:1.23-.29*u,open:.42,roll:-.06*u};
 }
 if(t<HIT){
  const u=rise(t,4.96,HIT),[x,y,z]=wheelAt(t);
  return {...base,eye:[lens[0],lens[1],lens[2]+.32*(1-u)],at:[x+.35*(1-u),y+.32+.1*(1-u),z],fov:49+10*u,focus:Math.max(.24,Math.hypot(x-lens[0],z-lens[2]-.32*(1-u))-.28),open:.16};
 }
 if(t<GROUND){
  const u=(t-HIT)/(GROUND-HIT);
  return {...base,eye:[lens[0]-.45*u,.31+.24*Math.sin(PI*u)-.18*u,lens[2]+.43*u],at:[0,1.2+5*u,-1],fov:61,roll:-1.12*u*u,veil:1-rise(t,HIT+.04,HIT+.16)};
 }
 const lean=rise(t,GROUND,6.36),settle=(1-lean)*Math.exp(-10*(t-GROUND))*Math.sin(38*(t-GROUND));
 return {...base,eye:[-1.5,.105+.046*Math.abs(settle),1.45],at:[-1.04,.96,.51],fov:50-(onboard?12:night?23:20)*lean,roll:(onboard?-.47:night?-.13:-.27)+.19*settle,focus:1.16,open:.48,veil:t>=STOP+1.5?1:0};
}

// A yellow impact wrench with a long steel socket, and the disc left behind the wheel.
function equipment(radius){
 const props=new T.Group(),gun=new T.Group(),hub=new T.Group(),lift=new T.Group(),cap=new T.Group();
 props.add(gun,hub,lift,cap);
 const metal=color=>new T.MeshPhongMaterial({color,specular:0x585858,shininess:62,emissive:color,emissiveIntensity:.13});
 const yellow=metal(0xffbb08),black=metal(0x17181c),steel=metal(0xb7b9ba),red=metal(0xc53222);
 const add=(parent,g,m,x,y,z)=>{
  const o=new T.Mesh(g,m);o.position.set(x,y,z);o.userData.moves=o.castShadow=o.receiveShadow=true;parent.add(o);return o;
 };
 const box=(to,m,w,h,d,x,y,z)=>add(to,new T.BoxGeometry(w,h,d),m,x,y,z);
 const cyl=(to,m,r,d,z,x=0,y=0,n=28)=>add(to,new T.CylinderGeometry(r,r,d,n).rotateX(PI/2),m,x,y,z);
 // The origin is at the middle of the grip. The tool points along -Z.
 cyl(gun,yellow,.054,.14,0,0,.102);cyl(gun,black,.052,.025,.078,0,.102);
 cyl(gun,black,.047,.05,-.092,0,.102);cyl(gun,steel,.025,.054,-.138,0,.102);
 cyl(gun,black,.014,.051,-.18,0,.102,8);cyl(gun,steel,.019,.042,-.222,0,.102,10);
 box(gun,black,.043,.15,.046,0,0,0);box(gun,red,.032,.031,.013,0,.033,-.027);
 box(gun,yellow,.074,.025,.113,0,-.071,0);box(gun,black,.081,.044,.126,0,-.10,0);
 for(const side of [-1,1])for(let i=0;i<4;i++)box(gun,black,.003,.044,.006,side*.052,.102,.008+i*.014);
 // Socket collar, rubber bumper and battery release.
 cyl(gun,black,.055,.014,-.062,0,.102);
 cyl(gun,steel,.017,.007,-.17,0,.102);
 box(gun,red,.042,.016,.009,0,-.093,-.064);
 for(const side of [-1,1]){
  box(gun,black,.004,.026,.057,side*.052,.102,-.019);
  for(let i=0;i<3;i++)box(gun,yellow,.005,.014,.004,side*.053,.102,-.032+.012*i).rotation.x=.38;
 }
 // The friction band is ground in circles. Bake the directional glints and
 // scoring into vertex colours so no texture has to load for the insert.
 cyl(hub,black,.155,.05,-.036,0,0,64);cyl(hub,steel,.15,.012,-.005,0,0,64);cyl(hub,black,.062,.047,.017);
 const band=new T.RingGeometry(.064,.148,96,63),pos=band.attributes.position;
 const colors=new T.BufferAttribute(new Float32Array(pos.count*3),3);
 for(let i=0;i<pos.count;i++){
  const a=Math.atan2(pos.getY(i),pos.getX(i)),j=Math.floor(i/97);
  const c=.33+.22*Math.cos(2*a+.41)+.18*Math.cos(4*a)+.06*Math.sin(j*17)+.05*Math.cos(j*7);
  colors.setXYZ(i,c,c*1.03,c*1.07);
 }
 band.setAttribute('color',colors);
 add(hub,band,new T.MeshPhongMaterial({vertexColors:true,shininess:26}),0,0,.00115);
 for(let i=0;i<5;i++)cyl(hub,steel,.008,.035,.05,.046*Math.sin(2*i*PI/5),.046*Math.cos(2*i*PI/5),6);
 const iron=metal(0x747579);
 for(let i=0;i<18;i++){
  const a=i*PI/9;
  for(const r of [.107,.124])cyl(hub,black,.0038,.001,.0013,r*Math.cos(a+r),r*Math.sin(a+r),8);
 }
 cyl(hub,iron,.032,.009,.045);cyl(hub,steel,.019,.014,.052,0,0,6);
 for(const y of [-.008,.084])cyl(hub,steel,.009,.01,.05,.12,y,6);
 for(const r of [.079,.085,.133,.144])add(hub,new T.TorusGeometry(r,.0012,5,48),iron,0,0,.001);
 const caliper=add(hub,new RoundedBoxGeometry(.068,.135,.066,3,.014),red,.122,.037,.012);
 caliper.rotation.z=.24;
 for(const y of [-.023,0,.023])box(caliper,black,.034,.007,.003,0,y,.033);
 for(const y of [-.008,.084])add(hub,new T.TorusGeometry(.01,.002,6,16),iron,.12,y,.048);
 // A sheathed brake line curving back into the arch.
 const line=new T.CatmullRomCurve3([v(.145,.076,-.025),v(.18,.15,-.045),v(.12,.198,-.092),v(.04,.25,-.13)]);
 add(hub,new T.TubeGeometry(line,18,.006,7),black,0,0,0);
 for(const z of [-.08,-1.34]){
  box(lift,black,1.56,.06,.33,1.22,.04,z);
  box(lift,yellow,1.46,.06,.27,1.22,.51,z);
  for(const s of [-1,1])box(lift,red,1.17,.085,.12,1.22,.27,z+s*.068).rotation.z=s*.39;
 }
 // Fresh stripes on the tread, visible as he lifts the replacement onto the hub.
 const stripes=new T.Group();props.add(stripes);
 for(const [color,z] of [[yellow,-.033],[yellow,.022],[red,.039]])add(stripes,new T.CylinderGeometry(radius+.004,radius+.004,.008,64,1,true).rotateX(PI/2),color,0,0,z);
 // The shop colours and a little winged wheel on his cap.
 add(cap,new T.SphereGeometry(1,28,12,0,2*PI,0,PI/2),yellow,0,.066,-.09).scale.set(.103,.091,.124);
 add(cap,new T.CylinderGeometry(.103,.099,.022,28),black,0,.055,-.09).scale.z=1.21;
 add(cap,new T.SphereGeometry(1,20,8),black,0,.05,.037).scale.set(.096,.006,.066);
 add(cap,new T.SphereGeometry(.008,12,8),black,0,.157,-.09);
 add(cap,new T.TorusGeometry(.016,.006,8,24),black,.004,.094,.03).rotation.x=-.44;
 for(let i=0;i<3;i++)box(cap,black,.03-i*.006,.004,.005,-.026,.105-i*.009,.019+i*.004);
 const feet=shade(1.02,.92),patch=shade(.52,.38,.84);props.add(feet,patch);
 // A few grains of grit kicked sideways by the two impacts. Evaluate from
 // the shot clock so scrubbing backwards gives the same positions.
 const grit=new T.InstancedMesh(new T.IcosahedronGeometry(1),metal(0xa58e74),28);
 grit.frustumCulled=false;grit.userData.moves=true;props.add(grit);
 const grain=new T.Object3D();
 function scatter(t,floor){
  grit.visible=t>=LAND&&t<3.04;
  if(!grit.visible)return;
  for(let i=0;i<grit.count;i++){
   const second=i>=20,start=LAND+(second?BOUNCE:0),elapsed=t-start;
   const [x,,z]=wheelAt(start),side=i%2?1:-1,size=.003+.004*(i%7)/6;
   const speed=(second ? .42 : .76)*(1+.12*(i%6)),dt=clamp(elapsed*HALF_G/speed)*speed/HALF_G;
   const a=x+.045*Math.sin(i*7)+dt*.57*Math.cos(i*4),b=z+side*(.064+dt*(.35+.09*(i%5)));
   grain.position.set(a,floor(a,b)+.02+size+dt*(speed-HALF_G*dt),b);
   grain.rotation.set(i,dt*22,i+dt*13);
   grain.scale.set(1.34,.72,1).multiplyScalar(elapsed<0?0:size);
   grain.updateMatrix();grit.setMatrixAt(i,grain.matrix);
  }
  grit.instanceMatrix.needsUpdate=true;
 }
 return {props,gun,hub,lift,cap,feet,patch,stripes,scatter,grit};
}

export async function build({vehicle,services,floor}){
 const index=team.findIndex(p=>p.name==='Klāvs'),profile=team[index];
 const {actor}=await portraitActor(index,profile,{groom:(...args)=>groom(index,...args),badge:'KLĀVS'});
 actor.group.name=profile.name;
 const {kind,look}=vehicle(),rig=puppet(actor);
 const set=new T.Group(),car=makeCar(kind,{remote:true,...look});
 const {pivot,rolling}=car.wheels.find(w=>w.front&&w.pivot.position.x<0),p=pivot.position,tools=equipment(p.y);
 car.group.rotation.y=PI/2;car.group.position.set(-p.z,0,p.x);
 const shadow=car.group.children.find(o=>o.userData.contactShadow);
 // Keep the original rim. On the loose wheel the tyres are no longer clipped to the arch.
 const wheel=rolling.clone(),loose=new T.Group(),rubber=[];
 wheel.position.set(0,0,0);wheel.rotation.set(0,PI/2,0);
 wheel.traverse(o=>{if(o.material?.userData.follow){o.material=o.material.clone();rubber.push(o.material)}});
 loose.add(wheel);
 const u=-2.1,ahead=.55,[x,z]=spot(shop,u,ahead),y=floor(x,z);
 set.name='Aina · '+title;set.position.set(x,y,z);set.rotation.y=-shop.dir;
 set.add(car.group,actor.group,tools.props,loose);
 // Bounce off the paving under his chin without adding another light to the entire town.
 actor.group.traverse(o=>{
  if(/skin|hair/.test(o.name))o.receiveShadow=false;
  if(/skin|clothes/.test(o.name)){
   const m=o.material;m.emissiveMap=m.map;m.emissive.setRGB(.43,.36,.31);
  }
 });
 let disposed=false;
 const stage={...tools,set,actor,rig,car,shadow,pivot,loose,radius:p.y,services,star:[actor.group,tools.cap],
  floor(a,b){return floor(...spot(shop,u+a,ahead-b))-y},
  fix(){set.updateMatrixWorld(true)},
  leave(){stage.dispose()},
  dispose(){
   if(disposed)return;disposed=true;set.removeFromParent();actor.dispose();car.dispose();tools.grit.dispose();
   for(const m of rubber)m.dispose();
   const materials=new Set();tools.props.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)materials.add(o.material)});
   for(const m of materials)m.dispose();
  }};
 bay(tools.props,stage.floor,night);
 return stage;
}

// Short head turn captured from a single view. Relative yaw, downward
// pitch and roll in radians, smoothed and timed to the opening word. The shoulders
// follow a little later. Keep the rig aiming the eyes at the fallen lens.
const reaction=keyed([
 [6.16,0,0,0],[6.31,-.015,.004,.008,'go'],[6.44,.084,-.023,.034,'go'],
 [6.57,.14,.044,.048,'go'],[6.69,.16,.102,-.019,'go'],[6.75,.17,.105,-.054,'go'],
 [6.85,.19,.012,.005,'go'],[6.96,.122,-.031,.028,'go'],[7.08,.065,-.009,.019,'go'],
 [7.28,0,0,.053],[7.81,-.055,.024,.016],[8.18,-.034,-.025,-.013],
 [8.44,.023,.042,.006,'go'],[8.75,.038,.004,.028],[STOP,0,0,.053]
]);
// His hips stay over the same two boots until the cut to the fallen camera.
const stance=keyed([[0,.74,.92,.72,-2.36],[1.18,.63,.47,.68,-2.30],[2.12,.64,.48,.64,-2.30],
 [2.54,.47,.44,.81,-1.92],[3.22,.41,.42,.78,-1.94],[3.8,.63,.47,.68,-2.3],
 [4.42,.64,.48,.66,-2.3],[5.3,.68,.88,.72,-1.48]]);
export function pose(time,stage){
 const t=Math.min(action(time),STOP),{actor,rig,car,radius:r,shadow,gun,hub,lift,cap,feet,patch,loose,pivot,floor}=stage;
 stage.services.hide();
 const height=.28*during(t,.16,.96,4.42,4.75),h=r+height+.02;
 car.group.position.y=height+.02;shadow.position.y=.012-height;shadow.material.opacity=1-height;
 lift.scale.y=(height+.17)/.54;
 const out=t>=2.08&&t<3.64;
 pivot.visible=!out;hub.visible=out;hub.position.y=h;
 const old=t<3.04||t>=4.46,k=1-rise(t,3.17,3.64);
 const [wx,up,wz]=old?wheelAt(t):[-.26*k,.28*(1-k),.48*k],wy=r+.02+up+floor(wx,wz);
 loose.visible=(out||t>=4.46)&&t<HIT;
 loose.position.set(wx,wy,wz);loose.rotation.set(0,old?angle*rise(t,2.31,2.58):.32*k,old?distance(t)/r:-.85*k,'YXZ');
 const {stripes}=stage;stripes.visible=t>=3.04;
 if(!old){stripes.position.copy(loose.position);stripes.rotation.copy(loose.rotation)}
 else{stripes.position.set(0,h,0);stripes.rotation.set(0,0,0)}
 stage.scatter(t,floor);
 patch.rotation.y=loose.rotation.y;
 patch.scale.set(1+up,1,1+up);
 patch.visible=loose.visible;patch.position.set(wx,.03+floor(wx,wz),wz);patch.material.opacity=.9-2.3*up;
 const fallen=t>=GROUND,lean=rise(t,GROUND,6.38),startle=during(t,HIT,HIT+.08,HIT+.14,GROUND);
 const [x,y,z,yaw]=fallen?[-.82,1-.49*lean,.19,-.45]:stance(t);
 const bend=fallen?.28+.62*lean:.18+.36*during(t,.48,1.08,4.42,5.1);
 const look=rise(t,4.33,4.85),nod=during(t,6.48,6.64,6.72,7.02);
 const [turn,dip,tilt]=reaction(t);
 const head=fallen?turned(-.51+turn,.94-.15*lean+dip,.11-.18*lean+tilt):turned(mix(yaw,-1.16,look),.64-.24*look-.16*startle,-.06);
 const [follow]=reaction(t-.085);
 const chest=turned(yaw+.24*follow,bend),hips=turned(yaw,bend*.35);
 const shoes=[1,-1].map(s=>fallen?{x:x+s*.26,z:z+.14,yaw:yaw+s*.26,lift:0}:
  {x:.51-s*.21,z:.61+s*.22,yaw:-2.2+s*.43,lift:0,roll:s<0?.36:0});
 // The left hand holds the wrench. The right guides the top of the tyre as he pulls it off and sets the new one on.
 const fire=bolts.reduce((a,b)=>a+Math.exp(-Math.abs(t-b)*18),0),a=2*PI/5*2*bolts.reduce((n,b)=>n+rise(t,b+.048,b+.12),0);
 const back=1-during(t,.71,1.18,1.96,2.36)-during(t,3.42,3.8,4.4,4.66);
 const grip=v(.046*Math.sin(a),h-.102+.046*Math.cos(a),.34+.012*fire+.025*Math.sin(2.5*a)**2).lerp(v(x-.28,y+.05,z+.36),back);
 const left={at:grip.clone().add(v(.066,.012,.057)).toArray(),pole:[x+.03,y-.12,z+.58],f:[-.92,-.1,-.38],palm:[.36,0,-.93],curl:.86,reach:.35};
 const guide=during(t,.62,1.09,4.45,4.84),reach=during(t,2,2.18,2.59,2.88)+during(t,3.02,3.16,3.64,3.8);
 const hand=v(x+.17,y+.02,z-.27).lerp(v(.135+reach*wx,mix(h,wy,reach)+r+.033,.055+reach*wz),guide);
 const right={at:hand.toArray(),pole:[x+.24,.89,.24],f:[-.94,-.11,-.22],palm:[.09,-1,.12],curl:.14,reach:.29};
 if(fallen)for(const [s,arm] of [[1,left],[-1,right]]){
  arm.at=[x+s*.37-.16,y-.01,z+.37];arm.pole=[x+s*.54,y+.2,z];arm.f=[-.16,-1,.1];arm.palm=[-s,0,-.25];arm.curl=.27;
 }
 rig.pose({chest,hips,head,at:v(x,y,z),feet:shoes,knees:.37,floor,left,right});
 gun.visible=!fallen;gun.position.copy(rig.grip('Left',.081,.032));gun.rotation.set(-.83*back,0,.052*fire);
 cap.position.copy(rig.eyes());cap.quaternion.copy(rig.skull());
 actor.look(...rig.towards(fallen?v(-1.5,.105,1.45):look?v(wx,wy,wz):v(0,h,0)));
 actor.face({...mouth('klavs',time),squint:.3-.3*look+.35*nod,blink:during(t,5.5,5.55,5.61,5.74)+during(t,6.19,6.23,6.28,6.35),
  browUp:fallen?.42:.72*look,smile:.58*rise(t,8.75,STOP),browDown:.3*(1-look)});
 feet.position.set(x,floor(x,z)+.023,z);
}
