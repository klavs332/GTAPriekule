import {share,people} from './statistics.js';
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
   ['Garākā uzvaru sērija',number(s.solo.best),number(all.best)],['Pamestas',number(s.solo.quit),number(all.quit)]],
  parts:[
   ['Pret spēlētājiem',[['Kopīgās sacīkstes',number(s.group.wins)+' no '+number(s.group.races)],['Dragi divatā',number(s.duel.wins)+' no '+number(s.duel.races)],['Dragu likmēs',(s.stakes>0?'+':s.stakes<0?'−':'')+euro(Math.abs(s.stakes))],['Laiks istabās',span(s.friends)]]],
   ['Uzvaras pēc veida',Object.entries(s.kinds).sort(([,a],[,b])=>b[0]-a[0]).map(([k,[races,wins]])=>[k,number(wins)+' no '+number(races)])],
   ['Braukšana',[['Lielākais ātrums',s.top>=1?number(Math.floor(s.top))+' km/h'+(carName(s.topCar)?' · '+carName(s.topCar):''):'–'],['Tālākais lēciens',s.jumps?number(s.jump,1)+' m':'–'],['Labākais drifts',s.drifts?number(s.drift)+' p.':'–'],['Drifti',number(s.drifts)],['Sadursmes',number(s.crashes)],['Notriekti koki',number(s.trees)],['Izlietā degviela',number(s.fuel,s.fuel<100?1:0)+' l']]],
   ['Karjera',[['Pārspēti bosi',bosses.join(' no ')],['Mežpils korķi',caps.join(' no ')],['Nopelnīts',euro(s.earned)],['Aizmukts policijai',number(s.escaped)+' ×'],['Pieķerts',number(s.caught)+' ×'],['Sodos samaksāts',euro(s.fines)]]],
   ['Visvairāk braukts ar',Object.entries(s.cars).filter(([k,[,m]])=>m>=100&&carName(k)).sort(([,a],[,b])=>b[1]-a[1]).slice(0,5).map(([k,[t,m]])=>[carName(k),km(m)+' · '+span(t)])]
  ].filter(([,rows])=>rows.length)};
}

/** `life` is career(), `facts` gives what sheet() needs besides. Returns what draws the panel. */
export function statisticsPanel({$,life,facts}){
 const make=(tag,text='',name='')=>{const e=document.createElement(tag);e.textContent=text;if(name)e.className=name;return e};
 return ()=>{
  const v=sheet(life.stats.state,facts()),tiles=make('dl','','statTiles'),table=make('table'),parts=make('div','','statParts');
  for(const [title,value] of v.tiles){const box=make('div');box.append(make('dt',title),make('dd',value));tiles.append(box)}
  v.versus.forEach(([title,...cells],i)=>{
   const row=make('tr'),head=make(i?'th':'td',title);if(i)head.scope='row';
   row.append(head,...cells.map(text=>{const e=make(i?'td':'th',text);if(!i)e.scope='col';return e}));table.append(row);
  });
  for(const [title,rows] of v.parts){
   const part=make('section'),list=make('dl');part.append(make('h2',title),list);
   for(const [a,b] of rows){const line=make('div');line.append(make('dt',a),make('dd',b));list.append(line)}
   parts.append(part);
  }
  $('statisticsSince').textContent=v.since;$('statisticsBody').replaceChildren(tiles,table,parts);$('statisticsBody').scrollTop=0;
 };
}
