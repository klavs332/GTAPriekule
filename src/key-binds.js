// Which key does what. The player can give every action two keys of his own, see key-setup.js.
// Keys are the `code` of a keyboard event: the place on the keyboard, whatever language it writes.
// In an open panel the arrows, W A S D, Enter and Backspace stay what they are, see pad-menu.js.
export const groups=[
 ['Braukšana',[
  ['gas','Gāze','KeyW','ArrowUp'],['brake','Bremzes un atpakaļgaita','KeyS','ArrowDown'],
  ['left','Stūre pa kreisi','KeyA','ArrowLeft'],['right','Stūre pa labi','KeyD','ArrowRight'],
  ['hand','Rokasbremze','Space'],['up','Pārnesums augstāk','KeyQ'],['down','Pārnesums zemāk','KeyZ'],
  ['gears','Automātiskā vai manuālā kārba','KeyY'],['enter','Darbnīca vai uzpilde','KeyE'],
  ['camera','Kamera','KeyC'],['reset','Atpakaļ uz ceļa','KeyR'],['look','Apskatīt stāvošu auto','KeyX']]],
 ['Izvēlnes',[
  ['pause','Pauze (arī Esc)','KeyP'],['map','Karte un vietas','KeyM'],['career','Karjera un sacīkstes','KeyO'],
  ['missions','Misijas','KeyU'],['garage','Garāžas un gadalaiks','KeyK'],['lobby','Spēlēt kopā','KeyL'],
  ['trial','Līgo aplis (ar Shift: Džokers)','KeyT'],['news','Kas jauns','KeyI']]],
 ['Pārējais',[
  ['mute','Izslēgt vai ieslēgt skaņu','KeyN'],['full','Pilnekrāns','KeyF'],['clean','Paslēpt rādītājus','KeyH'],
  ['trip','Atiestatīt brauciena skaitītāju','KeyJ'],['rebuild','Atjaunot ceļmalas objektus','KeyB'],
  ['compare','Salīdzināt ar Street View','KeyV'],['place','Mana vieta Google Street View','KeyG'],
  ['spot','Ziņot par vietu','F2'],['fps','FPS un grafikas līmenis','F3']]]
];
export const actions=groups.flatMap(([,list])=>list).map(([id,name,...keys])=>({id,name,keys:[keys[0],keys[1]??null]}));
const usual=new Map(actions.map(a=>[a.id,a.keys]));

const taken=/^(Escape|Enter|NumpadEnter|Tab|Backspace|Delete|Control|Alt|Meta|OS|ContextMenu|F5$|F11$|F12$|PrintScreen|Fn|Unidentified)/;
/** Whether a key can be given away. The rest belong to the menus, the browser or the computer. */
export const free=code=>typeof code==='string'&&/^[A-Z][A-Za-z0-9]{1,24}$/.test(code)&&!taken.test(code);

const written={ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',Space:'Atstarpe',ShiftLeft:'Shift',ShiftRight:'Labais Shift',CapsLock:'Caps Lock',
 Comma:',',Period:'.',Slash:'/',Semicolon:';',Quote:"'",BracketLeft:'[',BracketRight:']',Backslash:'\\',IntlBackslash:'<',Minus:'-',Equal:'=',Backquote:'`',
 PageUp:'PgUp',PageDown:'PgDn',Insert:'Ins',NumpadAdd:'Num +',NumpadSubtract:'Num -',NumpadMultiply:'Num *',NumpadDivide:'Num /',NumpadDecimal:'Num .'};
/** What is written on the key. */
export const label=code=>!code?'':written[code]??code.replace(/^(Key|Digit)(?=.$)/,'').replace(/^Numpad/,'Num ');

/** `saved` is what `save` was last given: only the actions the player has changed. */
export function keyBinds({saved=null,save=()=>{}}={}){
 let map,by;
 function index(){by=new Map();for(const [id,keys] of map)for(const code of keys)if(code)by.set(code,id)}
 /** The player's own keys come first: a usual key he uses for something else is not there twice. */
 function fill(own){
  const seen=new Set(),once=keys=>[0,1].map(i=>{const code=keys[i];if(!free(code)||seen.has(code))return null;seen.add(code);return code});
  const mine=new Map(actions.filter(a=>Array.isArray(own?.[a.id])).map(a=>[a.id,once(own[a.id])]));
  map=new Map(actions.map(a=>[a.id,mine.get(a.id)||once(a.keys)]));index();
 }
 const same=id=>map.get(id).every((code,i)=>code===usual.get(id)[i]);
 function keep(){index();save(JSON.stringify(Object.fromEntries([...map].filter(([id])=>!same(id)))))}
 let own=null;try{own=JSON.parse(saved)}catch{}
 fill(own);
 return {
  /** What a key does, or undefined. */
  action:code=>by.get(code),
  /** Both keys of an action, null where there is none. */
  keys:id=>map.get(id),
  /** What to press for it, '' if it has no key at all. */
  label:id=>label(map.get(id)?.find(Boolean)),
  get changed(){return actions.some(a=>!same(a.id))},
  /** Gives the key to the place `slot` (0 or 1). The action that had it gets the old key of that place in return, and is returned. */
  set(id,slot,code){
   if(!free(code))return null;
   const from=by.get(code),keys=map.get(id),old=keys[slot];
   if(from)map.get(from)[map.get(from).indexOf(code)]=old;
   keys[slot]=code;keep();
   return from&&from!==id?from:null;
  },
  clear(id,slot){map.get(id)[slot]=null;keep()},
  reset(){fill(null);keep()}
 };
}
