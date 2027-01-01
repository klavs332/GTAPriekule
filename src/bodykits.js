// Body kits: new bumpers, sills, spoilers, tailpipes and badges, drawn by code over the measured body of any car. The old bumper is
// cut off along its seam, the new one starts there. Which car takes which kit is in kits.js.
import * as T from 'three';
import {enamel,paintedLabel,plain,plate} from './car.js';
import {finish} from './car-finish.js';
import {kitOf} from './kits.js';
import {clamp,endOf,mix,plated,sideOf,skins,smooth,spot,strip,tailOf} from './kit-shape.js';

const pi=Math.PI;
/** Triangles in one list for each material. */
function heap(){
 const bins=new Map(),bin=mat=>{if(!bins.has(mat))bins.set(mat,{pos:[],nor:[],uv:[]});return bins.get(mat)};
 /** A flat or curved polygon with the normals of its corners, [point,normal,u,v] each. */
 function face(mat,ring){
  const {pos,nor,uv}=bin(mat);
  for(let i=2;i<ring.length;i++){
   let [a,b,c]=[ring[0],ring[i-1],ring[i]];const [A,B,C]=[a[0],b[0],c[0]],n=a[1];
   const ux=B[0]-A[0],uy=B[1]-A[1],uz=B[2]-A[2],vx=C[0]-A[0],vy=C[1]-A[1],vz=C[2]-A[2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;
   if(x*x+y*y+z*z<1e-16)continue;
   if(x*n[0]+y*n[1]+z*n[2]<0)[b,c]=[c,b];
   for(const q of [a,b,c]){pos.push(...q[0]);nor.push(...q[1]);uv.push(q[2]||0,q[3]||0)}
  }
 }
 function solid(mat,g,matrix){
  if(matrix)g.applyMatrix4(matrix);if(g.index)g=g.toNonIndexed();
  const b=bin(mat);for(const [k,name] of [['pos','position'],['nor','normal'],['uv','uv']]){const a=g.attributes[name]?.array;if(a)for(const v of a)b[k].push(v);else for(let i=0;i<g.attributes.position.count*2;i++)b[k].push(0)}
 }
 /** A surface through rows of points. `sharp` keeps an edge between the rows. */
 function loft(mat,rows,sharp=false){
  if(sharp){for(let i=1;i<rows.length;i++)loft(mat,[rows[i-1],rows[i]]);return}
  const g=new T.BufferGeometry(),n=rows[0].length,index=[];
  g.setAttribute('position',new T.Float32BufferAttribute(rows.flat(2),3));
  for(let j=1;j<rows.length;j++)for(let i=1;i<n;i++){const a=(j-1)*n+i;index.push(a-1,a,a+n,a-1,a+n,a+n-1)}
  g.setIndex(index);g.computeVertexNormals();solid(mat,g);
 }
 const made=()=>[...bins].map(([mat,{pos,nor,uv}])=>{
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('cavity',new T.BufferAttribute(new Uint8Array(pos.length/3),1,true));return [mat,g];
 });
 return {face,solid,loft,made};
}

// --- outlines on the unrolled bumper, [metres from the middle, height]
const area=p=>p.reduce((sum,[x,y],i)=>{const [X,Y]=p[(i+1)%p.length];return sum+x*Y-X*y},0)/2;
const wound=p=>area(p)<0?p.slice().reverse():p;
/** Corners of a convex outline taken round with radius r. */
function rounded(points,r,steps){
 const p=wound(points),out=[];
 p.forEach((b,i)=>{
  const a=p[(i+p.length-1)%p.length],c=p[(i+1)%p.length],u=[a[0]-b[0],a[1]-b[1]],v=[c[0]-b[0],c[1]-b[1]],U=Math.hypot(...u),V=Math.hypot(...v),d=Math.min(r,U*.45,V*.45);
  for(let k=0;k<=steps;k++){const t=k/steps,q=[b[0]+u[0]/U*d,b[1]+u[1]/U*d],w=[b[0]+v[0]/V*d,b[1]+v[1]/V*d];out.push([(1-t)**2*q[0]+2*t*(1-t)*b[0]+t*t*w[0],(1-t)**2*q[1]+2*t*(1-t)*b[1]+t*t*w[1]])}
 });
 return out;
}
/** A convex polygon cut by the line a-b: [left of it, right of it]. */
function halves(poly,a,b){
 const side=p=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]),left=[],right=[];
 poly.forEach((p,i)=>{
  const q=poly[(i+1)%poly.length],d=side(p),e=side(q);
  (d>=0?left:right).push(p);
  if(d>=0!==e>=0){const f=d/(d-e),x=[p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f];left.push(x);right.push(x)}
 });
 return [left,right];
}
/** Splits a convex cell into the pieces outside a convex hole and the one inside. */
function punch(cell,hole){
 const out=[];let rest=cell;
 for(let i=0;i<hole.length&&rest.length>2;i++){const [left,right]=halves(rest,hole[i],hole[(i+1)%hole.length]);if(right.length>2)out.push(right);rest=left}
 return rest.length>2?[out,rest]:[[cell],null];
}
const bounds=p=>[Math.min(...p.map(q=>q[0])),Math.max(...p.map(q=>q[0])),Math.min(...p.map(q=>q[1])),Math.max(...p.map(q=>q[1]))];
const apart=(a,b)=>a[1]<=b[0]||b[1]<=a[0]||a[3]<=b[2]||b[3]<=a[2];

// --- materials
const pictures={};
const picture=(name,w,h,draw,repeat=true)=>{
 if(typeof document==='undefined')return null;
 if(!pictures[name]){
  const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'));
  const map=pictures[name]=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;map.userData.shared=true;if(repeat)map.wrapS=map.wrapT=T.RepeatWrapping;
 }
 return pictures[name];
};
/** Honeycomb of a sports grille: two cells wide, black wire over darkness. */
const comb=()=>picture('comb',128,222,g=>{
 g.fillStyle='#040506';g.fillRect(0,0,128,222);g.lineJoin='round';
 for(const [width,colour] of [[17,'#1b1d20'],[9,'#34373b']]){
  g.strokeStyle=colour;g.lineWidth=width;
  for(let j=-1;j<4;j++)for(let i=-1;i<3;i++){
   const x=i*128+(j%2?64:0),y=j*111;g.beginPath();
   for(let k=0;k<6;k++){const a=k*pi/3+pi/6;g.lineTo(x+74*Math.cos(a),y+74*Math.sin(a))}g.closePath();g.stroke();
  }
 }
});
const weave=()=>picture('weave',64,64,g=>{
 g.fillStyle='#0c0d0f';g.fillRect(0,0,64,64);
 for(let j=0;j<4;j++)for(let i=0;i<4;i++){const on=(i+j)%4<2,s=g.createLinearGradient(i*16,j*16,i*16+(on?16:0),j*16+(on?0:16));s.addColorStop(0,on?'#1b1d20':'#0b0c0d');s.addColorStop(.5,on?'#33363b':'#17191b');s.addColorStop(1,on?'#1b1d20':'#0b0c0d');g.fillStyle=s;g.fillRect(i*16,j*16,16,16)}
});
function materials(paint){
 const std=(name,c,shine,spec,role,map)=>{const m=enamel(c,shine,spec);m.name='kit-'+name;m.defines={NO_SNOW:1};if(map)m.map=map;return finish(m,role)};
 const lazy={
  grille:()=>std('grille',0x303439,90,0x41454b,'hardware'),
  steel:()=>std('steel',0x90979c,310,0xd4d8da,'chrome'),
  soot:()=>std('soot',0x24211f,40,0x35312d,'matte'),
  black:()=>std('black',0x141517,20,0x1e1e1e,'plastic'),gloss:()=>std('gloss',0x060708,260,0x5a5a5a,'hardware'),comb:()=>std('comb',0xffffff,30,0x222222,'matte',comb()),
  carbon:()=>std('carbon',0xffffff,240,0x5a5a5a,'hardware',weave()),chrome:()=>std('chrome',0xb4b9bd,170,0x8a8a8a,'alloy'),satin:()=>std('satin',0x9ba0a4,90,0x6a6a6a,'alloy'),
  red:()=>std('red',0xb3060d,60,0x3a2020,'matte'),glow:()=>std('reflector',0x86070b,150,0x6a6a6a,'tail'),lens:()=>std('lens',0x7d868c,190,0xa8a8a8,'alloy'),dark:()=>{const m=plain(0x050607);m.defines={NO_SNOW:1};return m}
 },made={paint};
 return name=>made[name]??=lazy[name]();
}

