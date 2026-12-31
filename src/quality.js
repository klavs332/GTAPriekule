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
/** Ultra stays at least this sharp for a fast screen. At half the size with 138 frames a second the picture was grainy; who wants the frames more has the level below. */
export const FINE=.75;
/** And there it aims at what the screen shows, up to 200, a little less as 140 is for one of 144. With 140 on a screen of 180 every fifth frame stayed twice as long,
 * and the picture was made sharper until it was so. A level that may go coarser than FINE keeps 140: it would only get blurred. */
const swift=screen=>screen>150&&screen<=200?Math.round(screen*.97):Math.min(FAST,screen);
/** The choice of a computer that should work less: every other picture of an ordinary screen. */
export const CALM=30;
/** A screen of about 90 frames, as many phones of Samsung have. */
export const brisk=screen=>screen>75&&screen<=100;
/** `every`: a phone with such a screen shows every frame, coarser if it must, or every second one, see evenPace(). Each pace has its own size.
 * For a computer it is only told when it has gone below 60, and then `screen` is how many frames it shows. */
export function pictureFor(level,screen=0,ultra=false,computer=level==='full',plus=false,every=1,thrifty=false){
 const known=pictureSettings[level==='full'&&ultra?'ultra':level];
 // Even fewer, down to 30, are the last resort of the cheapest graphics, see evenPace(). Then there is time for a sharp picture.
 if(!computer&&every>1&&screen/every<=50&&!(brisk(screen)&&every===2))return {...known,key:known.key+'.'+Math.round(screen/every),rate:screen/every};
 if(!computer&&brisk(screen))return every>1?{...known,key:known.key+'.45',rate:screen/2}:{...known,key:known.key+'.90',lowest:.7,rate:screen};
 // A computer may go coarser than a phone: its picture is larger.
 const own=plus?{...known,key:known.key+'.plus'}:computer&&level!=='full'?{key:known.key+(thrifty?'.iebuveta':'.dators'),lowest:.55,rate:60}:known;
 if(computer&&(screen===CALM||every>1))return {...own,key:own.key+'.'+Math.round(screen/5)*5,rate:screen};
 return computer&&screen>66?{...own,key:own.key+'.140',rate:Math.min(FAST,screen),...ultra&&{lowest:FINE,rate:swift(screen)}}:own;
}
/** What the screen of an iPhone or iPad really shows, from what was measured. There are only those of 60 and of 120, but Safari tells when it got round to a frame,
 * not when the screen changed, so players had 62 to 75 for a screen of 60 and 105 for one of 120. In a slow menu it may be far more than 120 as well. */
export const appleScreen=measured=>measured>90?120:measured?60:0;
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
 * `last`: the cheapest graphics have nothing lighter below them, so they may go down to 30, also on a screen of 60. For any other level
 * settle() says the same: it was too slow for half a minute, and the lighter one only comes with the next start.
 * `loose`: the calls of Safari come some milliseconds late now and then. The beat goes on from where the last frame was due, or every late one would shift those after it.
 * `desk`: a computer. A short burst or one late frame in eight is hardly seen there, so it takes more to slow it down, and below 60 only with `last`:
 * a cheap laptop else shows 60, 30 and 20 by turns. On a screen of 60 it shows 30 as a phone does, and from the same fifth of late frames. One of 120 or 144 may stop at 40 or 48
 * on the way there. With finer graphics that is after settle().
 * Near its limit such a computer has no very bad moment, but one frame in six late all the time. So the late ones are also counted since the last change, and a try
 * at every frame that trembled from beginning to end puts the next one off, however long it lasted.
 */
