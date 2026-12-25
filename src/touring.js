import {apertures,loft,touringLamps} from './touring-lamps.js';
import {artwork,sideY,sideZ,deckZ,wallY} from './bodywork.js';

// E91 320d Touring LCI. The 2009 BMW dimension drawing gives 757 / 2760 / 1010 mm
// from bumper to axle, between axles and to the rear bumper. Coordinates are in metres.
const step=(v,a,b)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t)};
const waist=z=>.816+.048*z;
const handles=[.206,1.119];
export const e91={
 color:'#a9afb3',flake:.8,coat:.15,shine:300,crease:.81,dome:.018,fold:[.253,.219],nose:.26,flare:.015,fillet:.027,plate:'EDIS-91',dial:260,badge:'320d',
 axles:[-1.38,1.38],radius:.318,arch:.357,track:.765,
 plan:[[0,-2.137],[.22,-2.132],[.41,-2.111],[.64,-2.040],[.77,-1.950],[.84,-1.812],[.879,-1.49],[.894,-1.09],[.9059,-.4],[.9054,.5],[.897,1.08],[.892,1.53],[.876,1.86],[.848,2.117],[.798,2.254],[.711,2.33],[.543,2.369],[.27,2.386],[0,2.39]],
 front:[[.15,.048],[.19,.021],[.214,.014],[.245,.025],[.33,.012],[.391,.003],[.46,0],[.508,.003],[.54,.014],[.575,.039],[.682,.055],[.739,.066]],
 side:[[.16,.045],[.202,.024],[.245,.009],[.291,.004],[.316,.012],[.386,.021],[.562,.018],[.69,.008],[.78,0],[.88,.006],[.99,.031]],
 rear:[[.175,.103],[.245,.05],[.277,.044],[.315,.061],[.363,.022],[.412,.012],[.493,0],[.543,.005],[.578,.026],[.603,.055],[.694,.061],[.813,.074],[.861,.064],[.929,.079],[1,.105]],
 shoulder:[[-2.137,.723],[-2.02,.726],[-1.88,.745],[-1.69,.783],[-1.38,.833],[-1.08,.875],[-.78,.899],[-.4,.913],[.3,.941],[1.2,.968],[1.81,.981],[2.23,.99],[2.39,.985]],
 deck:[[-2.137,.723],[-2.04,.745],[-1.85,.825],[-1.5,.9],[-1.15,.943],[-.9,.968],[-.55,.986],[1.9,.98]],
 sill:[[-2.14,.176],[-1.78,.177],[-1,.176],[1.68,.189],[2.02,.213],[2.39,.225]],lean:.479,cowl:-.64,boot:2.22,
 hatch:{height:.094,side:.42,rear:.52},tuck:z=>.11*step(z,.7,1.89),
 // Each station pairs the centre of the roof with its outer edge. The screen
 // slopes all the way down to the tailgate, with a much shorter roof above it.
 silhouette:[[-1.025,.963,-.77,.898],[-.661,1.173,-.458,1.132],[-.322,1.338,-.143,1.295],[-.046,1.396,.072,1.348],[.379,1.418,.42,1.379],[.991,1.409,.983,1.364],[1.481,1.391,1.475,1.343],[1.86,1.348,1.781,1.295],[2.013,1.219,1.947,1.181],[2.165,1.072,2.097,1.052],[2.261,.985,2.179,.985]],
 relief(x,z,y){
  if(z<-1.78){
   // The V of the nose continues past both kidneys to the lower air intake.
   const v=.311+.438*(y-.417),fade=1-step(z,-1.975,-1.78);
   const nose=.023*(1-step(x,v-.025,v+.021))*step(y,.346,.52)-.02*(1-step(y,.53,.69));
   const duct=.021*(1-step(x,.282,.343))*step(y,.217,.255)*(1-step(y,.331,.373));
   const ridge=.021*(1-step(Math.abs(x-.346+.33*(y-.262)),.009,.055))*step(y,.202,.24)*(1-step(y,.343,.464));
   const scoop=.03*step(x,.34,.525)*step(y,.192,.317)*(1-step(y,.35,.425));
   return (nose-duct+ridge-scoop)*fade;
  }
  if(z>2.135){
   const recess=.048*(1-step(x,.295,.391))*step(y,.625,.697)*(1-step(y,.796,.842));
   const skirt=.012*(1-step(x,.62,.75))*(1-step(y,.291,.361));
   const corner=.018*step(x,.61,.812)*step(y,.57,.694)*step(z,2.135,2.29);
   return -recess-skirt-corner;
  }
  // The door scallop and the sharp, rising fold are part of the skin so the
  // reflection rolls over them when the car turns. They fade at the wheel arches.
  const h=y-waist(z),span=step(z,-1.76,-.88)*(1-step(z,1.7,2.13));
  const fold=.011*step(h,-.046,.001)*(1-step(h,.001,.03))-.011*step(h,.001,.038);
  const scallop=.016*step(y,.301,.51)*(1-step(h,-.167,-.007))*step(z,-1.14,-.82)*(1-step(z,.58,1.17));
  return span*(fold-.009)-scallop;
 }
};

