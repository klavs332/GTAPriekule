import {Color} from 'three';
import {runwayPoint} from './airfield.js';
import {pick} from './device.js';
import {H} from './height.js';
import {winter} from './season.js';

// Loose rows on the grass southwest of the hangar. Distances along and
// across the strip, roll axis, radius and colour of the outer layer.
const rolls=[
 [91,59.3,-1.27,.69,0x92816b],
 [109.3,53.8,-.52,.79,0x8d755f],[110.2,56.2,-.63,.73,0x82715f],
 [112.5,56.6,-.49,.77,0xa18b70],[114.3,53.9,-.85,.74,0x93806b],
 [116,57.4,-1.04,.71,0x80715e],[117.9,54.8,-.53,.76,0xa99374],
 [119.5,57.1,-.57,.74,0xcbc8bb],[121.8,56.7,-.76,.72,0xd4d3c8],
 [123.3,54.7,-.45,.71,0x968069],[127.9,54.1,-.8,.74,0x8d7a60]
];

export function airfieldProps({batch,vec,obstacle}){
 const n=pick(8,12,16),tint=new Color();
 for(const [d,t,angle,r,colour] of rolls){
   const [x,z]=runwayPoint(d,t),y=H(x,z),dx=Math.sin(angle),dz=Math.cos(angle);
   const pivot=vec(x,y,z);
   obstacle({kind:'hedge',x,z,radius:r,height:2*r},pivot,()=>{
     const {p,c}=batch(x,z);
     tint.setHex(colour);
     // Revolve the profile around a horizontal axis. A bevel catches the
     // light at the rim and the cut ends show the darker layers inside.
     function ring(depth,radius,shade){
       return Array.from({length:n},(_,i)=>{
         const a=i*Math.PI*2/n,rho=radius*(1+.014*Math.sin(5*i+2*d));
         const u=Math.sin(a)*rho,v=-Math.cos(a)*rho;
         const light=shade*(.86+.25*v+.095*Math.sin(13*i+depth*4+d));
         return [x+dz*u+dx*depth,y+r-.042+v,z-dx*u+dz*depth,light];
       });
     }
     function emit([u,v,w,q]){
       p.push(u,v,w);
       c.push(tint.r*q,tint.g*q,tint.b*q);
     }
     function band(a,b){
       for(let i=0;i<n;i++){
         const j=(i+1)%n;
         emit(a[i]);emit(a[j]);emit(b[i]);
         emit(b[i]);emit(a[j]);emit(b[j]);
       }
     }
     const left=ring(-.59,r,1),right=ring(.59,r,1);
     band(left,right);
     for(const side of [-1,1]){
       const rim=ring(side*.658,r*.92,1.08),inner=ring(side*.663,r*.64,.65);
       const centre=[x+side*.65*dx,y+r-.042,z+side*.65*dz,.91];
       if(side<0){
         band(inner,rim);band(rim,left);
       }else{
         band(right,rim);band(rim,inner);
       }
       for(let i=0;i<n;i++){
         emit(inner[i]);emit(inner[(i+side+n)%n]);emit(centre);
       }
     }
   },dx,dz);
 }
 if(winter)return;
 // Small patches of dandelions on the field side of the rolls.
 let seed=427;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const gold=new Color(0xffcc34),amber=new Color(0xcf8d19),green=new Color(0x688032);
 for(const [d,t] of [[56,49],[62,52],[68,58],[71,57],[74,47],[82,56],[88,51],
                      [94,45],[104,51],[107,45],[115,48],[121,46],[127,51]]){
   for(let i=0;i<pick(9,16,24);i++){
     const [x,z]=runwayPoint(d+(random()-random())*5,t+(random()-random())*2.6);
     const {p,c}=batch(x,z),y=H(x,z),top=y+.14+random()*.12,r=.024+random()*.014;
     const a=random()*Math.PI,u=Math.cos(a)*r,v=Math.sin(a)*r;
     p.push(x-u,y-.02,z-v,x-u+.013,y-.02,z-v+.007,x,top,z);
     for(let j=0;j<3;j++)c.push(green.r,green.g,green.b);
     for(const [dx,dz] of [[u,v],[-v,u]]){
       p.push(x-dx,top,z-dz,x+dx,top,z+dz,x,top-r,z);
       c.push(gold.r,gold.g,gold.b,gold.r,gold.g,gold.b,amber.r,amber.g,amber.b);
     }
   }
 }
}
