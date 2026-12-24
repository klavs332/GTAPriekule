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
 const lime=0xd6d5ca,stone=0xa7a497,mortar=0xb3b2a7,wood=0x594236;
 object(-1.85,1.85,1.05,2.62,()=>{
   part(0,-.055,0,4.14,.33,2.43,stone);
   part(0,1.18,-1.06,3.64,2.16,.19,0xc3bfb0);
   // Weathered plinth and staggered mortar courses on the white brick.
   for(const s of [-1,1]){
     part(s*1.927,.176,0,.27,.25,2.39,0x939181);
     part(s*1.927,1.275,0,.225,1.99,2.31,lime);
     for(let j=0;j<21;j++){
       const h=.347+j*.091;
       part(s*1.927,h,0,.23,.009,2.318,mortar);
       for(let k=0;k<3;k++){
         const d=-1.05+(.55*(j%3)+3*k)*.267;
         part(s*1.927,h+.045,d,.231,.086,.009,0xb7b6ac);
       }
     }
   }
   for(let j=0;j<21;j++)part(0,.347+.091*j,-.963,3.64,.009,.009,0xa9a698);
   // Overlapping tar sheets drain to the back. The open front has a
   // timber lintel and a thin folded metal drip edge.
   for(let j=0;j<15;j++){
     const d=(j-7)*.183,h=2.382+d*.116;
     part(0,h,d,4.36,.096,.192,j%4?0x423e38:0x49453d);
     if(Math.abs(d)<1.17&&h>2.31)
       for(const s of [-1,1])part(1.927*s,(h+2.204)/2,d,.221,h-2.30,.184,lime);
   }
   for(const d of [-1.04,.02,1.04])part(0,2.252+d*.116,d,4.08,.165,.118,wood);
   part(0,2.518,1.383,4.38,.092,.032,0x373737);
   for(const s of [-1,1])beam(at(s*2.174,2.242,-1.364),at(s*2.174,2.56,1.364),.061,.061,0x383531);
   // Bench on square steel feet and an old red bin in the left corner.
   for(const u of [-.70,.41,1.44])part(u,.322,-.68,.089,.42,.33,0x443c32);
   for(let j=0;j<3;j++)part(.37,.547,-.83+.134*j,2.58,.062,.123,wood);
   part(-1.34,.314,-.665,.364,.416,.362,0x78483a);
   part(-1.34,.522,-.665,.39,.038,.39,0x633f32);
   part(-1.34,.544,-.665,.321,.01,.321,0x262523);
   for(let j=0;j<5;j++)for(let i=-1;i<=1;i++)
     part(i*.49-.32,.026,1.45+j*.498,.47,.104,.48,(i+j)%3?0xa9a699:0x928e82);
 });
}
