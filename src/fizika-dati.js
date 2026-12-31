// What the physics panel (fizika.js) can change in a car, and how it measures the result with the real driving code.
import {move,grounds,aids} from './dynamics.js';
import {roadSpecs} from './specs.js';
import {CLAY} from './vecpils.js';
import {PACKED_ICE} from './gramzda-ice.js';
export {roadSpecs,grounds,aids};

const mul=(name,text,path,lo=.6,hi=1.5)=>({name,text,path,rel:true,lo,hi}),abs=(name,text,path,lo,hi,step,digits=2)=>({name,text,path,lo,hi,step,digits});
/** `rel` ones are shown in per cent of the factory figure. `path` is the place in the spec file. */
export const groups=[
 ['Aizmugure un slīdēšana',{
  tail:mul('Cik aizmugure met ārā','Galvenais regulators. 0 % ir ļoti mierīga, 100 % kā spēlē, 200 % met ārā no katra pieskāriena.','tail',0,2),
  rear:mul('Aizmugurējo riepu saķere','Vairāk: aizmugure turas. Mazāk: vieglāk aizslīd.','tyre.balance.1'),
  spin:mul('Riteņu spole līkumā','Cik daudz dzenošie riteņi drīkst izgriezties, kad stūrē ar gāzi.','driver.slide',.2,3),
  hand:mul('Rokasbremze','Cik stipri tā tur aizmugurējos riteņus.','brakes.hand',.2,2),
  held:mul('Palīgs slīdienā','Cik daudz auto pats pretstūrē, kamēr tu turi stūri pagrieztu.','steering.castorHeld',0,2.5),
  castor:mul('Palīgs, kad stūri atlaid','Cik daudz auto pats iztaisnojas, kad taustiņu atlaid.','steering.castor',0,1.5),
  steady:mul('Miers uz ceļa','Vairāk: negriežas apkārt tik ātri. Mazāk: nemierīgāks.','steering.steady',0,3)}],
 ['Piespiedējspēks un g spēks',{
  press:abs('Piespiedējspēks (downforce)','Cik reizes auto svaru gaiss piespiež pie zemes pie 200 km/h. 0 ir kā spēlē, 1 kā sacīkšu auto, 3 kā formulai.','aero.press',0,4,.05),
  pressFront:abs('Piespiedējspēks uz priekšu','Kāda daļa spiež priekšu. Mazāk: ātrumā turas aizmugure. Vairāk: ātrumā turas priekša.','aero.pressFront',.1,.9,.01),
  load:abs('Iedomāts g spēks','Papildu g, kas auto vienmēr piespiež pie zemes, bet smagāku netaisa. Zem 0 auto ir viegls kā uz Mēness.','aero.load',-.6,3,.05)}],
 ['Riepas un saķere',{
  grip:mul('Saķere kopā','Vairāk: ātrāk līkumos un īsāk bremzē. Mazāk: slīd agrāk.','tyre.grip'),
  front:mul('Priekšējo riepu saķere','Vairāk: labāk iegriežas. Mazāk: iet taisni.','tyre.balance.0'),
  slide:abs('Saķere, kad jau slīd','Vairāk: slīdienu vieglāk noķert. Mazāk: slīd kā pa ziepēm.','tyre.slide',.5,1,.01),
  peakF:mul('Priekšējo riepu mīkstums','Vairāk: reaģē lēnāk un mīkstāk. Mazāk: asi un pēkšņi.','tyre.front',.5,2),
  peakR:mul('Aizmugurējo riepu mīkstums','Vairāk: aizmugure peld. Mazāk: seko uzreiz.','tyre.rear',.5,2),
  relax:mul('Riepu aizture','Cik ilgi riepa domā, pirms sāk vilkt uz sāniem.','tyre.relax',.4,2.5)}],
 ['Stūre',{
  quick:mul('Stūres ātrums','Cik ātri riteņi pagriežas, kad spied taustiņu. Ar USB stūri neko nemaina.','steering.quick',.4,2),
  past:mul('Cik daudz pagriež','Cik tālu taustiņš un pults ļauj izgriezt riteņus līkumā. Ar USB stūri neko nemaina.','steering.past',.6,1.6)}],
 ['Svars un piekare',{
  kg:mul('Svars','Smagāks lēnāk ieskrienas un ir gausāks.','mass.kg',.6,1.6),
  nose:abs('Svars uz priekšējās ass','Daļa no visa svara. Vairāk: stabilāks un biežāk iet taisni.','mass.a',.3,.7,.005,3),
  yaw:mul('Griešanās smagums','Vairāk: negribīgi sāk un negribīgi beidz griezties.','mass.yaw',.5,1.8),
  height:mul('Smaguma centra augstums','Augstāks: svars līkumā un bremzējot vairāk pārvietojas.','mass.height',.6,1.6),
  frontRoll:abs('Priekšējā stabilizatora daļa','Vairāk: priekša slīd agrāk. Mazāk: aizmugure slīd agrāk.','suspension.frontRoll',.25,.8,.01),
  delay:mul('Svara pārvietošanās laiks','Cik lēni svars pāriet uz otru pusi.','suspension.delay',.4,2.5),
  roll:mul('Sasvēršanās līkumā','Cik daudz virsbūve sasveras. To galvenokārt redz.','suspension.roll',0,2.5),
  pitch:mul('Klanīšanās bremzējot','Cik daudz deguns krīt un ceļas. To galvenokārt redz.','suspension.pitch',0,2.5)}],
 ['Bremzes',{
  boost:abs('Bremžu papildu spēks','Īsāks bremzēšanas ceļš. 0 ir kā bez uzlabojumiem.','brakes.boost',0,.5,.01),
  brake:mul('Pedāļa spēks','Cik stipri spiež kluči. Virs riepu robežas ceļu vairs neīsina.','brakes.force',.4,1.6),
  bias:abs('Bremzes uz priekšu','Daļa, ko bremzē priekša. Mazāk: aizmugure bremzējot peld.','brakes.front',.4,.9,.01)}],
 ['Dzinējs',{
  power:mul('Jauda','Griezes moments visos apgriezienos.','engine.torque',.5,2),
  final:mul('Galvenais pārvads','Vairāk: īsāki pārnesumi un straujāks. Mazāk: garāki.','gearbox.final',.7,1.4),
  drag:mul('Gaisa pretestība','Vairāk: mazāks lielākais ātrums.','aero.area',.4,2)}]
];
export const params=Object.assign({},...groups.map(([,g])=>g));
export const groundParams={
 mu:{name:'Saķere uz šī seguma',text:'1 ir sauss asfalts.',lo:.1,hi:1.2,step:.01,digits:2},
 soft:{name:'Seguma mīkstums',text:'Vairāk: riepai vairāk jāslīd, līdz tā velk.',lo:.6,hi:3,step:.05,digits:2},
 slide:{name:'Saķere, kad jau slīd',text:'Vairāk: slīdiens ir vieglāk vadāms.',lo:.8,hi:1.4,step:.01,digits:2},
 roll:{name:'Cik smagi ripo',text:'Vairāk: segums auto vairāk bremzē.',lo:.5,hi:12,step:.1,digits:1}
};
/** `row` in the table of dynamics.js, and the speeds in km/h the tests are driven at. */
export const surfaces={
 asfalts:{name:'Asfalts',table:'dry',row:0,brake:100,bend:80,sway:90},
 mals:{name:'Māls (Vecpils)',table:'dry',row:CLAY,brake:100,bend:70,sway:80},
 grants:{name:'Grants',table:'dry',row:1,brake:60,bend:55,sway:65},
 zale:{name:'Zāle',table:'dry',row:2,brake:60,bend:45,sway:55},
 sniegs:{name:'Sniegs uz ceļa',table:'snowy',row:0,brake:60,bend:45,sway:55},
 sniegsGrants:{name:'Sniegs uz grants',table:'snowy',row:1,brake:60,bend:45,sway:55},
 sniegsZale:{name:'Sniegs uz zāles',table:'snowy',row:2,brake:60,bend:40,sway:50},
 ledus:{name:'Dīķa ledus',table:'snowy',row:3,brake:40,bend:35,sway:40},
 aplis:{name:'Ledus aplis (Gramzda)',table:'snowy',row:PACKED_ICE,brake:40,bend:35,sway:45}
};

