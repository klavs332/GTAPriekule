import * as T from 'three';
import {assembly,cabinFrame,glowing,paintedLabel,plain} from './car.js';
import {centreStack,instruments,currentGear} from './bmw-instruments.js';

const pi=Math.PI,driver=-.355;

function badge(c){
 c.fillStyle='#101116';c.fillRect(0,0,180,76);
 c.transform(1,0,-.44,1,32,0);
 ['#48b3fc','#273890','#e62836'].forEach((col,i)=>{
  c.fillStyle=col;c.fillRect(3+i*21,8,21,60);
 });
 c.font='900 83px Arial';c.fillStyle='#eff2f8';c.fillText('M',66,68,85);
}

// The leather reflects two long side windows and the broad, softer windscreen.
// Coordinates stay local so turning the wheel moves the grain with the hide.
const finishStyle={
 name:'e46-cabin',grain:.49,
 polish:{leather:.76,black:.055,trim:.26,edge:.32,charcoal:.39,chrome:1,satin:.5,pillar:.08},
 lighting:`
    // Light from the windscreen, side windows and the headlining. A finer
    // grain breaks up the reflected edge of the glass on the grips.
    float fine=texture2D(pores,st*11.).r-.5;
    float rough=(p*.04+fine*.085+worn*.014)*surface.x;
    vec3 ray=normalize(r+rough*vec3(.6,1.,.4));
    float gloss=smoothstep(.57,.76,surface.y);
    float key=pow(max(0.,dot(ray,normalize(vec3(-.72,.44,.47)))),20.);
    float bounce=smoothstep(-.2,.95,n.y);
    float above=smoothstep(-.05,.48,ray.y);
    float side=smoothstep(.58,.88,abs(ray.x));
    float edge=abs(ray.y-.36+.11*ray.x);
    float stripe=(1.-smoothstep(.01,.08,edge))*side;
    float glass=above*(1.-smoothstep(.45,.82,ray.y))*(.2+.8*side);
    float sharp=pow(max(0.,dot(ray,normalize(vec3(-.8,.33,.23)))),100.);
    float spill=.6+.45*max(0.,-n.x)+.23*n.y;
    float sheen=(.088*above+.32*key+.18*glass+.16*rim)*spill;
    sheen+=gloss*(.55*stripe+.62*sharp);
    float light=nightState[0].w;
    vec3 body=diffuseColor.rgb*(.18+.65*max(n.z,0.)+1.14*bounce);
    vec3 window=mix(vec3(.86,.926,1.),vec3(1.,.79,.57),nightState[2].x);
    vec3 finish=body+window*surface.y*sheen;
    if(cabLocal.y>.25){
      // Soft contact shadows below the visor, by the door seals and around
      // the four sides of the radio. Keep them fixed to the dashboard.
      vec2 q=cabLocal.xy;
      float door=1.-.52*smoothstep(.63,.78,abs(q.x));
      float brow=1.-.62*(1.-smoothstep(.205,.31,length((q-vec2(-.355,.812))*vec2(1.,1.72))));
      vec2 d=max(abs(q-vec2(.061,.692))-vec2(.129,.106),vec2(0.));
      float radio=.36+.64*smoothstep(0.,.022,length(d));
      float lip=.35+.65*smoothstep(.751,.765,q.y)+.65*(1.-smoothstep(.717,.751,q.y));
      light*=min(1.,lip)*radio*door*brow*(.13+.87*smoothstep(.55,.87,q.y));
      light*=.86+.25*smoothstep(-.44,.43,q.x);
    }else{
      float radius=length(cabLocal.xy);
      if(gloss>.5){
        // Matt horn pad inside the ring of shinier, stitched leather.
        if(radius<.09){
          finish=body*1.65+window*(.015+.044*max(0.,n.y)+.047*key);
          light*=.39+.61*smoothstep(.018,.034,cabLocal.z);
        }else{
          finish*=.82+.28*smoothstep(-.14,.12,cabLocal.y);
        }
      }else if(cabLocal.z<.028){
        light*=.38+.62*smoothstep(.071,.095,radius);
        light*=1.-.53*smoothstep(.143,.175,radius);
      }
    }
    outgoingLight=finish*light*(1.+surface.x*(.47*p+.67*fine+.095*worn));
 `
};

