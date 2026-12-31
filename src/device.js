// Three levels of graphics. Weak phones and iPhones get smaller textures, a shorter view and
// cheaper shadows (light). An ordinary Android phone gets the middle: the full car and houses,
// smooth edges and a longer view, only without the grass blades. Computers get everything.
// The weakest phones get light with cheaper surfaces, fewer pixels and thicker haze on top (poor), so that they can play, too.
// A computer with a strong graphics card gets everything at its best (ultra): the full level with the picture as
// sharp as the screen, larger shadows and finer surfaces. An old computer gets the middle, and the player of any computer
// can choose every level. After a crash the next one down is chosen, see `watchCrash`. ?atrs (poor), ?viegls, ?videjs, ?pilns
// ?ultra and ?ultraplus force a level.
import {isXbox,xbox} from './xbox.js';
import {touch,graphicsChoice,phoneChoice,lastGraphics} from './graphics-choice.js';
import {partChoice,partsIn,flagsFor} from './graphics-parts.js';
export {touch,graphicsChoice,phoneChoice};
const query=typeof location==='undefined'?'':location.search;
/** The visitor asked their system for less motion: nothing sways in the wind. */
export const calm=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion:reduce)').matches;
// Not "priekule.…": those keys tell game.js that somebody has played here before.
/** Every browser on an iPhone or iPad. */
export const apple=touch&&typeof navigator!=='undefined'&&!/Android/.test(navigator.userAgent);
// An iPhone that fell before the town took less memory gets another try, hence the other name.
const KEY='priekule-grafika',POOR='priekule-grafika-atra'+(apple?'-2':''),DAY=864e5,WEEK=7*DAY;
const SIMPLE='priekule-grafika-vienkarsa-lidz';
const TRIED='priekule-grafika-atra-meginats'; // when a phone last left the cheapest graphics early, or died, see `climb`
/** What to write down for a phone that was too slow or has died, `last` is what was written before. The first time it only has the cheapest graphics for a day. */
export const fallAt=(last,now)=>now-last<3*WEEK?now:now-WEEK+DAY;
/** Graphics chips of cheap and old phones. Eight cores and four gigabytes say nothing about them. Players with a Mali-G57 had 8 frames a second
 * in the middle level and with an Adreno 619 15, and all of them ended in the cheapest one after half a minute of that. The others here are no faster. */
export const weakCard=name=>/PowerVR.*(?:SGX|G[E6])|Mali-(?:[34]\d\d|T\d|G(?:31|5[127]|68)\b)|Adreno.*?\b(?:[2-4]\d\d|50\d|61\d)\b/i.test(name);
/** Chips of the middle phones, as in the Galaxy A55 and A56. Eight cores and plenty of memory, but the middle level had 37 frames a second there
 * on average, the light one 59. The Xclipse 9 of the Galaxy S keeps 60 in the middle one. An Adreno 710 had 23 in it, with 108 ms of the card for each.
 * The Mali-G76 and G77 of the Galaxy S10 and S20 had 14 and 19 there with 201 and 113 ms, and the G76 36 in the light one. The G71 and G72 are older still. */
export const middlingCard=name=>/Xclipse 5\d\d\b|Adreno.*?\b71\d\b|Mali-G7[1267]\b/i.test(name);
/** Old graphics chips in computers. Firefox names only the family, see `strongCard`. */
export const oldCard=name=>/Intel.*\bHD Graphics|GeForce (?:GT |GTS |[2-8]\d\dM|9[1-4]0M|MX1[1-3]0)|Radeon.*(?:\bHD \d{4}|R[2-7] M?\d{3}|R[2-7] Graphics)/i.test(name)&&!strongCard(name);
/** What Intel builds into its processors. The game of all players has shown it even only with the cheapest graphics: 62 frames a second there, 38 with the light
 * ones and 22 with more. Firefox calls much faster ones by the same name, so there it is only an old one. */
export const builtIn=name=>/Intel.*\bU?HD Graphics/i.test(name)&&!/or similar/i.test(name);
/** Faster ones that share the memory with the processor as well: Iris, and the Radeon of a Ryzen that has no more of a name than that. On a screen of 60 players
 * with full graphics had 16 and 33 ms by turns, 246 to 454 long frames a minute, with little more than half of the size. The 740M and 780M do well there. */
