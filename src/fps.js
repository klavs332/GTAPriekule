// Frames per second and the graphics level beside the clock, for those who switch it on.
const EVERY=500;
export const levelName={poor:'ātra',light:'viegla',medium:'vidēja',full:'pilna',ultra:'Ultra'};
/** `show` gets the text about twice a second and only when it has changed. Between that a frame costs one addition. */
export function frameMeter(level,show){
 const tail=' FPS · '+(levelName[level]||level)+' grafika';
 let since=0,frames=-1,shown=-1;
 return {
  /** Call for every picture drawn. */
  frame(now){
   if(frames<0){since=now;frames=0;return}
   frames++;
   if(now-since<EVERY)return;
   const rate=Math.round(frames*1000/(now-since));
   since=now;frames=0;
   if(rate!==shown){shown=rate;show(rate+tail)}
  },
  /** The game draws less on purpose, in a menu or while the car stands still: that is not counted, the last number stays. */
  rest(){frames=-1}
 };
}