// The two switch pods have separate recesses and a rounded edge. Reuse
// their UVs for the backlit legends, also when the wheel is turned.
function wheelKeys(wheel,s,m){
 const legend=glowing(paintedLabel(336,300,c=>{
  c.clearRect(0,0,336,300);
  const stack=(x,labels)=>{
   const height=262/labels.length;
   for(const [j,label] of labels.entries()){
    const y=19+j*height;
    c.fillStyle='#08090b';c.beginPath();c.roundRect(x,y,102,height,19);c.fill();
    const g=c.createLinearGradient(x,y,x+12,y+height);
    for(const [a,t] of [[0,'#1c1c1e'],[.075,'#828487'],[.16,'#505054'],[.6,'#303136'],[.9,'#292a2d'],[1,'#0c0d0f']])g.addColorStop(a,t);
    c.fillStyle=g;c.beginPath();c.roundRect(x+4,y+3,94,height-8,17);c.fill();
    c.font='bold 34px Arial';c.fillStyle='#f0f0eb';c.textAlign='center';c.textBaseline='middle';
    c.fillText(label,x+51,y+height/2+2,74);
   }
  };
  if(s<0){stack(36,['+','−']);stack(191,['▲','R/T','▼'])}
  else{stack(43,['↻','I/O']);stack(198,['+','−'])}
 }));
 legend.transparent=true;
 const rot=[-.13,0,-s*.098];
 wheel.box(m.black,[s*.114,.016,.010],[.073,.054,.013],.006,rot);
 wheel.box(m.trim,[s*.114,.016,.0115],[.071,.052,.013],.006,rot);
 const keys=new T.PlaneGeometry(.062,.047,16,12),p=keys.attributes.position;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i);
  const w=Math.min(1,Math.abs((Math.abs(x)-.015)/.01));
  p.setZ(i,.0006+.0026*(1-w*w)+.0007*Math.cos(y*100));
 }
 wheel.add(keys,legend,[s*.114,.016,.018],rot);
 return legend;
}

