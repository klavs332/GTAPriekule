import * as T from 'three';
import {assembly,cabinFrame,glowing,paintedLabel,plain} from './car.js';
import {currentGear,navigation} from './bmw-instruments.js';
import {sweep,upholstery} from './bmw-interior.js';
import {passat} from './spec-passat.js';
import {s4} from './spec-s4.js';
import {tt} from './spec-tt.js';

// Driver's place of the Audi S4 B5: upright dash, twin dials with the red display between them,
// brushed aluminium, a round sport wheel. The Passat B5.5 has the same dash with its own wheel, trim,
// gear knob and blue lighting, the TT round vents. Same units and axes as the E46 cabin in bmw-interior.js.
const pi=Math.PI,driver=-.355,smooth=T.MathUtils.smoothstep;
const white='#f6f5f0',red='#ff3522';
// `night` is how much green and blue is left of the white dials after dark, and how much red.
const looks={
 s4:{name:'S4',engine:s4.engine,gears:6,metal:['#4d5256','#9da2a5','#8e9396','#777c80','#474c50'],night:[1,.16,.12],cloth:0x5b5f64,seam:0x2d3033},
 passat:{name:'Passat',engine:passat.engine,gears:5,metal:['#24272a','#4a4e52','#42464a','#383b3f','#202326'],night:[.34,.52,1],cloth:0x4a4d53,seam:0x33363b}
};
looks.tt={...looks.s4,name:'TT',engine:tt.engine,round:true};

const finishStyle={
 name:'s4-cabin',grain:.52,
 polish:{leather:.62,black:.055,trim:.2,edge:.32,charcoal:.27,chrome:1,satin:.5,pillar:.08},
 lighting:`
    // Broad light from the windscreen, softer light through the side windows.
    float fine=texture2D(pores,st*11.).r-.5;
    vec3 ray=normalize(r+(p*.04+fine*.085)*surface.x*vec3(.6,1.,.4));
    float gloss=smoothstep(.55,.7,surface.y);
    float key=pow(max(0.,dot(ray,normalize(vec3(-.72,.44,.47)))),20.);
    float sharp=pow(max(0.,dot(ray,normalize(vec3(-.8,.33,.23)))),90.);
    float above=smoothstep(-.05,.48,ray.y);
    float side=smoothstep(.58,.88,abs(ray.x));
    float glass=above*(1.-smoothstep(.45,.82,ray.y))*(.2+.8*side);
    float sheen=(.085*above+.3*key+.17*glass+.15*rim)*(.6+.4*max(0.,-n.x)+.23*n.y)+gloss*.42*sharp;
    float light=nightState[0].w;
    vec3 body=diffuseColor.rgb*(.2+.62*max(n.z,0.)+1.1*smoothstep(-.2,.95,n.y));
    vec3 window=mix(vec3(.86,.926,1.),vec3(1.,.79,.57),nightState[2].x);
    vec3 finish=body+window*surface.y*sheen;
    if(cabLocal.y>.25){
      // Contact shadows by the doors, under the binnacle and down in the footwells.
      vec2 q=cabLocal.xy;
      light*=1.-.5*smoothstep(.63,.78,abs(q.x));
      light*=1.-.6*(1.-smoothstep(.2,.31,length((q-vec2(-.355,.812))*vec2(1.,1.72))));
      light*=.2+.8*smoothstep(.55,.84,q.y);
    }else{
      // The wheel: a matt horn pad inside the ring of shinier leather.
      float radius=length(cabLocal.xy);
      if(gloss>.5&&radius<.1){
        finish=body*1.4+window*(.012+.04*max(0.,n.y)+.05*key);
        light*=.45+.55*smoothstep(.012,.03,cabLocal.z);
      }else if(cabLocal.z<.02)light*=.5+.5*smoothstep(.075,.1,radius);
    }
    outgoingLight=finish*light*(1.+surface.x*(.47*p+.67*fine+.095*worn));
 `
};

