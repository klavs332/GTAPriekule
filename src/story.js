// How the game begins: a race in a yellow Getz that ends on its roof in the ditch, where it
// still lies, and one load of beer in the van, paid for with the player's first car, see STARTERS in career.js. Only the order of things
// and what is said; story-mode.js shows it. How far it got is `story` in career.js.

export const ACTS=['getz','t5']; // the car of each act, then the player's own
/** The van waits at the circle, the load goes to the shop "Gaisma" in Aizputes iela. */
export const drop={x:-181.4,z:-797,r:10,name:'Veikals “Gaisma”',seconds:3};
/** Metres before the ditch at which the Getz lets go, when the crash itself does not ask for its own. */
export const SLIP=34;

/** [who, what]. The player never speaks. Every line is also spoken, see voices.js. */
export const talk={
 // Only when the film of the beginning cannot play, see film/scene02.js.
 start:[
  ['Gatis','Un tavā vietā es pieskatītu savu mašīnu.']],
 // Tomass is on the phone.
 ditch:[
  ['Gatis','Dzīvs.'],
  ['Tomass','Es par mašīnu prasīju.']],
 van:[
  ['Gaismas Vija','Klausies, braucēju man šorīt vajag. Buss pie apļa. Kravu ved uz Gaismu. Tikai šoreiz pa ceļu, labi?']],
 pay:[
  ['Gaismas Vija','Redzēji, ko par tevi salikuši? Pilns esot bijis.'],
  ['Gaismas Vija','Es tev to alu pārdevu. Tu pat pie pudeles netiki.']],
 mine:[
  ['Gaismas Vija','Par piegādi. Vienam laikam šodien brīvs.']]
};
export const steps={
 race:'Apdzen Gati',van:'Aizved alu uz Gaismu',stop:'Apstājies aplī',unload:'Izkrauj alu',
 recap:'Īsumā: Gatis un Tomass tev paņēma alu, un tu ar Getzu beidzi grāvī. Vija tev iedeva pirmo auto. Brauc un dabū visu atpakaļ! Ainas ir pauzē pie “Saglabātās spēles”.',
 pick:'Izvēlies savu pirmo auto',from:'Tava alga par kravu',
 end:'Tavs pirmais auto. Nopelni, uztūnē un tiec melnajā sarakstā!'};

/**
 * Where the story is, without any drawing. `act` 0 is the race, 1 the van, 2 the end.
 * `scene`: 'talk' somebody speaks, 'drive', 'crash', 'dark' while the cars change.
 * step() returns what has just begun: 'race', 'slip', 'crashed', 'swap', 'unloaded', 'over' or ''.
 */
export function tale(act=0){
 let list=[],then='',line=0,dark=0,swapped=false,rest=0,told=false;
 const s={act,scene:'talk',hold:0,away:Infinity,
  get line(){return s.scene==='talk'?list[line]:null},
  get count(){return [line+1,list.length]},
  get black(){return s.scene==='dark'?Math.min(1,dark/DARK,(LIGHT-dark)/DARK):0},
  /** The next line. True when that was the last one. */
  next(){if(s.scene!=='talk')return false;if(++line<list.length)return false;if(then==='dark')night();else{s.scene=then;s.fresh=true}return true},
  /** Everything of this talk has been seen in an acted scene that ended in black. */
  pass(){while(s.line)s.next();if(s.scene==='dark'){dark=Math.max(dark,DARK);told=s.act>0}},
  /** `at`: {left} metres to the ditch along the road, {slip} how many it takes at this speed, {away} from it as the crow flies,
   *  {crash} progress of the crash or null, {goal} metres to the shop, {speed}. */
  step(dt,at){
   if(s.scene==='drive'){
    if(s.fresh){s.fresh=false;if(s.act===0)return 'race'}
    if(s.act===0){
     if(at.left<(at.slip||SLIP)&&at.left>-60&&at.away<70&&Math.abs(at.speed)>4){s.scene='crash';rest=0;return 'slip'}
     return '';
    }
    s.away=at.goal;const still=Math.abs(at.speed)<(s.hold?1.5:.5);
    if(at.goal<drop.r&&still){if((s.hold+=dt)>=drop.seconds){s.hold=0;say(talk.pay,'dark');return 'unloaded'}}else s.hold=0;
    return '';
   }
   if(s.scene==='crash'){if(at.crash===null||at.crash>=1)if((rest+=dt)>1.2){say(talk.ditch,'dark');return 'crashed'}return ''}
   if(s.scene==='dark'){
    dark+=dt;
    if(!swapped&&dark>=DARK+.1){swapped=true;s.act++;s.away=Infinity;return 'swap'}
    if(dark>=LIGHT){say(s.act===1?talk.van:talk.mine,s.act===1?'drive':'end');if(told){told=false;while(s.line)s.next()}}
    return '';
   }
   if(s.scene==='end'){s.scene='over';return 'over'}
   return '';
  }};
 function say(what,after){list=what;then=after;line=0;s.scene='talk'}
 function night(){s.scene='dark';dark=0;swapped=false}
 say(act===0?talk.start:talk.van,'drive');return s;
}
const DARK=.7,LIGHT=1.9; // seconds until the picture is black, and until it is all back
