import {artwork,sideY,sideZ,deckZ,wallY} from './bodywork.js';

// BMW 3-series touring, E91: outline, printed panels and trim. cars.js builds it with the same
// tools as the other cars. Factory size 4.525 x 1.817 x 1.418, wheelbase 2.760 m.
const pi=Math.PI;
const step=(v,a,b)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t)};
export const e91={
 color:'#a9afb3',flake:.8,coat:.15,shine:140,crease:.80,dome:.016,fold:[.32,.24],lip:.05,crown:6,nose:.40,flare:.024,plate:'EDIS-91',dial:260,badge:'320d',
 axles:[-1.38,1.38],radius:.325,arch:.368,track:.765,
 plan:[[0,-2.14],[.35,-2.120],[.62,-2.055],[.765,-1.945],[.842,-1.78],[.884,-1.45],[.898,-1],[.9085,-.2],[.9085,.6],[.902,1.3],[.886,1.8],[.852,2.08],[.765,2.25],[.55,2.335],[.25,2.377],[0,2.385]],
 front:[[.16,.075],[.23,.012],[.33,0],[.50,0],[.54,.018],[.62,.038],[.73,.082]],
 side:[[.16,.06],[.235,.03],[.27,.010],[.42,.008],[.56,.012],[.68,.012],[.775,.004],[.80,0],[.83,.012],[.90,.026],[.99,.044]],
 rear:[[.16,.09],[.25,.03],[.31,.008],[.40,0],[.575,0],[.61,.040],[.80,.050],[.92,.066],[1.0,.085]],
 shoulder:[[-2.14,.712],[-1.95,.732],[-1.8,.766],[-1.5,.842],[-1,.905],[-.7,.924],[-.4,.93],[.3,.942],[1.2,.966],[1.8,.984],[2.15,.988],[2.385,.975]],
 deck:[[-2.14,.712],[-2.02,.786],[-1.82,.858],[-1.5,.918],[-1.2,.960],[-.9,.990],[-.5,1.01],[1.9,1.0],[2.15,1.0],[2.3,.995],[2.385,.975]],
 sill:[[-2.1,.185],[-1.7,.2],[1.7,.2],[2.385,.26]],lean:.50,cowl:-.62,boot:2.14,
 // Long flat roof, then a tailgate that falls steeply behind the rear axle.
 silhouette:[[-1.02,.978,-.76,.928],[-.64,1.170,-.46,1.130],[-.30,1.345,-.16,1.312],[-.07,1.393,.05,1.354],[.36,1.416,.38,1.376],[1.05,1.410,1.04,1.370],[1.62,1.390,1.60,1.350],[1.98,1.360,1.90,1.318],[2.09,1.225,2.03,1.190],[2.20,1.060,2.14,1.036],[2.245,1.002,2.19,.988]],
 relief(x,z,y){
  if(z<-1.9)return .012*(1-step(x,.27,.36))*step(y,.50,.55);
  if(z>2.2)return -.012*(1-step(x,.30,.36))*step(y,.665,.69)*(1-step(y,.83,.85));
  return 0;
 }
};
const kidney=[[.026,.590],[.022,.640],[.040,.684],[.11,.700],[.21,.698],[.262,.676],[.270,.632],[.248,.584],[.19,.553],[.08,.550]];

