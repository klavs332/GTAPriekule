// How the game begins: a race in a yellow Getz that ends on its roof in the ditch, where it
// still lies, and one load in the van, paid for with a green Golf 3. Only the order of things
// and what is said; story-mode.js shows it. How far it got is `story` in career.js.

export const ACTS=['getz','t5']; // the car of each act, then the player's own
export const OUR='golf3';
/** The van waits at the circle, the load goes to the shop "Gaisma" in Aizputes iela. */
export const drop={x:-181.4,z:-797,r:10,name:'Veikals “Gaisma”',seconds:3};
/** Metres before the ditch at which the Getz lets go, when the crash itself does not ask for its own. */
export const SLIP=34;

/** [who, what]. Without a name it is what the player sees or thinks. Every line is also spoken, see voices.js. */
export const talk={
 start:[
  ['Gatis','Tu ar to dzelteno Getzu? Es domāju, tā ir pastkastīte.'],
  ['Tu','Un tavs golfs ir spaiņu krāsā. Vismaz zinu, kur izliet eļļu.'],
  ['Gatis','No Gaismas caur apli, gar skolu un ārā uz Kalētiem. Kas pēdējais, tas pērk pīrādziņus.']],
 ditch:[
  ['','Pasaule ir otrādi. Radio vēl spēlē.'],
  ['Gatis','Dzīvs? Smuki! Ar pusotru apgriezienu. Pīrādziņus varēsi atnest rīt.'],
  ['Gatis','To Getzu neaiztiec, lai stāv, kur stāv. Tur viņam ir labi.'],
  ['Gatis','Bet tev tagad vajag auto. Pie apļa stāv T5 ar kravu. Aizved to uz Gaismu, tur maksā.']],
 van:[
  ['Gatis','Atslēgas ir aizdedzē. Krava jāaizved uz Gaismu Aizputes ielā. Un šoreiz uz riteņiem, labi?']],
 pay:[
  ['Gaismas Vija','O, krava! Viss vesels, pat olas. Paldies!'],
  ['Tu','Un kā ar samaksu?'],
  ['Gaismas Vija','Nu... mums laikam nav ko samaksāt.'],
  ['Gaismas Vija','Bet aiz veikala stāv viens Golf 3. Zaļš. Iet. Gandrīz vienmēr. Ņem!']],
 mine:[
  ['Gaismas Vija','Lūk, viņš. Durvis jāaizcērt ar sajūtu.'],
  ['Gatis','Deviņdesmit zirgi un visi noguruši. Atbrauc, uztaisīsim no viņa cilvēku!']]
};
export const steps={
 race:'Apdzen Gata golfu spaiņu krāsā',van:'Aizved kravu uz Gaismu',stop:'Apstājies aplī',unload:'Izkrauj kravu',
 end:'Tavs pirmais auto: zaļais Golf 3. Nopelni, uztūnē un tiec melnajā sarakstā!'};

/**
 * Where the story is, without any drawing. `act` 0 is the race, 1 the van, 2 the end.
 * `scene`: 'talk' somebody speaks, 'drive', 'crash', 'dark' while the cars change.
 * step() returns what has just begun: 'race', 'slip', 'crashed', 'swap', 'unloaded', 'over' or ''.
 */
export function tale(act=0){
 let list=[],then='',line=0,dark=0,swapped=false,rest=0;
 const s={act,scene:'talk',hold:0,away:Infinity,
  get line(){return s.scene==='talk'?list[line]:null},
  get count(){return [line+1,list.length]},
  get black(){return s.scene==='dark'?Math.min(1,dark/DARK,(LIGHT-dark)/DARK):0},
  /** The next line. True when that was the last one. */
  next(){if(s.scene!=='talk')return false;if(++line<list.length)return false;if(then==='dark')night();else{s.scene=then;s.fresh=true}return true},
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
    if(dark>=LIGHT){say(s.act===1?talk.van:talk.mine,s.act===1?'drive':'end')}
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
