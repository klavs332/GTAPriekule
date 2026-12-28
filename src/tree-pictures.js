// Pictures for the trees, drawn once while loading: sprays of leaves with the true shape of each species, and bark.
// They hold no colours. In the leaves red is the brightness, green the hue from
// deep green over yellowish to wood and blue how a leaf is tilted. In winter green is the hoar frost.
import * as T from 'three';
import {handOver} from './memory.js';
import {winter,festive} from './season.js';
import {part} from './device.js';
const {pick}=part('koki');
import {seeded} from './tree-shapes.js';
import photo from '../data/materials/miza.jpg';
import {once} from './once.js';

const TAU=Math.PI*2,{sin,cos,min,max}=Math,byte=v=>Math.round(255*min(1,max(0,v)));
// The right half of every leaf from its stalk to its tip, one unit long.
const outlines=[
 [[.0,.02],[.30,-.06],[.47,.14],[.48,.38],[.33,.64],[.14,.86],[0,1.06]], // linden: a heart
 [[0,0],[.26,-.04],[.24,.05],[.50,.06],[.32,.27],[.58,.40],[.51,.45],[.63,.65],[.28,.56],[.22,.46],[.18,.77],[.12,.73],[0,1.02]], // maple: five points
 [[0,0],[.09,.05],[.16,.16],[.09,.26],[.22,.29],[.26,.38],[.16,.47],[.31,.53],[.33,.63],[.21,.69],[.27,.77],[.22,.85],[.12,.87],[.08,.97],[0,1]], // oak
 [[.0,.0],[.12,.22],[.15,.48],[.10,.76],[0,1]], // ash: a narrow leaflet
 [[.0,.0],[.30,.18],[.38,.34],[.25,.60],[.10,.84],[0,1.02]], // birch
 null,null,
 [[.0,.0],[.24,.16],[.31,.44],[.24,.74],[0,1]] // apple
];
const WOOD=.98;