export function touringWall(body){
 const {length:L,sz,spec}=body,A=artwork(4096,1024,0,L,...wallY,spec.color);
 const {fill,line,sketch,disc,rect,gap,gradient,clip}=A,back=x=>L-x,Z=l=>l.map(([z,y])=>[sz(z),y]),R=l=>l.map(([x,y])=>[back(x),y]);
 A.ctx.fillStyle=gradient(0,.16,0,1,[[0,'#00000078'],[.13,'#00000028'],[.3,'#00000000'],[.7,'#ffffff08'],[.77,'#ffffff14'],[.80,'#00000024'],[.88,'#00000000'],[1,'#ffffff10']]);
 A.ctx.fillRect(0,.1,L,1);
 const circle=(x,y,r)=>Array.from({length:32},(_,i)=>[x+r*Math.cos(i*pi/16),y+r*Math.sin(i*pi/16)]);
 // Wide, low kidneys with upright bars.
 fill(kidney,'#030405',.04,{soft:true});
 clip(kidney,true,()=>{for(let i=0;i<10;i++){const x=.040+i*.0245;line([[x,.54],[x+.002,.71]],'#8b949a',.0055,.4)}
  A.ctx.fillStyle=gradient(0,.65,0,.71,[[0,'#00000000'],[1,'#000000d0']]);A.ctx.fillRect(0,.6,.4,.12)});
 // Headlamp that climbs into the wing: two lit rings behind one glass, indicator outside.
 const lamp=[[.330,.596],[.342,.648],[.40,.690],[.54,.712],[.72,.738],[.88,.764],[.975,.772],[1.000,.742],[.968,.686],[.895,.636],[.78,.600],[.62,.582],[.47,.576],[.375,.580]];
 fill(lamp,gradient(0,.57,0,.78,[[0,'#5b666c'],[.35,'#2b3237'],[.75,'#1c2125'],[1,'#0d1013']]),.8,{soft:true,lamp:.02});
 clip(lamp,true,()=>{
  for(const [x,y,r] of [[.478,.640,.050],[.668,.656,.060]]){
   disc(x,y,r*1.12,'#0c0f12',.5);disc(x,y,r*.80,'#20272c',.8,{lamp:.3});
   fill(circle(x,y,r*.62),gradient(0,y-r*.6,0,y+r*.6,[[0,'#7f8f98'],[.45,'#2b353b'],[.55,'#12181c'],[1,'#5a6a73']]),.8,{lamp:.9});
   // The ring, open at the top like the real one under its eyelid.
   for(const g of [[r*.95,'#cfd0c6',.009]]){const arc=circle(x,y,g[0]);line(arc,g[1],g[2],.8,{close:true});fill(arc.map(([a,b])=>[a,b]).concat(circle(x,y,g[0]-.009).reverse()),'#d8d7cc',.8,{lamp:.75})}
   disc(x-r*.18,y+r*.22,r*.1,'#eef4f6',.8,{lamp:1});
  }
  fill([[.775,.56],[.800,.66],[.815,.80],[1.05,.80],[1.05,.56]],gradient(0,.60,0,.77,[[0,'#5f5a50'],[.5,'#a2937c'],[1,'#6c675e']]),.8,{lamp:.05});
  for(let i=0;i<24;i++)sketch([[.79+i*.0095,.57],[.825+i*.0095,.79]],i%2?'#fff0d040':'#5a402048',.0028);
  // Dark eyelid.
  line([[.33,.690],[.42,.704],[.56,.724],[.74,.750],[.98,.782]],'#0a0d10',.026,.3,{soft:true});
  A.ctx.fillStyle=gradient(.42,.74,.56,.57,[[0,'#ffffff2c'],[.45,'#ffffff10'],[.5,'#ffffff00'],[1,'#ffffff00']]);A.ctx.fillRect(.3,.54,.8,.25);
 });
 line(lamp,'#04060a',.008,.2,{soft:true,close:true});
 line([[0,.532],[.3,.534],[.6,.545],[.9,.572],[sz(-1.73),.60]],'#04050a',.008,.1,{soft:true});
 // Bumper: one wide lower intake, brake ducts with round fog lamps.
 const mesh=[[-.05,.222],[.36,.230],[.41,.262],[.395,.352],[.36,.378],[-.05,.384]];
 fill(mesh,'#060708',.1);clip(mesh,false,()=>{for(let i=0;i<7;i++)line([[-.05,.238+i*.022],[.45,.238+i*.022]],'#2a3035',.005,.35)});
 const duct=[[.475,.262],[.50,.352],[.54,.372],[.70,.372],[.775,.350],[.79,.30],[.76,.258],[.62,.250]];
 fill(duct,'#050608',.08,{soft:true});disc(.655,.312,.052,'#aab2b6',.8,{lamp:.03});
 fill(circle(.655,.312,.045),gradient(0,.267,0,.357,[[0,'#c9d1d4'],[.5,'#6c777d'],[1,'#aab3b7']]),.8,{lamp:.05});
 line([[0,.208],[.5,.212],[.8,.226],[1.0,.24]],'#00000090',.012,.2,{soft:true});
 // Four doors. The crease through the handles rises towards the tail lamp.
 gap(Z([[-.80,.92],[-.825,.74],[-.815,.46],[-.785,.27],[-.66,.235]]));
 gap(Z([[.345,.945],[.345,.5],[.335,.27],[.25,.235]]));
 gap(Z([[1.225,.965],[1.225,.88],[1.13,.745],[1.02,.61],[.945,.42],[.905,.27],[.80,.235]]));
 gap(Z([[-.93,.275],[0,.27],[.90,.275]]),false);
 line(Z([[-1.02,.770],[-.4,.785],[.4,.800],[1.2,.822],[1.85,.850]]),'#00000048',.014,.45,{soft:true});
 line(Z([[-1.02,.784],[-.4,.799],[.4,.814],[1.2,.836],[1.85,.864]]),'#ffffff46',.010,.6,{soft:true});
 line(Z([[-.86,.345],[0,.330],[.86,.345]]),'#ffffff38',.014,.6,{soft:true});line(Z([[-.86,.325],[0,.310],[.86,.325]]),'#00000050',.016,.4,{soft:true});
 for(const z of [.17,1.02]){disc(sz(z)+.01,.835,.066,'#02040a80',.5,{ry:.032});disc(sz(z)+.01,.812,.05,'#ffffff18',.6,{ry:.01})}
 fill(Z([[-1.03,.735],[-.92,.742],[-.92,.768],[-1.03,.761]]),'#d98a2c',.8);
 gap(Z([[1.46,.74],[1.63,.74],[1.64,.90],[1.47,.90]]),true,true);
 // L-shaped tail lamps: tall on the wing, with a low arm that runs into the tailgate.
 const outer=R([[.505,.690],[.505,.792],[.600,.800],[.655,.830],[.690,.930],[.80,.944],[.93,.930],[1.03,.895],[1.085,.845],[1.075,.780],[1.00,.725],[.88,.695],[.70,.686]]);
 const inner=R([[.345,.700],[.352,.786],[.487,.792],[.487,.690],[.375,.692]]);
 const cells=(y0,y1)=>{for(let i=0;i<40;i++)sketch(R([[.34+i*.02,y0],[.34+i*.02,y1]]),'#ffffff30',.003)};
 fill(outer,'#b01019',.5,{brake:.85});
 clip(outer,false,()=>{
  A.ctx.fillStyle=gradient(0,.68,0,.95,[[0,'#ff4a3a30'],[.4,'#00000000'],[.75,'#2a000850'],[1,'#ff6a5a48']]);A.ctx.fillRect(back(1.2),.6,1,.4);
  // Two light bars follow the bend of the L.
  for(const o of [0,.045])line(R([[.40,.722+o*.6],[.68,.726+o*.6],[.755-o*.3,.770],[.775-o*.4,.955]]),'#ff6b58',.014,.5,{soft:true});
  fill(R([[.80,.80],[.83,.90],[1.0,.90],[1.1,.84],[1.05,.79]]),'#8d3a34',.6,{brake:.2});cells(.80,.90);
 });
 fill(inner,'#a90f18',.5,{brake:.5});
 clip(inner,false,()=>{fill(R([[.3,.745],[.3,.80],[.6,.80],[.6,.745]]),'#d3d5d5',.5,{lamp:.02});cells(.745,.80)});
 for(const p of [outer,inner])line(p,'#04050a',.0075,.2,{close:true});
 // Tailgate down to the bumper, handle strip, plate hollow.
 gap(R([[0,.612],[.44,.614],[.480,.640],[.496,.690]]));gap(R([[.496,.795],[.600,.812],[.640,.845],[.665,.96]]));
 rect(back(.32),.672,L,.838,'#00000048',.4);line([[back(.32),.838],[L,.838]],'#00000070',.012,.3);
 line(R([[0,.592],[.5,.594],[.9,.600],[1.12,.606]]),'#04050a',.009,.1,{soft:true});
 line(R([[0,.402],[.6,.405],[.95,.42]]),'#ffffff34',.018,.6,{soft:true});line(R([[0,.382],[.6,.385],[.95,.40]]),'#00000080',.012,.25,{soft:true});
 fill(R([[.60,.18],[.56,.285],[.50,.305],[0,.308],[0,.18]]),'#14171c',.2);
 for(const s of [.62])fill(R([[s,.415],[s+.13,.42],[s+.13,.445],[s,.44]]),'#a3131a',.6,{brake:.1});
 return A.textures();
}

