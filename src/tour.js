import {shops} from './places.js';
import {MISSIONS} from './missions.js';
// The guide of a new game: Marta, the navigator, says what to do and shows where things are. Only what she
// says and what has to be done, without any drawing; tour-mode.js shows it, tour-voices.js speaks it.
// Every line is recorded. A changed one needs a new recording, see tour-voices.js.

/** Kept under the setting `pamaciba`: the step where the player stopped, or this when all is told. */
export const SEEN='ja';
const pin=(...ids)=>ids.map(id=>shops.find(s=>s.id===id));

/** Two short ones during the story of the beginning, see story-mode.js. They go away by themselves. */
export const tips={
 race:{id:'race',text:'Čau, te Marta, tava navigatore. Gāze, bremze un stūre: pogas redzi šeit. Ja ieskrien krūmos, spied “Atpakaļ uz ceļa”.',
  keys:[['Gāze','W','rt','↑'],['Bremze','S','lt','↓'],['Stūre','A D','','‹ ›'],['Atpakaļ uz ceļa','R','down','Pauze']]},
 van:{id:'van',text:'Par to grāvi es klusēšu. Brauc uz zilgano punktu mazajā kartē. Pie veikala apstājies aplī un pagaidi, kamēr izkrauj alu.',keys:[]}
};

/** Told only while there are errands, see missions.js. The recording waits for them. */
const errands={id:'missions',text:'Te ir misijas. Aizved Veltai olas, un viņa samaksās. Tikai brauc maigi!',keys:[['Misijas','U','','Pauze']],light:'pause'};

/**
 * The steps in their order. `keys` are [what, the usual key, the usual gamepad button, touch button].
 * `until` is what the player has to do; without it the step goes on when the line has been said:
 *  'fast' 30 km/h, 'still' to stop, 'camera' another view, 'open' the panel `panel`, 'close' that panel.
 * `inside` steps are told in that open panel. Whoever closes it early goes on after them.
 * `light` is the id of what lights up on the screen, `pins` are the places the map flies to, and `go` leads to
 * the nearer one of these shops. `text` may be one line for each of them: then the line's own id is `id+shop`.
 */
export const steps=[
 {id:'hello',text:'Beidzot savs auto! Es esmu Marta, tava navigatore. Dod man divas minūtes, un es parādīšu, kas Priekulē kur atrodas.'},
 {id:'gas',text:'Sākam ar vienkāršo. Ieskrienies līdz trīsdesmit.',until:'fast',keys:[['Gāze','W','rt','↑'],['Stūre','A D','','‹ ›']],light:'speed'},
 {id:'brake',text:'Labi! Tagad bremzē, līdz auto stāv.',until:'still',keys:[['Bremze','S','lt','↓']]},
 {id:'camera',text:'Ar kameras pogu vari sēsties pie stūres vai skatīties no augšas. Pamēģini!',until:'camera',keys:[['Kamera','C','y','Pauze']],light:'pause'},
 {id:'map',text:'Tagad pats svarīgākais: karte. Atver to.',until:'open',panel:'map',keys:[['Karte','M','view','']],light:'radar'},
 {id:'garages',inside:'map',text:'Šeit ir tavas garāžas. Vietas pietiek četriem auto, par naudu var izbūvēt vēl.',pins:pin('garazas')},
 {id:'turbo',inside:'map',text:'Turpat blakus ir turbo darbnīca “Svilpe” un krāsotava “Pulveris”. Turbīna, izpūtējs, jauna krāsa, un rūsas vairs nav.',pins:pin('turbo','krasotava')},
 {id:'parts',inside:'map',text:'Arī sprauslas liek “Svilpe”, bet riepas maina “Ašās riepas” Baznīcas ielā.',pins:pin('turbo','riepas')},
 {id:'fuel',inside:'map',text:'Degvielu lej “Kings”, pilsētas dienvidos. Ar tukšu bāku tālu netiksi.',pins:pin('degviela')},
 {id:'gatis',inside:'map',text:'Ziemeļos strādā Gatis Čipotājs. Viņš čipo auto un mēra jaudu uz stenda.',pins:pin('gatis')},
 {id:'lots',inside:'map',text:'Un šie trīs ir auto plači. Tos tev atvērs uzvaras pār bosiem.',pins:pin('placis1','placis2','placis3')},
 {id:'mapEnd',inside:'map',text:'Mazs triks: uzspied kartē uz ceļa, un auto uzreiz būs tur. Tagad karti aizver.',until:'close',panel:'map',keys:[['Aizvērt','M','view','×']]},
 {id:'career',text:'Nauda nāk no sacīkstēm. Atver karjeru.',until:'open',panel:'career',keys:[['Melnais saraksts','O','up','Pauze']],light:'pause'},
 {id:'next',inside:'career',text:'Šeit redzi, cik sacīkstes vēl jāuzvar, lai nākamais boss ar tevi vispār runātu.',light:'nextBoss'},
 {id:'bosses',inside:'career',text:'Tas ir melnais saraksts. Deviņi bosi, un katrs jāuzvar divreiz. Balvā ir auto, jauns auto placis vai nauda.',light:'blacklist'},
 {id:'races',inside:'career',text:'Te ir parastās sacīkstes. Sāc ar Pirmo izaicinājumu, par pirmo uzvaru dod divsimt piecdesmit eiro.',light:'events'},
 {id:'shops',inside:'career',text:'Un šeit ir visas darbnīcas. Uzspied uz vienas, un kartē parādīsies zilgans punkts.',light:'shopList'},
 {id:'careerEnd',inside:'career',text:'Aizver karjeru, un aizbrauksim uz vienu no tām kopā.',until:'close',panel:'career',keys:[['Aizvērt','O','b','×']]},
 {id:'go',go:['gatis','turbo'],until:'open',panel:'shop',keys:[['Ieiet','E','x','']],text:{
  gatis:'Brauc uz zilgano punktu mazajā kartē. Tur ir Gata darbnīca. Apstājies aplī un nospied pogu ekrānā.',
  turbo:'Brauc uz zilgano punktu mazajā kartē. Tur ir “Svilpe”. Apstājies aplī un nospied pogu ekrānā.'}},
 {id:'shop',inside:'shop',text:'Lūk, šeit par naudu auto kļūst ātrāks. Apskaties cenas un brauc tālāk.',until:'close',panel:'shop',keys:[['Aizvērt','E','b','×']]},
 ...MISSIONS?[errands]:[],
 {id:'cars',text:'Un te tu tiec uz garāžām. Tur maini auto un gadalaiku. Ziemā naudu dod arī par driftu.',keys:[['Garāža','K','','Pauze']],light:'pause'},
 {id:'end',text:'Tas arī viss! Sāc ar Pirmo izaicinājumu. Ja kaut kas aizmirstas, mani atradīsi pauzes izvēlnē. Laimīgu ceļu!'}
];

