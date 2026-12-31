// The marks the server puts by a name after it has checked the account (`badged` in server/server.mjs). They give no rights.
// DEV travels as `true`, as it did before there were others: a page of an older version then simply leaves out the marks it does not know.
const DEV={text:'DEV',owner:'developer',chip:'devBadge',over:'#ffd350',fill:'#ffcf50',ink:'#241600',name:'#ffdc68',wide:33};
const CM={text:'CM',owner:'manager',chip:'cmBadge',over:'#5fe08a',fill:'#4fd67c',ink:'#04240f',name:'#8df0ad',wide:27};
/** How a mark looks, or null for anything else. `over`: its colour on the plate over a car; `fill`, `ink`, `name`, `wide`: on the map. */
export const badgeLook=badge=>badge===true?DEV:badge==='cm'?CM:null;
/** Render the same server-verified mark in chat, in the room, on the live list and on the boards. */
export function playerName(name,badge){
 const b=document.createElement('b'),look=badgeLook(badge);
 if(look){
  const chip=document.createElement('span');chip.textContent=look.text;chip.className=look.chip;
  b.className=look.owner;b.append(chip,' ');
 }
 b.append(name);return b;
}
