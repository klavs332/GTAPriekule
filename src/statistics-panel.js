import {share,people,statistics} from './statistics.js';
// The panel "Statistika". What is counted is in statistics.js.
const number=(n,digits=0)=>n.toLocaleString('lv',{maximumFractionDigits:digits,minimumFractionDigits:digits});
const km=m=>number(m/1000,m<1e5?1:0)+' km',euro=n=>number(n)+' €',percent=b=>share(b)===null?'–':share(b)+' %';
/** Seconds as "12 h 05 min". */
export const span=t=>{const m=Math.floor(t/60),h=Math.floor(m/60);return h?number(h)+' h '+String(m%60).padStart(2,'0')+' min':m+' min'};
const day=text=>text.split('-').reverse().join('.')+'.';

/** Everything that is shown, as text. `o`: {bosses:[beaten,of],caps:[found,of],carName}. */
export function sheet(s,{bosses,caps,carName}){
 const all=people(s),both={races:s.solo.races+all.races,wins:s.solo.wins+all.wins};
 return {
  since:'Skaitīts kopš '+day(s.since),
  tiles:[['Pie stūres',span(s.time)],['Nobraukts',km(s.metres)],['Sacīkstes',number(both.races)],['Uzvaru daļa',percent(both)]],
  versus:[['','Pret datoru','Pret spēlētājiem'],...[['Sacīkstes','races'],['Uzvaras','wins']].map(([t,k])=>[t,number(s.solo[k]),number(all[k])]),['Uzvaru daļa',percent(s.solo),percent(all)],
   ['Garākā sērija',number(s.solo.best),number(all.best)],['Pamestas',number(s.solo.quit),number(all.quit)]],
  parts:[
   ['Pret spēlētājiem',[['Kopīgās sacīkstes',number(s.group.wins)+' no '+number(s.group.races)],['Dragi divatā',number(s.duel.wins)+' no '+number(s.duel.races)],['Dragu likmēs',(s.stakes>0?'+':s.stakes<0?'−':'')+euro(Math.abs(s.stakes))],['Laiks istabās',span(s.friends)]]],
   ['Uzvaras pēc veida',Object.entries(s.kinds).sort(([,a],[,b])=>b[0]-a[0]).map(([k,[races,wins]])=>[k,number(wins)+' no '+number(races)])],
   ['Braukšana',[['Lielākais ātrums',s.top>=1?number(Math.floor(s.top))+' km/h'+(carName(s.topCar)?' · '+carName(s.topCar):''):'–'],['Tālākais lēciens',s.jumps?number(s.jump,1)+' m':'–'],['Labākais drifts',s.drifts?number(s.drift)+' p.':'–'],['Drifti',number(s.drifts)],['Sadursmes',number(s.crashes)],['Notriekti koki',number(s.trees)],['Izlietā degviela',number(s.fuel,s.fuel<100?1:0)+' l']]],
   ['Karjera',[['Pārspēti bosi',bosses.join(' no ')],['Mežpils korķi',caps.join(' no ')],['Nopelnīts',euro(s.earned)],['Aizmukts policijai',number(s.escaped)+' ×'],['Pieķerts',number(s.caught)+' ×'],['Sodos samaksāts',euro(s.fines)]]],
   ['Visvairāk braukts ar',Object.entries(s.cars).filter(([k,[,m]])=>m>=100&&carName(k)).sort(([,a],[,b])=>b[1]-a[1]).slice(0,5).map(([k,[t,m]])=>[carName(k),km(m)+' · '+span(t)])]
  ].filter(([,rows])=>rows.length)};
}

/** One line of the list for each saved game of the players the server has told of, the latest first. What they hold comes from other people: it is cleaned like a stored one. */
export const rows=players=>players.flatMap(({name,at,games})=>games.map(({slot,beaten,caps,stats})=>{
 const s=statistics(stats).state,all=people(s),both={races:s.solo.races+all.races,wins:s.solo.wins+all.wins};
 return {title:name+(games.length>1||slot>1?' · '+slot+'. spēle':''),seen:new Date(at).toLocaleDateString('lv',{day:'2-digit',month:'2-digit',year:'numeric'}),line:span(s.time)+' · '+km(s.metres)+' · sacīkstes '+number(both.races)+' · uzvaras '+percent(both).replace(' ','\u00a0'),s,beaten,caps};
}));