export function touringWall(body){
 const {length:L,sz,spec}=body,A=artwork(4096,1024,0,L,...wallY,spec.color);
 const {fill,line,sketch,disc,gradient,clip,gap}=A,back=x=>L-x,Z=l=>l.map(([z,y])=>[sz(z),y]),R=l=>l.map(([x,y])=>[back(x),y]);
 A.ctx.fillStyle=gradient(0,.16,0,1,[[0,'#00000085'],[.19,'#00000012'],[.42,'#00000000'],[.87,'#ffffff08'],[1,'#ffffff15']]);
 A.ctx.fillRect(0,.1,L,1);
 // The bonnet closes against the sloping bumper on either side of the plate.
 gap([[0,.533],[.198,.534],[.292,.548],[.34,.604],[.40,.693],[.506,.692]]);
 gap([[.396,.556],[.533,.558],[.726,.567],[.898,.58],[sz(-1.632),.61]]);
 const mesh=[[-.03,.235],[.208,.235],[.277,.242],[.307,.258],[.339,.305],[.347,.347],[.336,.364],[.218,.366],[-.03,.366]];
 fill(mesh,gradient(0,.23,0,.37,[[0,'#191d1f'],[.35,'#0b0e11'],[1,'#020304']]),.08);
 clip(mesh,true,()=>{
  for(let i=-9;i<19;i++){
   const x=i*.021;
   sketch([[x,.219],[x+.148,.387]],'#373b3d',.0036);
   sketch([[x+.148,.219],[x,.387]],'#24292e',.0036);
  }
 });
 line(mesh,'#040506',.006,.1,{soft:true,close:true});
 line([[0,.227],[.243,.228],[.301,.245],[.347,.301]],'#ffffff55',.006,.45,{soft:true});
 for(const x of [.308,.79]){disc(x,.463,.012,'#101317',.17);disc(x,.463,.009,spec.color,.48)}
 line([[.554,.523],[.618,.529],[.62,.504],[.557,.499]],'#00000080',.004,.26,{close:true});
 gap([[0,.192],[.36,.196],[.619,.204],[.848,.219],[sz(-1.711),.23]]);
 // Door bottoms meet the sill, the rear shut line follows the arch.
 gap(Z([[-.765,.902],[-.817,.766],[-.816,.56],[-.793,.315],[-.777,.295]]));
 gap(Z([[.379,.945],[.382,.57],[.36,.295]]));
 gap(Z([[1.326,.968],[1.257,.861],[1.087,.664],[.993,.478],[.952,.295]]));
 gap(Z([[-1.016,.287],[.1,.294],[1.026,.298]]),false);
 line(Z([[-1.017,.274],[.1,.281],[1.026,.285]]),'#ffffff3c',.007,.45);
 const fold=Z([-1.744,-1.45,-1,-.5,0,.5,1,1.5,1.91].map(z=>[z,waist(z)]));
 line(fold,'#ffffff27',.007,.5);
 line(fold.map(([s,y])=>[s,y-.014]),'#00000026',.012,.49);
 for(const z of handles){
  const y=waist(z);
  disc(sz(z),y,.065,gradient(0,y-.045,0,y+.045,[[0,'#ffffff47'],[.4,'#080e1780'],[1,'#030507b0']]),.5,{ry:.042});
 }
 const repeat=Z([[-1.031,.618],[-1.003,.63],[-.925,.64],[-.923,.621],[-1.001,.609]]);
 fill(repeat,gradient(0,.61,0,.639,[[0,'#61666b'],[.6,'#ebeeef'],[1,'#888989']]),.39,{soft:true});
 line(repeat,'#1b2025',.003,.21,{close:true,soft:true});
 disc(sz(-.962),.625,.008,'#d4914d',.32,{ry:.005});
 // The shut line runs between the two red lenses and turns below the plate.
 gap(R([[0,.579],[.425,.579],[.51,.596],[.565,.65],[.583,.696]]));
 gap(R([[.625,.866],[.637,.933],[.648,.99]]));
 const well=R([[0,.832],[.371,.832],[.348,.735],[.32,.669],[.277,.642],[0,.642]]);
 fill(well,gradient(0,.64,0,.832,[[0,'#ffffff12'],[.24,'#00000028'],[.75,'#00000044'],[1,'#000000c4']]),.42);
 line(well.slice(1),'#00000082',.005,.34,{soft:true});
 line(R([[0,.831],[.388,.831],[.614,.868]]),'#101318b0',.006,.2);
 line(R([[0,.637],[.262,.637],[.314,.656],[.343,.697]]),'#ffffff54',.006,.46,{soft:true});
 gap(R([[.5,.592],[.642,.58],[.898,.584],[1.086,.604],[L-sz(1.576),.647]]));
 line(R([[0,.411],[.65,.414],[.97,.421],[L-sz(1.716),.439]]),'#ffffff32',.006,.48,{soft:true});
 line(R([[0,.405],[.65,.408],[.97,.415],[L-sz(1.716),.433]]),'#0000006c',.005,.28,{soft:true});
 fill(R([[-.04,.10],[-.04,.254],[.628,.254],[.692,.241],[.725,.207],[.76,.10]]),'#0d0f11',.12);
 fill([[-.05,.10],[-.05,.19],[.42,.19],[.80,.198],[.99,.198],[1.02,.10]],'#0d0f11',.12);
 for(const x of [.241,.688]){disc(back(x),.493,.012,'#101317',.17);disc(back(x),.493,.009,spec.color,.48)}
 apertures(A,L);
 return A.textures();
}

