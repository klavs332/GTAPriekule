// Three levels of graphics. Weak phones and iPhones get smaller textures, a shorter view and
// cheaper shadows (light). An ordinary Android phone gets the middle: the full car and houses,
// smooth edges and a longer view, only without the grass blades. Computers get everything.
// The weakest phones get light with cheaper surfaces, fewer pixels and thicker haze on top (poor), so that they can play, too.
// A computer with a strong graphics card gets everything at its best (ultra): the full level with the picture as
// sharp as the screen, larger shadows and finer surfaces. ?atrs (poor), ?viegls, ?videjs, ?pilns
// and ?ultra force a level.
const query=typeof location==='undefined'?'':location.search;
export const touch=typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches;
/** The visitor asked their system for less motion: nothing sways in the wind. */
export const calm=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion:reduce)').matches;
// Not "priekule.…": those keys tell game.js that somebody has played here before.
const KEY='priekule-grafika',POOR='priekule-grafika-atra',WEEK=7*864e5;
/** Graphics chips of cheap and old phones. Eight cores and four gigabytes say nothing about them. */
export const weakCard=name=>/PowerVR.*(?:SGX|G[E6])|Mali-(?:[34]\d\d|T\d|G31\b)|Adreno.*?\b(?:[2-4]\d\d|50\d)\b/i.test(name);
/** Which level suits the device: 'light', 'medium' or 'full'. `choice` is what the player of a phone has set, `card` is only asked for when needed. */
export function levelFor({query='',touch=false,agent='',memory,cores=0,slow=0,now=0,choice='',card=()=>''}){
 const forced=/[?&](atrs|viegls|videjs|pilns|ultra)\b/.exec(query)?.[1];
 if(forced)return {atrs:'light',viegls:'light',videjs:'medium',pilns:'full',ultra:'full'}[forced];
 if(!touch)return 'full';
 if(choice)return choice==='videja'?'medium':'light';
 // Safari tells no memory and closes heavy pages, so only Android goes up. Firefox there tells none either.
 if(!/Android/.test(agent)||(memory??4)<4||cores<6)return 'light';
 return now-slow<WEEK||weakCard(card())?'light':'medium';
}
/** Whether a phone with the light level needs the cheapest graphics: a weak chip, little memory, or the light ones were too slow lately. */
export function poorFor({query='',level='light',touch=false,agent='',memory,cores=0,slow=0,now=0,choice='',card=()=>''}){
 if(level!=='light'||/[?&]viegls\b/.test(query))return false;
 if(/[?&]atrs\b/.test(query))return true;
 if(choice)return choice==='atra';
 if(!touch)return false;
 return now-slow<WEEK||/Android/.test(agent)&&((memory??4)<=2||cores>0&&cores<=4||weakCard(card()));
}
function tooSlowAt(key=KEY){try{return Number(localStorage.getItem(key))||0}catch{return 0}}
/** A choice kept by this browser. '' means that the device decides. */
const kept=key=>({
 get value(){try{return localStorage.getItem(key)||''}catch{return ''}},
 set value(v){try{if(v)localStorage.setItem(key,v);else localStorage.removeItem(key)}catch{}}
});
/** What the player of a phone has chosen in the settings: 'atra', 'viegla', 'videja' or ''. */
export const phoneChoice=kept('priekule-grafika-telefonam');
let asked;
function cardName(){
 if(asked!==undefined)return asked;
 try{
  const gl=document.createElement('canvas').getContext('webgl2',{powerPreference:'high-performance'}),info=gl.getExtension('WEBGL_debug_renderer_info');
  asked=String(gl.getParameter(info?info.UNMASKED_RENDERER_WEBGL:gl.RENDERER));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
 }catch{asked=''}
 return asked;
}
const nav=typeof navigator==='undefined'?{}:navigator;
const device={query,touch,agent:nav.userAgent,memory:nav.deviceMemory,cores:nav.hardwareConcurrency,now:Date.now(),choice:phoneChoice.value,card:cardName};
export const level=levelFor({...device,slow:Math.max(tooSlowAt(),tooSlowAt(POOR))});
export const light=level==='light',medium=level==='medium';
/** The cheapest graphics. `light` is true as well, so only what is cheaper still has to ask for it. */
export const poor=poorFor({...device,level,slow:tooSlowAt(POOR)});

/** Graphics cards that draw a wide screen in full. Firefox names only the family: "GeForce GTX 980, or similar". */
export const strongCard=name=>/RTX|GTX (?:9[78]0|10[678]0|16[56]0)|Radeon.*RX (?:Vega|5[67]\d\d|[679]\d{3})|Arc.*[AB][57]\d0|Apple M\d+ (?:Pro|Max|Ultra)|Radeon Pro/i.test(name)&&!/SwiftShader|llvmpipe|Basic Render/i.test(name);
const CHOICE='priekule-grafika-datoram';
/** What the player has chosen in the settings: 'ultra', 'pilna' or '' for the computer to decide. */
export const graphicsChoice=kept(CHOICE);
/** Whether a computer gets the ultra graphics. `card` is only asked for when nothing else has decided. */
export function ultraFor({query='',level='full',choice='',slow=0,now=0,card=()=>''}){
 if(level!=='full'||/[?&]pilns\b/.test(query))return false;
 if(/[?&]ultra\b/.test(query))return true;
 if(choice)return choice==='ultra';
 return now-slow>=WEEK&&strongCard(card());
}
export const ultra=ultraFor({query,level,choice:graphicsChoice.value,slow:tooSlowAt(),now:Date.now(),card:cardName});
/** The first value for a weak phone, the second for an ordinary one, the third for a computer and the last for a strong one. */
export const pick=(weak,middle,full,best=full)=>light?weak:medium?middle:ultra?best:full;

/** Next time one level lower, for a week. */
export const rememberSlow=()=>{try{localStorage.setItem(light?POOR:KEY,Date.now())}catch{}};
/**
 * Counts driving time under 27 frames a second. After half a minute of it the phone starts with the
 * next lower graphics for a week. Phones that save power at 30 frames are not counted. A computer with
 * ultra graphics goes back to the ordinary ones in the same way, already under 42 frames.
 */
export function slowWatch(remember=rememberSlow,limit=.037){
 let mean=1/60,bad=0,done=false;
 return dt=>{
  if(done||dt<=0||dt>.5)return;
  mean+=(dt-mean)*Math.min(1,dt);
  bad=mean>limit?bad+dt:Math.max(0,bad-dt);
  if(bad>30){done=true;remember()}
 };
}
