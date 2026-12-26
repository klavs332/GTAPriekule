// Paints the yards of liepajas-map.js into the ground: tired asphalt with patches, cracks and crumbled edges,
// gravel, trodden earth, slabs, sand, ruts and puddle stains. The colours choose the material, see the shader in
// ground.js: red over green by .12 is gravel, green barely over red is bare earth between tufts, pale ocher is slabs.
// Everything is drawn up once in metres and sorted by place, so that the pieces of ground agree at their edges.
import {yardAreas,yardPaths,yardRuts,yardAt,yardFirm,yardCars,yardSoil,yardRims} from './liepajas-map.js';
import {yardWalks} from './liepajas-doors.js';
import {dice} from './clear.js';

const EARTH='#808762',GRASS='#9db35f',GRAVEL='#cbac8d',MUD='#9d7d5f',TAR='#5c5a57',SLAB='#b9b19c';
const tone={asfalts:'#94918c',grants:GRAVEL,zeme:'#a98a6b',betons:'#b7af99',smiltis:'#d3b392',zale:GRASS};
// [x,z,along x,along z,width]
const ends=[[-275,-839.2,1,0,4.6],[-252.8,-801,.93,-.36,4],[-415.4,-999,.03,-1,4],[-360.6,-1031.6,.98,-.2,4.6],[-411,-745,-.2,1,3.6],[-507,-1021,-.05,1,3],[-431,-1109,.75,-.66,4.6]];
/** All that is drawn: the outlines as x, z, x, z in one long list, a box around each, and what to do with it. As pairs of numbers they took 16 MB, too much for a phone. A tenth of a millimetre is close enough. */
let plan=null,drafting=null;
const longer=list=>{const more=new Float32Array(list.length*2);more.set(list);return more};
const boxOf=(p,pad)=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const [x,z] of p){a=Math.min(a,x);b=Math.min(b,z);c=Math.max(c,x);d=Math.max(d,z)}return [a-pad,b-pad,c+pad,d+pad]};

