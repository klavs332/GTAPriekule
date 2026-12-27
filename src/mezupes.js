// Purmsātu muiža, VZD 64980040149001. The origin is at the crossing of the
// ridges. +z faces the school drive, +x the passage to the north building.
// Roof profiles from LĢIA 3132-15-43, façade finishes and openings estimated.
export const mezupesSites={
 796279851:['Mežupes pamatskola',-3198.44,3003.815,1.89972,mezupes]
};

function mezupes({local,box,wall,drum,window,roof,shape,ring,surround,label,limb,flag,weathered}){
 const lime=0xefe9d8,sand=0xe1cfac,stone=0x827974,iron=0x394252,sheet=0x525b65;
 const glass=0x344354,oak=0x754533,brass=0xbca475,half=Math.PI/2,sides=[-1,1];
 weathered(.21);
 // The long hall, the projecting central bay and two short links have
 // different eave heights. Extend plinths into the slope on the south.
 function block(x,z,w,d,h,colour){
  wall(x,z,w,d,h,colour);
  box(x,-.61,z,w+.08,2.1,d+.08,stone);
  ring(x,h-.41,z,w,d,[[0,0],[.09,.06],[.09,.18],[.24,.27],[.24,.4]],lime);
 }
 block(0,0,43.46,16.18,6.21,sand);
 block(0,0,12.1,19.36,10.36,sand);
 block(-23.27,2.26,3.2,10.86,6.17,lime);
 block(27.32,-.78,11.38,3.72,4.12,lime);
 box(27.32,4.18,-.78,11.7,.19,4.06,sheet);
 roof(-3.55,6.23,0,51.58,17.74,6.96,sheet);
 // The transverse wing rises a full floor above the lower roof edges.
 block(-29.82,9.89,10.03,28.86,9.82,lime);
 local(-29.82,9.89,half,()=>roof(0,9.86,0,30.05,11.08,3.03,sheet,4.67));
 local(0,0,half,()=>roof(0,10.4,0,20.62,13.07,2.9,sheet));
 for(const side of sides)local(0,0,side>0?0:Math.PI,()=>{
  // The narrow dormer on each face shares the same position along the ridge.
  const x=11.42*side;
  wall(x,5.67,4.34,3.92,2.91,sand,6.22);
  local(x,5.23,half,()=>roof(0,9.12,0,5.45,4.98,1.65,sheet));
  shape([[-2.17,0],[2.17,0],[0,1.5]],sand,x,9.11,7.56,.075);
  for(const s of sides)window(x+s*.88,7.39,7.63,1.12,1.29);
  for(const s of sides){
   for(const u of [7.95,10.97,13.99,17.01,20.03]){
    window(s*u,1.05,8.09,1.39,2.33);
    window(s*u,4.16,8.09,1.28,1.13);
   }
   box(s*13.9,3.79,8.12,15.63,.105,.17,lime);
   drum(s*21.35,3.02,8.27,.065,6.06,iron);
  }
  // Central gables, with the taller windows on the stair landing.
  shape([[-6.05,0],[6.05,0],[6.05,.25],[0,2.94],[-6.05,.25]],sand,0,10.34,9.58,.1);
  box(0,10.34,9.78,12.19,.13,.28,lime);
  for(const s of sides){
   box(s*3,11.9,9.74,6.66,.15,.22,lime,-s*.419);
   box(s*5.77,5.25,9.73,.46,9.64,.15,lime);
   box(s*5.77,.62,9.78,.65,.36,.25,stone);
   window(s*3.86,1.08,9.68,1.48,2.32);
   window(s*3.86,4.61,9.68,1.48,2.28);
   window(s*3.86,7.91,9.68,1.34,1.42);
  }
  window(0,4.61,9.68,2.32,2.28,false,2);
  window(0,7.91,9.68,2.32,1.42,false,2);
  window(0,10.81,9.68,.96,1.29,true);
  box(0,7.47,9.69,12.1,.16,.16,lime);
  if(side<0)window(0,1.08,9.68,2.32,2.32,false,2);
 });
 // Close both ends of the older range up to the underside of the overhang.
 for(const s of sides)local(s*21.73,0,s*half,()=>{
  shape([[-8.09,0],[8.09,0],[8.09,.64],[0,6.97],[-8.09,.64]],sand,0,6.18,-.09,.09);
  for(const x of [-5.64,5.64])if(s>0||x<0)window(x,1.05,0,1.36,2.36);
  for(const x of [-1.46,1.46])window(x,7.36,0,1.36,1.98);
 });
 for(const s of sides)local(-29.82,9.89,s*half,()=>{
  for(const x of [-12,-8.56,-5.12,-1.68,1.76,5.2,8.64,12.08]){
   if(s>0&&x>1.76)continue;
   for(const y of [.65,3.68,6.71])window(x,y,5.015,1.46,2,false,2);
  }
 });
 for(const s of sides)local(-29.82,9.89,s>0?0:Math.PI,()=>{
  for(const x of [-3,0,3])for(const y of [.65,3.68,6.71])window(x,y,14.43,1.46,2);
 });
 for(const x of [23.65,26.05,28.45,30.85])window(x,1.27,1.08,1.47,1.86);
 for(const [x,z,h] of [[11.7,-.99,14.39],[5.6,-.93,14.05],[-9.2,-.92,13.96],[-22.4,.74,13.62],[-30.22,7.1,13.77],[-30.22,19.2,13.59]]){
  box(x,h-1.42,z,.66,2.84,.72,stone);
  box(x,h-.13,z,.88,.26,.95,iron);
 }
 // Oak double doors, canopy, a brass plaque and a Latvian flag beside the steps.
 weathered(.07);
 surround(0,.61,9.68,2.25,2.75,.24,.17,lime);
 box(0,1.99,9.74,2.25,2.75,.12,oak);
 box(0,3.02,9.82,2.05,.48,.06,glass);
 for(const s of sides){
  box(.55*s,2.01,9.82,.85,1.21,.06,glass);
  box(.55*s,1.01,9.83,.85,.53,.08,0x623321);
  box(.13*s,1.62,9.93,.035,.43,.09,brass);
  limb([1.51*s,2.71,9.71],[1.51*s,3.47,11.15],.045,iron);
 }
 box(0,3.56,10.47,4.04,.13,1.73,iron,0,.089);
 box(0,3.99,9.76,5.69,.67,.16,lime);
 label('MEŽUPES PAMATSKOLA',0,3.99,9.85,5.52,.55,'#263b43','#fff3d3');
 box(2.07,2.25,9.76,.92,.72,.16,brass);
 label('Purmsātu muiža',2.07,2.25,9.85,.89,.34,'#c7ae70','#352e29');
 limb([-2.18,3.08,9.75],[-2.18,5.44,11.56],.039,oak);
 flag(-2.18,5.38,11.52,-2.81,{w:1.75,h:.875,seed:4});
 for(let i=0;i<4;i++){
  const d=2.61-i*.36;
  box(0,-.33+i*.16,9.65+d/2,4.4,1,d,stone);
  box(0,.17+i*.16,9.65+d-.1,4.4,.046,.2,0xbdb7a6);
 }
 for(const s of sides){
  const x=s*2.02;
  for(const [z,y] of [[10.06,1.54],[11.17,1.54],[12.15,1.08]])drum(x,y/2,z,.034,y,iron);
  limb([x,1.54,10.06],[x,1.54,11.17],.045,iron);
  limb([x,1.54,11.17],[x,1.08,12.15],.045,iron);
 }
}
