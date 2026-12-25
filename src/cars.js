import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {assembly,buildDash,contactShadow,enamel,lacquer,makeClassic,paintedLabel,plain,plate} from './car.js';
import {detail,artwork,coachwork,deckGeometry,deckHeight,deckZ,roofGrid,shell,sideY,sideZ,wallGeometry,wallY} from './bodywork.js';

import {light} from './device.js';

const pi=Math.PI;
// Round parts of the simplified model need far fewer sides.
const sides=n=>detail.grid<1?Math.max(6,Math.round(n*.3)):n;
export const garage=[
 {id:'bmw',name:'BMW E46',detail:'Aizmugures piedziņa'},
 {id:'golf',name:'VW Golf 4',detail:'Priekšas piedziņa'},
 {id:'golf3',name:'VW Golf 3',detail:'Priekšas piedziņa'},
 {id:'classic',name:'Sarkanais',detail:'Līdzšinējais auto'}
];

// Dimensions follow the factory length, width, height and wheelbase:
// Golf 3 4.020 x 1.695 x 1.405 / 2.475, 
// E46 saloon 4.471 x 1.739 x 1.415 / 2.725, Golf 4 4.149 x 1.735 x 1.444 / 2.511.
const bmw={
 color:'#091333',flake:.16,coat:.062,shine:800,crease:.80,dome:.013,lip:.075,nose:.42,plate:'BEMBIS',axles:[-1.3625,1.3625],radius:.32,arch:.36,track:.756,
 plan:[[0,-2.11],[.35,-2.095],[.6,-2.045],[.735,-1.95],[.812,-1.79],[.848,-1.45],[.86,-1],[.8695,-.2],[.869,.6],[.86,1.3],[.84,1.8],[.795,2.12],[.70,2.275],[.5,2.335],[.25,2.356],[0,2.36]],
 front:[[.16,.075],[.23,.012],[.33,0],[.505,0],[.545,.034],[.62,.046],[.735,.082]],
 side:[[.16,.055],[.235,.03],[.27,.012],[.42,.008],[.56,0],[.68,.007],[.775,.013],[.80,.003],[.822,.012],[.88,.024],[.97,.042]],
 rear:[[.16,.07],[.26,.014],[.36,.004],[.565,0],[.605,.034],[.8,.038],[.98,.055]],
 shoulder:[[-2.11,.722],[-1.9,.758],[-1.5,.826],[-1,.89],[-.6,.922],[.3,.945],[1.2,.968],[1.75,.985],[2.05,.975],[2.25,.955],[2.36,.95]],
 deck:[[-2.11,.722],[-2.0,.782],[-1.8,.846],[-1.5,.9],[-1.2,.938],[-.9,.968],[-.5,.99],[1.5,1.03],[1.9,1.026],[2.15,1.02],[2.25,1.032],[2.31,1.032],[2.36,.95]],
 sill:[[-2.1,.185],[-1.7,.2],[1.7,.2],[2.36,.25]],lean:.56,cowl:-.60,boot:1.42,
 silhouette:[[-.96,.955,-.69,.925],[-.6,1.15,-.42,1.115],[-.24,1.332,-.11,1.302],[-.03,1.385,.08,1.345],[.34,1.415,.35,1.373],[.74,1.402,.72,1.36],[1.03,1.352,.98,1.312],[1.33,1.222,1.24,1.188],[1.61,1.068,1.52,1.04],[1.76,1.038,1.74,.995]]
};
const golf={
 color:'#c6cacf',flake:.5,plate:'GOLFS',axles:[-1.2555,1.2555],radius:.317,arch:.367,track:.757,
 plan:[[0,-2.12],[.35,-2.1],[.6,-2.035],[.74,-1.92],[.81,-1.75],[.845,-1.45],[.86,-1],[.8675,-.2],[.867,.6],[.862,1.3],[.84,1.68],[.795,1.88],[.69,1.98],[.4,2.02],[0,2.03]],
 front:[[.16,.07],[.24,.012],[.34,0],[.5,0],[.545,.018],[.62,.035],[.75,.09]],
 side:[[.16,.055],[.24,.02],[.42,.004],[.6,0],[.76,.008],[.88,.022],[.99,.04]],
 rear:[[.16,.07],[.25,.012],[.34,0],[.56,0],[.605,.042],[.75,.05],[.98,.115]],
 shoulder:[[-2.12,.718],[-1.9,.77],[-1.5,.852],[-1,.922],[-.6,.958],[.3,.975],[1.2,.985],[1.9,.99],[2.03,.982]],
 deck:[[-2.12,.718],[-2,.79],[-1.6,.893],[-1.2,.96],[-.9,.996],[-.5,1.02],[1.7,1.0],[2.03,.982]],
 sill:[[-2.1,.19],[-1.7,.205],[1.6,.205],[2.03,.25]],lean:.5,cowl:-.60,boot:1.74,
 silhouette:[[-.97,.985,-.7,.96],[-.62,1.19,-.42,1.155],[-.25,1.372,-.1,1.335],[-.05,1.415,.08,1.375],[.35,1.444,.36,1.398],[.95,1.426,.94,1.382],[1.47,1.38,1.42,1.336],[1.56,1.343,1.5,1.3],[1.7,1.185,1.645,1.16],[1.858,1.0,1.81,.99]]
};