function text(c,s,x,y,size,color=white,width=1000,font='bold'){
 c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;
 c.font=font+' '+size+'px Arial, sans-serif';c.fillText(s,x,y,width);
}
function plate(c,x,y,w,h,r,...colors){
 const g=c.createLinearGradient(0,y,0,y+h);
 colors.forEach((v,i)=>g.addColorStop(colors.length>1?i/(colors.length-1):0,v));
 c.fillStyle=g;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
}
/** Brushed along the car's width, lit from the windscreen. */
const brushed=metal=>paintedLabel(512,256,c=>{
 plate(c,0,0,512,256,0,...metal);
 for(let i=0;i<2600;i++){
  c.fillStyle=i%2?'#ffffff12':'#14181c12';
  c.fillRect((i*197)%620-110,(i*149)%256,70+(i*53)%160,1);
 }
});
/** The red slanted block and the letters, on the wheel and the gear knob. */
const badge=letters=>paintedLabel(192,72,c=>{
 c.fillStyle='#0b0c0e';c.fillRect(0,0,192,72);
 c.transform(1,0,-.3,1,20,0);
 plate(c,12,10,46,52,2,'#ef2a2a','#a30d16');
 c.font='900 66px Arial';c.textBaseline='middle';c.fillStyle='#e8ecee';c.fillText(letters,68,38,96);
});

const angleOf=(i,count,sweepBy)=>(2*i/count-1)*sweepBy;
function face(kind,spec,engine){
 const small=kind==='fuel'||kind==='temp',rpm=kind==='rpm';
 const count=small?8:rpm?spec.revs/200:spec.dial/10,step=small?4:rpm?5:2,by=small?1.05:2.34;
 return glowing(paintedLabel(384,384,c=>{
  c.translate(192,192);
  const shade=c.createRadialGradient(0,30,0,0,0,193);
  shade.addColorStop(0,'#17181b');shade.addColorStop(.86,'#0d0e10');shade.addColorStop(1,'#020203');
  c.fillStyle=shade;c.fillRect(-192,-192,384,384);
  const arc=(from,to,color,r,w)=>{
   c.beginPath();c.arc(0,0,r,angleOf(from,count,by)-pi/2,angleOf(to,count,by)-pi/2);c.strokeStyle=color;c.lineWidth=w;c.stroke();
  };
  if(rpm)arc(engine.limiter.cut/200,count,'#e02a1c',170,17);
  if(kind==='temp')arc(6.9,8,'#e02a1c',160,20);
  if(kind==='fuel')arc(0,1,'#e02a1c',160,20);
  for(let i=0;i<=count;i++){
   const major=i%step===0,a=angleOf(i,count,by);
   c.save();c.rotate(a);c.fillStyle=white;
   const w=major?small?12:7:small?6:3;c.fillRect(-w/2,-178,w,major?small?40:30:small?22:16);c.restore();
   if(!major)continue;
   const n=small?(kind==='fuel'?['0','½','1']:['50','90','130'])[i/4]:rpm?i/5:i*10,r=small?104:rpm?122:119;
   text(c,n,r*Math.sin(a),-r*Math.cos(a),small?46:rpm?40:26,white,small?70:35);
  }
  if(!small){text(c,rpm?'1/min':'km/h',0,rpm?72:62,18);if(rpm)text(c,'× 1000',0,94,16)}
  else if(kind==='fuel'){
   c.strokeStyle=c.fillStyle=white;c.lineWidth=8;c.strokeRect(-26,44,34,54);c.fillRect(-26,70,34,28);
   c.beginPath();c.moveTo(8,62);c.lineTo(27,68);c.lineTo(27,94);c.stroke();
  }else{
   c.fillStyle=white;c.fillRect(-5,38,10,46);c.beginPath();c.arc(0,88,13,0,2*pi);c.fill();for(let i=0;i<3;i++)c.fillRect(0,42+i*14,18,5);
  }
 }));
}