/** A generator: all of it at once stopped the picture for a quarter of a second on a computer. */
function*draft(){
 const r=dice(80211),span=(a,b)=>a+(b-a)*r();
 /** `fine` is left out of the plain tiles far away. */
 const fill=(p,color,fine=0)=>keep(p,color,0,fine),line=(p,color,w,fine=0)=>keep(p,color,w,fine);
 let dots=new Float32Array(400000),boxes=new Float32Array(80000),used=0;const looks=[]; // enough for all there is now
 function keep(p,color,w,fine){
  if(used+p.length*2>dots.length)dots=longer(dots);if(looks.length*4+4>boxes.length)boxes=longer(boxes);
  boxes.set(boxOf(p,w),looks.length*4);looks.push({color,w,fine,from:used,to:used+p.length*2});
  for(let i=0;i<p.length;i++){dots[used++]=p[i][0];dots[used++]=p[i][1]}
 }
 /** An uneven round spot. */
 const spot=(x,z,R,color,{flat=1,turn=r()*3,rough=.3,n=9,fine=1}={})=>{
  const p=[],c=Math.cos(turn),s=Math.sin(turn);
  for(let i=0;i<n;i++){const a=i/n*Math.PI*2,q=R*(1-rough*r()),u=Math.cos(a)*q,v=Math.sin(a)*q*flat;p.push([x+u*c-v*s,z+u*s+v*c])}
  fill(p,color,fine);
 };
 /** A line that wanders, as a crack does. */
 const crack=(x,z,dir,long,w,color,wild=.5)=>{
  const p=[[x,z]];
  for(let d=0;d<long;d+=.45){dir+=(r()-.5)*wild;x+=Math.cos(dir)*.45;z+=Math.sin(dir)*.45;if(yardAt(x,z)?.kind!=='asfalts')break;p.push([x,z])}
  if(p.length>1)line(p,color,w,1);return p;
 };
 const {out:rims,joints}=yardRims();yield;let n=0; // counts small things: a part is some dozens of them
 for(const [p,along] of yardSoil){
  line([...p,p[0]],EARTH+'c0',.7);fill(p,'#a9896d');const [a,b,d,e]=boxOf(p,0);
  const inside=(x,z)=>{let y=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [u,v]=p[i],[s,t]=p[j];if((v>z)!==(t>z)&&x<(s-u)*(z-v)/(t-v)+u)y=!y}return y};
  for(let k=(along?a:b)+.4,n=0;k<(along?d:e);k+=.68,n++){const l=[];for(let t=along?b:a;t<(along?e:d);t+=.4){const q=along?[k,t]:[t,k];if(inside(...q))l.push([q[0]+(r()-.5)*.08,q[1]+(r()-.5)*.08])}if(l.length>2){line(l,'#65523e94',.18,1);if(n%4)line(l.map(([x,z])=>along?[x+.3,z]:[x,z+.3]),n%8<5?'#7b8b45':'#88914f',.24,1)}}
  yield;
 }
 // Feet and wheels wear the lawn thin along every hard edge.
 for(const [x,z,nx,nz,kind] of rims){if(kind==='asfalts'?r()<.75:1)spot(x+nx*.25,z+nz*.25,span(.35,kind==='asfalts'?.8:1.05),EARTH+'9c',{fine:0,flat:.6,turn:Math.atan2(nx,-nz)});if(++n%64===0)yield}
 const dense=p=>p.flatMap(([x,z],i)=>{const [u,v]=p[(i+1)%p.length],n=Math.max(1,Math.round(Math.hypot(u-x,v-z)/.4));return Array.from({length:n},(_,k)=>[x+(u-x)*k/n,z+(v-z)*k/n])});
 const wobble=(p,k)=>dense(p).map(([x,z])=>[x+k*(Math.sin(z*1.7+x*.6)+.7*Math.sin(x*3.1-z*2.3)+.6*Math.sin(z*6.1+x*4.7)),z+k*(Math.sin(x*1.9-z*.7)+.7*Math.sin(z*2.9+x*2.1)+.6*Math.sin(x*5.7-z*6.6))]);
 for(const a of yardAreas){
  // Sand over grass would read as brick in the shader, so the worn rim is earth and lies underneath.
  if(a.kind==='grants'||a.kind==='zeme')line([...a.p,a.p[0]],EARTH+'a0',1.2);
  if(a.kind!=='smiltis')fill(wobble(a.p,a.kind==='betons'||a.kind==='zale'?.04:.13),tone[a.kind]);
  yield;
 }
 // Where the traced asphalt ends on a road of the map, one year's work runs out over the other.
 for(const [x,z,u,v,w] of ends)for(let d=0;d<9;d+=.5)for(let k=0;k<3;k++)spot(x+u*d-v*(r()-.5)*w,z+v*d+u*(r()-.5)*w,span(.5,1.3),'#94918c'+Math.round(150*(1-d/9)).toString(16).padStart(2,'0'),{fine:0});
 const within=(a,tries=30)=>{for(let i=0;i<tries;i++){const x=span(a.box[0],a.box[2]),z=span(a.box[1],a.box[3]);if(yardAt(x,z)===a)return [x,z]}return null};
 const lawn=(x,z)=>{const a=yardAt(x,z);return !a||a.kind==='zale'};
 const inland=([x,z],R)=>[[1,0],[-1,0],[0,1],[0,-1],[.7,.7],[-.7,.7],[.7,-.7],[-.7,-.7]].every(([u,v])=>!lawn(x+u*R,z+v*R));
 const size=a=>{let s=0;a.p.forEach(([x,z],i)=>{const q=a.p[(i+1)%a.p.length];s+=x*q[1]-q[0]*z});return Math.abs(s)/2};
 for(const a of yardAreas){
  const m2=size(a);
  if(a.kind==='asfalts'){
   // Each year laid its own: paler, darker and dusty fields run into each other.
   for(let i=m2/26;i>0;i--){if(++n%32===0)yield;const q=within(a);if(q)spot(...q,span(1,3.2),['#a39f981c','#85827d24','#a8a39a20','#7d7a7622'][Math.floor(r()*4)],{fine:0,flat:span(.35,1),n:12})}
   for(let i=m2/70;i>0;i--){if(++n%32===0)yield;const q=within(a);if(q)spot(...q,span(.5,1.7),'#b49a7b3c',{flat:span(.3,.8),n:11})} // sand blown together
   // Square repairs with a bead of bitumen, one inside the other in the worst places.
   for(let i=m2/150;i>r();i--){
    const q=within(a);if(!q)continue;
    const l=a.line||a.p,near=l.reduce((b,p,i)=>{const d=(p[0]-q[0])**2+(p[1]-q[1])**2;return d<b[0]?[d,i]:b},[1e9,0])[1],s=l[Math.min(near+1,l.length-1)],t=l[Math.max(0,near-1)];
    const turn=Math.atan2(s[1]-t[1],s[0]-t[0])+(r()-.5)*.12,u=span(.5,2.1),v=span(.4,1.2),c=Math.cos(turn),w=Math.sin(turn);
    const p=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[q[0]+i*u*c-j*v*w+(r()-.5)*.16,q[1]+i*u*w+j*v*c+(r()-.5)*.16]);
    if(p.some(e=>yardAt(...e)?.kind!=='asfalts'))continue;
    fill(p,['#767370e0','#83807cd0','#6b6966e0'][Math.floor(r()*3)]);line([...p,p[0]],'#57545299',.07,1);
   }
   // Long seams with the odd branch, and fields like the skin of a crocodile where water stands.
   for(let i=m2/42;i>0;i--){if(++n%16===0)yield;const q=within(a);if(!q)continue;const p=crack(...q,r()*6.3,span(2,8),span(.05,.085),'#5a5753b8');if(p.length>4&&r()<.6)crack(...p[2],r()*6.3,span(1,3),.05,'#5f5c57a0')}
   for(let i=m2/210;i>r();i--){
    yield;const q=within(a);if(!q)continue;const R=span(.8,1.7);
    spot(...q,R*1.15,'#807c7550',{n:12});
    for(let k=0;k<R*13;k++){if(k%6===5)yield;const e=r()*6.3,d=Math.sqrt(r())*R;crack(q[0]+Math.cos(e)*d,q[1]+Math.sin(e)*d,r()*6.3,span(.5,1.2),.05,'#55524d9c',1.5)}
   }
   // Potholes: gravel in some, mud and water in others.
   for(let i=m2/115;i>r();i--){
    const q=within(a);if(!q||yardAt(q[0]+.8,q[1])!==a||yardAt(q[0],q[1]+.8)!==a)continue;
    const R=span(.22,.6),turn=r()*3;spot(...q,R*1.35,'#6f6b6590',{turn});spot(...q,R,r()<.6?GRAVEL:MUD,{turn,flat:.8});
   }
  }else if(a.kind==='grants'||a.kind==='zeme'){
   for(let i=m2/16;i>0;i--){if(++n%16===0)yield;const q=within(a),R=span(.7,2.6);if(q&&inland(q,R))spot(...q,R,['#c9ac8c50','#a6866750','#b3947540'][Math.floor(r()*3)],{fine:0,flat:span(.3,.9),n:11})}
   // Hollows where the rain stands longest, dark long after it has dried.
   for(let i=m2/75;i>r();i--){const q=within(a),R=span(.6,1.7);if(!q||!inland(q,R))continue;const flat=span(.4,.75),turn=r()*3;spot(...q,R,'#8f6e5178',{flat,turn,n:12});spot(...q,R*.62,'#7b5c4390',{flat,turn,n:12})}
   for(let i=m2/45;i>0;i--){if(++n%32===0)yield;const q=within(a);if(q&&Math.min(...a.p.map(p=>Math.hypot(p[0]-q[0],p[1]-q[1])))<2.6)spot(...q,span(.2,.6),GRASS+'c0',{flat:.7})} // grass comes back from the side
   // Turning wheels.
   for(let i=m2/60;i>0;i--){
    if(++n%16===0)yield;const q=within(a);if(!q)continue;let d=r()*6.3;const turn=(r()-.5)*.24,p=[[],[]];let [x,z]=q;
    for(let k=0;k<span(6,16);k++){d+=turn;x+=Math.cos(d)*.6;z+=Math.sin(d)*.6;if(yardAt(x,z)?.type!==1)break;for(const s of [0,1])p[s].push([x-Math.sin(d)*(s-.5)*1.5,z+Math.cos(d)*(s-.5)*1.5])}
    if(p[0].length>4)for(const l of p)line(l,'#93735538',.24,1);
   }
  }
  yield;
 }
 // Wheels carry the gravel out over the asphalt.
 for(const [x,z,nx,nz] of joints){if(++n%32===0)yield;spot(x+nx*span(-.1,.5),z+nz*span(-.1,.5),span(.3,.75),'#bf9f8090',{fine:0,flat:.7});for(let k=0;k<2;k++){const d=span(.4,2.6);spot(x+nx*d+(r()-.5),z+nz*d+(r()-.5),span(.15,.6)*(1.3-d*.3),'#b79b7c66')}}
 // The edge itself: bitten off, sand in the bites, tufts on top.
 for(const [x,z,nx,nz,kind] of rims){
  if(++n%32===0)yield;const q=r();
  if(kind==='asfalts'||kind==='betons'){
   if(q<.34)spot(x-nx*span(.0,.18),z-nz*span(0,.18),span(.12,.4),r()<.5?'#967c62':'#93785fd0');
   if(q>.45)spot(x+nx*span(-.02,.22),z+nz*span(-.02,.22),span(.1,.26),GRASS,{flat:.6});
   if(r()<.3)spot(x-nx*span(.2,.8),z-nz*span(.2,.8),span(.2,.6),'#b49a7b48',{flat:.6});
  }else for(let k=0;k<3;k++)if(r()<.6)spot(x+nx*span(-.45,.25)-nz*span(-.3,.3),z+nz*span(-.45,.25)+nx*span(-.3,.3),span(.06,.2),r()<.75?GRASS:EARTH,{flat:.6});
 }
 // Large slabs with grass in the joints.
 for(const a of yardAreas)if(a.kind==='betons'){
  const turn=.79,c=Math.cos(turn),s=Math.sin(turn),[x,z]=[(a.box[0]+a.box[2])/2,(a.box[1]+a.box[3])/2],at=(u,v)=>[x+u*c-v*s,z+u*s+v*c];
  const run=(f,step)=>{let p=[];for(let t=-24;t<=24;t+=step){const q=f(t);if(yardAt(...q)===a)p.push(q);else{if(p.length>1)joint(p);p=[]}}if(p.length>1)joint(p)};
  const joint=p=>{line(p,'#8b866f',.1);for(const q of p)if(r()<.16)spot(...q,span(.08,.22),GRASS)};
  for(let v=-18;v<=18;v+=1.75){run(t=>at(t,v),.5);yield}for(let u=-21;u<=21;u+=3){run(t=>at(u,t),.5);yield}
  for(let i=0;i<16;i++){const q=within(a);if(q)spot(...q,span(.6,2),['#9a94806a','#c4bca44a','#8f8a7c50'][i%3],{flat:.6,n:11})}
  yield;
 }
 function*step(p,every,f){let left=every/2;for(let i=1;i<p.length;i++){const [a,b]=p[i-1],[u,v]=p[i],l=Math.hypot(u-a,v-b)||1;for(;left<l;left+=every){f(a+(u-a)*left/l,b+(v-b)*left/l,(u-a)/l,(v-b)/l);if(++n%32===0)yield}left-=l}}
 function*slabs(p,w){
  line(p,EARTH+'b0',w+.5);line(p,'#8f8a72',w+.06);
  yield* step(p,.62,(x,z,u,v)=>{for(const s of w>1.25?[-1,1]:[0]){
   if(r()<.04)continue;const h=w/(s?4:2)-.02,e=(r()-.5)*.05,o=s*w/4,c=[[-.29,-h],[.29,-h],[.29,h],[-.29,h]].map(([i,j])=>[x+u*(i+e)-v*(j+o),z+v*(i+e)+u*(j+o)]);
   fill(c,[SLAB,'#b1a994','#c0b8a3','#aaa28e'][Math.floor(r()*4)]);
  }});
  yield* step(p,1.3,(x,z,u,v)=>{if(r()<.4){const s=r()<.5?-1:1;spot(x-v*s*w*.52,z+u*s*w*.52,span(.1,.24),GRASS)}});
 }
 /** The pieces of a line where `test` holds, and those on grass. */
 const pieces=(p,test)=>{const out=[];let run=[];for(const q of p){if(test(...q))run.push(q);else{if(run.length>1)out.push(run);run=[]}}if(run.length>1)out.push(run);return out},onLawn=p=>pieces(p,lawn);
 const fineLine=p=>{const out=[p[0]];for(let i=1;i<p.length;i++){const [a,b]=p[i-1],[u,v]=p[i],n=Math.ceil(Math.hypot(u-a,v-b)/.3);for(let k=1;k<=n;k++)out.push([a+(u-a)*k/n,b+(v-b)*k/n])}return out};
 function*trodden(p,w){for(const q of onLawn(fineLine(p))){line(q,EARTH+'70',w+.7);line(q,EARTH,w*.8);line(q,'#9b8a66',w*.3);yield* step(q,.9,(x,z)=>spot(x+(r()-.5)*w*.8,z+(r()-.5)*w*.8,span(.1,.3),r()<.6?GRASS+'b0':'#a98a6b90'))}}
 for(const [w,kind,...p] of yardPaths){yield* kind==='taka'?trodden(p,w):slabs(p,w);yield}
 for(const {p,w} of yardWalks()){yield* slabs(p,w);yield}
 // Ruts: pressed grass at the shallow ends, bare wet earth where the wheels spun.
 for(const [p,deep] of yardRuts)for(const s of [-.74,.74]){
  const l=p.map(([x,z],i)=>{const [a,b]=p[Math.max(0,i-1)],[u,v]=p[Math.min(p.length-1,i+1)],k=Math.hypot(u-a,v-b);return [x-(v-b)/k*s,z+(u-a)/k*s]}),q=[];
  for(let i=1;i<l.length;i++)for(let t=0;t<1;t+=.125)q.push([l[i-1][0]+(l[i][0]-l[i-1][0])*t+(r()-.5)*.07,l[i-1][1]+(l[i][1]-l[i-1][1])*t+(r()-.5)*.07]);
  for(const e of onLawn(q))yield* rut(e,deep);
  for(const e of pieces(q,(x,z)=>yardAt(x,z)?.type===0))line(e,'#b0987a48',.3,1); // and the mud they leave on the asphalt
  yield;
 }
 function*rut(q,deep){
  line(q,EARTH+'66',.62);line(q,EARTH+(deep>.6?'ff':'b0'),.4);
  const n=q.length,mid=q.slice(Math.floor(n*(.5-.45*deep)),Math.ceil(n*(.5+.4*deep)));
  if(deep>.5)line(mid,'#a08263c8',.27);if(deep>.75)line(mid.slice(2,-2),'#7f624aa8',.13,1);
  yield* step(q,.8,(x,z)=>{if(r()<.35)spot(x+(r()-.5)*.6,z+(r()-.5)*.6,span(.08,.22),r()<.5?'#a08263b0':GRASS)});
 }
 for(const a of yardAreas)if(a.kind==='smiltis'){line([...a.p,a.p[0]],EARTH+'b0',1);fill(wobble(a.p,.06),tone.smiltis);for(let i=0;i<14;i++){const q=within(a);if(q)spot(...q,span(.25,.8),i%2?'#c2a07c60':'#dfc1a160')}}
 // Under the parked cars: shade, dripped oil and a dry field.
 for(const [x,z,dir] of yardCars){
  const c=Math.cos(dir),s=Math.sin(dir),at=(u,v)=>[x+u*c-v*s,z+u*s+v*c],hard=yardAt(x,z),grass=!hard||hard.kind==='zale';
  if(grass)spot(x,z,2.5,EARTH+'c0',{fine:0,flat:.55,turn:dir+Math.PI/2,n:12});
  spot(...at(0,-1.3),.4,grass?'#6d6a4c80':hard.type?'#6b533f80':TAR+'70');
  for(const k of [.3,.12])fill([at(-.78-k,-1.95-k),at(.78+k,-1.95-k),at(.78+k,1.95+k),at(-.78-k,1.95+k)],grass?'#5b603c58':hard.type?'#6f553e58':'#4b494650');
 }
 return {dots,boxes,looks};
}
/** Until everything is drawn up: some parts of it, once for the whole game. Before the car comes near, or when the first piece of ground asks. */
export function*yardPlan(){while(!plan){const {done,value}=(drafting??=draft()).next();if(done){plan=value;drafting=null}yield}}
/** One piece of ground of `W` metres with its corner at [x,z]. A generator, see painting() in ground.js. */
export function*paintYards(c,x,z,W,high,winter){
 if(x>-245||x+W<-562||z>-738||z+W<-1150)return;
 if(winter){
  // Ploughed and driven to grey ice, two tracks on every drive.
  c.fillStyle='#c9ced3';c.lineCap=c.lineJoin='round';
  for(const a of yardAreas)if(a.type<2){c.beginPath();for(const [u,v] of a.p)c.lineTo(u,v);c.closePath();c.fill()}
  // The tracks run on over the open ground at their ends, and through each other at the forks.
  const on=(a,b)=>{const d=Math.hypot(a[0]-b[0],a[1]-b[1]);let t=0;while(t<7&&yardFirm(a[0]+(a[0]-b[0])/d*(t+2),a[1]+(a[1]-b[1])/d*(t+2)))t+=.5;return [a[0]+(a[0]-b[0])/d*t,a[1]+(a[1]-b[1])/d*t]};
  const tracks=yardAreas.filter(a=>a.line).map(({line:l})=>[on(l[0],l[1]),...l,on(l.at(-1),l.at(-2))]);
  for(const [w,color] of [[2.1,'#8f969dcc'],[1.1,'#cfd4d8']]){c.lineWidth=w;c.strokeStyle=color;for(const l of tracks){c.beginPath();for(const [u,v] of l)c.lineTo(u,v);c.stroke()}}
  return;
 }
 yield* yardPlan();
 c.lineCap='butt';c.lineJoin='round';
 const {dots,boxes,looks}=plan;let n=0;
 for(let k=0,b=0;k<looks.length;k++,b+=4){
  if(boxes[b]>x+W||boxes[b+2]<x||boxes[b+1]>z+W||boxes[b+3]<z)continue;
  const {color,w,fine,from,to}=looks[k];if(fine&&!high)continue;
  if((n+=to-from+9)>3000){n=0;yield}
  c.beginPath();for(let i=from;i<to;i+=2)c.lineTo(dots[i],dots[i+1]);
  if(w){c.lineWidth=w;c.strokeStyle=color;c.stroke()}else{c.closePath();c.fillStyle=color;c.fill()}
 }
 c.lineCap='round';
}