export const modestCard=name=>/\bIris\b|Radeon(?:\(TM\))?(?: (?:RX )?Vega \d{1,2})? Graphics|Radeon(?:\(TM\))? 610M/i.test(name)&&!/or similar/i.test(name);
/** The browser draws with the processor: there is no graphics card, or it was given up after its driver had failed. 14 frames a second with the light graphics,
 * 30 with the cheapest. Our tests draw with SwiftShader as well, in a browser that says so (`tested`), and there it counts as a card. */
export const noCard=(name,tested=TESTED)=>/Basic Render|llvmpipe/i.test(name)||!tested&&/SwiftShader/i.test(name);
const TESTED=typeof navigator==='undefined'||!!navigator.webdriver||/Headless/.test(navigator.userAgent);
const slowest=name=>builtIn(name)||noCard(name);
/** What the player has chosen for his card is put aside while the browser has to do without one: Ultra showed one frame a second there. It comes back with the
 * card, and what he chooses meanwhile counts until then. `kept` is what was put aside, null for nothing. `card` is '' when nobody knows. */
export const setAside=(card,choice,kept)=>noCard(card)?kept===null?{choice:'',kept:choice}:{choice,kept}:card&&kept!==null?{choice:kept,kept:null}:{choice,kept};
// Keep the graphics flags in one place. A shared Ultra+ link leaves a phone on its usual level.
const override=(query,touch=false)=>{
 const name=/[?&](vienkarss|atrs|viegls|videjs|pilns|ultra|ultraplus)\b/.exec(query)?.[1];
 return touch&&name==='ultraplus'?undefined:name;
};
/** Which level suits the device: 'light', 'medium' or 'full'. `choice` is what the player has set, `card` is only asked for when needed.
 * `slow` is when the level above was too slow, on a computer `slower` when the middle or the light one was, too. */
export function levelFor({query='',touch=false,agent='',consoleMode=isXbox(agent,query),memory,cores=0,slow=0,slower=0,now=0,choice='',card=()=>''}){
 const forced=override(query,touch);
 if(forced)return {vienkarss:'light',atrs:'light',viegls:'light',videjs:'medium',pilns:'full',ultra:'full',ultraplus:'full'}[forced];
 if(!touch){
  if(choice)return {vienkarsa:'light',atra:'light',viegla:'light',videja:'medium'}[choice]||'full';
  if(consoleMode||slower&&now-slower<WEEK||slowest(card()))return 'light';
  return slow&&now-slow<WEEK||oldCard(card())||modestCard(card())?'medium':'full';
 }
 if(choice)return choice==='videja'||choice==='hd'&&/Android/.test(agent)?'medium':'light';
 // Safari tells no memory and closes heavy pages, so only Android goes up. Firefox there tells none either.
 if(!/Android/.test(agent)||(memory??4)<4||cores<6)return 'light';
 return now-slow<WEEK||weakCard(card())||middlingCard(card())?'light':'medium';
}
/** Whether a device with the light level needs the cheapest graphics: a weak chip, a phone with little memory, or the light ones were too slow lately. */
export function poorFor({query='',level='light',touch=false,agent='',memory,cores=0,slow=0,now=0,choice='',card=()=>''}){
 if(level!=='light'||/[?&]viegls\b/.test(query))return false;
 if(/[?&](?:atrs|vienkarss)\b/.test(query))return true;
 if(choice)return choice==='atra'||choice==='vienkarsa';
 if(!touch)return slow&&now-slow<WEEK||slowest(card());
 return now-slow<WEEK||/Android/.test(agent)&&((memory??4)<=2||cores>0&&cores<=4||weakCard(card()));
}
/** Whether a computer draws the middle level the cheap way: the houses and cars stay, but shadows, air and ground are worked out as in the cheapest one.
 * A card built into the processor managed 40 frames in the middle level at half the size, though the game's own code took no longer than in the cheapest.
 * `?iebuveta` asks for it on any card, to look at it. */