// Both needles keep the zero and the sweep shared by the garage, see finishCar in cars.js.
function instruments(parent,m,spec,look){
 const cluster=assembly(parent),{group,add,box,rod}=cluster;
 group.position.set(driver,.873,-.324);group.rotation.x=-.205;
 const {black,satin,trim}=m,needle=glowing(plain(0xf23a24)),faces=[];
 const back=new T.Shape();
 back.moveTo(-.221,-.084);back.lineTo(-.221,-.02);back.bezierCurveTo(-.216,.058,-.15,.079,0,.079);
 back.bezierCurveTo(.15,.079,.216,.058,.221,-.02);back.lineTo(.221,-.084);back.closePath();
 add(new T.ShapeGeometry(back,24),plain(0x070809),[0,0,.0001]);
 function gauge(kind,x,y,r){
  const small=r<.04,dial=face(kind,spec,look.engine);faces.push(dial);
  add(new T.CircleGeometry(r,56),dial,[x,y,.0022]);
  add(new T.TorusGeometry(r+.001,.0014,7,small?36:56),satin,[x,y,.003]);
  const pointer=assembly(group);
  pointer.group.position.set(x,y,0);pointer.group.name=look.name+' '+kind;
  const w=small?.0012:.0017;
  pointer.strip(needle,[[-w,-r*.1,.006],[-.0006,r*.9,.006]],[[w,-r*.1,.006],[.0006,r*.9,.006]]);
  pointer.rod(black,[0,0,.004],[0,0,.0095],r*.14,20);pointer.rod(trim,[0,0,.0095],[0,0,.0102],r*.115,20);
  return pointer.finish();
 }
 const rpm=gauge('rpm',-.079,.004,.053),speed=gauge('speed',.079,.004,.053);
 gauge('temp',-.164,-.034,.026);const fuel=gauge('fuel',.164,-.034,.026);
 // The driver information display stands upright between the dials.
 box(black,[0,-.004,.003],[.047,.082,.006],.003);
 const lcd=glowing(paintedLabel(168,300,()=>{}));
 add(new T.PlaneGeometry(.041,.0732),lcd,[0,-.004,.0065]);
 for(const s of [-1,1])rod(trim,[s*.034,-.062,0],[s*.034,-.062,.02],.0042,12);
 cluster.finish();
 let last='';
 function update(car,night){
  // White by day; at night Audi lights everything red and VW blue.
  for(const f of faces)f.color.setRGB(...look.night.map(v=>1-(1-v)*night));
  fuel.rotation.z=1.05-2.1*T.MathUtils.clamp(car.fuelFraction??1,0,1);
  const n=currentGear(car),gear=n===0?'N':n<0?'R':String(n);
  const trip=(car.km??0).toFixed(1).replace('.',','),key=trip+gear+!!car.abs;
  if(!lcd.map||key===last)return;
  last=key;
  const c=lcd.map.image.getContext('2d');
  c.fillStyle='#1c0403';c.fillRect(0,0,168,300);
  text(c,look.name,84,34,34,red,140);c.fillStyle='#a11d13';c.fillRect(14,60,140,3);
  text(c,gear,84,133,112,red);
  c.fillRect(14,196,140,3);
  if(car.abs)text(c,'ABS',84,248,52,'#ff7a4a');
  else{text(c,trip,84,230,42,red,144);text(c,'km',84,270,30,red)}
  lcd.map.needsUpdate=true;
 }
 return {needles:[rpm,speed],update};
}

// Fascia of the centre stack in millimetres from its upper left corner: switches,
// navigation unit, climate panel. The live screen and the knobs lie on top of it.
const stack={w:206,h:236};
function fascia(c){
 c.scale(4,4);
 const key=(x,y,w,h,t,size=5,col=white)=>{
  plate(c,x,y,w,h,1.6,'#050506');plate(c,x+.5,y+.4,w-1,h-.9,1.3,'#4b4d50','#2b2d30','#1d1f21','#131416');
  if(t)text(c,t,x+w/2,y+h/2+.3,size,col,w-2);
 };
 plate(c,0,0,stack.w,stack.h,0,'#17181a','#101113','#0c0d0e');
 // Switch row: heated seats at both ends, the red triangle in the middle.
 for(const [i,t] of ['','ESP','','⇡⇡⇡',''].entries())key(8+i*38.4,5,36.4,18,t,6);
 c.strokeStyle='#ff3a2c';c.lineWidth=1.5;c.beginPath();c.moveTo(103,8.6);c.lineTo(109.5,19);c.lineTo(96.5,19);c.closePath();c.stroke();
 c.strokeStyle=white;c.lineWidth=.9;
 for(const x of [26,179.8]){c.beginPath();c.moveTo(x-4,9);c.lineTo(x-2,16);c.lineTo(x+5,16);for(let i=0;i<3;i++){c.moveTo(x+i*2.5-.5,14);c.lineTo(x+i*2.5+.5,9.5)}c.stroke()}
 // Navigation unit, 182 x 111 mm.
 plate(c,9,28,188,114,2.5,'#050506');plate(c,10,29,186,112,2.2,'#3c3e41','#27292b','#1d1f21','#17181a');
 plate(c,41,34,124,71,1.5,'#020203');
 for(const [i,t] of ['FM','AM','CD','CC'].entries())key(14,35+i*17.4,23,15.6,t,6);
 for(const [i,t] of ['NAV','INFO','TMC','ATP'].entries())key(169,35+i*17.4,23,15.6,t,6);
 for(let i=0;i<6;i++)key(45+i*19.6,117,18,13,i+1,6.5);
 // Climate panel with the red figures of the period.
 plate(c,9,149,188,58,2.5,'#050506');plate(c,10,150,186,56,2.2,'#333538','#222427','#17181a');
 plate(c,56,155,94,21,1.4,'#1d0403','#2b0604','#160302');
 text(c,'21,5°',80,166,13,red,44);text(c,'21,5°',127,166,13,red,44);
 for(let i=0;i<7;i++){c.fillStyle=i<4?red:'#64160f';c.fillRect(98.5+i*1.5,170-i*.9,1,1.5+i*.9)}
 for(const [i,t] of ['AUTO','▲','▼','ECON'].entries())key(56+i*23.8,181,22.4,18,t,6)
 for(const [i,t] of ['−','+'].entries()){key(15,155+i*22,36,20,t,12);key(155,155+i*22,36,20,t,12)}
 // Lid of the ashtray with its grip.
 plate(c,9,213,188,20,2,'#26282a','#1b1d1f','#101113');plate(c,82,220,42,5,2,'#050506','#303234');
}

