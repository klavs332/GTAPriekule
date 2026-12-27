// Skolas iela 11. The nave, buttresses, round east end and west tower
// follow VZD 64580010225001. The open trusses are visible in cycle 6.
export function gramzdaChurch({local,box,wall,window,drum,limb,arch,ball,weathered}){
 const stone=0x9a8b7e,cap=0xc6bbae,trim=0xe6ded0,iron=0x454444,timber=0x685040;
 weathered(.6);
 for(const side of [-1,1]){
  local(-.95,side*5.88,side===1?0:Math.PI,()=>{
   wall(0,0,32,.65,6.15,stone,-.35);
   box(0,5.84,0,32.2,.19,.81,cap);
   box(0,.27,0,32,.63,.89,stone);
   for(const x of [-11.2,-3.7,3.8,11.3]){
    box(x,2.52,.85,.58,5.85,1.58,stone);
    box(x,5.45,.85,.68,.18,1.68,cap,0,.18);
   }
   for(const x of [-7.5,0,7.5])window(x,1.14,.325,1.88,3.96,true,2);
  });
 }
 // Leave the courtyard open to the sky.
 for(let i=0;i<14;i++){
   const a=(i+.5)*Math.PI/14;
   local(15+5.88*Math.sin(a),5.88*Math.cos(a),a,()=>{
    box(0,2.63,0,1.44,6.37,.65,stone);
    box(0,5.88,0,1.48,.18,.79,cap);
   });
 }
 for(let x=-15.8;x<15;x+=3.8){
   for(const s of [-1,1])limb([x,5.95,s*6.28],[x,10.05,0],.115,timber);
   box(x,6,0,.18,.2,12.4,timber);
 }
 box(-.6,10.04,0,30.8,.21,.23,timber);
 box(-16.65,2.46,0,.68,6.8,12.36,stone);
 wall(-18.1,0,5.9,5.06,15.2,cap,-.7);
 for(const y of [.42,6.1,10.8,14.4])box(-18.1,y,0,6.12,.28,5.34,trim);
 for(let i=0;i<4;i++)local(-18.1,0,i*Math.PI/2,()=>{
   const face=i%2?2.95:2.53;
   arch(0,11.18,face,1.72,2.88,trim);
   arch(0,11.24,face+.06,1.41,2.66,iron);
   for(let j=0;j<7;j++)box(0,11.45+j*.24,face+.14,1.4,.13,.09,timber);
   if(i===3)arch(0,0,face,2.32,3.51,timber);
 });
 drum(-18.1,16.92,0,4.36,4.65,iron,.06,4,Math.PI/4);
 ball(-18.1,19.28,0,.22,0xe9b24c);
 box(-18.1,20.18,0,.12,1.8,.12,iron);
 box(-18.1,20.46,0,.12,.12,1.04,iron);
}
