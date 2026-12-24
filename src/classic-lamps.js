import * as T from 'three';
import {enamel,paintedLabel} from './car.js';
import {sheet,line} from './classic-coupe.js';

const {lerp:mix}=T.MathUtils;

function registration(plate){
 const label=paintedLabel(832,184,c=>{
  c.fillStyle='#171b1e';c.fillRect(0,0,832,184);
  c.fillStyle='#e2e4df';c.fillRect(6,6,820,172);
  c.strokeStyle='#323637';c.lineWidth=5;c.strokeRect(13,13,806,158);
  c.fillStyle='#143b8b';c.fillRect(6,6,71,172);
  c.textAlign='center';c.fillStyle='#ffe565';
  for(let i=0;i<12;i++){
   c.beginPath();c.arc(42+22*Math.cos(i*Math.PI/6),55+22*Math.sin(i*Math.PI/6),3.7,0,2*Math.PI);c.fill();
  }
  c.fillStyle='white';c.font='bold 43px Arial';c.fillText('LV',42,153);
  c.font='bold 161px Arial, sans-serif';
  c.fillStyle='#858986';c.fillText(plate,448,151,616);
  c.fillStyle='#101419';c.fillText(plate,448,149,616);
  c.fillStyle='#797e82';
  for(const x of [112,781]){c.beginPath();c.arc(x,96,7,0,2*Math.PI);c.fill()}
 });
 const m=enamel(0xffffff,46,0x353639);m.map=label.map;label.dispose();return m;
}

// The fluted inner lens and the smooth cover have different reflections.
// Keep the tiny pressed prisms from sparkling once they are subpixel.
function prism(m,rear=false){
 const before=m.onBeforeCompile,key=m.customProgramCacheKey();
 m.customProgramCacheKey=()=>key+'-classic-prism'+rear;
 m.onBeforeCompile=(shader,renderer)=>{
  before.call(m,shader,renderer);
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   float cell=sin(carPoint.x*1100.)*sin(carPoint.y*1410.);
   float flute=sin(carPoint.x*790.);
   float amount=1.-smoothstep(.0012,.0038,length(fwidth(carPoint)));
   outgoingLight*=1.+amount*(.15*cell+.10*flute);
   outgoingLight+=.012*amount*max(0.,flute);
   ${rear?`
    // Two shallow reflector cups behind each red lamp. The stepped
    // Fresnel ridges diffuse the filaments along the full stop band.
    vec2 p=vec2(abs(carPoint.x),carPoint.y);
    float r=length(vec2(min(abs(p.x-.46),abs(p.x-.642)),(p.y-.786)*1.48));
    float cup=1.-smoothstep(.056,.097,r);
    float rings=sin(r*1330.)*amount;
    float band=smoothstep(.741,.762,p.y)*(1.-smoothstep(.807,.838,p.y));
    if(p.y<.45){
     // The low bumper strip is a passive reflector, even under braking.
     outgoingLight=vec3(.146,.004,.006)*(.82+.18*cell*amount)*nightState[0].w+reflectedLight.directSpecular*.17;
    }else{
     float stop=smoothstep(.35,1.,emissive.r);
     float core=exp(-430.*r*r)*stop*band;
     outgoingLight*=vec3(.73+.24*band,.47,.49);
     outgoingLight+=vec3(.25,.008,.002)*band*cup*(.82+.18*rings);
     outgoingLight+=vec3(.64,.104,.016)*core*(1.+.21*rings);
    }
   `:''}
   #include <opaque_fragment>`);
 };
}