function steering(parent,m,emblem,medal){
 const {black,trim,leather,chrome}=m;
 const axis=new T.Group();parent.add(axis);
 axis.position.set(driver,.842,-.05);axis.rotation.x=-.23;
 const wheel=assembly(axis),{add,box,strip}=wheel;
 wheel.group.name='E46 M';
 function rim(a,b,offset=0){
  const u=Math.asin(Math.sin(a)),bulge=.016*Math.exp(-(((u-.51)*9)**2))+.008*Math.exp(-((u*5)**2));
  const thickness=.017+offset,r=.182+thickness*Math.cos(b)-bulge*(1-Math.cos(b))*.5;
  return [r*Math.cos(a),r*Math.sin(a),(.021+offset)*Math.sin(b)];
 }
 const skin=new T.TorusGeometry(.182,.018,22,120),p=skin.attributes.position;
 for(let j=0;j<=22;j++)for(let i=0;i<=120;i++)p.setXYZ(j*121+i,...rim(i*2*pi/120,j*2*pi/22));
 skin.computeVertexNormals();add(skin,leather);
 const buttons=[],threads=[0x33668d,0x263967,0x773236].map(plain);
 for(let i=0;i<222;i++){
  const a=i*pi*2/222;
  strip(threads[i%3],[rim(a,2.38,.00045),rim(a+.018,2.62,.00045)],
   [rim(a+.005,2.38,.00045),rim(a+.023,2.62,.00045)]);
 }
 for(const s of [-1,1]){
  for(const angle of [-.61,.655]){
   const band=Array.from({length:23},(_,j)=>rim(s<0?pi-angle:angle,j*pi/11,.0006));
   strip(black,band,band.map(([x,y,z])=>[x-.009*y,y+.009*x,z]));
  }
 }
 // One moulding continues from the shoulders of the rim, under the airbag
 // and down to the M badge. Rounded edges taper into the bottom spoke.
 const yoke=new T.Shape();
 yoke.moveTo(-26,-166);yoke.lineTo(26,-166);
 yoke.bezierCurveTo(27,-124,24,-108,54,-75);
 yoke.bezierCurveTo(92,-31,96,-16,169,-21);
 yoke.lineTo(168,25);yoke.bezierCurveTo(114,34,81,52,54,49);
 yoke.lineTo(-54,49);yoke.bezierCurveTo(-81,52,-114,34,-168,25);
 yoke.lineTo(-169,-21);yoke.bezierCurveTo(-96,-16,-92,-31,-54,-75);
 yoke.bezierCurveTo(-24,-108,-27,-124,-26,-166);
 const moulding=new T.ExtrudeGeometry(yoke,{depth:19,bevelSegments:4,bevelSize:8,bevelThickness:9,curveSegments:9});
 // The shoulders roll into the wheel. The lower spoke is domed along its spine.
 const {position:pos,normal}=moulding.attributes;
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),y=pos.getY(i);
  const roll=T.MathUtils.smoothstep(-y,43,122);
  const curve=.00017+.00583*roll;
  pos.setZ(i,pos.getZ(i)-curve*x*x);
  // Bend the face normals with the spoke so the triangular facets stay hidden.
  normal.setX(i,normal.getX(i)+2*curve*x*normal.getZ(i));
 }
 moulding.normalizeNormals();
 add(moulding.scale(.001,.001,.001),trim,[0,0,-.015]);
 for(const s of [-1,1]){
  buttons.push(wheelKeys(wheel,s,m));
  wheel.line(black,[[s*.069,-.009,.0136],[s*.14,-.011,.0136],[s*.153,-.014,.0136]],.00085,5);
  wheel.line(black,[[s*.146,.037,.0134],[s*.149,.01,.0136],[s*.146,-.023,.0136]],.0009,5);
 }
 box(black,[0,-.134,.0105],[.027,.013,.002],.001);
 add(new T.PlaneGeometry(.024,.0101),paintedLabel(180,76,badge),[0,-.134,.0117]);
 // Recessed centre of the round leather airbag.
 add(new T.CylinderGeometry(.075,.052,.061,60),black,[0,-.007,-.009],[pi/2,0,0]);
 add(new T.TorusGeometry(.0745,.0018,7,64),black,[0,-.007,.019]);
 const profile=[[.077,.015],[.077,.021],[.076,.026],[.073,.03],[.067,.033],[.051,.037],[.037,.039],[.031,.038],[.026,.035],[0,.035]];
 add(new T.LatheGeometry(profile.map(([r,d])=>new T.Vector2(r,d)),64),leather,[0,-.007,0],[pi/2,0,0]);
 add(new T.TorusGeometry(.023,.0012,8,48),chrome,[0,0,.038]);
 add(medal(.0228,48),emblem,[0,0,.039]);
 const horn=paintedLabel(160,84,c=>{
  c.clearRect(0,0,160,84);
  for(const [dy,col] of [[4,'#888884'],[0,'#101114']]){
   c.strokeStyle=col;c.lineWidth=7;c.beginPath();c.moveTo(15,35+dy);
   for(const [x,y] of [[61,35],[96,13],[96,71],[61,49],[15,49]])c.lineTo(x,y+dy);
   c.closePath();c.stroke();
   for(const r of [16,34]){c.beginPath();c.arc(107,42+dy,r,-.72,.72);c.stroke()}
  }
 });
 horn.transparent=true;
 for(const s of [-1,1])add(new T.PlaneGeometry(.011,.0058),horn,[s*.056,-.004,.037],[-.04,s*.24,0]);
 const stamp=paintedLabel(300,60,c=>{
  c.clearRect(0,0,300,60);c.font='bold 45px Arial';c.fillStyle='#09090b';c.textAlign='center';c.fillText('A I R B A G',150,48,272);
 });
 stamp.transparent=true;
 add(new T.PlaneGeometry(.031,.0062),stamp,[0,-.05,.039],[.19,0,0]);
 return {wheel:wheel.finish(),buttons};
}

// Sweep a section across the cabin. Shared vertices keep highlights smooth
// across both the rolled top of the dash and the curved inlay.
export function sweep(dash,material,a,b,n,section){
 const rows=section(a).length,grid=new T.PlaneGeometry(1,1,n,rows-1),p=grid.attributes.position;
 for(let i=0;i<=n;i++){
  const column=section(a+(b-a)*i/n);
  for(let j=0;j<rows;j++)p.setXYZ(j*(n+1)+i,...column[j]);
 }
 grid.computeVertexNormals();dash.add(grid,material);
}

