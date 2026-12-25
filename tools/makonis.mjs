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
