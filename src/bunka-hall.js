// VZD 64460050233001. Local +z faces V1206. The low west wing and
// transverse east roof follow the outline and LĢIA sheet 3132-35_3.
export function bunkaHall({wall,box,roof,window,local,label,flag,weathered}){
 const render=0xf1dbac,cream=0xfff3d9,stone=0x817772,red=0xa23d32,metal=0x433e3d;
 const pi=Math.PI;
 weathered(.21);
 function wing(x,z,w,d,h,paint){
  wall(x,z,w,d,h,paint);
  box(x,-.3,z,w+.14,1.8,d+.14,stone);
  box(x,.65,z,w+.21,.13,d+.21,cream);
  box(x,h-.38,z,w+.14,.26,d+.14,cream);
 }
 wing(-5.5,-1.7,33.8,21.6,8.35,render);
 roof(-5.5,8.3,-1.7,34.9,22.9,3.9,red);
 wing(20.45,4.27,18.1,9.66,4.48,cream);
 roof(20.55,4.4,4.27,19.15,10.75,1.85,red);
 wing(-25.5,1.47,6.2,21.94,7.36,cream);
 local(-25.5,1.47,pi/2,()=>roof(0,7.31,0,23.1,7.32,1.62,red));
 wing(-18.9,10.8,7.0,3.4,7.36,cream);
 box(-18.9,7.36,10.8,7.32,.22,3.85,red);
 for(const x of [-21,-18.9,-16.8])for(const y of [1.2,4.65])window(x,y,12.5,1.39,1.83);
 for(const x of [-26.9,-24.1])for(const y of [1.2,4.65])window(x,y,12.44,1.55,1.83);
 for(const x of [15.7,19.3,22.9,26.5])window(x,1.15,9.1,2.1,2.15,false,2);
 for(let i=0;i<6;i++){
  const x=-13.24+i*3.32;
  window(x,1.28,9.1,2.18,4.95,false,2);
  box(x,3.73,9.18,2.19,.12,.15,cream);
  box(x+1.66,4.22,9.22,.42,7.35,.35,cream);
 }
 for(let i=0;i<3;i++)window(5.9+i*2.15,4.97,9.1,1.42,1.94);
 local(0,0,pi,()=>{
  for(let i=0;i<8;i++)window(-9+i*4.12,2,12.5,2.05,3.84,false,2);
  for(let i=0;i<4;i++)window(-26.6+i*4.17,1.2,.56,1.93,1.96);
 });
 local(-28.6,1.47,-pi/2,()=>{
  for(let i=0;i<5;i++)for(const y of [1.17,4.67])window(-8.1+i*4.05,y,0,2.17,1.82,false,2);
 });
 // Recessed entrance, double doors, canopy, granite steps and handrails.
 box(8.06,2.03,9.13,5.63,3.03,.22,metal);
 for(let i=-2;i<=2;i++){
  const x=8.06+1.1*i;
  box(x,2.13,9.26,1.02,2.56,.075,0x344354);
  box(x,3.02,9.32,1.03,.066,.08,cream);
  if(i===0||i===1)box(x+(i?-.39:.39),1.69,9.39,.049,.62,.08,cream);
 }
 for(let i=0;i<4;i++)box(8.06,.08+i*.167,10.69-i*.21,6.9,.27,3.35-i*.42,stone);
 for(const x of [4.93,11.19]){
  box(x,2.15,11.73,.19,3.47,.19,metal);
  box(x,1.31,10.82,.065,.078,2.1,metal);
  box(x,.92,9.88,.065,.77,.065,metal);
 }
 box(8.06,3.66,10.68,7.28,.25,3.69,cream);
 box(8.06,3.83,10.68,7.34,.12,3.74,red);
 label('BUNKAS KULTŪRAS NAMS',-4.9,7.21,9.46,15.46,1.04,'#76372d','#ffefd7');
 label('BUNKAS PAGASTA PĀRVALDE',8.06,3.78,12.58,6.78,.65,'#203d56','#fffdf2');
 box(12.54,4.49,10.35,.095,9.72,.095,cream);
 flag(12.54,9.25,10.35,-.28,{w:2.6,h:1.3,wind:.56,seed:8});
}
