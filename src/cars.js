import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {assembly,buildDash,contactShadow,enamel,lacquer,makeClassic,paintedLabel,plain,plate} from './car.js';
import {detail,artwork,coachwork,deckGeometry,deckHeight,deckZ,roofGrid,shell,sideY,sideZ,wallGeometry,wallY} from './bodywork.js';

import {light} from './device.js';
import {golfWheel,golfRubber} from './golf-wheels.js';
import {bmwTyres,finishRubber} from './bmw-tyres.js';
import {finish} from './car-finish.js';
import {aperture,vents,golfBand,golfSkin,golfFinish,golfNose,golfBadges} from './golf-body.js';
import {importedBody,ready} from './imported.js';
import {estateBody,estatePart} from './estate.js';
import {e91,touringDeck,touringRoof,touringSide,touringTrim,touringWall} from './touring.js';
import {fitVehicle,models} from './vehicle-fit.js';

const pi=Math.PI,clamp=T.MathUtils.clamp;
// Round parts of the simplified model need far fewer sides.
const sides=n=>detail.grid<1?Math.max(6,Math.round(n*.3)):n;
export const garage=[
 {id:'bmw',name:'BMW E46',detail:'Aizmugures piedziņa'},
 {id:'golf',name:'VW Golf 4',detail:'Priekšas piedziņa'},
 {id:'classic',name:'Sarkanais',detail:'Līdzšinējais auto'},
 {id:'xc60',name:'Volvo XC60 D4',detail:'2,0 l dīzelis · priekšpiedziņa'},
 {id:'e91',name:'BMW E91',detail:'Universālis · aizmugures piedziņa',color:'#5d6a72',plate:'E91 320D'},
 {id:'e46t',name:'BMW E46 Touring',detail:'Melns universālis · aizmugures piedziņa',color:'#0b0c0e',plate:'TOURING'},
 {id:'cls500',name:'Mercedes-Benz CLS 500',detail:'C219 · 5,0 l V8 · benzīns'},
 {id:'t5',name:'VW T5 Doka',detail:'2,0 TDI · krava · kabīne +30 cm'}
];
// Stable identifiers let the offline viewer open the same finish in town.
export const bmwPaints=[
 {id:'zils',color:'#253969',name:'Topāza zils'},
 {id:'sudrabs',color:'#858b97',name:'Titāna sudrabs'},
 {id:'sarkans',color:'#781e23',name:'Rubīnsarkans'},
 {id:'melns',color:'#1e232b',name:'Grafīta melns'}
];

// Dimensions follow the factory length, width, height and wheelbase:
// E46 saloon 4.471 x 1.739 x 1.415 / 2.725, Golf 4 4.149 x 1.735 x 1.444 / 2.511.
const step=T.MathUtils.smoothstep;
const bmw={
 // Where the number plates of the finished model go: height, z, turn, tilt.
 plates:[[.431,-2.085,pi,-.012],[.763,2.26,0,-.091]],
 color:bmwPaints[0].color,flake:.35,coat:.085,shine:800,crease:.80,dome:.017,fold:[.33,.26],lip:.05,crown:6,nose:.42,flare:.021,plate:'BEMBIS',dial:260,axles:[-1.3625,1.3625],radius:.32,arch:.36,track:.744,
 plan:[[0,-2.11],[.35,-2.095],[.6,-2.045],[.735,-1.95],[.812,-1.79],[.848,-1.45],[.86,-1],[.8665,-.2],[.866,.6],[.858,1.3],[.84,1.8],[.795,2.12],[.70,2.275],[.5,2.335],[.25,2.356],[0,2.36]],
 front:[[.16,.075],[.23,.012],[.33,0],[.52,0],[.555,.03],[.62,.042],[.735,.082]],
 side:[[.16,.055],[.235,.03],[.27,.012],[.42,.008],[.56,0],[.68,.006],[.775,.012],[.80,.002],[.822,.013],[.88,.024],[.97,.042]],
 rear:[[.16,.09],[.25,.03],[.30,.012],[.37,.004],[.585,0],[.625,.036],[.8,.038],[.94,.052],[1.02,.062]],
 shoulder:[[-2.11,.722],[-1.93,.734],[-1.8,.760],[-1.5,.826],[-1,.888],[-.7,.905],[-.4,.908],[.3,.92],[1.2,.950],[1.75,.992],[2.05,1.006],[2.25,1.006],[2.36,1.0]],
 deck:[[-2.11,.722],[-2.0,.782],[-1.8,.846],[-1.5,.9],[-1.2,.938],[-.9,.968],[-.5,.99],[1.5,1.03],[1.9,1.032],[2.15,1.032],[2.25,1.042],[2.31,1.04],[2.36,1.0]],
 sill:[[-2.1,.185],[-1.7,.2],[1.7,.2],[2.36,.27]],lean:.54,cowl:-.60,boot:1.42,
 silhouette:[[-.98,.955,-.72,.905],[-.62,1.15,-.44,1.11],[-.29,1.335,-.15,1.302],[-.07,1.388,.05,1.348],[.33,1.415,.35,1.375],[.74,1.404,.72,1.364],[1.05,1.354,.99,1.316],[1.35,1.222,1.26,1.188],[1.63,1.066,1.54,1.04],[1.80,1.012,1.78,.968]],
 // The kidneys stand on a raised centre that runs into the bonnet; the plate sits in a hollow of the boot lid.
 relief(x,z,y){
  if(z<-1.9)return .012*(1-step(x,.31,.40))*step(y,.52,.56);
  if(z>2.2)return -.012*(1-step(x,.33,.42))*step(y,.645,.675)*(1-step(y,.835,.85));
  return 0;
 }
};
// Side view traced from a scale drawing of the Mk4: upright tailgate, long roof, short sloping nose above a proud bumper.
const golf={
 color:'#92989f',flake:.74,coat:.1,shine:410,nose:.205,dome:.006,fold:[.397,.175],flare:.017,fillet:.031,plate:'GOLFS',dial:240,axles:[-1.2555,1.2555],radius:.317,arch:.361,track:.75,
 plan:[[0,-2.125],[.21,-2.12],[.45,-2.094],[.598,-2.049],[.706,-1.978],[.785,-1.853],[.823,-1.69],[.845,-1.43],[.855,-1],[.864,-.2],[.864,.58],[.857,1.3],[.837,1.65],[.805,1.823],[.728,1.94],[.63,1.995],[.45,2.018],[.22,2.026],[0,2.03]],
 front:[[.16,.057],[.204,.033],[.259,.023],[.365,.010],[.458,.003],[.520,0],[.568,.005],[.598,.028],[.62,.043],[.705,.059],[.765,.077],[.82,.094]],
 side:[[.16,.043],[.21,.026],[.245,.017],[.29,.020],[.425,.009],[.551,.004],[.612,.004],[.76,.008],[.846,.016],[.874,.018],[.94,.035],[1,.062]],
 rear:[[.16,.106],[.25,.056],[.34,.028],[.46,.009],[.581,0],[.621,.008],[.655,.048],[.677,.078],[.72,.083],[.92,.109],[1,.134]],
 shoulder:[[-2.125,.769],[-2.04,.778],[-1.95,.797],[-1.8,.834],[-1.5,.9],[-1.16,.942],[-.87,.938],[-.68,.928],[-.32,.924],[.42,.938],[1.2,.959],[1.63,.98],[2.03,.984]],
 deck:[[-2.125,.769],[-1.98,.792],[-1.88,.837],[-1.58,.902],[-1.16,.966],[-.9,.984],[-.5,1.002],[1.7,.999],[2.03,.984]],
 sill:[[-2.125,.166],[-1.86,.19],[-1.655,.205],[1.55,.205],[1.88,.231],[2.03,.25]],lean:.394,cowl:-.60,boot:1.68,
 silhouette:[[-1.015,.982,-.82,.935],[-.674,1.184,-.54,1.13],[-.343,1.362,-.246,1.306],[-.128,1.415,-.071,1.358],[.31,1.444,.33,1.394],[.936,1.433,.93,1.386],[1.364,1.405,1.34,1.358],[1.518,1.378,1.455,1.318],[1.714,1.196,1.61,1.162],[1.878,.992,1.754,.986]],
 relief(x,z,y){
  if(z>1.85)return -.018*(1-step(x,.27,.325))*step(y,.391,.435)*(1-step(y,.561,.598));
  if(z< -1.96)return -.008*(1-step(x,.32,.39))*step(y,.596,.616)*(1-step(y,.719,.753));
  return 0;
 }
};