export function touringDeck(body){
 const A=artwork(1024,2048,-1,1,...deckZ,body.spec.color),{gap,line,fill}=A;
 for(const sign of [-1,1]){
  const flip=l=>l.map(([x,z])=>[sign*x,z]);
  gap(flip([[.58,-2.015],[.672,-1.81],[.728,-1.53],[.785,-1.134],[.81,-.838]]));
  line(flip([[.22,-2.049],[.308,-1.815],[.418,-1.32],[.492,-.99]]),'#ffffff26',.011,.5,{soft:true});
 }
 fill([[-.84,-.777],[-.5,-.96],[0,-1.063],[.5,-.96],[.84,-.777],[.84,-.5],[-.84,-.5]],'#0a0b0d',.12);
 return A.textures();
}

export function touringSide(body){
 const A=artwork(2048,512,...sideZ,...sideY,body.spec.color),{fill,line,gap}=A;
 const window=p=>fill(p,'#0a0f12',1);
 // BMW's rear quarter window doubles back sharply at the belt line.
 const edge=[[-.72,.912],[-.439,1.1],[-.218,1.235],[-.079,1.297],[.099,1.328],[.424,1.348],[.982,1.34],[1.488,1.314],[1.61,1.296],[1.697,1.265],[1.79,1.201],[1.836,1.139],[1.84,1.1],[1.823,1.071],[1.734,.99],[1.692,.983],[1.204,.971],[.35,.945]];
 fill(edge,'#07080a',.12);
 window([[-.591,.944],[-.422,1.074],[-.2,1.213],[-.059,1.274],[.117,1.305],[.302,1.318],[.314,.965]]);
 window([[.45,.969],[.439,1.319],[.969,1.314],[1.095,.988]]);
 window([[1.122,.99],[.997,1.312],[1.139,1.306],[1.27,.993]]);
 window([[1.361,.997],[1.216,1.303],[1.486,1.29],[1.604,1.271],[1.684,1.241],[1.766,1.183],[1.806,1.13],[1.809,1.103],[1.793,1.081],[1.717,1.009],[1.68,1.004]]);
 fill([[-.708,.916],[-.536,1.035],[-.51,.93]],'#0d0f11',.12);
 line(edge,'#1d2226',.018,.16,{close:true});
 line(edge,'#c7cdd2',.009,.47,{close:true});
 gap([[.378,.935],[.368,1.38]],false);gap([[1.16,1.36],[1.24,1.19],[1.326,.962]],true);
 gap([[1.743,1.307],[1.927,1.146],[2.074,.985]],true);
 return A.textures();
}

