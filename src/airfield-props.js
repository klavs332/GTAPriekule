import {CanvasTexture,Color} from 'three';
import {handOver} from './memory.js';
import {runwayPoint} from './airfield.js';
import {pick} from './device.js';
import {H} from './height.js';
import {winter} from './season.js';

// Loose rows on the grass southwest of the hangar. Distances along and
// across the strip, roll axis, radius, colour and plastic wrapping.
const rolls=[
 [91,59.3,-1.27,.69,0x92816b],
 [109.3,53.8,-.52,.79,0x8d755f],[110.2,56.2,-.63,.73,0x82715f],
 [112.5,56.6,-.49,.77,0xa18b70],[114.3,53.9,-.85,.74,0x93806b],
 [116,57.4,-1.04,.71,0x80715e],[117.9,54.8,-.53,.76,0xa99374],
 [119.5,57.1,-.57,.74,0xcbc8bb,true],[121.8,56.7,-.76,.72,0xd4d3c8,true],
 [123.3,54.7,-.45,.71,0x968069],[127.9,54.1,-.8,.74,0x8d7a60]
];

// A single greyscale detail map for the cut ends, curved straw and
// stretched plastic. Untextured vertices in the same batch sample white
// at (0,0). The colours still come from the individual rolls.
function baleTexture(){
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=512;
 const c=canvas.getContext('2d');
 let seed=814;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 c.fillStyle='#fff';c.fillRect(0,0,512,512);
 c.fillStyle='#b9b9b9';c.fillRect(0,0,252,252);c.fillRect(256,0,256,512);
 function straw(x,y,angle,length,width,shade){
   c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(angle)*length,y+Math.sin(angle)*length);
   c.lineWidth=width;c.strokeStyle=shade;c.stroke();
 }
 // The end shows a continuous coil beneath cross-cut, broken stalks.
 for(let i=0;i<1300;i++){
   const a=i*.041,r=4+i*.089+1.6*Math.sin(a*3)+.7*Math.cos(a*8);
   straw(126+r*Math.cos(a),126+r*Math.sin(a),a+1.59,1+r*.041,2+rand()*2,'#24190a68');
 }
 for(let i=0;i<8800;i++){
   const a=rand()*6.283,r=120*Math.sqrt(rand()),side=i<5700;
   const x=side?260+rand()*248:126+r*Math.cos(a),y=side?rand()*512:126+r*Math.sin(a);
   const dir=(side?1.57:a+1.57)+(rand()-.5)*(side?.95:1.55);
   straw(x,y,dir,2+rand()*(side?28:12),.44+rand()*1.39,rand()<.52?'#48321199':'#fffde7bd');
 }
 // Compression lines follow the circumference. The two wrapped rolls
 // have finer, less strongly contrasting folds across the entire film.
 for(const x of [308,380,460]){
   for(let j=0;j<512;j+=4)straw(x+1.3*Math.sin(j*.06),j,1.57,5,1.6,'#312816a1');
 }
 for(let i=0;i<290;i++){
   const x=16+rand()*210,y=268+rand()*229;
   straw(x,y,-.15+rand()*.16,10+rand()*42,rand()*3,'#696b6d24');
 }
 const texture=handOver(new CanvasTexture(canvas));
 texture.anisotropy=4;
 return texture;
}

export function airfieldProps({batch,vec,obstacle}){
 const n=pick(10,16,24),tint=new Color(),map=baleTexture();
 for(const [d,t,angle,r,colour,wrapped] of rolls){
   const [x,z]=runwayPoint(d,t),y=H(x,z),dx=Math.sin(angle),dz=Math.cos(angle);
   const pivot=vec(x,y,z);
   obstacle({kind:'hedge',x,z,radius:r,height:2*r},pivot,()=>{
     const cell=batch(x,z),{p,c}=cell;
     const {uv}=cell.covering??={map,uv:[]};
     while(uv.length<p.length*2/3)uv.push(0,0);
     tint.setHex(colour);
     if(!wrapped)tint.multiplyScalar(1.38);
     // Revolve the profile around a horizontal axis. A bevel catches the
     // light at the rim and the cut ends show the darker layers inside.
     function ring(depth,radius,shade){
       return Array.from({length:n},(_,i)=>{
         const a=i*Math.PI*2/n,rho=radius*(1+.014*Math.sin(5*i+2*d));
         const u=Math.sin(a)*rho,v=-Math.cos(a)*rho;
         const light=shade*(.86+.25*v+.095*Math.sin(13*i+depth*4+d));
         return [x+dz*u+dx*depth,y+r-.042+v,z-dx*u+dz*depth,light,u/r,v/r];
       });
     }
     function emit([u,v,w,q,a,b],sideX,step){
       p.push(u,v,w);
       c.push(tint.r*q,tint.g*q,tint.b*q);
       let s=126+108*a,t=126+108*b;
       if(sideX!=null){s=sideX;t=4+504*step/n}
       if(wrapped){s=22+(s%256)*.74;t=272+t*(sideX==null?.85:.41)}
       uv.push(s/512,1-t/512);
     }
     function band(a,b,side=false){
       const s=side?266:null,t=side?502:null;
       for(let i=0;i<n;i++){
         const j=(i+1)%n;
         emit(a[i],s,i);emit(a[j],s,i+1);emit(b[i],t,i);
         emit(b[i],t,i);emit(a[j],s,i+1);emit(b[j],t,i+1);
       }
     }
     const left=ring(-.59,r,1),right=ring(.59,r,1);
     band(left,right,true);
     for(const side of [-1,1]){
       const rim=ring(side*.658,r*.92,1),inner=ring(side*.663,r*.64,.87);
       const centre=[x+side*.65*dx,y+r-.042,z+side*.65*dz,.93,0,0];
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