// Five-door car in turquoise green. Paint and equipment follow the author's
// photograph, which is not published; proportions also Wikimedia Commons.
const golf3={
 color:'#009478',lift:.025,flake:.12,coat:.085,shine:800,crease:.772,dome:.010,fillet:.055,tuck:{height:.10,side:.35,rear:.55},flare:.026,plate:'GOLFS 3',axles:[-1.2375,1.2375],radius:.303,arch:.338,track:.744,nose:.10,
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

const kidneyShape=[[.034,.572],[.024,.61],[.021,.662],[.028,.692],[.052,.706],[.14,.712],[.25,.709],[.293,.698],[.309,.67],[.3,.625],[.272,.58],[.23,.555],[.14,.545],[.062,.55]];
/** Polygon with every corner rounded to about radius r, or one radius per corner. */
function rounded(points,r,steps=6){
 return points.flatMap((p,i)=>{
  const n=points.length,to=q=>{const x=q[0]-p[0],y=q[1]-p[1],l=Math.hypot(x,y)||1,k=Math.min(r[i]??r,l*.48)/l;return [p[0]+x*k,p[1]+y*k]};
  const a=to(points[(i+n-1)%n]),b=to(points[(i+1)%n]);
  return Array.from({length:steps+1},(_,j)=>{const t=j/steps,u=1-t;return [u*u*a[0]+2*u*t*p[0]+t*t*b[0],u*u*a[1]+2*u*t*p[1]+t*t*b[1]]});
 });
}
/** Smoothly shaded surface through rows of points. */
function smoothRows(rows){
 const n=rows[0].length,index=[],g=new T.BufferGeometry();
 for(let i=1;i<rows.length;i++)for(let j=1;j<n;j++){const a=(i-1)*n+j-1,b=a+1,c=a+n,d=c+1;index.push(a,c,b,b,c,d)}
 g.setAttribute('position',new T.Float32BufferAttribute(rows.flat(2),3));
 g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(rows.length*n*2),2));
 g.setIndex(index);g.computeVertexNormals();
 return g;
}
function wallArt(body,kind){
 const {length:L,sz,spec}=body,A=artwork(4096,1024,0,L,...wallY,spec.color);
 const {fill,line,disc,rect,gap,gradient,clip}=A,back=x=>L-x,Z=(list)=>list.map(([z,y])=>[sz(z),y]);
 // Baked shade below the waist crease and at the sills.
 A.ctx.fillStyle=gradient(0,.16,0,1,[[0,'#00000070'],[.13,'#00000024'],[.3,'#00000000'],[.7,'#ffffff08'],[.725,'#00000020'],[.8,'#00000000'],[1,'#ffffff10']]);
 A.ctx.fillRect(0,.1,L,1);
 const lens=(x,y,r,inner='#aeb9c0')=>{
  disc(x,y,r,'#30363b',.8);disc(x,y,r*.92,kind==='bmw'?'#5b656c':'#828d95',.8,{lamp:.35});
  disc(x,y,r*.76,'#4d565d',.8,{lamp:.6});disc(x+r*.1,y+r*.12,r*.44,inner,.8,{lamp:1});disc(x,y,r*.18,'#e8eef1',.8,{lamp:1});
 };
 // Halogen reflector behind clear glass: dark bowl, bright rim and upper crescent.
 const reflector=(x,y,r)=>{
  const ring=Array.from({length:32},(_,i)=>[x+r*Math.cos(i*pi/16),y+r*Math.sin(i*pi/16)]);
  // Dark bowl; the light catches only its upper edge and a small patch beside the bulb.
  fill(ring,gradient(0,y-r,0,y+r,[[0,'#0d1113'],[.5,'#171c20'],[1,'#2b3337']]),.3,{lamp:.4});
  const arc=(r0,r1,a,b)=>{const p=[];for(let i=0;i<=14;i++){const q=a+(b-a)*i/14;p.push([x+r0*Math.cos(q),y+r0*Math.sin(q)])}
   for(let i=14;i>=0;i--){const q=a+(b-a)*i/14,w=Math.sin(pi*i/14);p.push([x+(r0-(r0-r1)*w)*Math.cos(q),y+(r0-(r0-r1)*w)*Math.sin(q)])}return p};
  fill(arc(r*.94,r*.42,.25,2.75),gradient(0,y+r*.2,0,y+r,[[0,'#59656b'],[1,'#c3ccd0']]),.8,{lamp:.5});
  fill(arc(r*.9,r*.66,3.5,5.6),'#3a4449',.3,{lamp:.4});
  disc(x,y+r*.05,r*.15,'#39434a',.8,{lamp:.9});
  line(ring,'#3d474c',.003,.4,{close:true});
 };
 if(kind==='bmw'){
  // Kidneys: black openings with fine bright vertical bars.
  const kidney=kidneyShape;
  fill(kidney,'#040506',.1,{soft:true});
  clip(kidney,true,()=>{for(let i=0;i<11;i++){const x=.042+i*.0245;line([[x,.52],[x+.005,.74]],'#101317',.011,.1);line([[x,.56],[x+.004,.695]],'#8d969b',.0028,.4)}});
  // Facelift headlamp, dark inside with twin projectors and a clear corner.
  const lamp=[[.322,.615],[.35,.658],[.40,.692],[.49,.709],[.62,.715],[.80,.716],[.93,.712],[.985,.698],[.995,.665],[.965,.622],[.90,.584],[.80,.56],[.72,.556],[.655,.566],[.612,.586],[.56,.587],[.47,.588],[.37,.596]];
  fill(lamp,'#15191d',.8,{soft:true});
  clip(lamp,true,()=>{
   reflector(.535,.652,.06);reflector(.677,.638,.077);
   fill([[.735,.54],[.768,.64],[.78,.73],[1.05,.73],[1.05,.54]],'#7d888e',.8,{lamp:.04});
   for(let i=0;i<9;i++)line([[.765+i*.028,.56],[.797+i*.027,.72]],'#dfe5e870',.004,.8);
   fill([[.80,.592],[.822,.695],[.94,.695],[.935,.63],[.88,.596]],'#c0c6c6',.8,{soft:true});
   line([[.732,.55],[.765,.64],[.778,.73]],'#14181c',.012,.5);
  });
  line(lamp,'#04060a',.008,.2,{soft:true,close:true});
  line([[0,.527],[.3,.529],[.6,.538],[.9,.553],[sz(-1.69),.575]],'#04050a',.009,.1,{soft:true});
  // M bumper: mesh, brake ducts and round fog lamps.
  const mesh=[[-.05,.235],[.33,.25],[.4,.318],[.37,.342],[-.05,.35]];
  fill(mesh,'#08090b',.1);
  clip(mesh,false,()=>{for(let i=-14;i<34;i++){line([[i*.02,.22],[i*.02+.14,.36]],'#59616a',.0032,.3);line([[i*.02+.14,.22],[i*.02,.36]],'#59616a',.0032,.3)}});
  fill([[.47,.258],[.482,.338],[.505,.352],[.76,.356],[.76,.25],[.49,.248]],'#050608',.08);
  line([[.466,.25],[.76,.243]],'#ffffff30',.006,.6);
  disc(.745,.302,.066,'#07090c',.2);disc(.745,.302,.05,'#74776d',.8,{lamp:.02});disc(.752,.312,.026,'#8a8c82',.8,{lamp:.1});
  line([[0,.205],[.5,.21],[.8,.225],[1.0,.24]],'#00000090',.012,.2,{soft:true});
  // Flanks.
  const door=.02;
  gap(Z([[-.86,.90],[-.9,.7],[-.885,.45],[-.84,.27],[-.7,.235]]));
  gap(Z([[.29+door,.945],[.29+door,.5],[.28,.27],[.2,.235]]));
  gap(Z([[1.12,.965],[1.15,.86],[1.1,.74],[1.0,.6],[.94,.42],[.9,.27],[.8,.235]]));
  gap(Z([[-.90,.275],[0,.27],[.88,.275]]),false);
  fill(Z([[-1.035,.752],[-.93,.765],[-.925,.786],[-.99,.788],[-1.035,.775]]),'#e8921f',.8,{soft:true});
  for(const [z,y] of [[.16,.822],[.96,.835]])disc(sz(z),y,.075,'#04060f90',.5,{ry:.03});
  gap(Z([[1.42,.73],[1.6,.73],[1.61,.89],[1.43,.89]]),true,true);
  // Rear lamps: red wrap, clear upper indicator and reversing panel.
  // Measured on the photograph: the boot shut line meets the lamp half a metre from the centre.
  const R=l=>l.map(([x,y])=>[back(x),y]);
  const lampOuter=R([[.466,.613],[.507,.757],[.548,.852],[.655,.856],[.715,.846],[.775,.80],[.86,.735],[.905,.695],[.90,.64],[.86,.615]]);
  const lampInner=R([[.454,.615],[.495,.762],[.40,.767],[.362,.755],[.341,.71],[.345,.65],[.375,.622]]);
  fill(lampOuter,'#9c0e18',.45,{brake:.85});
  clip(lampOuter,false,()=>{
   fill(R([[.4,.757],[.4,.9],[1.1,.9],[1.1,.757]]),'#6f0d16',.45,{brake:.4});
   fill(R([[.4,.712],[.4,.759],[1.1,.759],[1.1,.712]]),'#aaa09e',.45,{lamp:.02});
   for(let i=0;i<27;i++)line(R([[.46+i*.022,.712],[.46+i*.022,.759]]),'#efe6e450',.004,.45);
   for(let i=0;i<14;i++)line(R([[.4,.622+i*.018],[1.1,.622+i*.018]]),'#3c050a48',.0028,.45);
  });
  fill(lampInner,'#96343b',.45,{brake:.15});
  clip(lampInner,false,()=>{
   fill(R([[.3,.60],[.3,.68],[.6,.68],[.6,.60]]),'#a81c26',.45,{brake:.4});
   line(R([[.345,.695],[.353,.738],[.375,.759],[.41,.764],[.52,.759]]),'#c4c9cb',.026,.8);
  });
  for(const p of [lampOuter,lampInner])line(p,'#04050a',.007,.2,{close:true});
  gap([[back(0),.60],[back(.42),.601],[back(.46),.613]]);
  gap([[back(.501),.757],[back(.553),.865],[back(.60),.93]]);
  rect(back(.33),.655,L,.81,'#080b1b',.4);
  line([[back(0),.587],[back(.5),.588],[back(.9),.59],[sz(1.76),.595]],'#04050a',.008,.1,{soft:true});
  line([[back(0),.322],[back(.6),.325],[back(.95),.345]],'#00000090',.012,.25,{soft:true});
  line([[back(0),.337],[back(.6),.34],[back(.93),.358]],'#ffffff2c',.016,.6,{soft:true});
  fill([[back(.55),.19],[back(.48),.31],[L,.318],[L,.19]],'#191d24',.2);
 }else if(kind==='golf3'){
  // A slim slatted grille between oval lamps behind clear glass.
  const grille=[[-.03,.566],[-.03,.658],[.35,.654],[.345,.61],[.36,.566]];
  fill(grille,'#07080a',.12);
  clip(grille,false,()=>{for(let i=0;i<4;i++){const y=.580+i*.021;line([[0,y],[.4,y]],'#1a1d20',.011,.35);line([[0,y+.005],[.4,y+.005]],'#4a5055',.002,.4)}});
  const lamp=[[.352,.612],[.366,.652],[.405,.676],[.48,.685],[.62,.688],[.74,.686],[.792,.676],[.802,.63],[.794,.575],[.765,.556],[.66,.550],[.5,.549],[.405,.555],[.364,.577]];
  fill(lamp,gradient(0,.55,0,.69,[[0,'#6d777c'],[.35,'#3f484d'],[.7,'#8d979c'],[1,'#c6ced1']]),.8,{soft:true,lamp:.1});
  clip(lamp,true,()=>{
   // Bright housing, two deep round bowls and light flutes in the glass.
   fill(rounded([[.70,.56],[.70,.68],[.80,.67],[.80,.57]],.02),gradient(.70,0,.80,0,[[0,'#7b858a'],[1,'#c9d0d3']]),.8,{lamp:.05});
   for(const [x,r] of [[.452,.058],[.612,.067]]){
    const bowl=q=>Array.from({length:36},(_,i)=>[x+q*Math.cos(i*pi/18),.618+q*Math.sin(i*pi/18)]);
    disc(x,.618,r*1.04,'#5c666b',.6,{lamp:.1});
    fill(bowl(r*.97),gradient(0,.618-r,0,.618+r,[[0,'#dfe5e7'],[.42,'#a4aeb3'],[.58,'#667076'],[1,'#c2cacd']]),.7,{lamp:.4});
    disc(x,.614,r*.34,'#79848a',.7,{lamp:.7});disc(x,.614,r*.17,'#f3f6f7',.8,{lamp:1});
   }
   for(let i=0;i<22;i++)line([[.36+i*.021,.54],[.36+i*.021,.70]],'#ffffff1c',.003,.8);
   line([[.36,.673],[.55,.679],[.79,.672]],'#ffffff70',.006,.8,{soft:true});
  });
  line(lamp,'#0a0d0f',.008,.2,{soft:true,close:true});
  gap([[0,.672],[.33,.670],[.37,.684],[.43,.697]]);
  // Bumper: clear fog lamps with orange indicators, one wide inlet and two side ducts.
  const inlet=rounded([[-.05,.185],[-.05,.262],[.42,.262],[.40,.19]],.022),duct=rounded([[.49,.20],[.465,.268],[.75,.262],[.74,.205]],.022);
  for(const p of [inlet,duct]){
   fill(p,'#08090a',.1);
   clip(p,false,()=>{for(let i=0;i<4;i++)line([[0,.198+i*.019],[.8,.198+i*.019]],'#26292c',.005,.3)});
  }
  const unit=rounded([[.395,.318],[.395,.408],[.80,.408],[.792,.322]],.018);
  fill(unit,'#0a0b0c',.4);
  fill(rounded([[.403,.326],[.403,.401],[.655,.401],[.655,.326]],.013),gradient(0,.326,0,.401,[[0,'#7d878c'],[.5,'#a9b3b7'],[1,'#dbe1e3']]),.8,{lamp:.1});
  for(let i=0;i<16;i++)line([[.41+i*.016,.332],[.41+i*.016,.395]],'#eef2f340',.003,.8);
  line([[.53,.326],[.53,.401]],'#59626690',.006,.6);
  fill(rounded([[.665,.326],[.665,.401],[.792,.401],[.784,.328]],.013),gradient(0,.326,0,.401,[[0,'#8a3d10'],[1,'#d9782a']]),.8);
  for(let i=0;i<7;i++)line([[.673+i*.017,.326],[.673+i*.017,.401]],'#e0893c70',.003,.7);
  // Doors of the five-door body.
  gap(Z([[-.80,.87],[-.865,.76],[-.87,.45],[-.86,.27],[-.80,.205]]));
  gap(Z([[.24,.89],[.24,.55],[.235,.28],[.2,.205]]));
  gap(Z([[1.21,.90],[1.21,.84],[1.13,.74],[.98,.66],[.87,.5],[.845,.3],[.79,.205]]));
  gap(Z([[-.82,.205],[0,.203],[.80,.205]]),false);
  fill(rounded(Z([[-1.01,.69],[-.93,.69],[-.93,.722],[-1.01,.722]]),.012),'#d5791f',.8);
  for(const z of [.13,1.04])disc(sz(z),.782,.055,'#00000048',.5,{ry:.028});
  gap(rounded(Z([[1.455,.655],[1.585,.655],[1.585,.785],[1.455,.785]]),.028),false,true);
  // Tall lamps directly below the glass: amber on top, ribbed red underneath.
  const R=l=>l.map(([x,y])=>[back(x),y]);
  const tail=rounded(R([[.488,.640],[.503,.765],[.522,.886],[.80,.889],[.905,.872],[.940,.765],[.945,.642],[.80,.638]]),[.016,.2,.062,.05,.085,.09,.018,.2]);
  fill(tail,gradient(0,.64,0,.77,[[0,'#8a0710'],[.45,'#b30d18'],[1,'#960a13']]),.42,{brake:.8});
  clip(tail,false,()=>{
   fill(R([[.4,.825],[.4,.9],[1.2,.9],[1.2,.825]]),gradient(0,.825,0,.885,[[0,'#d85206'],[1,'#f58a1a']]),.42);
   // Reversing strip: pale ribs behind a red tint. Below it the darker fog and brake chambers.
   fill(R([[.4,.768],[.4,.823],[1.2,.823],[1.2,.768]]),'#8d2a33',.42,{brake:.2});
   for(let i=0;i<5;i++)line(R([[.4,.775+i*.0105],[.80,.775+i*.0105],[.88,.774+i*.0105]]),'#e3b9b8a0',.0036,.5);
   fill(R([[.4,.63],[.4,.766],[.60,.766],[.60,.63]]),'#6a040c28',.42,{brake:1});
   fill(R([[.85,.63],[.85,.766],[1.2,.766],[1.2,.63]]),'#6a040c30',.42,{brake:.5});
   for(let i=0;i<30;i++)line(R([[.4,.64+i*.0085],[1.2,.64+i*.0085]]),'#3a030830',.002,.4);
   line(R([[.4,.823],[1.2,.823]]),'#3a0508',.005,.4);line(R([[.4,.767],[1.2,.767]]),'#4a050a',.004,.4);
   line(R([[.5,.868],[.88,.868]]),'#ffd9a030',.007,.4);
  });
  line(tail,'#0b0d0e',.007,.2,{close:true});
  // The tailgate opens straight down beside the lamps to the bumper.
  gap([[back(.476),.548],[back(.474),.64],[back(.494),.765],[back(.525),.892],[back(.535),.91]],false);
  // Opening for the pressed number plate recess, which is its own panel.
  fill(rounded([[back(.329),.634],[back(.329),.784],[L+.1,.784],[L+.1,.634]],.02),spec.color,1);
  line([[L,.549],[back(.5),.549],[back(.9),.551],[sz(1.55),.555]],'#06100d',.008,.1,{soft:true});
  // A pressed step runs round the bumper.
  line([[L,.385],[back(.6),.385],[back(.88),.388],[sz(1.6),.392]],'#00000060',.009,.25,{soft:true});
  line([[L,.374],[back(.6),.374],[back(.88),.377],[sz(1.6),.381]],'#ffffff30',.008,.6,{soft:true});
  // Dark valance below the bumper.
  fill([[sz(1.45),.1],[sz(1.45),.25],[back(.8),.262],[L,.265],[L,.1]],'#24282a',.24);
  line([[L,.262],[back(.8),.259],[sz(1.45),.247]],'#050708',.007,.1);
 }else{
  // Three bright horizontal bars either side of the badge.
  const grille=[[-.03,.572],[-.03,.705],[.3,.698],[.385,.655],[.36,.6],[.33,.577]];
  fill(grille,'#0c0e10',.2);
  clip(grille,false,()=>{for(let i=0;i<4;i++){const y=.592+i*.032;line([[0,y],[.42,y-.004]],'#969ca1',.017,.55);line([[0,y+.007],[.42,y+.003]],'#e1e5e8',.004,.7)}});
  const lamp=[[.375,.6],[.4,.665],[.48,.705],[.62,.722],[.78,.727],[.9,.722],[.96,.7],[.95,.64],[.9,.588],[.79,.561],[.6,.556],[.44,.566]];
  fill(lamp,'#8b969d',.8,{soft:true});
  clip(lamp,true,()=>{
   fill([[.36,.55],[.36,.74],[1,.74],[1,.55]],'#aeb7bc',.8,{lamp:.1});
   for(let i=0;i<26;i++)line([[.37+i*.024,.55],[.375+i*.024,.74]],'#d5dbde80',.0035,.8);
   lens(.505,.64,.07);lens(.69,.645,.076);disc(.84,.6,.035,'#d9c9a4',.8);disc(.85,.68,.026,'#dfe4e6',.8);
  });
  line(lamp,'#15181b',.011,.15,{soft:true,close:true});
  gap([[0,.717],[.3,.71],[.42,.69]]);
  line([[0,.548],[.4,.55],[.85,.552],[sz(-1.64),.56]],'#101214',.01,.1,{soft:true});
  const lower=[[-.03,.272],[-.03,.372],[.42,.372],[.45,.33],[.42,.28]];
  fill(lower,'#0b0c0e',.1);
  clip(lower,false,()=>{for(let i=0;i<5;i++)line([[0,.284+i*.02],[.5,.284+i*.02]],'#30353a',.006,.25)});
  const duct=[[.52,.283],[.51,.368],[.83,.362],[.84,.32],[.8,.292]];
  fill(duct,'#0b0c0e',.1);
  clip(duct,false,()=>{for(let i=0;i<4;i++)line([[.5,.3+i*.02],[.9,.303+i*.02]],'#34393d',.006,.25)});
  fill([[0,.09],[0,.232],[.6,.232],[.98,.245],[sz(-1.64),.24],[sz(-1.64),.09]],'#191b1d',.12);
  gap(Z([[-.74,.945],[-.79,.72],[-.8,.45],[-.76,.28],[-.66,.232]]));
  gap(Z([[.22,.975],[.21,.5],[.19,.28],[.12,.232]]));
  gap(Z([[1.02,.985],[1.03,.87],[.96,.73],[.86,.58],[.81,.42],[.77,.27],[.69,.232]]));
  gap(Z([[-.68,.234],[0,.23],[.7,.234]]),false);
  line(Z([[-.95,.818],[0,.838],[1.2,.852],[1.8,.85]]),'#ffffff40',.012,.55,{soft:true});
  line(Z([[-.95,.803],[0,.823],[1.2,.837],[1.8,.835]]),'#00000026',.016,.5,{soft:true});
  disc(sz(-.89),.705,.026,'#2a2926',.8,{ry:.018});
  A.ctx.strokeStyle='#6f757b';A.ctx.lineWidth=.005;A.ctx.beginPath();A.ctx.ellipse(sz(1.45),.82,.085,.085,0,0,2*pi);A.ctx.stroke();
  // Smoked upper lamp and bright red lower band, as on the photographed car.
  const tail=[[.5,.645],[.515,.76],[.545,.862],[.66,.888],[.86,.89],[.985,.872],[1.03,.8],[1.1,.7],[1.15,.632],[.95,.622],[.7,.62]].map(([x,y])=>[back(x),y]);
  fill(tail,'#3a0d13',.8,{brake:.12});
  clip(tail,false,()=>{
   fill([[.45,.61],[.45,.715],[1.2,.715],[1.2,.61]].map(([x,y])=>[back(x),y]),'#c01a20',.8,{brake:.8});
   fill([[.45,.8],[.45,.842],[1.2,.842],[1.2,.8]].map(([x,y])=>[back(x),y]),'#74131a',.8,{brake:.5});
   for(let i=0;i<12;i++)line([[back(.45),.63+i*.022],[back(1.2),.63+i*.022]],'#1c040880',.004,.8);
  });
  line(tail,'#101214',.009,.15,{close:true});
  gap([[L,.612],[back(.45),.614],[back(.49),.66],[back(.52),.86],[back(.58),.99]]);
  rect(back(.085),.715,L,.765,'#30353a',.35);line([[back(.06),.752],[L,.752]],'#dfe3e6',.007,.6);
  line([[L,.594],[back(.5),.594],[back(.9),.598],[sz(1.63),.605]],'#101214',.009,.1,{soft:true});
  rect(back(.31),.33,L,.47,'#7a8086',.4);
  fill([[sz(1.63),.09],[sz(1.63),.24],[back(.8),.29],[L,.292],[L,.09]],'#191b1d',.12);
 }
 return A.textures();
}