export const thriftyFor=({query='',level='',touch=false,card=()=>''})=>!touch&&level==='medium'&&(/[?&]iebuveta\b/.test(query)||slowest(card())||modestCard(card()));
function tooSlowAt(key=KEY){try{return Number(localStorage.getItem(key))||0}catch{return 0}}
let asked;
export function cardName(){
 if(asked!==undefined)return asked;
 try{
  const gl=document.createElement('canvas').getContext('webgl2',{powerPreference:'high-performance'}),info=gl.getExtension('WEBGL_debug_renderer_info');
  asked=String(gl.getParameter(info?info.UNMASKED_RENDERER_WEBGL:gl.RENDERER));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
 }catch{asked=''}
 return asked;
}
/** Graphics cards that draw a wide screen in full. Firefox names only the family: "GeForce GTX 980, or similar". */
export const strongCard=name=>/RTX|GTX (?:9[78]0|10[678]0|16[56]0)|Radeon.*RX (?:Vega|5[67]\d\d|[679]\d{3})|Arc.*[AB][57]\d0|Apple M\d+ (?:Pro|Max|Ultra)|Radeon Pro/i.test(name)&&!/SwiftShader|llvmpipe|Basic Render/i.test(name)&&!modestCard(name);
/** Whether a computer gets the ultra graphics. `card` is only asked for when nothing else has decided. */
export function ultraFor({query='',level='full',choice='',slow=0,now=0,card=()=>''}){
 if(level!=='full')return false;
 const mode=override(query)||choice;
 if(mode)return mode==='ultra'||mode==='ultraplus';
 return now-slow>=WEEK&&strongCard(card());
}

// A game that is too heavy can take the tab, the browser or the whole computer along, often before the settings can be opened.
// While the page is seen it leaves a mark that is taken away when it is closed. A mark still there at the next start is a crash.
const MARK='priekule-grafika-iet',FELL='priekule-grafika-krita',ME='priekule-grafika-cilne',BEAT=5000,GONE=20000;
/** `mark` is what the last page has left, `me` this tab. A fresh mark of another tab is a second window that is still open. */
export function crashedFrom(mark,me,now){
 try{const [who,at]=JSON.parse(mark);return Number.isFinite(at)&&(who===me||now-at>GONE)}catch{return false}
}
const STRIKE='priekule-grafika-aizdomas',SOON=60000;
/**
 * The same for a phone. Its browser starts a page that has died again by itself, so the same tab soon after is a crash. Anything else
 * may be a game that was swept away: only the second one within a day counts. `strike` is when the last one was.
 */
export function phoneDied(mark,me,now,strike=0){
 try{
  const [who,at]=JSON.parse(mark);if(!Number.isFinite(at))return '';
  if(who===me)return now-at<SOON?'died':'strike';
  return now-at<=GONE?'':now-strike<DAY?'died':'strike';
 }catch{return ''}
}
const ORDER=['atra','viegla','videja','pilna','ultra','ultraplus'];
/** The choice one level below, '' when there is none. */
export const below=(name,ios=apple)=>name==='hd'?(ios?'viegla':'videja'):ORDER[ORDER.indexOf(name)-1]||'';
// Only a deliberate choice on a computer enables temporal reconstruction.
export const plusFor=({query='',touch=false,choice=''})=>!touch&&(override(query)||choice)==='ultraplus';
// HD keeps the light town on iOS and the medium one on Android. No automatic upgrades.
export const hdFor=({query='',touch=false,choice=''})=>touch&&!override(query,touch)&&choice==='hd';
/** Only what is needed to drive, see `basic`. */
export const basicFor=({query='',choice=''})=>(override(query)||(choice==='vienkarsa'?'vienkarss':''))==='vienkarss';
export const nameOf=({level,poor,ultra,plus,hd,basic})=>basic?'vienkarsa':hd?'hd':level==='full'?plus?'ultraplus':ultra?'ultra':'pilna':level==='medium'?'videja':poor?'atra':'viegla';