const at=(o,path)=>path.split('.').reduce((v,k)=>v?.[k],o);
const tidy=v=>typeof v==='number'?+v.toPrecision(4):v;
// Every other figure of the spec file, by its path. What a slider above already holds is left out, and so is what only the ear hears.
const words={
 engine:'Dzinējs',gearbox:'Ātrumkārba',coupling:'Pilnpiedziņa',mass:'Svars',wheel:'Riteņi',tyre:'Riepas',steering:'Stūre',driver:'Vadītāja palīgi',suspension:'Piekare',aero:'Pretestība',
 'engine.idle':'Tukšgaita, apgr./min','engine.limiter.cut':'Ierobežotājs, apgr./min','engine.limiter.off':'Ierobežotājs: cik ilgi nedod degvielu, s','engine.limiter.on':'Ierobežotājs: cik ilgi dod degvielu, s','engine.limiter.hold':'Cik ilgi tur pie ierobežotāja, s',
 'engine.breathe':'Vilkme bez turbo spiediena','engine.coast':'Cik ātri turbo zaudē spiedienu, s','engine.friction.0':'Bremzēšana ar dzinēju','engine.friction.1':'Bremzēšana ar dzinēju augstos apgriezienos','engine.inertia':'Dzinēja smagums (cik ātri kāpj apgriezieni)',
 'engine.governor':'Tukšgaitas spēks','engine.clutch':'Sajūga spēks, Nm','engine.pullAway':'Sajūgs, uzsākot kustību, Nm','engine.launch.0':'Starta apgriezieni, zemākie','engine.launch.1':'Starta apgriezieni, augstākie',
 'gearbox.reverse':'Atpakaļgaita','gearbox.efficiency':'Cik jaudas nonāk līdz riteņiem','gearbox.time':'Pārslēgšanas laiks, s','gearbox.bite':'Cik ātri saķeras sajūgs, s','gearbox.early':'Mierīga pārslēgšana uz augšu, apgr./min','gearbox.lug':'Pārslēgšana uz leju, apgr./min','gearbox.kick':'Pārslēgšana uz leju ar pilnu gāzi, apgr./min','gearbox.open':'Diferenciālis: 0 bloķēts, vairāk ir atvērtāks',
 'mass.track':'Attālums starp labo un kreiso riteni, m','wheel.radius':'Riteņa rādiuss, m','wheel.inertia':'Riteņu smagums griežoties',
 'tyre.along':'Cik daudz riepa izslīd, velkot un bremzējot','tyre.loss':'Cik saķeres zūd no pārslodzes',
 'steering.torqueSteer':'Cik ļoti gāze rauj stūri','suspension.hz':'Atsperu stingrība','suspension.damp':'Amortizatoru stingrība','aero.roll':'Riepu ripošanas pretestība','aero.soil':'Cik stipri velk mīksta zeme',
 'driver.ease':'Cik daudz pats atlaiž gāzi, kad riteņi spolē','driver.spin':'Cik drīkst spolēt taisni','driver.fling':'Spole pēc rokasbremzes (priekšpiedziņa)',
 'driver.burn':'Nulles','driver.swing':'Rokasbremze priekšpiedziņai','coupling.locked':'Bloķēts','coupling.dry':'Uz asfalta','coupling.gravel':'Uz grants','coupling.snow':'Uz sniega','coupling.dry.burn':'Nulles',
 'coupling.player.dry':'Uz asfalta','coupling.player.gravel':'Uz grants','coupling.player.snow':'Uz sniega','coupling.player.dry.burn':'Nulles',
 'coupling.gain':'Cik strauji pārnes jaudu','coupling.most':'Lielākais pārnestais moments, Nm','coupling.time':'Cik ātri saslēdzas, s','coupling.calm':'Cik tālu slīdienā paliek saslēgta','coupling.split':'Jaudas daļa priekšai','coupling.bias':'Cik daudz pārsviež uz asi, kas tur','coupling.preload':'Pastāvīgais bloķējums, Nm'
};
// The same figure of the driver's help stands in several places, so its last word is enough.
const helps={'kick.held':'Pēc cik sekundēm ar gāzi un stūri ceļ apgriezienus','kick.under':'Zem kuras apgriezienu daļas spārda sajūgu','kick.time':'Cik ilgi sajūgs vaļā, s',power:'No kādas jaudas (W/kg)',deep:'Cik tālu slīdienā paliek saslēgta',calm:'Cik tālu paliek saslēgta bez slīdiena',lead:'Cik daudz vairāk velk aizmugure',far:'Līdz kādam leņķim',castor:'Pretstūrēšana, turot slīdienu',keep:'Cik ilgi slīdiens turas pēc atlaišanas, s',rise:'Cik ātri palīgs ieslēdzas, s',save:'Cik stipri noķer',feel:'Cik sekundes uz priekšu jūt aizmuguri',ease:'Cik daudz pats atlaiž gāzi',spin:'Cik drīkst spolēt taisni',slide:'Cik drīkst spolēt slīdienā',rev:'Papildu spole ar pilnu gāzi',eager:'Cik viegli sāk slīdēt',
 enter:'Līdz kādam ātrumam var sākt, m/s',leave:'Virs kāda ātruma beidzas, m/s',front:'Moments priekšai, Nm',floor:'Spole, kad leņķis ir liels','angle.0':'Aizmugures leņķis lēni',"angle.1":'Aizmugures leņķis ātri',ring:'Nulles ātrums, m/s',care:'Cik uzmanīgi noķer',
 first:'Leņķis uzreiz pēc parāvuma',more:'Cik ātri leņķis aug, turot',soft:'Cik mīksti atlaiž',over:'No kura leņķa vairs neatlaiž',time:'Cik ātri sviru parauj, s'};