function deckArt(body,kind){
 const {spec}=body,A=artwork(1024,2048,-1,1,...deckZ,spec.color),{gap,line,fill,rect}=A,m=l=>l.map(([x,z])=>[-x,z]);
 if(kind==='bmw'){
  for(const f of [l=>l,m]){
   gap(f([[.72,-1.93],[.765,-1.6],[.775,-1.2],[.77,-.93]]));
   gap(f([[.66,1.4],[.68,1.8],[.665,2.2],[.61,2.34]]));
   line(f([[0,2.2],[.4,2.19],[.66,2.13]]),'#ffffff1c',.014,.6,{soft:true});
  }
  fill([[-.8,-.93],[0,-1.1],[.8,-.93],[.8,-.5],[-.8,-.5]],'#0a0b0d',.12,{soft:false});
  // Slotted cowl vent across the rear edge of the bonnet.
  fill([[-.34,-1.115],[0,-1.145],[.34,-1.115],[.34,-1.085],[0,-1.115],[-.34,-1.085]],'#040506',.08);
  for(let i=0;i<30;i++){const x=-.33+i*.0228,z=-1.13+.03*(Math.abs(x)/.34)**2;line([[x,z],[x,z+.028]],'#23272c',.006,.2)}
 }else if(kind==='golf3'){
  for(const f of [l=>l,m]){
   gap(f([[.70,-1.86],[.735,-1.5],[.75,-1.2],[.755,-.9]]));
  }
  fill([[-.84,-.86],[-.6,-1.0],[-.3,-1.06],[0,-1.08],[.3,-1.06],[.6,-1.0],[.84,-.86],[.8,-.5],[-.8,-.5]],'#0c0d10',.12);
  rect(-1,1.6,1,1.81,'#0b0d10',.2);
 }else{
  for(const f of [l=>l,m]){
   gap(f([[.44,-2.07],[.64,-1.95],[.715,-1.7],[.745,-1.3],[.755,-.9]]));
   line(f([[.4,-2.04],[.5,-1.7],[.56,-1.2],[.58,-.98]]),'#ffffff50',.02,.6,{soft:true});
   line(f([[.38,-2.04],[.478,-1.7],[.538,-1.2],[.558,-.98]]),'#00000028',.02,.5,{soft:true});
  }
  fill([[-.8,-.9],[-.4,-1.02],[0,-1.06],[.4,-1.02],[.8,-.9],[.8,-.5],[-.8,-.5]],'#131518',.12);
  // Sun-worn clear coat on the bonnet.
  let seed=71;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
  for(const [x,z,r] of [[.45,-1.25,.15],[-.3,-1.5,.11],[.1,-1.72,.08],[-.5,-1.1,.09]])for(let i=0;i<16;i++){
   const a=rnd()*6.3,d=r*rnd();
   A.ctx.fillStyle='#e4e6e638';A.ctx.beginPath();A.ctx.ellipse(x+Math.cos(a)*d,z+Math.sin(a)*d,.02+rnd()*.035,.012+rnd()*.03,a,0,7);A.ctx.fill();
  }
  rect(-1,1.6,1,1.86,'#0b0d10',.2);
 }
 return A.textures();
}

