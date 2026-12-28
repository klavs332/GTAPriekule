// What of the town is near enough to be drawn, to cast a shadow or to have all its corners depends on his place alone. Going through a list
// of a hundred streets, yards or blocks in every frame was a tenth of the work of a phone, also while he stood still.
/** Metres he comes before such a list is looked through again. All of them begin far beyond what can be seen of so little. */
export const STEP=2;
let made=0;
/**
 * `look(x,z)`, only as often as that. After a jump it looks at once. Each list begins at another point of the
 * two metres, so they take turns instead of all meeting in one frame. Nothing that moves by itself belongs in here.
 */
export function seldom(look){
 const first=++made*.618%1*STEP;let X=Infinity,Z=Infinity,come=0;
 return (x,z)=>{
  const moved=Math.sqrt((x-X)*(x-X)+(z-Z)*(z-Z));X=x;Z=z;
  if(moved<STEP){if((come+=moved)<STEP)return;come-=STEP}else come=first;
  look(x,z);
 };
}
