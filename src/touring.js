import {apertures,touringLamps} from './touring-lamps.js';
import {artwork,sideY,sideZ,deckZ,wallY} from './bodywork.js';

// BMW 3-series touring, E91: outline, printed panels and trim. cars.js builds it with the same
// tools as the other cars. Factory size 4.525 x 1.817 x 1.418, wheelbase 2.760 m.
const step=(v,a,b)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t)};
export const e91={
 color:'#a9afb3',flake:.8,coat:.15,shine:140,crease:.80,dome:.016,fold:[.32,.24],lip:.05,crown:6,nose:.40,flare:.024,plate:'EDIS-91',dial:260,badge:'320d',
 axles:[-1.38,1.38],radius:.325,arch:.368,track:.765,
 plan:[[0,-2.14],[.35,-2.120],[.62,-2.055],[.765,-1.945],[.842,-1.78],[.884,-1.45],[.898,-1],[.9085,-.2],[.9085,.6],[.902,1.3],[.886,1.8],[.852,2.08],[.765,2.25],[.55,2.335],[.25,2.377],[0,2.385]],
 front:[[.16,.068],[.195,.017],[.23,.024],[.318,.013],[.418,0],[.491,.004],[.533,.017],[.554,.027],[.632,.041],[.73,.068]],
 side:[[.16,.06],[.235,.03],[.27,.010],[.42,.008],[.56,.012],[.68,.012],[.775,.004],[.80,0],[.83,.012],[.90,.026],[.99,.044]],
 rear:[[.16,.107],[.25,.042],[.31,.016],[.356,.022],[.395,.009],[.431,.005],[.536,0],[.569,.011],[.606,.038],[.665,.048],[.83,.052],[.92,.067],[1.0,.085]],
 shoulder:[[-2.14,.73],[-1.95,.751],[-1.8,.794],[-1.5,.842],[-1,.905],[-.7,.924],[-.4,.93],[.3,.942],[1.2,.966],[1.8,.984],[2.15,.988],[2.385,.975]],
 deck:[[-2.14,.73],[-2.02,.786],[-1.82,.858],[-1.5,.918],[-1.2,.960],[-.9,.990],[-.5,1.01],[1.9,1.0],[2.15,1.0],[2.3,.995],[2.385,.975]],
 sill:[[-2.1,.185],[-1.7,.2],[1.7,.2],[2.385,.26]],lean:.50,cowl:-.62,boot:2.14,
 // Long flat roof, then a tailgate that falls steeply behind the rear axle.
 silhouette:[[-1.02,.978,-.76,.928],[-.64,1.170,-.46,1.130],[-.30,1.345,-.16,1.312],[-.07,1.393,.05,1.354],[.36,1.416,.38,1.376],[1.05,1.410,1.04,1.370],[1.62,1.390,1.60,1.350],[1.98,1.360,1.90,1.318],[2.09,1.225,2.03,1.190],[2.20,1.060,2.14,1.036],[2.245,1.002,2.19,.988]],
 relief(x,z,y){
  if(z<-1.88){
   const nose=.012*(1-step(x,.27,.36))*step(y,.50,.55);
   const duct=.024*(1-step(x,.317,.423))*step(y,.211,.253)*(1-step(y,.335,.384));
   const ridge=.013*(1-step(Math.abs(x-.392-.29*(y-.34)),.014,.055))*step(y,.205,.28)*(1-step(y,.41,.526));
   return nose-duct+ridge;
  }
  if(z>2.2)return -.025*(1-step(x,.28,.345))*step(y,.644,.698)*(1-step(y,.821,.865));
  return 0;
 }
};
export function touringWall(body){
 const {length:L,sz,spec}=body,A=artwork(4096,1024,0,L,...wallY,spec.color);
 const {fill,line,sketch,disc,rect,gap,gradient,clip}=A,back=x=>L-x,Z=l=>l.map(([z,y])=>[sz(z),y]),R=l=>l.map(([x,y])=>[back(x),y]);
 A.ctx.fillStyle=gradient(0,.16,0,1,[[0,'#00000078'],[.13,'#00000028'],[.3,'#00000000'],[.7,'#ffffff08'],[.77,'#ffffff14'],[.80,'#00000024'],[.88,'#00000000'],[1,'#ffffff10']]);
 A.ctx.fillRect(0,.1,L,1);
 // The stepped bumper rises to meet the swept edge of the headlamp.
 gap([[0,.521],[.25,.524],[.342,.553],[.523,.557],[.692,.571],[.861,.596],[sz(-1.69),.626]]);
 gap([[.302,.537],[.338,.565],[.402,.681],[.441,.69]]);
 line([[0,.704],[.223,.705],[.408,.687],[.537,.691],[.725,.707]],'#07090d',.006,.1,{soft:true});
 const mesh=[[-.03,.22],[.199,.22],[.296,.229],[.353,.264],[.395,.348],[.395,.367],[.374,.381],[.25,.384],[-.03,.384]];
 fill(mesh,gradient(0,.224,0,.382,[[0,'#1c2023'],[.32,'#080a0c'],[1,'#020304']]),.08);
 clip(mesh,true,()=>{
  for(let i=-9;i<26;i++){
   const x=i*.021;
   sketch([[x,.219],[x+.148,.387]],'#373b3d',.0029);
   sketch([[x+.148,.219],[x,.387]],'#24292e',.0036);
  }
  for(let i=0;i<8;i++)sketch([[0,.226+.021*i],[.41,.226+.021*i]],'#0a0b0dda',.004);
 });
 line(mesh,'#040506',.006,.1,{soft:true,close:true});
 line([[0,.215],[.245,.216],[.318,.23],[.367,.282]],'#ffffff45',.005,.49,{soft:true});
 for(const x of [.302,.782]){disc(x,.466,.014,'#101317',.17);disc(x,.466,.011,spec.color,.48)}
 gap([[.49,.545],[.56,.551],[.582,.523],[.51,.515]],false,true);
 gap([[0,.185],[.367,.194],[.616,.203],[.813,.215],[.951,.228]]);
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
 // Wide tailgate panel with its inset plate plinth and pinched waist.
 gap(R([[0,.59],[.34,.59],[.44,.602],[.49,.634],[.524,.689]]));
 gap(R([[.539,.861],[.55,.91],[.562,.978]]));
 gap(R([[.314,.846],[.289,.705],[.247,.671],[0,.666]]));
 gap(R([[.523,.684],[.798,.673],[1.103,.69],[1.16,.647]]));
 rect(back(.32),.672,L,.838,'#00000048',.4);line([[back(.32),.838],[L,.838]],'#00000070',.012,.3);
 gap(R([[0,.576],[.48,.583],[.846,.594],[1.115,.612]]));
 line(R([[0,.402],[.6,.405],[.95,.42]]),'#ffffff34',.018,.6,{soft:true});line(R([[0,.382],[.6,.385],[.95,.40]]),'#00000080',.012,.25,{soft:true});
 fill(R([[.60,.18],[.56,.285],[.50,.305],[0,.308],[0,.18]]),'#14171c',.2);
 for(const x of [.224,.614,.90]){disc(back(x),.504,.014,'#101317',.17);disc(back(x),.504,.011,spec.color,.48)}
 apertures(A,L);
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
export function touringTrim({T,lights,parts,mats,body,band,tube,pod,decal,plate,roofEdge,badge,upper,sides,medal,deckHeight,RoundedBoxGeometry}){
 const {sz,length:L}=body,paint=mats.paint,{box}=parts,S=sz;
 touringLamps(parts,mats,body,lights);
 for(const sign of [-1,1]){
  pod(paint,[sign*1.005,1.005,-.60],[.112,.070,.088],-sign*.18,sign,.14);
  parts.add(new RoundedBoxGeometry(.182,.098,.010,3,.005),mats.mirror,[sign*1.010,1.000,-.565],[0,-sign*.18,0]);
  box(mats.black,[sign*.875,.960,-.595],[.13,.05,.085],.02,[0,0,sign*.2]);
  for(const [z,y] of [[.06,.835],[.91,.842]]){band(paint,S(z),S(z+.215),y-.014,y+.014,.030,sign);tube(mats.chrome,[[S(z+.01),y+.002],[S(z+.107),y+.003],[S(z+.205),y+.002]],.003,sign,false,.031)}
  band(paint,0,.416,.184,.217,.015,sign,.008);
  band(mats.black,0,.424,.176,.19,.014,sign,.009);
  band(paint,L-.852,L,.309,.35,.017,sign,-.015);
  band(mats.black,L-.681,L,.261,.287,.012,sign,-.008);
  // Rails on short feet along the whole roof.
  const rail=[];
  for(let i=0;i<=14;i++){const e=roofEdge(3.05+i*.272),lift=Math.min(1,i/1.2,(14-i)/1.2);rail.push(new T.Vector3(sign*(e.x-.045),e.ye+.012+.030*lift,e.ze))}
  parts.add(new T.TubeGeometry(new T.CatmullRomCurve3(rail),sides(48),.0135,sides(10)<7?5:8),mats.rail);
  for(const q of [3.3,4.4,5.5,6.6]){const e=roofEdge(q);box(mats.rail,[sign*(e.x-.045),e.ye+.018,e.ze],[.022,.044,.09],.008)}
  band(paint,.50,S(-1.80),.172,.222,.026,sign,.012);
  parts.add(new T.CylinderGeometry(.03,.03,.165,sides(36),1,true),mats.chrome,[-.478+sign*.033,.245,2.258],[Math.PI/2,0,0]);
  parts.add(new T.CircleGeometry(.028,sides(36)),mats.floor,[-.478+sign*.033,.245,2.338]);
 }
 band(paint,L-.31,L,.845,.873,.018,1);band(paint,L-.31,L,.845,.873,.018,-1);
 box(mats.black,[0,.25,2.145],[1.157,.102,.28],.022);
 decal(mats.dark,false,0,.448,.56,.140,.012);decal(plate,false,0,.448,.52,.112,.020);
 decal(mats.dark,true,0,.755,.542,.13,.012);decal(plate,true,0,.755,.52,.112,.016);
 const bonnet=medal(.041,sides(40)),p=bonnet.getAttribute('position');
 for(let i=0;i<p.count;i++){const x=p.getX(i),z=-1.975+p.getY(i)*.9;p.setXYZ(i,-x,deckHeight(body,x,z)+.006,z)}
 bonnet.computeVertexNormals();parts.add(bonnet,mats.emblem);
 decal(mats.emblem,true,0,.925,.074,.074,.012,badge);decal(mats.emblem,true,.405,.901,.104,.04,.008,upper);
 // Roof spoiler over the rear window, aerial fin, wiper.
 const e=roofEdge(6.95);
 parts.add(new RoundedBoxGeometry(2*(e.x-.17),.026,.15,2,.011),paint,[0,e.yc-.020,e.zc+.035],[.20,0,0]);
 box(mats.tailstrip,[0,e.yc-.035,e.zc+.109],[.34,.014,.01],.003,[.20,0,0]);
 parts.add(new T.ConeGeometry(.032,.075,sides(10)),paint,[0,1.44,1.35],[.5,0,0]);
 parts.rod(mats.dark,[.02,1.035,2.235],[.36,1.055,2.205],.008,6);box(mats.dark,[0,1.02,2.245],[.07,.04,.05],.012);
}