/**
 * `life` is career(), `facts` gives what sheet() needs besides, `signed` whether there is an account, and `players(q)` is that of account.js:
 * only DEV and CM get an answer, and only then is there a list of the others. Returns what opens the panel.
 */
export function statisticsPanel({$,life,facts,players,signed}){
 const make=(tag,text='',name='')=>{const e=document.createElement(tag);e.textContent=text;if(name)e.className=name;return e};
 let turn=0,timer=0; // an answer to an older question comes too late
 const body=(...kids)=>{$('statisticsBody').replaceChildren(...kids);$('statisticsBody').scrollTop=0};
 const head=(title,over)=>{$('statisticsTitle').textContent=title;$('statisticsSince').textContent=over};
 const tab=mine=>{$('statisticsMine').setAttribute('aria-pressed',String(mine));$('statisticsAll').setAttribute('aria-pressed',String(!mine));$('statisticsFind').hidden=mine};
 function show(v){
  const tiles=make('dl','','statTiles'),table=make('table'),parts=make('div','','statParts');
  for(const [title,value] of v.tiles){const box=make('div');box.append(make('dt',title),make('dd',value));tiles.append(box)}
  v.versus.forEach(([title,...cells],i)=>{
   const row=make('tr'),first=make(i?'th':'td',title);if(i)first.scope='row';
   row.append(first,...cells.map(text=>{const e=make(i?'td':'th',text);if(!i)e.scope='col';return e}));table.append(row);
  });
  for(const [title,rows] of v.parts){
   const part=make('section'),list=make('dl');part.append(make('h2',title),list);
   for(const [a,b] of rows){const line=make('div');line.append(make('dt',a),make('dd',b));list.append(line)}
   parts.append(part);
  }
  return [tiles,table,parts];
 }
 function mine(){
  turn++;clearTimeout(timer);const v=sheet(life.stats.state,facts());head('Statistika',v.since);tab(true);
  body(...show(v),make('p',signed()?'To redzi tu un spēles komanda (DEV un CM).':'To redzi tikai tu: bez konta statistika paliek šajā pārlūkā.','statNote'));
 }
 function other(p){
  const {bosses,caps,carName}=facts(),v=sheet(p.s,{bosses:[p.beaten,bosses[1]],caps:[p.caps,caps[1]],carName});
  head(p.title,v.since);$('statisticsFind').hidden=true;body(...show(v));
 }
 async function list(){
  const now=++turn;head('Spēlētāji','Spēles komandai');tab(false);body(make('p','Ielādē…'));
  const got=await players($('statisticsFind').value);if(now!==turn)return;
  if(!got)return body(make('p','Serveris neatbild. Pamēģini vēlreiz.'));
  const lines=rows(got.players);
  $('statisticsSince').textContent='Ar kontu un statistiku: '+number(got.all);
  body(...lines.map(p=>{const b=make('button','','statPlayer');b.append(make('b',p.title),make('small',p.seen),make('span',p.line));b.onclick=()=>other(p);return b}),
   ...!lines.length?[make('p',got.all?'Neviena ar tādu vārdu nav.':'Te vēl neviena nav.')]:got.found>got.players.length?[make('p','Rāda pēdējos '+got.players.length+' no '+number(got.found)+'. Pārējos meklē pēc vārda.')]:[]);
 }
 $('statisticsMine').onclick=mine;$('statisticsAll').onclick=()=>list();
 $('statisticsFind').oninput=()=>{clearTimeout(timer);timer=setTimeout(list,350)};
 return async()=>{
  $('statisticsTabs').hidden=true;$('statisticsFind').value='';mine();
  $('statisticsTabs').hidden=!await players();
 };
}
