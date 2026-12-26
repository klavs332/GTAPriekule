// Some versions of Edge identify the console, others send a desktop user agent.
export const isXbox=(agent='',search='')=>/\bXbox\b/i.test(agent)||new URLSearchParams(search).has('xbox');
export const xbox=isXbox(globalThis.navigator?.userAgent,globalThis.location?.search);
export const guestName=()=>'Viesis '+Math.floor(1000+Math.random()*9000);
