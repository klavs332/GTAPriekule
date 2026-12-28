import {groups,others,factory,changed,driven,drives,differences,aidParams,groundParams,surfaces,groundOf,lay,measure,results,wishes,granted,work,roadSpecs} from './fizika-dati.js';
// The panel in which one account changes the physics while it drives (F6). The server says whose account that is, for everybody
// else none of this is ever built. The changes reach only the player's own car, only in free driving: see drive() below.
const css=`#fizika{position:absolute;z-index:3;top:calc(var(--pad) + 62px);right:var(--pad);bottom:var(--pad);width:min(372px,calc(100vw - 24px));display:flex;flex-direction:column;background:#1a1716f2;border-radius:4px;box-shadow:inset 0 0 0 1px #ffffff18;pointer-events:auto;font-size:14px;line-height:1.35}
#fizika header{padding:10px 12px;display:grid;gap:8px;border-bottom:1px solid #ffffff1c}#fizika .line{display:flex;gap:6px;align-items:center}#fizika h2{font:600 19px/1.1 Bahnschrift,"Segoe UI",sans-serif;margin:0;flex:1}
#fizika button{min-height:34px;padding:4px 10px;font-size:14px;line-height:1.2}#fizika button.on,#fizika .main{background:var(--red)}#fizika .line>button{flex:1}#fizika .line>button.x{flex:none;width:36px;padding:0}#fizika button:disabled{opacity:.4;cursor:default}
#fizika .scroll{overflow-y:auto;flex:1;padding:0 12px 14px;touch-action:pan-y;overscroll-behavior:contain;scrollbar-width:thin}
#fizika summary{cursor:pointer;padding:11px 0;font-weight:600;font-size:15px;border-top:1px solid #ffffff1c}#fizika details:first-child>summary{border:0}
#fizika .row{padding:7px 0}#fizika .row div{display:flex;align-items:center;gap:6px}#fizika .row span{flex:1}#fizika .row b{min-width:52px;text-align:right;font-variant-numeric:tabular-nums}#fizika .row.new b{color:var(--gold)}#fizika .row button{width:30px;min-height:30px;padding:0}
#fizika small{display:block;color:#c9c4c1;font-size:12.5px}#fizika input[type=range]{width:100%;height:26px;margin:0;accent-color:var(--gold);touch-action:pan-y}
#fizika .wishes{display:grid;grid-template-columns:1fr 1fr;gap:6px}#fizika canvas{width:104px;height:104px;flex:none}#fizika .now{display:flex;gap:12px;align-items:center}#fizika .now p{margin:0;flex:1}
#fizika table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}#fizika td,#fizika th{padding:4px 0 4px 8px;text-align:right;font-weight:400}#fizika :is(td,th):first-child{text-align:left;padding-left:0}#fizika td:last-child{font-weight:600}
#fizika textarea{width:100%;height:110px;margin-top:8px;font:12px/1.4 ui-monospace,monospace;color:inherit;background:#0006;border:1px solid #ffffff2a;border-radius:4px;user-select:text;-webkit-user-select:text}
#fizikaOpen{position:absolute;right:var(--pad);top:50%;padding:9px 12px;background:var(--glass);font-size:14px}`;
const put=(to,tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;to.append(e);return e};
const comma=(v,digits)=>Number.isFinite(v)?v.toFixed(digits).replace('.',','):'—';

/** Which of the tested surfaces the car stands on. */
export function groundUnder(type,snow){const table=snow?'snowy':'dry';return Object.keys(surfaces).find(id=>surfaces[id].table===table&&surfaces[id].row===type)||(snow?'sniegs':'asfalts')}
/** The text for whoever writes the figures into the game. */
export function report(state,kind,name){
 const out=['Fizikas iestatījumi no paneļa spēlē (F6). Ieliec tos spēlē.'];
 const spec=roadSpecs[kind],list=differences(spec,changed(spec,state.cars[kind]||{}));
 if(list.length){out.push('','Auto: '+name+' (specs.'+kind+'), tikai šim auto, rūpnīcas skaitļi:');for(const [path,a,b] of list)out.push('- '+path+': '+JSON.stringify(a)+' -> '+JSON.stringify(b))}
 const land=Object.entries(state.grounds).flatMap(([id,e])=>Object.entries(e).map(([k,v])=>'- '+surfaces[id].name+' ('+surfaces[id].table+'['+surfaces[id].row+'].'+k+'): '+groundOf(id)[k]+' -> '+v));
 if(land.length)out.push('','Segumi src/dynamics.js, visām mašīnām:',...land);
 const help=aidParams.filter(([id])=>id in state.aids).map(([id,p])=>'- '+id+': '+p.value+' -> '+state.aids[id]);
 if(help.length)out.push('','Palīgi src/dynamics.js, visām mašīnām:',...help);
 return out.length>1?out.join('\n'):'';
}
const clean=o=>o&&typeof o==='object'&&!Array.isArray(o)?o:{};
/** What has been stored, or an empty state. */
export function restored(text){let o={};try{o=clean(JSON.parse(text))}catch{}return {on:o.on!==false,cars:clean(o.cars),grounds:clean(o.grounds),aids:clean(o.aids)}}

