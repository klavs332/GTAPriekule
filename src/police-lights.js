import * as T from 'three';
import {H} from './height.js';
import {blueLights} from './night.js';
/** Flashing blue bars on the roofs of the patrol cars. Four meshes and one light sprite each. At night
 * every flash also runs over the road and the houses (night.js). */
export function policeLights(scene){
 const bars=[],shine=[0,1].map(()=>({x:0,y:0,z:0,dx:0,dz:0,level:0})),lit=[];let clock=0;
 const c=document.createElement('canvas');c.width=c.height=64;
 const g=c.getContext('2d'),fade=g.createRadialGradient(32,32,0,32,32,32);
 fade.addColorStop(0,'#fff');fade.addColorStop(.2,'#5f8dff');fade.addColorStop(1,'#0030ff00');g.fillStyle=fade;g.fillRect(0,0,64,64);
 const halo=new T.CanvasTexture(c),box=new T.BoxGeometry(.5,.1,.22),foot=new T.BoxGeometry(1.12,.04,.26);
 function make(){
  const group=new T.Group(),base=new T.Mesh(foot,new T.MeshBasicMaterial({color:0x14181c}));base.position.y=-.06;group.add(base);group.rotation.order='YXZ';
  const lamps=[-1,1].map(s=>{
   const lens=new T.Mesh(box,Object.assign(new T.MeshBasicMaterial({color:0x1238b8}),{defines:{GLOW:1}})),glow=new T.Sprite(new T.SpriteMaterial({map:halo,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false}));
   lens.position.x=glow.position.x=s*.28;glow.position.y=.05;group.add(lens,glow);return {lens,glow};
  });
  scene.add(group);return {group,lamps};
 }
 /** `list` is what the world draws; only entries with police:true get a bar. */
 return (dt,list,night=1)=>{
  clock+=dt;lit.length=0;let n=0;
  for(const o of list)if(o.police){
   const {group,lamps}=bars[n]||=make(),f=Math.sin(o.dir),k=-Math.cos(o.dir);n++;
   group.visible=true;group.position.set(o.x-f*.1,H(o.x,o.z)+1.53,o.z-k*.1);
   group.rotation.set(Math.atan((H(o.x+f*1.35,o.z+k*1.35)-H(o.x-f*1.35,o.z-k*1.35))/2.7),-o.dir,0);
   // Two short flashes on the left, then two on the right.
   lamps.forEach(({lens,glow},i)=>{
    const t=(clock*1.9+i*.5)%1,on=t<.11||t>.2&&t<.31;
    lens.material.color.setHex(on?0xbcd0ff:0x1238b8);glow.visible=on;glow.scale.setScalar(1.6+1.6*night);
    // The mirror behind each lamp turns, so the light sweeps along the walls while it flashes.
    if(on&&night>.2&&n<=2){
     const l=shine[n-1],turn=clock*5.6*(i?1:-1)+i*Math.PI,s=(i?.28:-.28);
     l.x=o.x-k*s;l.z=o.z+f*s;l.y=group.position.y+.1;l.dx=Math.sin(turn);l.dz=-Math.cos(turn);l.level=2.2*night;lit.push(l);
    }
   });
  }
  for(let i=n;i<bars.length;i++)bars[i].group.visible=false;
  blueLights(lit);
 };
}