export function fascias(parts,m,lod,face,plate){
 const {shadow,steel,bright,red,trim,tail,reverse,orange,head,clear}=m;
 const count=lod?14:28;
 for(const mat of [tail,reverse,orange,clear])prism(mat,mat===tail);

 // Panels follow the bumper camber in both axes. Coordinates describe
 // the lower and upper edges at each point across the moulded opening.
 function panel(rear,side,outline,mat,depth,pad=0,bow=0){
  const first=outline[0][0],last=outline.at(-1)[0],mid=(first+last)/2;
  const rows=(bow?[0,.22,.5,.78,1]:[0,.5,1]).map(t=>outline.map(([x,low,high])=>{
   const dx=(x-mid)*2/(last-first);
   return face(rear,side*(x-pad*dx),mix(low+pad,high-pad,t),
    depth+bow*(1-dx*dx)*4*t*(1-t));
  }));
  sheet(parts,mat,rows,rear?side<0:side>0);
 }
 // The outside skin rolls into each aperture. The short return catches
 // light on the upper edge and puts the slats and reflectors in shadow.
 function surround(rear,side,outline,mat,profile){
  const first=outline[0][0],last=outline.at(-1)[0],mid=(first+last)/2;
  const rows=profile.map(([pad,depth])=>{
   const edges=outline.map(([x,lo,hi])=>{
    const u=side*(x-pad*2*(x-mid)/(last-first));
    return [face(rear,u,lo+pad,depth),face(rear,u,hi-pad,depth)];
   });
   return [...edges.map(e=>e[0]),...edges.map(e=>e[1]).reverse(),edges[0][0]];
  });
  sheet(parts,mat,rows);
 }
 function intake(side,outline){
  surround(false,side,outline,red,[[-.014,-.002],[-.009,.006],[-.004,.013],[0,.015],[.003,.014]]);
  surround(false,side,outline,trim,[[.003,.014],[.009,.012],[.015,.003]]);
  panel(false,side,outline,shadow,.006,.009);
 }
 function reflector(side,x,y,r){
  const point=([a,d],i)=>{
   const t=i*2*Math.PI/count;
   return face(false,side*(x+r*a*Math.cos(t)),y+r*a*Math.sin(t),d);
  };
  function bowl(mat,section){
   const rows=section.map(p=>Array.from({length:count+1},(_,i)=>point(p,i)));
   sheet(parts,mat,rows,side<0);
  }
  bowl(trim,[[1.045,.013],[1.028,.024],[.93,.025]]);
  bowl(bright,[[.957,.025],[.918,.027],[.872,.025],[.835,.021]]);
  if(x>.5&&r>.05){
   bowl(head,[[.854,.0215],[.77,.018],[.69,.019]]);
   bowl(trim,[[.71,.019],[.63,.023],[.56,.024]]);
   bowl(bright,[[.579,.024],[.54,.025],[.497,.024]]);
   bowl(steel,[[.515,.025],[.41,.03],[.22,.032],[0,.034]]);
   bowl(clear,[[.503,.026],[.425,.03],[.24,.033],[0,.035]]);
  }else{
   bowl(head,[[.854,.0215],[.68,.016],[.48,.014],[.27,.016]]);
   bowl(steel,[[.28,.017],[.23,.022],[.13,.021]]);
   bowl(head,[[.14,.022],[.09,.025],[0,.027]]);
  }
 }
 const front=[[.319,.572,.643],[.328,.553,.665],[.348,.54,.67],[.42,.535,.675],
  [.52,.533,.682],[.604,.535,.683],[.678,.539,.685],[.73,.55,.685],
  [.764,.566,.682],[.789,.589,.67],[.805,.616,.655]];
 const rear=[[.352,.69,.795],[.361,.665,.824],[.383,.654,.834],[.459,.652,.838],
  [.533,.648,.84],[.621,.648,.84],[.694,.65,.838],[.747,.654,.835],
  [.779,.669,.826],[.802,.69,.808],[.818,.711,.786]];
 for(const s of [-1,1]){
  surround(false,s,front,trim,[[-.005,.001],[-.002,.015],[0,.03],[.005,.031],[.008,.012]]);
  panel(false,s,front,trim,.01,.006);
  reflector(s,.416,.606,.057);
  reflector(s,.564,.609,.061);
  panel(false,s,[[.66,.555,.666],[.693,.559,.673],[.734,.569,.672],[.763,.584,.67],[.785,.617,.655]],orange,.018,.002,.006);
  panel(false,s,front,clear,.031,.004,.006);
  if(!lod)for(const y of [.579,.599,.619,.639]){
   const path=[.664,.693,.72,.743].map(x=>face(false,s*x,y,.024));
   line(parts,bright,path,.0011,3);
  }
  // Fog-light scoops and a short return around the circular glass.
  const fog=[[.501,.285,.37],[.519,.259,.401],[.583,.257,.41],[.644,.262,.41],
   [.699,.279,.404],[.728,.308,.389],[.741,.337,.37]];
  intake(s,fog);
  reflector(s,.614,.335,.043);
  surround(true,s,rear,trim,[[-.005,.001],[-.002,.016],[0,.03],[.005,.03],[.008,.011]]);
  panel(true,s,rear,tail,.012,.007,.009);
  // One clear reversing cell and an amber cell per side in the red lens.
  panel(true,s,[[.381,.697,.743],[.399,.692,.745],[.49,.691,.745],[.529,.691,.744]],reverse,.026,.002,.002);
  panel(true,s,[[.678,.69,.745],[.714,.692,.745],[.76,.7,.746],[.792,.717,.746]],orange,.025,.002,.002);
  for(const y of [.686,.749,.802]){
   const path=rear.slice(1,-2).map(([x])=>face(true,s*x,y,.026));
   line(parts,trim,path,.0026,4);
  }
  panel(true,s,rear,clear,.029,.006,.006);
  panel(true,s,[[.545,.353,.38],[.556,.347,.385],[.672,.35,.386],[.699,.36,.38]],tail,.008);
  const cut=[[.288,.631],[.315,.631],[.37,.632],[.45,.634],[.567,.635],[.663,.636],
   [.74,.639],[.784,.643],[.813,.647],[.836,.652],[.858,.656],[.878,.662]];
  line(parts,trim,cut.map(([x,y])=>face(true,s*x,y,.003)),.0032,4);
  const lampEdge=[[.331,.636],[.331,.686],[.337,.805],[.353,.834],
   [.394,.848],[.505,.853],[.584,.861],[.61,.881],[.614,.897]];
  line(parts,trim,lampEdge.map(([x,y])=>face(true,s*x,y,.002)),.0025,4);
  const brow=[.014,.197,.306,.407,.538,.623,.715,.764,.805,.836,.858];
  line(parts,trim,brow.map(x=>face(false,s*x,.503+.026*x*x,.003)),.0028,4);
 }

 // Four inset blades above the plate, an open lower intake with a
 // recessed radiator and vertical supports, and a moulded chin spoiler.
 const grille=[[-.316,.581,.629],[-.302,.551,.656],[-.268,.54,.665],[-.148,.54,.666],
  [0,.541,.668],[.148,.54,.666],[.268,.54,.665],[.302,.551,.656],[.316,.581,.629]];
 surround(false,1,grille,trim,[[-.004,.001],[0,.02],[.005,.024],[.009,.02],[.014,.005]]);
 panel(false,1,grille,shadow,.007,.01);
 for(let i=0;i<4;i++){
  const y=.562+i*.027;
  const points=[-.281,-.21,-.105,0,.105,.21,.281].map(x=>face(false,x,y,.018));
  const section=[[.003,-.012],[.003,0],[.001,.002],[-.003,.002],[-.004,-.009]];
  sheet(parts,steel,section.map(([h,d])=>points.map(([x,y,z])=>[x,y+h,z-d])));
 }
 const opening=[[-.47,.343,.383],[-.448,.284,.41],[-.412,.247,.421],[-.355,.242,.422],
  [-.247,.239,.423],[-.125,.239,.423],[0,.238,.424],[.125,.239,.423],[.247,.239,.423],
  [.355,.242,.422],[.412,.247,.421],[.448,.284,.41],[.47,.343,.383]];
 intake(1,opening);
 for(const y of [.27,.307,.344,.381]){
  const path=opening.slice(2,-2).map(([x])=>face(false,x,y,.015));
  line(parts,trim,path,.005,4);
 }
 if(!lod)for(let i=-13;i<=13;i++){
  const x=i*.03;parts.rod(trim,face(false,x,.254,.012),face(false,x,.409,.012),.0025,4);
 }
 for(const rear of [false,true]){
  const path=Array.from({length:49},(_,i)=>(rear?.891:.876)*(i/24-1));
  sheet(parts,trim,[.15,.167,.186].map(y=>path.map(x=>{
   const p=face(rear,x,y,.007);
   p[0]+=Math.sign(x)*.003*T.MathUtils.smoothstep(Math.abs(x),.704,.876);
   return p;
  })),!rear);
 }

 // The original wing emblem, pressed LV number plates and their carriers.
 const number=registration(plate||'PR-1905');
 for(const back of [false,true]){
  const s=back?1:-1,y=back?.542:.453,z=s*(back?2.178:2.226);
  parts.box(trim,[0,y,z-s*.016],[.568,.146,.044],.016);
  parts.box(shadow,[0,y,z+s*.006],[.536,.124,.009],.004);
  parts.add(new T.PlaneGeometry(.52,.112),number,[0,y,z+s*.012],[0,back?0:Math.PI,0]);
  const badge=back?.789:.605;
  const [,y0,z0]=face(back,0,badge,.027);
  parts.rod(bright,[0,y0,z0],[0,y0,z0+s*.006],.029,20);
  parts.rod(trim,[0,y0,z0+s*.006],[0,y0,z0+s*.008],.022,20);
  for(const side of [-1,1])line(parts,bright,[[0,y0-.009,z0+s*.009],[side*.031,y0+.006,z0+s*.01],
   [side*.078,y0+.013,z0+s*.009],[side*.098,y0+.021,z0+s*.008]],.0048);
 }
 parts.box(trim,[0,.64,2.18],[.584,.035,.038],.014);
 parts.box(red,[0,.659,2.187],[.603,.032,.044],.013);
 parts.box(steel,[0,.642,2.2],[.566,.005,.009],.002);
 const diffuser=[[-.788,.195,.242],[-.746,.164,.293],[-.66,.161,.308],
  [-.53,.16,.309],[-.35,.157,.297],[0,.156,.295],[.35,.157,.297],[.53,.16,.309],
  [.66,.161,.308],[.746,.164,.293],[.788,.195,.242]];
 panel(true,1,diffuser,trim,.014);
 for(const x of [-.365,-.16,.16,.365]){
  parts.box(trim,face(true,x,.224,.011),[.018,.123,.051],.005);
 }
 for(const x of [-.659,-.551]){
  const pipe=(mat,profile)=>parts.add(new T.LatheGeometry(profile.map(([r,d])=>new T.Vector2(r,d)),count),
   mat,[x,.224,2.157],[Math.PI/2,0,0]);
  pipe(bright,[[.047,-.128],[.047,.015],[.045,.019],[.041,.019],[.04,.015]]);
  pipe(shadow,[[.04,.016],[.04,-.015],[0,-.015]]);
 }
 // A thin airfoil on two short posts with a flush stop light.
 const spans=[-.785,-.775,-.755,-.703,-.565,-.32,0,.32,.565,.703,.755,.775,.785];
 const foil=spans.map(x=>{
  const z=2.085-.105*x*x,y=1.006+.026*x*x;
  const taper=mix(1,.18,T.MathUtils.smoothstep(Math.abs(x),.745,.785));
  return [[-.08,0],[-.072,.013],[-.038,.023],[.043,.022],[.08,.016],
   [.087,.01],[.086,-.005],[.069,-.01],[-.02,-.018],[-.069,-.011],[-.08,0]]
   .map(([d,h])=>[x,y+h*taper,z+d*taper]);
 });
 sheet(parts,red,foil);
 for(const s of [-1,1]){
  const support=[[.914,.049,.078,2.019],[.933,.04,.067,2.026],[.95,.027,.049,2.039],
   [.984,.023,.04,2.055],[1.003,.039,.056,2.055]];
  sheet(parts,red,support.map(([y,w,d,z])=>Array.from({length:13},(_,i)=>
   [s*.55+w*Math.cos(i*Math.PI/6),y,z+d*Math.sin(i*Math.PI/6)])));
 }
 parts.box(tail,[0,1.012,2.175],[.432,.018,.009],.004);
}