// --- one end of the car
/**
 * `look`: {gain, lip, holes, lines, lamps, pipes, fins, keep}. `level(w)` turns 0..1 into heights between the lower edge and the
 * number plate. Everything is given for one side and mirrored, unless it says `one`.
 */
function*bumperOf(out,mat,end,look,plateAt,fine){
 const {sign,centre,length:L,low,top}=end,under=low+(look.drop||0),k=clamp(L/1.18,.94,1.22),both=list=>(list||[]).flatMap(o=>o.one?[o]:[o,{...o,flip:true}]);
 const turnTo=(s,y)=>{const f=end.turn(s),q=f/36*pi/2,u=Math.abs(s)/L;return [f,q-smooth(u,.72,1)*Math.asin(clamp(end.gap(y)/.85,0,.5))]};
 const highest=s=>look.seam?look.seam(Math.abs(s)):top(Math.min(.9,Math.abs(s)));
 /** Radius of the new skin. It meets the body at the seam above and at the edge of the arch. */
 function radius(s,y,f){
  if(look.keep)return end.at(end.foot,f);
  if(look.hug)return hugged(s,y,f);
  const up=highest(s),u=Math.abs(s)/L;
  let r=end.at(end.face,f)+(look.gain??.012);
  const foot=clamp((under+.10-y)/.10,0,1.3);r-=.034*foot*foot;
  r+=.010*smooth(y,under+.08,under+.16)*(1-smooth(y,up-.10,up-.045)); // the full middle of the bumper
  r=mix(r,Math.max(end.flank(clamp(y,.24,up)),.7)+.004-.02*foot*foot,smooth(u,.84,.995)*.92);
  // The E36 nose rolls back sharply just above its rub strip. Fit the
  // shoulder to the panel at the seam, not the widest point below it.
  const edge=end.at(end.edge,f);
  const shoulder=look.seam?mix(edge,clamp(end.body(f,up),edge-.060,edge),1-smooth(u,.76,.93)):edge;
  r=mix(r,shoulder+.001,smooth(y,up-mix(.055,.10,smooth(u,.8,1)),up-.004));
  // A bumper that reaches above the arch ends on the open wing, level with it.
  return look.flush?mix(r,end.body(f,y)+.003,smooth(u,.80,.97)*smooth(y,look.flush-.08,look.flush)):r;
 }
 /** On the measured skin down to the height `hug`, from there drawn in towards the lower edge. */
 function hugged(s,y,f){
  const u=Math.abs(s)/L,level=v=>end.body(f,Math.min(highest(s)-.004,Math.max(v,look.hug))),low=clamp((look.hug-y)/(look.hug-under),0,1);
  // Small dents of the old bumper are averaged out.
  let skin=0;for(let i=-3;i<=3;i++)skin+=level(y+i*.016)/7;
  let r=skin>.4?skin:end.at(end.face,f);r+=.002-.045*low*low;
  r=mix(r,Math.max(end.flank(clamp(y,.24,highest(s))),.7)+.003-.012*low*low,smooth(u,.80,.97));
  return mix(r,end.at(end.edge,f)+.001,smooth(u,.72,.88)*smooth(y,highest(s)-.10,highest(s)-.004)); // level with the wing at the seam
 }
 function at(s,y,off=0){
  const [f,q]=turnTo(s,y),r=radius(s,y,f)+off,m=s<0?-1:1;return [m*r*Math.sin(q),y,sign*(centre+r*Math.cos(q))];
 }
 function normal(s,y){
  const e=.006,a=at(s-e,y),b=at(s+e,y),c=at(s,y-e),d=at(s,y+e),u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[d[0]-c[0],d[1]-c[1],d[2]-c[2]];
  let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const l=Math.hypot(...n)||1,p=at(s,y),way=n[0]*p[0]+n[2]*(p[2]-sign*centre)<0?-1/l:1/l;
  return n.map(x=>x*way);
 }
 const lay=(name,poly,off=0,scale=0)=>out.face(mat(name),poly.map(([s,y])=>[at(s,y,off),normal(s,y),s*scale,y*scale]));
 const B=plateAt?plateAt[0]-.016:highest(0)-.17,A=under+.045,level=w=>A+w*(B-A);
 // Openings and patches of another material.
 const holes=both(look.holes).map(h=>{
  const raw=typeof h.shape==='function'?h.shape({A,B,H:B-A,L,k,top:highest(0),under}):h.shape.map(([s,w])=>[s*k,level(w)]);
  let p=rounded(raw,h.round??.022,fine?4:2);if(h.flip)p=wound(p.map(([s,y])=>[-s,y]));
  return {...h,p,box:bounds(p)};
 });
 // Exhaust positions are in chassis coordinates. Invert the curved diffuser at each
 // height so the clearance stays even around oval tips and towards the corners.
 const pipes=[],ports=[],diffuser=holes[0];
 function unroll(x,y){
  let a=0,b=L*.85;
  for(let i=0;i<15;i++){
   const mid=(a+b)/2;
   if(at(mid,y,-diffuser.deep)[0]<Math.abs(x))a=mid;else b=mid;
  }
  return Math.sign(x)*(a+b)/2;
 }
 for(const o of both(look.pipes)){
  const x=(o.flip?-1:1)*o.at[0],rx=o.r||.036,ry=o.ry||rx,y=under+ry-.008;
  const z=at(unroll(x,y),y,-diffuser.deep)[2]+(o.out??.046),n=fine?32:10;
  // Roll the polished lip back into a soot-darkened bore. The slight slash
  // cut lets the upper edge follow the slope of the bumper.
  const ring=(inset,d)=>Array.from({length:n+1},(_,i)=>{
   const a=2*pi*i/n,v=(ry-inset)*Math.sin(a);
   return [x+(rx-inset)*Math.cos(a),y+v,z+d+v*.17];
  });
  out.loft(mat('steel'),fine?[ring(0,-.15),ring(0,-.003),ring(.0006,-.001),ring(.002,0),ring(.0036,-.001),ring(.004,-.005)]:[ring(0,-.15),ring(0,0),ring(.004,0)]);
  if(fine)out.loft(mat('soot'),[ring(.004,-.005),ring(.005,-.026),ring(.007,-.055)]);
  out.loft(mat('dark'),[fine?ring(.007,-.055):ring(.004,0),ring(.009,-.092)]);
  out.solid(mat('dark'),new T.CircleGeometry(1,n).scale(rx-.008,ry-.008,1).translate(x,y,z-.084));
  pipes.push([x,y,z,rx-.004,ry-.004]);
 }
 // Neighbouring twins share a single rounded opening.
 for(const [x,y, ,rx,ry] of pipes.slice().sort((a,b)=>a[0]-b[0])){
  const last=ports.at(-1);
  if(last&&x-last.right<rx+last.rx+.036)last.right=x;
  else ports.push({left:x,right:x,y,rx,ry});
 }
 const cuts=ports.map(({left,right,y,rx,ry})=>{
  // The cut reaches the lower edge. Its closing segment is only for clipping.
  const p=[],n=fine?6:3;
  for(const side of [1,-1])for(let i=0;i<=n;i++){
   if(left===right&&side<0&&i===0)continue;
   const a=pi*.5*(side>0?i/n:1-i/n),x=(side>0?right:left)+side*(rx+.020)*Math.cos(a),v=y+(ry+.019)*Math.sin(a);
   p.push([unroll(x,v),v]);
  }
  p.unshift([p[0][0]+.005,under]);
  p.push([p.at(-1)[0]-.005,under]);
  return {p,box:bounds(p),deep:.12,fill:'dark',rim:'black',port:true};
 });
 if(cuts.length){
  // Leave room for the rolled edge and keep the vertical fins clear.
  const width=Math.max(...cuts.flatMap(c=>[-c.box[0],c.box[1]]))+.025;
  const high=Math.max(...cuts.map(c=>c.box[3]))+.016;
  const [,b,bottom,top]=diffuser.box;
  diffuser.p=diffuser.p.map(([x,y])=>[x*Math.max(1,width/(b-.07)),under+(y-bottom)*(Math.max(high,top)-under)/(top-bottom)]);
  // Start at the right end of the bottom edge and finish at the left.
  const start=diffuser.p.findIndex(([x,y])=>y===under&&x>0);
  diffuser.p.push(...diffuser.p.splice(0,start));
  diffuser.box=bounds(diffuser.p);
  holes.unshift(...cuts);
 }
 if(!look.keep){
  const N=2*Math.ceil(L/(fine?.042:.075)),M=fine?16:9;
  for(let i=0;i<N;i++)for(let j=0;j<M;j++){
   if(!j&&i%5===4)yield;
   const a=-L+2*L*i/N,b=-L+2*L*(i+1)/N,y=(s,t)=>under+(highest(s)-under)*t/M;
   let cells=[[[a,y(a,j)],[b,y(b,j)],[b,y(b,j+1)],[a,y(a,j+1)]]];
   for(const h of holes){
    if(apart(bounds(cells[0]||[[9,9]]),h.box)&&cells.length===1)continue;
    cells=cells.flatMap(c=>{if(apart(bounds(c),h.box))return [c];const [rest,inner]=punch(c,h.p);if(inner)lay(h.fill,inner,-h.deep,h.fill==='comb'?h.cell||22:h.fill==='carbon'?18:0);return inner?rest:[c]});
   }
   for(const c of cells)lay(look.skin||'paint',c);
  }
 }
 // The replacement bumper covers the stock washer caps.
 if(look.washers&&fine)for(const side of [-1,1]){
  const loop=rounded([[.608,.552],[.697,.559],[.697,.517],[.608,.510]],.008,4);
  const border=d=>[...loop,loop[0]].map(([x,y])=>at(side*(.652+(x-.652)*(1-d/.045)),.534+(y-.534)*(1-d/.021),.0025));
  out.loft(mat('black'),[border(0),border(.002)]);
 }
 for(const h of holes){
  yield;
  // The rim: a narrow rounded edge in paint or trim, then a dark wall down to the bottom of the opening.
  const [s0,s1,y0,y1]=h.box,ms=(s0+s1)/2,my=(y0+y1)/2,ring=[];
  const open=h.port||(h===diffuser&&cuts.length>0);
  h.p.forEach((a,i)=>{
   if(open&&i===h.p.length-1)return;
   const b=h.p[(i+1)%h.p.length],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/(fine?.045:.10)));
   for(let q=0;q<n;q++)ring.push([mix(a[0],b[0],q/n),mix(a[1],b[1],q/n)]);
  });
  ring.push(open?h.p.at(-1):ring[0]);
  const inset=(d,off)=>ring.map(([s,y])=>{
   const w=(s1-s0)/2,base=open?under:my;
   return at(ms+(s-ms)*(1-d/w),base+(y-base)*(1-d/(y1-base)),off);
  });
  if(h.port){
   const d=-diffuser.deep;
   if(fine)out.loft(mat('black'),[inset(-.003,d-.002),inset(-.001,d+.002),inset(.002,d+.003),inset(.004,d)]);
   out.loft(mat('dark'),[inset(fine?.004:0,d),inset(.004,-h.deep)]);
   continue;
  }
  const edge=Math.min(.012,h.deep*.6);
  out.loft(mat(h.rim||look.skin||'paint'),[inset(0,0),inset(.004,-edge*.30),inset(.0075,-edge)]);
  if(h.deep>.012)out.loft(mat('dark'),[inset(.0075,-edge),inset(.008,-h.deep)]);
  if(h.frame){const o=h.frameWide||.008;out.loft(mat(h.frame),[inset(-o,.0005),inset(-o*.8,.005),inset(-.001,.005),inset(.002,-.004)])}
  // Slats across it, each following the curve of the bumper.
  const across=y=>{const hit=[];h.p.forEach((a,i)=>{const b=h.p[(i+1)%h.p.length];if(a[1]<y!==b[1]<y)hit.push(a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]))});return hit.length>1?[Math.min(...hit)+.004,Math.max(...hit)-.004]:null};
  if(h.slats&&fine)for(let i=1;i<=h.slats;i++){
   const y=mix(y0,y1,i/(h.slats+1)),span=across(y);if(!span)continue;
   const n=Math.max(2,Math.ceil((span[1]-span[0])/.06)),row=(dy,off)=>Array.from({length:n+1},(_,q)=>at(mix(...span,q/n),y+dy,off));
   const t=h.slatWide||.007;out.loft(mat(h.slat||'black'),[row(-t,-h.deep),row(-t*.7,-.012),row(t*.5,-.010),row(t,-h.deep)],true);
  }
  for(const s of h.posts||[]){ // upright fins
   const x=h.flip?-s*k:s*k;if(x<s0+.01||x>s1-.01||cuts.some(c=>x>c.box[0]-.01&&x<c.box[1]+.01))continue;
   const col=(dx,off)=>[0,.25,.5,.75,1].map(q=>at(x+dx,mix(y0+.004,y1-.004,q),off));out.loft(mat(h.slat||'black'),[col(-.004,-h.deep),col(-.004,h.stand||-.008),col(.004,h.stand||-.008),col(.004,-h.deep)],true);
  }
 }
 const steps=fine?44:20,sweep=(from,to,call,n=cuts.length?Math.ceil(steps*(to-from)/(2*L)):steps)=>Array.from({length:n+1},(_,i)=>call(mix(from,to,i/n)));
 // Split the undertray and lower lip at the same two sides of each arch.
 const spans=reach=>[...cuts.map(c=>c.box[0]),reach].map((right,i)=>[i?cuts[i-1].box[1]:-reach,right]);
 if(!look.keep){
  // Closed below, along the seam above and in both arches.
  const pull=(s,y,d)=>at(s,y,-d);
  for(const [a,b] of spans(L)){
   const row=(dy,d)=>sweep(a,b,s=>pull(s,under+dy,d));
   out.loft(mat('dark'),[row(0,0),row(.012,.05),row(.03,.34)]);
  }
  out.loft(mat(look.skin||'paint'),[sweep(-L,L,s=>at(s,highest(s))),sweep(-L,L,s=>pull(s,highest(s)+.002,look.returnDepth??.018))]);
  for(const m of [-1,1]){const col=d=>Array.from({length:9},(_,i)=>{const p=at(m*L,mix(under,highest(L),i/8));return [p[0]-m*d,p[1],p[2]]});out.loft(mat('dark'),[col(0),col(.10)])}
 }
 const {lip}=look;
 if(lip){
  // A blade along the lower edge, deepest in the middle or, with `corners`, at both ends.
  const reach=L*(lip.reach??.94),grow=s=>(1-smooth(Math.abs(s)/reach,.86,1))*(lip.split?smooth(Math.abs(s),...lip.split):lip.corners?mix(.35,1,smooth(Math.abs(s),.30,.62)):1),h=lip.high??.016,y=under+(lip.up??0);
  for(const [a,b] of spans(reach)){
   const edge=(dy,off)=>sweep(a,b,s=>{const g=grow(s),p=at(s,Math.max(under,y+.02),0),n=normal(s,y+.06),l=Math.hypot(n[0],n[2])||1,o=mix(-.012,off,g);return [p[0]+n[0]/l*o,y+dy*mix(.4,1,g),p[2]+n[2]/l*o]});
   out.loft(mat(lip.mat||'black'),[edge(h+.022,-.012),edge(h+.004,lip.out*.55),edge(h*.8,lip.out*.92),edge(h*.45,lip.out),edge(0,lip.out*.9),edge(-.002,-.05)]);
  }
 }
 for(const o of look.lines||[]){
  const y=s=>o.above!=null?level(o.above)+(o.climb||0)*smooth(Math.abs(s),.3,.8):highest(s)-o.below,reach=L*(o.reach??.97),row=(dy,off)=>sweep(-reach,reach,s=>{const e=1-smooth(Math.abs(s)/reach,.97,1);return at(s,y(s)+dy*mix(.5,1,e),off*e-.001)});
  const t=o.wide/2,d=o.out||.004;out.loft(mat(o.mat),[row(-t,0),row(-t*.8,d),row(t*.8,d),row(t,0)]);
 }
 const placed=(s,y,off)=>{const p=at(s,y,off),n=normal(s,y);return new T.Matrix4().compose(new T.Vector3(...p),new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(...n)),new T.Vector3(1,1,1))};
 for(const o of both(look.lamps)){
  const s=(o.flip?-1:1)*o.at[0]*k,y=level(o.at[1]),m=placed(s,y,-(o.deep??.022)),n=fine?22:10,r=o.r||.040;
  if(o.projector){
   // A recessed lens and separate reflector rim behind the rubber surround.
   out.solid(mat('dark'),new T.CircleGeometry(r*1.15,n).translate(0,0,.003),m);
   out.solid(mat('black'),new T.TorusGeometry(r*1.05,r*.12,5,n).translate(0,0,.004),m);
   out.solid(mat('lens'),new T.TorusGeometry(r*.752,r*.154,6,n).translate(0,0,.004),m);
   out.solid(mat('gloss'),new T.SphereGeometry(r*.607,n,fine?6:3,0,2*pi,0,pi/2).rotateX(pi/2).scale(1,1,.43).translate(0,0,.005),m);
   continue;
  }
  out.solid(mat('dark'),new T.CylinderGeometry(r*1.12,r*1.12,.03,n,1,true).rotateX(pi/2),m);
  out.solid(mat('lens'),new T.SphereGeometry(r*2.1,n,fine?5:3,0,2*pi,0,.49).rotateX(pi/2).translate(0,0,-r*1.86),m);
  out.solid(mat(o.ring||'chrome'),new T.TorusGeometry(r,.0035,fine?6:4,n),m);
 }
 for(const o of both(look.marks)){ // small reflectors
  const s=(o.flip?-1:1)*o.at[0]*k,y=o.high!=null?under+o.high:level(o.at[1]),w=(o.wide||.13)/2,t=(o.tall||.018)/2,row=(dy,off)=>Array.from({length:7},(_,i)=>at(s-w+2*w*i/6,y+dy,off));
  out.loft(mat(o.mat||'glow'),[row(-t,-.001),row(-t*.8,.005),row(t*.8,.005),row(t,-.001)]);
 }
 /** How far out the bumper stands behind a plate at these heights. */
 const shelf=(y0,y1)=>Math.max(...[-.26,-.13,0,.13,.26].flatMap(s=>[y0,(y0+y1)/2,y1].map(y=>at(s,y)[2]*sign)));
 return {at,radius,under,pipes,shelf};
}