function vents(dash,m,x,y,z,center){
 const {black,trim,edge,charcoal}=m,{box}=dash;
 const width=center?.261:.138,lean=-.35,turn=center?-.084:Math.sign(x)*.21;
 const rot=[lean,turn,0,'YXZ'];
 const part=(material,u,v,d,w,h,depth,radius=0)=>{
  const pos=new T.Vector3(u,v,d).applyEuler(new T.Euler(...rot));
  box(material,[x+pos.x,y+pos.y,z+pos.z],[w,h,depth],radius,rot);
 };
 part(black,0,0,-.013,width+.003,.078,.024,.009);
 part(charcoal,0,0,-.01,width,.076,.021,.008);
 for(const side of center?[-1,1]:[Math.sign(x)]){
  const u=side*(center?.061:.007),w=center?.103:.111;
  part(black,u,0,.001,w,.066,.005,.002);
  for(let j=-2;j<=2;j++)part(trim,u+j*w*.156,0,.004,.002,.062,.002);
  for(let j=-3;j<=3;j++){
   part(trim,u,j*.0098,.006,w-.004,.003,.006);
   part(edge,u,j*.0098+.001,.009,w-.005,.00085,.001);
  }
  part(black,u,.004,.011,.033,.011,.007,.003);
  part(edge,u,.007,.015,.028,.002,.002);
  const control=side*(center?.121:-.057);
  part(black,control,0,.001,.012,.036,.004,.002);
  for(let i=-3;i<=3;i++)part(edge,control,i*.0038,.004,.008,.0013,.003);
  part(m.satin,control,-.025,.002,.003,.004,.002);
 }
 if(center){
  part(black,0,0,.001,.013,.036,.004,.002);
  for(let i=-3;i<=3;i++)part(edge,0,i*.0038,.004,.01,.0013,.003);
  for(const s of [-1,1])part(plain(s>0?0xc62113:0x307ddf),0,s*.022,.002,.007,.003,.002);
 }
}

function inlay(){
 return paintedLabel(1024,128,c=>{
  const g=c.createLinearGradient(0,0,0,128);
  for(const [k,col] of [[0,'#111215'],[.05,'#404143'],[.25,'#abaeb1'],[.6,'#dddad6'],[.94,'#bdbdc0'],[1,'#57595c']])g.addColorStop(k,col);
  c.fillStyle=g;c.fillRect(0,0,1024,128);
  for(let y=0;y<128;y+=6)for(let x=0;x<1024;x+=8){
   c.fillStyle='#10121855';c.fillRect(x+(y%12)/1.5,y,4,3);
   c.fillStyle='#ffffff58';c.fillRect(x+(y%12)/1.5,y+3,4,2);
  }
 });
}