function sideArt(body,kind){
 const {spec}=body,A=artwork(2048,512,...sideZ,...sideY,spec.color),{fill,line,gap,clip}=A;
 const window=(p,o)=>fill(p,'#0a0f12',1,{soft:false,...o});
 if(kind==='bmw'){
  fill([[-.66,.93],[-.42,1.095],[-.1,1.285],[.08,1.318],[.33,1.347],[.70,1.335],[.89,1.303],[1.05,1.222],[1.19,1.09],[1.185,1.015],[1.12,.968],[.4,.94]],'#0c0f13',.25);
  window([[-.47,.965],[-.4,1.06],[-.09,1.255],[.08,1.297],[.27,1.312],[.27,.962]]);
  window([[.36,.966],[.36,1.322],[.63,1.315],[.785,1.294],[.785,.979]]);
  window([[.82,.981],[.82,1.285],[.92,1.255],[1.03,1.182],[1.13,1.078],[1.13,1.018],[1.09,.988]]);
  line([[-.64,.944],[.36,.952],[1.11,.968],[1.18,.99],[1.195,1.075],[1.05,1.226]],'#9da5ad',.0085,.75,{soft:false});
  gap([[.315,.93],[.315,1.335]],false);
  gap([[1.18,.95],[1.225,1.03],[1.18,1.15]],true);
 }else if(kind==='golf3'){
  // The thick, forward-leaning rear pillar is the signature of every Golf.
  // Painted window frames: only narrow rubber seals are black.
  const front=rounded([[-.60,.905],[-.5,1.03],[-.22,1.25],[-.05,1.292],[.17,1.304],[.17,.905]],.035);
  const rear=rounded([[.31,.905],[.31,1.312],[.8,1.304],[.96,1.288],[1.03,1.235],[1.16,.99],[1.165,.935],[1.13,.905]],.035);
  for(const p of [front,rear])fill(p,'#0a0b0c',.3);
  for(const p of [front,rear])line(p,'#0a0b0c',.032,.25,{close:true});
  window(front);window(rear);
  line([[.80,.90],[.80,1.31]],'#0a0b0c',.022,.25);
  line([[-.60,.888],[.17,.888]],'#a9b1b4',.005,.7);line([[.31,.888],[1.14,.888]],'#a9b1b4',.005,.7);
  gap([[.24,.87],[.24,1.345]],false);
  gap([[1.20,.87],[1.215,.97],[1.10,1.23],[1.0,1.34]],true);
  line([[-.25,1.312],[-.03,1.342],[.36,1.36],[.95,1.353],[1.4,1.312]],'#15181a',.007,.15,{soft:true});
 }else{
  fill([[-.67,.955],[-.42,1.13],[-.1,1.312],[.08,1.35],[.36,1.37],[.75,1.358],[.93,1.325],[1.0,1.24],[1.01,1.02],[.97,.985]],'#101214',.2,{soft:false});
  window([[-.48,.99],[-.4,1.09],[-.1,1.28],[.07,1.325],[.17,1.335],[.17,.99]]);
  window([[.27,.99],[.27,1.342],[.68,1.334],[.68,.995]]);
  window([[.715,.996],[.715,1.33],[.89,1.305],[.955,1.23],[.97,1.03],[.93,.998]]);
  gap([[.225,.95],[.225,1.37]],false);
  gap([[1.01,.95],[1.055,1.08],[1.05,1.25],[.98,1.36]],true);
  line([[-.1,1.352],[.36,1.392],[.94,1.376],[1.44,1.33]],'#2a2d30',.008,.15,{soft:true});
  line([[1.53,1.29],[1.68,1.13],[1.83,.96]],'#15181b',.01,.1,{soft:true});
 }
 return A.textures();
}