export function touringRoof(body,kind,n){
 const A=artwork(1024,512,0,n,0,1,body.spec.color),{fill,line,gap}=A;
 fill([[-.02,-.02],[-.02,.94],[1.73,.928],[1.953,.902],[2.009,.857],[2.04,-.02]],'#08090b',.1);
 fill([[.079,-.02],[.092,.77],[.157,.855],[.29,.879],[1.635,.875],[1.807,.856],[1.915,.802],[1.955,-.02]],'#0a0f12',1);
 // Panoramic glass over both rows of seats.
 fill([[2.75,-.02],[2.75,.60],[2.85,.66],[5.2,.66],[5.3,.60],[5.3,-.02]],'#07090b',.3);fill([[2.82,-.02],[2.82,.56],[4.0,.58],[4.0,-.02]],'#0a0f12',1);fill([[4.07,-.02],[4.07,.58],[5.22,.58],[5.22,-.02]],'#0a0f12',1);
 // The black ceramic border broadens around the wiper spindle.
 fill([[7.09,-.02],[7.09,.92],[9.985,.867],[9.985,-.02]],'#070a0e',.12);
 fill([[7.332,-.02],[7.352,.753],[7.429,.81],[7.574,.829],[9.371,.795],[9.554,.774],[9.591,.71],[9.606,.245],[9.496,.162],[9.429,.09],[9.42,-.02]],'#0a0f12',1);
 for(let i=0;i<11;i++)line([[7.546+i*.17,0],[7.546+i*.17,.802]],'#4a332752',.011,1);
 gap([[6.59,-.02],[6.609,.89],[6.72,1]],false);
 return A.textures();
}