function dashboard(dash,m){
 const {add,box,rod,line}=dash,{black,leather,edge,chrome,charcoal,trim}=m;
 const lift=x=>.014*T.MathUtils.smoothstep(x,.19,.56);
 const curve=x=>.084*(x-.061)-.14*Math.max(0,x-.25)**2+.135*Math.min(0,x+.08)**2;
 // The top pad recedes behind the instruments. The brow below forms its rolled edge.
 const pad=[[-.88,.874],[-.81,.897],[-.63,.917],[-.49,.92],[-.415,.917],[-.373,.911],[-.352,.9],[-.341,.883],[-.317,.81],[-.335,.802]];
 sweep(dash,charcoal,-.8,.8,64,x=>pad.map(([z,y])=>{
  const front=T.MathUtils.smoothstep(z,-.72,-.34),hood=1-T.MathUtils.smoothstep(Math.abs(x-driver),.208,.26);
  return [x,y+front*lift(x)-.019*x*x,z+front*(curve(x)-.134*hood)];
 }));
 box(black,[0,.64,-.618],[1.61,.443,.45],.035);
 for(const s of [-1,1]){
  for(let i=0;i<5;i++)box(black,[s*.336,.906,-.743+i*.011],[.472,.004,.006]);
  const x=s*.682;
  vents(dash,m,x,.852+lift(x)-.019*x*x,-.313+curve(x),false);
 }
 vents(dash,m,.061,.85,-.309,true);
 const silver=inlay();
 const front=(x,y)=>-.266-.31*(y-.688)+curve(x);
 const band=(x,y,offset)=>[x,y+lift(x),front(x,y)+offset];
 const curveStrip=x=>[band(x,.817,-.005),band(x,.811,.001),band(x,.8,.002),band(x,.765,.002),band(x,.758,-.001)];
 // The trim wraps across the upper part of the radio, then rises toward the passenger door.
 for(const [a,b] of [[-.78,-.552],[-.159,.226],[.228,.78]]){
  const steps=Math.max(2,Math.ceil((b-a)*44));
  sweep(dash,black,a,b,steps,x=>[band(x,.832,-.026),band(x,.815,-.003),band(x,.756,-.003),band(x,.74,-.023)]);
  sweep(dash,silver,a,b,steps,curveStrip);
 }
 for(const [a,b] of [[-.78,-.071],[.193,.78]]){
  sweep(dash,leather,a,b,24,x=>[
   band(x,.754,-.003),band(x,.75,.001),band(x,.725,.004),band(x,.69,-.001),
   band(x,.673,-.014),band(x,.656,-.042),band(x,.634,-.105),band(x,.59,-.193)
  ]);
 }
 // Passenger airbag seam, glove compartment and recessed latch.
 const seam=pad.slice(4,9).map(([z,y])=>[.228,y+lift(.228)-.019*.228**2,z+curve(.228)+.0018]);
 line(trim,seam,.0014);
 line(trim,[seam[0],[.241,.92,-.439],[.266,.921,-.456],[.679,.926,-.45]],.0014);
 const label=paintedLabel(240,78,c=>{
  c.clearRect(0,0,240,78);c.fillStyle='#242324';c.textAlign='center';c.font='bold 34px Arial';
  c.fillText('S R S',120,33);c.fillText('AIRBAG',120,68);
 });
 label.transparent=true;
 add(new T.PlaneGeometry(.046,.015),label,[.56,.856,-.281],[-.31,0,0]);
 box(black,[.45,.563,-.349],[.541,.174,.089],.024);
 box(trim,[.45,.56,-.334],[.527,.162,.083],.023);
 box(black,[.422,.617,-.289],[.112,.034,.013],.005);
 box(charcoal,[.422,.619,-.282],[.093,.018,.009],.004);
 rod(chrome,[.461,.619,-.28],[.461,.619,-.274],.005,12);
 // Light switch block to the left of the instrument panel.
 box(black,[-.668,.764,-.277],[.161,.058,.039],.011);
 rod(trim,[-.695,.764,-.26],[-.695,.764,-.238],.021,28);
 box(charcoal,[-.695,.764,-.237],[.013,.044,.014],.006,[0,0,-.31]);
 for(let i=-2;i<=2;i++){
  const a=i*.59;
  box(edge,[-.695+Math.sin(a)*.026,.764+Math.cos(a)*.026,-.257],[.004,.003,.003]);
 }
 for(const x of [-.637,-.612])box(trim,[x,.764,-.256],[.017,.04,.019],.006);
 // Sweep an instrument hood from the scuttle to the rolled lip over the dials.
 const brow=[[.087,-.71],[.14,-.566],[.164,-.418],[.164,-.347],[.162,-.307],[.159,-.295],[.15,-.289],[.142,-.297],[.139,-.381]];
 sweep(dash,leather,-1,1,52,t=>brow.map(([h,z])=>[driver+.241*t,.814+h*Math.sqrt(1-t**4),z-.028*t*t]));
 // Ignition key in the right side of the steering column.
 rod(chrome,[-.245,.759,-.255],[-.231,.759,-.223],.015,22);
 rod(black,[-.231,.759,-.223],[-.228,.759,-.218],.011,18);
 box(trim,[-.22,.759,-.205],[.022,.028,.034],.008,[.13,.53,0]);
 add(new T.TorusGeometry(.012,.0013,6,24),chrome,[-.21,.75,-.186],[0,.8,0]);
 for(const [x,w] of [[-.46,.052],[-.363,.062],[-.267,.046]]){
  const pedal=x>-.3;
  box(black,[x,.456,-.395],[w+.011,pedal?.13:.075,.025],.005,[-.35,0,0]);
  for(let i=-2;i<=2;i++)box(trim,[x,.46+i*.011,-.38-i*.004],[w,.005,.006],0,[-.35,0,0]);
 }
 box(black,[driver,.761,-.328],[.465,.062,.078],.017);
 box(trim,[driver,.767,-.243],[.13,.082,.2],.027,[-.21,0,0]);
 for(const side of [-1,1]){
  const tip=[driver+side*.213,.811,-.214];
  line(black,[[driver,.789,-.271],[driver+side*.142,.795,-.22],tip],.01,12);
  rod(trim,[driver+side*.145,.797,-.219],tip,.016,16);
  for(let j=0;j<3;j++){
   const x=driver+side*(.183+j*.009);
   rod(edge,[x,.805+j*.0017,-.216],[x+.0015,.805+j*.0017,-.216],.0165,16);
  }
 }
}

