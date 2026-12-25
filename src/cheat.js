// The word that brings money, typed on the keyboard at any moment of the game: HESOYAM, as in San Andreas.
export const WORD='HESOYAM';
const PAUSE=1500; // ms between two letters, longer ones start over
/**
 * Follows what is typed. `key(code,time)` answers '' for a key that is none of its business, 'first' for the
 * first letter, which still does its own work, 'next' for a later one, which must not, and 'done' for the last.
 */
export function typed(word=WORD){
 let n=0,last=0;
 return {key(code,time){
  if(/^(Shift|CapsLock)/.test(code))return '';
  if(time-last>PAUSE)n=0;
  last=time;
  n=code==='Key'+word[n]?n+1:code==='Key'+word[0]?1:0;
  if(n===word.length){n=0;return 'done'}
  return n>1?'next':n?'first':'';
 }};
}