function centreStack(parent,m,silver,look){
 const {black,trim,edge}=m,frame=assembly(parent),{box,add,rod,group}=frame,mm=.001;
 group.position.set(.052,.688,-.258);group.rotation.set(-.26,-.1,0,'YXZ');
 const W=stack.w*mm,H=stack.h*mm;
 box(black,[0,-.01,-.052],[W+.03,H+.03,.1],.006);
 // The aluminium surround runs down both sides and across the top.
 for(const s of [-1,1]){
  add(new T.PlaneGeometry(H+.012,.013).rotateZ(pi/2),silver,[s*(W/2+.0068),0,.0015],[0,s*.35,0]);
  box(trim,[s*(W/2+.0145),0,-.012],[.006,H+.02,.026],.002);
 }
 add(new T.PlaneGeometry(W+.024,.011),silver,[0,H/2+.0058,.0008],[-.3,0,0]);
 const panel=glowing(paintedLabel(stack.w*4,stack.h*4,fascia));
 add(new T.PlaneGeometry(W,H),panel,[0,0,0]);
 const at=(x,y,z=0)=>[(x-stack.w/2)*mm,(stack.h/2-y)*mm,z];
 const {display,update,toggle}=navigation();
 add(new T.PlaneGeometry(.120,.0675),display,at(103,69.5,.001));
 for(const x of [25.5,180.5]){
  rod(black,at(x,121,0),at(x,121,.004),.0125,24);
  rod(trim,at(x,121,.004),at(x,121,.015),.0102,24);rod(edge,at(x,121,.015),at(x,121,.0155),.0085,24);
 }
 for(const y of [28,142,149,207])box(black,at(103,y,.0005),[.188,.0016,.003]);
 frame.finish();
 return {update(dt,car,sky,radar){
  panel.color.setRGB(...look.night.map(v=>1-(1-v)*.75*sky.night));update(dt,car,sky,radar);
 },monitor:{screen:group.children.find(o=>o.material===display),toggle}};
}

/** A flat rectangular vent: frame, horizontal slats, thumb wheel. */
function vent(dash,m,[x,y,z],w,h,turn){
 const {black,trim,edge,charcoal,satin}=m,rot=[-.24,turn,0,'YXZ'],e=new T.Euler(...rot);
 const part=(mat,u,v,d,size,r=0)=>{const p=new T.Vector3(u,v,d).applyEuler(e);dash.box(mat,[x+p.x,y+p.y,z+p.z],size,r,rot)};
 part(charcoal,0,0,-.012,[w+.014,h+.014,.026],.005);
 part(black,0,0,.0005,[w,h,.003]);
 for(let i=0;i<5;i++){
  const v=(i-2)*h/5.2;part(trim,0,v,.003,[w-.004,.0036,.008]);part(edge,0,v+.0014,.0068,[w-.006,.0009,.001]);
 }
 for(const s of [-1,0,1])part(trim,s*w*.25,0,.001,[.0022,h-.004,.004]);
 part(black,0,0,.0075,[.022,.011,.007],.002);part(satin,0,.001,.0112,[.016,.0016,.0012]);
}

