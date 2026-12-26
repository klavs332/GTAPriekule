// Pictures for the trees, drawn once while loading: sprays of leaves with the true shape of each species, and bark.
// They hold no colours. In the leaves red is the brightness, green the hue from
// deep green over yellowish to wood and blue how a leaf is tilted. In winter green is the hoar frost.
import * as T from 'three';
import {winter,festive} from './season.js';
import {pick,ultra} from './device.js';
import {seeded} from './tree-shapes.js';
import photo from '../data/materials/miza.jpg';

const TAU=Math.PI*2,{sin,cos,min,max}=Math,byte=v=>Math.round(255*min(1,max(0,v)));
// The right half of every leaf from its stalk to its tip, one unit long.
const outlines=[
 [[.0,.02],[.30,-.06],[.47,.14],[.48,.38],[.33,.64],[.14,.86],[0,1.06]], // linden: a heart
 [[.0,.0],[.20,-.03],[.50,.10],[.36,.22],[.62,.42],[.55,.52],[.34,.50],[.36,.72],[.18,.68],[0,1]], // maple: five points
 [[.0,.0],[.08,.10],[.17,.20],[.11,.29],[.26,.40],[.17,.49],[.34,.62],[.22,.71],[.27,.86],[0,1]], // oak: round lobes
 [[.0,.0],[.12,.22],[.15,.48],[.10,.76],[0,1]], // ash: a narrow leaflet
 [[.0,.0],[.30,.18],[.38,.34],[.25,.60],[.10,.84],[0,1.02]], // birch
 null,null,
 [[.0,.0],[.24,.16],[.31,.44],[.24,.74],[0,1]] // apple
];
const WOOD=.98,july=ultra&&!festive; // the leaves of ultra differ one by one instead of bunch by bunch

// Close by, ultra shows every leaf with its true edge: [half outline, rounded, depth of the teeth, ends of the side veins as from, x, y].
const blades=july?[
 [[[0,.05],[.15,-.05],[.33,-.03],[.47,.11],[.51,.28],[.46,.46],[.34,.64],[.18,.81],[.07,.93],[0,1.10]],true,.020,[[.05,.40,.10],[.05,.42,.36],[.24,.36,.55],[.42,.26,.69],[.58,.16,.80]]],
 [[[0,0],[.12,-.07],[.30,-.05],[.54,.01],[.46,.09],[.50,.17],[.38,.22],[.32,.28],[.45,.34],[.59,.38],[.61,.47],[.71,.61],[.56,.58],[.47,.64],[.37,.57],[.21,.50],[.25,.63],[.31,.74],[.20,.77],[.12,.89],[0,1.07]],false,0,[[.02,.48,.03],[.02,.62,.54],[.45,.24,.70]]],
 [[[0,0],[.05,.04],[.13,.10],[.08,.17],[.12,.22],[.25,.27],[.26,.34],[.14,.40],[.16,.45],[.34,.51],[.36,.60],[.21,.64],[.22,.69],[.31,.76],[.28,.84],[.16,.87],[.15,.95],[0,1.02]],true,0,[[.10,.22,.30],[.32,.31,.55],[.54,.26,.78],[.72,.12,.92]]],
 [[[0,0],[.08,.10],[.15,.26],[.17,.42],[.14,.62],[.08,.82],[0,1.04]],true,.012,[[.18,.11,.34],[.38,.12,.54],[.58,.08,.73]]],
 [[[0,0],[.18,.06],[.33,.17],[.39,.30],[.33,.47],[.21,.67],[.10,.86],[0,1.07]],true,.032,[[.08,.32,.26],[.26,.29,.46],[.44,.20,.63],[.61,.12,.78]]],
 null,null,
 [[[0,0],[.15,.06],[.27,.20],[.32,.38],[.30,.56],[.21,.76],[.10,.90],[0,1.02]],true,.014,[[.12,.26,.32],[.30,.26,.50],[.48,.19,.67],[.64,.12,.80]]]
]:[];
/** The paths of one kind of leaf, one unit long and upwards from its stalk: its halves, both of them, a rolled edge, and the veins. */
function bladePaths([half,rounded,teeth,veins]){
 const at=i=>i<0?[-half[1][0],half[1][1]]:i>=half.length?[-half[half.length-2][0],half[half.length-2][1]]:half[i],line=[];
 for(let i=0;i<half.length-1;i++){
  const [a,b,c,d]=[at(i-1),at(i),at(i+1),at(i+2)],n=rounded?5:1;
  for(let k=0;k<n;k++){
   const t=k/n,f=j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t),out=line.length%2&&i?teeth:0;
   line.push([max(0,f(0))+out,f(1)+out*.5]);
  }
 }
 line.push(half[half.length-1]);
 const path=(...parts)=>{const p=new Path2D();for(const part of parts){part.forEach(([x,y],i)=>i?p.lineTo(x,y):p.moveTo(x,y));p.closePath()}return p};
 const side=(k,w=1)=>line.map(([x,y])=>[x*k*w,y]),rib=new Path2D();
 rib.moveTo(0,0);rib.lineTo(0,.94);const ribs=new Path2D(rib);
 for(const [from,x,y] of veins)for(const k of [-1,1]){ribs.moveTo(0,from);ribs.quadraticCurveTo(k*x*.55,from+(y-from)*.42,k*x,y)}
 return {halves:[-1,1].map(k=>path(side(k))),slim:[-1,1].map(k=>path(side(k,.62))),rolled:[-1,1].map(k=>path([...side(k,.62),...side(k,.30).reverse()])),whole:path(side(-1),side(1)),rib,ribs};
}