const LONG='priekule-grafika-pilna-lena',LONGER='priekule-grafika-videja-lena',LONGEST='priekule-grafika-viegla-lena'; // when a computer was too slow for the full, the middle and the light level
const nav=typeof navigator==='undefined'?{}:navigator;
/** The address has the last word, then nothing here may change the level. */
const forced=!!override(query,touch);
function decide(){
 const now=Date.now(),device={query,touch,consoleMode:xbox,agent:nav.userAgent,memory:nav.deviceMemory,cores:nav.hardwareConcurrency,now,choice:(touch?phoneChoice:graphicsChoice).value,card:cardName};
 if(apple&&!forced&&!device.choice&&tooSlowAt(SIMPLE)>now)device.choice='vienkarsa';
 const level=levelFor({...device,slow:touch?Math.max(tooSlowAt(),tooSlowAt(POOR)):tooSlowAt(LONG),slower:Math.max(tooSlowAt(LONGER),touch?0:tooSlowAt(LONGEST))});
 return {level,hd:hdFor(device),plus:plusFor(device),basic:basicFor(device),thrifty:thriftyFor({...device,level}),poor:poorFor({...device,level,slow:tooSlowAt(touch?POOR:LONGEST)}),ultra:ultraFor({query,level,choice:graphicsChoice.value,slow:tooSlowAt(),now,card:cardName})};
}
const ASIDE='priekule-grafika-bez-kartes';
/** True once a day for each `key`: something to tell the player that he can only change himself. */
export function onceADay(key,now=Date.now()){
 try{if(now-Number(localStorage.getItem(key))<DAY)return false;localStorage.setItem(key,now)}catch{}
 return true;
}
/** Whether this computer draws without a graphics card. */
export const cardless=!touch&&!xbox&&typeof document!=='undefined'&&noCard(cardName());
if(!touch&&!xbox&&!forced&&asked)try{
 const old=localStorage.getItem(ASIDE),{choice,kept}=setAside(asked,graphicsChoice.value,old);
 if(kept!==old){graphicsChoice.value=choice;if(kept===null)localStorage.removeItem(ASIDE);else localStorage.setItem(ASIDE,kept)}
}catch{}
/** True once a day on such a computer, to tell the player what he can do about it. */
export const tellCardless=now=>cardless&&onceADay('priekule-bez-kartes-teikts',now);
let decided=decide(),beat=0;
/** A phone can lose WebGL before the first frame. Retry only if the next load really will be cheaper. */
export function phoneFallback(){
 if(!touch||forced)return false;
 try{
  localStorage.setItem(TRIED,Date.now());
  const own=dropParts(); // what he has set himself may have been the reason
  if(decided.poor)return own; // no retry, but a crash here also rules out an early climb
  // An iPhone is closed for its memory, not for a weak chip: it decides by itself again and does not stay there for good.
  if(phoneChoice.value&&!apple)phoneChoice.value='atra';
  else phoneChoice.value='',localStorage.setItem(POOR,fallAt(tooSlowAt(POOR),Date.now()));
  if(!decide().poor)return own;
  localStorage.setItem('priekule-grafika-pedeja','atra');
  localStorage.setItem(FELL,'atra');
  return true;
 }catch{return false}
}
/** After a crash nothing is left of what the player has set for single things. True when there was something. */
function dropParts(){const own=!decided.basic&&Object.keys(partChoice.value).length>0;partChoice.value={};return own}
/** Chooses the next lower graphics for a computer after a crash. False when it already has the lowest. */
export function stepDown(){
 const own=dropParts(),next=below(nameOf(decided));if(!next)return own;
 graphicsChoice.value=next;try{localStorage.setItem(FELL,next)}catch{}
 return true;
}
/** The level a crash has led to, once, to tell the player. */
export function takeFall(){try{const v=localStorage.getItem(FELL)||'';localStorage.removeItem(FELL);return v}catch{return ''}}
let driving=false,diedIn='',diedThere='',stage='',note=()=>{};
/** What the loading is busy with now. The next page tells it if this one dies there, see `diedAt`. */
export const loadingAt=what=>{stage=what;note()};
/** From now on a page that dies has not died while loading. */
export const underway=()=>{driving=true;loadingAt('')};
/** Where the last game on this phone has died: 'ielādējoties', 'braucot' or '' when it has not. */
export const diedWhere=()=>diedIn;
/** The same for the counter of long frames, with what was loading and the graphics it had: 'ielādējoties, pilsēta, atra'. */
export const diedAt=()=>diedThere;
/** Whether the computer has slept just now: that takes the picture away as well, but is not the fault of the graphics. */
export const slept=()=>Date.now()-beat>GONE;
function watchCrash(){
 const now=Date.now();let me,mark;
 try{
  me=sessionStorage.getItem(ME);if(!me)sessionStorage.setItem(ME,me=String(Math.random()));
  mark=localStorage.getItem(MARK);
 }catch{return}
 let autoFast=false;
 let left=false; // on its way out a page may still say that it is seen
 const live=()=>{beat=Date.now();if(!left)try{localStorage.setItem(MARK,JSON.stringify([me,beat,driving?1:0,autoFast,stage,nameOf(decided)]))}catch{}},rest=()=>{try{localStorage.removeItem(MARK)}catch{}};
 if(!touch){if(!forced&&crashedFrom(mark,me,now)&&stepDown())decided=decide()}
 else{
  const what=phoneDied(mark,me,now,tooSlowAt(STRIKE));
  try{if(what==='strike')localStorage.setItem(STRIKE,now);else if(what)localStorage.removeItem(STRIKE)}catch{}
  if(what==='died'){
   const [,,started,wasAutoFast,...rest]=JSON.parse(mark);
   diedIn=started?'braucot':'ielādējoties';diedThere=[diedIn,...rest].filter(Boolean).join(', ');
   // Only after Auto itself failed at the fast level. A manual selection or a link always wins.
   if(wasAutoFast&&apple&&!forced&&!phoneChoice.value){
    try{
     localStorage.setItem(SIMPLE,now+DAY);
     decided=decide();
     if(decided.basic)localStorage.setItem(FELL,'vienkarsa');
    }catch{}
   }else if(!wasAutoFast&&phoneFallback())decided=decide();
  }
  autoFast=apple&&!forced&&!phoneChoice.value&&decided.poor&&!decided.basic;
 }
 const see=()=>document.hidden?rest():live();
 see();note=see;setInterval(()=>{if(document.hidden)beat=Date.now();else live()},BEAT);
 addEventListener('pagehide',()=>{left=true;rest()});addEventListener('pageshow',()=>{left=false;see()});document.addEventListener('visibilitychange',see);
}
/**
 * The acted scene at the start is the heaviest moment of the game on a phone. If the page dies in it, the next start
 * must not go the same way again. `begin()` leaves a mark and tells whether the last time went well, `end()` takes it away.
 * A page that is hidden or closed has not crashed.
 */
