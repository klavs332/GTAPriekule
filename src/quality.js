// Each graphics level remembers its own scale. HD can halve its higher starting resolution for even frames.
export const pictureSettings={
 poor:{key:'priekule.asums.atra',lowest:.55,rate:60},
 light:{key:'priekule.asums',lowest:.7,rate:60},
 hd:{key:'priekule.asums.hd',lowest:.5,rate:60},
 medium:{key:'priekule.asums.videja',lowest:.7,rate:60},
 full:{key:'priekule.kvalitate',lowest:.55,rate:60},
 ultra:{key:'priekule.kvalitate.ultra',lowest:.5,rate:60}
};
/** Points of the picture to one of the page on a newer iPhone. It may go as coarse as the others, see world.js. */
export const CRISP=1.75;
/** The same for the cheapest graphics there: enough to read the signs, the light ones have 1.75. */
export const CLEAR=1.6;
/** The choice of a computer with a fast screen. Its size is remembered separately. */
export const FAST=140;
/** The choice of a computer that should work less: every other picture of an ordinary screen. */
export const CALM=30;
/** A screen of about 90 frames, as many phones of Samsung have. */
export const brisk=screen=>screen>75&&screen<=100;
/** `every`: a phone with such a screen shows every frame, coarser if it must, or every second one, see evenPace(). Each pace has its own size. */
export function pictureFor(level,screen=0,ultra=false,computer=level==='full',plus=false,every=1){
 const known=pictureSettings[level==='full'&&ultra?'ultra':level];
 // Even fewer, down to 30, are the last resort of the cheapest graphics, see evenPace(). Then there is time for a sharp picture.
 if(!computer&&every>1&&screen/every<=50&&!(brisk(screen)&&every===2))return {...known,key:known.key+'.'+Math.round(screen/every),rate:screen/every};
 if(!computer&&brisk(screen))return every>1?{...known,key:known.key+'.45',rate:screen/2}:{...known,key:known.key+'.90',lowest:.7,rate:screen};
 // A computer may go coarser than a phone: its picture is larger.
 const own=plus?{...known,key:known.key+'.plus'}:computer&&level!=='full'?{key:known.key+'.dators',lowest:.55,rate:60}:known;
 if(computer&&screen===CALM)return {...own,key:own.key+'.30',rate:CALM};
 return computer&&screen>66?{...own,key:own.key+'.140',rate:Math.min(FAST,screen)}:own;
}
/** Finds out how many frames a second the screen shows. Call while nothing is drawn, as in the menus. */
export function screenWatch(){
 let last=null,times=[],best=0;
 return {
  get rate(){return best},
  rest(){last=null;times=[]},
  /** True when a faster screen has been found than known so far. */
  see(now){
   if(last!==null&&now>last)times.push(now-last);
   last=now;if(times.length<40)return false;
   const middle=times.sort((a,b)=>a-b)[20],usual=times.filter(t=>t<middle*1.5);times=[];
   const rate=Math.round(1000*usual.length/usual.reduce((a,b)=>a+b,0));
   if(rate<=best)return false;
   best=rate;return true;
  }
 };
}
/**
 * Even frames on a phone. When it cannot keep up, some frames stay on the screen for one tick and some for two, and that
 * trembles more than fewer frames that all stay equally long. The phone gets less hot as well. A screen of 120 or 144 goes down to a half,
 * and so does one of 90, but only when fewer pixels are of no more use (`spent`): half of 90 is a good deal less than half of 120.
 * `last`: the cheapest graphics have nothing lighter below them, so they may go down to 30, also on a screen of 60.
 * `desk`: a computer. A short burst or one late frame in eight is hardly seen there, so it takes more to slow it down, and never below 60.
 */