export function leafAtlas(){
 const S=pick(192,256,384,july?768:512),c=document.createElement('canvas');c.width=S*8;c.height=S*2;
 const g=c.getContext('2d'),R=seeded(918273);
 const ink=(lum,hue,tilt=.5)=>`rgb(${byte(lum*.8)},${byte(hue)},${byte(tilt)})`;
 function line(x,y,X,Y,w,style){g.strokeStyle=style;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()}
 /** One leaf that grows from (x,y) towards `a` (0 is up), folded along its middle. `narrow` turns it from the eye. */
 function leaf(kind,x,y,a,size,narrow,lum,hue,turn){
  if(july)return trueLeaf(kind,x,y,a,size,narrow,lum,hue,turn);
  const half=outlines[kind],s=sin(a),k=cos(a),tilt=.5+turn+(R()-.5)*.36,fold=.10+.14*R();
  for(const side of [-1,1]){
   g.fillStyle=ink(lum*(1+side*.09),hue,tilt+side*fold);g.beginPath();
   half.forEach(([u,v],i)=>{const p=u*side*narrow*size,q=v*size,X=x+p*k+q*s,Y=y+p*s-q*k;if(i)g.lineTo(X,Y);else g.moveTo(X,Y)});
   g.closePath();g.fill();
  }
  if(size>S*.045)line(x,y,x+s*size*.85,y-k*size*.85,size*.035,ink(lum*1.25,hue+.05,tilt));
 }
 const paths=typeof Path2D==='undefined'?[]:blades.map(b=>b&&bladePaths(b));let base=null,plain=false;
 /** The same leaf for ultra. It throws a soft shadow on the ones below, has veins, and some are rolled up or show their pale back. */
 function trueLeaf(kind,x,y,a,size,narrow,lum,hue,turn){
  if(!paths[kind])return; // outside a browser
  if(plain)lum*=.94;
  const {halves,slim,rolled,whole,rib,ribs}=paths[kind],s=sin(a),k=cos(a),w=size*narrow,fate=R(),back=fate<.08,roll=fate>.80?R()<.5?0:1:-1,tilt=.5+turn*.5+(R()-.5)*.62,fold=.05+.13*R();
  if(back){lum=min(1.1,lum*1.22);hue-=.13}
  else if(fate>.785&&fate<.80)hue=min(.74,hue+.18);
  g.save();
  g.globalCompositeOperation='source-atop';
  g.setTransform(k*w*1.08,s*w*1.08,s*size*1.05,-k*size*1.05,g.left+x+size*.06,g.top+y+size*.12);g.fillStyle=`rgba(0,${byte(.38)},128,.32)`;g.fill(whole);
  g.globalCompositeOperation='source-over';g.setTransform(k*w,s*w,s*size,-k*size,g.left+x,g.top+y);
  halves.forEach((half,i)=>{
   const e=i?1:-1;
   g.fillStyle=ink(lum*(1+e*.11),hue,tilt+e*fold);g.fill(roll===i?slim[i]:half);
   if(roll===i){g.fillStyle=ink(min(1.15,lum*1.26),hue-.15,tilt-e*.22);g.fill(rolled[i])}
  });
  // Darker towards the stalk, where the blade sinks in.
  // The mass of shoots stands 60 metres away, there nobody sees the veins.
  if(plain){g.restore();return}
  if(!base){base=g.createLinearGradient(0,0,0,.75);base.addColorStop(0,`rgba(0,${byte(.40)},128,.30)`);base.addColorStop(1,`rgba(0,${byte(.40)},128,0)`)}
  if(roll<0){g.fillStyle=base;g.fill(whole)}
  g.strokeStyle=ink(lum*(back?.82:1.20),hue+(back?0:.03),tilt);g.lineWidth=.026;g.stroke(roll<0?ribs:rib);
  g.restore();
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
   const y=.07+.80*R(),x=(R()-.5)*(.34+1.0*Math.sqrt(y))*(y>.62?1-(y-.62)*1.7:1);
   if(Math.abs(x)>.41||list.some(q=>Math.hypot(q.x-x,q.y-y)<gap*(.85+.3*R())))continue;
   list.push({x,y,light:july?.84+.26*R():.60+.62*R(),tone:(R()-.5)*(july?.10:.16),tilt:(R()-.5)*.44,deep:R()});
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
  const list=bunches(gap,most),front=list.length*.55;
  list.forEach((q,i)=>{
   if(i===Math.floor(front))twigs(list,1.3-most*.012);
   const [x,y]=place(q),away=Math.atan2(q.x,q.y+.12),deep=.72+.36*i/list.length,r=S*gap*.62;
   for(let j=0;j<count;j++){
    const low=j<count*.4,a=away+(R()-.5)*5,d=r*Math.sqrt(R()),X=x+sin(a)*d,Y=y-cos(a)*d*.85,out=away*.7+Math.atan2(X-x,y-Y+r*.35)*.55+(R()-.5)*1.1;
    const light=q.light*deep*(low?.66:1)*(.84+.32*R())*(1+.12*(y-Y)/r),tone=.45+q.tone+(R()-.5)*.13+(low?-.04:.02);
    if(kind===3){
     // An ash leaf is a stalk with pairs of leaflets.
     const l=S*size*2.7*(.8+.4*R()),U=X+sin(out)*l,V=Y-cos(out)*l;line(X,Y,U,V,S*.0024,ink(light,.62));
     for(let m=1;m<=4;m++)for(const e of [-1,1])leaf(3,X+(U-X)*m/4.6,Y+(V-Y)*m/4.6,out+e*(1.0-.09*m),S*size*(.85+.25*R()),1.05,light*(.93+.14*R()),tone,q.tilt);
     leaf(3,U,V,out,S*size,1,light,tone,q.tilt);
    }else leaf(kind,X,Y,out,S*size*(.78+.42*R()),.62+.40*R(),light,tone,q.tilt);
   }
  });
 }
 /**
  * A leafy shoot of ultra: a stem with side twigs, and leaves by turns along each of them on stalks of their own. A shaded
  * layer lies behind a sunny one, and the sky shows between the twigs.
  */
 function sprig(kind,size,twigs_,gap){
  const bow=(R()-.5)*.12,stem=y=>[S*(.5+bow*sin(y*2.7)),S*(.985-y)],tone=(R()-.5)*.06,long=S*size,twig=S*size*.045;
  const bark=v=>ink(v,WOOD),spots=[[],[]];
  // Here the sky, or the next shoot, looks through.
  const holes=Array.from({length:9},(_,i)=>[S*(.5+(i%2?1:-1)*(.08+.30*R())),S*(.14+.66*(i+R())/9),S*(.035+.035*R())]);
  for(const front of [0,1]){
   const leaves=[],n=twigs_;
   const shoot_=(x,y,a,l,w,own,depth)=>{
    // Twigs bend back towards the light at their ends.
    const steps=max(2,Math.round(l/(long*gap))),d=l/steps,turn=-a*.45/steps;let X=x,Y=y,e=R()<.5?1:-1;
    for(let i=0;i<steps;i++){
     const U=X+sin(a)*d,V=Y-cos(a)*d;line(X,Y,U,V,max(S*.0016,w*(1-.7*i/steps)),bark(.40+.12*R()));X=U;Y=V;a+=turn+(R()-.5)*.16+e*.05;
     if(X<S*.07||X>S*.93||Y<S*.10)break;
     if(depth&&i>=steps*.25&&i<steps-1&&R()<.42)shoot_(X,Y,a-e*(.55+.35*R()),l*(.34+.22*R()),w*.7,own*(.92+.16*R()),depth-1);
     leaves.push([X,Y,a+e*(.75+.65*R()),own]);if(R()<.30)leaves.push([X,Y,a-e*(.5+.8*R()),own*.9]);
     e=-e;
    }
    leaves.push([X,Y,a+(R()-.5)*.3,own]);
   };
   if(front)for(let i=0;i<10;i++)line(...stem(.92*i/10),...stem(.92*(i+1)/10),S*.0085*(1.12-i/11),bark(.40));
   for(let i=0;i<n;i++){
    const t=(i+.15+.7*R())/n,e=(i+front)%2?1:-1,[x,y]=stem(.03+.80*t);
    shoot_(x,y,e*(1.08-.62*t+(R()-.5)*.34),S*(.50-.27*t)*(.72+.42*R()),twig,.86+.28*R(),1);
   }
   {const [x,y]=stem(.80);shoot_(x,y,(R()-.5)*.2,S*.13,twig,1,0)}
   // In any order, or each twig would lie on the last as a fan of cards.
   for(let i=leaves.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[leaves[i],leaves[j]]=[leaves[j],leaves[i]]}
   leaves.forEach(([x,y,a,own],i)=>{
    const q=i/leaves.length,l=long*(.66+.56*R()),stalk=l*(.16+.22*R()),X=x+sin(a)*stalk,Y=y-cos(a)*stalk;
    if(Math.abs(X+sin(a)*l*.6-S/2)>S*.5-l*.5||Y-cos(a)*l*.6<l*.5)return;
    // No heaps of leaves in one place.
    const mx=X+sin(a)*l*.45,my=Y-cos(a)*l*.45;
    if(holes.some(q=>Math.hypot(q[0]-mx,q[1]-my)<q[2])||spots[front].some(q=>Math.hypot(q[0]-mx,q[1]-my)<long*(kind===3?.8:.46)))return;
    spots[front].push([mx,my]);
    a+=(R()-.5)*.5;
    const light=own*(front?.84+.34*q:.42+.24*q)*(.66+.68*R()),hue=.455+tone+(front?.015:-.03)+(R()-.5)*.20;
    line(x,y,X,Y,max(1,long*.035),ink(light*1.1,.62));
    if(kind===3){
     const far=l*2.7,U=X+sin(a)*far,V=Y-cos(a)*far;line(X,Y,U,V,max(1,long*.04),ink(light,.62));
     for(let m=1;m<=4;m++)for(const e of [-1,1])leaf(3,X+(U-X)*m/4.6,Y+(V-Y)*m/4.6,a+e*(1.0-.09*m),l*(.85+.25*R()),1.05,light*(.92+.16*R()),hue,0);
     leaf(3,U,V,a,l,1,light,hue,0);
    }else leaf(kind,X,Y,a,l,.50+.52*R(),light,hue,0);
   });
  }
 }
 /** Needles close around a twig. */
 function needles(x,y,X,Y,lum,len,step,open=.78){
  const l=Math.hypot(X-x,Y-y)||1,dx=(X-x)/l,dy=(Y-y)/l;
  line(x,y,X,Y,S*.0045,ink(.40,WOOD));
  for(let d=0;d<l;d+=S*step)for(const side of [-1,1]){
   const t=d/l,m=S*len*(.65+.6*R())*(1-.3*t),lean=open*(.75+.5*R()),fx=dx*(1-lean*.45)-dy*side*lean,fy=dy*(1-lean*.45)+dx*side*lean,px=x+dx*d,py=y+dy*d;
   line(px,py,px+fx*m,py+fy*m,max(.75,S*.0040),ink(lum*(.72+.6*R())*(july?.72+.66*t*t:.82+.40*t),winter?.12+.75*R()*R():.42+(july?.10*t*t:t>.72?.15:0)+(R()-.5)*.1,.5+side*.18));
  }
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
   const t=(i+.6*R())/n,y=S*(.98-.90*t),long=S*(.30+.55*R())*(1-.55*t),X=S*.10+long,Y=y-S*(.05+.08*R()),lum=.52+.48*R();
   needles(S*.07,y,X,Y,lum,.020,.0058);
   for(let k=0;k<3;k++){const f=.25+.22*k+.1*R(),px=S*.07+(X-S*.07)*f,py=y+(Y-y)*f,e=k%2?1:-1;needles(px,py,px+S*.10*(1-f*.5),py+e*S*.05,lum*(.9+.25*R()),.016,.0062)}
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
 const sizes=[.066,.082,.074,.060,.046,0,0,.068],counts=[18,14,18,6,16,0,0,18];
 // Size of a leaf, twigs in each layer, distance of the leaves on a twig; and the same for the whole mass of shoots.
 const shoots=[[.069,10,.56],[.086,10,.56],[.086,10,.52],[.050,6,1.20],[.044,9,.68],0,0,[.069,10,.54]];
 function tile(kind,mass,draw){
  g.save();g.beginPath();const X=((kind%4)*2+(mass?1:0))*S,Y=kind<4?0:S;g.rect(X,Y,S,S);g.clip();g.translate(X,Y);if(july){g.left=X;g.top=Y}g.lineCap='round';draw();g.restore();
 }
 for(let kind=0;kind<8;kind++){
  if(kind===5){tile(5,false,bough);tile(5,true,fringe);continue}
  if(kind===6){tile(6,false,()=>tufts(.185,14,.135,110));tile(6,true,()=>tufts(.125,30,.085,70));continue}
  tile(kind,false,festive?()=>bare(kind,S*.5,S*.985,0,S*.90,S*.0062,2):july?()=>sprig(kind,...shoots[kind]):()=>shoot(kind,kind===4?.150:.165,kind===4?20:17,sizes[kind],counts[kind]));
  if(kind===4)tile(4,true,strands);
  // A whole bunch of shoots from farther away.
  else tile(kind,true,festive?()=>{for(let i=0;i<3;i++){const a=(i-1)*.42+(R()-.5)*.14;bare(kind,S*(.5+sin(a)*.06),S*.985,a,S*(.88-.12*Math.abs(i-1)),S*.0052,2)}}:july?()=>{plain=true;sprig(kind,shoots[kind][0]*.72,shoots[kind][1]+3,shoots[kind][2]*1.05);plain=false}:()=>shoot(kind,.115,36,sizes[kind]*.66,counts[kind]-1));
 }
 const map=new T.CanvasTexture(c);map.premultiplyAlpha=true;map.anisotropy=pick(2,4,8,16);
 return map;
}

// Bark, repeating: brightness in red, its slopes in green and blue, lichen in alpha. Four kinds in layers:
// furrows, birch, the small scales of a spruce and the plates of a pine. All but the birch come from one
// picture (left bark_brown_02, right pine_bark, Poly Haven, CC0) and are even until it has arrived.
export function barkPictures(){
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
}
