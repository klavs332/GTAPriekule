// The long T5 uses the front of the Doka up to the sliding door, without its 30 cm extension.
// All distances here are in metres. The roof lights are drawn separately in police-lights.js.
export const vanBar={x:.49,y:2.037,z:-.57,size:[.36,.06,.27],rear:{x:.583,y:1.975,z:2.24,size:[.245,.052,.13]}};

export function*vanBody({box,ball,tube,grid,beam,curve}){
 const {sin,cos,PI,sqrt,max}=Math;
 // Measured across the cut of the cab. The end of the roof rolls into the door pillars.
 const width=curve([[.28,.915],[.43,.924],[.53,.912],[.75,.927],[.94,.92],[1.02,.903],[1.06,.888],[1.25,.853],[1.73,.775],[1.83,.763]]);
 const crown=curve([[0,1.952],[.54,1.947],[.67,1.922],[.733,1.888],[.753,1.856],[.763,1.83]]);
 const back=y=>2.562-.105*max(0,y-1.08)**2;
 const axle=1.675,r=.399,hub=.337;
 box('black',[0,.335,1.02],[1.36,.14,2.95]);
 box('liner',[0,1.04,1.34],[1.45,1.37,.04]);
 box('dark',[0,.33,1.675],[1.61,.11,.14]);
 tube('disc',[[-.55,.24,2.32],[-.55,.24,2.61]],.036,10);
 for(const s of [-1,1]){
  const side=(y,z,d=0)=>[s*(width(y)+d),y,z];
  // Use the same semicircle for the cut-out, folded lip and dark liner.
  const arch=t=>axle-r*cos(t*PI),low=t=>hub+r*sin(t*PI);
  const panel=(n,Z,Y)=>grid('paint',n,20,(u,v)=>{
   const y=Y(u)+(.8-Y(u))*v;
   return side(y,Z(u,y));
  });
  const start=.294;
  panel(4,u=>start+(axle-r-start)*u,()=>.286);
  panel(48,arch,low);
  panel(4,(u,y)=>axle+r+(back(y)-.14-axle-r)*u,()=>.286);
  grid('paint',4,64,(u,v)=>{
   const y=.8+1.03*v;
   return side(y,start+(back(y)-.14-start)*u);
  });
  grid('paint',48,4,(u,v)=>{
   const a=PI*u,d=r+.046*v;
   return side(hub+d*sin(a),axle-d*cos(a),.015*(1-v)+.002);
  });
  grid('black',48,1,(u,v)=>side(low(u),arch(u),.015-.285*v));
  for(const z of [axle-r,axle+r])box('black',[s*.81,.304,z],[.26,.072,.016]);
  // Rounded corners and roof, then two back doors with their own seals.
  grid('paint',28,64,(u,v)=>{
   const a=u*PI/2,y=.286+1.544*v;
   return [s*(width(y)-.14*(1-cos(a))),y,back(y)-.14*(1-sin(a))];
  });
  grid('paint',48,6,(u,v)=>{
   const x=.763*(1-(1-u)**2),y=crown(x),inset=.14-sqrt(max(0,.14**2-max(0,x-.623)**2));
   return [s*x,y,start+(back(1.83)-inset-start)*v];
  });
  grid('paint',48,3,(u,v)=>{
   const x=.763*(1-(1-u)**2),inset=.14-sqrt(max(0,.14**2-max(0,x-.623)**2));
   return [s*x,1.83+(crown(x)-1.83)*v,back(1.83)-inset];
  });
  grid('paint',4,64,(u,v)=>{
   const y=.32+1.51*v;return [s*(width(y)-.14)*u,y,back(y)];
  });
  const seam=Array.from({length:25},(_,i)=>{const y=.52+1.3*i/24;return [s*(width(y)-.16),y,back(y)+.002]});
  tube('seam',seam,.006);
  for(const y of [.68,1.53])box('bumper',[s*(width(y)-.139),y,back(y)],[.066,.062,.032]);
  // T5 lamp stacks wrap around each corner, with a clear band between red segments.
  for(const [mat,base,h] of [['seam',.71,.404],['redLens',.718,.388],['tail',.735,.081],['facet',.831,.066],['tail',.916,.164]]){
   const depth=mat==='seam'?0:mat==='redLens'?.006:.012;
   grid(mat,32,4,(u,v)=>{
    const a=PI*.5*u,y=base+v*h,w=.14+depth;
    return [s*(width(y)-.14+w*cos(a)),y,back(y)-.14+w*sin(a)];
   });
  }
  grid('bumper',32,4,(u,v)=>{
   const a=PI*.5*u,y=.265+.26*v,d=.196+.018*sin(PI*v);
   return [s*(.74+d*cos(a)),y,2.437+d*sin(a)];
  });
  box('red',[s*.608,.365,2.648],[.228,.03,.012]);
  // Sliding door runner, rubber side protection and pressed recess of the closed rear panel.
  tube('dark',[side(1.144,.45,.006),side(1.144,1.64,.006)],.012);
  tube('seam',[side(1.112,.44),side(1.112,2.25),side(1.158,2.30),side(1.77,2.26),side(1.815,2.212),side(1.815,.45)],.004);
  for(const [z,len] of [[-1.04,.91],[-.065,.94],[.824,.805],[2.284,.36]]){
   box('bumper',[s*.924,.484,z],[.023,.074,len]);
  }
  const {x,y,z,size}=vanBar;
  box('black',[s*.57,y-.068,z],[.084,.093,.13]);
  box(s<0?'#ab121f':'#0944bf',[s*x,y,z],size);
  const rear=vanBar.rear;
  box(s<0?'#ab121f':'#0944bf',[s*rear.x,rear.y,rear.z],rear.size);
  box('black',[s*rear.x,rear.y-.032,rear.z],[.26,.032,.14]);
  yield;
 }
 grid('bumper',4,4,(u,v)=>[(u-.5)*1.48,.265+.26*v,2.633+.018*sin(PI*v)]);
 box('bumper',[0,.39,2.516],[1.5,.267,.218]);
 box('dark',[0,.53,2.588],[1.46,.025,.113]);
 box('black',[0,.882,2.57],[.552,.14,.037]);
 box('black',[0,.972,2.574],[.56,.043,.045]);
 box('tail',[0,1.848,back(1.83)],[.46,.037,.023]);
 tube('seam',Array.from({length:32},(_,i)=>{const y=.52+1.365*i/31;return [0,y,back(Math.min(y,1.83))+.004]}),.006);
 ball('chrome',[0,1.082,2.572],[.078,.078,.018]);
 ball('black',[0,1.082,2.583],[.067,.067,.013]);
 for(const s of [-1,1]){
  const mark=(x,y)=>[s*x,1.082+y,2.597];
  tube('chrome',[mark(.033,.058),mark(0,.006)],.007);
  tube('chrome',[mark(.062,.021),mark(.03,-.053),mark(0,-.008)],.007);
 }
 const {x,y,z,size:[w,h,d]}=vanBar;
 box('black',[0,y-.037,z],[2*x+w,.017,d]);
 box('silver',[0,y,z],[2*x-w,h,d*.98]);
 box('black',[0,y+.035,z],[2*x+w,.011,d]);
 beam('black',[.26,1.95,.09],[.26,2.224,.242],.012,.012);
}