// Shape shared by everything along the dash: it falls back towards the doors.
const bow=x=>-.10*Math.max(0,Math.abs(x)-.33)**2+.02*x;
const front=(x,y)=>-.272-.27*(y-.70)+bow(x);
/** The TT's sign: a round vent in a ring of solid aluminium with a cross of slats. */
function roundVent(dash,m,[x,y,z],r,turn){
 const {black,trim,edge,chrome}=m,rot=[-.24,turn,0,'YXZ'],e=new T.Euler(...rot);
 const place=(u,v,d)=>{const p=new T.Vector3(u,v,d).applyEuler(e);return [x+p.x,y+p.y,z+p.z]};
 dash.add(new T.CylinderGeometry(r*.98,r*.98,.02,36).rotateX(pi/2),black,place(0,0,-.006),rot);
 for(let i=-2;i<=2;i++){const w=2*Math.sqrt(Math.max(0,.72*r*r-(i*r*.32)**2));dash.box(trim,place(0,i*r*.32,.006),[w,.0034,.007],0,rot);dash.box(edge,place(0,i*r*.32+.0015,.0096),[w,.0009,.001],0,rot)}
 dash.add(new T.TorusGeometry(r,r*.17,12,44),chrome,place(0,0,.006),rot);
 dash.add(new T.CylinderGeometry(r*.2,r*.2,.006,20).rotateX(pi/2),chrome,place(0,0,.0095),rot);
 for(let i=0;i<8;i++){const a=(i+.5)*pi/4;dash.box(trim,place(r*Math.cos(a),r*Math.sin(a),.006+r*.165),[.0035,.0035,.0012],0,rot)}
}
function dashboard(dash,m,silver,round){
 const {add,box,rod,line}=dash,{black,leather,edge,chrome,charcoal,trim,satin}=m;
 // Soft top: from the windscreen over a rounded brow, then a recessed band with the vents.
 const pad=[[-.88,.878],[-.80,.897],[-.64,.912],[-.50,.916],[-.40,.914],[-.350,.906],[-.326,.894],[-.316,.878],[-.318,.866],[-.332,.858]];
 sweep(dash,charcoal,-.8,.8,56,x=>pad.map(([z,y])=>{
  const hood=(1-smooth(Math.abs(x-driver),.215,.262))*smooth(z,-.72,-.34);
  return [x,y-.016*x*x,z+smooth(z,-.72,-.34)*bow(x)-.12*hood];
 }));
 box(black,[0,.64,-.625],[1.61,.443,.45],.035);
 for(const s of [-1,1])for(let i=0;i<4;i++)box(black,[s*.336,.9085,-.765+i*.012],[.47,.004,.006]);
 const band=(x,y,off)=>[x,y-.016*x*x,front(x,y)+off];
 // [from, to] of the panels on both sides of the instruments and of the centre stack.
 for(const [a,b] of [[-.79,-.582],[-.128,-.072],[.178,.79]]){
  const n=Math.max(3,Math.ceil((b-a)*30));
  sweep(dash,black,a,b,n,x=>[band(x,.868,-.045),band(x,.866,-.012),band(x,.79,-.012),band(x,.785,-.03)]);
  // Aluminium strip between two dark joints.
  sweep(dash,trim,a,b,n,x=>[band(x,.800,-.016),band(x,.797,.001),band(x,.764,.001),band(x,.760,-.012)]);
  sweep(dash,silver,a,b,n,x=>[band(x,.795,.0012),band(x,.7925,.0035),band(x,.780,.0045),band(x,.7685,.0035),band(x,.766,.0012)]);
 }
 for(const [a,b] of [[-.79,-.064],[.17,.79]])sweep(dash,leather,a,b,24,x=>[
  band(x,.762,-.006),band(x,.757,.001),band(x,.73,.004),band(x,.69,.001),band(x,.668,-.014),band(x,.648,-.045),band(x,.62,-.11),band(x,.58,-.2)
 ]);
 if(round){
  for(const x of [-.69,.69])roundVent(dash,m,[x,.822,front(x,.822)],.031,Math.sign(x)*.12);
  for(const x of [-.012,.052,.116])roundVent(dash,m,[x,.838,-.284+.1*(x-.052)],.0245,-.1);
 }else{
  for(const x of [-.69,.69])vent(dash,m,[x,.822,front(x,.822)-.004],.13,.046,Math.sign(x)*.12);
  for(const x of [-.0045,.1085])vent(dash,m,[x,.838,-.292+.1*(x-.052)],.098,.044,-.1);
 }
 // Passenger side: airbag seam and lettering, glove box.
 line(trim,[[.24,.9075,-.40],[.24,.9135,-.50],[.67,.9075,-.50],[.67,.9015,-.41]],.0014);
 const label=paintedLabel(220,40,c=>{c.clearRect(0,0,220,40);text(c,'AIRBAG',110,21,34,'#4a4c4f')});label.transparent=true;
 add(new T.PlaneGeometry(.05,.009),label,[.56,.834,front(.56,.834)-.009],[-.26,0,0]);
 box(black,[.47,.565,-.352],[.56,.17,.089],.022);box(trim,[.47,.562,-.338],[.545,.158,.083],.02);
 box(black,[.47,.619,-.294],[.10,.028,.012],.005);box(satin,[.47,.621,-.287],[.075,.009,.006],.003);
 // The round light switch by the door.
 const lx=-.682,ly=.722,lz=front(lx,ly);
 rod(black,[lx,ly,lz-.01],[lx,ly,lz+.007],.032,32);rod(trim,[lx,ly,lz+.006],[lx,ly,lz+.02],.021,28);
 box(edge,[lx,ly,lz+.0215],[.005,.03,.004],.0015);
 for(let i=0;i<4;i++){const a=-1+i*.62;box(satin,[lx+.027*Math.sin(a),ly+.027*Math.cos(a),lz+.0078],[.004,.003,.001])}
 // Binnacle: the hood reaches from the windscreen to a rolled lip over the dials.
 const brow=[[.088,-.71],[.14,-.566],[.163,-.418],[.164,-.347],[.162,-.304],[.158,-.292],[.149,-.287],[.141,-.296],[.138,-.381]];
 sweep(dash,leather,-1,1,52,t=>brow.map(([h,z])=>[driver+.243*t,.814+h*Math.sqrt(Math.max(0,1-Math.abs(t)**4.6)),z-.02*t*t]));
 box(black,[driver,.768,-.325],[.468,.07,.08],.014);
 // Steering column, stalks and the key.
 box(trim,[driver,.767,-.243],[.13,.082,.2],.027,[-.21,0,0]);
 for(const s of [-1,1]){
  const tip=[driver+s*.208,.812,-.212];
  line(black,[[driver,.789,-.271],[driver+s*.14,.796,-.22],tip],.0085,12);
  rod(trim,[driver+s*.148,.798,-.219],tip,.0135,16);rod(edge,[driver+s*.186,.807,-.215],[driver+s*.189,.8077,-.215],.0142,16);
 }
 rod(chrome,[-.245,.759,-.255],[-.231,.759,-.223],.015,20);box(trim,[-.22,.759,-.205],[.022,.028,.034],.008,[.13,.53,0]);
 // Drilled metal pedals.
 for(const [x,w,h] of [[-.46,.052,.075],[-.363,.06,.075],[-.267,.046,.13]]){
  box(black,[x,.456,-.395],[w+.01,h+.008,.022],.005,[-.35,0,0]);box(satin,[x,.460,-.383],[w,h,.005],.002,[-.35,0,0]);
  for(let i=-1;i<=1;i++)box(black,[x,.461+i*.018,-.380-i*.0065],[w*.7,.006,.004],0,[-.35,0,0]);
 }
}

