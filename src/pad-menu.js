// Moving about in the panels with a gamepad or the keyboard. It works on whatever buttons, lists and
// boxes the open panel has, so new ones need nothing here.
// Where to begin, if not at the chosen or the golden button. The top of a long panel stays in view.
const first={intro:'#introGo',results:'.gold',studs:'.gold',carPick:'[aria-pressed=true]',named:'#nameForm button',menu:'#pauseBar [data-close]',updates:'#updateGo',map:'#legend summary',settings:'#levels [aria-pressed=true],[data-on]:not([data-on=spele]) :is(button,input,summary)',story:'#storyGo',career:'#blacklist [aria-pressed=true],#bossGo,#events button,#toRaces,#others button'};

// What LB and RB turn over in the other panels: a row of buttons with the chosen one pressed. On the screen of a boss that is
// the blacklist behind it, so they lead to the next boss. The settings and the start page have their own: host.tab().
const strips={shop:'#shopTabs:not([hidden])',leaders:'#leaderTracks',laiki:'#timesKinds',results:'#resultsTabs:not([hidden])',career:'#career[data-screen=boss] #blacklist'};
// The same for LT and RT, one row further in: the parts of the wheels in the paint shop.
const inner={shop:'#offers .rimTabs'};

/**
 * The best box to go to from `from`, or -1. Boxes are {left,top,right,bottom}. Prefers what lies
 * straight ahead over what is nearer but off to the side.
 */