export function evenPace(last=false,desk=false){
 let every=1,drawn=null,times=0,late=0;
 // Many phones change between 90 and 60 by themselves, to save power or for a menu, so the frames tell: null until they have.
 let called=null,full=0,longer=0,ninety=null;
 const is90=screen=>ninety??brisk(screen);
 const shows=screen=>screen>100?screen:is90(screen)?90:60;
 let seen=[],found=0; // a computer: the short times between two calls, and how many frames a second they tell of
 let held=0,wait=10; // seconds since the last change, and how long to stay with fewer
 let trying=false; // more frames than before are being tried: whether it works is seen soon
 const turn=n=>{trying=n<every;every=n;held=times=late=0};
 return {
  get every(){return every},
  /** How many frames a second the screen of `screen` shows just now. */
  shows,
  /** The next frame does not follow on the last one: there was a menu, or the car stood still. */
  rest(){drawn=called=null},
  /** Whether to draw now. `screen` is how many frames a second the screen shows, `spent` whether fewer pixels are of no more use. */
  due(now,screen,spent=true){
   if(desk){
    // A busy menu may have measured half of the screen or less. The quickest quarter of the frames that no slower screen could show is one tick each.
    const gap=called===null?0:now-called;called=now;
    if(gap>2&&gap<9.2&&seen.push(gap)===60){found=Math.round(1000/seen.sort((a,b)=>a-b)[15]);seen=[]}
    if((screen=Math.max(screen,found))<=100)return true;
   }
   const fast=screen>100;
   if(!fast){
    const ticks=called===null?0:(now-called)*.09;called=now;
    if(ticks>.85&&ticks<1.25)full++;else if(ticks>1.35&&ticks<1.65)longer++;
    if(full+longer>=90){const was=is90(screen);ninety=full>longer;if(ninety!==was)turn(1);full=longer=0}
   }
   const rate=shows(screen);if(rate===60&&!last)return true;
   const tick=1000/rate,gone=drawn===null?Infinity:now-drawn;
   // A screen measured at 60 in a menu may already be back at 120 or 144. Only skip ticks on purpose.
   if(every>1&&gone<(every-.5)*tick)return false;
   drawn=now;if(gone>100)return true;
   held+=gone/1000;times++;if(gone>(every+.5)*tick)late++;
   if(every>1&&held>wait&&times>=90&&late<times*(rate/every<=36?.08:.03)){turn(every-1);return true}
   if(held>10)trying=false;
   if(times<(desk&&!trying?240:90))return true;
   const share=late/times,more=every<(last?Math.round(rate/30):desk?Math.max(2,Math.floor(rate/60)):2);
   // Every try that does not last puts the next one off for longer: with `last` it may be a while until the pixels are `spent`. A screen that itself shows 30 is late all the time, and even.
   if(more&&(desk&&fast?share>.25:every===1&&fast?share>.12:spent&&share>(every===1&&rate>60?.2:.3)&&(rate>60||share<.9))){wait=held<(last?40:10)?Math.min(320,wait*2):20;turn(every+1)}
   else if(more||held>wait){times=late=0;if(every>1&&held>wait)held=0}
   return true;
  }
 };
}
const WINDOW=60;
/** `lowest` is the smallest share of the full width and height, 0..1, `known` what suited this device last time,
 * `rate` the frames a second to aim at. */
