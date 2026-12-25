// Kad izlaišanai pietiek ar mākoņa testiem. Lieto tools/uz_serveri.mjs, pārbauda tools/makonis_test.mjs.

/** Versijas komits maina tikai "Kas jauns" un no jauna uzbūvē lapu. Spēles kods ir tas pats, kas iepriekšējā komitā. */
export const onlyVersion=files=>files.length>0&&files.every(f=>f==='src/updates.js'||f==='Priekule.html');

/**
 * `own` ir šī komita testi, `before` to iepriekšējo komitu, no kuriem šis atšķiras tikai ar versiju.
 * Vai komits vispār ir GitHub, pārbauda tools/uz_serveri.mjs: versijas komitam savu testu nav.
 * Atbilde: 'zaļi', 'iepriekš' (zaļš ir iepriekšējais), 'sarkani', 'gaida' vai 'nav'.
 */
export function verdict(own,before=[]){
  // PR testi pārbauda zaru, nevis main.
  own=own.filter(r=>r.event!=='pull_request');before=before.filter(r=>r.event!=='pull_request');
  if(own.some(r=>r.conclusion==='success'))return 'zaļi';
  // Ja paša komita testi jau ir krituši, iepriekšējie to neglābj.
  if(own.some(r=>r.status==='completed'&&r.conclusion!=='cancelled'))return 'sarkani';
  if(before.some(r=>r.conclusion==='success'))return 'iepriekš';
  if(!own.length&&!before.length)return 'nav';
  if([...own,...before].some(r=>r.status!=='completed'))return 'gaida';
  return 'sarkani';
}

/** Savienojot PR, mākonis atzīmē main komitu, kura faili jau ir pārbaudīti pie PR. Tas ir tikpat labi kā zaļi testi. */
export const marked=statuses=>statuses.find(s=>s.context==='testi-pr')?.state==='success'?[{event:'savienots',status:'completed',conclusion:'success'}]:[];

/**
 * Vai komita spēles kods ir pārbaudīts. Versijas komits un tā ievienošana ir tikpat labi kā iepriekšējais.
 * `git` atdod izvadi, `api` GitHub atbildi par repozitoriju. Atbilde kā `verdict`, bet 'iepriekš' vietā ir 'zaļi'.
 */
export const tester=(git,api)=>function tested(commit,runs,depth=0){
  const state=verdict([...runs.filter(r=>r.head_sha===commit),...marked(api('commits/'+commit+'/statuses'))]);
  if(state!=='nav'||depth>5)return state;
  let before;try{before=git('rev-parse','--verify','--quiet',commit+'^1')}catch{return state}
  return onlyVersion(git('diff','--name-only',before,commit).split('\n').filter(Boolean))?tested(before,runs,depth+1):state;
};