function roofArt(body,kind,n){
 const A=artwork(1024,512,0,n,0,1,body.spec.color),{fill,line,gap}=A,glass=(a,b,w0,w1)=>{
  fill([[a,-.02],[a,w0+.055],[b,w1+.055],[b,-.02]],'#090b0e',.3);
  fill([[a+.1,-.02],[a+.1,w0-.02],[a+.17,w0],[b-.12,w1],[b-.05,w1-.03],[b-.05,-.02]],'#0a0f12',1);
 };
 if(kind==='bmw'){
  glass(-.02,2.0,.93,.9);glass(6.0,8.05,.86,.92);
  gap([[2.75,-.02],[2.75,.6],[4.35,.62],[4.35,-.02]],false);
  for(let i=0;i<13;i++)line([[6.2+i*.13,0],[6.2+i*.13,.82]],'#4a332780',.012,1);
 }else if(kind==='golf3'){
  glass(-.02,2.0,.94,.92);
  // Rear screen with round corners in a painted frame.
  const pane=(q0,q1,w0,w1,k)=>rounded([[q0*.2,-.3],[q0*.2,w0],[q1*.2,w1],[q1*.2,-.3]],k).map(([q,w])=>[q/.2,w]);
  fill(pane(7.0,8.93,.90,.895,.06),'#090b0c',.3);fill(pane(7.09,8.84,.865,.865,.05),'#0a0f12',1);
  line([[6.72,.97],[7.6,.975],[9,.965]],'#06100d',.010,.1);
  // Smoked sunroof, sun strip and antenna base.
  fill([[2.75,-.02],[2.75,.60],[4.15,.62],[4.15,-.02]],'#14181c',.8);
  gap([[2.75,-.02],[2.75,.60],[4.15,.62],[4.15,-.02]],false);
  gap([[6.62,-.02],[6.72,.97]],false);line([[2.1,.9],[4,.93],[6.5,.92]],'#08080c',.012,.15);
  for(let i=0;i<13;i++)line([[7.3+i*.112,0],[7.3+i*.112,.78]],'#4a332780',.010,1);
 }else{
  glass(-.02,2.0,.94,.92);glass(7.1,9.02,.88,.86);
  gap([[6.62,-.02],[6.72,.97]],false);line([[2.1,.9],[4,.93],[6.5,.92]],'#33373b',.012,.15);
  for(let i=0;i<13;i++)line([[7.3+i*.12,0],[7.3+i*.12,.8]],'#4a332780',.012,1);
 }
 return A.textures();
}

const roundel=()=>paintedLabel(256,256,g=>{
 g.clearRect(0,0,256,256);g.translate(128,128);
 const disc=(r,c)=>{g.fillStyle=c;g.beginPath();g.arc(0,0,r,0,2*pi);g.fill()};
 disc(127,'#d6dade');disc(119,'#0b0d12');disc(76,'#d6dade');
 for(let i=0;i<4;i++){g.fillStyle=i%2?'#1d86d1':'#f7f9fa';g.beginPath();g.moveTo(0,0);g.arc(0,0,70,i*pi/2,(i+1)*pi/2);g.fill()}
 g.fillStyle='#fff';g.font='bold 40px Arial';g.textAlign='center';g.textBaseline='middle';
 for(const [c,a] of [['B',-.62],['M',0],['W',.62]]){g.save();g.rotate(a);g.fillText(c,0,-97);g.restore()}
});
const vw=()=>paintedLabel(256,256,g=>{
 g.clearRect(0,0,256,256);g.translate(128,128);
 const disc=(r,c)=>{g.fillStyle=c;g.beginPath();g.arc(0,0,r,0,2*pi);g.fill()};
 disc(127,'#e8ecef');disc(108,'#14181d');
 g.strokeStyle='#eef1f3';g.lineWidth=19;g.lineJoin='miter';
 g.beginPath();g.arc(0,0,108,0,2*pi);g.clip();
 g.beginPath();g.moveTo(-50,-104);g.lineTo(0,-6);g.lineTo(50,-104);g.stroke();
 g.beginPath();g.moveTo(-100,-52);g.lineTo(-48,88);g.lineTo(0,-2);g.lineTo(48,88);g.lineTo(100,-52);g.stroke();
});

const golfName=()=>paintedLabel(240,64,g=>{
 g.clearRect(0,0,240,64);g.font='italic bold 60px Arial';g.textAlign='center';g.textBaseline='middle';
 g.fillStyle='#0b0e10';g.fillText('Golf',122,35);g.fillStyle='#b9c0c4';g.fillText('Golf',120,33);
});

function spokes(kind,wheel,side,mats){
 const {alloy,dark,chrome}=mats,R=kind==='bmw'?.240:kind==='golf3'?.200:.194;
 // A bevelled arm between two radii, extruded along the axle.
 const arm=(a0,r0,w0,a1,r1,w1,depth,x0,x1)=>{
  const at=(a,r,w,s,x)=>[side*x,r*Math.cos(a)-s*w*Math.sin(a),r*Math.sin(a)+s*w*Math.cos(a)];
  const q=[-1,-.62,.62,1],row=(a,r,w,x)=>q.map((s,i)=>at(a,r,w,s,i%3?x:x-depth));
  wheel.strip(alloy,row(a0,r0,w0,x0),row(a1,r1,w1,x1));
 };
 const rim=[[R-.004,.09],[R+.003,.104],[R-.004,.112],[R-.014,.106],[R-.017,.09]],barrel=[[R-.017,.09],[R-.022,.06],[R-.03,-.08]];
 wheel.add(new T.LatheGeometry(barrel.map(([r,d])=>new T.Vector2(r,side*d)),sides(48)),mats.barrel,null,[0,0,-pi/2]);
 wheel.add(new T.LatheGeometry(rim.map(([r,d])=>new T.Vector2(r,side*d)),sides(48)),alloy,null,[0,0,-pi/2]);
 wheel.add(new T.CylinderGeometry(R*.66,R*.66,.012,sides(32)),mats.disc,[side*.03,0,0],[0,0,pi/2]);
 wheel.add(new T.CylinderGeometry(R-.018,R-.018,.004,sides(32)),dark,[side*.012,0,0],[0,0,pi/2]);
 if(kind==='bmw'){
  for(let i=0;i<5;i++){
   const a=2*pi*i/5;
   for(const s of [-1,0,1])arm(a+s*.36,.074,.0072,a+s*.19,R-.012,.0092,.012,.093,.101);
   const b=a+pi/5;
   if(detail.grid<1)continue;
   wheel.add(new T.CylinderGeometry(.0125,.0125,.012,12),dark,[side*.099,.056*Math.cos(a),.056*Math.sin(a)],[0,0,pi/2]);
   wheel.add(new T.CylinderGeometry(.008,.008,.014,6),chrome,[side*.1,.056*Math.cos(a),.056*Math.sin(a)],[0,0,pi/2]);
   arm(b,.03,.02,b,.076,.014,.03,.09,.087);
  }
  wheel.add(new T.CylinderGeometry(.074,.082,.024,sides(40)),alloy,[side*.084,0,0],[0,0,-side*pi/2]);
  wheel.add(new T.CylinderGeometry(.032,.034,.01,sides(32)),alloy,[side*.1,0,0],[0,0,-side*pi/2]);
 }else if(kind==='golf3'){
  // Five broad spokes that widen towards the rim, as on the photographed car.
  for(let i=0;i<5;i++){
   const a=2*pi*i/5;
   const L=detail.grid<1?4:12,W=detail.grid<1?4:10,rows=[];
   for(let k=0;k<=L;k++){
    const t=k/L,q=.045+(R-.056)*t,w=.0215+.012*(1-t)**3+.017*t**3.2,x=.094-.006*Math.sin(pi*t)+.009*t*t;
    rows.push(Array.from({length:W+1},(_,j)=>{const v=j/W*2-1;return [side*(x-.026*Math.abs(v)**3.2),q*Math.cos(a)-v*w*Math.sin(a),q*Math.sin(a)+v*w*Math.cos(a)]}));
   }
   wheel.add(smoothRows(rows),alloy);
   if(detail.grid===1)wheel.add(new T.CylinderGeometry(.0085,.0085,.012,8),dark,[side*.096,.058*Math.cos(a+pi/5),.058*Math.sin(a+pi/5)],[0,0,pi/2]);
  }
  wheel.add(new T.CylinderGeometry(.068,.078,.026,sides(40)),alloy,[side*.082,0,0],[0,0,-side*pi/2]);
  wheel.add(new T.CylinderGeometry(.037,.039,.014,sides(32)),dark,[side*.095,0,0],[0,0,-side*pi/2]);
 }else{
  for(let i=0;i<6;i++)for(const s of [-1,1]){
   const a=2*pi*i/6;
   arm(a+s*.2,.06,.0165,a+s*.155,R-.01,.0175,.026,.088,.102);
  }
  wheel.add(new T.CylinderGeometry(.071,.079,.03,sides(40)),alloy,[side*.084,0,0],[0,0,-side*pi/2]);
  if(detail.grid===1)for(let i=0;i<10;i++){const a=2*pi*i/10;wheel.add(new T.CylinderGeometry(.0045,.0045,.003,8),dark,[side*.1,.059*Math.cos(a),.059*Math.sin(a)],[0,0,pi/2])}
 }
 const badge=kind==='bmw'?mats.roundel:mats.vw,r=kind==='bmw'?.029:kind==='golf3'?.030:.034;
 wheel.add(new T.CircleGeometry(r,sides(32)),badge,[side*(kind==='bmw'?.1065:kind==='golf3'?.1035:.1005),0,0],[0,side*pi/2,0]);
}