export function touringDeck(body){
 const A=artwork(1024,2048,-1,1,...deckZ,body.spec.color),{gap,line,fill}=A;
 for(const f of [l=>l,l=>l.map(([x,z])=>[-x,z])]){
  gap(f([[.74,-1.93],[.79,-1.6],[.80,-1.2],[.785,-.9]]));
  line(f([[.30,-2.0],[.42,-1.5],[.52,-1.0]]),'#ffffff20',.016,.6,{soft:true});
 }
 fill([[-.84,-.78],[-.5,-.96],[0,-1.09],[.5,-.96],[.84,-.78],[.84,-.5],[-.84,-.5]],'#0a0b0d',.12);
 fill([[-1,2.12],[1,2.12],[1,2.30],[-1,2.30]],'#0c0e11',.2);
 return A.textures();
}

export function touringSide(body){
 const A=artwork(2048,512,...sideZ,...sideY,body.spec.color),{fill,line,gap}=A,window=p=>fill(p,'#0a0f12',1);
 // One bright line around three windows; the last one ends in the kink.
 fill([[-.74,.92],[-.46,1.095],[-.14,1.300],[.06,1.340],[.38,1.360],[1.05,1.355],[1.60,1.330],[1.84,1.285],[1.90,1.225],[1.885,1.16],[1.80,1.035],[1.70,.988],[1.2,.966],[.4,.940]],'#0c0f13',.3);
 window([[-.55,.952],[-.42,1.07],[-.12,1.272],[.06,1.318],[.285,1.332],[.285,.962]]);
 window([[.395,.966],[.395,1.337],[.80,1.340],[1.085,1.330],[1.135,1.20],[1.15,.990]]);
 window([[1.215,.994],[1.200,1.20],[1.150,1.326],[1.58,1.306],[1.79,1.265],[1.845,1.215],[1.830,1.16],[1.765,1.055],[1.685,1.010]]);
 fill([[-.71,.930],[-.48,1.075],[-.48,.945]],'#101317',.35);
 line([[-.74,.928],[.36,.946],[1.2,.972],[1.70,.994],[1.805,1.040],[1.895,1.165],[1.905,1.228],[1.845,1.292],[1.60,1.338],[1.05,1.362],[.38,1.367],[.06,1.347],[-.14,1.307]],'#b6bdc3',.0085,.8,{soft:true});
 gap([[.342,.92],[.342,1.38]],false);gap([[1.10,1.37],[1.165,1.20],[1.185,.95]],true);
 gap([[1.93,1.33],[2.03,1.18],[2.14,1.02]],true);
 return A.textures();
}

