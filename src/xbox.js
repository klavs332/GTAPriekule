// Some versions of Edge identify the console, others send a desktop user agent.
// A controller may be a coarse pointer. Unlike a touchscreen it has no touch points.
export const isXbox=(agent='',search='',coarse=false,points,platform='')=>
 /\bXbox\b/i.test(agent+' '+platform)||/[?&]xbox(?:[=&]|$)/i.test(search)||
 coarse&&points===0&&/Windows NT/i.test(agent)&&/Edg(?:e)?\//i.test(agent)&&!/Android|Mobile/i.test(agent);
const nav=globalThis.navigator,query=globalThis.location?.search;
// The ?xbox shortcut chooses the controls, but only a console needs to play in Edge itself.
export const consoleXbox=isXbox(nav?.userAgent,'',globalThis.matchMedia?.('(pointer:coarse)').matches,nav?.maxTouchPoints,nav?.userAgentData?.platform||nav?.platform);
export const xbox=consoleXbox||isXbox('',query);
export const guestName=()=>'Viesis '+Math.floor(1000+Math.random()*9000);
