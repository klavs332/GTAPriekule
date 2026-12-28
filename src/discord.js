// Spēles Discord servera uzaicinājums. Kamēr adrese ir tukša, ikona nekur nerādās.
// Vajag saiti bez termiņa: Discord to pēc noklusējuma dod uz 7 dienām.
export const INVITE='';
/** Īsta saite, nevis poga: telefonā tā atver Discord lietotni, un pārlūks to nebloķē. `text` tukšs: tikai ikona. */
export const discord=(text='',url=INVITE)=>url?`<a class="discord" href="${url}" target="_blank" rel="noopener" title="Spēles Discord" ${text?'':'aria-label="Spēles Discord serveris"'}><svg aria-hidden="true"><use href="#discord-icon"/></svg>${text}</a>`:'';
