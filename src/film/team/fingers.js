import {drift,during,rise} from '../puppet.js';

// Capture the solved grip once. The local X hinge flexes towards the palm
// on both hands. The fingers fan out about Z in opposite directions.
export function fingers(bones,side,pose){
 const sign=side==='Left'?1:-1,free=pose==='free',pocket=pose==='pocket';
 const joint=name=>{
  const bone=bones[side+'Hand'+name],base=bone.quaternion.clone();
  return (bend,spread=0)=>{
   bone.quaternion.copy(base);
   bone.rotateX(bend);
   if(spread)bone.rotateZ(sign*spread);
  };
 };
 const wrist=joint('');
 const digits=['Thumb','Index','Middle','Ring','Pinky'].map(name=>[1,2,3].map(n=>joint(name+n)));
 return (time,smile)=>{
  // One loose squeeze and a separate release of the index finger.
  // The little finger starts the grip. The thumb settles last.
  const t=time+(sign>0?0:4.83),phase=t%13.8;
  const release=during(phase,5.06,5.52,5.94,6.53);
  const settle=during(phase,1.19,1.85,2.13,3.04);
  const strength=free?1:pocket?.08:.23;
  if(free)wrist(.021*drift(t*.68)+.027*settle,.015*drift(t*.43,1));
  for(let i=0;i<digits.length;i++){
   const [base,middle,tip]=digits[i];
   const offset=(4-i)*.055;
   const grip=during(phase-offset,1.04,1.61,1.98,2.91);
   const idle=.026*drift(t*.86-i*.1,2)+.012*drift(t*1.1,i);
   // Fingers resting on fabric ease away, then return to contact.
   const load=free?grip*(.096+.017*i):-.14*grip;
   const amount=strength*(idle+load-(i===1?.121:i===2?.058:.025)*release-.028*smile);
   if(i===0){
    base(.44*amount,-.54*amount);middle(.72*amount);tip(.57*amount);
   }else{
    const fan=(2.25-i)*.019*strength*(release-.5*grip);
    base(.83*amount,fan);
    middle(1.16*amount);
    tip(.68*amount*(.84+.16*rise(grip,0,1)));
   }
  }
 };
}