function sillsOf(out,mat,side,look,fine){
 const n=fine?34:14,foot=side.foot,skin=look.mat||'paint',{out:reach=.026,drop=.018}=look;
 for(const m of [-1,1]){
  const row=(off,y)=>Array.from({length:n+1},(_,i)=>{const z=mix(side.from-.01,side.to+.01,i/n),e=smooth(Math.min(z-side.from+.01,side.to+.01-z),0,.09);return [m*(side.x(z,Math.max(y,foot))+(off<0?off:off*mix(.25,1,e))),y,z]});
  const rows=look.blade?[row(-.01,foot+.012),row(reach*.9,foot-.002),row(reach,foot-.009),row(reach*.9,foot-.016),row(-.08,foot-.014)]
   :[row(-.004,foot+.135),row(.003,foot+.125),row(reach*.55,foot+.095),row(reach*.92,foot+.055),row(reach,foot+.020),row(reach*.86,foot-drop*.4),row(reach*.55,foot-drop),row(-.09,foot-drop+.004)];
  out.loft(mat(skin),rows);
  if(look.trim)out.loft(mat(look.trim),[row(reach*.9,foot-drop*.25),row(reach+.012,foot-drop*.6),row(reach+.012,foot-drop-.004),row(-.05,foot-drop-.005)],true);
  // Closed towards both wheels.
  for(const i of [0,n]){const p=rows.map(r=>r[i]);out.loft(mat(skin),[p,p.map(([x,y,z])=>[m*(Math.abs(p[0][0])-.03),y,z])])}
 }
}
function spoilerOf(out,mat,tail,look,fine){
 const n=fine?36:14,w=Math.min(look.wide??.60,tail.wide),{high=.028,mat:name='paint'}=look;
 const row=(dz,dy)=>Array.from({length:n+1},(_,i)=>{const x=mix(-w,w,i/n),e=1-smooth(Math.abs(x)/w,.80,1),[z,y]=tail.at(x);return [x,y+(dy>0?dy*mix(.12,1,e):dy),z+dz*(dz>0?mix(.2,1,e):1)]});
 if(look.roof){const long=look.long??.09;out.loft(mat(name),[row(-.10,.002),row(-.05,.010),row(0,.013),row(long*.6,.006),row(long,-.006)]);out.loft(mat(look.under||'black'),[row(long,-.006),row(long*1.0,-.020),row(.01,-.040),row(-.05,-.05)],true)}
 else out.loft(mat(name),[row(-.085,-.001),row(-.055,high*.22),row(-.022,high*.70),row(.006,high),row(.012,high*.93),row(.008,high*.55),row(-.004,-.012),row(-.012,-.03)]);
}

