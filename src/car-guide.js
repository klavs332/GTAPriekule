// How to get every car, in words: what the panel "Kā dabūt auto" shows. No drawing here, that is in
// career-mode.js. All of it follows from the rules in career.js, so nothing has to be kept up by hand.
import {collection,keeper,lotOf,lotWith,rounds,typeName} from './career.js';
import {shops} from './places.js';
const euro=n=>Math.round(n).toLocaleString('lv')+' €',where={Sprints:'sprintā','Apļi':'apļos',Drags:'dragā',Drifts:'driftā',Radari:'radaros',Duelis:'duelī'};
const place=lot=>shops.find(p=>p.id===lot.id),kinds=list=>list.map(r=>where[typeName(r)]).join(', ').replace(/, ([^,]*)$/,' un $1'),inRow=list=>kinds(list)+(list.length>1?' pēc kārtas':'');

/**
 * What brings the player closer to the next car: {title,text,go}. `go` is 'boss' when the next boss races him,
 * 'race' while he still asks for ordinary ones, and null once all are beaten.
 */
export function nextStep(life,nameOf){
 const e=life.next();
 if(!e)return {title:'Visi bosi uzvarēti',text:'Placos vari nopirkt visus auto, kuru tev vēl nav.',go:null};
 const lot=lotOf(e),prize=e.wins?nameOf(e.wins)+' ir tavs':(lot?'atveras auto placis “'+place(lot).short+'” un ':'')+'tu velc 2 kārtis no 5'+(e.keys&&!life.owns(e.keys)?', vienā ir '+nameOf(e.keys)+' atslēgas':'');
 if(life.ready)return {title:'Izaicini '+e.whom,text:'Uzvari '+inRow(rounds(e).filter(r=>!life.won(r.id)))+', un '+prize+'.',go:'boss'};
 const {left:n,of}=life.asks(e);
 return {title:'Uzvari vēl '+n+(of?' no '+of+' sacīkstēm':n===1?' parastā sacīkstē':' parastās sacīkstēs'),text:'Tad varēsi izaicināt '+e.whom+'. Uzvari '+inRow(rounds(e))+', un '+prize+'.',go:'race'};
}

/**
 * Every car in the order it can be had: {kind,state,text,side,lot,boss}. `state`: 'own'; 'back' for a sold one that
 * can be bought back; 'buy' with its open `lot`; 'boss' when the next boss keeps it; 'locked' behind a later one.
 */
export function waysTo(life){
 return collection.map(kind=>{
  if(life.owns(kind))return {kind,state:'own',text:life.has(kind)?'Tavs, stāv '+(life.boxOf(kind)+1)+'. vietā':'Tavs, gaida vietu garāžā',side:'✓'};
  const back=life.backFor(kind);
  if(back!==null)return {kind,state:'back',text:'Pārdots. Atpirkt var auto sarakstā pie garāžām',side:euro(back)};
  const boss=keeper(kind),lot=lotWith(kind),offers=lot?.cars.filter(c=>c.kind===kind)||[],price=lot&&Math.min(...offers.map(c=>c.price)),side=lot?euro(price):'';
  if(lot&&life.lotOpen(lot)&&offers.some(life.sells)){
   const short=price-life.state.money;
   return {kind,state:'buy',lot,text:'Pērc placī “'+place(lot).short+'”'+(short>0?'. Vēl vajag '+euro(short):'. Naudas pietiek')+' · rādīt kartē',side};
  }
  return {kind,state:boss===life.next()?'boss':'locked',boss,text:'Uzvari '+boss.whom+' '+inRow(rounds(boss))+(offers.some(c=>c.after)?', tad izvelc atslēgas kārtīs vai pērc placī “'+place(lot).short+'”':lot?', tad pērc placī “'+place(lot).short+'”':', un auto ir tavs'),side};
 });
}