// Continue the door cards and the roof past the eye point, also when the
// driver turns to look across the passenger seat.
export function upholstery(dash,m){
 const {box,rod,line,add}=dash,{leather,black,trim,chrome,edge,pillar,charcoal}=m;
 box(black,[0,.352,.078],[1.68,.083,1.52],.04);
 for(const s of [-1,1])box(black,[s*.759,.495,.043],[.137,.278,1.1],.023);
 box(black,[0,1.387,.53],[1.338,.093,1.266],.043);
 box(pillar,[0,1.36,-.075],[1.274,.064,.104],.027);
 box(trim,[0,1.339,-.076],[.226,.054,.145],.026);
 for(const s of [-1,1]){
  const x=s*.743;
  line(black,[[s*.78,.867,-.586],[s*.879,.914,-.577],[s*.964,.964,-.558]],.025,10);
  box(black,[s*.792,.91,-.567],[.071,.11,.153],.028,[.21,0,0]);
  line(pillar,[[s*.606,1.348,-.119],[s*.616,1.365,.29],[s*.635,1.348,.921]],.036,14);
  box(charcoal,[s*.802,.868,-.21],[.124,.06,.902],.021);
  box(black,[s*.765,.636,.466],[.088,.475,.957],.027);
  box(leather,[s*.74,.691,.232],[.083,.277,1.05],.035);
  box(charcoal,[s*.759,.852,.407],[.111,.072,.907],.022);
  box(trim,[x,.815,.243],[.064,.066,1.064],.021);
  box(m.satin,[s*.708,.805,.254],[.013,.028,1.034],.006);
  box(black,[s*.696,.747,.185],[.02,.066,.173],.009);
  line(chrome,[[s*.683,.737,.122],[s*.668,.752,.162],[s*.669,.756,.237]],.008,10);
  rod(trim,[s*.705,.522,.04],[s*.686,.522,.04],.078,28);
  rod(black,[s*.685,.522,.04],[s*.682,.522,.04],.07,28);
  box(trim,[s*.672,.623,.308],[.123,.066,.513],.026);
  line(leather,[[s*.662,.62,.094],[s*.648,.699,.19],[s*.661,.724,.267]],.021,12);
  box(pillar,[s*.365,1.34,.005],[.408,.038,.158],.014);
  box(black,[s*.698,1.079,.697],[.066,.57,.104],.031,[0,0,s*.199]);
 }
 box(leather,[.381,.538,.393],[.509,.184,.539],.068);
 box(leather,[.388,.879,.648],[.415,.613,.149],.071,[.204,0,0]);
 for(const s of [-1,1]){
  box(charcoal,[.388+s*.202,.864,.589],[.089,.54,.212],.042,[.19,0,0]);
  box(charcoal,[.381+s*.213,.594,.353],[.099,.14,.49],.049);
  rod(chrome,[.388+s*.072,1.14,.694],[.388+s*.072,1.27,.71],.007);
 }
 box(leather,[.388,1.279,.681],[.273,.156,.121],.058,[.11,0,0]);
 // Small circular tweeters at the feet of the A pillars.
 for(const s of [-1,1])add(new T.CircleGeometry(.033,24),black,[s*.743,.905,-.595],[-.12,-s*.44,0]);
}

