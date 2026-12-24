import {houseStyle,streetStyle} from './neighbourhoods.js';

// Short lengths visible from named streets. Local u follows the fence,
// v points into the garden. The centre of an entrance is u=0.
export function surveyedYards(){
  const list=[];
  function run(seed,X,Z,dx,dz,wings,detail={}){
    const len=Math.hypot(dx,dz),ax=dx/len,az=dz/len;
    const pt=(s,v=0)=>[X+ax*s-az*v,Z+az*s+ax*v];
    const {fence,paint,gate,pier,height}=houseStyle({i:seed});
    const yard={X,Z,pt,seed,wings,beds:[],parcel:true,corner:true,vertical:seed===655484176||seed===655484170,
      finish:{fence,paint,gate,pier,height},...detail};
    list.push(yard);
    return yard;
  }
  function entrance(seed,x,z,dx,dz,left,right,width,iron,finish){
    const half=width/2,shut=iron==='scroll'||iron==='cross';
    const yard=run(seed,x,z,dx,dz,[[-half,-left],[half,right]]);
    if(finish)yard.finish=finish;
    yard.leaves=[-1,1].map(side=>{
      // The ornate gates at Galvenā 11 and Liepu 4 close off private lawns.
      // Keep side drives and mapped paths clear at the other addresses.
      const length=half-(shut?.07:.18);
      const pt=shut?(u,v)=>yard.pt(side*(length-u),v):
        (u,v=0)=>yard.pt(side*(half+.395*u)-.919*v,.175+.919*u+side*.395*v);
      const style=seed===654605306?{...yard.finish,fence:'mesh'}:yard.finish;
      return {pt,wings:[[0,length]],seed,leaf:true,iron,vertical:yard.vertical,finish:style};
    });
    return yard;
  }
  entrance(655766639,-189.82,-1089.26,-.016,1,4.4,18.3,4.18,'bars'); // Aizputes 33
  entrance(653641217,115.75,401.4,-1,-.19,6.6,6.9,3.65); // Ceriņu 3
  entrance(653641219,108.7,413.1,1,.19,8.5,10.8,5.25);   // Ceriņu 4
  run(653641220,133.7,405.9,1,.19,[[0,5.6]],{bush:.74,r:.34});
  entrance(659792007,726.1,-920.9,-1,-.616,6.1,5.45,3.92); // Brīvības 47
  entrance(654605290,-340.8,-692.7,-1,.17,12,9.7,3.74); // Paplakas 6
  entrance(627441547,-343.1,-678.1,1,-.17,8.5,11,3.88); // Paplakas 5
  entrance(654605291,-374.1,-686.9,-1,.17,9,12.7,3.63); // Paplakas 10
  entrance(654605306,-421.5,-663.9,1,-.166,14.4,4.5,3.93); // Paplakas 13
  entrance(943350657,-620.8,-1253.5,1,-.69,5.8,16,3.95); // Lauku 1
  run(-64820060036002,-732.6,-1177.9,1,-.64,[[0,15.7]],{arched:true});
  entrance(655766651,-540.3,-1224.7,.69,.73,3.5,22,3.75); // Liepājas 13
  const main=entrance(662458285,209.6,-768.9,-1,-.387,3.2,10.2,3.92,'scroll');
  main.wings.shift();
  run(662458285,...main.pt(-3.2),-1,-.387,[[0,1.24]],{leaf:true,iron:'scroll'});
  entrance(653641232,56.35,460.3,.74,-.67,7.3,3.25,2.38,'cross');
  // The gates on Galvenā are separated by a footway from the carriageway.
  entrance(655484176,872,-508.7,1,.37,4.6,12.4,3.9);
  entrance(655484170,890.1,-503.3,1,.37,5.6,20.8,3.86);
  entrance(658319931,901.6,-513.1,-1,-.37,7,9,3.84,'bars');
  entrance(655484233,771.65,-499.95,-.35,1,7.88,2.4,3.8,'scroll'); // Rīta 7
  // Along the right side of the Pļavu track, approached from Tirgus.
  run(0,670.6,-1073.5,-30.57,-24.35,[[0,30.5]],{finish:streetStyle('Pļavu iela')});
  // The measured fence on Ūdens starts beyond the entrance to the allotments.
  run(1209153295,718.51,-1153.33,-59.69,-39.88,[[.13,68.39]],{masonry:true});
  entrance(660320505,667.65,-1173.51,1,.72,7.15,9.3,4.17,'farm',
    {fence:'mesh',paint:'#6c5846',gate:'#594c41',height:1.06});
  // Field edges near Klusā, Lāčplēša, Ķieģeļu and Kalēju.
  run(659223471,815.7,-686.2,.5,-1,[[0,14.4]],{bush:.88,r:.32});
  run(659223478,829.6,-713.3,.5,-1,[[0,19.5]],{finish:{fence:'mesh',paint:'#54473e',height:.89}});
  run(653823007,937.2,-31.2,.76,-1,[[0,37.6]],{bush:1.75,r:.77});
  run(660320452,440.75,-1248.5,.4,-1,[[0,5.1],[6.54,16.3]],{bush:.71,r:.37});
  run(658620096,74.9,-1079.3,1,.28,[[0,11.3]]);
  // Electricity cabinets by the field track at Brīvības 12.
  for(const [x,z,height,width] of [[133.94,-1420.57,.96,.46],[134.71,-1421.54,1.34,.57]]){
    run(0,x,z,.59,-.81,[[-width/2,width/2]],{cabinet:true,finish:{height,fence:'mesh'}});
  }
  // A line of low fieldstones at the mouth of Lībju.
  for(const [x,z,r] of [[1614.6,-352.2,.34],[1615.7,-350,.28],[1616.6,-347.8,.33],
                        [1617.5,-345.6,.25],[1618.4,-343.1,.29]]){
    run(0,x,z,.38,.92,[],{stone:r});
  }
  return list;
}

// Two different iron patterns, formed in the same cutout batch as the
// fence. The centre of each pair is at the far end of either gate leaf.
export function ironwork(pattern,length,point,box,quad,colour){
  const scroll=pattern==='scroll',cross=pattern==='cross',farm=pattern==='farm';
  const top=s=>scroll?1.06+.235*(1-Math.cos(s*Math.PI/length)):cross?.81:farm?1.04:1.26;
  function strip(s,y,t,h,w=.024){
    quad(point(s,y,0),point(t,h,0),point(t,h+w,0),point(s,y+w,0),colour);
  }
  for(const u of [0,length])box(u,0,.09,.055,top(u)-.06,.062,colour);
  if(farm){
    for(const y of [.105,.56,1.04])box(length/2,0,y,length,.036,.034,colour);
    strip(0,.1,length,1.03,.04);strip(0,1.03,length,.1,.04);
    return;
  }
  for(const y of [.105,scroll?.31:.45])box(length/2,0,y,length,.026,.031,colour);
  const n=cross?4:scroll?10:14;
  for(let i=0;i<n;i++){
    const s=i*length/n,t=(i+1)*length/n,m=(s+t)*.5;
    strip(s,top(s),t,top(t));
    if(!cross){
      box(m,0,.115,.019,top(m)-.11,.019,colour);
      if(!scroll)continue;
      strip(s,top(s)-.14,t,top(t)-.14,.017);
      for(const v of [s,t]){
        strip(v,.24,m,.37,.017);
        strip(v,top(v)-.067,m,top(m)-.15,.016);
      }
    }else{
      strip(s,.135,t,.79,.028);strip(s,.79,t,.135,.028);
    }
  }
}