/** Four interlocked rings, `r` the radius of one. */
function rings(part,mat,r,y,z,tilt=0){
 for(let i=0;i<4;i++)part.add(new T.TorusGeometry(r,r*.13,7,32),mat,[(i-1.5)*r*1.52,y,z+(i%2)*r*.06],[tilt,0,0]);
}

function steering(parent,m,word,look,emblem,medal){
 const {black,trim,leather,chrome}=m,axis=new T.Group();parent.add(axis);
 axis.position.set(driver,.842,-.05);axis.rotation.x=-.23;
 const wheel=assembly(axis),{add,box}=wheel;wheel.group.name=look.name+' wheel';
 // Thick rim with thumb rests at ten to two.
 function rim(a,b,over=0){
  const u=Math.asin(Math.sin(a)),rest=.012*Math.exp(-(((u-.47)*8)**2)),tube=.0172+over,r=.182+tube*Math.cos(b)-rest*(1-Math.cos(b))*.5;
  return [r*Math.cos(a),r*Math.sin(a),(.0205+over)*Math.sin(b)];
 }
 const skin=new T.TorusGeometry(.182,.018,20,112),p=skin.attributes.position;
 for(let j=0;j<=20;j++)for(let i=0;i<=112;i++)p.setXYZ(j*113+i,...rim(i*2*pi/112,j*2*pi/20));
 skin.computeVertexNormals();add(skin,leather);
 for(const angle of [-.55,.72,pi+.55,pi-.72]){
  const seam=Array.from({length:21},(_,j)=>rim(angle,j*pi/10,.0005));
  wheel.strip(black,seam,seam.map(([x,y,z])=>[x-.008*y,y+.008*x,z]));
 }
 // One casting: two broad arms at a quarter to three and one down to the badge. VW has two below.
 const yoke=new T.Shape();
 if(!word){
  yoke.moveTo(0,-88);
  for(const s of [1,-1]){
   const a=[[50,-88],[78,-120],[98,-150],[126,-128],[104,-92],[92,-52],[120,-34],[171,-26],[171,12],[120,18],[92,40],[60,52]];
   for(const [x,y] of s>0?a:a.reverse())yoke.lineTo(s*x,y);
  }
 }else{
 yoke.moveTo(-24,-168);yoke.lineTo(24,-168);yoke.bezierCurveTo(26,-128,27,-108,56,-72);
 yoke.bezierCurveTo(88,-34,110,-26,170,-28);yoke.lineTo(171,16);
 yoke.bezierCurveTo(120,20,92,40,60,52);yoke.lineTo(-60,52);yoke.bezierCurveTo(-92,40,-120,20,-171,16);
 yoke.lineTo(-170,-28);yoke.bezierCurveTo(-110,-26,-88,-34,-56,-72);yoke.bezierCurveTo(-27,-108,-26,-128,-24,-168);
 }
 const cast=new T.ExtrudeGeometry(yoke,{depth:15,bevelSegments:3,bevelSize:6,bevelThickness:7,curveSegments:9});
 add(cast.scale(.001,.001,.001),trim,[0,0,-.013]);
 // The big round airbag, domed, with a seam around it.
 add(new T.CylinderGeometry(.086,.06,.05,56),black,[0,-.005,-.008],[pi/2,0,0]);
 const dome=[[.087,.010],[.087,.018],[.085,.024],[.080,.029],[.070,.033],[.052,.0365],[.030,.0385],[0,.0392]];
 add(new T.LatheGeometry(dome.map(([r,d])=>new T.Vector2(r,d)),60),leather,[0,-.005,0],[pi/2,0,0]);
 add(new T.TorusGeometry(.0872,.0013,6,60),black,[0,-.005,.0165]);
 if(word)rings(wheel,chrome,.0135,.002,.0402);else add(medal(.024,40),emblem,[0,-.002,.0400]);
 const airbag=paintedLabel(240,40,c=>{c.clearRect(0,0,240,40);text(c,'AIRBAG',120,21,32,'#58595c')});airbag.transparent=true;
 add(new T.PlaneGeometry(.036,.006),airbag,[0,-.055,.0372],[.17,0,0]);
 if(word){box(black,[0,-.130,.0095],[.034,.0165,.002],.0008);add(new T.PlaneGeometry(.032,.0120),word,[0,-.130,.0108])}
 return wheel.finish();
}