const kidneyShape=[[.036,.575],[.026,.61],[.023,.66],[.030,.691],[.055,.704],[.14,.709],[.25,.707],[.295,.696],[.311,.668],[.303,.63],[.281,.588],[.245,.556],[.2,.547],[.12,.546],[.066,.551]];
function wallArt(body,kind){
 const {length:L,sz,spec}=body,A=artwork(4096,1024,0,L,...wallY,spec.color);
 const {fill,line,sketch,disc,rect,gap,gradient,clip}=A,back=x=>L-x,Z=(list)=>list.map(([z,y])=>[sz(z),y]),R=l=>l.map(([x,y])=>[back(x),y]);
 // Baked shade below the waist crease and at the sills.
 A.ctx.fillStyle=gradient(0,.16,0,1,[[0,'#00000078'],[.13,'#00000028'],[.3,'#00000000'],[.7,'#ffffff08'],[.725,kind==='bmw'?'#00000020':'#00000008'],[.8,'#00000000'],[1,'#ffffff10']]);
 A.ctx.fillRect(0,.1,L,1);
 const circle=(x,y,r)=>Array.from({length:32},(_,i)=>[x+r*Math.cos(i*pi/16),y+r*Math.sin(i*pi/16)]);
 // Open reflector: a silvered bowl that shows the sky at the bottom and the road on top.
 const reflector=(x,y,r)=>{
  disc(x,y,r*1.07,'#15191c',.5);
  fill(circle(x,y,r),gradient(0,y-r,0,y+r,[[0,'#bcc5ca'],[.3,'#8a959b'],[.5,'#4b555b'],[.7,'#3a4349'],[1,'#8f9aa0']]),.7,{lamp:.65});
  for(let i=0;i<16;i++){const a=i*pi/8+.1;sketch([[x+r*.5*Math.cos(a),y+r*.5*Math.sin(a)],[x+r*.95*Math.cos(a),y+r*.95*Math.sin(a)]],i%2?'#ffffff18':'#10161a20',.004)}
  disc(x,y,r*.36,'#262d32',.7,{lamp:1});disc(x-r*.04,y+r*.07,r*.15,'#c9d2d6',.8,{lamp:1});
  line(circle(x,y,r),'#c3ccd0',.003,.8,{close:true});
 };
 // Projector: a glass ball in a black collar.
 const projector=(x,y,r)=>{
  disc(x,y,r*1.08,'#0b0d10',.5);line(circle(x,y,r*.98),'#8f999f',.004,.8,{close:true});
  disc(x,y,r*.84,'#171c21',.7,{lamp:.3});line(circle(x,y,r*.72),'#9aa5ab',.0045,.8,{close:true});
  fill(circle(x,y,r*.6),gradient(0,y-r*.6,0,y+r*.6,[[0,'#6f808a'],[.45,'#2b353b'],[.55,'#12181c'],[1,'#47565f']]),.8,{lamp:.9});
  disc(x-r*.2,y+r*.25,r*.1,'#dbe4e8',.8,{lamp:1});
 };
 if(kind==='bmw'){
  // Kidneys: black openings with fine vertical bars.
  fill(kidneyShape,'#030405',.04,{soft:true});
  clip(kidneyShape,true,()=>{
   for(let i=0;i<12;i++){const x=.040+i*.0232;line([[x+.004,.52],[x+.007,.74]],'#0b0d0f',.011,.05);line([[x,.53],[x+.003,.72]],'#6a7379',.0026,.2)}
   A.ctx.fillStyle=gradient(0,.66,0,.71,[[0,'#00000000'],[1,'#000000d0']]);A.ctx.fillRect(0,.6,.4,.12);
  });
  // Facelift headlamp: two round lights behind one clear glass whose lower edge follows them,
  // drawn up at the outer end around the clear indicator.
  const lamp=[[.336,.603],[.352,.638],[.388,.674],[.445,.697],[.53,.708],[.66,.713],[.80,.720],[.89,.720],[.945,.706],[.968,.683],[.948,.654],[.89,.628],[.82,.606],[.74,.591],[.665,.584],[.60,.587],[.553,.596],[.505,.589],[.44,.583],[.375,.586]];
  fill(lamp,gradient(0,.58,0,.72,[[0,'#4c565c'],[.3,'#272e33'],[.75,'#1b2024'],[1,'#0d1013']]),.8,{soft:true});
  clip(lamp,true,()=>{
   fill([[.33,.57],[.36,.65],[.42,.70],[.44,.70],[.385,.64],[.37,.57]],'#343d43',.8,{lamp:.03});
   reflector(.480,.643,.047);projector(.625,.647,.055);
   // Clear indicator with fine flutes and an amber bulb behind them.
   fill([[.700,.56],[.722,.62],[.732,.73],[1.05,.73],[1.05,.56]],gradient(0,.59,0,.72,[[0,'#6d777c'],[.5,'#a2abaf'],[1,'#5d676d']]),.8,{lamp:.05});
   disc(.805,.668,.022,'#c08a4c',.8,{lamp:.05});
   for(let i=0;i<28;i++)sketch([[.712+i*.0095,.56],[.734+i*.0095,.73]],i%2?'#f4f8f940':'#3a444a48',.0028);
   line([[.696,.56],[.720,.62],[.730,.73]],'#14181c',.010,.5);
   A.ctx.fillStyle=gradient(.4,.72,.52,.57,[[0,'#ffffff2c'],[.45,'#ffffff10'],[.5,'#ffffff00'],[1,'#ffffff00']]);A.ctx.fillRect(.3,.54,.8,.2);
  });
  line(lamp,'#04060a',.008,.2,{soft:true,close:true});
  // Bonnet and wing shut lines around the lamp.
  gap([[.330,.604],[.326,.57],[.318,.548]]);
  line([[0,.536],[.3,.537],[.6,.545],[.9,.556],[sz(-1.69),.575]],'#04050a',.009,.1,{soft:true});
  // M bumper: honeycomb intake, brake ducts and round fog lamps.
  const mesh=[[-.05,.228],[.31,.236],[.35,.262],[.385,.345],[.37,.355],[-.05,.36]];
  fill(mesh,'#060708',.1);
  clip(mesh,false,()=>{for(let i=-14;i<34;i++){line([[i*.022,.21],[i*.022+.16,.37]],'#2f353b',.0036,.4);line([[i*.022+.16,.21],[i*.022,.37]],'#2f353b',.0036,.4)}});
  line([[-.02,.224],[.31,.232],[.355,.26]],'#ffffff38',.007,.7,{soft:true});
  const duct=[[.435,.248],[.475,.322],[.51,.350],[.60,.357],[.70,.357],[.765,.345],[.79,.30],[.77,.255],[.70,.243]];
  fill(duct,'#050608',.08,{soft:true});line([[.435,.243],[.70,.237],[.78,.252]],'#ffffff38',.007,.7,{soft:true});
  disc(.708,.301,.062,'#111418',.4);disc(.708,.301,.054,'#aab2b6',.8,{lamp:.03});
  fill(circle(.708,.301,.048),gradient(0,.253,0,.349,[[0,'#c9d1d4'],[.5,'#6c777d'],[1,'#aab3b7']]),.8,{lamp:.05});
  for(let i=0;i<7;i++)sketch([[.672+i*.012,.262],[.672+i*.012,.34]],'#e8eef150',.003);
  line([[0,.205],[.5,.21],[.8,.225],[1.0,.24]],'#00000090',.012,.2,{soft:true});
  // Flanks: front door, rear door that follows the wheel arch, sill.
  gap(Z([[-.755,.90],[-.775,.72],[-.765,.45],[-.74,.27],[-.62,.235]]));
  gap(Z([[.335,.93],[.335,.5],[.325,.27],[.24,.235]]));
  gap(Z([[1.235,.945],[1.225,.86],[1.13,.74],[1.02,.6],[.95,.42],[.91,.27],[.81,.235]]));
  gap(Z([[-.92,.275],[0,.27],[.90,.275]]),false);
  fill(Z([[-1.02,.752],[-.90,.765],[-.89,.784],[-.96,.788],[-1.02,.778]]),'#c9cfd0',.8,{soft:true});
  line(Z([[-1.02,.752],[-.90,.765],[-.89,.784],[-.96,.788],[-1.02,.778]]),'#05070b',.004,.2,{soft:true,close:true});
  for(const z of [.17,1.0]){disc(sz(z)+.01,.80,.062,'#02040aa8',.5,{ry:.034});disc(sz(z)+.01,.776,.05,'#ffffff18',.6,{ry:.01})}
  gap(Z([[1.44,.70],[1.61,.70],[1.62,.86],[1.45,.86]]),true,true);
  // Rear lamps: red wrap over the wing, clear band with the indicator and reversing light, red below.
  // The boot shut line meets the lamp half a metre from the centre.
  const lampOuter=R([[.478,.668],[.512,.79],[.548,.905],[.63,.910],[.70,.902],[.74,.887],[.778,.862],[.815,.830],[.85,.798],[.882,.768],[.906,.738],[.915,.705],[.907,.680],[.88,.664],[.70,.662]]);
  const lampInner=R([[.468,.668],[.507,.812],[.42,.815],[.385,.80],[.366,.758],[.362,.70],[.385,.668]]);
  const cells=(tint,y0,y1)=>{for(let i=0;i<34;i++)sketch(R([[.34+i*.02,y0],[.34+i*.02,y1]]),tint,.003)};
  fill(lampOuter,'#a90d18',.5,{brake:.85});
  clip(lampOuter,false,()=>{
   A.ctx.fillStyle=gradient(0,.66,0,.92,[[0,'#ff3a2e30'],[.35,'#ff5a4838'],[.45,'#00000000'],[.7,'#2a000840'],[1,'#ff6a5a40']]);A.ctx.fillRect(back(1.1),.6,1,.4);
   fill(R([[.4,.772],[.4,.822],[1.1,.822],[1.1,.772]]),'#c6bfbd',.5,{lamp:.02});
   cells('#ffffff40',.772,.822);
   for(let i=0;i<6;i++)sketch(R([[.4,.675+i*.018],[1.1,.675+i*.018]]),'#50000838',.003);
  });
  fill(lampInner,'#a90d18',.5,{brake:.35});
  clip(lampInner,false,()=>{
   fill(R([[.3,.772],[.3,.83],[.6,.83],[.6,.772]]),'#cfd2d2',.5,{lamp:.02});
   cells('#ffffff40',.772,.83);sketch(R([[.35,.772],[.51,.772]]),'#5c0d14',.004);
  });
  for(const p of [lampOuter,lampInner])line(p,'#04050a',.0075,.2,{close:true});
  gap([[back(0),.622],[back(.40),.623],[back(.455),.638],[back(.475),.668]]);
  gap([[back(.512),.80],[back(.55),.906],[back(.585),.965]]);
  // Plate hollow: shaded under its upper edge.
  rect(back(.335),.665,L,.838,'#070d25',.45);line([[back(.335),.665],[L,.665]],'#ffffff20',.005,.6);
  
  line([[back(0),.605],[back(.5),.606],[back(.9),.608],[sz(1.76),.612]],'#04050a',.009,.1,{soft:true});
  // Swage of the M bumper and its dark lower insert.
  line([[back(0),.392],[back(.6),.395],[back(.95),.412]],'#ffffff30',.018,.6,{soft:true});
  line([[back(0),.374],[back(.6),.377],[back(.95),.394]],'#00000090',.012,.25,{soft:true});
  gap([[L,.335],[back(.46),.332],[back(.53),.312],[back(.57),.24]]);
  fill([[back(.56),.18],[back(.54),.268],[back(.50),.288],[L,.292],[L,.18]],'#14171c',.2);
 }else{
  // The headlight mask opens the wing for the curved housing and reflectors.
  for(const p of vents)fill(p,'#08090a',.1,{lamp:1});
  fill(aperture,'#11161b',.15,{soft:true,lamp:1});
  line(aperture,'#090c0f',.008,.1,{soft:true,close:true});
  gap([[.341,.603],[.341,.654],[.358,.733]]);
  line([[0,.741],[.25,.74],[.36,.74],[.48,.755],[.72,.767]],'#151718',.005,.1,{soft:true});
  line([[0,.594],[.39,.594],[.752,.596],[.884,.606],[sz(-1.725),.623],[sz(-1.521),.577]],'#191d20',.0055,.1,{soft:true});
  line([[0,.467],[.47,.468],[.724,.469],[.97,.469],[sz(-1.688),.469]],'#273645a1',.005,.27);
  line([[0,.543],[.61,.544],[.944,.544],[sz(-1.688),.545]],'#303a4990',.004,.27);
  fill([[0,.09],[0,.262],[.6,.262],[.98,.27],[sz(-1.64),.262],[sz(-1.64),.09]],'#17191b',.12);
  gap([[0,.262],[.6,.262],[.98,.27],[sz(-1.64),.262]],false);
  // Doors. The rear one leans back with the tailgate, then turns in around the wheel arch.
  gap(Z([[-.80,.93],[-.835,.72],[-.835,.45],[-.80,.28],[-.70,.232]]));
  gap(Z([[.225,.94],[.225,.5],[.205,.28],[.13,.232]]));
  gap(Z([[1.165,.955],[1.150,.87],[1.055,.745],[.94,.62],[.865,.46],[.82,.29],[.74,.232]]));
  gap(Z([[-.72,.234],[0,.23],[.76,.234]]),false);
  line(Z([[-.86,.30],[0,.297],[.84,.30]]),'#ffffff30',.012,.6,{soft:true});
  for(const z of [.115,.985]){
   disc(sz(z),.815,.065,gradient(0,.773,0,.85,[[0,'#ffffff75'],[.24,'#41515a33'],[.86,'#1318228a'],[1,'#10151d5c']]),.46,{ry:.038});
  }
  // Side repeater and fuel flap.
  disc(sz(-.971),.758,.047,'#323c43',.25,{ry:.019});
  disc(sz(-.971),.758,.043,gradient(0,.742,0,.775,[[0,'#859098'],[.47,'#d7d4cb'],[1,'#b3bfc9']]),.48,{ry:.015});
  for(let i=0;i<12;i++)sketch([[sz(-1.002)+.0055*i,.748],[sz(-1.002)+.0055*i,.767]],'#ffffff8a',.002);
  A.ctx.strokeStyle='#5c6268';A.ctx.lineWidth=.005;A.ctx.beginPath();A.ctx.ellipse(sz(1.45),.845,.078,.078,0,0,2*pi);A.ctx.stroke();
  // Euro lamps with a raised amber band and a clear reverse cell inboard.
  // The leading edge slopes back up the wing and carries on into the pillar line.
  const F=z=>L-sz(z),tail=[[.478,.712],[.488,.80],[.510,.925],[.535,.948],[.62,.955],[F(1.78),.957],[F(1.725),.945],[F(1.69),.86],[F(1.635),.765],[F(1.585),.717],[F(1.60),.708],[.75,.704],[.55,.704]];
  fill(R(tail),gradient(0,.7,0,.96,[[0,'#830911'],[.2,'#ac1019'],[.67,'#860c15'],[1,'#c5161b']]),.45,{brake:.2,soft:true});
  clip(R(tail),true,()=>{
   fill(R([[.4,.69],[.4,.843],[1.4,.843],[1.4,.69]]),gradient(0,.707,0,.843,[[0,'#96111b'],[.16,'#c0111a'],[.63,'#aa050e'],[.89,'#ba181c'],[1,'#910a11']]),.44,{brake:.85});
   fill(R([[.4,.842],[.4,.898],[1.4,.898],[1.4,.842]]),gradient(0,.842,0,.898,[[0,'#a03709'],[.45,'#e05b13'],[.95,'#ae3712'],[1,'#51170d']]),.46,{brake:.25});
   for(let i=0;i<32;i++)sketch(R([[.47,.71+i*.0077],[.73,.71+i*.0077],[1.21,.71+i*.0077]]),'#efc59d42',.0018);
   for(let i=0;i<13;i++)sketch(R([[.4,.708+i*.0195],[1.4,.708+i*.0195]]),i>5?'#00000048':'#4a000648',.0035);
   for(let i=0;i<30;i++)sketch(R([[.45+i*.024,.70],[.45+i*.024,.96]]),'#ff9a8a18',.003);
   fill(R([[.488,.722],[.496,.785],[.575,.785],[.575,.722]]),'#a2aab0',.45,{lamp:1,brake:.3});
   for(let i=0;i<5;i++)sketch(R([[.49,.73+i*.0125],[.575,.73+i*.0125]]),'#8a939880',.003);
  });
  line(R(tail),'#0e1012',.006,.15,{close:true,soft:true});
  // Tailgate shut line inside the lamps, handle and badge.
  gap([[L,.648],[back(.40),.650],[back(.452),.668],[back(.475),.712]]);gap([[back(.512),.945],[back(.52),.98]]);
  rect(back(.082),.742,L,.796,'#3a3f44',.4);rect(back(.062),.752,L,.786,'#0b0c0e',.2);line([[back(.06),.783],[L,.783]],'#dfe3e6',.006,.6);
  gap(Z([[1.59,.713],[1.574,.688],[1.53,.653],[1.505,.612]]));
  line([[L,.640],[back(.5),.640],[back(.9),.642],[sz(1.566),.664]],'#101214',.006,.1,{soft:true});
  line([[back(.322),.518],[back(.687),.518],[back(.99),.519]],'#142133ac',.005,.22);
  line([[back(.322),.59],[back(.74),.59],[back(.99),.591]],'#1321338b',.004,.24);
  // Plate hollow and black lower bumper.
  rect(back(.285),.42,L,.572,'#5c6267',.35);line([[back(.285),.572],[L,.572]],'#00000060',.012,.3);
  fill([[sz(1.60),.09],[sz(1.60),.30],[back(.9),.345],[back(.7),.36],[L,.362],[L,.09]],'#17191b',.12);
  gap([[sz(1.60),.30],[back(.9),.345],[back(.7),.36],[L,.362]],false);
 }
 return A.textures();
}

