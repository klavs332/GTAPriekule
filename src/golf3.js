// VW Golf Mk3 1.9 TDI, five doors, turquoise green, on the factory's plastic wheel covers. The body is in golf3-body.js.
import * as T from 'three';
import {enamel} from './car.js';
import {detail} from './bodywork.js';
import {wheelMesh} from './bmw-rims.js';
import {finish} from './car-finish.js';
import {golf3Body} from './golf3-body.js';

const pi=Math.PI,step=T.MathUtils.smoothstep;
/** 185/60 R14. Millimetres: across, radius, shade, place on the picture. */
function tyre(low){
 const n=low?26:52,wall=wheelMesh(),tread=wheelMesh();
 const side=[[78,181,150,0],[86,189,34,.12],[91,201,9,.25],[93,236,1,.52],[90,260,3,.78],[81,275,0,1]];
 wall.sweep(n,low?[side[0],side[1],side[3],side[5]]:side,-1);
 wall.sweep(n,[side[5],side[3],side[1],side[0]].map(([x,...t])=>[-x,...t]),1);
 const half=low?[[81,275],[75,284],[65,287.5],[0,289]]:[[81,275],[75,284],[65,287.5],[46,288],[42,282,180],[38,288],[4,289],[0,283,200]];
 const crown=[...half,...half.slice(0,-1).reverse().map(([x,...t])=>[-x,...t])];
 tread.sweep(n,crown.map(([x,r,ao])=>[x,r,ao,(x+81)/162]),9);
 return [wall.geometry(),tread.geometry()];
}
/** The full-width plastic cover: nine raised spokes run out from the dished centre to a rolled rim, right-hand side. */
function cover(low){
 const holes=9,per=low?6:12,n=holes*per,open=low?3:7,A=.094,B=.160;
 const rings=[[0,.0705],[.030,.0705],[.035,.065],[.060,.0625],[.086,.0665],[A,.0675],[.127,.0700],[B,.0725],[.167,.0785],[.177,.0815],[.1835,.078],[.185,.066]];
 const pos=[],index=[],slot=j=>((j%per)+per)%per<open;
 // Spokes are domed across, so that each catches the light on one flank.
 const point=(r,x,j)=>{
  const a=2*pi*j/n,k=((j%per)+per)%per,u=(k-open)/(per-open)*2-1,rise=k>=open||k===0?.0075*Math.sqrt(Math.max(0,1-(k?u*u:1)))*step(r,.050,.10)*(1-step(r,.150,.176)):0;
  pos.push(x+rise,r*Math.cos(a),r*Math.sin(a));return pos.length/3-1;
 };
 for(const [r,x] of rings)for(let j=0;j<n;j++)point(r,x,j);
 for(let i=1;i<rings.length;i++)for(let j=0;j<n;j++){
  if(rings[i-1][0]>=A&&rings[i][0]<=B&&slot(j))continue;
  const a=(i-1)*n+j,b=(i-1)*n+(j+1)%n,c=a+n,d=b+n;index.push(a,b,c,b,d,c);
 }
 // The slots have depth.
 for(let h=0;h<holes;h++){
  const j0=h*per,j1=j0+open,edge=[];
  for(let j=j0;j<=j1;j++)edge.push([A,.0675,j]);
  edge.push([.127,.0700,j1]);
  for(let j=j1;j>=j0;j--)edge.push([B,.0725,j]);
  edge.push([.127,.0700,j0]);
  const ring=edge.map(([r,x,j])=>[point(r,x,j),point(r,x-.020,j)]);
  ring.forEach(([a,b],i)=>{const [c,d]=ring[(i+1)%ring.length];index.push(a,c,b,c,d,b)});
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(index);g.computeVertexNormals();return g;
}

/** Everything cars.js needs to finish the car. */
export function*buildGolf3(options){
 const low=detail.grid<1,n=low?12:40,cap=cover(low);
 yield;
 const silver=enamel(0xb4b9bd,60,0x888888);silver.defines={...silver.defines,NO_SNOW:1};finish(silver,'alloy');
 return yield*golf3Body({...options,kind:'golf3',name:'VW Golf 3',tyre:tyre(low),
  wheel(wheel,side,front,{dark,emblem}){
   wheel.add(cap.clone(),silver,null,[0,side<0?pi:0,0]);
   wheel.add(new T.CylinderGeometry(.182,.182,.005,n),dark,[side*.048,0,0],[0,0,pi/2]);
   wheel.add(options.medal(.027,low?10:28),emblem,[side*.0715,0,0],[0,side*pi/2,0]);
  }
 });
}