export function nearest(from,boxes,way){
 const flat=way==='left'||way==='right',sign=way==='right'||way==='down'?1:-1;
 const mid=(b,h)=>h?(b.left+b.right)/2:(b.top+b.bottom)/2;
 let best=-1,least=Infinity;
 boxes.forEach((b,i)=>{
  if((mid(b,flat)-mid(from,flat))*sign<=2)return;
  const ahead=Math.max(0,flat?sign>0?b.left-from.right:from.left-b.right:sign>0?b.top-from.bottom:from.top-b.bottom);
  const aside=Math.max(0,flat?Math.max(b.top-from.bottom,from.top-b.bottom):Math.max(b.left-from.right,from.left-b.right));
  // Left and right stay in the row.
  if(flat&&aside>0)return;
  const cost=ahead+aside*3+Math.abs(mid(b,!flat)-mid(from,!flat))*.1;
  if(cost<least){least=cost;best=i}
 });
 return best;
}
const arrows={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',KeyW:'up',KeyS:'down',KeyA:'left',KeyD:'right'};
const written=e=>e instanceof HTMLInputElement&&!['checkbox','radio','range','button','submit'].includes(e.type);
const box=e=>{const {left,top,right,bottom}=e.getBoundingClientRect();return {left,top,right,bottom}};

/** `host`: {close(), back(): true if the panel went one of its own screens back, open(name), zoom(in),
 *  turned(pad,dt): true if the right stick belongs to the car beside the panel and must not scroll}. */
export function padMenu(host){
 let panel='',page,aim=null,at=null,trail=[],way='',again=0,last=0,list=null,typing=false,fresh=false,since=0;const held=new Set();
 const card=()=>document.getElementById(panel);
 // What is folded away in a closed <details> still has a place on the page in newer browsers.
 const targets=()=>[...card().querySelectorAll('button,select,input,summary,a.discord')].filter(e=>!e.disabled&&e.getClientRects().length&&!(e.matches('summary')?e.parentElement.parentElement:e).closest('details:not([open])'));
 function point(e){
  if(e===aim)return;
  aim?.classList.remove('aim','picking');aim=e;list=null;
  if(e){e.classList.add('aim');e.scrollIntoView({block:'nearest'});at=box(e)}
 }
 function begin(){
  page=card().dataset.screen;
  // The categories of a workshop are one step up: the mark starts at what is for sale, and never at the button that pays.
  const every=targets(),wares=every.filter(e=>!e.closest('#shopTabs,#shopBuy,.rimTabs')),all=wares.some(e=>!e.closest('.head'))?wares:every;
  if(panel==='front'){
   const body=all.filter(e=>e.closest('#startBody')&&!e.matches('.back'));
   return point((page==='play'&&all.find(e=>e.matches('#startGo')))||body.find(e=>e.matches('[aria-pressed=true]'))||body[0]||all.find(e=>e.matches('[aria-selected=true]'))||all[0]);
  }
  point(all.find(e=>e.matches(first[panel]||'[aria-pressed=true]'))||all.find(e=>e.matches('.gold:not(form *)'))||all.find(e=>!e.closest('.head'))||all[0]||null);
 }
 /** One step along such a row, from the last one to the first. */
 function turn(row,step){
  const all=[...document.querySelector(row)?.querySelectorAll('button:enabled')||[]];if(all.length<2)return;
  hide();all[(all.findIndex(e=>e.matches('[aria-pressed=true]'))+step+all.length)%all.length].click();
  document.activeElement?.blur();begin(); // the row takes the browser's focus, the mark goes to what is under it
 }
 /** The panel was redrawn, as after buying: stay at the same place. */
 function keep(){
  if(page!==card().dataset.screen){point(null);return begin()} // another screen of the same panel
  if(aim?.isConnected&&!aim.disabled&&aim.getClientRects().length)return;
  const all=targets(),d=e=>{const b=box(e);return Math.abs(b.top-at.top)*2+Math.abs(b.left-at.left)};
  if(at&&all.length)point(all.reduce((a,b)=>d(b)<d(a)?b:a));else begin();
 }
 /** Hides the mark. A list that is still open gets its old value back. */
 function hide(){if(list){aim.selectedIndex=list.index;list=null}point(null)}
 function leave(){hide();panel='';trail=[];at=null;fresh=false;held.clear()}
 function enter(name){
  const from=panel;hide();
  const known=trail.indexOf(name);
  if(known>=0)trail.length=known;else if(['menu','settings','career','map','howto','buj','story'].includes(from))trail.push(from);
  panel=name;at=null;fresh=true;since=performance.now();held.clear();
 }
 const scroller=()=>document.getElementById({front:'startScroll',updates:'updateList',career:'careerSide',settings:'settingsBody'}[panel]||panel);
 function back(){
  if(list){aim.selectedIndex=list.index;aim.classList.remove('picking');list=null;return}
  if(document.activeElement?.matches('input'))return document.activeElement.blur();
  if(host.back?.())return;
  const to=trail.pop();
  if(to)host.open(to);else host.close();
 }
 function choose(){
  const e=aim;if(!e)return;
  if(list){
   const changed=list.index!==e.selectedIndex;list=null;e.classList.remove('picking');
   if(changed)e.dispatchEvent(new Event('change',{bubbles:true}));
  }else if(e.matches('select')){list={index:e.selectedIndex};e.classList.add('picking')}
  else if(e.matches('input:not([type=checkbox])'))e.focus();
  else e.click();
 }
 function move(to){
  if(list){
   const n=aim.options.length,step=to==='up'||to==='left'?-1:1;
   aim.selectedIndex=(aim.selectedIndex+step+n)%n;return;
  }
  if(aim.matches('[type=range]')&&(to==='left'||to==='right')){
   if(to==='right')aim.stepUp();else aim.stepDown();
   aim.dispatchEvent(new Event('input',{bubbles:true}));aim.dispatchEvent(new Event('change',{bubbles:true}));return;
  }
  // In the binding lists, left/right pick a slot in this row, even beside the settings tabs.
  if((to==='left'||to==='right')&&aim.closest('.binds')){
   const slot=to==='left'?aim.previousElementSibling:aim.nextElementSibling;
   if(slot?.matches('button:enabled'))point(slot);
   return;
  }
  // Left/right follow the visible bar. Keep the existing Down shortcuts for keyboard and pad.
  if(panel==='menu'&&to==='down'&&aim.parentElement.id==='pauseBar'){
   const next=aim.hasAttribute('data-close')?'goSettings':{goSettings:'goCareer',goCareer:'goGarage',goGarage:'goMap'}[aim.id];
   if(next)return point(document.getElementById(next));
  }
  const all=targets().filter(e=>e!==aim),i=nearest(box(aim),all.map(box),to);
  // Weather is now above the start bar. Keep Down as the shortcut from Play.
  if(panel==='front'&&aim.id==='startGo'&&to==='down'&&i<0){
   const weather=all.find(e=>e.matches('[data-set="laiks"][aria-pressed=true]'));
   if(weather)return point(weather);
  }
  if(i>=0)point(all[i]);
  else if(to==='up'||to==='down')scroller().scrollTop+=to==='up'?-90:90; // the text past the last button
 }
 /** Where the keys begin: at the mark, else where the browser's own focus is, else as with a gamepad. */
 function ready(){
  fresh=false;
  const own=document.activeElement;
  if(aim)keep();
  else if(own&&own!==document.body&&targets().includes(own))point(own);
  else if(at)keep();else begin();
  // One mark is enough, and a focused button would also answer the space bar by itself.
  if(own instanceof HTMLElement&&!written(own)&&!own.matches('select'))own.blur();
 }
 /** A key pressed in the panel `name`. True if it was used here. */
 function key(e,name){
  if(name!==panel)enter(name);
  const code=e.code,from=e.target;
  if(code==='Tab'){if(aim){const own=aim;hide();own.focus()}return false} // the browser goes on from here
  let to=arrows[code];
  const ok=code==='Enter'||code==='NumpadEnter',space=code==='Space';
  if(written(from)){
   if(code==='Escape'&&from===aim){from.blur();return true}
   // A list of suggestions needs the arrows, a form is sent with Enter.
   const go=code==='ArrowUp'||code==='ArrowDown'?!from.list&&to:ok&&!from.form&&'down';
   if(!go||e.isComposing)return false;
   from.blur();point(from);move(go);return true;
  }
  // A list opened with the mouse answers its own keys.
  if(from instanceof HTMLSelectElement&&from!==aim)return false;
  if(code==='Escape'&&list){back();return true}
  if(code==='PageUp'||code==='PageDown'){const s=scroller();s.scrollTop+=(code==='PageUp'?-.8:.8)*s.clientHeight;return true}
  if(!to&&!ok&&!space&&code!=='Backspace')return false;
  // A key held since the drive must not walk about in the panel that has just opened.
  if(e.repeat&&!(to&&held.has(code)))return true;
  held.add(code);
  if(code==='Backspace'){back();return true}
  // The space bar is the handbrake: a late press is not an answer to the results.
  if(space&&performance.now()-since<600)return true;
  const marked=aim||!document.activeElement?.matches('body,#menu');
  ready();if(!aim)return true;
  if(panel==='updates'&&(to==='up'||to==='down'))scroller().scrollTop+=to==='up'?-90:90;
  else if(to){if(marked)move(to)}
  else choose();
  return true;
 }
 return {
  get aim(){return aim},
  hide,key,
  /** The mark goes to this button, if there is one now. */
  at(e){if(aim&&e)point(e)},
  /** Whether the player uses the keyboard: then a panel opens with the mark on it. */
  typed(on){typing=on;if(!on)hide()},
  /** One frame with the panel `name` open, or none. */
  step(now,name,pad,pressed){
   const dt=Math.min(.1,Math.max(0,(now-last)/1000));last=now;
   if(!name)return void(panel&&leave());
   if(name!==panel)enter(name);
   if(fresh&&pad.active){fresh=false;way=panel==='front'?'':pad.way;again=now+400}
   if(!pad.active){
    if(aim)keep();else if(fresh&&typing&&panel!=='menu'&&targets().length)ready(); // in the pause menu nothing is marked before the first key
    return;
   }
   if(!aim&&!at)begin();else keep();
   if(!aim)return;
   const to=pad.way;
   if(to!==way){way=to;again=now+400;if(to)move(to)}
   else if(to&&now>=again){again=now+(list?90:130);move(to)}
   if(panel==='map'&&pressed.has('rb'))host.zoom(true);
   if(panel==='map'&&pressed.has('lb'))host.zoom(false);
   if(panel==='map'&&!list){
    const before=aim,aiming=host.aimMap?.(pad,dt,pressed);
    if(aiming&&aim&&before===aim)aim.classList.remove('aim');
    else if(aim)aim.classList.add('aim');
    if(aiming)return;
   }else if(!host.turned?.(pad,dt)&&pad.scroll)scroller().scrollTop+=pad.scroll*dt*1100;

   if((panel==='settings'||panel==='front')&&(pressed.has('rb')||pressed.has('lb'))){host.tab(pressed.has('rb')?1:-1);point(null);begin()}
   else if(strips[panel]&&(pressed.has('rb')||pressed.has('lb')))turn(strips[panel],pressed.has('rb')?1:-1);
   else if(inner[panel]&&(pressed.has('rt')||pressed.has('lt')))turn(inner[panel],pressed.has('rt')?1:-1);
   if(pressed.has('a'))choose();
   else if(pressed.has('b'))back();
  }
 };
}
