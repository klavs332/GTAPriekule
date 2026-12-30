// The box on the start page and in the pause menu: who else drives now, and the way to play together (“Spēlēt kopā”).
// The start page comes before the game, so nothing here may import the town, the cars or three.js.
const SHOWN=3;
/**
 * What the box says. `who` are the rows of the server, [name, car, 1 if it is this page, mark], and `n` counts everyone.
 * `n` is 0 or undefined while the server has not answered: a page that plays always counts itself.
 */
export function whoDrives(n,who,playing=false){
 const others=(who||[]).filter(p=>!p[2]),count=Math.max(0,(n||0)-(playing?1:0)),rows=others.slice(0,SHOWN);
 const unknown=n===undefined||playing&&!n;
 return {title:unknown?'Brauc kopā ar citiem':count?(playing?'Vēl brauc ':'Tagad brauc ')+count:'Pagaidām neviena cita',live:!unknown&&count>0,
  rows:count?rows:[],say:unknown||!count?'Izveido istabu un aicini draugus.':count>rows.length&&rows.length?'un vēl '+(count-rows.length):''};
}
export const whoBox=(id,button)=>`<div class="whoDrives" id="${id}"><h2></h2><ul></ul><p></p>${button}</div>`;
/** Only the words change, so a button that is being pressed stays where it is. */
export function fillWho(box,{title,live,rows,say},carName){
 if(!box)return;
 const now=JSON.stringify([title,rows,say]);if(box.shown===now)return;box.shown=now;
 const [head,list,text]=box.children;
 head.textContent=title;box.classList.toggle('someone',live);
 list.hidden=!rows.length;text.hidden=!say;text.textContent=say;
 list.replaceChildren(...rows.map(([name,kind])=>{const li=document.createElement('li'),b=document.createElement('b'),car=document.createElement('span');b.textContent=name;car.textContent=carName(kind)||'';li.append(b,car);return li}));
}