function transmission(dash,m,silver,word,look){
 const {box,add,line}=dash,{black,trim,leather,edge,chrome,satin}=m;
 box(black,[0,.447,.116],[.291,.214,.885],.032);
 // Slope from the ashtray down to the lever.
 sweep(dash,trim,-1,1,6,t=>[[.052+t*.118,.60,-.262],[.052+t*.118,.575,-.226],[.045+t*.12,.560,-.186],[.036+t*.121,.555,-.150]]);
 for(const s of [-1,1]){
  const rail=[[.052+s*.121,.66,-.262],[.052+s*.121,.60,-.24],[.049+s*.122,.572,-.205],[.036+s*.124,.560,-.148],[.02+s*.125,.557,-.09]];
  line(trim,rail,.0075,8);dash.strip(black,rail,rail.map(([x,y,z])=>[x,y-.14,z-.05]));
 }
 // Aluminium plate around the gaiter, and two switches behind it.
 box(trim,[.012,.548,-.020],[.232,.020,.262],.008);
 add(new T.PlaneGeometry(.250,.050).rotateX(-pi/2).rotateY(pi/2),silver,[-.074,.5586,-.020]);
 add(new T.PlaneGeometry(.250,.050).rotateX(-pi/2).rotateY(pi/2),silver,[.098,.5586,-.020]);
 for(const z of [-.128,.088])add(new T.PlaneGeometry(.124,.034).rotateX(-pi/2),silver,[.012,.5587,z]);
 box(black,[.012,.5555,-.020],[.128,.012,.188],.005);
 box(black,[0,.545,.150],[.20,.03,.09],.008);for(const s of [-1,1]){box(trim,[s*.045,.561,.150],[.07,.008,.05],.003);box(edge,[s*.045,.5655,.150],[.026,.0015,.004])}
 box(leather,[0,.575,.345],[.172,.07,.32],.03);
 // Leather gaiter, metal collar and the six-speed knob.
 const lever=assembly(dash.group);lever.group.position.set(.012,.556,-.025);lever.group.scale.setScalar(.92);
 const boot=new T.CylinderGeometry(.018,.066,.092,28,6,true),p=boot.attributes.position;
 for(let i=0;i<p.count;i++){
  const a=Math.atan2(p.getX(i),p.getZ(i)),f=1+.09*Math.sin(6*a+p.getY(i)*30);p.setXYZ(i,p.getX(i)*f,p.getY(i),p.getZ(i)*f*1.3);
 }
 boot.computeVertexNormals();lever.add(boot,leather,[0,.044,0]);
 lever.rod(chrome,[0,.086,0],[0,.106,0],.0175,24);
 lever.add(new T.SphereGeometry(.031,24,16).scale(1,1.2,1.08),leather,[0,.134,0]);
 const pattern=paintedLabel(192,192,c=>{
  c.fillStyle='#0d0e10';c.fillRect(0,0,192,192);c.fillStyle='#e6e8e8';c.fillRect(27,94,138,5);
  // Reverse is on the left with six gears, beside the fifth with five.
  const odd=look.gears>5?['R','1','3','5']:['1','3','5'];
  odd.forEach((g,i)=>{const x=odd.length>3?27+46*i:35+61*i,below=odd.length>3?i*2:['2','4','R'][i];c.fillRect(x-2.5,72,5,below?50:24);text(c,g,x,54,30);if(below)text(c,below,x,141,30)});
 });
 lever.add(new T.CircleGeometry(.0235,32),pattern,[0,.1695,.0105],[-1.2,0,0]);
 if(word)lever.add(new T.PlaneGeometry(.021,.0079),word,[0,.129,.0342],[-.05,0,0]);
 lever.finish();
 return car=>{
  const gear=car.engine?.shift?0:currentGear(car);
  // Three planes for the forward gears, reverse beyond the first or, with five gears, behind the fifth.
  const five=look.gears===5&&gear===-1;
  lever.group.rotation.set(!gear?0:!five&&(gear===-1||gear%2)?-.11:.11,0,five?-.1:gear===-1?.2:!gear?0:gear<3?.1:gear>4?-.1:0);
 };
}

