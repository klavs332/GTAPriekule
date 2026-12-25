// Moving about in the panels with a gamepad. It works on whatever buttons, lists and
// boxes the open panel has, so new ones need nothing here.
// Where to begin, if not at the chosen or the golden button. The top of a long panel stays in view.
const first={menu:'.head button',updates:'#updateGo',install:'.head button',map:'#destinations button'};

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
const box=e=>{const {left,top,right,bottom}=e.getBoundingClientRect();return {left,top,right,bottom}};

/** `host`: {close(), open(name), zoom(in)}. */
export function padMenu(host){
 let panel='',aim=null,at=null,trail=[],way='',again=0,last=0,list=null;
 const card=()=>document.getElementById(panel);
 const targets=()=>[...card().querySelectorAll('button,select,input,summary')].filter(e=>!e.disabled&&e.getClientRects().length);
 function point(e){
  if(e===aim)return;
  aim?.classList.remove('aim','picking');aim=e;list=null;
  if(e){e.classList.add('aim');e.scrollIntoView({block:'nearest'});at=box(e)}
 }
 function begin(){
  const all=targets();
  point(all.find(e=>e.matches(first[panel]||'[aria-pressed=true]'))||all.find(e=>e.matches('.gold:not(form *)'))||all.find(e=>!e.closest('.head'))||all[0]||null);
 }
 /** The panel was redrawn, as after buying: stay at the same place. */
 function keep(){
  if(aim?.isConnected&&!aim.disabled&&aim.getClientRects().length)return;
  const all=targets(),d=e=>{const b=box(e);return Math.abs(b.top-at.top)*2+Math.abs(b.left-at.left)};
  if(at&&all.length)point(all.reduce((a,b)=>d(b)<d(a)?b:a));else begin();
 }
 function leave(){point(null);panel='';trail=[];at=null}
 function back(){
  if(list){aim.selectedIndex=list.index;aim.classList.remove('picking');list=null;return}
  if(document.activeElement?.matches('input'))return document.activeElement.blur();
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
  const all=targets().filter(e=>e!==aim),i=nearest(box(aim),all.map(box),to);
  if(i>=0)point(all[i]);
 }
 return {
  get aim(){return aim},
  /** Hides the mark while the player uses something else. */
  hide(){if(list){aim.selectedIndex=list.index;list=null}point(null)},
  /** One frame with the panel `name` open, or none. */
  step(now,name,pad,pressed){
   const dt=Math.min(.1,Math.max(0,(now-last)/1000));last=now;
   if(!name)return void(panel&&leave());
   if(name!==panel){
    const from=panel;point(null);
    const known=trail.indexOf(name);
    if(known>=0)trail.length=known;else if(['menu','settings','career','map'].includes(from))trail.push(from);
    panel=name;at=null;way=pad.way;again=now+400;
   }
   if(!pad.active)return;
   if(!aim&&!at)begin();else keep();
   const to=pad.way;
   if(to!==way){way=to;again=now+400;if(to)move(to)}
   else if(to&&now>=again){again=now+(list?90:130);move(to)}
   if(pad.scroll){
    const scroller=panel==='updates'?document.getElementById('updateList'):card();
    scroller.scrollTop+=pad.scroll*dt*1100;
   }
   if(panel==='map'&&pressed.has('rb'))host.zoom(true);
   if(panel==='map'&&pressed.has('lb'))host.zoom(false);
   if(pressed.has('a'))choose();
   else if(pressed.has('b'))back();
  }
 };
}