function deckArt(body,kind){
 const {spec}=body,A=artwork(1024,2048,-1,1,...deckZ,spec.color),{gap,line,fill,rect}=A,m=l=>l.map(([x,z])=>[-x,z]);
 if(kind==='bmw'){
  for(const f of [l=>l,m]){
   gap(f([[.70,-1.93],[.752,-1.6],[.765,-1.2],[.755,-.9]]));
   gap(f([[.66,1.4],[.68,1.8],[.665,2.2],[.61,2.34]]));
   line(f([[0,2.2],[.4,2.19],[.66,2.13]]),'#ffffff1c',.014,.6,{soft:true});
  }
  fill([[-.8,-.76],[-.5,-.93],[0,-1.05],[.5,-.93],[.8,-.76],[.8,-.5],[-.8,-.5]],'#0a0b0d',.12,{soft:false});
  // Slotted cowl vent across the rear edge of the bonnet.
  fill([[-.34,-1.115],[0,-1.145],[.34,-1.115],[.34,-1.085],[0,-1.115],[-.34,-1.085]],'#040506',.08);
  for(let i=0;i<30;i++){const x=-.33+i*.0228,z=-1.13+.03*(Math.abs(x)/.34)**2;line([[x,z],[x,z+.028]],'#23272c',.006,.2)}
 }else{
  for(const f of [l=>l,m]){
   gap(f([[.60,-1.93],[.68,-1.82],[.725,-1.6],[.745,-1.3],[.75,-.95]]));
  }
  fill([[-.8,-.83],[-.5,-.96],[0,-1.05],[.5,-.96],[.8,-.83],[.8,-.5],[-.8,-.5]],'#131518',.12);
  rect(-1,1.5,1,1.80,'#0b0d10',.2);
 }
 return A.textures();
}

