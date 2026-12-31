// The best of all players on every course of the career: one line each, with the car, its power and the day. The server keeps them, see COURSES in
// server/server.mjs, and a new course needs an entry there. The player's own best results also stay in his saved game (`laiki`), so that one
// driven without a connection still gets there later. Līgo alone and with others has its own board, leaders.js.
import {signSVG,kinds} from './race-kinds.js';
export const SHOWN=10,KEPT=100,SEND=36; // lines of a board, how many the server keeps (`kept` in TRACKS there), and results in one letter: the server reads no long ones
const KEY='laiki',MOST=400;
/** The board of the best laps on a course of laps. There less is always better. */
export const lapOf=c=>({...c,id:c.id+'.aplis',lap:true});
export const keyOf=(id,snow)=>id+(snow?'.ziema':'');
/** A day as one number, 20261231, by the player's own calendar. */
export const dayOf=(d=new Date)=>d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate();
export const dayText=n=>n?String(n%100).padStart(2,'0')+'.'+String(Math.floor(n/100)%100).padStart(2,'0')+'.'+Math.floor(n/10000):'–';
const sound=o=>Array.isArray(o)&&Number.isFinite(o[0])&&o[0]>0&&typeof o[1]==='string'&&(o[2]===null||Number.isInteger(o[2]))&&Number.isInteger(o[3])&&Number.isInteger(o[4])&&(o[5]===null||Number.isFinite(o[5]));
/** The stored text as {key: [result, car, power, day, length, other, 1 when the server has it]}, `other` as in add(). What is damaged is left out. */
export function parse(text){
 let all;try{all=JSON.parse(text)}catch{}
 return Object.fromEntries(Object.entries(all&&typeof all==='object'&&!Array.isArray(all)?all:{}).filter(([k,v])=>/^[\w.-]{1,60}$/.test(k)&&sound(v)).slice(0,MOST));
}
const online=()=>/^https?:$/.test(location.protocol);
async function post(body){
 if(!online())return null;
 const stop=new AbortController(),timer=setTimeout(()=>stop.abort(),4000);
 try{const r=await fetch('/api/trases',{method:'POST',cache:'no-store',signal:stop.signal,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}),got=r.ok?await r.json():null;return got?.top?got:null}
 catch{return null}finally{clearTimeout(timer)}
}
/** `read` and `save` are those of the saved game. A course is {id, length, points}: with `points` more is better, and when its length has changed it is another course and begins anew. */
export function trackLeaders({read,save,today=dayOf,ask=post}){
 const all=()=>parse(read(KEY)),same=(o,c)=>o&&o[4]===Math.round(c.length)?o:null;
 return {
  /** His own best result there, or nothing. */
  own:(course,snow)=>same(all()[keyOf(course.id,snow)],course)?.[0]||0,
  /** Keeps a result if it is his best one there. `other`: on a course of laps the best lap of the same run, on the board of the laps the time of all of them. */
  add(course,snow,result,car,power,other=null){
   if(!(result>0)||!Number.isFinite(result))return false;
   const from=all(),key=keyOf(course.id,snow),old=same(from[key],course),value=Math.round(result*100)/100;
   if(old&&(course.points?value<=old[0]:value>=old[0]))return false;
   from[key]=[value,car,power>0?Math.round(power):null,today(),Math.round(course.length),other>0?Math.round(other*100)/100:null];save(KEY,JSON.stringify(from));return true;
  },
  /** Sends what the server does not have yet and brings one board: {count, place, top: [[name, result, car, power, day, other]], mine}, `mine` his own line when he is below them. Null without an answer. */
  async board(course,snow){
   const id=read('speletajs'),name=read('name'),new_=id&&name?Object.entries(all()).filter(([,o])=>!o[6]).slice(0,SEND):[];
   const got=await ask({course:keyOf(course.id,snow),...id&&name&&{id,name,results:Object.fromEntries(new_.map(([k,o])=>[k,o.slice(0,6)]))}});
   if(got&&new_.length){
    // He may have been quicker while the letter was on its way.
    const now=all();for(const [k,[value]] of new_)if(now[k]?.[0]===value)now[k][6]=1;
    save(KEY,JSON.stringify(now));
   }
   return got;
  },
  get waiting(){return Object.values(all()).some(o=>!o[6])}
 };
}