function wheelAt(parent,kind,side,z,spec,mats){
 const pivot=new T.Group();parent.add(pivot);pivot.position.set(side*spec.track,spec.radius,z);
 const wheel=assembly(pivot),R=kind==='bmw'?.245:kind==='golf3'?.205:.199,w=kind==='bmw'?.112:.1,r=spec.radius;
 const tyre=[[R-.012,-w*.86],[R+.012,-w*.98],[(R+r)/2,-w*1.05],[r-.02,-w*.99],[r-.004,-w*.84],[r,-w*.55],[r,w*.55],[r-.004,w*.84],[r-.02,w*.99],[(R+r)/2,w*1.05],[R+.012,w*.98],[R-.012,w*.86]];
 wheel.add(new T.LatheGeometry(tyre.map(([a,b])=>new T.Vector2(a,b)),sides(56)),mats.rubber,null,[0,0,pi/2]);
 if(detail.grid===1)for(const x of [-.055,-.018,.018,.055])wheel.add(new T.TorusGeometry(r,.0028,4,48),mats.dark,[x,0,0],[0,pi/2,0]);
 spokes(kind,wheel,side,mats);
 const caliper=assembly(pivot);
 caliper.box(kind==='bmw'?mats.barrel:mats.steel,[side*.045,.02,z<0?.125:-.125],[.05,.12,.05],.012);caliper.finish();
 return {pivot,rolling:wheel.finish(),front:z<0};
}