// --- badges
const letters=(g,text,x,y,size,fill,edge,style='italic 900')=>{g.font=style+' '+size+'px Arial';g.textAlign='center';g.textBaseline='middle';if(edge){g.lineWidth=size*.10;g.strokeStyle=edge;g.lineJoin='round';g.strokeText(text,x,y)}g.fillStyle=fill;g.fillText(text,x,y)};
const drawings={
 m(g){[['#6fb7e6',0],['#1d3f86',1],['#c8102e',2]].forEach(([c,i])=>{g.fillStyle=c;g.beginPath();g.moveTo(26+i*24,92);g.lineTo(56+i*24,8);g.lineTo(78+i*24,8);g.lineTo(48+i*24,92);g.fill()});letters(g,'M',176,54,104,'#e3e8eb','#30363b')},
 text:t=>g=>letters(g,t,128,54,t.length>7?46:t.length>5?50:t.length>3?70:t.length>2?88:96,'#e3e8eb','#262b30'),
 red:t=>g=>letters(g,t,128,54,t.length>2?88:96,'#e01b22','#3a0709'),
 sport:t=>g=>{
  g.beginPath();g.moveTo(12,89);g.lineTo(42,14);g.lineTo(141,14);g.lineTo(111,89);g.closePath();
  g.lineWidth=7;g.strokeStyle='#cbd1d7';g.stroke();g.fillStyle='#ca1522';g.fill();
  letters(g,t,158,56,95,'#edf1f4','#383a3c');
 },
 perf(g){drawings.m(g)}
};
function*badge(out,mats,list,sign,[x,y],what,wide=.112){
 const e=.02,z=yield*spot(list,sign,x,y);if(z===null)return;
 const zx=(yield*spot(list,sign,x+e,y))??z,zy=(yield*spot(list,sign,x,y+e))??z,n=new T.Vector3(-(zx-z)/e*1,-(zy-z)/e*1,1);if(sign<0)n.negate();
 if(Math.abs(n.x)>.9||Math.abs(n.y)>1.2)n.set(0,0,sign);n.normalize();
 const right=new T.Vector3(sign,0,0),up=new T.Vector3().crossVectors(n,right).normalize();right.crossVectors(up,n);
 const g=new T.PlaneGeometry(wide,wide*.39),m=new T.Matrix4().makeBasis(right,up,n).setPosition(x+n.x*.006,y+n.y*.006,z+n.z*.006),key=what.join();
 mats[key]??=(()=>{const draw=what[0]==='m'?drawings.m:drawings[what[0]](what[1]),map=picture('badge '+key,256,104,draw,false),b=map?new T.MeshBasicMaterial({map}):plain(0xdddddd);b.transparent=true;b.defines={NO_SNOW:1};b.name='badge';return b})();
 out.solid(mats[key],g,m);
}

