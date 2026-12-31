// The colours a player has mixed and kept, one list for the car and for its stickers. They come first in the row of ready colours
// and push the last ready ones out of it, so the row never grows. Taking one away brings a ready one back.
export const OWN=12;
export const cleanColours=list=>Array.isArray(list)?[...new Set(list.filter(c=>typeof c==='string').map(c=>c.toLowerCase()))].filter(c=>/^#[0-9a-f]{6}$/.test(c)).slice(0,OWN):[];
/** The row: `own` colours first, then as many of `ready` ({color,name}) as still fit. */
export function row(own,ready){
 const mine=own.map(color=>ready.find(p=>p.color===color)||{color,name:'Mana krāsa '+color.toUpperCase()});
 return mine.concat(ready.filter(p=>!mine.includes(p))).slice(0,Math.max(ready.length,mine.length));
}
/** The button under the wheel that keeps the colour in hand or throws it out again. `colours`: {list,keep(color),drop(color)}, `changed` after either. */
export function keeper(colours,changed){
 let color=null;const b=document.createElement('button');b.className='keepColour';
 function set(now){
  color=now?.toLowerCase()||null;
  const own=colours.list.includes(color),full=!own&&colours.list.length>=OWN;
  b.disabled=!color||full;b.textContent=!color?'Sajauc krāsu, un varēsi to saglabāt':own?'Izdzēst '+color.toUpperCase()+' no manām':full?'Vietas nav, vispirms kādu izdzēs':'Saglabāt krāsu '+color.toUpperCase();
 }
 b.onclick=()=>{if(colours.list.includes(color))colours.drop(color);else colours.keep(color);set(color);changed()};
 return {element:b,set};
}