export function sceneWatch(store,page){
 const KEY='priekule-aina-iet';let on=false;
 const put=()=>{try{store.setItem(KEY,'1')}catch{}},rest=()=>{try{store.removeItem(KEY)}catch{}};
 page?.addEventListener('visibilitychange',()=>{if(on)page.hidden?rest():put()});
 globalThis.addEventListener?.('pagehide',()=>{if(on)rest()});
 return {
  begin(){let fell=false;try{fell=store.getItem(KEY)==='1'}catch{}if(fell)return false;on=true;if(!page?.hidden)put();return true},
  end(){if(on){on=false;rest()}}
 };
}
// Only in the game itself, not in the tools. A phone closes pages on its own as well, but only hidden ones, and those have taken their mark away.
if(typeof document!=='undefined'&&document.getElementById?.('settings'))watchCrash();
export const {level}=decided;
// For the next start: src/loader.js asks for the pictures of this level before the game runs.
export const drawn=nameOf(decided);
lastGraphics.value=drawn;
export const light=level==='light',medium=level==='medium';
/** The cheapest graphics. `light` is true as well, so only what is cheaper still has to ask for it. */
export const {poor,ultra,plus,hd}=decided;
/** The middle level of a card built into the processor, see thriftyFor(). `frugal` is what it shares with the cheapest graphics. */
export const {thrifty}=decided,frugal=poor||thrifty;
/** Cheaper still: `poor` and `light` are true as well, but there are no bushes, yards and small things, a nearer haze, and plain cars without moving shadows. */
export const {basic}=decided;
/** An iPhone from the 12 on, told by its screen: Safari does not name the chip. It draws a third more points, and fewer when it cannot keep up. */
export const newerPhone=({apple,ratio=1,width=0,height=0})=>!!apple&&ratio>=3&&Math.max(width,height)>=844;
const newer=light&&!hd&&newerPhone({apple,ratio:globalThis.devicePixelRatio,width:globalThis.screen?.width,height:globalThis.screen?.height});
export const crisp=newer&&!poor;
/** Such an iPhone with the cheapest graphics, mostly because its memory was once too little. Its chip is not weak: the picture stays clear. */
export const clear=newer&&poor;
/** What the player has set for single things, see graphics-parts.js. A level in the address stands alone, so that tests and shared links show just that. */
export const ownParts=basic?{}:partsIn(query)??(forced?{}:partChoice.value);
/** The flags and `pick` for one of these things: `const {light,pick}=part('koki')`. Shaders that several things share keep those of the level. */
export const part=name=>flagsFor(ownParts[name],{light,medium,poor,ultra,plus,hd,thrifty,frugal,basic});
/** The first value for a weak phone, the second for an ordinary one, the third for a computer and the last for a strong one. */
export const pick=(weak,middle,full,best=full)=>light?weak:medium?middle:ultra?best:full;

