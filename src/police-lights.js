import * as T from 'three';
import {H} from './height.js';
import {blueLights} from './night.js';
import {roofBar} from './superb.js';
/** What makes the bar on the roof of a patrol Superb flash: a bright cover over the blue end (the car's right)
 * and one over the red end, each with a halo. The bar itself belongs to the car. At night every blue flash
 * also runs over the road and the houses (night.js). */
export function policeLights(scene){
 const bars=[],shine=[0,1].map(()=>({x:0,y:0,z:0,dx:0,dz:0,level:0})),lit=[];let clock=0;
 const halo=(mid,edge)=>{
  const c=document.createElement('canvas');c.width=c.height=64;
  const g=c.getContext('2d'),fade=g.createRadialGradient(32,32,0,32,32,32);
  fade.addColorStop(0,'#fff');fade.addColorStop(.2,mid);fade.addColorStop(1,edge);g.fillStyle=fade;g.fillRect(0,0,64,64);
  return new T.CanvasTexture(c);
 };
 const {x:out,y:up,z:back,size}=roofBar,box=new T.BoxGeometry(...size.map(v=>v+.012));
 const ends=[{side:-1,tint:0xffb0a4,map:halo('#ff3b28','#ff100000')},{side:1,tint:0xbcd0ff,map:halo('#5f8dff','#0030ff00')}];
 function make(){
  const group=new T.Group();group.rotation.order='YXZ';
  const lamps=ends.map(({side,tint,map})=>{
   const lens=new T.Mesh(box,Object.assign(new T.MeshBasicMaterial({color:tint}),{defines:{GLOW:1}})),glow=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false}));
   lens.position.set(side*out,up,back);glow.position.set(side*out,up+.05,back);group.add(lens,glow);return {side,lens,glow};
  });
  scene.add(group);return {group,lamps};
 }
 /** `list` is what the world draws; only entries with police:true get a bar. */
 return (dt,list,night=1)=>{
  clock+=dt;lit.length=0;let n=0;
  for(const o of list)if(o.police){
   const {group,lamps}=bars[n]||=make(),f=Math.sin(o.dir),k=-Math.cos(o.dir);n++;
   group.visible=true;group.position.set(o.x,H(o.x,o.z),o.z);
   group.rotation.set(Math.atan((H(o.x+f*1.35,o.z+k*1.35)-H(o.x-f*1.35,o.z-k*1.35))/2.7),-o.dir,0);
   // Two short flashes on the left, then two on the right.
   lamps.forEach(({side,lens,glow},i)=>{
    const t=(clock*1.9+i*.5)%1,on=t<.11||t>.2&&t<.31;
    lens.visible=glow.visible=on;glow.scale.setScalar(1.6+1.6*night);
    // The mirror behind the blue lamp turns, so the light sweeps along the walls while it flashes.
    if(on&&side>0&&night>.2&&n<=2){
     const l=shine[n-1],turn=clock*5.6,s=side*out;
     l.x=o.x-f*back-k*s;l.z=o.z-k*back+f*s;l.y=group.position.y+up+.1;l.dx=Math.sin(turn);l.dz=-Math.cos(turn);l.level=1.6*night;lit.push(l);
    }
   });
  }
  for(let i=n;i<bars.length;i++)bars[i].group.visible=false;
  blueLights(lit);
 };
}
