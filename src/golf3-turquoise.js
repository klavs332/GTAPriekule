// VW Golf Mk3 1.9 TDI, five doors, turquoise green: grey plastic arches, five-spoke wheels, painted mirrors,
// a glass sunroof and a small roof spoiler. The body is in golf3-body.js. It drives like the first car, golf3.js.
import * as T from 'three';
import {assembly,enamel} from './car.js';
import {detail} from './bodywork.js';
import {wheelMesh} from './bmw-rims.js';
import {finish} from './car-finish.js';
import {golf3Body} from './golf3-body.js';

const pi=Math.PI;
/** Smoothly shaded surface through rows of points. */
function skin(rows){
 const n=rows[0].length,index=[],g=new T.BufferGeometry();
 for(let i=1;i<rows.length;i++)for(let j=1;j<n;j++){const a=(i-1)*n+j-1,b=a+1,c=a+n,d=c+1;index.push(a,c,b,b,c,d)}
 g.setAttribute('position',new T.Float32BufferAttribute(rows.flat(2),3));
 g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(rows.length*n*2),2));
 g.setIndex(index);g.computeVertexNormals();return g;
}

/** 195/50 R15. Millimetres: across, radius, shade, place on the picture. */
function tyre(low){
 const n=low?26:52,wall=wheelMesh(),tread=wheelMesh();
 const side=[[80,193,150,0],[90,201,34,.12],[95,212,9,.25],[97,238,1,.52],[94,262,3,.78],[85,277,0,1]];
 wall.sweep(n,low?[side[0],side[1],side[3],side[5]]:side,-1);
 wall.sweep(n,[side[5],side[3],side[1],side[0]].map(([x,...t])=>[-x,...t]),1);
 const half=low?[[85,277],[78,284.5],[67,288],[0,289]]:[[85,277],[78,284.5],[67,288],[47,288.5],[43,282,180],[39,288.5],[4,289],[0,283,200]];
 const crown=[...half,...half.slice(0,-1).reverse().map(([x,...t])=>[-x,...t])];
 tread.sweep(n,crown.map(([x,r,ao])=>[x,r,ao,(x+85)/170]),9);
 return [wall.geometry(),tread.geometry()];
}
/** The rim with five broad spokes that widen towards it, right-hand side: [alloy, dark parts]. Cap and bolts stand no
 * higher than the disc which cast-wheels.js lays over the spokes at speed. */
function rim(low,sides){
 const R=.200,X=-.014,alloy=[],n=low?48:56,lathe=(p,k=n)=>new T.LatheGeometry(p.map(([r,x])=>new T.Vector2(r,x)),k).rotateZ(-pi/2);
 alloy.push(lathe([[R-.017,.086+X],[R-.014,.104+X],[R-.007,.111+X],[R-.001,.108+X],[R+.002,.100+X],[R-.004,.088+X]]));
 const L=low?4:12,W=low?4:10;
 for(let i=0;i<5;i++){
  const a=2*pi*i/5,rows=[];
  for(let k=0;k<=L;k++){
   const t=k/L,q=.045+(R-.056)*t,w=.0215+.012*(1-t)**3+.017*t**3.2,x=.094+X-.006*Math.sin(pi*t)+.003*t*t;
   rows.push(Array.from({length:W+1},(_,j)=>{const v=j/W*2-1,b=a+v*w/q;return [x-.026*Math.abs(v)**3.2,q*Math.cos(b),q*Math.sin(b)]}));
  }
  alloy.push(skin(rows));
 }
 alloy.push(lathe([[.078,.069+X],[.068,.095+X],[0,.095+X]],sides(40)));
 const barrel=lathe([[R-.016,.088+X],[R-.022,.06+X],[R-.028,-.09]]),dark=[barrel,new T.CylinderGeometry(R-.02,R-.02,.004,n).rotateZ(pi/2).translate(-.030,0,0),
  new T.CylinderGeometry(.034,.036,.010,sides(32)).rotateZ(-pi/2).translate(.092+X,0,0)];
 if(!low)for(let i=0;i<5;i++){const a=2*pi*(i+.5)/5;dark.push(new T.CylinderGeometry(.0085,.0085,.006,8).rotateZ(pi/2).translate(.094+X,.055*Math.cos(a),.055*Math.sin(a)))}
 return [alloy,dark];
}

/** The black spoiler over the rear screen: it follows the edge of the roof and ends in a thin lip. */
function spoiler(low){
 const m=low?12:40,row=([z,y])=>Array.from({length:m+1},(_,i)=>{
  const u=i/m*2-1,a=Math.abs(u),k=(1-a**12)**.7;return [u*.530,1.377-.012*a*a-.050*a**5+y*k,1.432-.045*a**3+z*k];
 });
 return skin([[-.012,-.002],[0,.006],[.030,.012],[.066,.010],[.074,.003],[.066,-.004],[.030,-.012],[.012,-.022]].map(row));
}
/** Everything cars.js needs to finish the car. */
export function*buildTurquoise(options){
 const low=detail.grid<1,sides=n=>low?Math.max(6,Math.round(n*.3)):n,[alloy,dark]=rim(low,sides);
 yield;
 const own=(c,shine,spec,role)=>{const m=enamel(c,shine,spec);m.defines={...m.defines,NO_SNOW:1};return role?finish(m,role):m};
 const cast=own(0xb9bdc0,70,0x999999,'alloy'),disc=own(0x4a4d50,30,0x444444),steel=own(0x5c6063,30,0x555555);
 return yield*golf3Body({...options,kind:'golf3t',name:'VW Golf 3 turquoise',tyre:tyre(low),sporty:true,spoiler:spoiler(low),
  wheel(wheel,sign,front,mats,pivot){
   const turn=[0,sign<0?pi:0,0];
   for(const g of alloy)wheel.add(g.clone(),cast,null,turn);for(const g of dark)wheel.add(g.clone(),mats.dark,null,turn);
   // Discs in front, drums behind.
   if(front)wheel.add(new T.CylinderGeometry(.128,.128,.012,sides(40)),disc,[sign*.030,0,0],[0,0,pi/2]);
   else wheel.add(new T.CylinderGeometry(.105,.112,.05,sides(40)),mats.dark,[sign*.018,0,0],[0,0,-sign*pi/2]);
   wheel.add(options.medal(.028,sides(28)),mats.emblem,[sign*.0838,0,0],[0,sign*pi/2,0]);
   if(front){const caliper=assembly(pivot);caliper.box(steel,[sign*.036,.02,.112],[.045,.12,.05],.012);caliper.finish()}
  }
 });
}