// --- the kits
const box=(s0,s1,w0,w1,lean=0)=>[[s0,w0],[s1,w0],[s1-lean,w1],[s0+lean,w1]];
const middle=(half,w0,w1,lean=.05)=>[[-half,w0],[half,w0],[half-lean,w1],[-half+lean,w1]];
/** An intake at the corner whose inner edge runs beside the slanting end of the middle one. */
const corner=(from,to,w0,w1,lean=.05)=>[[from,w0],[to,w0+.04],[to-.035,w1],[from-lean+.01,w1-.16]];
const comb3=(half,sides={},centre={})=>[{one:true,shape:middle(half,0,1),fill:'comb',deep:.034,round:.030,...centre},{shape:corner(half+.075,.775,.0,1.32),fill:'comb',deep:.034,round:.034,...sides}];
/** The black foot of a rear bumper with its fins. Heights are metres over the lower edge. */
const diffuser=(half,high=.115,{fill='black',posts=[.12,.24],lean=.07}={})=>({one:true,round:.018,fill,deep:.012,rim:'black',slat:fill==='carbon'?'carbon':'black',posts:posts?[...posts.map(s=>-s),0,...posts]:[],stand:.012,
 shape:({under,k})=>[[-half*k,under+.004],[half*k,under+.004],[(half-lean)*k,under+high],[(-half+lean)*k,under+high]]});
const red={mat:'red',wide:.007,out:.0035},twin=(x,y=.058,r=.036,gap=.086)=>[{at:[x,y],r},{at:[x+gap,y],r}],reflex=(high=.20,x=.62)=>[{at:[x,0],high,wide:.15}];
const m3={front:{gain:.014,drop:-.012,holes:comb3(.40,{posts:[.60]}),lip:{out:.022,high:.012,mat:'black'}},
 rear:{gain:.012,holes:[diffuser(.62,.13)],pipes:twin(.40),marks:reflex(.225)},sills:{},badge:['m']};
const gti={front:{gain:.012,drop:-.018,holes:[{one:true,shape:middle(.40,.0,.94),fill:'comb',deep:.03},{shape:corner(.475,.765,.04,1.16),fill:'comb',deep:.03,round:.034}],lamps:[{at:[.625,.56],r:.040}],lip:{out:.034,high:.030,mat:'black'},lines:[{...red,below:.036,reach:.44,out:.005}]},
 rear:{gain:.010,holes:[diffuser(.52,.10,{posts:[.10,.20]})],pipes:[{one:true,at:[-.43,.05],r:.034},{one:true,at:[-.35,.05],r:.034}],lines:[{...red,below:.045,reach:.93}],marks:reflex(.17)},sills:{trim:'black'}};