// Painted panels are shared by all remote cars of a kind.
const shared=new Map();
const specs={bmw,golf,golf3};
function build(kind,remote=false){
 const art=(name,draw)=>{
  if(!remote)return draw();
  const key=kind+name;
  if(!shared.has(key)){const maps=draw();for(const m of maps)m.userData.shared=true;shared.set(key,maps)}
  return shared.get(key);
 };
 const spec=specs[kind],body=shell(spec),{surf,sz,length:L}=body;
 const group=new T.Group();group.name=garage.find(g=>g.id===kind).name;
 const lights={value:new T.Vector2(.25,0)};
 const opaque=(tex,arches)=>coachwork(tex,{flake:spec.flake,coat:spec.coat,shine:spec.shine,arches,lights});
 const outside=new T.Group();group.add(outside);outside.position.y=spec.lift??0;
 const add=(geometry,material,parent=outside,shadow=true)=>{
  const mesh=new T.Mesh(geometry,material);mesh.castShadow=shadow;mesh.receiveShadow=false;mesh.userData.hull=shadow;parent.add(mesh);return mesh;
 };
 const wallMat=opaque(art('wall',()=>wallArt(body,kind)),[...spec.axles,spec.radius+.006,spec.arch]);add(wallGeometry(body),wallMat);
 const deckTex=art('deck',()=>deckArt(body,kind)),deckMat=opaque(deckTex);
 add(deckGeometry(body,-3,spec.cowl),deckMat);
 // The hatchback's shelf stays just below the rim, or its edge shows as a bright thread.
 add(deckGeometry(body,spec.boot,3),deckMat).position.y=spec.tuck?-.03:0;
 // Glasshouse and its contents are swapped for the detailed cockpit in the driver's view.
 const cabin=new T.Group();group.add(cabin);cabin.position.y=spec.lift??0;
 const {top,sides:flanks,point:roofAt,n}=roofGrid(body),roofTex=art('roof',()=>roofArt(body,kind,n)),sideTex=art('side',()=>sideArt(body,kind));
 for(const [g,tex] of [[top,roofTex],...flanks.map(g=>[g,sideTex])]){
  add(g,opaque(tex),cabin);
  const pane=add(g,coachwork(tex,{glass:true,lights}),cabin,false);pane.renderOrder=3;
 }
 const noSnow=m=>{m.defines={...m.defines,NO_SNOW:1};return m};
 const paint=noSnow(lacquer(new T.Color(spec.color).getHex()));
 const mats={paint,
  rubber:noSnow(enamel(0x141516,8,0x111111)),dark:noSnow(enamel(0x0b0c0d,6,0x080808)),
  black:noSnow(kind==='golf3'?lacquer(0x121416,false,.38):enamel(kind==='bmw'?0x0b0d13:0x1b1d1f,kind==='bmw'?12:22,kind==='bmw'?0x121212:0x303030)),
  alloy:noSnow(kind==='golf3'?lacquer(0xb3b8bb):enamel(kind==='bmw'?0x8f9395:0x8b8f91,55,0x9a9a9a)),steel:noSnow(enamel(0x5c6063,30,0x555555)),
  chrome:noSnow(lacquer(0xcfd5da)),roundel:roundel(),vw:vw(),name:golfName(),
  seat:noSnow(enamel(kind==='bmw'?0xa59c8b:kind==='golf3'?0x1c1b20:0x2d3034,10,0x1a1a1a)),trim:noSnow(enamel(0x1a1c1f,10,0x151515)),
  barrel:noSnow(enamel(kind==='bmw'?0x25282a:0x4b4e50,14,0x222222)),disc:noSnow(enamel(kind==='bmw'?0x1d1f21:0x2c2f31,16,0x1c1c1c)),
  bolster:noSnow(enamel(kind==='bmw'?0x6f685b:0x232629,10,0x151515)),frame:noSnow(lacquer(0x7f878d)),gloss:noSnow(lacquer(0x070a14)),mirror:noSnow(enamel(0x46525a,70,0x808080)),
  floor:plain(0x070809),orange:plain(0xe08a20)
 };
 for(const m of [mats.roundel,mats.vw,mats.name]){m.transparent=true;m.side=T.DoubleSide}
 const parts=assembly(outside),{box,rod,strip}=parts;
 const at=(s,y,off,sign)=>{const p=surf(s,y,off);return [sign*p[0],p[1],p[2]]};
 /** Raised moulding with a rounded face, following the body between two outline distances. */
 function band(mat,s0,s1,y0,y1,off,sign,rise=0){
  const rows=[[0,-.004],[.12,off*.8],[.5,off],[.88,off*.8],[1,-.004]],m=Math.max(4,Math.ceil((s1-s0)/(kind==='golf3'&&detail.grid===1?.03:.05)));
  const line=([v,o])=>Array.from({length:m+1},(_,i)=>{const f=i/m,end=Math.min(1,Math.min(s0<.02?1:f,s1>L-.03?1:1-f)*m);
   return at(s0+(s1-s0)*f,y0+(y1-y0)*v+rise*f,o*(end===0?-.2:end),sign)});
  if(kind==='golf3'){
   // Broad strips have a flat face with rounded edges.
   const k=y1-y0>.06?.34:.6,profile=Array.from({length:13},(_,i)=>{const a=pi*i/12;return [.5-.5*Math.cos(a),-.004+(off+.004)*Math.max(0,Math.sin(a))**k]});
   const g=smoothRows(profile.map(line)),p=g.getAttribute('position'),v=g.getAttribute('normal');
   // Both halves meet on the centre line without a visible fold.
   for(let i=0;i<p.count;i++)if(Math.abs(p.getX(i))<2e-3){const l=Math.hypot(v.getY(i),v.getZ(i))||1;v.setXYZ(i,0,v.getY(i)/l,v.getZ(i)/l)}
   parts.add(g,mat);return;
  }
  const lines=rows.map(line);
  for(let i=1;i<lines.length;i++)strip(mat,lines[i-1],lines[i]);
 }
 function tube(mat,list,r,sign,close=false,off=0){
  const c=new T.CatmullRomCurve3(list.map(([s,y])=>new T.Vector3(...at(s,y,off,sign))),close,'centripetal');
  parts.add(new T.TubeGeometry(c,list.length*(detail.grid<1?3:7),r,detail.grid<1?4:7,close),mat);
 }
 function decal(mat,rear,x,y,w,h,off){
  const pos=[],uv=[],tri=(a,b,c)=>{for(const [u,v] of [a,b,c]){
   const X=x+(u-.5)*w*(rear?1:-1),p=at(rear?L-Math.abs(X):Math.abs(X),y+(v-.5)*h,off,Math.sign(X)||1);
   pos.push(...p);uv.push(u,v);
  }};
  for(let i=0;i<10;i++){const a=i/10,b=(i+1)/10;tri([a,0],[b,0],[b,1]);tri([a,0],[b,1],[a,1])}
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.computeVertexNormals();parts.add(g,mat);
 }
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
   parts.add(new T.TubeGeometry(new T.CatmullRomCurve3(lip.map(p=>new T.Vector3(...p))),sides(44),.0085,detail.grid<1?4:6),kind==='golf3'?mats.black:paint);
   if(kind==='golf3'){ // wide black plastic flares
    const rows=[[-.004,-.012],[0,.004],[.006,.014],[.016,.0205],[.027,.021],[.038,.016],[.046,.007],[.050,-.006]].map(([d,off])=>Array.from({length:33},(_,i)=>{
     const a=-.30+(pi+.60)*i/32,q=spec.arch+d;return at(sz(axle+q*Math.cos(a)),y0+q*Math.sin(a),off,sign)}));
    parts.add(smoothRows(rows),mats.black);
   }
  }
  box(mats.floor,[sign*.40,.42,spec.axles[0]],[.03,.5,.8]);box(mats.floor,[sign*.40,.42,spec.axles[1]],[.03,.5,.8]);
  // Mirrors sit where the cockpit's mirror glass expects them.
  if(kind==='bmw'){
   parts.add(new RoundedBoxGeometry(.225,.138,.115,4,.04),mats.gloss,[sign*.962,.99,-.594],[0,-sign*.16,0]);
   parts.add(new RoundedBoxGeometry(.19,.1,.012,3,.005),mats.mirror,[sign*.966,.99,-.535],[0,-sign*.16,0]);
   box(mats.black,[sign*.845,.955,-.575],[.13,.07,.1],.03);
  }else{
  const lift=spec.lift??0;
  const cap=new T.SphereGeometry(1,sides(24)+4,sides(16)+2);cap.scale(.104,.06,.06);
  
  if(kind==='golf3')parts.add(new RoundedBoxGeometry(.214,.132,.12,6,.040),paint,[sign*.975,.985-lift,-.586],[0,-sign*.2,0]);
  else parts.add(cap,paint,[sign*.975,.985-lift,-.575],[0,-sign*.2,0]);
  if(kind!=='golf3')parts.add(new RoundedBoxGeometry(.2,.118,.05,4,.022),paint,[sign*.978,.984-lift,-.545],[0,-sign*.2,0]);
  parts.add(new RoundedBoxGeometry(kind==='golf3'?.150:.172,kind==='golf3'?.076:.092,.012,3,.005),kind==='golf3'?mats.mirror:mats.chrome,[sign*(kind==='golf3'?.985:.98),.984-lift,kind==='golf3'?-.528:-.522],[0,-sign*.2,0]);
  rod(mats.black,[sign*.80,kind==='golf3'?.905:.955,-.55],[sign*.9,.965-lift,-.56],.028,10);
  }
  const S=z=>sz(z),handles=kind==='bmw'?[[.06,.825],[.86,.838]]:kind==='golf3'?[[.03,.782],[.94,.79]]:[[.02,.845],[.74,.853]];
  for(const [z,y] of handles){
   band(kind==='bmw'?paint:kind==='golf3'?mats.black:mats.dark,S(z),S(z+.2),y-.017,y+.017,kind==='bmw'?.02:.027,sign);
   if(kind==='bmw')tube(mats.chrome,[[S(z+.01),y+.002],[S(z+.1),y+.003],[S(z+.19),y+.002]],.0035,sign,false,.021);
  }
  if(kind==='bmw'){
   for(const [a,b] of [[-.86,.29],[.33,.98]]){
    band(paint,S(a),S(b),.545,.593,.013,sign,.004);
    tube(mats.chrome,[[S(a+.01),.596],[S((a+b)/2),.598],[S(b-.01),.6]],.003,sign,false,.009);
   }
   band(mats.black,.262,S(-1.735),.475,.522,.012,sign,.022);
   band(mats.black,S(1.735),L-.001,.515,.55,.009,sign,-.004);
   // Bright kidney frames stand proud of the bumper line.
   tube(mats.frame,kidneyShape,.0095,sign,true,.004);
   // Handle strip over the plate and the splitters of the M bumper.
   band(paint,L-.31,L-.001,.802,.83,.016,sign);
   band(paint,.50,S(-1.79),.172,.226,.026,sign,.012);
  }else if(kind==='golf3'){
   // Black mouldings, bumper strips and front lip.
   for(const [a,b] of [[-.895,.23],[.25,.892]])band(mats.black,S(a),S(b),.455,.505,.015,sign,.004);
   band(mats.black,0,S(-1.56),.452,.522,.018,sign,.004);
   band(mats.black,S(1.55),L,.466,.538,.019,sign,0);
   band(mats.black,0,S(-1.63),.118,.172,.02,sign,.012);
  }else{
   for(const [a,b] of [[-.76,.2],[.24,.84]])band(mats.black,S(a),S(b),.527,.57,.014,sign,.006);
   band(mats.black,0.001,S(-1.63),.478,.535,.016,sign,.008);
   band(mats.black,S(1.635),L-.33,.505,.562,.014,sign,-.004);
  }
 }
 box(mats.floor,[0,.225,0],[1.5,.06,2*spec.axles[1]-.72]);
 box(mats.floor,[0,.3,spec.axles[0]-.1],[.82,.2,1.1]);box(mats.floor,[0,.32,spec.axles[1]+.05],[.82,.22,1.1]);
 if(kind==='bmw'){
  decal(mats.dark,false,0,.436,.56,.168,.02);decal(plateMat,false,0,.43,.52,.112,.026);decal(plateMat,true,0,.725,.52,.112,.012);
  // The bonnet badge follows the curved nose, top towards the windscreen.
  const badge=new T.CircleGeometry(.041,sides(40)),p=badge.getAttribute('position');
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=-1.955+p.getY(i)*.9;p.setXYZ(i,-x,deckHeight(body,x,z)+.005,z)}
  badge.computeVertexNormals();parts.add(badge,mats.roundel);
  decal(mats.roundel,true,0,.872,.07,.07,.009);
  for(const x of [-.5,-.41]){
   parts.add(new T.CylinderGeometry(.038,.038,.2,24,1,true),mats.chrome,[x,.225,2.27],[pi/2,0,0]);
   parts.add(new T.CircleGeometry(.036,24),mats.floor,[x,.225,2.33]);
  }
 }else if(kind==='golf3'){
  decal(mats.dark,false,0,.375,.535,.122,.008);decal(plateMat,false,0,.375,.52,.112,.013);decal(plateMat,true,0,.699,.52,.112,-.021);
  decal(mats.vw,false,0,.61,.118,.118,.012);parts.add(new T.TorusGeometry(.057,.0045,8,48),mats.chrome,at(0,.61,.014,1),[.12,0,0]);decal(mats.vw,true,0,.857,.074,.074,.008);{const p=at(L,.857,.008,1);parts.add(new T.TorusGeometry(.036,.0032,8,sides(40)),mats.chrome,p,[-.42,0,0])}
  decal(mats.name,true,.62,.590,.19,.050,.004);decal(mats.dark,true,0,.798,.044,.022,.0228);
  parts.add(new RoundedBoxGeometry(.63,.036,.034,4,.011),paint,at(L,.797,.004,1),[-.06,0,0]); // tailgate handle
  // Pressed recess for the number plate, painted like the panel beside it.
  const hw=.335,y0=.628,y1=.790,loops=[[0,.0006],[.005,.0002],[.009,-.005],[.013,-.017],[.019,-.0255],[.028,-.027]].map(([d,off])=>
   rounded([[-hw+d,y0+d],[hw-d,y0+d],[hw-d,y1-d],[-hw+d,y1-d]],.034-d).concat([[-hw+d,y0+.034]]).map(([x,y])=>at(L-Math.abs(x),y,off,Math.sign(x)||1)));
  loops.push(loops[5].map(([x])=>at(L-Math.min(.24,Math.abs(x)),(y0+y1)/2,-.027,Math.sign(x)||1)));
  const recess=smoothRows(loops),rp=recess.getAttribute('position'),ruv=recess.getAttribute('uv');
  for(let i=0;i<rp.count;i++)ruv.setXY(i,(L-.41)/L,(rp.getY(i)-wallY[0])/(wallY[1]-wallY[0]));
  add(recess,wallMat,outside,false);
  parts.add(new T.CylinderGeometry(.024,.024,.16,20,1,true),mats.steel,[-.46,.172,1.92],[pi/2-.12,0,0]);parts.add(new T.CircleGeometry(.0235,20),mats.floor,[-.46,.166,1.985]);
 }else{
  decal(mats.dark,false,0,.472,.55,.142,.024);decal(plateMat,false,0,.475,.52,.112,.03);decal(plateMat,true,0,.4,.52,.112,.006);
  decal(mats.vw,false,0,.645,.118,.118,.014);decal(mats.vw,true,0,.865,.1,.1,.006);
  parts.add(new T.CylinderGeometry(.022,.022,.14,16,1,true),mats.steel,[-.48,.215,1.98],[pi/2,0,0]);
 }
 parts.finish();
 // Seats, belts line and dash seen through the windows.
 const inside=assembly(cabin);
 for(const x of [-.37,.37]){
  inside.box(mats.seat,[x,.62,.12],[.5,.17,.5],.06);
  inside.box(mats.seat,[x,.87,.40],[.4,.56,.13],.055,[.2,0,0]);
  for(const s of [-1,1])inside.box(mats.bolster,[x+s*.215,.86,.375],[.07,.5,.17],.03,[.2,0,0]);
  inside.box(mats.bolster,[x,1.225,.475],[.25,.15,.085],.036,[.12,0,0]);
  inside.box(mats.seat,[x,1.19,1.18],[.22,.11,.08],.034);
 }
 inside.box(mats.bolster,[0,.6,.92],[1.3,.2,.48],.07);inside.box(mats.bolster,[0,.88,1.2],[1.3,.56,.14],.06,[.28,0,0]);
 inside.box(mats.trim,[0,.86,-.52],[1.42,.2,.42],.07);inside.box(mats.trim,[0,.55,.2],[.22,.3,1.2],.04);
 for(const s of [-1,1])inside.box(mats.trim,[s*.775,kind==='golf3'?.65:.72,.25],[.04,.46,1.9],.015);
 inside.box(mats.trim,[0,.965,1.44],[1.3,.02,.36],.008);
 inside.add(new T.TorusGeometry(.178,.015,10,40),mats.trim,[-.355,.95,-.2],[-.35,0,0]);
 inside.box(mats.trim,[-.355,.945,-.205],[.2,.07,.03],.012,[-.35,0,0]);
 inside.box(mats.trim,[0,1.265,-.2],[.22,.06,.02],.008);
 if(kind==='bmw'){
  for(const [x,z,X,Z] of [[-.42,-.93,.18,-.86],[.2,-.945,.72,-.8]])inside.line(mats.dark,[[x,.985,z],[(x+X)/2,1.018,(z+Z)/2],[X,1.0,Z]],.008,6);
  inside.box(mats.dark,[0,1.366,.86],[.035,.03,.1],.01);
 }else{
  for(const [x,z,X,Z] of [[-.62,-.87,.02,-.93],[.02,-.97,.64,-.86]]){const d=kind==='golf3'?.05:0;inside.line(mats.dark,[[x,1.0-d,z],[(x+X)/2,1.045-d*1.3,(z+Z)/2],[X,1.01-d,Z]],.008,6)}
  if(kind==='golf')inside.rod(mats.dark,[0,1.365,1.45],[0,1.68,1.72],.0045,6);
  if(kind==='golf')inside.box(mats.dark,[0,1.375,1.44],[.045,.035,.07],.012);
  if(kind==='golf')inside.rod(mats.dark,[0,1.06,1.845],[.42,1.045,1.835],.009,6);
  else {
   // Points on the rear screen, lifted along its slope.
   const on=(q,x,h)=>{const p=roofAt(q,Math.abs(x)/roofAt(q,1)[0]);return [x,p[1]+h*.65,p[2]+h*.76]};
   inside.add(new T.CylinderGeometry(.017,.021,.026,sides(20)),mats.black,on(8.95,-.10,.008),[.86,0,0]);
   inside.line(mats.black,[on(8.95,-.10,.022),on(8.82,-.03,.030),on(8.72,.10,.026),on(8.70,.22,.020)],.0075,8);
   inside.line(mats.dark,[on(8.76,-.04,.010),on(8.70,.18,.012),on(8.72,.42,.010)],.0065,6);
   // Roof spoiler over the screen, with the third brake lamp in its edge.
   const m=detail.grid<1?12:40,lip=[[6.45,0,.001],[6.72,.004,.009],[6.95,.022,.012],[7.0,.046,.006],[7.0,.052,-.004],[7.0,.046,-.014],[7.15,.018,-.012],[7.3,.002,-.001]];
   inside.add(smoothRows(lip.map(([q,dz,dy])=>Array.from({length:m+1},(_,i)=>{
    const u=i/m*2-1,a=.955*Math.abs(u),k=(1-Math.abs(u)**10)**.8,p=roofAt(q+(1-k)*.25,a);return [Math.sign(u)*p[0],p[1]+dy*k-(1-k)*.002,p[2]+dz*k]}))),mats.black);
   const stop=new T.PlaneGeometry(.26,.013,12,1),p=stop.getAttribute('position'),uv=stop.getAttribute('uv');
   for(let i=0;i<p.count;i++){const x=p.getX(i),r=roofAt(7,Math.abs(x)/roofAt(7,1)[0]);p.setXYZ(i,x,r[1]-.004+p.getY(i),r[2]+.0535);uv.setXY(i,(L-.70)/L,(.70-wallY[0])/(wallY[1]-wallY[0]))}
   stop.computeVertexNormals();add(stop,wallMat,cabin,false);
  }
 }
 inside.finish();
 if(remote)return complete(null);
 // Closes the engine bay in the driver's view, just ahead of the dashboard.
 const scuttle=new T.Mesh(new T.PlaneGeometry(1.46,.5),plain(0x25262a));
 scuttle.position.set(0,body.deck(spec.cowl)-.262,spec.cowl+.03);group.add(scuttle);
 const dash=buildDash(group,{shadow:plain(0x101114),red:paint});
 return complete(dash);
 function complete(dash){
 const wheels=[-1,1].flatMap(s=>spec.axles.map(z=>wheelAt(group,kind,s,z,spec,mats)));
 contactShadow(group);
 // The hull and tyres make the whole shadow. Skipping the trim, lamps and seats
 // saves some forty draw calls a frame on integrated graphics.
 const tyres=new Set(wheels.flatMap(w=>{
  let best=null,size=0;
  w.pivot.traverse(o=>{if(!o.geometry)return;o.geometry.computeBoundingSphere();const r=o.geometry.boundingSphere.radius;if(r>size){size=r;best=o}});
  return best?[best]:[];
 }));
 group.traverse(o=>{if(o.isMesh)o.castShadow=o.userData.moves=!!o.userData.hull||tyres.has(o)});
 return finishCar({group,cabin,dash,wheels,lights,spec,rearView:kind==='bmw'?2.42:kind==='golf3'?2.04:2.09,badge:kind});
 }
}

