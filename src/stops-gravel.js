import {CONCRETE} from './street-surface.js';
// The concrete apron of the Smilšu iela shelter continues in short rows
// of paving slabs to the gravel shoulder. Jūrnieki has grass on both sides.
export const gravelPads=[
 [[1267.4,-270.7],[1270.3,-274.1],[1275.8,-269.1],[1273.8,-264.9],[1271.6,-266.7]]
];

export function gravelStops({site,stop,beam}){
 // Only the path is visible on the opposite side in the panorama.
 // Use the ATD location for the return stop.
 stop(15847,1272.95,-254.43,-2.315);
 stop(15848,1268.59,-274.82,.827,{timetable:true});
 stop(1166,-1086.55,1055.25,2.554,{timetable:true});
 stop(11301,-1059.22,1032.79,-.582,{timetable:true});

 const {part,at,object}=site(1273.10,-272.27,-.744);
 const lime=0xe0dfd6,mortar=0xbcbab1,wood=0x544338;
 object(-1.85,1.85,1.05,2.62,()=>{
   part(0,-.055,0,4.14,.33,2.43,0x999485);
   // The back wall is sheltered from the sky. The concrete beneath the
   // seat stays darker than the worn front lip of the same slab.
   part(0,1.18,-1.06,3.64,2.16,.19,lime,CONCRETE);
   const back=[0x716c5f,0x858278,0x93918a,0x999891,0x999892,0x93928d,0x868783,0x727470];
   const inner=[0x777973,0x888a84,0x999b94,0xa6a7a0,0xb0b1aa,0xbabbb3,0xc2c3ba,0xc9c9bf];
   const floor=[0x605e55,0x6e6c63,0x7d7a70,0x8c877a,0x979182,0x9f9889];
   for(let j=0;j<8;j++)part(0,.245+j*.27,-.96,3.64,.27,.018,back[j],CONCRETE);
   for(let j=0;j<6;j++)part(0,.106,-.775+j*.36,3.59,.024,.36,floor[j],CONCRETE);
   // Weathered plinth and staggered mortar courses on the white brick.
   for(const s of [-1,1]){
     part(s*1.927,.079,0,.27,.17,2.39,0x797364);
     part(s*1.927,.198,0,.27,.068,2.39,0x928c7b);
     part(s*1.927,.267,0,.27,.07,2.39,0xaaa593);
     part(s*1.927,1.275,0,.225,1.99,2.31,lime,CONCRETE);
     for(let j=0;j<8;j++)part(s*1.814,1.285,-.8325+j*.265,.022,1.964,.265,inner[j],CONCRETE);
     for(let j=0;j<21;j++){
       const h=.347+j*.091;
       part(s*1.927,h,0,.23,.009,2.318,mortar);
       for(let k=0;k<2;k++){
         const d=-1.05+(.5*(j%2)+(j*3+k*4)%8)*.267;
         part(s*1.927,h+.045,d,.231,.086,.009,0xc5c3b9);
       }
     }
   }
   for(let j=0;j<21;j++){
     const shade=back[Math.floor((j+2)/3)]-0x090908;
     part(0,.347+.091*j,-.949,3.6,.005,.009,shade);
   }
   // Overlapping tar sheets drain to the back. The open front has a
   // timber lintel and a thin folded metal drip edge.
   for(let j=0;j<15;j++){
     const d=(j-7)*.183,h=2.382+d*.116;
     part(0,h,d,4.36,.096,.192,j<5?0x2d2c2b:j<10?0x34322f:0x403b35,CONCRETE);
     if(Math.abs(d)<1.17&&h>2.31)
       for(const s of [-1,1])part(1.927*s,(h+2.204)/2,d,.221,h-2.30,.184,lime);
   }
   for(const d of [-1.04,.02,1.04])part(0,2.252+d*.116,d,4.08,.165,.118,wood);
   part(0,2.518,1.383,4.38,.092,.032,0x373737);
   for(const s of [-1,1])beam(at(s*2.174,2.242,-1.364),at(s*2.174,2.56,1.364),.061,.061,0x383531);
   // Bench on square steel feet and an old red bin in the left corner.
   for(const u of [-.70,.41,1.44])part(u,.322,-.68,.089,.42,.33,0x443c32);
   for(let j=0;j<3;j++)part(.37,.547,-.83+.134*j,2.58,.062,.123,[0x48392f,wood,0x695345][j]);
   part(-1.34,.314,-.665,.364,.416,.362,0x78483a);
   part(-1.34,.522,-.665,.39,.038,.39,0x633f32);
   part(-1.34,.544,-.665,.321,.01,.321,0x262523);
   const slabs=[0xa79c89,0xb0a591,0x948a77,0x9c927e,0xaba08f,0x908673,0xa29682];
   for(let j=0;j<5;j++)for(let i=-1;i<=1;i++){
     if(j===4&&i===1)continue;
     const n=3*j+i+1;
     part(i*.49-.32+.018*Math.sin(n*2),.037-j*.009+.008*Math.cos(n),
       1.45+j*.498+.015*Math.cos(n*4),.45+.018*Math.cos(n),.104,.46,slabs[n%7],CONCRETE);
   }
 });
}