function sideArt(body,kind){
 const {spec}=body,A=artwork(2048,512,...sideZ,...sideY,spec.color),{fill,line,gap}=A;
 const window=(p,o)=>fill(p,'#0a0f12',1,{soft:false,...o});
 if(kind==='bmw'){
  // Black frames and pillars inside one bright line that kinks forward at the foot of the rear pillar.
  fill([[-.70,.90],[-.43,1.085],[-.13,1.285],[.06,1.323],[.33,1.351],[.71,1.340],[.91,1.306],[1.08,1.222],[1.235,1.085],[1.245,1.03],[1.215,.975],[1.16,.948],[.4,.918]],'#0c0f13',.3);
  window([[-.52,.936],[-.40,1.05],[-.11,1.255],[.06,1.302],[.275,1.319],[.275,.940]]);
  window([[.385,.943],[.385,1.328],[.64,1.321],[.81,1.298],[.81,.958]]);
  window([[.845,.961],[.845,1.289],[.94,1.258],[1.06,1.182],[1.185,1.066],[1.195,1.03],[1.175,.99],[1.13,.970]]);
  fill([[-.68,.915],[-.47,1.055],[-.47,.925]],'#101317',.35);
  line([[-.70,.915],[.36,.927],[1.15,.950],[1.215,.980],[1.243,1.03],[1.235,1.085],[1.085,1.222],[.92,1.305],[.71,1.340]],'#aab2b9',.0085,.8,{soft:true});
  gap([[.335,.90],[.335,1.35]],false);
 }else{
  // Gloss B pillar, inset black gaskets and the fixed rear quarter light.
  const pane=p=>{
   line(p,'#191e22',.025,.15,{close:true});
   line(p,'#05080b',.015,.1,{close:true});window(p);
  };
  fill([[.165,.945],[.174,1.349],[.33,1.35],[.328,.95]],'#080b0f',.245);
  pane([[-.54,.949],[-.477,1.031],[-.247,1.21],[-.137,1.277],[-.049,1.309],[.028,1.322],[.171,1.33],[.169,.953]]);
  pane([[.319,.958],[.320,1.332],[.61,1.334],[.81,1.315],[.805,.973]]);
  pane([[.834,.974],[.837,1.311],[.904,1.296],[.945,1.263],[1.076,1.071],[1.084,1.036],[1.08,1.003],[1.056,.986],[1.012,.979]]);
  fill([[-.746,.922],[-.455,1.081],[-.475,.944]],'#101317',.22);
  line([[-.7,.937],[.35,.946],[1.092,.969]],'#090d12',.012,.16);
  gap([[.225,.92],[.237,1.36]],false);
  gap([[.894,1.351],[1.02,1.223],[1.145,1.03],[1.168,.94]],true);
  gap([[-.803,.942],[-.533,1.095],[-.231,1.278],[-.02,1.348],[.34,1.372],[.89,1.35]],true);
  // Tailgate shut line down the rear pillar.
  gap([[1.40,1.38],[1.465,1.27],[1.60,1.085],[1.70,.96]],true);
 }
 return A.textures();
}

function roofArt(body,kind,n){
 const A=artwork(1024,512,0,n,0,1,body.spec.color),{fill,line,gap}=A,glass=(a,b,w0,w1)=>{
  fill([[a,-.02],[a,w0+.045],[b,w1+.045],[b,-.02]],'#090b0e',.3);
  fill([[a+.1,-.02],[a+.1,w0-.02],[a+.17,w0],[b-.12,w1],[b-.05,w1-.03],[b-.05,-.02]],'#0a0f12',1);
 };
 if(kind==='bmw'){
  glass(-.02,2.0,.90,.87);glass(6.0,8.05,.86,.90);
  gap([[2.75,-.02],[2.75,.6],[4.35,.62],[4.35,-.02]],false);
  for(let i=0;i<13;i++)line([[6.2+i*.13,0],[6.2+i*.13,.82]],'#4a332780',.012,1);
 }else{
  // The screens sit in broad ceramic borders with rounded lower corners.
  const screen=(q0,q1,w0,w1)=>{
   const shape=(d,s)=>[[q0+d,-.01],[q0+d,w0-s-.095],[q0+d+.012,w0-s-.043],
    [q0+d+.05,w0-s-.013],[q0+d+.126,w0-s],[q1-d-.13,w1-s],
    [q1-d-.048,w1-s-.012],[q1-d-.012,w1-s-.043],[q1-d,w1-s-.105],[q1-d,-.01]];
   fill(shape(0,0),'#0a0c0f',.21);fill(shape(.077,.044),'#090f13',1);
  };
  screen(-.017,2.02,.966,.936);
  screen(7.074,8.981,.944,.941);
  // Tailgate top edge below the roof lip.
  gap([[6.85,-.02],[6.85,.9],[6.6,1]],false);line([[2.1,.93],[4,.95],[6.5,.95]],'#33373b',.012,.15);
  for(let i=0;i<12;i++)line([[7.36+i*.125,0],[7.36+i*.125,.8]],'#4a332780',.012,1);
 }
 return A.textures();
}

