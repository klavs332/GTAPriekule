// Three levels of graphics. Weak phones and iPhones get smaller textures, a shorter view and
// cheaper shadows (light). An ordinary Android phone gets the middle: the full car and houses,
// smooth edges and a longer view, only without the grass blades. Computers get everything.
// The weakest phones get light with cheaper surfaces, fewer pixels and thicker haze on top (poor), so that they can play, too.
// A computer with a strong graphics card gets everything at its best (ultra): the full level with the picture as
// sharp as the screen, larger shadows and finer surfaces. An old computer gets the middle, one with a small chip inside the processor the
// light or the cheapest, and the player of any computer can choose every level. After a crash the next one down is chosen, see `watchCrash`. ?atrs (poor), ?viegls, ?videjs, ?pilns
// ?ultra and ?ultraplus force a level.
import {isXbox,xbox} from './xbox.js';
import {touch,graphicsChoice,phoneChoice,lastGraphics} from './graphics-choice.js';
export {touch,graphicsChoice,phoneChoice};
const query=typeof location==='undefined'?'':location.search;
/** The visitor asked their system for less motion: nothing sways in the wind. */
export const calm=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion:reduce)').matches;
// Not "priekule.…": those keys tell game.js that somebody has played here before.
/** Every browser on an iPhone or iPad. */
export const apple=touch&&typeof navigator!=='undefined'&&!/Android/.test(navigator.userAgent);
// An iPhone that fell before the town took less memory gets another try, hence the other name.
const KEY='priekule-grafika',POOR='priekule-grafika-atra'+(apple?'-2':''),DAY=864e5,WEEK=7*DAY;
const TRIED='priekule-grafika-atra-meginats'; // when a phone last left the cheapest graphics early, or died, see `climb`
/** What to write down for a phone that was too slow or has died, `last` is what was written before. The first time it only has the cheapest graphics for a day. */
export const fallAt=(last,now)=>now-last<3*WEEK?now:now-WEEK+DAY;
/** Graphics chips of cheap and old phones. Eight cores and four gigabytes say nothing about them. */
export const weakCard=name=>/PowerVR.*(?:SGX|G[E6])|Mali-(?:[34]\d\d|T\d|G31\b)|Adreno.*?\b(?:[2-4]\d\d|50\d)\b/i.test(name);
/** Old graphics chips in computers. Firefox names only the family, see `strongCard`. The Vega inside a processor shows 47 frames a second there. */
export const oldCard=name=>/Intel.*\bHD Graphics|GeForce (?:GT |GTS |[2-8]\d\dM|9[1-4]0M|MX1[1-3]0)|Radeon.*(?:\bHD \d{4}|R[2-7] M?\d{3}|R[2-7] Graphics|Vega \d+ Graphics)/i.test(name)&&!strongCard(name);
/** The small chips inside processors of Intel. Players' computers: the middle level 19-39 frames a second, the light one 55-58. What Firefox
 * calls "or similar" may be a much better one. */
export const smallCard=name=>/Intel.*\bU?HD Graphics/i.test(name)&&!/or similar/i.test(name);
/** The smallest of them, in cheap laptops: UHD 605 shows 23 even with the light level. */
export const tinyCard=name=>smallCard(name)&&/HD Graphics (?:[2-4]\d\d|[56]0\d|[56]1\d|[23]\d{3}|4000)\b/i.test(name);
/** No graphics card, or none that the browser may use: the processor draws everything by itself. */
export const noCard=name=>/SwiftShader|llvmpipe|softpipe|Basic Render/i.test(name);
// Keep the graphics flags in one place. A shared Ultra+ link leaves a phone on its usual level.
const override=(query,touch=false)=>{
 const name=/[?&](atrs|bezkartes|viegls|videjs|pilns|ultra|ultraplus)\b/.exec(query)?.[1];
 return touch&&name==='ultraplus'?undefined:name;
};
/** Our own tests and pictures draw without a graphics card, but mean to see the level that everybody has. */
const tested=agent=>/HeadlessChrome/.test(agent);
/** Which level suits the device: 'light', 'medium' or 'full'. `choice` is what the player has set, `card` is only asked for when needed.
 * `slow` is when the level above was too slow, on a computer `slower` when the middle one was, too. */