/**
 * A phone was put to the cheapest graphics because of a slow drive. Once in three weeks it may show that it can do more: after five minutes
 * of even 60 with the whole picture and the far view `fit(now)` is called. `last` is when it did so before. One that has died waits as long.
 */
export function wellWatch(fit,last=0,clock=Date.now){
 let mean=1/60,good=0,done=clock()-last<3*WEEK;
 return (dt,whole)=>{
  if(done||dt<=0||dt>.5)return;
  mean+=(dt-mean)*Math.min(1,dt);
  good=whole&&mean<.0178?good+dt:Math.max(0,good-dt*3);
  if(good>300){done=true;fit(clock())}
 };
}
/** For the world: the next start has the usual graphics again. That it was slow is remembered, so the next time it stays for the whole week. */
export const climb=touch&&poor&&!forced&&!phoneChoice.value&&tooSlowAt(POOR)?wellWatch(now=>{
 try{localStorage.setItem(TRIED,now);localStorage.setItem(POOR,Math.min(tooSlowAt(POOR),now-WEEK))}catch{}
},tooSlowAt(TRIED)):()=>{};
/** Next time one level lower, for a week. */
export const rememberSlow=()=>{try{const now=Date.now();localStorage.setItem(touch?light?POOR:KEY:ultra?KEY:light?LONGEST:medium?LONGER:LONG,touch&&light?fallAt(tooSlowAt(POOR),now):now)}catch{}};
/**
 * Counts driving time that is not smooth: under 48 frames a second on a screen that is known to show 60, otherwise under 27, as phones
 * that save power show only 30. After half a minute of it the next start has the next lower graphics, for a week (a phone at first for a day). By then the picture
 * and the view have already given what they can, see quality.js. Ultra graphics go back to the ordinary ones already under 42.
 * `screen` is how many frames a second the screen shows, 0 when nobody knows.
 */
export function slowWatch(remember=rememberSlow,limit=.037){
 let mean=1/60,bad=0,done=false;
 return (dt,screen=0)=>{
  if(done||dt<=0||dt>.5)return;
  mean+=(dt-mean)*Math.min(1,dt);
  bad=mean>(screen>50?Math.min(limit,.0208):limit)?bad+dt:Math.max(0,bad-dt);
  if(bad>30){done=true;remember()}
 };
}
const UNEVEN='priekule-nevienmerigi';
/** The seconds counted by unevenWatch() with these graphics, also before the page was loaded anew. */
const unevenKept={
 read(){try{const [name,seconds]=JSON.parse(localStorage.getItem(UNEVEN))||[];return name===drawn?+seconds||0:0}catch{return 0}},
 write(seconds){try{localStorage.setItem(UNEVEN,JSON.stringify([drawn,seconds]))}catch{}}
};
/**
 * A computer with a screen of 60 that shows 52 frames is not slow, but every eighth stays twice as long and the picture trembles all the time.
 * `say` is called once when more than a tenth of the frames were late for two minutes in all. Many play only two or three minutes at a time, so the count is `kept`.
 */
export function unevenWatch(say,kept=unevenKept){
 let late=0,rough=kept.read(),saved=rough,done=false;
 return (dt,screen=0)=>{
  if(done||dt<=0||dt>.5||screen<55||screen>66)return;
  late+=((dt>.025?1:0)-late)/240;rough=late>.1?rough+dt:Math.max(Math.min(0,rough),rough-dt);
  if(rough>120){done=true;kept.write(-900);return say()} // whoever has chosen these graphics himself is left alone for a quarter of an hour of it
  if(Math.abs(rough-saved)>=10)kept.write(saved=Math.round(rough));
 };
}