const big3={front:{gain:.016,drop:-.014,holes:[{one:true,shape:middle(.325,-.02,1,.03),round:.030,fill:'dark',deep:.04,slats:3},{shape:corner(.395,.775,-.02,1.24,.03),round:.034,fill:'dark',deep:.04,slats:3}],lip:{out:.016,high:.012,mat:'paint'}},
 rear:{gain:.014,holes:[diffuser(.34,.135,{posts:[.17,.25],lean:.05})],pipes:[{at:[.052,.066],r:.043}],marks:reflex(.18)},sills:{}};
const rline={front:{gain:.012,drop:-.012,holes:[{one:true,shape:middle(.385,0,1),fill:'dark',deep:.034,slats:3},{shape:corner(.465,.785,.04,1.14),round:.030,fill:'gloss',deep:.028,slats:2,slat:'satin',slatWide:.005}],lamps:[{at:[.665,.58],r:.032}],lip:{out:.022,high:.014,mat:'gloss'}},
 rear:{gain:.012,holes:[diffuser(.60,.11)],pipes:[{at:[.45,.052],r:.040}],marks:reflex(.20)},sills:{trim:'gloss'}};
const rs={front:{gain:.018,drop:-.014,holes:comb3(.42,{shape:corner(.50,.80,-.05,1.55),cell:26},{cell:26}),lip:{out:.020,high:.012,mat:'paint'}},
 rear:{gain:.016,holes:[diffuser(.66,.135,{posts:[.10,.20,.30]})],pipes:[{at:[.47,.066],r:.060,ry:.044}],marks:reflex(.225)},sills:{}};