// The maker's badge fills the left half of one small picture, the chrome lettering the right half.
const emblem=(draw,...words)=>{
 const m=paintedLabel(512,256,g=>{
  g.clearRect(0,0,512,256);
  g.font='bold 92px Arial';g.textAlign='center';g.textBaseline='middle';
  words.forEach((w,i)=>{g.fillStyle='#4e565c';g.fillText(w,386,68+i*122,236);g.fillStyle='#dfe5e8';g.fillText(w,384,64+i*122,236)});
  g.translate(128,128);draw(g,(r,c)=>{g.fillStyle=c;g.beginPath();g.arc(0,0,r,0,2*pi);g.fill()});
 });
 m.transparent=true;m.side=T.DoubleSide;return m;
};
const roundel=(word='330d')=>emblem((g,disc)=>{
 disc(127,'#d6dade');disc(119,'#0b0d12');disc(76,'#d6dade');
 for(let i=0;i<4;i++){g.fillStyle=i%2?'#f7f9fa':'#1d86d1';g.beginPath();g.moveTo(0,0);g.arc(0,0,70,pi+i*pi/2,pi+(i+1)*pi/2);g.fill()}
 g.fillStyle='#fff';g.font='bold 40px Arial';
 for(const [c,a] of [['B',-.62],['M',0],['W',.62]]){g.save();g.rotate(a);g.fillText(c,0,-97);g.restore()}
},word);
const vw=()=>emblem((g,disc)=>{
 disc(127,'#e8ecef');disc(108,'#14181d');
 g.strokeStyle='#eef1f3';g.lineWidth=19;g.lineJoin='miter';
 g.beginPath();g.arc(0,0,108,0,2*pi);g.clip();
 g.beginPath();g.moveTo(-50,-104);g.lineTo(0,-6);g.lineTo(50,-104);g.stroke();
 g.beginPath();g.moveTo(-100,-52);g.lineTo(-48,88);g.lineTo(0,-2);g.lineTo(48,88);g.lineTo(100,-52);g.stroke();
},'GOLF','TDI');
const badge=[0,0,.5,1],upper=[.52,.52,.98,.98],lower=[.52,.04,.98,.5];
/** Round badge geometry reading the left half of the emblem picture. */
const medal=(r,n)=>{const g=new T.CircleGeometry(r,n),uv=g.getAttribute('uv');for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)/2);return g};

function spokes(kind,wheel,side,mats){
 const {alloy,dark,chrome}=mats,R=kind==='bmw'?.240:.194;
 // A bevelled arm between two radii, extruded along the axle.
 const arm=(a0,r0,w0,a1,r1,w1,depth,x0,x1)=>{
  const at=(a,r,w,s,x)=>[side*x,r*Math.cos(a)-s*w*Math.sin(a),r*Math.sin(a)+s*w*Math.cos(a)];
  const q=[-1,-.62,.62,1],row=(a,r,w,x)=>q.map((s,i)=>at(a,r,w,s,i%3?x:x-depth));
  wheel.strip(alloy,row(a0,r0,w0,x0),row(a1,r1,w1,x1));
 };
 const rim=[[R-.004,.09],[R+.003,.104],[R-.004,.112],[R-.014,.106],[R-.017,.09]],barrel=[[R-.017,.09],[R-.022,.06],[R-.03,-.08]];
 const n=detail.grid===1?48:32;
 wheel.add(new T.LatheGeometry(barrel.map(([r,d])=>new T.Vector2(r,side*d)),n),mats.barrel,null,[0,0,-pi/2]);
 wheel.add(new T.LatheGeometry(rim.map(([r,d])=>new T.Vector2(r,side*d)),n),alloy,null,[0,0,-pi/2]);
 wheel.add(new T.CylinderGeometry(R*.66,R*.66,.012,n),mats.disc,[side*.03,0,0],[0,0,pi/2]);
 wheel.add(new T.CylinderGeometry(R-.018,R-.018,.004,n),dark,[side*.012,0,0],[0,0,pi/2]);
 if(kind==='bmw'){
  for(let i=0;i<5;i++){
   const a=2*pi*i/5;
   for(const s of [-1,0,1])arm(a+s*.36,.074,.0085,a+s*.2,R-.012,.0115,.014,.093,.101);
   const b=a+pi/5;
   if(detail.grid<1){
    wheel.add(new T.CircleGeometry(.011,7),dark,[side*.099,.055*Math.cos(a),.055*Math.sin(a)],[0,side*pi/2,0]);
    continue;
   }
   wheel.add(new T.CylinderGeometry(.0125,.0125,.012,12),dark,[side*.099,.056*Math.cos(a),.056*Math.sin(a)],[0,0,pi/2]);
   wheel.add(new T.CylinderGeometry(.008,.008,.014,6),chrome,[side*.1,.056*Math.cos(a),.056*Math.sin(a)],[0,0,pi/2]);
   arm(b,.03,.02,b,.076,.014,.03,.09,.087);
  }
  wheel.add(new T.CylinderGeometry(.074,.082,.024,sides(40)),alloy,[side*.084,0,0],[0,0,-side*pi/2]);
  wheel.add(new T.CylinderGeometry(.032,.034,.01,sides(32)),alloy,[side*.1,0,0],[0,0,-side*pi/2]);
 }
 const r=kind==='bmw'?.029:.034;
 wheel.add(medal(r,sides(32)),mats.emblem,[side*(kind==='bmw'?.1065:.1005),0,0],[0,side*pi/2,0]);
}