/** Every spoken line: [id, text]. The file of a recording has the name of its id. */
export const lines=[...Object.values(tips),...steps,...MISSIONS?[]:[errands]].flatMap(s=>typeof s.text==='string'?[[s.id,s.text]]:Object.entries(s.text).map(([shop,text])=>[s.id+shop,text]));

/**
 * Where the guide is. `lasts(id)` tells the seconds a line takes. `from` is what the last game kept.
 * `now` is the step she is at, null at the end.
 * step(dt,{speed m/s, panel, shop, view, busy, x, z}) returns true when a step has begun, or begins to be said again.
 * `view` is any number that changes with the camera. While `busy`, or in a panel that has nothing to do
 * with the step, she is silent (any other `shop` than those of `go` too): `quiet` is true, and the step is said again from its beginning afterwards.
 */
export function tour(lasts,from=0){
 let i=Math.max(0,Math.min(steps.length-1,Math.trunc(Number(from))||0)),told=0,fresh=true,done=false,view=null,shop='';
 while(steps[i].inside)i--; // that panel is closed now
 const s={quiet:false,over:false,
  get at(){return i},
  get now(){return s.over?null:steps[i]},
  /** The shop a `go` step leads to. */
  get shop(){return steps[i].go?shop:''},
  get line(){const {id,text}=steps[i];return typeof text==='string'?[id,text]:[id+shop,text[shop]]},
  /** On without doing it, the button "Tālāk". */
  next(){if(!s.over)on()},
  step(dt,now){
   if(s.over)return false;
   const it=steps[i],here=now.panel||'';
   // Whoever leaves the panel has heard enough of it, and closing it is what the last of these steps asks for.
   if(it.inside&&here!==it.inside&&!here&&!now.busy){while(steps[i]?.inside===it.inside)i++;begin();return s.step(0,now)}
   if(it.until==='open'&&here===it.panel&&!now.busy&&(!it.go||it.go.includes(now.shop))){on();return s.step(0,now)}
   if(now.busy||here!==(it.inside||'')){s.quiet=true;fresh=true;return false}
   s.quiet=false;
   if(fresh){
    fresh=done=false;told=0;view=now.view;
    if(it.go&&!shop)shop=it.go.map(id=>shops.find(p=>p.id===id)).reduce((a,b)=>Math.hypot(b.x-now.x,b.z-now.z)<Math.hypot(a.x-now.x,a.z-now.z)?b:a).id;
    return true;
   }
   told+=dt;
   const v=Math.abs(now.speed),heard=told>=lasts(s.line[0]);
   // Who already does it still hears what it was: the line is said to its end.
   if(it.until==='fast'?v>=30/3.6:it.until==='still'?v<.5:it.until==='camera'&&now.view!==view)done=true;
   if(heard&&(done||!it.until)){on();return s.step(0,now)}
   return false;
  }};
 function begin(){fresh=true;told=0;if(i>=steps.length){i=steps.length-1;s.over=true}}
 function on(){i++;begin()}
 return s;
}
