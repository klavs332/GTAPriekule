// Which key does what. The player can give every action two keys of his own, see key-setup.js.
// Keys are the `code` of a keyboard event: the place on the keyboard, whatever language it writes.
// In an open panel the arrows, W A S D, Enter and Backspace stay what they are, see pad-menu.js.
export const groups=[
 ['Braukšana',[
  ['gas','Gāze','KeyW','ArrowUp'],['brake','Bremzes un atpakaļgaita','KeyS','ArrowDown'],
  ['left','Stūre pa kreisi','KeyA','ArrowLeft'],['right','Stūre pa labi','KeyD','ArrowRight'],
  ['hand','Rokasbremze','Space'],['up','Pārnesums augstāk','KeyQ'],['down','Pārnesums zemāk','KeyZ'],
  ['gears','Automātiskā vai manuālā kārba','KeyY'],['enter','Darbnīca vai uzpilde','KeyE'],
  ['camera','Kamera','KeyC'],['reset','Atpakaļ uz ceļa','KeyR'],['look','Apskatīt stāvošu auto','KeyX'],
  ['higher','Gaisa piekare: augstāk','PageUp'],['lower','Gaisa piekare: zemāk','PageDown']]],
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

const taken=/^(Escape|Enter|NumpadEnter|Tab|Backspace|Delete|Control|Alt|Meta|OS|ContextMenu|F5$|F11$|F12$|PrintScreen|Fn|Unidentified)/;
/** Whether a key can be given away. The rest belong to the menus, the browser or the computer. */
export const free=code=>typeof code==='string'&&/^[A-Z][A-Za-z0-9]{1,24}$/.test(code)&&!taken.test(code);

const written={ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',Space:'Atstarpe',ShiftLeft:'Shift',ShiftRight:'Labais Shift',CapsLock:'Caps Lock',
 Comma:',',Period:'.',Slash:'/',Semicolon:';',Quote:"'",BracketLeft:'[',BracketRight:']',Backslash:'\\',IntlBackslash:'<',Minus:'-',Equal:'=',Backquote:'`',
 PageUp:'PgUp',PageDown:'PgDn',Insert:'Ins',NumpadAdd:'Num +',NumpadSubtract:'Num -',NumpadMultiply:'Num *',NumpadDivide:'Num /',NumpadDecimal:'Num .'};
/** What is written on the key. */
export const label=code=>!code?'':written[code]??code.replace(/^(Key|Digit)(?=.$)/,'').replace(/^Numpad/,'Num ');

/**
 * `saved` is what `save` was last given: only the actions the player has changed. The rest is for another set
 * than the keyboard, see pad-binds.js: its actions, what can be given away, what is written on it, and which
 * two actions may have the same button.
 */
export function keyBinds({saved=null,save=()=>{},list=actions,ok=free,name=label,share=()=>false}={}){
 const usual=new Map(list.map(a=>[a.id,a.keys]));let map;
 /** The actions that have this key. More than one only where they may share it. */
 const holders=code=>code?[...map].filter(([,keys])=>keys.includes(code)).map(([id])=>id):[];
 const clash=(id,code)=>holders(code).filter(other=>other!==id&&!share(id,other));
 /** The player's own keys come first: a usual key he uses for something else is not there twice. */
 function fill(own){
  map=new Map(list.map(a=>[a.id,[null,null]]));
  const mine=a=>Array.isArray(own?.[a.id]);
  for(const a of [...list.filter(mine),...list.filter(a=>!mine(a))]){
   const from=mine(a)?own[a.id]:a.keys,keys=map.get(a.id);
   for(const i of [0,1]){const code=from[i];if(ok(code)&&!keys.includes(code)&&!clash(a.id,code).length)keys[i]=code}
  }
 }
 const same=id=>map.get(id).every((code,i)=>code===usual.get(id)[i]);
 function keep(){save(JSON.stringify(Object.fromEntries([...map].filter(([id])=>!same(id)))))}
 let own=null;try{own=JSON.parse(saved)}catch{}
 fill(own);
 return {
  name,
  /** What a key does, or undefined. */
  action:code=>holders(code)[0],
  /** Both keys of an action, null where there is none. */
  keys:id=>map.get(id),
  /** What to press for it, '' if it has no key at all. One that it shares comes last. */
  label(id){const keys=map.get(id)?.filter(Boolean)||[];return name(keys.find(code=>holders(code).length<2)??keys[0])},
  get changed(){return list.some(a=>!same(a.id))},
  /**
   * Gives the key to the place `slot` (0 or 1). Whoever had it gets the old key of that place in return, unless
   * somebody else still needs that one. Returns the actions that lost the key.
   */
  set(id,slot,code){
   if(!ok(code))return [];
   const keys=map.get(id),old=keys[slot],from=clash(id,code),twin=keys.indexOf(code);
   if(twin>=0)keys[twin]=old;
   keys[slot]=code;
   for(const other of from){const theirs=map.get(other),at=theirs.indexOf(code);theirs[at]=null;if(old&&!theirs.includes(old)&&!clash(other,old).length)theirs[at]=old}
   keep();return from;
  },
  clear(id,slot){map.get(id)[slot]=null;keep()},
  reset(){fill(null);keep()}
 };
}
