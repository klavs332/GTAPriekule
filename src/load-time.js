// How long the loading took and which part of it, for the settings: every computer is slow at something else.
const s=ms=>Math.round(ms/1000)+' s';
/** How long the page has been out of sight since the call: a browser gives a hidden tab one step a second. */
export function hiddenTime(page=document,clock=()=>performance.now()){
 let since=page.hidden?clock():null,sum=0;
 page.addEventListener('visibilitychange',()=>{if(page.hidden)since??=clock();else if(since!==null){sum+=clock()-since;since=null}});
 return {time:()=>sum+(since===null?0:clock()-since)};
}
/** All in milliseconds. `ready` of `all` shaders were finished when the game went on, `before`: what the start page took, `unseen` of it out of sight. */
export function loadSays(total,{town,shaders,first,ready,all,hidden,before=0,unseen=0}){
 const rest=Math.max(0,total-town-shaders-first);
 return `. Ielāde ${s(total)}: pilsēta ${s(town)}, šeideri ${s(shaders)} (${ready} no ${all}), pirmā zīmēšana ${s(first)}, pārējais ${s(rest)}`+(before?`. Sākuma lapā ${s(before)}`+(unseen>=1000?`, no tām cilne nebija redzama ${s(unseen)}`:''):'')+(hidden>=1000?`. Cilne nebija redzama ${s(hidden)}`:'');
}