export function evenPace(last=false,desk=false,loose=false){
 let every=1,drawn=null,times=0,late=0,beat=0; // beat: when the last frame was due
 // Many phones change between 90 and 60 by themselves, to save power or for a menu, so the frames tell: null until they have.
 let called=null,full=0,longer=0,ninety=null,quick=false;
 const is90=screen=>ninety??brisk(screen);
 let seen=[],found=0,calls=0; // the short times between two calls, how many frames a second they tell of, and on a phone among how many calls
 const shows=screen=>(screen=Math.max(screen,found))>100?screen:is90(screen)?90:60;
 let held=0,wait=10; // seconds since the last change, and how long to stay with fewer
 let rose=false; // the last change was to more frames
 let trying=false; // more frames than before are being tried: whether it works is seen soon
 let swift=false; // a computer with a fast screen
 let tempo=60; // how many frames a second the screen shows
 let whole=0,missed=0; // all frames since the last change and how many of them were late
 let slowed=0; // how many frames a second a computer shows when that is less than 60
 const turn=n=>{rose=trying=n<every;every=n;held=times=late=whole=missed=0;const shown=tempo/n;slowed=desk&&n>1&&shown<59?shown:0};
 return {
  get every(){return every},
  /** How many frames a second the screen of `screen` shows just now. */
  shows,
  settle(){last=true},
  /** How many even frames a second a computer shows that cannot keep up with 60, otherwise 0. */
  get low(){return slowed},
  /** Frames of a sixtieth or less have come while driving, so the screen shows at least 60, also when no menu has measured it. */
  get quick(){return quick},
  /** The next frame does not follow on the last one: there was a menu, or the car stood still. */
  rest(){drawn=called=null},
  /** Whether to draw now. `screen` is how many frames a second the screen shows, `spent` whether fewer pixels are of no more use. */
  due(now,screen,spent=true){
   const gap=called===null?0:now-called;called=now;
   if(desk){
    // A busy menu may have measured half of the screen or less. The quickest quarter of the frames that no slower screen could show is one tick each.
    if(gap>2&&gap<9.2&&seen.push(gap)===60){found=Math.round(1000/seen.sort((a,b)=>a-b)[15]);seen=[]}
    if((screen=Math.max(screen,found))<=100&&!(last&&screen>50&&screen<=66))return true;
   }else if(!loose){
    // A Samsung shows its menus at 60 and goes up to 120 while the fingers are on the glass. One quick call in ten or more is such a screen, fewer are calls that came close together.
    if(!found){
     if(gap>2&&gap<9.2)seen.push(gap);
     if(seen.length===60)found=Math.round(1000/seen.sort((a,b)=>a-b)[15]);
     else if(++calls===600){calls=0;seen=[]}
    }
    screen=Math.max(screen,found);
   }
   const fast=screen>100;swift=desk&&fast;
   if(!fast){
    const ticks=gap*.09;
    if(ticks>.85&&ticks<1.25)full++;else if(ticks>1.35&&ticks<1.65)longer++;
    if(full+longer>=90){const was=is90(screen);ninety=full>longer;if(ninety!==was)turn(1);full=longer=0;quick=true}
   }
   const rate=shows(screen);if(rate===60&&!last)return true;
   tempo=rate;
   const tick=1000/rate,gone=drawn===null?Infinity:now-drawn;
   // A screen measured at 60 in a menu may already be back at 120 or 144. Only skip ticks on purpose.
   if(every>1&&(loose?now-beat:gone)<(every-.5)*tick)return false;
   // A little of the delay stays, so that the beat follows the screen.
   if(loose){const over=now-beat-every*tick;beat=every>1&&over<tick?now-over*.9:now}
   drawn=now;if(gone>100)return true;
   held+=gone/1000;times++;whole++;if(gone>(every+.5)*tick){late++;missed++}
   if(every>1&&held>wait&&times>=90&&late<times*(slowed||rate/every<=36?.08:.03)){turn(every-1);return true}
   if(held>10)trying=false;
   if(times<(desk&&!trying?240:90))return true;
   const tremble=swift&&every===1&&whole>=1440?missed/whole:0,share=late/times,more=every<(last?Math.round(rate/30):swift?Math.max(2,Math.floor(rate/60)):2),under=rate/(every+1)<59,down=swift&&under&&!rose; // under: one step more is less than 60, down: still on the way there, so nothing has been tried in vain
   // Every try that does not last puts the next one off for longer: with `last` two minutes, as an easy street or two is no reason to leave the even 30 again and again. A screen that itself shows 30 is late all the time, and even.
   if(more&&(swift?(share>.25||tremble>.15)&&(spent||!under):every===1&&fast?share>.12:spent&&share>(every===1?.2:.3)&&(rate>60||share<.9))){wait=held<(last&&(!swift||under)?120:10)||swift&&every===1&&missed>whole*.12?down?wait:Math.min(320,wait*2):20;turn(every+1)}
   else if(more||held>wait){times=late=0;if(every>1&&held>wait)held=0}
   return true;
  }
 };
}
const WINDOW=60;
/**
 * Single late frames on a phone. Five in sixty hardly change the mean, but the eye sees each of them, so here they are counted.
 * Whether fewer pixels help is seen after every step: if the late frames stay, a street was being prepared or the processor was busy, and the size comes back.
 */
function lateFrames(aim){
 let share=0,windows=0;                // late frames of a window, on average over so many windows since the size has changed
 let trial=null;                       // the size before the step down and its share, until it is known whether that helped
 let hush=0,skip=120;                  // seconds to leave the size alone because it did not help, and how long the next time
 return {
  /** The size has changed for another reason. */
  anew(){share=windows=0;trial=null},
  /** `times` of one window. Returns the size that suits better than `value`, or that one.
   * `ticks` of the screen make one frame, see evenPace(). A late one takes one more: twice the time after one tick, but only half more after two and a third after three. */
  see(times,value,lowest,middle,ticks){
   const long=ticks>1?1+.65/ticks:1.5;
   const n=times.reduce((a,t)=>a+(t>long*Math.max(aim,middle)),0),seconds=times.reduce((a,b)=>a+b,0);
   hush-=seconds;windows++;share+=(n-share)/Math.min(windows,8);
   if(trial&&windows>=8){
    const {size,was}=trial;trial=null;
    if(share>was*.5){share=windows=0;hush=skip;skip=Math.min(640,skip*2);return size}
    skip=Math.max(120,skip/2);
   }
   if(hush>0||windows<3||share<2.4||value<=lowest)return value;
   trial??={size:value,was:share};share=windows=0;
   return Math.max(lowest,value-.08);
  },
  /** Hardly any are late, or it has been like this for long: a sharper picture may be tried. */
  get few(){return windows>=3&&!trial&&(share<.7||windows>20)}
 };
}
/** `lowest` is the smallest share of the full width and height, 0..1, `known` what suited this device last time,
 * `rate` the frames a second to aim at, `even`: single late frames count as well, as on a phone, `saver`: an iPhone or iPad, that slows itself down, see `capped`. */