export function touringRoof(body,kind,n){
 const A=artwork(1024,512,0,n,0,1,body.spec.color),{fill,line,gap}=A;
 fill([[-.02,-.02],[-.02,.945],[2.0,.915],[2.0,-.02]],'#090b0e',.3);fill([[.08,-.02],[.08,.88],[.15,.90],[1.88,.87],[1.95,.84],[1.95,-.02]],'#0a0f12',1);
 // Panoramic glass over both rows of seats.
 fill([[2.75,-.02],[2.75,.60],[2.85,.66],[5.2,.66],[5.3,.60],[5.3,-.02]],'#07090b',.3);fill([[2.82,-.02],[2.82,.56],[4.0,.58],[4.0,-.02]],'#0a0f12',1);fill([[4.07,-.02],[4.07,.58],[5.22,.58],[5.22,-.02]],'#0a0f12',1);
 // Rear window in the tailgate under the spoiler.
 fill([[7.18,-.02],[7.18,.90],[9.45,.93],[9.45,-.02]],'#090b0e',.3);fill([[7.3,-.02],[7.3,.80],[7.4,.84],[9.2,.87],[9.3,.84],[9.3,-.02]],'#0a0f12',1);
 for(let i=0;i<12;i++)line([[7.5+i*.14,0],[7.5+i*.14,.78]],'#4a332780',.012,1);
 gap([[6.55,-.02],[6.55,.90],[6.8,1]],false);
 return A.textures();
}