// Both flanks, bonnet and back doors share a single sheet. Project onto the real
// paint so lettering follows the creases and stays readable from either side.
export function*policeFilm(T,mesh){
 if(typeof document==='undefined')return;
 const canvas=document.createElement('canvas');
 canvas.width=2048;canvas.height=1024;
 const c=canvas.getContext('2d'),blue='#1345a0',lime='#c6dc0a',grey='#b4bbc3';
 c.fillStyle='#fff';c.fillRect(0,0,2048,1024);
 const poly=(colour,...points)=>{
  c.beginPath();for(const [x,y] of points)c.lineTo(x,y);
  c.closePath();c.fillStyle=colour;c.fill();
 };
 function text(word,x,y,w,h,colour=blue){
  c.save();c.translate(x,y);c.scale(w/1000,h/73);c.fillStyle=colour;
  c.font='900 100px Arial, sans-serif';c.textAlign='center';c.textBaseline='middle';
  c.scale(1000/c.measureText(word).width,1);c.fillText(word,0,0);c.restore();
 }
 for(const s of [-1,1]){
  c.setTransform(260,0,0,260,710,s<0?512:1024);
  c.save();c.scale(-s,-1);
  for(const [x,colour] of [[.85,lime],[1.15,blue],[1.45,grey]]){
   poly(colour,[x-.31,1.79],[x-.03,1.79],[x+.42,1.098],[x-.028,.32],[x-.31,.32],[x+.135,1.098]);
  }
  poly(lime,[-1.95,1.22],[-1.69,1.22],[-1.52,.79],[-1.78,.79]);
  poly(blue,[-1.34,1.235],[-1.1,1.235],[-1.05,1.05],[-1.29,1.05]);
  poly(blue,[-1.12,.452],[-.88,.452],[-.83,.286],[-1.07,.286]);
  poly(blue,[2.205,1.223],[2.61,1.223],[2.61,.87],[2.395,.87]);
  c.restore();
  text('POLICIJA',s*.355,-.806,1.73,.247);
  text('MŪSU DARBS – JŪSU DROŠĪBA!',s*.355,-.593,1.49,.061);
  const phone=-s*1.93;
  text('110',phone+.098,-1.494,.357,.159);
  c.save();c.translate(phone-.182,-1.5);
  c.lineWidth=.014;c.strokeStyle='#c9262b';c.beginPath();c.arc(0,0,.087,1.98,6.52);c.stroke();
  poly('#172235',[-.049,.037],[.035,-.047],[.061,-.024],[.043,.005],[.025,-.002],[0,.024],[.009,.041],[-.024,.061]);
  c.restore();
 }
 c.setTransform(295,0,0,250,1740,512);
 text('POLICIJA',0,-1.49,1.086,.16);
 for(const s of [-1,1]){
  poly(grey,[s*.04,-1.219],[s*.202,-1.219],[s*.636,-.56],[s*.46,-.56]);
  poly(blue,[s*.645,-1.223],[s*.93,-1.223],[s*.93,-.9],[s*.785,-.9]);
  poly(lime,[s*.297,-1.92],[s*.472,-1.92],[s*.451,-1.82],[s*.276,-1.82]);
 }
 c.setTransform(300,0,0,-480,1740,-260);
 text('POLICIJA',0,-2.154,.95,-.196);
 for(const s of [-1,1])poly(lime,[s*.405,-1.76],[s*.632,-1.76],[s*.825,-2.37],[s*.628,-2.37]);
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
 mesh.material.map=texture;
 yield;
 // Give each triangle a single projection. No triangle can interpolate
 // from a door to the bonnet across the other designs on the sheet.
 const g=mesh.geometry.toNonIndexed(),p=g.attributes.position,uv=new T.BufferAttribute(new Float32Array(p.count*2),2);
 for(let i=0;i<p.count;i+=3){
  const x=(p.getX(i)+p.getX(i+1)+p.getX(i+2))/3,z=(p.getZ(i)+p.getZ(i+1)+p.getZ(i+2))/3;
  const rear=z>2.42&&Math.abs(x)<.87,hood=z< -1.74&&Math.abs(x)<.81&&p.getY(i)>.99;
  for(let j=i;j<i+3;j++){
   const X=p.getX(j),Y=p.getY(j),Z=p.getZ(j);
   if(rear)uv.setXY(j,(1740+295*X)/2048,.5+250*Y/1024);
   else if(hood)uv.setXY(j,(1740-300*X)/2048,1+(260+480*Z)/1024);
   else uv.setXY(j,(710+(x<0?260:-260)*Z)/2048,(x<0?.5:0)+260*Y/1024);
  }
  if(i%3000===2997)yield;
 }
 g.setAttribute('uv',uv);mesh.geometry.dispose();mesh.geometry=g;
}
