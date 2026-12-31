// The order at the end of a race: who, his best lap where the race has laps, and his time or what became of him.
/** `rows`: [{me,name,time,lap}], `time` ready as words, `lap` seconds or nothing. `clock(seconds)` writes a time. */
export function resultsOrder(list,rows,clock){
 const best=Math.min(...rows.map(o=>o.lap||Infinity)),laps=best<Infinity;
 const line=(className,texts)=>{const li=document.createElement('li');li.className=className;li.append(...texts.map(text=>{const el=document.createElement('span');el.textContent=text;return el}));return li};
 list.replaceChildren(...laps?[line('laps names',['','Labākais aplis','Kopā'])]:[],
  ...rows.map((o,i)=>line([o.me&&'me',laps&&'laps',laps&&o.lap===best&&'quick'].filter(Boolean).join(' '),[(i+1)+'. '+o.name,...laps?[o.lap?clock(o.lap):'–']:[],o.time])));
}
