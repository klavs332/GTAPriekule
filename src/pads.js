// Looking for a gamepad costs a weak phone a third of a millisecond, and the game did it twice in every frame, also for those who have none.
const none=[],EVERY=6;let rest=0,asked;
/** What navigator.getGamepads() returns. While nothing is connected only every sixth call asks the browser: every third frame. */
export function pads(){
 const ask=navigator.getGamepads;
 if(rest>0&&ask===asked){rest--;return none}
 asked=ask;rest=0;const all=navigator.getGamepads?.()||none;
 for(const p of all)if(p)return all;
 rest=EVERY-1;return none;
}
