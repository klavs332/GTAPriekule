// Quiet liveries of the bosses, a different one for each. A livery is one small picture in metres, laid over the
// paint from the side and from above, so it fits any body and keeps its gloss, seams and scratches. Both flanks are alike,
// mirrored, so there is no lettering. The boss of the Līgo track has a car of his own, painted in audi80.js.
import * as T from 'three';
import {harlequins} from './paints.js';
import {panels,doors} from './harlequin.js';
import {pick} from './device.js';

// The picture: the flank (z from the nose at the left, height) above the view from above (z, x).
const LONG=5.12,SIDE=1.7,TOP=2.1,GAP=.04,TALL=SIDE+GAP+TOP;
const pi=Math.PI,clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),ease=(v,a,b)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)};
const dice=seed=>()=>{seed=seed*16807%2147483647;return (seed-1)/2147483646};

/** Smooth line through points. */
function path(g,p){
 g.beginPath();g.moveTo(...p[0]);
 for(let i=1;i<p.length;i++){
  const [a,b,c,d]=[p[i-2]||p[i-1],p[i-1],p[i],p[i+1]||p[i]];
  g.bezierCurveTo(b[0]+(c[0]-a[0])/6,b[1]+(c[1]-a[1])/6,c[0]-(d[0]-b[0])/6,c[1]-(d[1]-b[1])/6,c[0],c[1]);
 }
}
const stroke=(g,p,colour,width)=>{path(g,p);g.strokeStyle=colour;g.lineWidth=width;g.stroke()};
const straight=(g,p,colour,width)=>{g.beginPath();p.forEach(q=>g.lineTo(...q));g.strokeStyle=colour;g.lineWidth=width;g.stroke()};
const fill=(g,p,colour)=>{g.beginPath();p.forEach(q=>g.lineTo(...q));g.closePath();g.fillStyle=colour;g.fill()};
const disc=(g,x,y,r,colour)=>{g.beginPath();g.arc(x,y,r,0,2*pi);g.fillStyle=colour;g.fill()};
/** Draws at a place of its own, turned and scaled. */
const put=(g,x,y,turn,size,draw)=>{g.save();g.translate(x,y);g.rotate(turn);g.scale(size,size);draw(g);g.restore()};
const leaf=(g,colour,vein)=>{
 g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(.45,.42,1,0);g.quadraticCurveTo(.45,-.42,0,0);g.fillStyle=colour;g.fill();
 if(vein)straight(g,[[.08,0],[.82,0]],vein,.035);
};

function blossom(g,pale,deep){
 for(let i=0;i<5;i++)put(g,0,0,i*2*pi/5,1,g=>{
  g.beginPath();g.moveTo(0,0);g.bezierCurveTo(.30,.52,.72,.56,.97,.17);g.lineTo(.86,0);g.lineTo(.97,-.17);g.bezierCurveTo(.72,-.56,.30,-.52,0,0);
  const shade=g.createRadialGradient(0,0,.05,0,0,1);shade.addColorStop(0,deep);shade.addColorStop(.55,pale);g.fillStyle=shade;g.fill();
  g.strokeStyle=deep;g.lineWidth=.03;g.stroke();
 });
 for(let i=0;i<9;i++){const a=i*2*pi/9+.2,r=.27+.09*(i%2);straight(g,[[0,0],[r*Math.cos(a),r*Math.sin(a)]],'#8c2f3d',.028);disc(g,r*Math.cos(a),r*Math.sin(a),.045,'#d8a24a')}
}
function rose(g,[outer,middle,inner,line]){
 for(let i=0;i<5;i++){const a=i*2*pi/5+.3;disc(g,.45*Math.cos(a),.45*Math.sin(a),.53,line);disc(g,.45*Math.cos(a),.45*Math.sin(a),.50,outer)}
 for(let i=0;i<4;i++){const a=i*pi/2;disc(g,.24*Math.cos(a),.24*Math.sin(a),.43,line);disc(g,.24*Math.cos(a),.24*Math.sin(a),.40,middle)}
 disc(g,0,0,.36,inner);
 g.beginPath();for(let i=0;i<=40;i++){const a=i*.31,r=.035+.0078*i;g.lineTo(r*Math.cos(a),r*Math.sin(a))}g.strokeStyle=line;g.lineWidth=.05;g.stroke();
}
/** Contour lines of a surface f(u,v) at every whole number, by marching squares. */
function contours(g,f,[u0,u1],[v0,v1],step,draw){
 const n=Math.ceil((u1-u0)/step),m=Math.ceil((v1-v0)/step),h=[];
 for(let j=0;j<=m;j++)for(let i=0;i<=n;i++)h.push(f(u0+i*step,v0+j*step));
 const lines=new Map();
 for(let j=0;j<m;j++)for(let i=0;i<n;i++){
  const k=j*(n+1)+i,c=[h[k],h[k+1],h[k+n+2],h[k+n+1]],at=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]];
  for(let level=Math.ceil(Math.min(...c));level<=Math.max(...c);level++){
   const hits=[];
   for(let e=0;e<4;e++){const a=c[e],b=c[(e+1)%4];if(a<level!==b<level){const t=(level-a)/(b-a),p=at[e],q=at[(e+1)%4];hits.push([u0+(p[0]+(q[0]-p[0])*t)*step,v0+(p[1]+(q[1]-p[1])*t)*step])}}
   if(!lines.has(level))lines.set(level,[]);
   for(let e=0;e+1<hits.length;e+=2)lines.get(level).push([hits[e],hits[e+1]]);
  }
 }
 for(const [level,list] of lines){g.beginPath();for(const [a,b] of list){g.moveTo(...a);g.lineTo(...b)}draw(level);g.stroke()}
}