export function pictureQuality(lowest,known=1,rate=60,guarded=false,even=false,saver=false){
 const aim=1/rate,slow=aim*1.068,smooth=aim*1.032;
 let value=known>=lowest&&known<1?known:1,times=[];
 let pause=20,rest=value<1?pause:0,raised=Infinity;  // seconds until a sharper picture may be tried, and since it was
 let deferred=false; // only spare one window if the same burst keeps happening
 let start=null,bottom=0;              // where the present way down began, and seconds spent at the end of it
 let steps=[];                         // [size, mean] before each step of that way
 let useless=null;                     // fewer pixels did not help: {mean, left}
 let ticks=1;
 const single=even?lateFrames(aim):null;
 return {
  get value(){return value},
  /** How many ticks of the screen each frame takes now, see evenPace(). */
  set ticks(n){ticks=n},
  /** Fewer pixels cannot help any further: it is at the end of its way, or they do not matter. */
  get spent(){return !!useless||value<=lowest+.001},
  /** The screen itself shows no more than 30: fewer pixels have changed nothing. Safari calls 30 times a second at most when the phone is hot or saves its battery,
   *  and then the processor is slower too, so some frames miss their turn: 24 on average. What tells it from a game that is too much is that hardly any frame is quicker:
   *  1 to 2 in a hundred under 26 ms on those iPhones, 7 to 37 on the ones that could not keep up. */
  get capped(){return !!useless&&(Math.abs(useless.mean*30-1)<.06||useless.held)},
  /** Call with the length of every frame while driving. True when the size has changed. */
  frame(dt){
   times.push(dt);if(times.length<WINDOW)return false;
   const total=times.reduce((a,b)=>a+b,0);
   // Ultra+ can already have shed enough work with cheaper shadows and reflections.
   // Avoid reallocating the scene for a burst that ended within this window.
   let settled=guarded;
   if(guarded)for(let i=WINDOW-12;i<WINDOW;i++)if(times[i]>slow){settled=false;break}
   // A few long frames are streets being prepared. Fewer pixels would not help them.
   const usual=times.sort((a,b)=>a-b).slice(0,-3),mean=usual.reduce((a,b)=>a+b,0)/usual.length,middle=times[WINDOW>>1];
   const brief=settled&&times[WINDOW-16]<=slow&&mean>slow;
   const defer=brief&&!deferred,better=single&&mean<=slow?single.see(times,value,lowest,middle,ticks):value;
   deferred=brief;
   const held=saver&&usual[2]>.028&&mean>.031&&mean<.046;
   times=[];rest-=total;raised+=total;
   if(useless&&((useless.left-=total)<0||mean>useless.mean*1.15))useless=null;
   const before=value;
   if(mean>slow){
    if(useless||defer)return false;
    if(value>lowest){
     start??={value,mean,middle};bottom=0;
     // Close to the goal two steps without any gain are enough to know that pixels are not the reason.
     const [from]=steps.slice(-2);
     if(steps.length>1&&mean<aim*1.2&&mean>from[1]*.98){value=from[0];start=null;steps=[];useless={mean,left:120,held};return true}
     steps.push([value,mean]);
     // Every change of size costs a long frame, so take few and large steps.
     value=Math.max(lowest,value-Math.min(.25,Math.max(.05,value*(1-Math.sqrt(aim/mean)))));
     // The sharper picture was tried just now and was too much. Ask less and less often.
     if(raised<15)pause=Math.min(160,pause*2);
     raised=Infinity;
    }else{
     // Nothing gained at the bottom: the screen itself or the processor sets the pace, so give the sharp
     // picture back. An unclear result is checked again later, or the picture could stay coarse for good.
     const same=start&&(middle>.02?middle>start.middle*.94:mean>start.mean*.94);
     if(same){value=start.value;start=null;steps=[];useless={mean,left:120,held}}
     else if((bottom+=total)>120){value=1;start=null;steps=[]}
    }
   }else{
    if(start){start=null;steps=[];rest=pause}
    if(raised>15&&raised<Infinity){raised=Infinity;pause=Math.max(20,pause/2)}
    if(better!==value){
     if(better<value){if(raised<15)pause=Math.min(160,pause*2);raised=Infinity}
     value=better;rest=pause;return true;
    }
    if(mean<smooth&&(!single||single.few)&&rest<=0&&value<1){value=Math.min(1,value+.06);raised=0;rest=3}
   }
   if(Math.abs(value-before)<=.001)return false;
   single?.anew();return true;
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