export function levelFor({query='',touch=false,agent='',consoleMode=isXbox(agent,query),memory,cores=0,slow=0,slower=0,now=0,choice='',card=()=>''}){
 const forced=override(query,touch);
 if(forced)return {atrs:'light',bezkartes:'light',viegls:'light',videjs:'medium',pilns:'full',ultra:'full',ultraplus:'full'}[forced];
 if(!touch){
  if(choice)return {atra:'light',viegla:'light',videja:'medium'}[choice]||'full';
  if(consoleMode||slower&&now-slower<WEEK)return 'light';
  const name=card();
  if(smallCard(name)||noCard(name)&&!tested(agent))return 'light';
  return slow&&now-slow<WEEK||oldCard(name)?'medium':'full';
 }
 if(choice)return choice==='videja'||choice==='hd'&&/Android/.test(agent)?'medium':'light';
 // Safari tells no memory and closes heavy pages, so only Android goes up. Firefox there tells none either.
 if(!/Android/.test(agent)||(memory??4)<4||cores<6)return 'light';
 return now-slow<WEEK||weakCard(card())?'light':'medium';
}
/** Whether a phone or a computer with the light level needs the cheapest graphics: a weak chip, little memory, or the light ones were too slow lately. */
export function poorFor({query='',level='light',touch=false,agent='',memory,cores=0,slow=0,now=0,choice='',card=()=>''}){
 if(level!=='light'||/[?&]viegls\b/.test(query))return false;
 if(/[?&](?:atrs|bezkartes)\b/.test(query))return true;
 if(choice)return choice==='atra';
 if(!touch){const name=card();return slow>0&&now-slow<WEEK||tinyCard(name)||noCard(name)&&!tested(agent)}
 return now-slow<WEEK||/Android/.test(agent)&&((memory??4)<=2||cores>0&&cores<=4||weakCard(card()));
}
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
export const strongCard=name=>/RTX|GTX (?:9[78]0|10[678]0|16[56]0)|Radeon.*RX (?:Vega(?! \d+ Graphics)|5[67]\d\d|[679]\d{3})|Arc.*[AB][57]\d0|Apple M\d+ (?:Pro|Max|Ultra)|Radeon Pro/i.test(name)&&!/SwiftShader|llvmpipe|Basic Render/i.test(name);
/**
 * Whether the processor draws the cheapest graphics by itself. Then they are simpler still: every point counts, see world.js, light.js and ground.js.
 * ?bezkartes shows them on any computer. A computer that only has them because nothing was chosen gets them as well as one whose player chose them.
 */
export const softFor=({query='',poor=false,touch=false,agent='',card=()=>''})=>poor&&!touch&&(/[?&]bezkartes\b/.test(query)||noCard(card())&&!tested(agent));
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
export const nameOf=({level,poor,ultra,plus,hd})=>hd?'hd':level==='full'?plus?'ultraplus':ultra?'ultra':'pilna':level==='medium'?'videja':poor?'atra':'viegla';