const label=(path,spec)=>{
 const k=path.split('.'),i=+k[2];
 if(k[1]==='torque')return 'Griezes moments pie '+spec.engine.torque[i][0]+' apgr./min, Nm';
 if(k[1]==='boost')return 'Turbo spiediens pie '+spec.engine.boost[i][0]+' apgr./min, bar';
 if(k[1]==='spool')return 'Turbo aizture pie '+spec.engine.spool[i][0]+' apgr./min, s';
 if(k[1]==='ratios')return i+1+'. pārnesums';
 if(words[path])return words[path];
 for(let n=k.length-1;n>1;n--){const area=words[k.slice(0,n).join('.')],word=helps[k.slice(n).join('.')]||helps[k[n]];if(area&&word)return area+': '+word.charAt(0).toLowerCase()+word.slice(1)+(/^\d$/.test(k.at(-1))&&!helps[k.slice(n).join('.')]?' '+(+k.at(-1)+1):'')}
 return path;
};
const covered=new Set(Object.values(params).map(p=>p.path)),skip=/^(id|drive|sound|haldex|kompresors|turbina|sadale)(\.|$)|^mass\.|^engine\.(cylinders|displacement|layout|fuel|torque\.\d+\.0|boost\.\d+\.0|spool\.\d+\.0)|^coupling\.(locked|kg|back|yaw|efficiency|torqueSteer)/;
// Without these the car does not get going at all, so they stay nearer to what they are.
const vital=/^engine\.(idle|limiter\.cut|launch|clutch|pullAway)|^gearbox\.(ratios|reverse|efficiency)|^wheel\.radius/;
const scale=(name,path,v)=>{const near=vital.test(path),most=path==='gearbox.efficiency'?1:v*(near?1.6:3);const step=v?10**Math.floor(Math.log10(Math.abs(v))-1):.01;return {name,text:path,path,value:v,lo:v?+(v*(near?.6:.05)).toPrecision(2):0,hi:v?+most.toPrecision(3):1,step,digits:Math.max(0,-Math.floor(Math.log10(step)+1e-9))}};
/** The rest of this car's figures: [group, [[id, control], ...]]. */
export function others(spec){
 const list=new Map();
 const walk=(o,path)=>{for(const k in o){
  const q=path?path+'.'+k:k,v=o[k];if(skip.test(q)&&q!=='mass.track'||spec.coupling?.player&&/^coupling\.(dry|gravel|snow)$/.test(q)||covered.has(q)&&!Array.isArray(v))continue;
  if(v&&typeof v==='object'){walk(v,q);continue}
  if(typeof v!=='number'||covered.has(q))continue;
  const area=words[q.split('.')[0]];if(!list.has(area))list.set(area,[]);list.get(area).push(['x:'+q,scale(label(q,spec),q,v)]);
 }};
 walk(spec.engine?{engine:spec.engine,gearbox:spec.gearbox,coupling:spec.coupling,driver:spec.driver,tyre:spec.tyre,wheel:spec.wheel,steering:spec.steering,suspension:spec.suspension,aero:spec.aero,mass:{track:spec.mass.track}}:{},'');
 return [...list];
}
/** The figure a slider starts from. */
export const factory=(spec,id)=>{if(id.startsWith('x:'))return at(spec,id.slice(2));if(id==='drive')return driven(spec);const p=params[id];return p.rel?1:id==='nose'||id==='pressFront'?at(spec,'aero.'+id)??spec.mass.b/spec.mass.length:at(spec,p.path)??0};
export const driven=spec=>spec.coupling?'visi':spec.drive;
export const drives={front:'Priekšpiedziņa',rear:'Aizmugures piedziņa',visi:'Pilnpiedziņa'};
/** Other wheels driven: with the help its driver needs for it, taken from a car of the game that has it. */
function redriven(s,to){
 const {coupling,...rest}=s;
 if(to==='visi')return {...rest,drive:'front',coupling:coupling||roadSpecs.s4.coupling};
 const D=s.driver;
 return to==='rear'?{...rest,drive:'rear',driver:{...D,burn:D.burn||roadSpecs.bmw.driver.burn,slide:Math.max(D.slide,roadSpecs.bmw.driver.slide)}}
  :{...rest,drive:'front',driver:{...D,fling:D.fling||roadSpecs.golf.driver.fling,swing:D.swing||roadSpecs.golf.driver.swing}};
}
const put=(o,[k,...rest],v)=>{const n=Array.isArray(o)?[...o]:{...o};n[k]=rest.length?put(o[k],rest,v):v;return n};
// How far the driver lets the driven wheels spin, wherever this car keeps that figure.
function spinning(s,times){
 const D=s.driver,more=b=>b&&{...b,rev:tidy(b.rev*times)},driver={...D,slide:tidy(D.slide*times),...(D.burn?{burn:more(D.burn)}:{})};
 if(!s.coupling)return {...s,driver};
 const all=set=>{const n={...set};for(const k of ['dry','gravel','snow']){const P=n[k];n[k]={...P,slide:tidy(P.slide*times),rev:tidy(P.rev*times),...(P.burn?{burn:more(P.burn)}:{})}}return n};
 // `player`: some cars have another set for the player, and that one counts then.
 const coupling=all(s.coupling);if(coupling.player)coupling.player=all(coupling.player);
 return {...s,driver,coupling};
}
/** A copy of the spec with these sliders moved. */
export function changed(spec,values){
 let s=spec;const set=(path,v)=>{s=put(s,path.split('.'),tidy(v))},times=(path,v)=>set(path,at(s,path)*v);
 if(drives[values.drive]&&values.drive!==driven(spec))s=redriven(s,values.drive);
 for(const id in values)if(id.startsWith('x:')&&Number.isFinite(values[id])&&at(s,id.slice(2))!=null)set(id.slice(2),values[id]);
 for(const id in values){
  const p=params[id],v=values[id];if(!p||!Number.isFinite(v)||v===factory(spec,id))continue;
  if(id==='tail'){
   // One slider for the whole character: which end lets go first, how much the wheels spin, and how soon the driver catches it.
   const t=v-1;times('tyre.balance.1',1-.13*t);times('tyre.balance.0',1+.05*t);times('steering.steady',1-.6*t);times('brakes.hand',1+.35*t);
   if(t>0)times('steering.castorHeld',1-.45*t);
   s=spinning(s,t>0?1+t:1+.6*t);
  }else if(id==='spin')s=spinning(s,v);
  else if(id==='power'){
   const E=s.engine;s={...s,engine:{...E,torque:E.torque.map(([n,t])=>[n,tidy(t*v)]),clutch:tidy(E.clutch*Math.max(1,v)),pullAway:tidy(E.pullAway*(1+(v-1)*.5))}};
  }else if(id==='nose'){const L=s.mass.length,b=tidy(L*v);s={...s,mass:{...s.mass,b,a:tidy(L-b)}}}
  else if(p.rel)times(p.path,v);
  else set(p.path,v);
 }
 // A heavier car is also heavier to turn.
 if(s.mass.kg!==spec.mass.kg)times('mass.yaw',s.mass.kg/spec.mass.kg);
 return s;
}
/** Every figure that differs between two specs, [path, old, new]. */
export function differences(a,b,path=''){
 if(a===b)return [];
 if(Array.isArray(a)||typeof a!=='object'||!a||!b)return JSON.stringify(a)===JSON.stringify(b)?[]:[[path,a,b]];
 return Object.keys({...a,...b}).flatMap(k=>differences(a[k],b[k],path?path+'.'+k:k));
}

