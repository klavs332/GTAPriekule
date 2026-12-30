// The loading screen in the middle of the game: over a far jump, whose first pictures take the graphics card a moment, and over a
// scene that is still being built. It is the first loading screen again (#load), with a moving bar, as nobody knows how long it takes.
//   cover.jump(title,where,most,what)   until the pictures come quickly again; the game stands still meanwhile, `most` ms at the longest
//   cover.wait(title,ready)   until ready() says so or hide() is called; `over` also lies above an open panel
// `what` is the word the counter of long frames has for it, see hitch-count.js.
const LEAST=450,MOST=2500,QUICK=70,CALM=3; // ms: shown at least and at most, a quick frame, and how many of them in a row
/** `near()` tells whether what he will see there has come back to memory. */
export function cover($,near=()=>true){
 let now=null;
 const show=job=>{
  now={since:null,last:0,quick:0,drawn:false,...job};
  $('status').textContent=job.title;$('loadWhere').textContent=job.where||'';
  const load=$('load');load.classList.add('again');load.hidden=false;
 };
 const me={
  get on(){return !!now},
  /** What it hides, '' without one. */
  get what(){return now?.what||''},
  /** Nothing of the town can be seen: a scene is being built, and no open panel has taken the place of this screen. */
  get blind(){return !!now&&!now.jump&&!$('load').hidden},
  /** The car has been put somewhere far away: nothing moves until that place is in the picture. */
  get still(){return !!now?.jump},
  /** The first frame of a jump is not drawn, so that this screen is there before the slow one. True once. */
  first(){if(!now?.jump||now.drawn)return false;return now.drawn=true},
  jump(title,where,most=MOST,what='pārcelšanās'){show({title,where,most,what,jump:true})},
  wait(title,ready,over=false){show({title,ready,over,what:'aina'})},
  /** From now on `ready` decides, and an open panel comes first again. */
  until(ready){if(now)Object.assign(now,{ready,over:false})},
  hide(){if(!now)return;now=null;$('load').hidden=true;$('load').classList.remove('again')},
  /** With every frame, also behind a panel. */
  step(time,paused){
   if(!now)return;
   if(!now.jump){
    if(now.ready())return me.hide();
    $('load').hidden=paused&&!now.over;return;
   }
   if(paused)return me.hide(); // the player has opened a menu
   if(now.since===null||time<now.since){now.since=now.last=time;return}
   now.quick=time-now.last<QUICK?now.quick+1:0;now.last=time;
   const shown=time-now.since;if(shown>=LEAST&&now.quick>=CALM&&near()||shown>=now.most)me.hide();
  }
 };
 return me;
}
