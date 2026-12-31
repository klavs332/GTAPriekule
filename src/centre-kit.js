// Parts for blocks of flats that are modelled one by one after the real house: walls with openings cut
// into them, windows, doors, balconies, loggias, roofs and chimneys. The blocks themselves are in
// centre-dzirnavu.js, centre-vainodes.js and centre-uzvaras.js. Metres throughout, y is the height above the sea
// as H() gives it. Nothing here is a photograph.
import * as T from 'three';
import {H} from './height.js';
import {blockGeometry as geometry,flatFinish} from './flats.js';
import {registerFences} from './town.js';
import {seldom} from './seldom.js';
import {release} from './number-list.js';
import {onWall,sharedFace} from './shared-corners.js';

/** The finishes in the canvas of flats.js. Every one is multiplied by a colour. */
export const TILE={plain:0,brick:1,plaster:2,sheet:3,win:4,winTwo:5,winBlind:6,winSide:7,winTwoBlind:8,winWood:9,winDark:10,slats:11,doorGreen:12,doorBrown:13,stain:15};
const UNIT={brick:2.13,plaster:3.15,sheet:3,slats:2.4,stain:3,plain:3}; // metres of wall in one tile
const tileOf=t=>typeof t==='number'||Array.isArray(t)?t:TILE[t]??0; // four numbers are a pane, see paneCell() in surfaces.js
const IRON=0x505456,CEMENT=0xb2aba1,BLACK=0x2b2f30;

/**
 * k=blockKit(b) with `b` from town.buildings.
 *  k.wall(i)            the wall over edge i of the outline (b.p[i] to b.p[i+1]), x runs 0..L from left to right SEEN FROM OUTSIDE
 *  k.wallBetween(p,q)   the same between any two points; outside is on the right-hand side when walking from p to q seen
 *                       from above with north up (so p is on the left for somebody who looks at the wall from outside)
 *  k.grade, k.low       the ground at the house, and the lowest ground along its outline
 * Everything of a wall takes one object of options, y is absolute.
 */