function transmission(dash,m){
 const {box,line}=dash,{black,trim,leather,edge,chrome}=m;
 box(black,[0,.447,.116],[.291,.214,.885],.032);
 // The side cheeks narrow into the ashtray ahead of the shifter.
 sweep(dash,trim,-1,1,6,t=>[
  [.061+t*.144,.666,-.272],[.061+t*.144,.607,-.254],[.055+t*.144,.57,-.217],
  [.043+t*.141,.55,-.176],[.033+t*.141,.544,-.125]
 ]);
 for(const s of [-1,1]){
  const side=(x,y,z)=>[x+s*.137,y,z];
  const rail=[side(.061,.735,-.282),side(.061,.666,-.251),side(.061,.59,-.23),
   side(.054,.566,-.203),side(.035,.55,-.145),side(.023,.55,-.104)];
  line(trim,rail,.009,8);
  dash.strip(black,rail,rail.map(([x,y,z])=>[x,y-.144,z-.063]));
 }
 box(black,[.044,.56,-.207],[.247,.052,.054],.007,[-.5,0,0]);
 box(trim,[.044,.564,-.202],[.237,.046,.054],.006,[-.5,0,0]);
 box(edge,[.044,.569,-.167],[.088,.003,.006],.001);
 box(m.satin,[.018,.546,-.042],[.276,.017,.286],.008,[0,-.116,0]);
 box(black,[.019,.555,-.047],[.161,.015,.227],.007);
 box(leather,[0,.57,.338],[.169,.067,.317],.032);
 for(const s of [-1,1]){
  box(black,[.019+s*.106,.558,-.044],[.043,.012,.151],.006);
  for(const z of [-.08,-.012]){
   box(trim,[.019+s*.106,.567,z],[.033,.013,.055],.006);
   box(edge,[.019+s*.106,.574,z-.013],[.017,.002,.003]);
  }
 }
 // Leather gaiter, chrome collar and five-speed knob.
 const shifter=assembly(dash.group);
 shifter.group.position.set(.019,.558,-.056);shifter.group.scale.setScalar(.9);
 const boot=new T.CylinderGeometry(.019,.074,.089,28,5,true),p=boot.attributes.position;
 for(let i=0;i<p.count;i++){
  const a=Math.atan2(p.getX(i),p.getZ(i)),f=1+.1*Math.sin(7*a+p.getY(i)*22);
  p.setXYZ(i,p.getX(i)*f,p.getY(i),p.getZ(i)*f*1.24);
 }
 boot.computeVertexNormals();shifter.add(boot,leather,[0,.042,0]);
 shifter.rod(chrome,[0,.083,0],[0,.105,0],.021,24);
 shifter.add(new T.SphereGeometry(.035,24,16).scale(1,1.14,1),leather,[0,.131,0]);
 const pattern=paintedLabel(192,192,c=>{
  c.fillStyle='#111216';c.fillRect(0,0,192,192);c.lineWidth=6;c.strokeStyle='#e3e3df';
  c.font='bold 32px Arial';c.fillStyle='#ededeb';c.textAlign='center';
  c.fillRect(32,93,135,6);
  for(let i=0;i<4;i++){
   const x=32+45*i;c.fillRect(x-3,72,6,i===1||i===2?51:25);
   c.fillText(['R','1','3','5'][i],x,65);
   if(i===1||i===2)c.fillText(i*2,x,152);
  }
 });
 shifter.add(new T.CircleGeometry(.027,32),pattern,[0,.167,.014],[-1.16,0,0]);
 shifter.finish();
 return car=>{
  const gear=car.engine?.shift?0:currentGear(car);
  shifter.group.rotation.set(!gear?0:gear%2?-.11:.11,0,gear===-1?.21:!gear?0:gear<3?.12:gear===5?-.12:0);
 };
}

export function e46Interior(parent,spec,emblem,medal){
 const {dash,materials,connectMirrors}=cabinFrame(parent,{finishStyle,centreMirror:true});
 for(const [name,value] of Object.entries(finishStyle.polish))materials[name].userData.polish=value;
 dashboard(dash,materials);upholstery(dash,materials);
 const shift=transmission(dash,materials);
 const cluster=instruments(dash.group,materials,spec),nav=centreStack(dash.group,materials);
 const {wheel,buttons}=steering(dash.group,materials,emblem,medal);
 const group=dash.finish();
 group.name='E46';
 return {group,wheel,monitor:nav.monitor,needles:cluster.needles,connectMirrors,eye:new T.Vector3(driver,1.15,.526),tilt:.193,
  instruments(dt,car,sky,radar){
   shift(car);cluster.update(car,sky.night);
   for(const key of buttons)key.color.setRGB(1,1-.81*sky.night,1-.97*sky.night);
   nav.update(dt,car,sky,radar);
  }};
}