const original=JSON.parse(JSON.stringify(grounds)),helped=JSON.parse(JSON.stringify(aids));
const areas={SLIDE:'Slīdiens ar aizmugures piedziņu',PART:'Pusgāze',FEATHER:'Gāzes atlaišana slīdienā',FLIP:'Pārmešanās no nulles nullē',RING:'Nulle ap priekšējo asi',HOLD:'Gara slīde',CATCH:'Palīgs ar USB stūri',VERGE:'Divi riteņi ceļmalā',DIG:'Pilnpiedziņa slīdē uz māla un grants',PULL:'Aizmugures piedziņa ārpus asfalta'};
const does={'SLIDE.lugs':'zem kura apgriezienu daļas ieliek zemāku pārnesumu','SLIDE.tops':'līdz kurai apgriezienu daļai zemāks pārnesums der','SLIDE.foot':'cik daudz tur gāzi slīdienā','SLIDE.far':'līdz kādam leņķim tur gāzi',
 'PART.hold':'no kuras pedāļa vietas tur slīdienu','PART.start':'no kuras pedāļa vietas sāk slīdienu','PART.over':'cik strauji pāriet uz pilnu','PART.turn':'cik daudz jāpagriež','PART.wheel':'cik daudz jāpagriež USB stūre','PART.least':'mazākā spole','PART.rise':'cik ātri ieslēdzas, s','FEATHER.off':'cik ilgi gāze krīt, s',
 'FLIP.wait':'pēc cik ilga laika palīdz, s','FLIP.rise':'cik ātri ieslēdzas, s','FLIP.least':'cik gāzes atstāj','FLIP.far':'no kura leņķa','FLIP.ring':'cik ātrākas nulles drīkst, m/s','FLIP.stay':'cik ilgi atceras, s',
 'RING.from':'pēc cik liela pagrieziena sākas, rad','RING.over':'cik pakāpeniski, rad','RING.ring':'cik ātrākam auto palīdz, m/s','RING.angle':'cik tālāk drīkst aizmugure, rad','RING.free':'cik mazāk pretstūrē','RING.entry':'no kura ātruma tā ir slīde, m/s','FLIP.under':'līdz kuram ātrumam palīdz, m/s',
 'HOLD.angle':'slīdes leņķis, rad','HOLD.from':'no kura leņķa sāk turēt, rad','HOLD.rise':'cik ātri ieslēdzas, s','HOLD.stay':'cik ilgi tur ar atlaistu stūri, s','HOLD.away':'cik ilgi tur ar pretstūri, s','HOLD.turn':'cik stingri tur leņķi','HOLD.feel':'cik stingri nomierina aizmuguri','HOLD.sings':'cik daudz spolē','HOLD.under':'no kura ātruma, m/s','HOLD.gear':'zem kuras apgriezienu daļas ieliek zemāku pārnesumu','HOLD.cut':'pēc cik ilga laika uz ierobežotāja pārslēdz augšā, s','HOLD.room':'virs kuras apgriezienu daļas slīdē ieliek augstāku pārnesumu','HOLD.near':'cik tuvu ierobežotājam tad jābūt motoram','HOLD.snap':'cik ilga tad ir pārslēgšana, daļa no parastās','HOLD.pull':'cik stipri jāvelk nākamajam pārnesumam, daļa no svara',
 'CATCH.feel':'cik sekundes uz priekšu jūt aizmuguri','CATCH.from.0':'no kura leņķa palīdz lēni','CATCH.from.1':'no kura leņķa palīdz ātri','CATCH.ring':'kas ir ātri, m/s','CATCH.steer':'cik daudz pretstūrē','CATCH.most':'lielākais pretstūres leņķis','CATCH.over':'cik vēlu pieņem gāzi nost','CATCH.least':'cik gāzes atstāj','CATCH.runs.0':'no kāda griešanās ātruma','CATCH.runs.1':'līdz kādam griešanās ātrumam','VERGE.pull':'cik stipri velk uz malu','VERGE.fast':'virs kāda ātruma vairs neaug, m/s',
 'DIG.from':'no kura leņķa palīdz, rad','DIG.over':'cik pakāpeniski, rad','DIG.front':'cik vairāk tur priekša','DIG.rear':'cik vairāk tur aizmugure','DIG.push':'cik vairāk velk uz turieni, kur skatās priekša',
 'PULL.push':'cik vairāk velk uz māla un grants','PULL.grass':'cik vairāk velk zālē','PULL.snow':'cik vairāk velk sniegā','PULL.ice':'cik vairāk velk uz ledus','PULL.nose':'cik vairāk velk priekšpiedziņa uz māla un grants','PULL.held':'cik no tā paliek ar turētu stūri','PULL.slack':'cik vaļīgāka tad aizmugure sānos','PULL.ease':'cik ātri pāriet, s'};