/**
 * `free` tells whether he drives freely, `ground` what is under the wheels, `name` what the car is called, `wheel` whether he steers with a real wheel.
 */
export function physics({car,free,ground,snow,name,wheel,read,save,notify,hud}){
 let allowed=false,box=null,button=null,state=null,undo=[],rows=[],kind='',late=0,peak=0,drawn=0,made=null,dial=null,told=null,tried=null;
 const store=()=>{clearTimeout(late);late=setTimeout(()=>save('fizika',JSON.stringify(state)),400)};
 const mine=()=>state.cars[car.kind]||{};
 const edited=()=>Object.keys(mine()).length||Object.keys(state.grounds).length||Object.keys(state.aids).length;
 const spec=()=>{
  const own=car.spec||roadSpecs[car.kind],values=mine();
  if(made?.own!==own||made.values!==values)made={own,values,spec:changed(own,values)};
  return made.spec;
 };
 const running=()=>allowed&&state.on&&edited()&&free();
 const change=fn=>{undo.push(JSON.stringify([state.cars,state.grounds,state.aids]));if(undo.length>60)undo.shift();fn();store();refresh()};
 const setCar=values=>{state.cars={...state.cars,[car.kind]:values};if(!Object.keys(values).length)delete state.cars[car.kind]};
 const put1=(o,k,v,usual)=>{const n={...o};if(v===usual)delete n[k];else n[k]=v;return n};
 // One slider. `now` and `set` read and write its figure, `usual` is what the game has.
 function row(to,p,usual,now,set){
  const e=put(to,'div',null,'row'),line=put(e,'div'),title=put(line,'span',p.name),value=put(line,'b'),less=put(line,'button','−'),more=put(line,'button','+'),input=put(e,'input');
  if(p.text)put(e,'small',p.text);
  const step=p.rel?.01:p.step,show=v=>p.rel?Math.round(v*100)+' %':comma(v,p.digits),fit=v=>+Math.min(p.hi,Math.max(p.lo,v)).toFixed(6);
  Object.assign(input,{type:'range',min:p.lo,max:Math.max(p.hi,usual),step,tabIndex:-1});input.setAttribute('aria-label',p.name);
  title.title=value.title='Uzspied divreiz, lai atgrieztu kā spēlē';title.ondblclick=value.ondblclick=()=>change(()=>set(usual));
  let held=false; // one drag is one step back
  input.oninput=()=>{const v=Math.abs(input.valueAsNumber-usual)<step*.6?usual:input.valueAsNumber;if(held){set(v);store();draw()}else{held=true;change(()=>set(v))}};
  input.onchange=()=>{held=false;input.blur()};
  less.setAttribute('aria-label',p.name+': mazāk');more.setAttribute('aria-label',p.name+': vairāk');
  const by=way=>()=>change(()=>{const v=fit(now()+way*step*(p.rel?5:1));set(Math.abs(v-usual)<step*.5?usual:v)});less.onclick=by(-1);more.onclick=by(1);
  const draw=()=>{const v=now();if(!held)input.value=v;value.textContent=show(v);e.classList.toggle('new',v!==usual)};
  rows.push(draw);draw();
 }
 const part=(to,title,fill,open=false)=>{const d=put(to,'details');put(d,'summary',title);if(open){d.open=true;fill(d)}else d.addEventListener('toggle',()=>{if(d.open&&d.childElementCount===1)fill(d)});return d};
 function refresh(){for(const f of rows)f();if(tried)tried.textContent=''}
 function build(){
  box?.remove();rows=[];kind=car.kind;box=put(hud,'section');box.id='fizika';box.setAttribute('aria-label','Fizika');
  const own=car.spec||roadSpecs[kind],head=put(box,'header'),top=put(head,'div',null,'line');
  put(top,'h2',name(kind));const shut=put(top,'button','×','x');shut.setAttribute('aria-label','Aizvērt');shut.onclick=()=>toggle(false);
  const which=put(head,'div',null,'line'),old=put(which,'button','Kā spēlē'),mineButton=put(which,'button','Mana fizika');
  old.onclick=()=>{state.on=false;store();refresh()};mineButton.onclick=()=>{state.on=true;store();refresh()};
  rows.push(()=>{old.classList.toggle('on',!state.on);mineButton.classList.toggle('on',state.on)});
  const steps=put(head,'div',null,'line'),back=put(steps,'button','Soli atpakaļ'),reset=put(steps,'button','Šis auto kā spēlē'),all=put(steps,'button','Viss kā spēlē');
  back.onclick=()=>{const was=undo.pop();if(!was)return;[state.cars,state.grounds,state.aids]=JSON.parse(was);store();refresh()};
  reset.onclick=()=>change(()=>setCar({}));all.onclick=()=>change(()=>Object.assign(state,{cars:{},grounds:{},aids:{}}));
  rows.push(()=>{back.disabled=!undo.length;reset.disabled=!Object.keys(mine()).length;all.disabled=!edited()&&!Object.keys(state.cars).length});
  const body=put(box,'div',null,'scroll');
  const live=put(body,'div',null,'now row');dial=put(live,'canvas');dial.width=dial.height=208;told=put(live,'p');peak=0;
  const setOne=(id,usual)=>v=>setCar(put1(mine(),id,v,usual));
  part(body,'Kas nepatīk?',d=>{
   const grid=put(d,'div',null,'wishes');for(const [text,wish] of wishes)put(grid,'button',text).onclick=()=>change(()=>setCar(granted(own,mine(),wish)));
   put(d,'small','Katrs spiediens mazliet pielabo. Spied vairākas reizes, līdz patīk.');
  });
  groups.forEach(([title,list],i)=>part(body,title,d=>{for(const id in list){const usual=factory(own,id);row(d,list[id],usual,()=>mine()[id]??usual,setOne(id,usual))}},i<1));
  part(body,'Piedziņa',d=>{
   const line=put(d,'div',null,'line'),usual=driven(own),buttons=Object.entries(drives).map(([id,text])=>{const b=put(line,'button',text);b.onclick=()=>change(()=>setOne('drive',usual)(id));return [id,b]});
   rows.push(()=>{for(const [id,b] of buttons)b.classList.toggle('on',(mine().drive??usual)===id)});refresh();
  });
  part(body,'Segumi (visām mašīnām)',d=>{for(const id in surfaces)part(d,surfaces[id].name,q=>{for(const k in groundParams){const usual=groundOf(id)[k];
   row(q,groundParams[k],usual,()=>state.grounds[id]?.[k]??usual,v=>{const g={...state.grounds,[id]:put1(state.grounds[id],k,v,usual)};if(!Object.keys(g[id]).length)delete g[id];state.grounds=g})}})});
  part(body,'Vēl par šo auto',d=>{for(const [title,list] of others(own))part(d,title,q=>{for(const [id,p] of list)row(q,{...p,text:''},p.value,()=>mine()[id]??p.value,setOne(id,p.value))})});
  part(body,'Braukšanas palīgi (visām mašīnām)',d=>{for(const [id,p] of aidParams)row(d,{...p,text:''},p.value,()=>state.aids[id]??p.value,v=>{state.aids=put1(state.aids,id,v,p.value)})});
  part(body,'Mērījumi',d=>{
   const go=put(d,'button','Izmērīt: kā spēlē un mana','main');put(d,'small','Dators ar abām fizikām izbrauc vienus un tos pašus testus uz tā seguma, uz kura tagad stāvi.');tried=put(d,'div');
   go.onclick=()=>{
    const own=car.spec||roadSpecs[car.kind],where=groundUnder(ground(),snow),hands=wheel(),was=measure(own,where,hands),undone=lay(state.grounds,state.aids);let is;
    try{is=measure(changed(own,mine()),where,hands)}finally{undone()}
    tried.textContent='';const t=put(tried,'table'),h=put(t,'tr');for(const s of [surfaces[where].name+(hands?', stūre':''),'spēlē','mana'])put(h,'th',s);
    const say=(id,v)=>id==='balance'?v<-.15?'priekša':v>.15?'aizmugure':'abas reizē':comma(v,results[id].digits)+(Number.isFinite(v)?' '+results[id].unit:'');
    for(const id in results){const r=put(t,'tr');put(r,'td',results[id].name);put(r,'td',say(id,was[id]));put(r,'td',say(id,is[id]))}
   };
  });
  part(body,'Nokopēt iestatījumus',d=>{
   put(d,'small','Kad patīk, nokopē un ielīmē sarunā ar savu AI. Tad to var ielikt spēlē visiem.');
   const copy=put(d,'button','Kopēt','main'),text=put(d,'textarea');text.readOnly=true;text.setAttribute('aria-label','Iestatījumi');
   const fill=()=>{text.value=report(state,car.kind,name(car.kind))||'Vēl nekas nav mainīts.'};rows.push(fill);fill();
   copy.onclick=()=>{fill();const done=()=>notify('Fizikas iestatījumi nokopēti');(navigator.clipboard?.writeText(text.value)??Promise.reject()).then(done,()=>{text.select();document.execCommand?.('copy')?done():notify('Iezīmē tekstu un spied Ctrl+C')})};
  });
  // A click must not leave the space bar and the arrows with the button.
  box.addEventListener('click',e=>e.target.closest('button,summary')?.blur());
  refresh();
 }
 function toggle(open=!box){
  if(!allowed)return;
  if(open)build();else{box?.remove();box=dial=told=tried=null;rows=[]}
  button.hidden=!!open;
 }
 return {
  /** The account may do it: from now on the button is there. */
  allow(){
   if(allowed)return;allowed=true;state=restored(read('fizika'));
   const style=document.createElement('style');style.textContent=css;document.head.append(style);
   button=put(hud,'button','Fizika · F6');button.id='fizikaOpen';button.onclick=()=>{button.blur();toggle(true)};
  },
  key(code){if(code!=='F6'||!allowed)return false;toggle();return true},
  /** The changed physics is at work now: no records and no money for slides. */
  get on(){return !!running()},
  /** One step of the player's car. Whatever else looks at the car or the ground before or after it sees the game's own figures. */
  drive(step){
   if(!running())return step();
   const own=car.spec,undone=lay(state.grounds,state.aids);car.spec=spec();
   try{return step()}finally{car.spec=own;undone()}
  },
  /** Once a frame. */
  paint(now){
   if(!box)return;if(car.kind!==kind)build();if(now-drawn<50)return;drawn=now;
   const p=car.phys,x=(p?.ay||0)/9.81,y=(p?.ax||0)/9.81,g=Math.hypot(x,y),c=dial.getContext('2d');peak=Math.max(peak*.995,g);
   const most=Math.max(1.5,Math.ceil(peak*2)/2),at=v=>104+Math.max(-1,Math.min(1,v/most))*92;
   c.clearRect(0,0,208,208);c.lineWidth=2;c.strokeStyle='#ffffff40';for(const r of [.5,1]){c.beginPath();c.arc(104,104,92*r,0,7);c.stroke()}
   c.beginPath();c.moveTo(12,104);c.lineTo(196,104);c.moveTo(104,12);c.lineTo(104,196);c.stroke();c.fillStyle='#ff7a45';c.beginPath();c.arc(at(x),at(-y),11,0,7);c.fill();
   const undone=running()?lay(state.grounds,state.aids):null,[front,rear]=work(car,running()?spec():car.spec||roadSpecs[car.kind],groundUnder(ground(),snow));undone?.();
   const text=`${Math.round(Math.abs(car.speed)*3.6)} km/h\n${comma(g,2)} g (lielākais ${comma(peak,2)})\nLeņķis ${Math.round(Math.abs(car.slip||0)*57.3)}°\nPriekša ${Math.round(front*100)} %${front>1?', slīd':''}\nAizmugure ${Math.round(rear*100)} %${rear>1?', slīd':''}${edited()&&state.on&&!free()?'\nTe brauc ar spēles fiziku':''}`;
   if(told.textContent!==text){told.textContent=text;told.style.whiteSpace='pre-line'}
  }
 };
}
