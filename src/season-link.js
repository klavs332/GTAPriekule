// The season as the address and this browser keep it. The start page needs it before the game has arrived, so three.js is not here.
// Rain all the time is a choice for the summer, remembered on this device: ?lietus or the menu. It changes nothing about driving.
const RAIN='priekule-laiks';
export const wantsRain=()=>{try{return localStorage.getItem(RAIN)==='lietus'}catch{return false}};
export function rememberRain(on){try{on?localStorage.setItem(RAIN,'lietus'):localStorage.removeItem(RAIN)}catch{}}
/** {winter, december, rainy}: what this address shows. */
export function seasonOf(search){
 const query=new URLSearchParams(search),winter=/[?&]ziema\b/.test(search),december=!winter&&query.has('decembris');
 return {winter,december,rainy:!winter&&!december&&(query.has('lietus')||wantsRain())};
}

/** Page address for the same place in the other season. */
export function seasonLink(snow,hash='',morning=false,rain=false){
 const query=new URLSearchParams(location.search);
 query.delete('ziema');
 query.delete('decembris');
 query.delete('lietus');
 if(morning&&!snow)query.set('decembris','1');
 if(rain&&!snow&&!morning)query.set('lietus','1');
 const rest=query.toString();
 return location.pathname+(snow?'?ziema'+(rest?'&'+rest:''):rest?'?'+rest:'')+hash;
}