/** The driver's help that all cars share: [id, control]. */
export const aidParams=Object.entries(helped).flatMap(([k,o])=>Object.entries(o).flatMap(([n,v])=>(Array.isArray(v)?v.map((x,i)=>[k+'.'+n+'.'+i,x]):[[k+'.'+n,v]]).map(([id,x])=>[id,{...scale(areas[k]+': '+(does[id]||id),id,x)}])));
const helpIds=new Set(aidParams.map(([id])=>id));
export const groundOf=(id,edits)=>({...original[surfaces[id].table][surfaces[id].row],...edits?.[id]});
/** Writes the edited grounds and the driver's help into the tables the driving code reads. Returns what puts the game's own back. */
export function lay(edits,help){
 const undo=[],write=(o,k,v)=>{undo.push(o,k,o[k]);o[k]=v};
 for(const id in edits)if(surfaces[id])for(const k in edits[id])if(groundParams[k]&&Number.isFinite(edits[id][k]))write(grounds[surfaces[id].table][surfaces[id].row],k,edits[id][k]);
 for(const id in help)if(helpIds.has(id)&&Number.isFinite(help[id])){const [k,n,i]=id.split('.');if(i!=null)write(aids[k][n],i,help[id]);else write(aids[k],n,help[id])}
 return ()=>{for(let i=undo.length-3;i>=0;i-=3)undo[i][undo[i+1]]=undo[i+2]};
}