/** Raised parts: rails, kidney frames, mirrors, handles, plates, spoiler, wiper, exhaust. */
export function touringTrim({T,parts,mats,body,band,tube,pod,decal,plate,roofEdge,badge,upper,sides,medal,deckHeight,RoundedBoxGeometry}){
 const {sz,length:L}=body,paint=mats.paint,{box}=parts,S=sz;
 for(const sign of [-1,1]){
  pod(paint,[sign*1.005,1.005,-.60],[.112,.070,.088],-sign*.18,sign,.14);
  parts.add(new RoundedBoxGeometry(.182,.098,.010,3,.005),mats.mirror,[sign*1.010,1.000,-.565],[0,-sign*.18,0]);
  box(mats.black,[sign*.875,.960,-.595],[.13,.05,.085],.02,[0,0,sign*.2]);
  for(const [z,y] of [[.06,.835],[.91,.842]]){band(paint,S(z),S(z+.215),y-.014,y+.014,.030,sign);tube(mats.chrome,[[S(z+.01),y+.002],[S(z+.107),y+.003],[S(z+.205),y+.002]],.003,sign,false,.031)}
  tube(mats.frame,kidney,.011,sign,true,.005);
  // Rails on short feet along the whole roof.
  const rail=[];
  for(let i=0;i<=14;i++){const e=roofEdge(3.05+i*.272),lift=Math.min(1,i/1.2,(14-i)/1.2);rail.push(new T.Vector3(sign*(e.x-.045),e.ye+.012+.030*lift,e.ze))}
  parts.add(new T.TubeGeometry(new T.CatmullRomCurve3(rail),sides(48),.0135,sides(10)<7?5:8),mats.rail);
  for(const q of [3.3,4.4,5.5,6.6]){const e=roofEdge(q);box(mats.rail,[sign*(e.x-.045),e.ye+.018,e.ze],[.022,.044,.09],.008)}
  band(paint,.50,S(-1.80),.172,.222,.026,sign,.012);
  parts.add(new T.CylinderGeometry(.034,.034,.18,sides(24),1,true),mats.chrome,[-.50+sign*.045,.232,2.255],[pi/2,0,0]);
 }
 band(mats.chrome,L-.30,L,.850,.872,.028,1);band(mats.chrome,L-.30,L,.850,.872,.028,-1);
 decal(mats.dark,false,0,.448,.56,.140,.012);decal(plate,false,0,.448,.52,.112,.020);
 decal(plate,true,0,.755,.52,.112,.012);
 const bonnet=medal(.041,sides(40)),p=bonnet.getAttribute('position');
 for(let i=0;i<p.count;i++){const x=p.getX(i),z=-1.975+p.getY(i)*.9;p.setXYZ(i,-x,deckHeight(body,x,z)+.006,z)}
 bonnet.computeVertexNormals();parts.add(bonnet,mats.emblem);
 decal(mats.emblem,true,0,.925,.074,.074,.012,badge);decal(mats.emblem,true,.40,.885,.10,.047,.008,upper);
 // Roof spoiler over the rear window, aerial fin, wiper.
 const e=roofEdge(6.95);
 parts.add(new RoundedBoxGeometry(2*(e.x-.17),.026,.15,2,.011),paint,[0,e.yc-.020,e.zc+.035],[.20,0,0]);
 box(mats.tailstrip,[0,e.yc-.035,e.zc+.109],[.34,.014,.01],.003,[.20,0,0]);
 parts.add(new T.ConeGeometry(.032,.075,sides(10)),paint,[0,1.44,1.35],[.5,0,0]);
 parts.rod(mats.dark,[.02,1.035,2.235],[.36,1.055,2.205],.008,6);box(mats.dark,[0,1.02,2.245],[.07,.04,.05],.012);
}