export function blockKit(b){
 const solids=[],main=geometry(),near=geometry(),ox=b.x,oz=b.z;
 const heights=b.p.map(q=>H(...q)),low=Math.min(...heights),high=Math.max(...heights),grade=Math.max(high-.72,H(b.x,b.z));
 const area=b.p.reduce((s,[x,z],i)=>{const [u,v]=b.p[(i+1)%b.p.length];return s+x*v-u*z},0);

 function wallBetween([ax,az],[bx,bz]){
  const L=Math.hypot(bx-ax,bz-az)||1e-6,dx=(bx-ax)/L,dz=(bz-az)/L;
  /** Wall coordinates to the world: x along, y up, v out of the wall. */
  const at=(x,v=0)=>[ax+dx*x-dz*v,az+dz*x+dx*v];
  const p=(x,y,v=0,s=.5,t=.5,ao=1)=>[ax+dx*x-dz*v-ox,y,az+dz*x+dx*v-oz,s,t,ao];
  const out=far=>far?main.face:near.face,four=sharedFace(4);
  /** The same as p for a face that is drawn at once, written over corner i of the shared one. */
  const set=(i,x,y,v,s,t)=>{const q=onWall(four[i],ax,az,dx,dz,x,y,v,s,t);q[0]-=ox;q[2]-=oz};
  const w={L,at,p,dx,dz,yaw:Math.atan2(-dz,dx),ground:(x,v=.4)=>H(...at(x,v)),
   /** A flat rectangle `v` in front of the wall. `whole` stretches the tile once over it, as windows and doors need. */
   panel({x,y,w,h,v=.01,tile=0,color=0xffffff,shade=1,whole=false,far=true}){
    const id=tileOf(tile),m=UNIT[tile]||3,a=x-w/2,c=x+w/2,all=whole||id>=4&&id<=10||id===12||id===13;
    const [s,S,t,U]=all?[.003,.997,.997,.003]:[a/m,c/m,-y/m,-(y+h)/m];
    set(0,a,y,v,s,t);set(1,c,y,v,S,t);set(2,c,y+h,v,S,U);set(3,a,y+h,v,s,U);out(far)(four,color,id,shade);return w;
   },
   /** A box from `v` to `v+d` in front of the wall, x is its middle and y its underside. */
   box({x,y,v=0,w,h,d,color=CEMENT,tile=0,far=false}){
    const a=x-w/2,c=x+w/2,V=v+d,Y=y+h,id=tileOf(tile),m=UNIT[tile]||3,f=out(far);
    set(0,a,y,V,a/m,-y/m);set(1,c,y,V,c/m,-y/m);set(2,c,Y,V,c/m,-Y/m);set(3,a,Y,V,a/m,-Y/m);f(four,color,id);
    set(0,a,y,v,0,-y/m);set(1,a,y,V,d/m,-y/m);set(2,a,Y,V,d/m,-Y/m);set(3,a,Y,v,0,-Y/m);f(four,color,id,.82);
    set(0,c,y,V,0,-y/m);set(1,c,y,v,d/m,-y/m);set(2,c,Y,v,d/m,-Y/m);set(3,c,Y,V,0,-Y/m);f(four,color,id,.82);
    set(0,a,Y,V);set(1,c,Y,V);set(2,c,Y,v);set(3,a,Y,v);f(four,color,id===3||id===11?0:id);
    set(0,a,y,v);set(1,c,y,v);set(2,c,y,V);set(3,a,y,V);f(four,color,0,.56);return w;
   },
   /** Wall surface from x0 to x1 and y0 to y1 with rectangular `holes` [{x,y,w,h}] (x is the middle). */
   clad({x0=0,x1=L,y0,y1,holes=[],tile='plaster',color=0xffffff,shade=1,v=0}){
    const id=tileOf(tile),m=UNIT[tile]||3,xs=[x0,x1];
    for(const h of holes)for(const q of [h.x-h.w/2,h.x+h.w/2])if(q>x0+.001&&q<x1-.001)xs.push(q);
    xs.sort((a,c)=>a-c);
    for(let i=1;i<xs.length;i++){
     const a=xs[i-1],c=xs[i];if(c-a<.001)continue;const mid=(a+c)/2;
     const cut=holes.filter(h=>mid>h.x-h.w/2&&mid<h.x+h.w/2).map(h=>[h.y,h.y+h.h]).sort((q,r)=>q[0]-r[0]);
     let y=y0;const strip=(q,r)=>{if(r-q>.001){set(0,a,q,v,a/m,-q/m);set(1,c,q,v,c/m,-q/m);set(2,c,r,v,c/m,-r/m);set(3,a,r,v,a/m,-r/m);main.face(four,color,id,shade)}};
     for(const [q,r] of cut){strip(y,Math.min(q,y1));y=Math.max(y,r)}
     strip(y,y1);
    }
    return w;
   },
   /** The four inner faces of a hole, `depth` deep. */
   reveal({x,y,w,h,depth=.16,color=CEMENT,v=0}){
    const a=x-w/2,c=x+w/2,Y=y+h,V=v-depth,f=main.face;
    f([p(a,y,v),p(a,y,V),p(a,Y,V),p(a,Y,v)],color,0,.62);f([p(c,y,V),p(c,y,v),p(c,Y,v),p(c,Y,V)],color,0,.62);
    f([p(a,Y,V),p(c,Y,V),p(c,Y,v),p(a,Y,v)],color,0,.45);f([p(a,y,v),p(c,y,v),p(c,y,V),p(a,y,V)],color,0,.9);return w;
   },
   /** Glass and frame in a hole of the same size. Styles: win (one mullion, transom, curtains), winTwo (three lights),
    *  winBlind, winSide (narrow and wide light), winTwoBlind, winWood (brown), winDark. `sill` is a metal ledge. */
   window({x,y,w,h,style='win',depth=.16,reveal=CEMENT,color=0xffffff,sill=0xc9c9c4,v=0}){
    this.reveal({x,y,w,h,depth,color:reveal,v});
    this.panel({x,y,w,h,v:v-depth,tile:style,color});
    if(sill!==null)this.box({x,y:y-.045,v:v-.02,w:w+.1,h:.045,d:.11,color:sill});
    return this;
   },
   /** styles doorGreen, doorBrown, plain. The leaf stands `depth` behind the wall. */
   door({x,y,w=1.3,h=2.15,style='doorBrown',color=0xffffff,depth=.12,reveal=CEMENT,v=0}){
    this.reveal({x,y,w,h,depth,color:reveal,v});this.panel({x,y,w,h,v:v-depth,tile:style,color});
    this.box({x:x+w*.36,y:y+1,v:v-depth,w:.05,h:.2,d:.06,color:0x2b2f30});return this;
   },
   /** A landing at height y and steps down to the ground in front of it. */
   steps({x,y,w=1.8,landing=1.2,color=0xa9a49a}){
    const g=H(...at(x,landing+.4)),gap=y-g,n=Math.max(0,Math.min(9,Math.round(gap/.16)-1));
    this.box({x,y:Math.min(g,low)-.4,w,h:y-Math.min(g,low)+.4,d:landing,color,tile:'stain',far:true});
    for(let j=1;j<=n;j++)this.box({x,y:g-.4,v:landing+(j-1)*.3,w,h:y-j*gap/(n+1)-g+.4,d:.3,color,tile:'stain'});return this;
   },
   canopy({x,y,w=2.2,d=1.2,h=.14,color=CEMENT,edge=IRON,posts=0}){
    this.box({x,y,w,h,d,color,far:true});if(edge!==null)this.box({x,y:y+h,w:w+.06,h:.04,d:d+.04,color:edge});
    if(posts)for(const s of [-1,1]){const u=x+s*(w/2-.08),g=H(...at(u,d-.1));this.box({x:u,y:g-.2,v:d-.14,w:.09,h:y-g+.2,d:.09,color:posts})}
    return this;
   },
   /** A slab with a parapet, y is its floor. `front` and `side` are colours, tile e.g. slats, sheet, plaster, plain. `glass` = a window
    *  style closes it up to `top` metres above the floor. bars:true draws an open railing instead of the parapet. */
   balcony({x,y,w,d=1.1,rail=1,tile='slats',color=0xb8b4a8,slab=CEMENT,bars=false,glass=null,top=2.35,frame=0xe8e6df,roof=null}){
    this.box({x,y:y-.14,w,h:.14,d,color:slab,far:true});
    if(bars){
     for(const h of [.12,rail-.04])this.box({x,y:y+h,v:d-.05,w,h:.04,d:.04,color});
     for(let u=x-w/2+.05;u<=x+w/2-.04;u+=.13)this.box({x:u,y:y+.12,v:d-.04,w:.018,h:rail-.14,d:.018,color});
     for(const s of [-1,1])for(const h of [.12,.5,rail-.04])this.box({x:x+s*(w/2-.02),y:y+h,w:.035,h:.035,d:d-.03,color});
    }else{
     this.box({x,y:y+.03,v:d-.06,w,h:rail-.03,d:.06,color,tile,far:true});
     for(const s of [-1,1])this.box({x:x+s*(w/2-.03),y:y+.03,w:.06,h:rail-.03,d:d-.06,color,tile,far:true});
     this.box({x,y:y+rail,v:d-.09,w:w+.03,h:.035,d:.12,color:IRON});
    }
    if(glass){
     this.panel({x,y:y+rail+.03,w:w-.06,h:top-rail-.03,v:d-.03,tile:glass});
     for(const s of [-1,1]){const a=s<0?p(x-w/2+.03,0):0;main.face(s<0?[p(x-w/2+.03,y+rail,0),p(x-w/2+.03,y+rail,d-.03),p(x-w/2+.03,y+top,d-.03),p(x-w/2+.03,y+top,0)]:[p(x+w/2-.03,y+rail,d-.03),p(x+w/2-.03,y+rail,0),p(x+w/2-.03,y+top,0),p(x+w/2-.03,y+top,d-.03)],0x5f6d72,0,a?.9:.9)}
     this.box({x,y:y+top,w,h:.07,d,color:frame,far:true});
    }else if(roof!==null)this.box({x,y:y+top,w:w+.1,h:.06,d:d+.08,color:roof,far:true});
    return this;
   },
   /** A recess in the wall (cut the same hole with clad): floor, ceiling, cheeks and a back wall with a window and a balcony door. */
   loggia({x,y,w,h,depth=1.2,back=0xd8d2c4,tile='plaster',cheek=back,rail=1,front=0xb8b4a8,frontTile='slats',glass=null,style='winTwo',doorSide=1}){
    const a=x-w/2,c=x+w/2,Y=y+h,V=-depth,f=main.face,m=3;
    f([p(a,y,0,0,0),p(a,y,V,depth/m,0),p(a,Y,V,depth/m,-h/m),p(a,Y,0,0,-h/m)],cheek,tileOf(tile),.72);
    f([p(c,y,V,0,0),p(c,y,0,depth/m,0),p(c,Y,0,depth/m,-h/m),p(c,Y,V,0,-h/m)],cheek,tileOf(tile),.72);
    f([p(a,Y,V),p(c,Y,V),p(c,Y,0),p(a,Y,0)],CEMENT,0,.5);f([p(a,y,0),p(c,y,0),p(c,y,V),p(a,y,V)],CEMENT,0,.7);
    this.panel({x,y,w,h,v:V,tile,color:back,shade:.68});
    this.panel({x:x+doorSide*(w/2-.55),y:y+.08,w:.72,h:Math.min(2.1,h-.2),v:V+.015,tile:'winDark'});
    if(w>2)this.panel({x:x-doorSide*.42,y:y+.85,w:w-1.75,h:Math.min(1.35,h-1.05),v:V+.015,tile:style});
    if(front!==null){this.box({x,y:y+.02,v:-.07,w,h:rail,d:.07,color:front,tile:frontTile,far:true});this.box({x,y:y+rail,v:-.09,w,h:.035,d:.11,color:IRON})}
    if(glass)this.panel({x,y:y+rail+.03,w,h:h-rail-.03,v:-.05,tile:glass});
    return this;
   },
   pipe({x,y0,y1,color=0x8d9190,v=.05}){this.box({x,y:y0,v,w:.1,h:y1-y0,d:.1,color});return this},
   dish({x,y,color=0xd8d6cf}){
    this.box({x,y:y-.1,w:.05,h:.05,d:.35,color:IRON});
    const c=(a)=>p(x+.3*Math.cos(a),y+.3*Math.sin(a),.42-.12*Math.sin(a));
    for(let j=0;j<10;j++)near.face([p(x,y,.34),c(j*Math.PI/5),c((j+1)*Math.PI/5)],color);return this;
   },
   vent({x,y,w=.5,h=.3}){this.panel({x,y,w,h,v:.012,color:BLACK,far:false});return this},
   /** Street number on the wall, drawn with the plates of all houses. */
   number(text,{x,y}){const [X,Z]=at(x,.05);b.plaque=[X,y,Z,w.yaw,String(text)];return this}
  };
  return w;
 }
 const wall=i=>{const p=b.p[i],q=b.p[(i+1)%b.p.length];return area>0?wallBetween(q,p):wallBetween(p,q)};

 const local=([x,z],y,s=.5,t=.5)=>[x-ox,y,z-oz,s,t,1];
 const up=(pts,y,color,tile,shade=1)=>{ // a horizontal polygon, any outline
  const tri=T.ShapeUtils.triangulateShape(pts.map(q=>new T.Vector2(...q)),[]),m=UNIT[tile]||3;
  for(const t of tri)main.face(t.map(i=>local(pts[i],y,pts[i][0]/m,pts[i][1]/m)),color,tileOf(tile),shade);
 };
 /** Moves an outline outwards by `d`. */
 function grow(pts,d){
  const n=pts.length,s=Math.sign(pts.reduce((a,[x,z],i)=>{const [u,v]=pts[(i+1)%n];return a+x*v-u*z},0))||1;
  const nor=(a,c)=>{const l=Math.hypot(c[0]-a[0],c[1]-a[1])||1;return [(c[1]-a[1])/l*s,-(c[0]-a[0])/l*s]};
  return pts.map((q,i)=>{const e=nor(pts[(i+n-1)%n],q),f=nor(q,pts[(i+1)%n]),k=1+e[0]*f[0]+e[1]*f[1];return Math.abs(k)<.1?[q[0]+e[0]*d,q[1]+e[1]*d]:[q[0]+(e[0]+f[0])*d/k,q[1]+(e[1]+f[1])*d/k]});
 }
 const roof={
  /** Bitumen or sheet at height y over an outline (default the house), with an edge `over` outside the wall and `edge` high. */
  flat({pts=b.p,y,over=.12,edge=.22,color=0x4c4f51,trim=0x8f9294,tile='plaster'}){
   const q=grow(pts,over),s=pts.reduce((a,[x,z],i)=>{const [u,v]=pts[(i+1)%pts.length];return a+x*v-u*z},0)>0;
   up(q,y+edge,color,tile);up(q,y,0x6b6862,'plain',.5);
   for(let i=0;i<q.length;i++){const a=q[i],c=q[(i+1)%q.length],e=s?wallBetween(c,a):wallBetween(a,c);e.panel({x:e.L/2,y,w:e.L,h:edge,v:0,color:trim})}
  },
  /** Two slopes over a rectangle of four corners. The ridge runs parallel to the edge from corner `along` to the next.
   *  `hip` metres pull the ends of the ridge in. Gables have to be clad by hand: see gable(). */
  pitched({pts=b.p,along=0,eaves,ridge,over=.35,color=0x7f8482,tile='sheet',trim=0x6a6f70,hip=0,thick=.14}){
   const g=[0,1,2,3].map(i=>pts[(along+i)%4]),mix=(p,q,t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t];
   const W=Math.hypot(g[2][0]-g[1][0],g[2][1]-g[1][1]),fall=(ridge-eaves)/(W/2)*over,q=grow(g,over),y=eaves-fall;
   let A=mix(q[0],q[3],.5),C=mix(q[1],q[2],.5);const L=Math.hypot(C[0]-A[0],C[1]-A[1]);
   if(hip){const a=mix(A,C,(hip+over)/L),c=mix(C,A,(hip+over)/L);A=a;C=c}
   const slope=(p,r,S,R)=>{const l=Math.hypot(r[0]-p[0],r[1]-p[1]),d=Math.hypot(W/2+over,ridge-y),e=[(r[0]-p[0])/l,(r[1]-p[1])/l],u=o=>((o[0]-p[0])*e[0]+(o[1]-p[1])*e[1])/3;
    main.face([local(p,y+thick,u(p),d/3),local(r,y+thick,u(r),d/3),local(R,ridge+thick,u(R),0),...(S===R?[]:[local(S,ridge+thick,u(S),0)])],color,tileOf(tile))};
   slope(q[0],q[1],A,C);slope(q[2],q[3],C,A);
   if(hip){slope(q[1],q[2],C,C);slope(q[3],q[0],A,A)}
   else for(const [i,j,R] of [[1,2,C],[3,0,A]])for(const [e,o] of [[q[i],R],[R,q[j]]]){const ye=e===R?ridge:y,yo=o===R?ridge:y;main.face([local(e,ye-.04),local(o,yo-.04),local(o,yo+thick),local(e,ye+thick)],trim)}
   for(const [i,j] of hip?[[0,1],[1,2],[2,3],[3,0]]:[[0,1],[2,3]]){main.face([local(q[i],y-.04),local(q[j],y-.04),local(q[j],y+thick),local(q[i],y+thick)],trim);
    main.face([local(q[i],y-.04),local(q[j],y-.04),local(g[(j)],y-.04),local(g[i],y-.04)],trim,0,.55)}
   return {A,C,y};
  },
  /** The triangle of wall between the eaves and the ridge. */
  gable(w,{eaves,ridge,tile='plaster',color=0xffffff,shade=1}){
   const m=UNIT[tile]||3;main.face([w.p(0,eaves,0,0,-eaves/m),w.p(w.L,eaves,0,w.L/m,-eaves/m),w.p(w.L/2,ridge,0,w.L/2/m,-ridge/m)],color,tileOf(tile),shade);
  }
 };
 /** A box standing anywhere: middle [x,z], along the wall direction `yaw` (use w.yaw or -b.a), from y up. */
 function block({x,z,y,w,d,h,yaw=-b.a,color=CEMENT,tile=0,far=true}){
  const c=Math.cos(yaw),s=Math.sin(yaw),q=(u,v)=>[x+u*c+v*s,z-u*s+v*c],P=[q(-w/2,d/2),q(w/2,d/2),q(w/2,-d/2),q(-w/2,-d/2)];
  for(let i=0;i<4;i++){const e=wallBetween(P[i],P[(i+1)%4]);e.panel({x:e.L/2,y,w:e.L,h,v:0,color,tile,far,shade:i%2?.84:1})}
  const f=far?main.face:near.face;f(P.map(r=>local(r,y+h)),color);
 }
 function chimney({x,z,y,h=1.2,w=.7,d=.5,yaw=-b.a,color=0xa8604a,tile='brick',cap=0x8f8c85}){
  block({x,z,y:y-.8,w,d,h:h+.8,yaw,color,tile});block({x,z,y:y+h,w:w+.14,d:d+.14,h:.1,yaw,color:cap});
 }
 function antenna({x,z,y,h=2.2}){block({x,z,y,w:.05,d:.05,h,color:IRON,far:false});for(const [t,l] of [[.95,.9],[.85,1.1],[.75,.7]])block({x,z,y:y+h*t,w:l,d:.03,h:.03,color:IRON,far:false})}

 return {b,H,grade,low,high,wall,wallBetween,grow,up,roof,block,chimney,antenna,
  /** A part that stands out of the outline and stops a car: points in the world, in a row. */
  solid:points=>{solids.push(points);registerFences([points])},solids,
  /** Straight to the triangles, for shapes without a helper: points in the world [x,y,z,u,v]. */
  face(pts,color,tile=0,shade=1,far=true){
   const to=sharedFace(pts.length);
   for(let i=0;i<pts.length;i++){const q=pts[i],c=to[i];c[0]=q[0]-ox;c[1]=q[1];c[2]=q[2]-oz;c[3]=q[3]??.5;c[4]=q[4]??.5;c[5]=1}
   (far?main:near).face(to,color,tileOf(tile),shade);
  },
  done(){return [main.finish(),near.finish()]}};
}

/** designs: Map of building number → function(k). They replace the houses that buildings.js would draw. */
export function blocks(scene,town,excluded,designs){
 const set=[],byId=new Map(town.buildings.map(b=>[b.i,b]));
 for(const [id,draw] of designs){
  const b=byId.get(id);if(!b||excluded.has(id))continue;
  const k=blockKit(b);draw(k,b);
  const meshes=k.done().map((g,i)=>{
   const m=new T.Mesh(g,flatFinish());m.name=(b.address||'Daudzdzīvokļu māja')+(i?' · detaļas':'');m.position.set(b.x,0,b.z);
   m.updateMatrix();m.matrixAutoUpdate=false;m.receiveShadow=true;m.userData.building=id;scene.add(m);return m;
  });
  set.push({b,meshes});excluded.add(id);
 }
 release();
 return seldom((x,z)=>{for(const {b,meshes} of set){
  const main=meshes[0],near=meshes[1],d=Math.sqrt((x-b.x)**2+(z-b.z)**2)-b.l*.56;main.visible=d<435;main.castShadow=d<114;near.visible=d<105;near.castShadow=d<32;
 }});
}