export const fresh=()=>({x:0,z:0,dir:0,speed:0,slip:0,steer:0,turn:0,spin:0,km:0});
const none={forward:false,back:false,left:false,right:false,hand:false};
/** One step of a hundredth of a second, as in game.js. */
export function drive(c,input,spec,surface,dt=.01){
 const s=surfaces[surface];c.dir+=move(c,dt,input,s.row,0,spec,s.table==='snowy');
 const d=c.speed*dt;c.x+=Math.sin(c.dir+c.slip)*d;c.z-=Math.cos(c.dir+c.slip)*d;c.km+=Math.abs(d)/1000;
}
/** How hard both axles work sideways: 1 is the most the tyres can give, past it they slide. */
export function work(c,spec,surface){
 const p=c.phys;if(!p||Math.abs(c.speed)<2)return [0,0];
 const soft=grounds[surfaces[surface].table][surfaces[surface].row].soft;
 return [Math.abs(p.af)/(spec.tyre.front*soft),Math.abs(p.ar)/(spec.tyre.rear*soft)];
}

export const results={
 sprint:{name:'0–100 km/h',unit:'s',digits:1},top:{name:'Lielākais ātrums',unit:'km/h',digits:0},
 stop:{name:'Bremzēšanas ceļš',unit:'m',digits:1},corner:{name:'Saķere līkumā',unit:'g',digits:2},
 turned:{name:'Pagriežas, atlaižot gāzi',unit:'°',digits:0},tail:{name:'Aizmugure izslīd, atlaižot gāzi',unit:'°',digits:0},
 gas:{name:'Aizmugure izslīd ar gāzi',unit:'°',digits:0},hand:{name:'Slīdiens ar rokasbremzi',unit:'°',digits:0},balance:{name:'Kas slīd pirmais',unit:'',digits:2}
};
const WHEEL=[.12,.18,.25,.35,.5]; // how far round a real wheel is tried in a bend, the best one counts
/**
 * Drives this car through the tests. `wheel`: with a real wheel, otherwise with keys.
 * `balance` is how much harder the rear tyres work than the front ones in a steady bend: below 0 it runs straight on.
 */