export const leafAtlas=once(()=>{
 const S=pick(192,256,384,512),c=document.createElement('canvas');c.width=S*8;c.height=S*2;
 const g=c.getContext('2d'),R=seeded(918273);
 const ink=(lum,hue,tilt=.5)=>`rgb(${byte(lum*.8)},${byte(hue)},${byte(tilt)})`;
 function line(x,y,X,Y,w,style){g.strokeStyle=style;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()}
 /** One leaf that grows from (x,y) towards `a` (0 is up), folded along its middle. `narrow` turns it from the eye. */
 function leaf(kind,x,y,a,size,narrow,lum,hue,turn){
  const half=outlines[kind],s=sin(a),k=cos(a),tilt=.5+turn+(R()-.5)*.36,fold=.10+.14*R();
  // Both halves meet at a bowed midrib. Vary the tilt as well as the
  // brightness, so turning towards the sun lights up different leaves.
  const curve=(tilt-.5)*.38,detail=size>18;
  // Sometimes the wind has rolled an edge up or turned the pale underside to the sky.
  const curl=detail&&Math.abs(turn)>.14?Math.sign(turn):0;
  if(tilt<.22){lum*=1.13;hue-=.09}
  const point=(u,v)=>{
   const width=u*curl>0?narrow*.68:narrow;
   const p=(u*width+curve*v*v)*size,q=(v+.10*u*turn)*size;
   return [x+p*k+q*s,y+p*s-q*k];
  };
  for(const side of [-1,1]){
   const light=lum*(1+side*fold*.61),lean=tilt+side*fold;
   if(detail){
    // On the larger leaves the petiole is shaded by its neighbours.
    // Encode the turn of the leaf toward the sky in the blue channel.
    const wash=g.createLinearGradient(x,y,...point(0,1));
    wash.addColorStop(0,ink(light*.64,hue-.05,lean-.10));
    wash.addColorStop(.64,ink(light*1.04,hue,lean));
    wash.addColorStop(1,ink(light*(side===curl?1.32:1.17),hue+.05,lean+.09));
    g.fillStyle=wash;
   }else g.fillStyle=ink(light,hue,lean);
   g.beginPath();
   g.moveTo(x,y);
   for(let i=1;i<half.length;i++){
    const [u,v]=half[i];
    if(kind===0&&i===1)g.bezierCurveTo(...point(side*.05,.01),...point(side*.12,-.12),...point(side*u,v));
    else if(kind===0&&i<=3)g.quadraticCurveTo(...point(side*.5,v-.17),...point(side*u,v));
    else if(kind===2&&u>half[i-1][0])g.quadraticCurveTo(...point(side*u,v-.09),...point(side*u,v));
    else g.lineTo(...point(side*u,v));
   }
   g.quadraticCurveTo(x+s*size*.5,y-k*size*.5,x,y);
   g.closePath();g.fill();
  }
  if(detail){
   g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(...point(-curve*.2,.45),...point(0,.96));
   if(size>24)for(const side of [-1,1])for(let i=0;i<3;i++){
    const v=.12+.19*i,r=half[2][0]*(kind===1?1.4:.8);
    g.moveTo(...point(0,v));g.quadraticCurveTo(...point(side*r*.33,v+.05),...point(side*r*(1-.23*i),v+.19));
   }
   g.lineWidth=size*.021;g.strokeStyle=ink(lum*1.33,hue+.07,tilt);g.stroke();
  }
 }
 // The exposed spray. Leaves grow on petioles along bowed twigs,
 // opposite on a maple and in alternating ranks on a lime or oak.
 // Paint the shaded branches first so gaps stay open between lit ones.
 function branch(kind,size){
  const paired=kind===1,len=S*size,parts=kind===4?14:11;
  const bow=S*(R()-.5)*.12,axis=t=>[S*.5+bow*sin(3.2*t),S*(.985-t*.88)];
  for(let i=0;i<10;i++)line(...axis(i/10),...axis((i+1)/10),S*(.010-.0008*i),ink(.47,WOOD));
  for(const front of [0,1])for(let i=0;i<parts;i++){
   const t=(i+.28+.43*R())/parts,side=(i+front)%2?1:-1;
   const sweep=side*(1.12-.72*t+.40*(R()-.5)),dist=S*(.49-.34*t)*(.78+.36*R());
   const steps=max(3,Math.round(dist/(len*(paired?.74:.46))));
   const light=(front?.97:.66)*(.82+.34*R()),hue=.36+.14*R(),roll=(R()-.5)*.42;
   let [x,y]=axis(t*.91);
   for(let j=1;j<=steps;j++){
    const f=j/steps,a=sweep*(1-.46*f)+.43*(R()-.5);
    const X=x+sin(a)*dist/steps,Y=y-cos(a)*dist/steps;
    if(Y<len*.92||Math.abs(X-S*.5)>S*.47-len*.38)break;
    line(x,y,X,Y,S*(.006-.003*f),ink(.42+.15*f,WOOD));x=X;y=Y;
    for(let k=0;k<(paired?2:1);k++){
     const angle=a+(j===steps&&!k?0:((j+k)%2?1:-1)*(.68+.62*R()));
     const l=len*(.76+.47*R())*(1-.18*f*f),petiole=l*(.13+.28*R());
     const u=X+sin(angle)*petiole,v=Y-cos(angle)*petiole;
     if(v-l<.018*S||Math.abs(u-.5*S)+l>.48*S)continue;
     line(X,Y,u,v,max(.9,l*.046),ink(.66,.53));
     leaf(kind,u,v,angle+(R()-.5)*.56,l,.62+.42*R(),light*(.67+.40*f+.31*R()),hue+(R()-.5)*.14+.09*f,roll);
    }
   }
  }
 }
 /**
  * Without leaves: a twig that forks and forks again, finer to its ends. In the snow hoar frost lies along its upper side.
  * How a species branches: twigs in pairs or by turns, the angle to the stem, how many, how crooked, how thick.
  */
 const habits=[[0,.80,9,.22,1],[1,.62,6,.08,1.1],[0,.95,8,.42,1.2],[1,.70,5,.10,1.35],[0,.58,10,.16,.72],null,null,[0,1.0,9,.34,1.2]];
 function bare(kind,x,y,a,long,w,depth){
  const [pair,angle,many,crooked,thick]=habits[kind],n=max(2,Math.round(many*(depth>1?1:depth?.62:0)))||2,steps=depth?n:3,bend=(R()-.5)*.35;
  let X=x,Y=y,b=a;
  for(let i=0;i<steps;i++){
   const t=i/steps,q=(i+1)/steps,l=long/steps*(.85+.3*R()),U=X+sin(b)*l,V=Y-cos(b)*l,wide=max(S*.0016,w*thick*(1-.72*t)),lum=.50+.13*R()+.05*(2-depth);
   line(X,Y,U,V,wide,ink(lum,winter?.10:WOOD));
   if(winter)line(X-wide*.3,Y-wide*.45,U-wide*.3,V-wide*.45,max(S*.0015,wide*.7),ink(.80+.2*R(),.95));
   X=U;Y=V;b+=bend/steps+(i%2?1:-1)*crooked*(.5+.7*R());
   if(depth&&q<.99)for(const e of pair?[-1,1]:[i%2?1:-1])if(R()<.92)bare(kind,X,Y,b+e*angle*(.75+.5*R()),long*(.20+.42*(1-q)**.8+.10*R())*(depth>1?1:.8),w*(.62-.2*t),depth-1);
  }
 }
 /** Places in a fan above the foot of the tile, none closer to another than `gap`: here the leaves stand together. */
 function bunches(gap,most){
  const list=[];
  for(let k=0;k<900&&list.length<most;k++){
   const y=.12+.71*R(),x=(R()-.5)*(.36+.51*sin((y-.10)*3.95));
   if(Math.abs(x)>.37||list.some(q=>Math.hypot(q.x-x,q.y-y)<gap*(.85+.3*R())))continue;
   list.push({x,y,light:.60+.62*R(),tone:(R()-.5)*.16,tilt:(R()-.5)*.44,deep:R()});
  }
  return list.sort((p,q)=>p.deep-q.deep);
 }
 const place=q=>[S*(.5+q.x),S*(.985-q.y)];
 /** A stem from the foot to the top with a twig to every bunch. */
 function twigs(list,w){
  const bow=(R()-.5)*.10,top=max(...list.map(q=>q.y))*.94,stem=y=>[S*(.5+bow*sin(y/top*2.6)),S*(.985-y)];
  for(let i=0;i<8;i++)line(...stem(top*i/8),...stem(top*(i+1)/8),S*.0105*w*(1.1-i/9),ink(.42,WOOD));
  for(const q of list){
   const [X,Y]=place(q),from=min(top*.95,max(.02,q.y-Math.abs(q.x)*(.75+.5*R())-.02)),[x,y]=stem(from),mx=x+(X-x)*.55,my=y+(Y-y)*.42;
   line(x,y,mx,my,S*.0058*w,ink(.42,WOOD));line(mx,my,X,Y,S*.0045*w,ink(.42,WOOD));
  }
 }
 /** A leafy shoot. Seen from a street the bunches and the gaps between them matter more than single leaves. */
 function shoot(kind,gap,most,size,count){
  const list=bunches(gap,most);twigs(list,1.10-most*.009);
  list.forEach((q,i)=>{
   const [x,y]=place(q),away=Math.atan2(q.x,q.y+.12),deep=.76+.25*i/list.length+.13*q.y,r=S*gap*.55;
   for(let j=0;j<count;j++){
    const low=j<count*.4,a=away+(R()-.5)*5,d=r*Math.sqrt(R()),X=x+sin(a)*d,Y=y-cos(a)*d*.85,out=away*.7+Math.atan2(X-x,y-Y+r*.35)*.55+(R()-.5)*1.1;
    const light=q.light*deep*(low?.69:1)*(.84+.32*R())*(1+.15*(y-Y)/r),tone=.43+q.tone+(R()-.5)*.13+(low?-.04:.02)+.08*q.y;
    if(d>S*.04)line(x,y,X,Y,S*.0028,ink(.41,WOOD));
    if(kind===3){
     // An ash leaf is a stalk with pairs of leaflets.
     const l=S*size*2.35*(.8+.4*R()),U=X+sin(out)*l,V=Y-cos(out)*l;line(X,Y,U,V,S*.0024,ink(light,.62));
     for(let m=1;m<=4;m++)for(const e of [-1,1])leaf(3,X+(U-X)*m/4.6,Y+(V-Y)*m/4.6,out+e*(1.0-.09*m),S*size*(.85+.25*R()),1.05,light*(.93+.14*R()),tone,q.tilt);
     leaf(3,U,V,out,S*size,1,light,tone,q.tilt);
    }else leaf(kind,X,Y,out,S*size*(.78+.42*R()),.62+.40*R(),light,tone,q.tilt);
   }
  });
 }
 // The top of a spray catches a broken ridge of snow. Its underside is
 // darker, with the needles showing between the clumps. Use a separate
 // seed so a fall of snow never changes the arrangement of the branches.
 const snow=seeded(73413);
 function cap(x,y,X,Y,width){
  for(let t=.08+snow()*.24;t<.96;t+=.10+snow()*.22){
   const end=min(.98,t+.06+snow()*.23),w=width*(.58+.67*snow());
   const u=x+(X-x)*t,v=y+(Y-y)*t,a=x+(X-x)*end,b=y+(Y-y)*end;
   line(u,v,a,b,w,ink(.58,.65));
   line(u,v-w*.23,a,b-w*.23,w*.74,ink(.99,.97));
  }
 }
 /** Needles close around a twig. */
 function needles(x,y,X,Y,lum,len,step,open=.78){
  const l=Math.hypot(X-x,Y-y)||1,dx=(X-x)/l,dy=(Y-y)/l;
  line(x,y,X,Y,S*.0045,ink(.40,WOOD));
  for(let d=0;d<l;d+=S*step)for(const side of [-1,1]){
   const t=d/l,m=S*len*(.65+.6*R())*(1-.3*t),lean=open*(.75+.5*R()),fx=dx*(1-lean*.45)-dy*side*lean,fy=dy*(1-lean*.45)+dx*side*lean,px=x+dx*d,py=y+dy*d;
   line(px,py,px+fx*m,py+fy*m,max(.75,S*.0040),ink(lum*(.72+.6*R())*(.82+.40*t),winter?.12+.75*R()*R():.42+(t>.72?.15:0)+(R()-.5)*.1,.5+side*.18));
  }
  if(winter&&l>S*.09)cap(x,y,X,Y,S*len*1.35);
 }
 /** A bough of a spruce from above: fingers with gaps between them grow forward from the stem, their fresh tips are lighter. */
 function bough(){
  const x=S*.5,y=S*.985,top=S*.05,n=9;
  for(let i=0;i<n;i++)for(const side of [-1,1]){
   const t=(i+.3+.5*R())/n,Y=y-(y-top)*t*.93,l=S*(.15+.33*sin(Math.PI*min(1,.18+t*.80)))*(.70+.42*R())*(1-.28*t),a=.98-.28*t+R()*.2;
   const X=x+side*sin(a)*l,Z=max(S*.02,Y-cos(a)*l),lum=.60+.42*R();
   needles(x,Y,X,Z,lum,.021,.0058);
   for(let k=1;k<4;k++){const f=k*.25+R()*.1,m=l*.34*(1-f*.5),px=x+(X-x)*f,py=Y+(Z-Y)*f,turn=k%2?-.62:.66;needles(px,py,px+side*sin(a+turn)*m,max(S*.015,py-cos(a+turn)*m),lum*(.9+.3*R()),.018,.0062)}
  }
  needles(x,y,x,top,.95,.022,.006);
 }
 /** The same bough from the side: twigs hang from it like a fringe, to the right in the tile. */
 function fringe(){
  const n=13;
  for(let i=0;i<n;i++){
   const t=(i+.9*R())/n,y=S*(.98-.90*t),long=S*(.35+.46*R())*(1-.68*t),X=S*.10+long,Y=max(S*.06,y-S*(.01+.23*R())),lum=.52+.48*R();
   needles(S*.07,y,X,Y,lum,.020,.0058);
   for(let k=0;k<5;k++){const f=.14+.16*k+.1*R(),px=S*.07+(X-S*.07)*f,py=y+(Y-y)*f,e=k%2?1:-1;needles(px,py,px+S*.16*(1-f*.5),py+e*S*(.03+.06*R()),lum*(.9+.25*R()),.016,.0062)}
  }
  needles(S*.07,S*.985,S*.07,S*.05,.9,.022,.006);
 }
 /** Pine: round tufts of long needles at the ends of rising twigs. */
 function tufts(gap,most,size,count){
  const list=bunches(gap,most);twigs(list,1.1);
  list.forEach((q,k)=>{
   const [x,y]=place(q),a=Math.atan2(q.x,q.y+.25)*.8,lum=q.light*(.66+.36*k/list.length);
   for(let i=0;i<count;i++){
    const b=a+(R()-.5)*(i<count*.4?5.6:3.4),l=S*size*(.70+.45*R()),foot=S*size*.40*(R()-.45),px=x-sin(a)*foot,py=y+cos(a)*foot;
    line(px,py,px+sin(b)*l,py-cos(b)*l,max(.75,S*.0036),ink(lum*(.70+.62*R())*(1-.13*Math.abs(b-a)),winter?.10+.8*R()*R():.44+q.tone*.5+(R()-.5)*.12,.5+q.tilt*.5+.2*sin(b)));
   }
   if(winter)cap(x-S*size*.48,y-S*size*.28,x+S*size*.48,y-S*size*.42,S*size*.67);
  });
 }
 /** Birch: thin shoots of uneven length hang down from the foot of the tile. */
 function strands(){
  if(festive){
   // Thin twigs of a birch hang like threads, each with a few shorter ones.
   for(let i=0;i<8;i++){
    let x=S*(.10+.80*(i+.1+.8*R())/8),y=S*(.985-.20*R()),lean=(R()-.5)*.3;const end=max(S*.03,y-S*(.38+.56*R())),lum=.50+.13*R(),wave=R()*TAU;let k=0;
    while(y>end){
     lean+=(R()-.5)*.10-lean*.05;const X=x+sin(lean+.2*sin(wave+k*.35))*S*.02,Y=y-S*.02,w=S*.0027*(1-.4*(1-(y-end)/S));
     line(x,y,X,Y,max(S*.0016,w),ink(lum,winter?.10:WOOD));if(winter)line(x-S*.001,y,X-S*.001,Y,S*.0017,ink(.95,.95));
     if(k%4===1&&R()<.8)bare(4,X,Y,(R()<.5?1:-1)*(.35+.3*R()),S*(.06+.10*R()),S*.0024,0);
     x=X;y=Y;k++;
    }
   }
   return;
  }
  for(let i=0;i<13;i++){
   let x=S*(.09+.82*(i+.1+.8*R())/13),y=S*(.985-.24*R()),lean=(R()-.5)*.35;const end=max(S*.04,y-S*(.30+.62*R())),lum=.52+.5*R(),hue=.39+.17*R(),wave=R()*TAU;let k=0;
   while(y>end){
    lean+=(R()-.5)*.10-lean*.05;const X=x+sin(lean+.18*sin(wave+k*.35))*S*.02,Y=y-S*.02;line(x,y,X,Y,S*.0032,ink(.42,WOOD));
    if(R()<.86)for(let j=0;j<(R()<.5?1:2);j++)leaf(4,X,Y,(R()<.5?1:-1)*(.35+1.0*R()),S*.031*(.7+.6*R()),.60+.4*R(),lum*(.72+.5*R()),hue+(R()-.5)*.12,0);
    if(k%5===3&&R()<.7)for(let j=1;j<6;j++){const e=sin(k*2.1)>0?1:-1;leaf(4,x+e*S*.013*j,y-S*.016*j,e*(.5+R()),S*.029*(.7+.6*R()),.7,lum*(.75+.5*R()),hue,0)}
    x=X;y=Y;k++;
   }
  }
 }
 const sizes=[.060,.073,.071,.050,.045,0,0,.062],counts=[20,16,21,6,18,0,0,20];
 function tile(kind,mass,draw){
  g.save();g.beginPath();const X=((kind%4)*2+(mass?1:0))*S,Y=kind<4?0:S;g.rect(X,Y,S,S);g.clip();g.translate(X,Y);g.lineCap='round';draw();g.restore();
 }
 for(let kind=0;kind<8;kind++){
  if(kind===5){tile(5,false,bough);tile(5,true,fringe);continue}
  if(kind===6){tile(6,false,()=>tufts(.185,14,.135,110));tile(6,true,()=>tufts(.125,30,.085,70));continue}
  tile(kind,false,festive?()=>bare(kind,S*.5,S*.985,0,S*.90,S*.0062,2):
   S>=384&&kind!==3?()=>branch(kind,sizes[kind]*1.09):()=>shoot(kind,kind===4?.150:.165,kind===4?20:17,sizes[kind],counts[kind]));
  if(kind===4)tile(4,true,strands);
  // A whole bunch of shoots from farther away.
  else tile(kind,true,festive?()=>{for(let i=0;i<3;i++){const a=(i-1)*.42+(R()-.5)*.14;bare(kind,S*(.5+sin(a)*.06),S*.985,a,S*(.88-.12*Math.abs(i-1)),S*.0052,2)}}:()=>shoot(kind,.115,36,sizes[kind]*.66,counts[kind]-1));
 }
 const map=handOver(new T.CanvasTexture(c));map.premultiplyAlpha=true;map.anisotropy=pick(2,4,8,16);
 return map;
});