/** Grey centre panels on the seat next to the driver, and the trim in the doors. */
function trimmings(dash,silver,look){
 const {box,add}=dash,cloth=plain(look.cloth),seam=plain(look.seam);
 box(cloth,[.381,.628,.350],[.30,.016,.36],.007);
 for(let i=-2;i<=2;i++)box(seam,[.381,.6365,.350+i*.062],[.298,.002,.004]);
 const lean=.204,at=(v,d)=>[.388,.879+v*Math.cos(lean)-d*Math.sin(lean),.648+v*Math.sin(lean)+d*Math.cos(lean)];
 box(cloth,at(.02,-.0745),[.28,.47,.014],.006,[lean,0,0]);
 for(let i=-3;i<=3;i++)box(seam,at(.02+i*.062,-.0818),[.278,.004,.002],0,[lean,0,0]);
 for(const s of [-1,1])add(new T.PlaneGeometry(1.02,.024).rotateY(-s*pi/2),silver,[s*.7008,.805,.254]);
}

/** Same contract as e46Interior. The rings on the Audi wheel are solid metal; VW wears the shared badge picture. */
export const s4Interior=(parent,spec)=>interior(parent,spec,looks.s4,badge('S4'));
export const ttInterior=(parent,spec)=>interior(parent,spec,looks.tt,badge('TT'));
export const passatInterior=(parent,spec,emblem,medal)=>interior(parent,spec,looks.passat,null,emblem,medal);
function interior(parent,spec,look,word,emblem,medal){
 const {dash,materials,connectMirrors}=cabinFrame(parent,{finishStyle,centreMirror:true});
 for(const [name,value] of Object.entries(finishStyle.polish))materials[name].userData.polish=value;
 const silver=brushed(look.metal);
 dashboard(dash,materials,silver,look.round);upholstery(dash,materials);trimmings(dash,silver,look);
 const shift=transmission(dash,materials,silver,word,look);
 const cluster=instruments(dash.group,materials,spec,look),stackUnit=centreStack(dash.group,materials,silver,look);
 const wheel=steering(dash.group,materials,word,look,emblem,medal);
 const group=dash.finish();group.name=look.name;
 return {group,wheel,monitor:stackUnit.monitor,needles:cluster.needles,connectMirrors,eye:new T.Vector3(driver,1.15,.526),tilt:.193,
  instruments(dt,car,sky,radar){shift(car);cluster.update(car,sky.night);stackUnit.update(dt,car,sky,radar)}};
}