/** Leaning at full lock would push the tyre through the wing. That part is hidden: outboard of the liner and beyond the arch. */
function tucked(material,spec,chassis){
 const into={value:new T.Matrix4()};
 material.customProgramCacheKey=()=>'tucked';
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{into,arches:{value:new T.Vector4(...spec.axles,spec.radius+.006,spec.arch)}});
  shader.vertexShader='uniform mat4 into;varying vec3 hull;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n hull=(into*modelMatrix*vec4(position,1.)).xyz;');
  shader.fragmentShader='uniform vec4 arches;varying vec3 hull;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
   if(abs(hull.x)>.80&&hull.y>arches.z&&min(length(hull.zy-arches.xz),length(hull.zy-arches.yz))>arches.w)discard;`);
 };
 material.userData.follow=()=>into.value.copy(chassis.matrixWorld).invert();
 return material;
}

function wheelAt(parent,kind,side,z,spec,mats){
 const pivot=new T.Group();parent.add(pivot);pivot.position.set(side*spec.track,spec.radius,z);
 const wheel=assembly(pivot);
 if(kind==='golf'){
  pivot.position.y=.313;
  golfWheel(wheel,side,z,mats,medal);
 }else{
  // The E91 keeps its own casting, with matching 18-inch tyres on both axles.
  pivot.position.y=.313;
  const {tyre,tread}=bmwTyres(false,1),rotation=[0,side<0?pi:0,0];
  wheel.add(tyre,mats.rubber,null,rotation);
  wheel.add(tread,mats.tread,null,rotation);
  spokes(kind,wheel,side,mats);
 }
 const caliper=assembly(pivot);
 caliper.box(kind==='bmw'?mats.barrel:mats.steel,[side*.045,.02,z<0?.125:-.125],[.05,.12,.05],.012);caliper.finish();
 const rolling=wheel.finish();
 for(const o of rolling.children)if(o.material.userData.follow)o.onBeforeRender=o.material.userData.follow;
 return {pivot,rolling,front:z<0};
}

// Painted panels are shared by all remote cars of a kind.
const shared=new Map();
// `touring` is the E91: BMW fittings on a body of its own, from touring.js.
// `estate` is the E46 touring: the saloon model with another rear, from estate.js.
const panels={wall:wallArt,deck:deckArt,side:sideArt,roof:roofArt},longPanels={wall:touringWall,deck:touringDeck,side:touringSide,roof:touringRoof};
function build(kind,remote=false,{color,plate:number}={}){
 const touring=kind==='e91',estate=kind==='e46t';if(estate)kind='bmw';
 const model=ready(kind);if(touring)kind='bmw';
 const {wall:wallArt,deck:deckArt,side:sideArt,roof:roofArt}=touring?longPanels:panels;
 const spec={...touring?e91:kind==='bmw'?bmw:golf,drive:kind==='golf'?'front':'rear',revs:6000};
 if(color!=null)spec.color='#'+new T.Color(color).getHexString();
 if(number)spec.plate=number;
 const art=(name,draw)=>{
  if(!remote)return draw();
  const key=(touring?'e91':kind)+spec.color+name;
  if(!shared.has(key)){const maps=draw();for(const m of maps)m.userData.shared=true;shared.set(key,maps)}
  return shared.get(key);
 };
 const body=shell(spec),{surf,sz,length:L}=body;
 const group=new T.Group();group.name=touring?'BMW E91':estate?'BMW E46 Touring':kind==='bmw'?'BMW E46':'VW Golf 4';
 const lights={value:model||kind==='golf'?new T.Vector3(.25,0,0):new T.Vector2(.25,0)};
 const street=kind==='golf'&&detail.grid===1?{townView:{value:null},useTownView:{value:false}}:null;
 const opaque=(tex,arches)=>kind==='golf'?golfSkin(tex,street,lights,arches):coachwork(tex,{flake:spec.flake,coat:spec.coat,shine:spec.shine,arches,lights});
 // Everything on the springs leans together. The wheels and the ground shadow stay outside.
 const chassis=new T.Group();group.add(chassis);
 const outside=new T.Group();chassis.add(outside);
 const add=(geometry,material,parent=outside,shadow=true)=>{
  const mesh=new T.Mesh(geometry,material);mesh.castShadow=shadow;mesh.receiveShadow=false;mesh.userData.hull=shadow;parent.add(mesh);return mesh;
 };
 if(!model)add(wallGeometry(body),opaque(art('wall',()=>wallArt(body,kind)),[...spec.axles,spec.radius+.006,spec.arch]));
 if(!model){const deckMat=opaque(art('deck',()=>deckArt(body,kind)));add(deckGeometry(body,-3,spec.cowl),deckMat);add(deckGeometry(body,spec.boot,3),deckMat)}
 // Glasshouse and its contents are swapped for the detailed cockpit in the driver's view.
 const cabin=new T.Group();chassis.add(cabin);
 if(!model){
 const {top,sides:flanks,n}=roofGrid(body),roofTex=art('roof',()=>roofArt(body,kind,n)),sideTex=art('side',()=>sideArt(body,kind));
 // Front and rear panes already face out. The side grid runs from the
 // belt towards the roof, so flip it for the darker outer glass coating.
 if(kind==='golf')for(const pane of flanks){pane.index.array.reverse();pane.computeVertexNormals()}
 for(const [g,tex] of [[top,roofTex],...flanks.map(g=>[g,sideTex])]){
  add(g,opaque(tex),cabin);
  const pane=add(g,kind==='golf'?golfSkin(tex,street,lights,null,true):coachwork(tex,{glass:true,lights}),cabin,false);pane.renderOrder=3;
 }}
 const noSnow=m=>{m.defines={...m.defines,NO_SNOW:1};return m};
 const paint=noSnow(kind==='golf'?enamel(spec.color,410,0x303030):lacquer(new T.Color(spec.color).getHex(),false,spec));
 const mats={paint,
  rubber:tucked(noSnow(enamel(0x141516,8,0x111111)),spec,chassis),tread:tucked(noSnow(enamel(0x0b0c0d,6,0x080808)),spec,chassis),dark:noSnow(enamel(0x0b0c0d,6,0x080808)),
  black:noSnow(enamel(kind==='bmw'?0x0b0d13:0x1b1d1f,kind==='bmw'?12:22,kind==='bmw'?0x121212:0x303030)),
  alloy:noSnow(enamel(kind==='bmw'?0x8f9395:0x8b8f91,55,0x9a9a9a)),steel:noSnow(enamel(0x5c6063,30,0x555555)),
  chrome:noSnow(lacquer(0xcfd5da)),emblem:kind==='bmw'?roundel(spec.badge):vw(),
  seat:noSnow(enamel(kind==='bmw'?0x655247:0x2d3034,10,0x1a1a1a)),trim:noSnow(enamel(0x1a1c1f,10,0x151515)),
  barrel:noSnow(enamel(kind==='bmw'?0x25282a:0x4b4e50,14,0x222222)),disc:noSnow(enamel(kind==='bmw'?0x1d1f21:0x2c2f31,16,0x1c1c1c)),
  bolster:noSnow(enamel(kind==='bmw'?0x443630:0x232629,10,0x151515)),frame:noSnow(lacquer(0x9da5aa)),gloss:noSnow(lacquer(0x070a14)),mirror:noSnow(enamel(0x46525a,70,0x808080)),
  floor:plain(0x070809),orange:plain(0xe08a20),...(touring||estate)&&{rail:noSnow(enamel(0x8d959a,60,0x9a9a9a)),tailstrip:noSnow(enamel(0x8a0d14,40,0x552222))}
 };
 if(kind==='golf'){golfFinish(mats,street);golfRubber(mats)}
 if(touring){
  for(const [m,role] of [[mats.rubber,'tyre'],[mats.tread,'tread']]){
   m.color.set(0x484b4e);finish(m,'rubber');finishRubber(m,role,1);
  }
  finish(mats.alloy,'alloy');finish(mats.disc,'rotor');
 }
 const parts=assembly(outside),{box,rod,strip}=parts;
 const at=(s,y,off,sign)=>{const p=surf(s,y,off);return [sign*p[0],p[1],p[2]]};
 /** Raised moulding with a rounded face, following the body between two outline distances. */
 function band(mat,s0,s1,y0,y1,off,sign,rise=0){
  if(kind==='golf')return golfBand(parts,at,L,mat,s0,s1,y0,y1,off,sign,rise);
  const rows=[[0,-.004],[.12,off*.8],[.5,off],[.88,off*.8],[1,-.004]],m=Math.max(4,Math.ceil((s1-s0)/.05));
  const line=([v,o])=>Array.from({length:m+1},(_,i)=>{const f=i/m,end=Math.min(1,Math.min(s0<.02?1:f,s1>L-.03?1:1-f)*m);
   return at(s0+(s1-s0)*f,y0+(y1-y0)*v+rise*f,o*(end===0?-.2:end),sign)});
  const lines=rows.map(line);
  for(let i=1;i<lines.length;i++)strip(mat,lines[i-1],lines[i]);
 }
 /** Mirror housing: a rounded box, full at the car's side and slimmer outwards, cut flat behind for the glass. */
 function pod(mat,at,[a,b,c],turn,sign,taper){
  const g=new T.SphereGeometry(1,sides(24)+4,sides(16)+4),p=g.getAttribute('position'),sq=(v,e)=>Math.sign(v)*Math.abs(v)**e;
  for(let i=0;i<p.count;i++){
   const x=sq(p.getX(i),.62),y=sq(p.getY(i),.66),z=p.getZ(i)*(p.getZ(i)>0?1.7:1);
   p.setXYZ(i,x*a,(y+.12*x*sign)*b*(1-taper*x*sign),Math.min(z,.38)*c);
  }
  g.computeVertexNormals();parts.add(g,mat,at,[0,turn,0]);
 }
 function tube(mat,list,r,sign,close=false,off=0){
  const c=new T.CatmullRomCurve3(list.map(([s,y])=>new T.Vector3(...at(s,y,off,sign))),close,'centripetal');
  parts.add(new T.TubeGeometry(c,list.length*(detail.grid<1?3:7),r,detail.grid<1?4:7,close),mat);
 }
 function decal(mat,rear,x,y,w,h,off,[u0,v0,u1,v1]=[0,0,1,1]){
  const pos=[],uv=[],tri=(a,b,c)=>{for(const [u,v] of [a,b,c]){
   const X=x+(u-.5)*w*(rear?1:-1),p=at(rear?L-Math.abs(X):Math.abs(X),y+(v-.5)*h,off,Math.sign(X)||1);
   pos.push(...p);uv.push(u0+(u1-u0)*u,v0+(v1-v0)*v);
  }};
  // Several rows, because the nose and tail are curved from top to bottom as well.
  const rows=h>.1&&detail.grid===1?4:2;
  for(let i=0;i<10;i++)for(let j=0;j<rows;j++){const a=i/10,b=(i+1)/10,c=j/rows,d=(j+1)/rows;tri([a,c],[b,c],[b,d]);tri([a,c],[b,d],[a,d])}
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.computeVertexNormals();parts.add(g,mat);
 }
 if(!model){
 const plateMat=plate(spec.plate);
 for(const sign of [-1,1]){
  // Wheel arch lips and liners.
  for(const axle of spec.axles){
   const y0=spec.radius+.006,lip=[],liner=[];
   for(let i=0;i<=26;i++){
    const a=-.28+(pi+.56)*i/26,z=axle+spec.arch*Math.cos(a),y=y0+spec.arch*Math.sin(a);
    if(y<.2)continue;
    lip.push(at(sz(z),y,-.004,sign));liner.push([sign*.45,y,z]);
   }
   strip(mats.floor,lip,liner);
   parts.add(new T.TubeGeometry(new T.CatmullRomCurve3(lip.map(p=>new T.Vector3(...p))),sides(44),.0085,detail.grid<1?4:6),paint);
  }
  for(const axle of spec.axles)box(mats.floor,[sign*.44,.45,axle],[.03,.56,.8]);
  if(touring)continue;
  // Mirrors sit where the cockpit's mirror glass expects them.
  if(kind==='bmw'){
   pod(paint,[sign*.972,.988,-.568],[.110,.067,.088],-sign*.18,sign,.16);
   parts.add(new RoundedBoxGeometry(.180,.092,.010,3,.005),mats.mirror,[sign*.977,.984,-.534],[0,-sign*.18,0]);
   box(mats.black,[sign*.845,.945,-.565],[.13,.05,.085],.02,[0,0,sign*.2]);
  }else{
   pod(paint,[sign*.968,.990,-.560],[.110,.062,.082],-sign*.18,sign,.10);
   parts.add(new RoundedBoxGeometry(.178,.088,.010,3,.005),mats.mirror,[sign*.974,.986,-.529],[0,-sign*.18,0]);
   box(mats.black,[sign*.842,.945,-.555],[.13,.042,.075],.018,[0,0,sign*.24]);
  }
  const S=z=>sz(z),handles=kind==='bmw'?[[.07,.795],[.90,.80]]:[[.02,.815],[.89,.815]];
  for(const [z,y] of handles){
   const h=kind==='bmw'?.017:.014;
   band(paint,S(z),S(z+.2),y-h,y+h,kind==='bmw'?.02:.024,sign);
   if(kind==='bmw')tube(mats.chrome,[[S(z+.01),y+.002],[S(z+.1),y+.003],[S(z+.19),y+.002]],.0035,sign,false,.021);
  }
  if(kind==='bmw'){
   for(const [a,b] of [[-.985,-.79],[-.76,.32],[.35,1.04]]){
    band(mats.black,S(a),S(b),.512,.556,.013,sign,.004);
    tube(mats.chrome,[[S(a+.01),.555],[S((a+b)/2),.557],[S(b-.01),.559]],.003,sign,false,.009);
   }
   band(mats.black,.262,S(-1.735),.474,.532,.013,sign,.018);
   band(mats.black,S(1.735),L,.535,.590,.013,sign,-.006);
   // Bright kidney frames stand proud of the bumper line.
   tube(mats.frame,kidneyShape,.009,sign,true,.004);
   // Handle strip over the plate and the splitters of the M bumper.
   band(mats.black,L-.315,L,.822,.858,.034,sign);
   band(paint,.50,S(-1.79),.172,.226,.026,sign,.012);
  }else{
   for(const [a,b] of [[-.82,.222],[.228,.883]])band(paint,S(a),S(b),.516,.55,.013,sign,.006);
   band(paint,0,S(-1.688),.473,.54,.017,sign,.002);
   band(paint,S(1.664),L-.322,.521,.587,.017,sign,-.002);
   band(paint,S(-.843),S(.855),.234,.281,.012,sign,.001);
  }
 }
 box(mats.floor,[0,.225,0],[1.5,.06,2*spec.axles[1]-.72]);
 box(mats.floor,[0,.3,spec.axles[0]-.1],[.82,.2,1.1]);box(mats.floor,[0,.32,spec.axles[1]+.05],[.82,.22,1.1]);
 if(touring)touringTrim({T,lights,parts,mats,body,band,tube,pod,decal,plate:plateMat,roofEdge:roofGrid(body).edge,badge,upper,sides,medal,deckHeight,RoundedBoxGeometry});
 else if(kind==='bmw'){
  decal(mats.dark,false,0,.440,.56,.160,.02);decal(plateMat,false,0,.435,.52,.112,.026);decal(mats.dark,true,0,.745,.54,.135,.006);decal(plateMat,true,0,.750,.52,.112,.010);
  // The bonnet badge follows the curved nose, top towards the windscreen.
  const bonnet=medal(.041,sides(40)),p=bonnet.getAttribute('position');
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=-1.955+p.getY(i)*.9;p.setXYZ(i,-x,deckHeight(body,x,z)+.005,z)}
  bonnet.computeVertexNormals();parts.add(bonnet,mats.emblem);
  decal(mats.emblem,true,0,.905,.072,.072,.009,badge);decal(mats.emblem,true,.415,.91,.10,.047,.006,upper);
  for(const x of [-.48,-.39]){
   parts.add(new T.CylinderGeometry(.038,.038,.2,24,1,true),mats.chrome,[x,.235,2.225],[pi/2,0,0]);
   parts.add(new T.CircleGeometry(.036,24),mats.floor,[x,.235,2.285]);
  }
 }else{
  golfNose({body,mats,parts,lights,at,band});
  decal(mats.dark,false,0,.468,.544,.132,.022);decal(plateMat,false,0,.468,.52,.112,.026);
  decal(mats.dark,true,0,.496,.546,.134,.009);decal(plateMat,true,0,.496,.52,.112,.012);
  golfBadges(parts,mats);
  box(mats.black,[0,.77,1.937],[.173,.057,.024],.009,[-.12,0,0]);
  box(mats.dark,[-.011,.766,1.948],[.112,.031,.011],.005);
  box(mats.steel,[-.011,.783,1.951],[.112,.005,.006]);
  decal(mats.emblem,true,-.385,.885,.135,.052,.006,upper);decal(mats.emblem,true,.405,.885,.10,.052,.006,lower);
  box(mats.floor,[0,.267,1.706],[1.068,.102,.397],.026);
  for(const x of [-.472,-.419]){
   parts.add(new T.CylinderGeometry(.021,.021,.242,12,1,true),mats.steel,[x,.244,1.871],[pi/2+.24,0,0]);
   parts.add(new T.CircleGeometry(.019,12),mats.dark,[x,.215,1.982],[.24,0,0]);
  }
 }
 parts.finish();
 }
 // Seats, belts line and dash seen through the windows.
 const inside=assembly(cabin);
 for(const x of [-.37,.37]){
  inside.box(mats.seat,[x,.62,.12],[.5,.17,.5],.06);
  inside.box(mats.seat,[x,.87,.40],[.4,.56,.13],.055,[.2,0,0]);
  for(const s of [-1,1])inside.box(mats.bolster,[x+s*.215,.86,.375],[.07,.5,.17],.03,[.2,0,0]);
  inside.box(mats.bolster,[x,1.225,.475],[.25,.15,.085],.036,[.12,0,0]);
  inside.box(mats.seat,[x,1.19,1.18],[.22,.11,.08],.034);
 }
 // The rear bench stays above the wheel housings.
 inside.box(mats.bolster,[0,.77,.92],[1.3,.12,.48],.05);inside.box(mats.bolster,[0,.95,1.2],[1.3,.43,.14],.06,[.28,0,0]);
 inside.box(mats.trim,model?[0,.81,-.47]:[0,.86,-.52],[1.42,.2,.42],.07);inside.box(mats.trim,[0,.55,.2],[.22,.3,1.2],.04);
 for(const s of [-1,1])inside.box(mats.trim,[s*(model?.69:.775),model?.68:.70,.25],[.04,model?.40:.46,1.9],.015);
 inside.box(mats.trim,[0,.965,1.44],[1.3,.02,.36],.008);
 inside.add(new T.TorusGeometry(.178,.015,10,40),mats.trim,[-.355,.95,-.2],[-.35,0,0]);
 inside.box(mats.trim,[-.355,.945,-.205],[.2,.07,.03],.012,[-.35,0,0]);
 inside.box(mats.trim,model?[0,1.2,-.1]:[0,1.265,-.2],[.22,.06,.02],.008);
 if(model){}else if(kind==='bmw'){
  for(const [x,z,X,Z] of touring?[[-.46,-.97,.18,-.90],[.2,-.985,.76,-.84]]:[[-.42,-.93,.18,-.86],[.2,-.945,.72,-.8]])inside.line(mats.dark,[[x,.985,z],[(x+X)/2,1.018,(z+Z)/2],[X,1.0,Z]],.008,6);
  if(!touring)inside.box(mats.dark,[0,1.366,.86],[.035,.03,.1],.01);
 }else{
  for(const [x,X] of [[-.652,-.021],[-.013,.607]]){
   const blade=Array.from({length:6},(_,i)=>{
    const u=x+(X-x)*i/5,w=(u/.78)**2;
    return [u,1.028-.036*w,-.955+.182*w];
   });
   inside.line(mats.dark,blade,.0055,5);
   inside.rod(mats.dark,[x+.06,1.012,-.901],blade[3],.007,5);
  }
  inside.rod(mats.dark,[0,1.40,1.36],[0,1.72,1.62],.0045,6);
  inside.box(mats.dark,[0,1.412,1.35],[.045,.035,.07],.012);
  inside.rod(mats.dark,[.02,1.05,1.861],[.28,1.043,1.852],.011,7);
  inside.rod(mats.dark,[.128,1.046,1.861],[.505,1.04,1.806],.006,6);
  inside.box(mats.black,[.028,1.047,1.858],[.044,.034,.045],.009);
 }
 inside.finish();
 if(remote)return complete(null);
 // Closes the engine bay in the driver's view, just ahead of the dashboard.
 const scuttle=new T.Mesh(new T.PlaneGeometry(1.46,.5),plain(0x25262a));
 scuttle.position.set(0,body.deck(spec.cowl)-(model?.31:.262),spec.cowl+.03);chassis.add(scuttle);
 const dash=buildDash(chassis,{shadow:plain(0x101114),red:paint},{revs:6000,redline:4800,speed:spec.dial});
 return complete(dash);
 function complete(dash){
 const finished=model&&importedBody(kind,{spec,group,chassis,cabin,lights,lod:detail.grid<1?1:0,noSnow,tucked:m=>tucked(m,spec,chassis),change:estate?estatePart:null,longer:estate?.058:0});
 if(estate)estateBody({outside,cabin,mats:finished.mats,extra:mats,lights,fine:detail.grid===1});
 const wheels=finished?finished.wheels:[-1,1].flatMap(s=>spec.axles.map(z=>wheelAt(group,kind,s,z,spec,mats)));
 contactShadow(group,[spec.plan[1][1],spec.plan.at(-1)[1]],.87,finished?.model);
 // The hull and tyres make the whole shadow. Skipping the trim, lamps and seats
 // saves some forty draw calls a frame on integrated graphics.
 const tyres=new Set(wheels.flatMap(w=>{
  let best=null,size=0;
  w.pivot.traverse(o=>{if(!o.geometry)return;o.geometry.computeBoundingSphere();const r=o.geometry.boundingSphere.radius;if(r>size){size=r;best=o}});
  return best?[best]:[];
 }));
 group.traverse(o=>{if(o.isMesh)o.castShadow=o.userData.moves=!!o.userData.hull||tyres.has(o)});
 return finishCar({group,chassis,cabin,dash,wheels,lights,spec,rearView:touring||estate?2.45:kind==='bmw'?2.42:2.09,paint:finished?.mats?.paint.color,street:finished?.street??street});
 }
}

const low=new T.Vector3();
/** Rolls, pitches and heaves the sprung body about a point just above the road. */
function leaner(chassis,centre=.26){
 return (roll=0,pitch=0,heave=0)=>{
  chassis.rotation.set(pitch,0,-roll);
  low.set(0,centre,0).applyEuler(chassis.rotation);
  chassis.position.set(-low.x,centre-low.y+heave,-low.z);
 };
}

function finishCar({group,chassis,cabin,dash,wheels,lights,illuminate,spec,rearView,paint,street,cockpit=new T.Vector3(-.355,1.145,.26)}){
 let rpm=850;
 function update(dt,speed,steering,braking,cockpitMode=false,wheelspin=0,headlights=.1,revs,otherSpin=0){
  for(const wheel of wheels){
   wheel.pivot.visible=!cockpitMode;
   if(wheel.front)wheel.pivot.rotation.y=-steering;
   // Opposite signs mean the handbrake is holding the rear wheels.
   const turned=wheelspin*speed<0?!wheel.front:wheel.front===(spec.drive==='front');
   const v=speed+(turned?wheelspin:otherSpin);
   wheel.rolling.rotation.x=(wheel.rolling.rotation.x-v*dt/spec.radius)%(pi*2);
  }
  cabin.visible=!cockpitMode;if(dash)dash.group.visible=!!cockpitMode;
  // The finished model has running lights of its own that follow the headlights.
  if(illuminate)illuminate(braking,headlights,speed<-.08);
  else lights.value.set(braking?1.15:headlights>1&&!lights.value.isVector3?.42:.22,headlights,speed<-.08?1:0);
  if(!dash)return;
  const kmh=Math.abs(speed)*3.6,shown=kmh+Math.abs(wheelspin)*3.6;
  const reduction=shown<38?138:shown<70?80:shown<105?56:shown<142?41:32;
  // The engine model knows its speed. Without one the needle follows a likely gear.
  if(typeof revs==='number')rpm=clamp(revs,0,8000);
  else rpm+=(Math.min(4700,840+shown*reduction*.6)-rpm)*(1-Math.exp(-dt*9));
  dash.wheel.rotation.z=-steering*4.4;
  dash.needles[0].rotation.z=2.34-4.68*Math.min(1,rpm/spec.revs);
  dash.needles[1].rotation.z=2.34-4.68*Math.min(1,kmh/spec.dial);
 }
 update(0,0,0,false,false);
 return {group,chassis,paint,street,lean:leaner(chassis),update,cockpit,connectMirrors:dash?.connectMirrors,rearView,
  track:spec.track,axles:spec.axles,dispose(){disposeCar(group)}};
}

function disposeCar(group){
 const materials=new Set();
 group.traverse(o=>{
  o.geometry?.dispose();
  for(const m of [].concat(o.material||[]))materials.add(m);
 });
 for(const m of materials){
  if(m.map&&!m.map.userData.shared&&!m.map.isRenderTargetTexture)m.map.dispose();
  if(m.userData.finish&&!m.userData.finish.userData.shared)m.userData.finish.dispose();
  m.dispose();
 }
}

/**
 * `remote` builds the light model used for other players and opponents. Phones use it for everyone.
 * `color` (hex) and `plate` (text) dress a car differently.
 */
export function makeCar(kind='bmw',{remote=false,phone=light,color=garage.find(g=>g.id===kind)?.color,plate=garage.find(g=>g.id===kind)?.plate}={}){
 if(models[kind])return finishCar(fitVehicle(kind,remote,phone));
 if(kind==='classic'){
  const car=makeClassic({remote,phone,color,plate});
  car.group.traverse(o=>{o.userData.moves=true;for(const m of [].concat(o.material||[]))m.defines={...m.defines,NO_SNOW:1}});
  return {...car,chassis:car.group,lean(){},rearView:1.87,track:.78,axles:[-1.35,1.31],dispose(){disposeCar(car.group)}};
 }
 Object.assign(detail,remote&&(color!=null||kind==='e91'||kind==='e46t')&&!phone?{grid:.6,art:.5}:remote?{grid:.4,art:.25}:phone?{grid:.5,art:.5}:{grid:1,art:1});
 try{return build(kind,remote,{color,plate})}finally{detail.grid=detail.art=1}
}
