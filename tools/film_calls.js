// The pictures of the calls during a race: Gatis and Tomass film themselves at the wheel while they talk.
// Not part of the game. The frames in src/film/frames/zvans-*.webp were taken from these two scenes, 12 a second.
import {staged} from '../src/film/stage.js';
import {startOf} from '../src/film/career2.js';
const PI=Math.PI,GAP=.55,SPEED=8;
const LAUGH={smile:1,jaw:.32,squint:.7,browUp:.25},SMUG={smile:.7,squint:.4,browUp:.2},MAD={browDown:1,sneer:.6,wide:.2},SCARED={browInner:1,browUp:.7,press:.3},COLD={browDown:.5,press:.4,squint:.4};
export const CALLS={
 gatis:[['g_iet',3.56,SMUG,LAUGH],['g_garam1',4.6,LAUGH,LAUGH],['g_garam2',4.35,LAUGH,SMUG],['g_aiz1',3.74,SCARED,MAD],['g_aiz2',3.52,MAD,MAD],['g_sef',3.27,SCARED,SCARED]],
 tomass:[['t_iet',3.99,COLD,SMUG],['t_garam1',3.56,SMUG,SMUG],['t_garam2',3.42,LAUGH,SMUG],['t_aiz1',3.02,MAD,MAD],['t_aiz2',4.32,MAD,{...MAD,browInner:.4}],['t_gati',3.6,COLD,MAD]]
};
/** When each line begins. */
export const begins=who=>{let t=.4;return CALLS[who].map(([clip,length])=>{const from=t;t+=length+GAP;return {clip,from,length}})};
const call=(who,car,x,ahead,seat)=>{
 let set=null;const near=(t,d)=>{const y=set?set.floor(x,z(t)+ahead)+seat+.70:1.2;return [x+d[0],y+d[1],z(t)+ahead+d[2]]};
 const at=begins(who),length=at.at(-1).from+at.at(-1).length+1,road=f=>Array.from({length:Math.ceil(length)+7},(_,i)=>[...f(i-3),'go']),path=road(t=>[t,0,-SPEED*t,0]),z=t=>-SPEED*t;
 return staged({
  id:'zvans-'+who,length,title:'Zvans',place:startOf('barons2'),hour:15.5,clouds:3,lift:.42,
  lines:at.map(({clip,from})=>[from,who,'.',clip]),
  shots:[{t:0,eye:t=>near(t,[.05,.075,-.42]),at:t=>near(t,[.012,-.035,0]),fov:54,grade:0,open:0,hand:2.6}],
  cast:{[who]:{walk:road(t=>[t,x,ahead-SPEED*t,PI]),sit:{y:seat,out:.62,feet:.05,floor:.22},hands:{left:[[0,'wheel']],right:[[0,'wheel']]},
   gaze:at.flatMap(({from,length:l})=>[[from-.2,'lens'],[from+l*.42,t=>[x+.3,1.2,z(t)-20]],[from+l*.58,'lens']]),
   face:at.flatMap(({from,length:l},i)=>[[from-.3,CALLS[who][i][2]],...(CALLS[who][i][2]===LAUGH?[.1,.3,.5,.7,.9].flatMap(a=>[[from+a,{...LAUGH,jaw:.62}],[from+a+.1,{...LAUGH,jaw:.18}]]):[]),[from+l*.6,CALLS[who][i][3]]]),
   lean:[[0,.04,0],...at.flatMap(({from,length:l},i)=>[[from,.05,0],...(CALLS[who][i][2]===LAUGH?[.1,.3,.5,.7].flatMap(a=>[[from+a,-.02,0],[from+a+.1,.05,.01]]):[]),[from+l*.3,CALLS[who][i][2]===LAUGH?-.05:.045,i%2?.05:-.05],[from+l*.7,.06,i%2?-.03:.04]])]}},
  cars:{car:{kind:car,path}},
  props(stage){set=stage;stage.cars.car.group.traverse(o=>{if(o.isMesh&&o.material.transparent)o.visible=false})}
 });
};
export const calls=[call('gatis','golf',-.36,-.05,.52),call('tomass','e46t',-.36,.04,.50)];