// Each livery: side(g) in [z, height], nose at the left, and top(g) in [z, x].
const twins=(bar,thread)=>({
 side(g){
  // Slanting bars that thin out towards the nose, on a thread along the foot of the doors.
  const lean=.36,slab=(z,w)=>fill(g,[[z,.1],[z+w,.1],[z+w+lean,1.6],[z+lean,1.6]],bar);
  slab(.62,.34);slab(.46,.10);slab(.36,.05);slab(.29,.022);
  straight(g,[[-.93,.335],[.32,.335]],thread,.012);
 },
 top(g){fill(g,[[-1.95,.14],[-1.95,.40],[1.7,.40],[1.7,.14]],bar);fill(g,[[-1.95,.07],[-1.95,.10],[1.7,.10],[1.7,.07]],thread)}
});
const tally=(marks,colour)=>g=>{for(let i=0;i<marks;i++)fill(g,[[-.58+i*.12,.50],[-.52+i*.12,.50],[-.46+i*.12,.75],[-.52+i*.12,.75]],colour)};
const grey=twins('#17191c','#c98a3a'),black=twins('#828b91','#c98a3a');

export const liveries={
 // Mārtiņš: the stripes of his youth, straight from a brochure of the seventies.
 arvids:{
  side(g){
   ['#efe2c0','#d9a441','#a9502b'].forEach((c,i)=>{
    const d=i*.052;
    stroke(g,[[-2.3,.745-d],[-1.2,.765-d],[-.2,.775-d],[.45,.785-d],[.82+d*.35,.86-d*.75],[1.08+d*.8,1.06-d*.45],[1.27+d,1.42]],c,.040);
   });
  },
  top(){}
 },
 // Velta: a climbing rose as on her cakes, growing from the sill over the rear wing.
 velta:{
  side(g){
   const roll=dice(77),vine='#cfc3a4',green='#8a9a78',vein='#66775a',tones=['#d9b0a6','#c98f88','#b06f6c','#7d4646'];
   const stem=[[-.92,.44],[-.5,.52],[-.1,.66],[.32,.70],[.72,.86],[1.15,1.02],[1.62,1.00],[2.05,.88]];
   stroke(g,stem,vine,.013);stroke(g,[[-.1,.66],[.12,.80],[.02,.92],[-.12,.90]],vine,.009);stroke(g,[[.32,.70],[.56,.62],[.70,.50],[.62,.42]],vine,.009);stroke(g,[[1.62,1.0],[1.86,.86],[1.88,.74],[1.98,.68]],vine,.009);
   for(let i=0;i<30;i++){
    const t=i/29*(stem.length-1.001),k=Math.floor(t),f=t-k,a=stem[k],b=stem[k+1],up=i%2?1:-1;
    put(g,a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,Math.atan2(b[1]-a[1],b[0]-a[0])+up*(.75+.4*roll()),.085+.045*roll(),g=>leaf(g,green,vein));
   }
   for(const [z,y,s] of [[-.46,.53,.055],[.02,.70,.085],[.42,.74,.115],[.74,.88,.075],[1.72,.98,.105],[-.12,.90,.042],[.62,.42,.045],[1.98,.68,.05]])put(g,z,y,z*2,s,g=>rose(g,tones));
  },
  top(g){
   stroke(g,[[-2.1,-.66],[-1.75,-.62],[-1.4,-.44],[-1.05,-.40]],'#cfc3a4',.012);
   for(const [z,x,a] of [[-1.9,-.64,.9],[-1.62,-.56,-.7],[-1.42,-.45,1.1],[-1.2,-.41,-.9],[-1.62,-.56,1.4]])put(g,z,x,a,.11,g=>leaf(g,'#8a9a78','#66775a'));
   put(g,-1.72,-.61,0,.085,g=>rose(g,['#d9b0a6','#c98f88','#b06f6c','#7d4646']));put(g,-1.34,-.43,1,.06,g=>rose(g,['#d9b0a6','#c98f88','#b06f6c','#7d4646']));
  }
 },
 // Eduards: his potato fields in the morning mist, spruces behind them.
 eduards:{
  side(g){
   const hill=(base,a,b,c,colour)=>{const p=[[-2.6,0]];for(let z=-2.6;z<=2.6;z+=.04)p.push([z,ridge(z,base,a,b,c)]);p.push([2.6,0]);fill(g,p,colour)};
   const ridge=(z,base,a,b,c)=>base+.075*ease(z,-1.2,1.6)+a*Math.sin(z*b+c)+a*.4*Math.sin(z*b*2.3+c*2);
   disc(g,-.42,.70,.075,'#d9d4c2');
   hill(.63,.045,1.9,.6,'#536a70');
   const roll=dice(5);
   for(let z=-2.3;z<2.5;z+=.045+.05*roll()){
    if(Math.abs(z+.42)<.15)continue;
    const y=ridge(z,.52,.04,1.5,2.4),h=.07+.10*roll()*(.5+.5*Math.sin(z*3.1)**2);
    for(let k=0;k<3;k++)fill(g,[[z-h*(.24-.06*k),y-.03+h*.28*k],[z+h*(.24-.06*k),y-.03+h*.28*k],[z,y+h*(.55+.24*k)]],'#33494b');
   }
   hill(.52,.04,1.5,2.4,'#33494b');hill(.385,.03,1.2,.2,'#22312f');
   for(let i=0;i<34;i++){const z=-2.5+i*.15;stroke(g,[[z,.14],[z+.06,.25],[z*.965+.05,ridge(z,.375,.03,1.2,.2)]],'#5d6c5490',.008)}
  },
  top(){}
 },
 // Anda: her cherry in bloom.
 anda:{
  side(g){
   const roll=dice(21),bark='#a8806a';
   const twig=(p,w)=>{for(let k=0;k<4;k++)stroke(g,p.slice(0,p.length-Math.round(k*p.length/5)),bark,w*(.45+.2*k))};
   twig([[2.3,.52],[2.0,.68],[1.66,.80],[1.3,.83],[.92,.77],[.55,.735],[.2,.765],[-.18,.73],[-.5,.755]],.026);
   twig([[1.3,.83],[1.1,.74],[.86,.63],[.62,.585]],.013);twig([[.55,.735],[.34,.65],[.1,.625]],.012);twig([[1.9,.72],[1.84,.86],[1.72,.94]],.012);
   for(const [z,y,s] of [[1.95,.72,.082],[1.83,.78,.05],[1.72,.93,.048],[1.40,.85,.085],[1.27,.79,.055],[.90,.775,.05],[.64,.59,.058],[.52,.745,.082],[.41,.70,.05],[.10,.625,.048],[-.02,.755,.06]])put(g,z,y,z*7,s,g=>blossom(g,'#f3dfe0','#dc9fa9'));
   for(const [z,y] of [[-.42,.75],[-.51,.755],[-.30,.74],[1.10,.74],[.86,.63],[.25,.63],[.72,.75]]){disc(g,z,y,.020,'#e6b8bf');disc(g,z-.004,y+.004,.012,'#f3dfe0')}
   for(let i=0;i<17;i++)put(g,-1.95+1.5*roll(),.50+.27*roll(),6*roll(),.026+.014*roll(),g=>leaf(g,'#efd3d6'));
  },
  top(g){
   const roll=dice(9);
   stroke(g,[[-.9,.74],[-1.15,.60],[-1.42,.55],[-1.66,.42]],'#a8806a',.014);stroke(g,[[-1.15,.60],[-1.28,.46],[-1.36,.36]],'#a8806a',.010);
   for(const [z,x,s] of [[-1.08,.64,.075],[-1.40,.55,.085],[-1.64,.43,.055],[-1.36,.36,.05]])put(g,z,x,z*5,s,g=>blossom(g,'#f3dfe0','#dc9fa9'));
   for(let i=0;i<9;i++)put(g,-1.95+.8*roll(),-.45+.8*roll(),6*roll(),.03,g=>leaf(g,'#efd3d6'));
  }
 },
 // Ēriks and Tomass: one drawing in swapped colours, a single tally mark and two.
 eriks:{side(g){grey.side(g);tally(1,'#17191c')(g)},top:grey.top},
 tomass:{side(g){black.side(g);tally(2,'#828b91')(g)},top:black.top},
 // Gatis: the copper tracks of a control unit, with the chip itself on the bonnet.
 gatis:{
  side(g){
   const copper='#a86f45',via=(z,y,r=.014)=>{disc(g,z,y,r,copper);disc(g,z,y,r*.45,'#0b0c0e')};
   for(let i=0;i<9;i++){
    const y=.40+.042*i,up=.10,z1=.55-.042*i,z2=-.10-.11*((i*5)%7),drop=i%3===1?.06:0,z3=z2-.18-.10*((i*3)%5);
    straight(g,[[.90,y],[z1,y],[z1-up,y+up],[z2,y+up],[z2-drop,y+up-drop],[z3,y+up-drop]],copper,.0095);
    via(z3,y+up-drop);
   }
   for(let i=0;i<5;i++){const y=.745+.036*i,z=2.0-.07*i;straight(g,[[.90,y],[1.62-.03*i,y],[1.62-.03*i+.05,y-.05],[z,y-.05]],copper,.0095);via(z,y-.05)}
   for(let i=0;i<4;i++){const y=.71+.036*i,z=-1.72+.09*i;straight(g,[[-.98,y+.06],[-1.25,y+.06],[-1.31,y],[z,y]],copper,.0095);via(z,y)}
  },
  top(g){
   const copper='#a86f45';
   for(let i=0;i<8;i++){
    const x=-.1225+.035*i,far=(i-3.5)*.115,bend=Math.abs(far-x);
    for(const s of [-1,1]){const z=-1.38+s*.17,end=s<0?-1.80:-.95,turn=z+s*(.03+.012*Math.abs(3.5-i));straight(g,[[z,x],[turn,x],[turn+s*Math.min(bend,.2),x+Math.sign(far-x)*Math.min(bend,.2)],[end,x+Math.sign(far-x)*Math.min(bend,.2)]],copper,.009);disc(g,end,x+Math.sign(far-x)*Math.min(bend,.2),.013,copper)}
   }
   g.fillStyle='#23262a';g.strokeStyle=copper;g.lineWidth=.009;g.beginPath();g.roundRect(-1.55,-.17,.34,.34,.02);g.fill();g.stroke();
   g.lineWidth=.005;g.strokeRect(-1.51,-.13,.26,.26);disc(g,-1.49,-.11,.010,copper);
  }
 },
 // Klāvs: a height map of the bends he knows by heart.
 klavs:(()=>{
  const land=(x,y,z)=>4.2*Math.sin(z*1.25+.8+x*.9)+2.4*Math.cos(z*2.3-x*2.6+y*3.4)+3.4*y*Math.sin(z*1.1+1.9)+1.5*Math.sin(z*4.1+y*4.7+x*3.1);
  const lines=(g,f,v)=>{
   const fade=g.createLinearGradient(-1.9,0,.7,0);fade.addColorStop(0,'#d8b98c00');fade.addColorStop(.35,'#d8b98c55');fade.addColorStop(1,'#d8b98cd0');
   g.strokeStyle=fade;contours(g,f,[-2.5,2.5],v,.0125,level=>g.lineWidth=level%5===0?.0125:.0058);
  };
  return {side:g=>lines(g,(z,y)=>land(.85,y,z),[.1,1.6]),top:g=>lines(g,(z,x)=>land(Math.abs(x),.95,z),[-1,1])};
 })(),
 // Barons: a gold coach line, a small crown and a Latvian weave, black on black.
 barons:{
  side(g){
   const line=[[-2.5,.70],[-1.8,.775],[-1,.835],[0,.880],[1,.915],[1.8,.925],[2.5,.915]],gold='#b8975a';
   path(g,line);g.lineTo(2.6,0);g.lineTo(-2.6,0);g.closePath();g.fillStyle='#08090b';g.fill();
   g.save();g.clip();
   const s=.0165,sign=['0001000','0011100','0110110','1101011','0110110','0011100','0001000'];
   for(let c=0;c<36;c++)for(let r=0;r<7;r++){
    const z=-1.7+c*8*s+(r%2)*4*s,y=.20+r*7*s,show=ease(z,-1.3,1.4)*.62;if(show<.01)continue;
    g.fillStyle='rgba(134,120,92,'+show.toFixed(3)+')';
    sign.forEach((row,j)=>{for(let i=0;i<7;i++)if(row[i]==='1')g.fillRect(z+i*s,y+j*s,s*.86,s*.86)});
   }
   g.restore();
   stroke(g,line,gold,.0095);stroke(g,line.map(([z,y])=>[z,y-.024]),gold,.0045);
   put(g,-1.0,.665,0,.062,g=>{
    fill(g,[[-1,-.55],[1,-.55],[1.18,.55],[.56,.02],[0,.85],[-.56,.02],[-1.18,.55]],gold);
    fill(g,[[-1,-.85],[1,-.85],[1,-.68],[-1,-.68]],gold);for(const [x,y] of [[-1.18,.66],[0,.98],[1.18,.66]])disc(g,x,y,.15,gold);
   });
  },
  top(g){for(const s of [-1,1]){stroke(g,[[-2.3,s*.20],[-1.6,s*.30],[-.8,s*.44]],'#b8975a',.009);stroke(g,[[-2.3,s*.175],[-1.6,s*.275],[-.8,s*.415]],'#b8975a',.0045)}}
 },
 // Ralfs: the railway of Vaiņode, along the sill and up over the rear wing.
 ralfs:{
  side(g){
   const way=z=>.34+.52*ease(z,.35,1.9),pale='#c3ccd2',rail=d=>Array.from({length:52},(_,i)=>{const z=-1.0+i*.07;return [z,way(z)+d]});
   for(let i=0;i<40;i++){const z=-.96+i*.088,y=way(z),lean=(way(z+.02)-way(z-.02))/.04,n=Math.hypot(1,lean),show=.35+.65*ease(z,-1,1.2);g.globalAlpha=show;straight(g,[[z+lean/n*.085,y-.085/n],[z-lean/n*.085,y+.085/n]],'#c87a3c',.026)}
   g.globalAlpha=1;stroke(g,rail(-.05),pale,.013);stroke(g,rail(.05),pale,.013);
  },
  top(g){for(const s of [-1,1])straight(g,[[-2.1,s*.05],[-.75,s*.05]],'#c3ccd2',.013);for(let i=0;i<15;i++)straight(g,[[-2.05+i*.09,-.085],[-2.05+i*.09,.085]],'#c87a3c',.024)}
 },
 // Skaidrīte: the band of a mitten she has knitted herself.
 skaidrite:{
  side(g){
   const s=.0175,cream='#e6dcc3',moss='#8d9a6a',star=['100010001','010111010','001101100','011010110','110101011','011010110','001101100','010111010','100010001'],edge=['1000','0100','0010','0001'];
   const knit=(rows,z,y,colour)=>{g.fillStyle=colour;rows.forEach((row,j)=>[...row].forEach((c,i)=>{if(c==='1')g.fillRect(z+i*s,y+j*s,s*.84,s*.84)}))};
   for(let z=-2.5;z<2.5;z+=12*s){knit(star,z,.50,cream);knit(['010','111','010'],z+9*s,.50+3*s,moss)}
   for(let z=-2.5;z<2.5;z+=4*s){knit(edge,z,.50-6*s,moss);knit([...edge].reverse(),z,.50+11*s,moss)}
  },
  top(){}
 },
 // Komandieris: the runway of the old airfield, and an aeroplane that has just left it.
 komandieris:{
  side(g){
   const white='#d8d6c6';
   for(let i=0;i<6;i++)fill(g,[[-.95,.50+i*.075],[-.55,.50+i*.075],[-.55,.54+i*.075],[-.95,.54+i*.075]],white);
   for(let i=0;i<5;i++)fill(g,[[-.35+i*.36,.69],[-.13+i*.36,.69],[-.13+i*.36,.715],[-.35+i*.36,.715]],white);
   straight(g,[[-.95,.45],[1.6,.45]],white,.010);straight(g,[[-.95,.965],[1.6,.965]],white,.010);
   put(g,1.78,1.12,-.35,.17,g=>{fill(g,[[-1,0],[-.75,.13],[.8,.10],[1,.42],[1.12,.42],[1.05,0],[.8,-.10],[-.75,-.13]],white);fill(g,[[-.25,.05],[.30,-.62],[.52,-.62],[.28,.05]],white)});
  },
  top(g){for(let i=0;i<6;i++)fill(g,[[-1.95,-.41+i*.15],[-1.5,-.41+i*.15],[-1.5,-.34+i*.15],[-1.95,-.34+i*.15]],'#d8d6c6')}
 }
};