const LONG='priekule-grafika-pilna-lena',LONGER='priekule-grafika-videja-lena'; // when a computer was too slow for the full and for the middle level
const nav=typeof navigator==='undefined'?{}:navigator;
/** The address has the last word, then nothing here may change the level. */
const forced=!!override(query,touch);
function decide(){
 const now=Date.now(),device={query,touch,consoleMode:xbox,agent:nav.userAgent,memory:nav.deviceMemory,cores:nav.hardwareConcurrency,now,choice:(touch?phoneChoice:graphicsChoice).value,card:cardName};
 const level=levelFor({...device,slow:touch?Math.max(tooSlowAt(),tooSlowAt(POOR)):tooSlowAt(LONG),slower:tooSlowAt(LONGER)});
 const poor=poorFor({...device,level,slow:tooSlowAt(POOR)});
 return {level,hd:hdFor(device),plus:plusFor(device),poor,soft:softFor({...device,poor}),ultra:ultraFor({query,level,choice:graphicsChoice.value,slow:tooSlowAt(),now,card:cardName})};
}
let decided=decide(),beat=0;
/** A phone can lose WebGL before the first frame. Retry only if the next load really will be cheaper. */
export function phoneFallback(){
 if(!touch||forced)return false;
 try{
  localStorage.setItem(TRIED,Date.now());
  if(decided.poor)return false; // no retry, but a crash here also rules out an early climb
  // An iPhone is closed for its memory, not for a weak chip: it decides by itself again and does not stay there for good.
  if(phoneChoice.value&&!apple)phoneChoice.value='atra';
  else phoneChoice.value='',localStorage.setItem(POOR,fallAt(tooSlowAt(POOR),Date.now()));
  if(!decide().poor)return false;
  localStorage.setItem('priekule-grafika-pedeja','atra');
  localStorage.setItem(FELL,'atra');
  return true;
 }catch{return false}
}
/** Chooses the next lower graphics for a computer after a crash. False when it already has the lowest. */
export function stepDown(){
 const next=below(nameOf(decided));if(!next)return false;
 graphicsChoice.value=next;try{localStorage.setItem(FELL,next)}catch{}
 return true;
}
/** The level a crash has led to, once, to tell the player. */
export function takeFall(){try{const v=localStorage.getItem(FELL)||'';localStorage.removeItem(FELL);return v}catch{return ''}}
let driving=false,diedIn='';
/** From now on a page that dies has not died while loading. */
export const underway=()=>{driving=true};
/** Where the last game on this phone has died: 'ielādējoties', 'braucot' or '' when it has not. */
export const diedWhere=()=>diedIn;
/** Whether the computer has slept just now: that takes the picture away as well, but is not the fault of the graphics. */
export const slept=()=>Date.now()-beat>GONE;
function watchCrash(){
 const now=Date.now();let me,mark;
 try{
  me=sessionStorage.getItem(ME);if(!me)sessionStorage.setItem(ME,me=String(Math.random()));
  mark=localStorage.getItem(MARK);
 }catch{return}
 let left=false; // on its way out a page may still say that it is seen
 const live=()=>{beat=Date.now();if(!left)try{localStorage.setItem(MARK,JSON.stringify([me,beat,driving?1:0]))}catch{}},rest=()=>{try{localStorage.removeItem(MARK)}catch{}};
 if(!touch){if(!forced&&crashedFrom(mark,me,now)&&stepDown())decided=decide()}
 else{
  const what=phoneDied(mark,me,now,tooSlowAt(STRIKE));
  try{if(what==='strike')localStorage.setItem(STRIKE,now);else if(what)localStorage.removeItem(STRIKE)}catch{}
  if(what==='died'){diedIn=JSON.parse(mark)[2]?'braucot':'ielādējoties';if(phoneFallback())decided=decide()}
 }
 const see=()=>document.hidden?rest():live();
 see();setInterval(()=>{if(document.hidden)beat=Date.now();else live()},BEAT);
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
export const {poor,ultra,plus,hd,soft}=decided;
/** An iPhone from the 12 on, told by its screen: Safari does not name the chip. It draws a third more points, and fewer when it cannot keep up. */
export const newerPhone=({apple,ratio=1,width=0,height=0})=>!!apple&&ratio>=3&&Math.max(width,height)>=844;
const newer=light&&!hd&&newerPhone({apple,ratio:globalThis.devicePixelRatio,width:globalThis.screen?.width,height:globalThis.screen?.height});
export const crisp=newer&&!poor;
/** Such an iPhone with the cheapest graphics, mostly because its memory was once too little. Its chip is not weak: the picture stays clear. */
export const clear=newer&&poor;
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
export const rememberSlow=()=>{try{const now=Date.now();localStorage.setItem(light?POOR:touch||ultra?KEY:medium?LONGER:LONG,touch&&light?fallAt(tooSlowAt(POOR),now):now)}catch{}};
/**
 * Counts driving time that is not smooth: under 48 frames a second on a screen that is known to show 60, otherwise under 27, as phones
 * that save power show only 30. After half a minute of it the next start has the next lower graphics, for a week (a phone at first for a day). By then the picture
 * and the view have already given what they can, see quality.js. Ultra graphics go back to the ordinary ones already under 42.
 * `screen` is how many frames a second the screen shows, 0 when nobody knows. `room` is for a computer: how many times fewer points the picture may
 * still get. Where even that cannot lift it over 27, ten seconds tell enough.
 */
export function slowWatch(remember=rememberSlow,limit=.037){
 let mean=1/60,bad=0,done=false,long=0;
 return (dt,screen=0,room=Infinity)=>{
  if(done||dt<=0)return;
  // One long frame is a pause or something being made. When they do not end, the computer takes that long for each.
  if(dt>.5){if(room===Infinity||++long<3)return;dt=.5}else long=0;
  mean+=(dt-mean)*Math.min(1,dt);
  bad=mean>(screen>50?Math.min(limit,.0208):limit)?bad+dt*(mean>.037*room?3:1):Math.max(0,bad-dt);
  if(bad>30){done=true;remember()}
 };
}
