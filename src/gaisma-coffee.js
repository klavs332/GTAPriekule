import {PlaneGeometry} from 'three';

// The two tall prints lie sideways, sharing one shop atlas cell with the canopy lettering.
export function coffee({box,local,put,art},x,y){
  const [u,v,w,h]=art('kafija','#ece7d9','#fff',(c,text)=>{
    const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
    function cup(x,y,s){
      c.save();c.translate(x,y);c.scale(s,s);
      c.fillStyle='#fffbec';c.beginPath();c.moveTo(-14,-18);c.lineTo(14,-18);c.lineTo(10,18);c.lineTo(-10,18);c.fill();
      rect(-16,-21,32,5,'#fff');rect(-12,-7,24,16,'#a77944');
      c.beginPath();c.ellipse(0,1,3,6,.55,0,Math.PI*2);c.fillStyle='#492d24';c.fill();
      c.restore();
    }
    c.save();c.translate(3,125);c.rotate(-Math.PI/2);
    const gold=c.createLinearGradient(0,0,0,246);
    gold.addColorStop(0,'#ffec53');gold.addColorStop(.24,'#c89e0b');gold.addColorStop(1,'#977416');
    rect(-2,-2,126,250,gold);rect(6,1,110,10,'#fffddf');
    rect(19,24,84,201,'#e5c27b');rect(21,26,80,197,'#1c1d24');
    rect(27,32,46,46,'#4431b7');text('KAFIJA',50,43,9);
    for(let i=0;i<3;i++)cup(36+i*14,64,.32);
    rect(81,52,15,20,'#434952');rect(83,55,11,6,'#73cdf5');rect(81,86,15,3,'#999');
    rect(30,85,40,38,'#f8f6df');
    for(let i=0;i<7;i++)rect(33,88+i*5,34,2,'#9bacc5');
    rect(27,128,46,31,'#070813');rect(28,166,45,48,'#29219d');cup(50,191,.88);
    c.restore();
    c.save();c.translate(266,124);c.rotate(-Math.PI/2);
    rect(0,0,83,242,'#e3dfd9');rect(15,26,53,119,'#54458d');cup(41,88,1.3);
    for(let i=0;i<6;i++)rect(19,209+3*i,45,1.4,'#42362a');
    c.restore();
    rect(263,0,248,34,'#bdb7a5');c.fillStyle='#403b33';c.font='bold 18px Arial';
    c.textAlign='center';c.textBaseline='middle';c.fillText('XXL KAFIJA LĪDZŅEMŠANAI',386,18,227);
  });
  const gold=0xe8b912,black=0x202126,turn=Math.PI/2;
  box(x,y+.045,.48,.96,.09,.75,black);
  box(x,y+1.11,.48,1,2.04,.8,gold);
  box(x,y+2.205,.56,1.08,.15,1,0xeee7d7);
  put(new PlaneGeometry(1.075,.145),x,y+2.205,1.064,0xffffff,[u+w*.52,v+h*.78,w*.48,h*.22,7]);
  // Projecting strip under the hood and its diffuser.
  box(x,y+2.071,.914,.918,.083,.061,0xfffcde);
  put(new PlaneGeometry(.13,.91),x,y+2.126,.965,0xffffff,[u+.004*w,v+.1*h,.016*w,.8*h,7],turn,turn);
  put(new PlaneGeometry(2.03,.984),x,y+1.11,.885,0xffffff,[u,v,w*.486,h,7],0,-turn);
  box(x-.09,y+1.08,.914,.4,.026,.067,0xcacccd);
  for(const s of [-1,1])local(x+s*.504,.48,s*turn,()=>{
    put(new PlaneGeometry(1.96,.695),0,y+1.11,0,0xffffff,[u+w*.52,v,w*.48,h*.68,7],0,-turn);
  });
}