export function pictureQuality(lowest,known=1,rate=60,guarded=false){
 const aim=1/rate,slow=aim*1.068,smooth=aim*1.032;
 let value=known>=lowest&&known<1?known:1,times=[],length=0;
 let pause=20,rest=value<1?pause:0,raised=Infinity;  // seconds until a sharper picture may be tried, and since it was
 let deferred=false; // only spare one window if the same burst keeps happening
 let start=null;                       // where the present way down began
 let floor=[],wait=0,delay=30,goal=1;  // the last means at the end of it, seconds until a try there with a sharper picture, and how sharp
 let trial=null,trust=120;             // that try: {low, sum, n}, and for how long its answer counts
 let steps=[];                         // [size, mean] before each step of that way
 let useless=null;                     // fewer pixels did not help: {mean, left, over}
 return {
  get value(){return value},
  /** Fewer pixels cannot help any further: it is at the end of its way, or they do not matter. */
  get spent(){return !!useless||!!trial||value<=lowest+.001},
  /** How many times fewer pixels there may still be, 1 when they are of no more use. */
  get room(){return useless||trial?1:(value/lowest)**2},
  /** The screen itself shows no more than 30: fewer pixels have changed nothing. */
  get capped(){return !!useless&&Math.abs(useless.mean*30-1)<.06},
  /** Call with the length of every frame while driving. True when the size has changed. */
  frame(dt){
   // Far too slow a device need not suffer for sixty of its frames.
   times.push(dt);length+=dt;if(times.length<WINDOW&&(times.length<20||length<2.5))return false;
   const total=length,{length:count}=times;length=0;
   // Ultra+ can already have shed enough work with cheaper shadows and reflections.
   // Avoid reallocating the scene for a burst that ended within this window.
   let settled=guarded;
   if(guarded)for(let i=count-12;i<count;i++)if(times[i]>slow){settled=false;break}
   // A few long frames are streets being prepared. Fewer pixels would not help them.
   const usual=times.sort((a,b)=>a-b).slice(0,-3),mean=usual.reduce((a,b)=>a+b,0)/usual.length,middle=times[count>>1];
   const brief=settled&&times[count-16]<=slow&&mean>slow;
   const defer=brief&&!deferred;
   deferred=brief;
   times=[];rest-=total;raised+=total;
   if(trial){
    // A screen of 60 shows some frames for one tick and some for two when the processor only just does not keep up, so a single mean tells little.
    trial.sum+=mean;trial.n++;const high=trial.sum/trial.n;
    if(trial.n<3&&high<trial.low*1.3)return false;
    const same=high<trial.low*1.07;trial=null;rest=pause;
    if(same){if(high>slow){useless={mean:high,left:trust,over:0};trust=Math.min(480,trust*2)}return false}
    value=lowest;goal=goal===1?(1+lowest)/2:1;wait=delay;delay=Math.min(240,delay*2);trust=120;return true;
   }
   // Twice in a row, or a single busy crossing would do.
   if(useless&&((useless.left-=total)<0||(useless.over=mean>useless.mean*1.15?useless.over+1:0)>1))useless=null;
   const before=value;
   if(value>lowest+.001)floor=[],wait=0;
   else{
    floor.push(mean);if(floor.length>4)floor.shift();
    const low=floor.reduce((a,b)=>a+b,0)/floor.length;
    // Still not even at the end of the way: the screen itself or the processor may set the pace. Then the sharp picture costs nothing.
    if((wait-=total)<=0&&floor.length===4&&low>slow){trial={low,sum:0,n:0};floor=[];start=null;steps=[];value=goal;return true}
   }
   if(mean>slow){
    if(useless||defer)return false;
    if(value>lowest){
     start??={value,mean,middle};
     // Close to the goal two steps without any gain are enough to know that pixels are not the reason.
     const [from]=steps.slice(-2);
     if(steps.length>1&&mean<aim*1.2&&mean>from[1]*.98){value=from[0];start=null;steps=[];useless={mean,left:120,over:0};return true}
     steps.push([value,mean]);
     // Every change of size costs a long frame, so take few and large steps.
     value=Math.max(lowest,value-Math.min(.25,Math.max(.05,value*(1-Math.sqrt(aim/mean)))));
     // The sharper picture was tried just now and was too much. Ask less and less often.
     if(raised<15)pause=Math.min(160,pause*2);
     raised=Infinity;
    }else{
     // Clearly nothing gained at the bottom: give the sharp picture back at once.
     if(start&&middle>start.middle*.94&&mean>start.mean*.94){value=start.value;start=null;steps=[];useless={mean,left:120,over:0}}
    }
   }else{
    if(start){start=null;steps=[];rest=pause}
    if(raised>15&&raised<Infinity){raised=Infinity;pause=Math.max(20,pause/2)}
    if(mean<smooth&&rest<=0&&value<1){value=Math.min(1,value+.06);raised=0;rest=3}
   }
   return Math.abs(value-before)>.001;
  }
 };
}
/**
 * How far one sees, as a share of the usual way, for a device that is still too slow when fewer pixels do not help: the haze comes nearer,
 * and houses, trees and signs behind it are not drawn at all. That spares the processor as well.
 * `rate` is the frames a second to aim at.
 */
export function viewShare(rate=60,steps=[1,.88,.77,.68]){
 const aim=1/rate;let at=0,times=[],sum=0,late=0,fine=0,wait=40,held=Infinity;
 let before=0,rest=0; // the mean before the first step, and seconds to leave the view alone because it did not help
 return {
  get value(){return steps[at]},
  /** Call with the length of every frame while driving and whether fewer pixels are of no more use, see `spent`. True when the share has changed. */
  frame(dt,spent){
   times.push(dt);sum+=dt;if(times.length<90)return false;
   const usual=times.sort((a,b)=>a-b).slice(0,-4),mean=usual.reduce((a,b)=>a+b,0)/usual.length,total=sum;times=[];sum=0;held+=total;
   if((rest-=total)>0)return false;
   if(mean>aim*1.09){
    fine=0;late=spent?late+1:0;
    // Twice in a row: not a single busy crossing.
    if(late<2)return false;
    if(at===steps.length-1){
     late=0;if(mean<before*.95)return false;
     at=0;rest=300;return true;                  // a screen of 30 frames, or something that has nothing to do with the view
    }
    if(!at)before=mean;
    if(held<20)wait=Math.min(320,wait*2);        // the longer view was tried just now and was too much
    at++;late=0;held=Infinity;return true;
   }
   late=0;fine=mean<aim*1.035?fine+total:0;
   if(!at||fine<wait)return false;
   at--;fine=held=0;return true;
  }
 };
}
/**
 * Contact shadows and glow are the first thing a slow computer goes without, before the picture gets coarse.
 * They return once the picture is sharp again, but only once: otherwise they would come and go.
 */
export function effectSwitch(threshold=.9){
 let on=true,lost=0;
 return value=>{
  if(on&&value<threshold){on=false;lost++}
  else if(!on&&value>=1&&lost<2)on=true;
  return on;
 };
}