function picture(id,base){
 const canvas=document.createElement('canvas'),w=canvas.width=pick(768,1024,2048),k=w/LONG,h=canvas.height=Math.round(TALL*k),g=canvas.getContext('2d'),{side,top}=liveries[id];
 g.fillStyle=base;g.fillRect(0,0,w,h);g.lineCap=g.lineJoin='round';
 const area=(from,tall,zero,flip,draw)=>{g.save();g.beginPath();g.rect(0,from*k,w,tall*k);g.clip();g.setTransform(k,0,0,flip*k,w/2,zero*k);draw(g);g.restore()};
 area(0,SIDE,SIDE,-1,side);area(SIDE+GAP,TOP,SIDE+GAP+TOP/2,1,top);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=pick(2,4,8);return map;
}

// Panels drawn in one picture with their windows and trim tell paint by its gloss, as in rust.js.
const skin='smoothstep(.40,.47,trim.r)*(1.-smoothstep(.51,.53,trim.r))*(1.-step(.02,trim.g+trim.b))';
function lay(m,design,base,art){
 const before=m.onBeforeCompile,key=m.customProgramCacheKey();
 m.userData.dressed=true; // plain-car.js leaves it as it is
 m.customProgramCacheKey=()=>key+design.key+(art?'-art':'');
 m.onBeforeCompile=(shader,renderer)=>{
  before.call(m,shader,renderer);
  Object.assign(shader.uniforms,design.uniforms,{liveryBase:{value:base}});
  shader.vertexShader='varying vec3 liveryAt,liveryUp;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n liveryAt=position;liveryUp=normal;');
  shader.fragmentShader=design.declare+'uniform vec3 liveryBase;varying vec3 liveryAt,liveryUp;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   {
${design.draw}
    // What the panel has of its own, drawn seams and shades, stays on top.
    const vec3 grey=vec3(.3,.59,.11);
    drawn*=clamp(dot(diffuseColor.rgb,grey)/max(.0005,dot(liveryBase,grey)),0.,1.25);
    diffuseColor.rgb=mix(diffuseColor.rgb,drawn,${art?skin:'1.'});
   }`);
 };
}
/** Dresses a finished car in the livery `id`, over the paint it has. `base` is that paint, a THREE.Color. Returns a function that frees the picture. */
export function dress(group,id,base,kind,ends){
 const mix=harlequins.find(p=>p.id===id);
 if(mix ? !doors[kind] : !liveries[id]||typeof document==='undefined')return ()=>{};
 const paint=base.clone(),map=mix?null:picture(id,'#'+paint.getHexString()),done=new Set();
 const design=mix?panels(kind,ends,mix.tones.map(c=>new T.Color(c))):illustration(map);
 group.traverse(o=>{for(const m of [].concat(o.material||[]))if(m.userData.body&&!done.has(m)){done.add(m);lay(m,design,paint,m.userData.body==='art')}});
 return ()=>map?.dispose();
}

function illustration(map){
 return {key:'-livery',uniforms:{livery:{value:map}},declare:'uniform sampler2D livery;',draw:`
    vec3 up=normalize(liveryUp);float z=liveryAt.z/${LONG.toFixed(3)}+.5;
    vec3 side=texture2D(livery,vec2(z,1.-(${SIDE.toFixed(3)}-liveryAt.y)/${TALL.toFixed(3)})).rgb;
    vec3 top=texture2D(livery,vec2(z,1.-(${(SIDE+GAP+TOP/2).toFixed(3)}+clamp(liveryAt.x,-1.02,1.02))/${TALL.toFixed(3)})).rgb;
    vec3 drawn=mix(top,side,smoothstep(.50,.62,abs(up.x)));`};
}