const looks={
 gc8:{rally:gti},gsx:{street:{...gti,rear:{...gti.rear,flush:.58}}},
 c5:{track:{...gti,front:{...gti.front,lines:[]},rear:{...gti.rear,lines:[],pipes:twin(.055,.055,.037,.092)}}},
 civic:{eg:{front:gti.front,sills:gti.sills,rear:{gain:.01,holes:[diffuser(.55,.132,{posts:[.12,.24]})],pipes:[{one:true,at:[.43,.055],r:.055,out:.038}]}}},
 e36:{m:{...m3,front:{...m3.front,seam:s=>.498+.022*smooth(s,.26,.45)+.004*smooth(s,.55,.80),returnDepth:.060,
  holes:[{one:true,shape:middle(.47,.0,1,.03),fill:'dark',deep:.036,slats:3},{shape:box(.54,.735,.12,.95,.01),fill:'comb',deep:.03}],lip:{out:.034,high:.018,mat:'black'},lines:[{mat:'black',wide:.032,out:.009,below:.058}]},
  rear:{...m3.rear,holes:[diffuser(.50,.105)],pipes:[{one:true,at:[-.41,.055],r:.036},{one:true,at:[-.325,.055],r:.036}],lines:[{mat:'black',wide:.034,out:.006,below:.034}]},boot:{high:.026}}},
 bmw:{m:{...m3,front:{...m3.front,holes:comb3(.40,{shape:corner(.475,.765,.0,1.18)}),lamps:[{at:[.62,.62],r:.036}]},boot:{high:.020}},
  csl:{...m3,front:{...m3.front,holes:[{one:true,shape:middle(.44,-.05,1.04),fill:'comb',deep:.036},{one:true,shape:({A,H,k})=>Array.from({length:14},(_,i)=>{const a=i/14*2*pi;return [-.625*k+.046*Math.cos(a),A+H*.62+.046*Math.sin(a)]}),round:.001,fill:'dark',deep:.05}],lip:{out:.045,high:.014,mat:'carbon',corners:true}},
   rear:{...m3.rear,holes:[diffuser(.62,.135,{fill:'carbon'})]},boot:{high:.050,mat:'paint'},sills:{trim:'carbon'}}},
 e46t:{m:{...m3,front:{...m3.front,holes:comb3(.40,{shape:corner(.475,.765,.0,1.18)}),lamps:[{at:[.62,.62],r:.036}]},roof:{long:.07}}},
 e91:{m:{...m3,rear:{...m3.rear,holes:[diffuser(.58,.12)],pipes:[{at:[.45,.055],r:.040}]},roof:{long:.07}}},
 e90:{m:{...m3,boot:{high:.024}}},
 e39:{m:{...m3,front:{...m3.front,holes:comb3(.42,{shape:corner(.495,.80,.0,1.2)}),lamps:[{at:[.66,.62],r:.036}]},boot:{high:.024}}},
 m4:{mperf:{front:{keep:true,lip:{out:.050,high:.016,mat:'carbon',up:.0}},sills:{blade:true,out:.040,mat:'carbon'},boot:{high:.052,mat:'carbon',wide:.64},badge:['m']}},
 m5e60:{karbons:{front:{keep:true,lip:{out:.045,high:.016,mat:'carbon',up:.0}},sills:{blade:true,out:.036,mat:'carbon'},boot:{high:.040,mat:'carbon',wide:.60}}},
 golf:{gti:{...gti,roof:{long:.10},badge:['red','GTI']},r:{...big3,roof:{long:.12},badge:['text','R32']}},
 golf3:{gti:{...gti,front:{...gti.front,lines:[{mat:'black',wide:.046,out:.008,below:.036},{...red,below:.036,out:.0115}]},rear:{...gti.rear,lines:[{mat:'black',wide:.050,out:.008,below:.040},{...red,below:.040,out:.0115}]},roof:{long:.09,mat:'black'},badge:['red','GTI']},
  r:{...big3,roof:{long:.11},badge:['text','R']}},
 bora:{gli:{...gti,boot:{high:.024},badge:['red','GLI']},r:{...big3,boot:{high:.030},badge:['text','R']}},
 passat:{rline:{...rline,boot:{high:.024},badge:['text','R-Line']}},
 b6:{rline:{...rline,roof:{long:.06},badge:['text','R-Line']},r:{...big3,rear:{...big3.rear,holes:[diffuser(.62,.125)],pipes:twin(.42,.058,.036)},roof:{long:.08},badge:['text','R36']}},
 audi80:{rs:{...rs,front:{...rs.front,holes:[{one:true,shape:middle(.44,-.05,1,.02),fill:'comb',deep:.036,cell:26},{shape:box(.52,.77,.0,1.0,.012),fill:'gloss',deep:.02,slats:1}],lamps:[{at:[.645,.5],r:.036}]},boot:{high:.026},badge:['red','RS2']}},
 s4:{rs:{...rs,roof:{long:.07},badge:['red','RS4']}},
 a4:{
  sline:{
   front:{washers:true,gain:.009,drop:-.006,holes:[
    {one:true,shape:middle(.342,.11,1,-.022),fill:'dark',deep:.036,round:.021,slats:4,slat:'gloss',slatWide:.004,frame:'satin',frameWide:.004},
    {shape:corner(.393,.744,.08,1.04,-.013),round:.023,fill:'dark',deep:.032,slats:3,slatWide:.005}],
    lamps:[{at:[.608,.506],r:.039,deep:.009,projector:true}],lip:{out:.023,high:.024,mat:'paint',up:.008}},
   sills:{out:.020},rear:{gain:.01,holes:[diffuser(.69,.111,{posts:null})],pipes:[{at:[.49,.053],r:.037}],lines:[{mat:'gloss',wide:.004,below:.211}]},badge:['text','S line']},
  sport:{
   front:{washers:true,gain:.014,drop:-.007,holes:[
    {one:true,shape:middle(.342,.03,1.01,-.014),fill:'dark',deep:.024,round:.020,slats:4,slat:'grille',slatWide:.004,frame:'satin',frameWide:.009,posts:[-.285,-.228,-.171,-.114,-.057,0,.057,.114,.171,.228,.285]},
    {shape:corner(.404,.759,.057,1.20,-.009),round:.026,fill:'dark',deep:.045,slats:2,slat:'gloss',slatWide:.007}],
    lamps:[{at:[.64,.55],r:.046,deep:.01,projector:true}],lip:{out:.012,high:.016,mat:'paint'}},
   rear:{gain:.016,holes:[diffuser(.705,.127,{posts:null})],pipes:twin(.431,.061,.038),lines:[{mat:'black',wide:.005,below:.219}]},
   sills:{out:.022},roof:{long:.061},badge:['sport','S4']},
  rs:{...rs,front:{...rs.front,washers:true,holes:comb3(.347,{shape:corner(.423,.772,.016,1.36),cell:27},{cell:28}),lip:{out:.026,high:.021,mat:'carbon'}},
   rear:{...rs.rear,holes:[diffuser(.706,.137,{fill:'carbon',posts:[.166,.315]})],pipes:[{at:[.518,.066],r:.064,ry:.042}]},
   roof:{long:.088},sills:{trim:'black'},badge:['red','RS']}},
 tt:{sline:{...rline,front:{...rline.front,holes:comb3(.40),lamps:[],lip:{out:.022,high:.014,mat:'satin'}},sills:{trim:'satin'},rear:{...rline.rear,holes:[diffuser(.50,.11)],pipes:[{at:[.30,.10],r:.040}]},badge:['text','S line']},
  rs:{...rs,rear:{...rs.rear,holes:[diffuser(.58,.13)],pipes:[{at:[.36,.066],r:.058,ry:.044}]},badge:['red','RS']}},
 superb:{sport:{...rline,front:{...rline.front,holes:comb3(.44,{},{}),lamps:[],lip:{out:.026,high:.016,mat:'gloss'}},rear:{...rline.rear,holes:[diffuser(.70,.12)],pipes:[{at:[.55,.055],r:.060,ry:.030}]},boot:{high:.026,mat:'gloss'},badge:['text','Sport']},
  rs:{...rs,rear:{...rs.rear,holes:[diffuser(.74,.13)],pipes:[{at:[.55,.062],r:.060,ry:.040}]},boot:{high:.026},badge:['red','RS']}},
 xc60:{rdesign:{...rline,front:{...rline.front,holes:[{one:true,shape:middle(.42,0,1),fill:'comb',deep:.034},{shape:corner(.50,.80,.0,1.2),round:.030,fill:'gloss',deep:.028,slats:2,slat:'satin',slatWide:.005}],lamps:[],lip:{out:.026,high:.022,mat:'satin'}},rear:{...rline.rear,holes:[diffuser(.62,.13,{posts:null})],pipes:[{at:[.52,.060],r:.066,ry:.038}],lip:{out:.012,high:.012,mat:'satin'}},sills:{trim:'satin'},badge:['text','R-Design']}},
 cls500:{amg:{front:{gain:.012,drop:-.012,holes:[{one:true,shape:middle(.40,-.1,1),fill:'comb',deep:.034},{shape:corner(.485,.81,-.1,1.7),round:.034,fill:'comb',deep:.034,slats:1,slat:'satin',slatWide:.008}],lip:{out:.022,high:.012,mat:'paint'}},
  rear:{gain:.012,holes:[diffuser(.70,.13)],pipes:[{at:[.50,.062],r:.040,ry:.034},{at:[.595,.062],r:.040,ry:.034}],marks:reflex(.215)},sills:{},boot:{high:.022},badge:['text','AMG']}}
};
looks.golf3t=looks.golf3;
// The M package from before the facelift: wide openings that run down towards the middle, fog lamps in their outer corners.
// The sills of the model already have the right shape. The black trim and the dark windows are in touring.js.
looks.e91d={m:{front:{bentPlate:true,gain:.013,drop:-.010,holes:[
  {one:true,shape:[[-.235,-.02],[.235,-.02],[.318,.98],[-.318,.98]],fill:'comb',deep:.034,round:.024},
  {shape:[[.335,-.10],[.775,-.02],[.765,1.14],[.425,1.02]],fill:'comb',deep:.034,round:.020}],
  lamps:[{at:[.690,.62],r:.040,deep:.030}],lip:{out:.032,high:.012,mat:'gloss',split:[.33,.40],reach:.93}},
 // The rear follows the skin of the old bumper and ends as high as that one.
 rear:{hug:.50,drop:.058,holes:[{...diffuser(.655,.150,{posts:null,lean:.055}),round:.042}],pipes:[{one:true,at:[-.505,.044],r:.037},{one:true,at:[-.418,.044],r:.037}]}}};
looks.e36ti={m:{front:looks.e36.m.front,sills:m3.sills,rear:{...looks.e36.m.rear,pipes:[{one:true,at:[-.40,.055],r:.036}]},roof:{long:.065}}};
export const drawnKits=looks;
/** Where the badges go: beside the grille and on the boot lid, [x,y] each. */
const badges={zigulis:[[.25,.68],[-.34,.57]],twingo:[[.20,.64],[-.42,.80]],golf3:[[.245,.645],[-.47,.83]],golf:[[.235,.672],[-.42,.79]],bora:[[.23,.66],[-.45,.80]],passat:[[.27,.70],[-.44,.87]],b6:[[.30,.70],[-.33,.86]],bmw:[[.0,0],[-.42,.90]],e46t:[[0,0],[-.42,.90]],e36ti:[[0,0],[-.44,.89]],e36:[[0,0],[-.44,.89]],e91:[[0,0],[-.44,.95]],e90:[[0,0],[-.44,.93]],e39:[[0,0],[-.44,.92]],m4:[[0,0],[-.44,.93]],m5e60:[[0,0],[-.44,.93]],
 audi80:[[.185,.640],[-.24,.90]],a4:[[.222,.684],[-.42,.703]],s4:[[.232,.652],[-.452,.690]],tt:[[-.19,.63],[-.28,.80]],superb:[[-.17,.67],[-.33,.93]],xc60:[[-.25,.85],[-.45,.98]],cls500:[[0,0],[-.46,.86]]};
