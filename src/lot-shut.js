import * as T from 'three';
import {light} from './device.js';
import {FENCE} from './places.js';

// What a car lot looks like until its boss is beaten: a building fence all round, a gate with a chain and a
// padlock, and the cars under covers. Built with the builder `b` of workshops.js, in lot axes: u right, y up, v ahead.
const zinc=0x9aa2a4,concrete=0x8f9088,HIGH=2.05;
/** One panel of the fence from a to b, standing on two feet. */
function panel(b,[u,v],[U,V],{gate=false,foot=true}={}){
 const l=Math.hypot(U-u,V-v),mu=(u+U)/2,mv=(v+V)/2,ry=Math.atan2(V-v,U-u),g=b.ground(mu,mv),tilt=Math.atan((b.ground(U,V)-b.ground(u,v))/l);
 const bar=(color,along,y,w,h,d)=>b.box(color,mu+Math.cos(ry)*along,g+y+Math.tan(tilt)*along,mv+Math.sin(ry)*along,w,h,d,{ry,rz:w>1?tilt:0,fixed:true});
 const frame=gate?0x3b4246:zinc,thick=gate?.06:.04;
 for(const s of [-1,1])bar(frame,s*(l/2-.05),HIGH/2+.05,thick,HIGH,thick);
 for(const y of gate?[.16,HIGH/2,HIGH+.05]:[.16,HIGH+.05])bar(frame,0,y,l-.08,thick,thick);
 const n=Math.round(l/(light?.42:.17));for(let i=1;i<n;i++)bar(frame,-l/2+i*l/n,HIGH/2+.1,.016,HIGH-.1,.016);
 if(!light&&!gate)for(const y of [.8,1.45])bar(frame,0,y,l-.1,.016,.016);
 if(foot)b.box(0xd0a52a,u,.06,v,.24,.14,.7,{ry});
}
/** Outline of a covered car from the tail to the nose: ahead, height of the roof, half width at the hem and at the top. */
const cover=[[-2.24,.60,.74,.60],[-2.18,.95,.84,.66],[-1.75,1.12,.90,.62],[-1.15,1.42,.92,.60],[-.2,1.49,.93,.60],[.55,1.40,.93,.60],[1.05,1.06,.92,.66],[1.85,.93,.88,.66],[2.2,.72,.78,.58],[2.27,.45,.70,.52]];
/** A car under a cover, nose to the road. The hem hangs in folds just above the ground. */
function covered(b,u,v,color,big){
 const points=[],index=[],ground=b.ground(u,v),slope=(b.ground(u,v+1.3)-b.ground(u,v-1.3))/2.6;
 const rows=[];
 for(let i=0;i<cover.length-1;i++)for(let k=0;k<(light?1:3);k++){const t=k/(light?1:3);rows.push(cover[i].map((a,j)=>a+(cover[i+1][j]-a)*t))}
 rows.push(cover.at(-1));
 rows.forEach(([a,h,w,top],i)=>{
  h*=big;const fold=(i%2?1:-1)*(light?0:.022),belt=Math.min(h*.93,.82);
  for(const [x,y] of [[-w-.03-fold,.10],[-w-fold*.4,belt*.55],[-w+.01,belt],[-top,h-.04],[-top*.45,h],[top*.45,h],[top,h-.04],[w-.01,belt],[w+fold*.4,belt*.55],[w+.03+fold,.10]])points.push(u+x,ground+y-slope*a,-(v-a));
 });
 for(let i=0;i<rows.length-1;i++)for(let j=0;j<9;j++){const a=i*10+j,c=a+10;index.push(a,a+1,c,c,a+1,c+1)}
 const end=(from,flip)=>{for(let j=1;j<9;j++)index.push(...flip?[from,from+j+1,from+j]:[from,from+j,from+j+1])};
 end(0,true);end((rows.length-1)*10,false);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setIndex(index);g.computeVertexNormals();
 b.add(g,color,0,0,0,{fixed:true});
}
/** `poster` is the part of the sign picture that says who has to be beaten. */
export function shutLot(b,look,bays,poster){
 const {side,front,back,gate}=FENCE,along=(from,to)=>{const n=Math.ceil(Math.hypot(to[0]-from[0],to[1]-from[1])/3.5),at=i=>from.map((a,k)=>a+(to[k]-a)*i/n);for(let i=0;i<n;i++)panel(b,at(i),at(i+1))};
 along([-side,front],[-gate,front]);along([gate,front],[side,front]);along([side,front],[side,back]);along([side,back],[-side,back]);along([-side,back],[-side,front]);
 // The gate: two leaves between stout posts, a chain with a padlock where they meet.
 for(const s of [-1,1]){
  panel(b,s<0?[-gate,front]:[.03,front],s<0?[-.03,front]:[gate,front],{gate:true,foot:false});
  b.box(look.trim,s*gate,1.15,front,.18,2.7,.18);b.box(concrete,s*gate,.08,front,.5,.3,.5);
  b.box(0x23282b,s*gate/2,1.22,front-.05,1.8,1.8,.05);b.sign(poster,s*gate/2,1.22,front-.085,1.7,1.7);
 }
 for(let i=0;i<9;i++)b.add(new T.TorusGeometry(.045,.013,light?4:6,light?6:10),zinc,Math.sin(i/9*Math.PI*2)*.13,1.12+Math.cos(i/9*Math.PI*2)*.07,front-.07,{ry:i%2?.9:-.5});
 b.box(0xc79a3a,0,.96,front-.09,.13,.12,.05);b.add(new T.TorusGeometry(.04,.012,light?4:6,light?6:12),0xd5dadb,0,1.03,front-.09);
 const colours=[0x6f7f8c,0x8b8f8c,0x5d6f63,0x77818a];
 bays.forEach(([u,v],i)=>covered(b,u,v,colours[(i*3+1)%4],1+.05*Math.sin(i*2.3)));
}
