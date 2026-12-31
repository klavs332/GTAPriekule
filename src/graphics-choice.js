// What the player has chosen for the graphics. The start page changes it before the game has arrived; what follows from it is in device.js.
import {xbox} from './xbox.js';
export const touch=!xbox&&typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches;
// In desktop mode iPadOS reports a Mac and the Safari version. Home screen apps may omit Version entirely.
export const isIOS17=(agent='',points=0)=>/\b(?:iPhone|iPad)\b.*\bOS 17(?:[_.]|\b)/.test(agent)||
 points>1&&/\bMacintosh\b.*\bVersion\/17\b/.test(agent);
export const ios17=!xbox&&isIOS17(globalThis.navigator?.userAgent,globalThis.navigator?.maxTouchPoints);
/** A choice kept by this browser. '' means that the device decides. */
const kept=key=>({
 get value(){try{return localStorage.getItem(key)||''}catch{return ''}},
 set value(v){try{if(v)localStorage.setItem(key,v);else localStorage.removeItem(key)}catch{}}
});
/** What the player of a computer has chosen: 'atra', 'viegla', 'videja', 'pilna', 'ultra', 'ultraplus' or '' for the computer to decide. */
export const graphicsChoice=kept('priekule-grafika-datoram');
/** What the player of a phone has chosen in the settings: 'vienkarsa', 'atra', 'viegla', 'videja', 'hd' or ''. */
export const phoneChoice=kept('priekule-grafika-telefonam');
/** The level of the last game, for the pictures that are fetched before the next one runs. */
export const lastGraphics=kept('priekule-grafika-pedeja');
/** Even “Ātra” was too slow for this phone, so the start page offers “Vienkārša” with one tap. Nobody gets it unasked. After a no it is quiet for three weeks. */
const offered=kept('priekule-grafika-piedava'),QUIET=21*864e5;
export const simplerOffer={
 get open(){const at=Number(offered.value);return at>0&&lastGraphics.value==='atra'&&(!phoneChoice.value||phoneChoice.value==='atra')},
 make(now=Date.now()){if(now+Number(offered.value)>QUIET)offered.value=String(now)},
 refuse(now=Date.now()){offered.value=String(-now)}
};
export const graphicsNames={vienkarsa:'Vienkārša',atra:'Ātra',viegla:'Viegla',videja:'Vidēja',hd:'HD',pilna:'Parasta',ultra:'Ultra',ultraplus:'Ultra+'};
/** The middle level is too much for the memory that Safari gives a page, so an iPhone is not offered it. `drawn` is what it has now. */
export const graphicsKinds=(drawn='',phone=touch,android=/Android/.test(globalThis.navigator?.userAgent))=>phone?
 android||drawn==='videja'?['','vienkarsa','atra','viegla','videja','hd']:['','vienkarsa','atra','viegla','hd']:
 ['','atra','viegla','videja','pilna','ultra','ultraplus'];
/** What to do about a browser that draws without the graphics card, and the address of that setting, which a page may not open by itself. */
export function cardHelp(agent=globalThis.navigator?.userAgent||''){
 const title='Pārlūks neizmanto videokarti',last='Ja tas jau ir ieslēgts, restartē datoru.';
 if(/Firefox\//.test(agent))return {title,address:'about:preferences',text:'Tāpēc spēle iet lēni un miglaini. Atver jaunā cilnē šo adresi, sadaļā “Veiktspēja” ieslēdz aparatūras paātrinājumu un palaid pārlūku no jauna. '+last};
 return {title,address:(/OPR\//.test(agent)?'opera':/Edg\//.test(agent)?'edge':'chrome')+'://settings/system',text:'Tāpēc spēle iet lēni un miglaini. Atver jaunā cilnē šo adresi, ieslēdz grafikas (aparatūras) paātrinājumu un palaid pārlūku no jauna. '+last};
}
/** What to tell about each choice. */
export const graphicsSays={'':xbox?'Xbox sāk ar vieglu grafiku. Vari izvēlēties citu līmeni.':touch?'Telefons izvēlas pats. Ja spēle bremzē, nākamreiz tā sāksies ar vieglāku.':'Dators izvēlas pats. Ja spēle bremzē, nākamreiz tā sāksies ar vieglāku.',
 vienkarsa:'Tikai braukšanai: vienkārši auto, bez krūmiem, pagalmiem un kustīgām ēnām, tuvāka migla. Izvēlies, ja sacīkstes raustās.',
 atra:`Vienkāršs attēls un maza slodze. Vājam ${touch?'telefonam':'datoram vai ja spēle nokrīt'}.`,viegla:'Mazāk detaļu, vienkāršākas ēnas un tuvāks skats.',videja:'Pilnie auto un mājas, bet bez zāles stiebriem un smagākajiem efektiem.',
 hd:'Asāks attēls, smalkākas auto ēnas un kustīgi mākoņi. Jaudīgiem telefoniem.',
 pilna:'Viss, kas pilsētā ir: zāle, ēnas un atspīdumi.',ultra:'Attēls ekrāna pilnajā asumā, smalkākas virsmas un ēnas. Vajag jaudīgu videokarti.',
 ultraplus:'Gludākas malas, smalkākas ēnas un skaidrāki atspulgi uz auto un slapjas ielas. Jaudīgiem datoriem.'};
