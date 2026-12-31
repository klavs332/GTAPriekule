// The factory wing of the Eclipse GSX: one hoop in body colour. Its legs start as points beside the rear window, rise
// towards the back and meet in an arch over the boot lid.
import * as T from 'three';

const v=(...p)=>new T.Vector3(...p);
/** Height of the boot lid and the wings beside it, measured on data/cars/gsx.bin for x .44-.72 and z 1.2-1.9. */
function deck(x,z){
 const a=x-.6,b=z-1.6;
 return .8856-.513*a-.0997*b-1.6705*a*a-.6879*a*b-.1527*b*b-.9068*a**3-4.5474*a*a*b-3.1801*a*b*b-.5921*b**3;
}
// The edges from the middle of the car to the right foot.
const lead=new T.CatmullRomCurve3([v(0,1.082,1.80),v(.20,1.074,1.79),v(.37,1.045,1.755),v(.495,.985,1.65),v(.585,.925,1.47),v(.665,deck(.665,1.24),1.24)]);
const trail=new T.CatmullRomCurve3([v(0,1.090,1.935),v(.20,1.081,1.928),v(.37,1.050,1.905),v(.475,.995,1.878),v(.525,.935,1.86),v(.545,deck(.545,1.845),1.845)]);
const smooth=T.MathUtils.smoothstep,mix=T.MathUtils.lerp;

export function eclipseWing(low){
 const ribs=low?9:26,M=low?4:9,ring=2*M,points=[],index=[];
 for(let i=-ribs;i<=ribs;i++){
  const t=Math.abs(i)/ribs,side=i<0?-1:1,a=lead.getPoint(t),b=trail.getPoint(t),leg=smooth(t,.45,.85);
  const along=lead.getTangent(t).add(trail.getTangent(t)),out=along.clone().cross(b.clone().sub(a)).normalize().negate();
  if(out.y<0&&out.x<0)out.negate();
  // Round in front. The blade is thin at the back, a leg is thickest there and ends blunt.
  const half=u=>mix(.013*Math.sqrt(Math.min(1,u/.22))*(1-.62*smooth(u,.3,1)),.023*Math.sin(Math.min(1,u/.9)*Math.PI/2),leg);
  for(let k=0;k<ring;k++){
   const u=k<=M?k/M:(ring-k)/M,sign=k===0?0:k<=M?1:-1,p=a.clone().lerp(b,u).addScaledVector(out,sign*half(u));
   if(k===M)p.copy(a).lerp(b,1).addScaledVector(out,half(1));
   if(t===1)p.y=deck(p.x,p.z)-.012;
   points.push(p.x*side,p.y,p.z);
  }
  // The blunt back edge needs its own lower corner.
  const p=b.clone().addScaledVector(out,-half(1));if(t===1)p.y=deck(p.x,p.z)-.012;points.push(p.x*side,p.y,p.z);
 }
 // Around the rib: front, the top to the back edge, its lower corner and the underside back to the front.
 const n=ring+1,loop=[...Array(M+1).keys(),ring,...Array.from({length:M-1},(_,k)=>M+1+k)];
 for(let i=0;i<2*ribs;i++)for(let k=0;k<n;k++){
  const a=i*n+loop[k],b=i*n+loop[(k+1)%n],c=a+n,d=b+n;
  index.push(a,b,c,b,d,c);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setIndex(index);
 // The corners of the back edge stay sharp, everything else is smooth.
 const flat=g.toNonIndexed();flat.computeVertexNormals();g.computeVertexNormals();
 const N=g.attributes.normal,F=flat.attributes.normal,f=new T.Vector3(),s=new T.Vector3();
 for(let i=0;i<F.count;i++){f.fromBufferAttribute(F,i);s.fromBufferAttribute(N,index[i]);if(f.dot(s)>.8)F.setXYZ(i,s.x,s.y,s.z)}
 return flat;
}