/** Trim on the springs. Roof fittings leave with the glasshouse in the driver's view. */
export function touringTrim({T,lights,parts,mats,body,band,tube,pod,decal,plate,roofEdge,roofPoint,badge,upper,sides,medal,deckHeight,RoundedBoxGeometry,over}){
 const {sz}=body,{paint,black,dark}=mats,{box}=parts;
 touringLamps(parts,mats,body,lights);
 // Only the right rear wing has a filler flap.
 const flap=[[1.449,.79],[1.465,.768],[1.613,.768],[1.638,.787],[1.638,.868],[1.618,.886],[1.465,.884],[1.449,.868]];
 tube(dark,flap.map(([z,y])=>[sz(z),y]),.0028,1,true,.001);
 for(const sign of [-1,1]){
  const turn=[0,-sign*.18,0];
  pod(paint,[sign*.914,.99,-.605],[.08,.056,.084],turn[1],sign,.13);
  box(black,[sign*.848,.953,-.611],[.114,.031,.065],.014,[0,0,sign*.15]);
  box(black,[sign*.915,.987,-.574],[.153,.095,.013],.006,turn);
  parts.add(new RoundedBoxGeometry(.141,.081,.008,2,.004),mats.mirror,[sign*.915,.987,-.568],turn);
  // A body-coloured bow with a fixed cap at the rear of each handle.
  for(const z of handles){
   const grip=(dz,w,d)=>{
    const y=waist(z+dz),p=body.surf(sz(z+dz),y);
    return [[-.9,0],[-.65,.85],[.38,1],[.89,.63],[1,.1],[.5,-.4],[-.62,-.42]].map(([h,x])=>[sign*(p[0]+d+x*w),y+h*w,z+dz]);
   };
   parts.add(loft([grip(-.104,.011,-.022),grip(-.094,.014,.006),grip(-.062,.016,.019),grip(.033,.017,.022),grip(.066,.017,.013),grip(.071,.014,-.021)]),paint);
   parts.add(loft([grip(.07,.015,-.015),grip(.073,.017,.012),grip(.095,.016,.006),grip(.107,.01,-.019)]),paint);
  }
  band(black,0,sz(-1.80),.173,.191,.011,sign,.004);
  // Tapered aluminium rails turn down into two long feet at the ends.
  const rail=[];
  for(let i=0;i<=24;i++){
   const t=i/24,q=2.58+4.03*t,e=roofEdge(q),a=1-.057/e.x,p=roofPoint(q,a);
   const lift=step(t,0,.146)*(1-step(t,.854,1)),y=p[1]-.006+.044*lift;
   rail.push([[-.017,-.008],[-.014,.009],[-.009,.014],[.012,.013],[.017,.006],[.015,-.01],[.01,-.014],[-.01,-.014]].map(([x,h])=>[sign*(p[0]+x),y+h,p[2]]));
  }
  over.add(loft(rail),mats.rail);
  const mid=roofPoint(4.62,1-.057/roofEdge(4.62).x);
  over.box(mats.rail,[sign*mid[0],mid[1]+.018,mid[2]],[.024,.048,.077],.006);
 }
 // Oval 320d tailpipe with a rolled metal edge and a deep, unlit bore.
 const ring=(r,z)=>Array.from({length:sides(48)},(_,i)=>{
  const t=2*Math.PI*i/sides(48);
  return [-.48+.058*r*Math.cos(t),.248+.038*r*Math.sin(t),z];
 });
 parts.add(loft([ring(.93,2.18),ring(1,2.338),ring(.975,2.343),ring(.88,2.343),ring(.84,2.336),ring(.84,2.18)]),mats.chrome);
 parts.add(loft([ring(.845,2.336),ring(.81,2.304),ring(0,2.301)]),mats.floor);
 box(black,[0,.236,2.145],[1.157,.072,.28],.022);
 decal(dark,false,0,.45,.539,.127,.006);decal(plate,false,0,.45,.52,.112,.011);
 decal(dark,true,0,.741,.54,.128,.01);decal(plate,true,0,.741,.52,.112,.015);
 const bonnet=medal(.041,sides(40)),p=bonnet.getAttribute('position');
 for(let i=0;i<p.count;i++){const x=p.getX(i),z=-2.004+p.getY(i)*.908;p.setXYZ(i,-x,deckHeight(body,x,z)+.005,z)}
 bonnet.computeVertexNormals();parts.add(bonnet,mats.emblem);
 decal(mats.emblem,true,0,.904,.082,.08,.008,badge);decal(mats.emblem,true,.482,.907,.145,.045,.009,upper);
 const m=sides(36),lip=[],stop=[];
 const across=(q,a)=>{const [x,y,z]=roofPoint(q,Math.abs(a));return [Math.sign(a)*x,y,z]};
 for(let i=0;i<=m;i++){
  const a=2*i/m-1,A=across(6.57,a*.965),B=across(6.95,a*.96),E=across(7.31,a*.95);
  const y=B[1]-.018,z=B[2]+.135-.104*a**4;
  lip.push([A,[B[0],B[1]+.008,B[2]],[B[0],y+.005,z-.015],[B[0],y,z],[B[0],y-.021,z-.008],[E[0],E[1]-.008,E[2]-.01],A]);
  if(Math.abs(B[0])<.234)stop.push([[B[0],y-.002,z+.001],[B[0],y-.017,z-.003]]);
 }
 over.add(loft(lip),paint);
 over.strip(mats.tailstrip,stop.map(p=>p[0]),stop.map(p=>p[1]));
 const fin=new T.ConeGeometry(.05,.06,sides(16)),f=fin.getAttribute('position');
 for(let i=0;i<f.count;i++){const h=f.getY(i)+.03;f.setXYZ(i,f.getX(i)*.42,h,f.getZ(i)*1.25+h*1.1)}
 fin.computeVertexNormals();over.add(fin,paint,[0,1.379,1.477]);
 // Follow the curved glass at the base of each screen. The front blades
 // park just above the black border.
 for(const start of [-.79,.019]){
  const front=(a,q,h)=>{const [x,y,z]=across(q,a);return [x,y+h,z-h*.54]};
  const blade=Array.from({length:8},(_,i)=>front(start+.78*i/7,.122+i*.005,.008));
  over.line(dark,blade,.007,6);
  over.line(black,[front(start-.023,.025,.002),front(start+.09,.124,.019),front(start+.381,.143,.016)],.009,6);
 }
 // The rear blade follows the compound curve of the glass.
 const onGlass=(q,a,off)=>{const [x,y,z]=across(q,a);return [x,y+off*.65,z+off*.76]};
 const spindle=onGlass(9.61,0,.023),blade=Array.from({length:8},(_,i)=>onGlass(9.48-i*.025,-.091-.063*i,.01));
 over.rod(black,onGlass(9.61,0,-.006),spindle,.021,10);
 over.line(dark,blade,.007,6);
 over.line(black,[spindle,onGlass(9.45,-.055,.028),onGlass(9.39,-.30,.021)],.014,8);
}