// Bark, repeating: brightness in red, its slopes in green and blue, lichen in alpha. Four kinds in layers:
// furrows, birch, the small scales of a spruce and the plates of a pine. All but the birch come from one
// picture (left bark_brown_02, right pine_bark, Poly Haven, CC0) and are even until it has arrived.
export const barkPictures=once(()=>{
 const W=pick(64,128,256,256),H=W*2,data=new Uint8Array(W*H*4*4),R=seeded(60113),ease=t=>t*t*(3-2*t),clamp=v=>min(1,max(0,v)),step=(a,b,x)=>ease(clamp((x-a)/(b-a)));
 const layer=(n,m)=>{
  const a=Float32Array.from({length:n*m},R);
  return (x,y)=>{
   const u=((x*n)%n+n)%n,v=((y*m)%m+m)%m,i=Math.floor(u),j=Math.floor(v),s=ease(u-i),t=ease(v-j),I=(i+1)%n,J=(j+1)%m;
   return (a[j*n+i]*(1-s)+a[j*n+I]*s)*(1-t)+(a[J*n+i]*(1-s)+a[J*n+I]*s)*t;
  };
 };
 const blot=layer(4,7),ragged=layer(23,46),grain=layer(48,40),thin=layer(4,90),warm=layer(3,9);
 // Lichen spreads in patches with ragged edges.
 const patches=new Float32Array(W*H);for(let y=0;y<H;y++)for(let x=0;x<W;x++)patches[y*W+x]=step(.60,.80,blot(x/W,y/H)+.42*(ragged(x/W,y/H)-.5));
 function put(k,h,lum,relief){
  const at=(x,y)=>h[(y+H)%H*W+(x+W)%W],deep=relief*W/128;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
   const i=y*W+x,q=(k*W*H+i)*4;
   data[q]=byte(lum[i]*.62);data[q+1]=byte(.5+(at(x+1,y)-at(x-1,y))*deep);data[q+2]=byte(.5+(at(x,y+1)-at(x,y-1))*deep);data[q+3]=byte(patches[i]);
  }
 }
 // Birch: white paper with fine lines around it, short dark dashes and black, cracked eyes.
 const paper=new Float32Array(W*H),height=new Float32Array(W*H);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const u=x/W,v=y/H;paper[y*W+x]=.84+.16*thin(u,v)+.10*(grain(u,v)-.5)-.16*warm(u,v)**2;height[y*W+x]=.5+.10*thin(u,v)}
 function mark(x,y,w,h,dark,rough){
  for(let j=-Math.ceil(h*1.4);j<=h*1.4;j++)for(let i=-Math.ceil(w*1.4);i<=w*1.4;i++){
   const X=((Math.round(x+i)%W)+W)%W,Y=((Math.round(y+j)%H)+H)%H,k=Y*W+X,d=rough?Math.abs(i/w)+Math.abs(j/h):(i/w)**2+Math.abs(j/h)**2,a=dark*(1-step(.55,1.05,d+rough*(ragged(X/W,Y/H)+grain(X/W,Y/H)-1)));
   paper[k]*=1-a;height[k]-=a*(.10+.25*grain(X/W*2,Y/H));
  }
 }
 for(let i=0;i<150;i++)mark(R()*W,R()*H,W*(.012+.075*R()*R()),max(.6,W*(.004+.006*R())),.45+.45*R(),0);
 for(let i=0;i<9;i++)mark(R()*W,R()*H,W*(.05+.13*R()),W*(.04+.09*R()),.93,1.1);
 put(1,height,paper,1.2);
 const even=new Float32Array(W*H).fill(.9);for(const k of [0,2,3])put(k,even,even,0);
 const map=new T.DataArrayTexture(data,W,H,4);
 map.wrapS=map.wrapT=T.RepeatWrapping;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
 map.generateMipmaps=true;map.anisotropy=pick(1,2,4,8);map.needsUpdate=true;
 if(typeof Image!=='undefined')map.arrived=new T.ImageLoader().loadAsync(photo).then(image=>{
  const c=document.createElement('canvas');c.width=W*2;c.height=W;
  const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(image,0,0,W*2,W);
  const {data:seen}=g.getImageData(0,0,W*2,W);
  // The plates of a pine, shrunk, are the scales of a spruce.
  for(const [k,side,n] of [[0,0,1],[2,1,2],[3,1,1]]){
   const h=new Float32Array(W*H),lum=new Float32Array(W*H);
   for(let y=0;y<H;y++)for(let x=0;x<W;x++){const v=seen[((W-1-y*n%W)*W*2+x*n%W+side*W)*4]/255;h[y*W+x]=v;lum[y*W+x]=max(.12,(n>1?.42:.14)+(n>1?.9:1.42)*v)}
   put(k,h,lum,n>1?.45:.62);
  }
  map.needsUpdate=true;
 });
 return map;
});