function finishCar({group,cabin,dash,wheels,lights,spec,rearView}){
 let rpm=850;
 function update(dt,speed,steering,braking,cockpitMode=false,wheelspin=0,headlights=.1){
  for(const wheel of wheels){
   if(wheel.front)wheel.pivot.rotation.y=-steering;
   // Opposite signs mean the handbrake is holding the rear wheels.
   const turned=wheelspin*speed<0?!wheel.front:wheel.front===(spec!==bmw);
   const v=speed+(turned?wheelspin:0);
   wheel.rolling.rotation.x=(wheel.rolling.rotation.x-v*dt/spec.radius)%(pi*2);
  }
  cabin.visible=!cockpitMode;if(dash)dash.group.visible=!!cockpitMode;
  lights.value.set(braking?1.15:.22,headlights);
  if(!dash)return;
  const kmh=Math.abs(speed)*3.6,shown=kmh+Math.abs(wheelspin)*3.6;
  const reduction=shown<38?138:shown<70?80:shown<105?56:shown<142?41:32;
  rpm+=(Math.min(7000,840+shown*reduction)-rpm)*(1-Math.exp(-dt*9));
  dash.wheel.rotation.z=-steering*4.4;
  dash.needles[0].rotation.z=2.34-4.68*rpm/8000;
  dash.needles[1].rotation.z=2.34-4.68*Math.min(1,kmh/220);
 }
 update(0,0,0,false,false);
 return {group,update,cockpit:new T.Vector3(-.355,1.145,.26),connectMirrors:dash?.connectMirrors,rearView,
  track:spec.track,axles:spec.axles,dispose(){
   group.traverse(o=>{
    o.geometry?.dispose();
    for(const m of [].concat(o.material||[])){m.map?.isCanvasTexture&&!m.map.userData.shared&&m.map.dispose();m.dispose()}
   });
  }};
}

/** `remote` builds the light model used for other players. Phones use it for everyone. */
export function makeCar(kind='bmw',{remote=false}={}){
 if(kind==='classic'){
  const car=makeClassic();
  car.group.traverse(o=>{o.userData.moves=true;for(const m of [].concat(o.material||[]))m.defines={...m.defines,NO_SNOW:1}});
  return {...car,rearView:1.87,track:.78,axles:[-1.35,1.31],dispose(){car.group.traverse(o=>{o.geometry?.dispose();o.material?.dispose?.()})}};
 }
 Object.assign(detail,remote?{grid:.4,art:.25}:light?{grid:.5,art:.5}:{grid:1,art:1});
 try{return build(kind,remote)}finally{detail.grid=detail.art=1}
}
