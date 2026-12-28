// Single things that the player sets apart from the graphics level: trees, shadows, how far one sees and so on.
// The start page and the settings change them before the game is built; `part()` in device.js tells the modules what was chosen.
import {touch} from './graphics-choice.js';
const LEAST='maza',LOW='zema',MIDDLE='videja',HIGH='augsta',BEST='ultra',NONE='nav';
/** Every thing: its name, what it does, the names of its steps. '' is always there as well: as the graphics level has it.
 * `phone` are the steps for Android, `ios` those for an iPhone: Safari closes pages that take much memory. */
export const graphicsParts={
 asums:{name:'Attēla asums',say:'Cik smalki zīmē attēlu. Visvairāk noslogo videokarti',steps:{[LOW]:'Zems',[MIDDLE]:'Vidējs',[HIGH]:'Augsts',[BEST]:'Ultra'},phone:[LOW,MIDDLE,HIGH],ios:[LOW,MIDDLE,HIGH]},
 teksturas:{name:'Tekstūras',say:'Zemes, ielu, sienu un zīmju asums. Vajag videokartes atmiņu',steps:{[LOW]:'Zemas',[MIDDLE]:'Vidējas',[HIGH]:'Augstas',[BEST]:'Ultra'},phone:[LOW,MIDDLE,HIGH],ios:[]},
 talums:{name:'Redzamības tālums',say:'Kur sākas migla, aiz kuras pilsētu nezīmē',steps:{[LOW]:'Tuvu',[MIDDLE]:'Vidēji',[HIGH]:'Tālu'},phone:[LOW,MIDDLE,HIGH],ios:[LOW,MIDDLE]},
 koki:{name:'Koku detaļas',say:'Cik daudz lapu un zaru ir tuvam kokam',steps:{[LOW]:'Zemas',[MIDDLE]:'Vidējas',[HIGH]:'Augstas',[BEST]:'Ultra'},phone:[LOW,MIDDLE,HIGH],ios:[LOW,MIDDLE]},
 kokutalums:{name:'Koku tālums',say:'Līdz kurienei koki ir īsti. Tālāk tie ir plakanas bildes. Ļoti ietekmē ātrumu',steps:{[LEAST]:'Ļoti tuvu',[LOW]:'Tuvu',[MIDDLE]:'Vidēji',[HIGH]:'Tālu',[BEST]:'Ultra'},phone:[LEAST,LOW,MIDDLE,HIGH],ios:[LEAST,LOW,MIDDLE]},
 kokuenas:{name:'Koku ēnas',say:'Bez tām koki nemet ēnu uz ielas un mājām',steps:{[NONE]:'Nav'},phone:[NONE],ios:[NONE]},
 krumi:{name:'Krūmi un dzīvžogi',say:'Lapu daudzums un cik tālu krūmus redz',steps:{[LOW]:'Zemi',[MIDDLE]:'Vidēji',[HIGH]:'Augsti',[BEST]:'Ultra'},phone:[LOW,MIDDLE,HIGH],ios:[LOW,MIDDLE]},
 nezales:{name:'Nezāles un puķes',say:'Nezāles ceļmalās, puķu dobes un nobirušas lapas',steps:{[NONE]:'Nav',[MIDDLE]:'Vidēji',[HIGH]:'Daudz',[BEST]:'Ultra'},phone:[NONE,MIDDLE,HIGH],ios:[]},
 zale:{name:'Zāle',say:'Zāles stiebri un puķes pļavās. Ziemā to nav',steps:{[NONE]:'Nav',[HIGH]:'Augsta',[BEST]:'Ultra'},phone:[NONE,HIGH],ios:[]},
 enas:{name:'Ēnas',say:'Māju, koku un auto ēnu asums un tālums',steps:{[LOW]:'Zemas',[MIDDLE]:'Vidējas',[HIGH]:'Augstas',[BEST]:'Ultra'},phone:[LOW,MIDDLE,HIGH],ios:[LOW,MIDDLE]},
 sikumi:{name:'Pagalmi un cilvēki',say:'Cik tālu redz soliņus, pagalmu lietas un gājējus',steps:{[LOW]:'Tuvu',[MIDDLE]:'Vidēji',[HIGH]:'Tālu',[BEST]:'Ultra'},phone:[LOW,MIDDLE,HIGH],ios:[LOW,MIDDLE]},
 auto:{name:'Citi auto',say:'Cik tālu pretinieku un spēlētāju auto ir pilnīgi',steps:{[LOW]:'Tuvu',[MIDDLE]:'Vidēji',[HIGH]:'Tālu',[BEST]:'Ultra'},phone:[LOW,MIDDLE,HIGH],ios:[LOW,MIDDLE]},
 dumi:{name:'Dūmi un putekļi',say:'Riepu dūmi, putekļi, dzirksteles un šļakatas',steps:{[LOW]:'Maz',[MIDDLE]:'Vidēji',[HIGH]:'Daudz',[BEST]:'Ultra'},phone:[LOW,MIDDLE,HIGH],ios:[LOW,MIDDLE]},
 lietus:{name:'Lietus',say:'Lāšu daudzums gaisā un uz ielas, kad līst',steps:{[LOW]:'Maz',[MIDDLE]:'Vidēji',[HIGH]:'Daudz'},phone:[LOW,MIDDLE,HIGH],ios:[LOW,MIDDLE]},
 pelkes:{name:'Peļķes un atspulgi',say:'“Zemas” atspoguļo tikai debesis un lampas, “Augstas” arī pilsētu, un riteņi šķiež ūdeni',steps:{[LOW]:'Zemas',[MIDDLE]:'Vidējas',[HIGH]:'Augstas',[BEST]:'Ultra'},phone:[LOW,MIDDLE,HIGH],ios:[LOW,MIDDLE]},
 efekti:{name:'Mīkstās ēnas un spīdums',say:'Tumšāki stūri un mirdzums ap spožām gaismām',steps:{[NONE]:'Nav'}}
};
/** The steps this device may choose for `name`, '' first. Only '' when there is nothing to choose. */
export const partSteps=(name,phone=touch,android=/Android/.test(globalThis.navigator?.userAgent))=>{
 const p=graphicsParts[name];
 return ['',...(phone&&(android?p.phone:p.ios)||Object.keys(p.steps))];
};
/** Only what this device may choose, out of whatever was kept. */
export const cleanParts=(kept,...device)=>Object.fromEntries(Object.keys(graphicsParts).map(k=>[k,kept?.[k]]).filter(([k,v])=>v&&partSteps(k,...device).includes(v)));
const KEY='priekule-grafika-dalas';
/** What the player has set, {name: step}. Assigning {} leaves everything to the graphics level. */
export const partChoice={
 get value(){try{return cleanParts(JSON.parse(localStorage.getItem(KEY)))}catch{return {}}},
 set value(v){try{if(Object.keys(v).length)localStorage.setItem(KEY,JSON.stringify(v));else localStorage.removeItem(KEY)}catch{}}
};
/** Sets one thing, '' gives it back to the level. */
export function setPart(name,step){const now=partChoice.value;delete now[name];partChoice.value=step?{...now,[name]:step}:now}
/** Parts from the address, for tools and pictures: ?dalas=koki.ultra,enas.zema */
export const partsIn=query=>{
 const list=/[?&]dalas=([\w.,]+)/.exec(query)?.[1];
 return list?cleanParts(Object.fromEntries(list.split(',').map(p=>p.split('.')))):null;
};
/**
 * The flags of device.js as the module of one thing has to see them: those of the level, or of the step that was chosen for it.
 * `base` are the flags of the level. What only the cheapest levels or HD have does not go with a step of the player's own.
 */
export function flagsFor(step,base){
 const own=!!step,flags=own?{light:step===LEAST||step===LOW||step===NONE,medium:step===MIDDLE,ultra:step===BEST,plus:step===BEST&&base.plus,poor:false,thrifty:false,frugal:false,basic:false,hd:false}:{...base};
 const {light,medium,ultra}=flags;
 return {...flags,own,step:step||'',pick:(weak,middle,full,best=full)=>light?weak:medium?middle:ultra?best:full};
}
