import * as T from 'three';
import {paintedLabel} from './car.js';

// Project the optics onto the curved lenses of the supplied shells.
export function lens(mesh,kind){
 const cls=kind==='cls500',head=mesh.name==='body lamp',m=mesh.material;
 const g=mesh.geometry,p=g.attributes.position,uv=[];
 for(let i=0;i<p.count;i++){
  const x=Math.abs(p.getX(i)),y=p.getY(i);
  uv.push(head?(x-.29)/.36:cls?(x-.37)/.47:(x-.358)/.43,head?(y-.522)/.116:cls?(y-.697)/.238:(y-.663)/.163);
 }
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 if(m.map)return;
 m.color.setHex(0xffffff);
 const label=paintedLabel(256,96,c=>{
  c.fillStyle=head?'#545968':'#580612';c.fillRect(0,0,256,96);
  if(head){
   for(const [x,r] of [[48,33],[166,50]]){
    for(const [k,col] of [[1,'#e1e4e6'],[.93,'#686d73'],[.82,'#a4a9ad'],[.65,'#d7d9de'],[.26,'#7f8e98'],[.14,'#ffffff']]){
     c.fillStyle=col;c.beginPath();c.arc(x,44,r*k,0,Math.PI*2);c.fill();
    }
   }
   c.fillStyle='#cacfd7';c.fillRect(0,79,256,7);
  }else{
   c.fillStyle='#ac0917';c.fillRect(2,2,252,92);
   for(let j=5;j<96;j+=7){c.fillStyle=j%2?'#ce1723':'#7b0816';c.fillRect(0,j,256,3)}
   if(cls){
    c.fillStyle='#caccce';c.beginPath();c.moveTo(6,33);c.lineTo(66,31);c.lineTo(225,50);c.lineTo(4,64);c.fill();
   }else{
    c.fillStyle='#d9dbda';c.fillRect(0,8,105,34);
    c.fillStyle='#ed8714';c.fillRect(105,8,148,34);c.fillStyle='#3b1016';c.fillRect(98,0,5,96);
   }
  }
  c.fillStyle='#ffffff2a';for(let i=0;i<256;i+=5)c.fillRect(i,0,2,96);
 });
 m.map=m.emissiveMap=label.map;
}