badges.golf3t=badges.golf3;badges.e91d=badges.e91;

/**
 * Dresses a finished car from cars.js in a kit by its id. Does nothing for a kit the car does not have. The parts hang on the
 * springs like the old ones, so they lean, dent and fall off with them. Returns the new tailpipes for flames.js, or null.
 */
export function*fitKit(car,kind,id,{low=false,number=painted[kind]}={}){
 const look=kitOf(kind,id)&&looks[kind]?.[id];if(!look)return null;
 let paint=null,art=false;car.group.traverse(o=>{if(!paint&&o.material?.userData?.body==='paint')paint=o.material;if(o.material?.userData?.body==='art')art=true});
 // The panels of these cars are pictures without flakes in them. Their colour never changes on the finished car.
 if(art&&paint){const plain=enamel(paint.color.getHex(),460,0x303030);plain.defines={NO_SNOW:1,GOLF_METALLIC:1};plain.name='paint';plain.userData.body='paint';paint=finish(plain,'paint')}
 yield;const list=skins(car),out=heap(),mat=materials(paint),fine=!low;let pipes=null;
 // Badges, spoilers and sills are measured on the untouched car.
 yield;const ends=[yield*endOf(kind,list,car.axles,-1),yield*endOf(kind,list,car.axles,1)];yield;
 if(look.sills)sillsOf(out,mat,yield*sideOf(kind,list,car.axles),look.sills,fine);
 for(const roof of [false,true]){yield;const s=look[roof?'roof':'boot'];if(s)spoilerOf(out,mat,yield*tailOf(kind,list,car.axles,roof),{...s,roof},fine)}
 if(look.badge){yield;bare(car);yield}
 const mats={};if(look.badge)for(const [i,at] of (badges[kind]||[]).entries())if(at[1])yield*badge(out,mats,list,i?1:-1,at,look.badge);
 for(const end of ends){
  const part=end.sign<0?look.front:look.rear;if(!part)continue;
  yield;
  const numbers=platesAt(list,end),made=yield*bumperOf(out,mat,end,part,end.sign<0?numbers||[end.top(0)-.155,end.top(0)-.04]:null,fine);
  yield;
  if(!part.keep){
   yield*strip(list,end,(f,y)=>end.at(end.face,f)-(y<.34?.34:.10));yield;
   carry(list,end,numbers,made,out,mat,number,part.bentPlate);
  }
  if(end.sign>0&&made.pipes.length)pipes=made.pipes;
 }
 yield;const parent=new T.Group();parent.name='Kit '+id;car.chassis.add(parent);
 for(const [m,g] of out.made()){
  const mesh=new T.Mesh(g,m);mesh.name='kit '+(m===paint?'paint':m.name);mesh.receiveShadow=true;mesh.castShadow=mesh.userData.hull=m===paint||m.name==='kit-black';mesh.userData.moves=true;parent.add(mesh);
 }
 return pipes;
}
/** Takes the maker's letters off that the badge of the kit replaces: the triangles that show this part of the emblem picture. */
function bare(car){
 car.group.traverse(o=>{
  const old=o.material?.userData?.old;if(!old||!o.geometry?.attributes.uv)return;
  const g=o.geometry.index?o.geometry.clone():o.geometry.clone().setIndex(Array.from({length:o.geometry.attributes.position.count},(_,i)=>i)),{uv}=g.attributes,ix=g.index.array,[u0,v0,u1,v1]=old,e=.004,keep=[];
  const shown=i=>uv.getX(i)>u0-e&&uv.getX(i)<u1+e&&uv.getY(i)>v0-e&&uv.getY(i)<v1+e;
  for(let i=0;i<ix.length;i+=3)if(!(shown(ix[i])&&shown(ix[i+1])&&shown(ix[i+2])))keep.push(ix[i],ix[i+1],ix[i+2]);
  if(keep.length<ix.length){g.setIndex(keep);o.geometry=g}
 });
}
/** The numbers that are part of these two models. */
const painted={xc60:'XC-60',cls500:'CL-500'};
/** Heights of the number plate on the bumper of this end, null when it is somewhere else. */
function platesAt(list,end){
 let lo=9,hi=-9;const p=new T.Vector3();
 for(const skin of list)if(plated(skin)){const at=skin.mesh.geometry.attributes.position;for(let i=0;i<at.count;i++){p.fromBufferAttribute(at,i).applyMatrix4(skin.into);if(p.z*end.sign>0){lo=Math.min(lo,p.y);hi=Math.max(hi,p.y)}}}
 return hi>0&&(lo+hi)/2<end.top(0)+.02?[lo,hi]:null;
}
/** Brings the number plate forward onto the new bumper, on a holder. A model with its number painted on gets a new plate. */
function carry(list,end,numbers,made,out,mat,number,bent){
 const {sign}=end;
 if(!numbers){
  if(sign>0||list.some(plated))return;
  const y=end.top(0)-.098,z=sign*(made.shelf(y-.056,y+.056)+.012);out.solid(plate(number),new T.PlaneGeometry(.52,.112),new T.Matrix4().makeRotationY(pi).setPosition(0,y,z));return holder(y,z);
 }
 const p=new T.Vector3(),back=new T.Matrix4();
 const each=call=>{for(const skin of list)if(plated(skin)){const at=skin.mesh.geometry.attributes.position;back.copy(skin.into).invert();for(let i=0;i<at.count;i++){p.fromBufferAttribute(at,i).applyMatrix4(skin.into);if(p.z*sign>0)call(at,i)}at.needsUpdate=true;skin.mesh.geometry.computeBoundingSphere();skin.mesh.geometry.boundingBox=null}};
 const middle=(numbers[0]+numbers[1])/2,want=sign*(made.shelf(...numbers)+(bent?.008:.012));
 if(bent){
  // A thin holder that follows the curve of the bumper, with the plate on it.
  const reach=s=>made.at(s,middle)[2]*sign,fall=.85*(reach(0)-(reach(.26)+reach(-.26))/2)/.26**2,on=x=>want-sign*fall*x*x;
  each((at,i)=>{p.z=on(p.x);p.applyMatrix4(back);at.setXYZ(i,p.x,p.y,p.z)});
  const g=new T.BoxGeometry(.532,.122,.006,12),q=g.attributes.position;for(let i=0;i<q.count;i++)q.setXYZ(i,q.getX(i),q.getY(i)+middle,q.getZ(i)+on(q.getX(i))-sign*.0042);
  g.computeVertexNormals();out.solid(mat('black'),g);return;
 }
 each((at,i)=>{p.z=want;p.applyMatrix4(back);at.setXYZ(i,p.x,p.y,p.z)});holder((numbers[0]+numbers[1])/2,want);
 function holder(y,z){out.solid(mat('black'),new T.BoxGeometry(.536,.124,.05),new T.Matrix4().makeTranslation(0,y,z-sign*.029))}
}