const el=(tag,text='',name='')=>{const e=document.createElement(tag);e.textContent=text;e.className=name;return e};
/** Draws a board and says in words where he stands. `own`: his best result there, `state`: what is said while there is no board. */
/** `course`: with `laps` both times are shown, and the words over them say by which one the lines are in order; `sort(lap)` asks for the other one. */
export function drawBoard({head,rows,say},board,{course={},sort,write,carName,own=0,state=''}){
 const two=!!course.laps;head.hidden=!two;rows.classList.toggle('two',two);
 if(two&&head.children.length!==2)head.replaceChildren(el('button','Labākais aplis'),el('button','Kopā'));
 if(two)[...head.children].forEach((b,i)=>{const on=!!course.lap===!i;b.setAttribute('aria-pressed',String(on));b.setAttribute('aria-label','Kārtot pēc '+(i?'kopējā laika':'labākā apļa'));b.onclick=()=>on||sort(!i)});
 const cells=(result,other)=>two?[true,false].map(lap=>{const mine=!!course.lap===lap,t=mine?result:other;return el('em',t?write(t):'–',(lap?'lap':'all')+(mine?' by':''))}):[el('em',write(result))];
 rows.replaceChildren(...[...(board?.top||[]).slice(0,SHOWN).map((o,i)=>[i+1,o]),...board?.mine?[[board.place,board.mine]]:[]].map(([place,[name,result,car,power,day,other]])=>{
  const me=place===board.place,li=el('li','',(me?'me':'')+(place>SHOWN?' below':''));
  li.append(el('i',place+'.'),el('b',name+(me?' · tu':'')),...cells(result,other),el('small',[car&&carName(car),power&&power+' ZS',dayText(day)].filter(Boolean).join(' · ')));return li;
 }));
 say.textContent=!online()?'Tabula ir redzama, kad spēle atvērta no servera, nevis no faila datorā.'
  :!board?state||'Serveris neatbild. Tavs rezultāts ir saglabāts un tabulā nonāks vēlāk.'
  :!board.count?'Te vēl neviena nav. Esi pirmais!'
  :!board.place&&own?(board.count>=KEPT?'Tu vēl neesi starp '+KEPT+' labākajiem. Tavs labākais: ':'Tavs rezultāts tabulā vēl nav: ')+write(own)
  :!board.place?'Tevis te vēl nav. Izbrauc līdz finišam!':'';
}

/** The panel with all courses. `courses()`: [{id,kind,name,length,laps,points,winter}], `winter` for one that is only driven on snow. */
export function boardsPanel({$,leaders,courses,winter,carName,write}){
 let kind='',id='',snow=winter,all=[],turn=0,byLap=true;
 const seen=c=>c.laps&&byLap?lapOf(c):c,own=c=>leaders.own(seen(c),!!c.winter||snow);
 async function draw(){
  const here=all.filter(c=>c.kind===kind),c=here.find(c=>c.id===id)||here.find(own)||here[0];if(!c)return;
  id=c.id;const cold=!!c.winter||snow,mine=++turn;
  for(const b of $('timesKinds').children)b.setAttribute('aria-pressed',String(b.dataset.key===kind));
  $('timesCourse').replaceChildren(...here.map(o=>{const x=el('option',o.name+(own(o)?' · tavs labākais '+write(o,own(o)):''));x.value=o.id;x.selected=o===c;return x}));
  for(const b of $('timesSeasons').children){b.setAttribute('aria-pressed',String((b.dataset.key==='ziema')===cold));b.disabled=!!c.winter&&b.dataset.key!=='ziema'}
  const show=(board,state)=>drawBoard({head:$('timesHead'),rows:$('timesRows'),say:$('timesSay')},board,{course:seen(c),sort(lap){byLap=lap;draw()},write:n=>write(c,n),carName,own:own(c),state});
  show(null,'Ielādē…');const board=await leaders.board(seen(c),cold);if(mine===turn)show(board);
 }
 $('timesCourse').onchange=()=>{id=$('timesCourse').value;draw()};
 for(const [key,text] of [['vasara','Vasara'],['ziema','Ziema']]){const b=el('button',text);b.dataset.key=key;b.onclick=()=>{snow=key==='ziema';draw()};$('timesSeasons').append(b)}
 return {
  open(){
   byLap=true;all=courses();const have=Object.keys(kinds).filter(k=>all.some(c=>c.kind===k));if(!have.includes(kind))kind=have.find(k=>all.some(c=>c.kind===k&&own(c)))||have[0];
   $('timesKinds').replaceChildren(...have.map(k=>{const b=el('button');b.innerHTML=signSVG(k);b.append(kinds[k].name);b.dataset.key=k;b.onclick=()=>{kind=k;id='';draw()};return b}));
   draw();
  }
 };
}