export function measure(spec,surface,wheel=false){
 const S=surfaces[surface],out={},deg=180/Math.PI;
 const run=(c,input,sec,each)=>{for(let i=0;i<sec*100;i++){drive(c,typeof input==='function'?input(c):input,spec,surface);if(each?.(c,(i+1)/100))return true}};
 const rolling=kmh=>{const c=fresh();c.speed=kmh/3.6;run(c,none,.02);return c};
 {
  const c=fresh();out.sprint=NaN;let top=0;
  run(c,{...none,forward:true},70,(c,t)=>{const v=c.speed*3.6;if(v>=100&&!(out.sprint>0))out.sprint=t;top=Math.max(top,v)});out.top=top;
 }
 {const c=rolling(S.brake),from=c.km;run(c,{...none,back:true},30,c=>c.speed<.3);out.stop=(c.km-from)*1000}
 const steer=(v,more)=>({...none,...more,right:v,...(wheel?{wheel:v}:{})});
 let best=null;
 for(const v of wheel?WHEEL:[1]){
  // The driver holds the speed with the throttle, as in a long bend.
  const c=rolling(S.bend);let g=0,f=0,r=0,n=0;
  run(c,c=>steer(v,{forward:c.speed*3.6<S.bend?.6:false}),5,(c,t)=>{if(t<2.5)return;const [a,b]=work(c,spec,surface);g+=Math.abs(c.phys.ay);f+=a;r+=b;n++});
  if(!best||g/n>best.g)best={v,g:g/n,balance:(r-f)/n};
 }
 out.corner=best.g/9.81;out.balance=best.balance;
 {
  const c=rolling(S.sway);let tail=0;run(c,steer(best.v,{forward:true}),1);const from=c.dir;
  run(c,steer(best.v),1.5,c=>{tail=Math.max(tail,Math.abs(c.slip))});out.turned=Math.abs(c.dir-from)*deg;out.tail=tail*deg;
 }
 const slides=(from,first,sec,then,more)=>{const c=rolling(from);let most=0;const look=c=>{most=Math.max(most,Math.abs(Math.atan2(Math.sin(c.slip),Math.cos(c.slip)*Math.sign(c.speed))))};run(c,first,sec,look);run(c,then,more,look);return most*deg};
 out.gas=slides(Math.min(45,S.bend),steer(wheel?.5:1,{forward:true}),2.5,none,.3);
 out.hand=slides(Math.min(60,S.sway),steer(wheel?.5:1,{hand:true}),.45,none,1);
 return out;
}

/** What the driver may not like, and what one click does about it: slider -> how many times or how much more. */
export const wishes=[
 ['Aizmugure par maz met ārā',{tail:.15}],['Aizmugure par daudz met ārā',{tail:-.15}],
 ['Iet taisni, negriežas',{front:.03,rear:-.03}],['Iegriežas par asu',{front:-.03,rear:.02}],
 ['Par daudz saķeres',{grip:-.05}],['Par maz saķeres',{grip:.05}],
 ['Par ātru',{power:-.07}],['Par lēnu',{power:.07}],
 ['Stūre par asu',{quick:-.12,relax:.15}],['Stūre par lēnu',{quick:.12,relax:-.1}],
 ['Slikti bremzē',{boost:.06,brake:.05}],['Rokasbremze par vāju',{hand:.15,rear:-.01}]
];
export const bounded=(id,v)=>{const p=params[id];return Math.min(p.hi,Math.max(p.lo,Math.round(v*1000)/1000))};
/** The sliders after this wish. */
export function granted(spec,values,wish){
 const next={...values};for(const id in wish)next[id]=bounded(id,(next[id]??factory(spec,id))+wish[id]);return next;
}
