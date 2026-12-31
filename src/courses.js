// Every course that has a board of the best players (track-leaders.js), with its name and kind. The start page gets the same list when the
// game is built (tools/start-facts.mjs), because the races and the town are not there yet.
import {bossOf,byPoints,events,isDrag,ladder,rounds,shownTo} from './career.js';
import {routes,masterRoutes,vecpilsRoute,iceRoute,gonkaRoute} from './routes.js';
import {trackOf} from './drift-tracks.js';
import {kindOf} from './race-kinds.js';
import {gonka,trials} from './ligo.js';
/** A duel has no course, so it has no board either. */
export const scored=e=>!e.story&&e.type!=='lideris';
const route=e=>e.type==='drifts'?trackOf(e.id):masterRoutes[e.id]||(e.id===vecpilsRoute.id?vecpilsRoute:e.winter?iceRoute:routes[e.route||e.id]);
export const courseOf=e=>{const r=route(e);return {id:r.id,length:r.length,laps:byPoints(e)?0:r.laps||0,points:byPoints(e)}};
/** Līgo alone and the race of the players there. Its records were kept before there were boards, so it opens in the order of the whole time. */
const ligo=[...trials,gonka].map(t=>({id:'ligo.'+t.key,kind:'ligo',name:t.name,length:t.laps?gonkaRoute.length:t.length,laps:t.laps||0,points:false,total:true,needs:0}));
/** All of them, those of the bosses last. `needs`: how many bosses he must have beaten to know of it. Two races may be on the same one, see knownCourses() in track-leaders.js. */
export const courseList=()=>[...ligo,...[...events.filter(e=>!e.boss),...ladder.flatMap(rounds)].filter(scored).map(e=>{
 const boss=bossOf(e),{name}=route(e);let needs=0;while(boss&&!shownTo(needs).includes(boss))needs++;
 return {...courseOf(e),kind:isDrag(e)?'drags':kindOf(e),name:boss?boss.name+' · '+name:e.type==='ielas'&&!e.by?e.name+' · '+name:e.name,needs,...e.winter&&{winter:true}};
})];
