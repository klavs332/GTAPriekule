// What the opponents shout while racing. Which moment it is follows from the order,
// the distance and the bumps; who says what is below. Players read this: Latvian only.
//  passed  the player overtook them      passing  they overtook the player
//  crash   the player hit something      side     door to door for a while
//  last    the last stretch              ahead    they lead by far     behind  the player does
export const lines={
 // Gatis in the race that begins the game, against the yellow Getz.
 Sākums:{
  passed:['Ei! Pastkastītes tik ātri nebrauc!','Labi, labi, es tikai vērtēju skatu!'],
  passing:['Čau, dzeltenais! Kastes ir manas!','Spaiņi nāk garām!'],
  crash:['Uzmanīgi, tas viss vēl jāatdod atpakaļ!','Getzam buferis bija pirms tam, ja?'],
  side:['Neskrāpē, krāsa pa spaiņiem maksā!','Paej malā, te mans līkums!'],
  last:['Tūlīt būs grants, turies!','Grants! Te es esmu mājās!'],
  ahead:['Tomas, ej jau pēc kastēm!','Getzs vai gājējs?'],
  behind:['Kas tam Getzam zem pārsega?!','Pagaidi, tur manas kastes aizbrauc!']},
 Mārtiņš:{
  passed:['Uzmanīgi, tā ir vēsture!','Ei, pagaidi, man vēl sūcējs izvilkts!'],
  passing:['Vecs vilks nāk garām!','Redzi? Karburators nemelo!'],
  crash:['To detaļu vairs neražo!','Uzmanīgi, tur vēl ķīlis tur!'],
  side:['Neelpo virsū, krāsa nolobīsies!','Logs vaļā? Tad dzirdi, kā skan īsts motors!'],
  last:['Finišs! Tikai neapdziesti, vecīt!','Vēl gabaliņš, turies, rūsa!'],
  ahead:['Kur tu paliki? Es jau iesildījos.','Es jau radio kasetei otru pusi uzliku.'],
  behind:['Pagaidi, man dzinējs jāiesilda!','Man tikai viens cilindrs gulēja!']},
 Velta:{
  passed:['Ei, jaunskungs, kur steiga?','Man frizūra, nevar tik strauji!'],
  passing:['Atvainojiet, frizieris gaida!','Sēdekļa sildītājs strādā, iet uz priekšu!'],
  crash:['Man ir gaisa spilveni, tev gan ne.','To es izstāstīšu veikalā.'],
  side:['Spoguli pievāc!','Te nav lielveikala stāvvieta!'],
  last:['Finišs un uz frizieri!','Tūlīt būšu klāt, matus neaiztieciet!'],
  ahead:['Es paspēšu vēl nagus uztaisīt.','Kur tu? Man jau kafiju ielēja.'],
  behind:['Automātiskā kārba domā, pagaidi!','Es tikai spogulī skatījos!']},
 Barons:{
  passed:['Interesanti. Tas nebija plānots.','Izbaudi. Es vēl neesmu sācis.'],
  passing:['Astoņi cilindri sveicina.','Paej malā, bērniņ.'],
  crash:['Rēķinu nosūtīšu.','Žogu es nopirkšu. Tevi arī.'],
  side:['Šī āda ir dārgāka par tavu auto.','Tuvāk nevajag, tu smaržo pēc dīzeļa.'],
  last:['Te beidzas tavs stāsts.','Finišs. Kā vienmēr, mans.'],
  ahead:['Spogulī tukšs. Priekulē klusums.','Es apstāšos uzpildīties. Divreiz.'],
  behind:['Neiespējami!','Kas tev tajā dīzelī iekšā?!']},
 Eduards:{
  passed:['Ei, man te aizmugurē olas!','Brauc, brauc, man bagāžnieks smags!','Es tikai pārnesumu meklēju!'],
  passing:['Universālis nāk! Paej malā!','Redzi, cik smuks man aizmugures logs?'],
  crash:['Man ir pārsēji, ja vajag!','To es ielikšu bagāžniekā. Pa daļām.'],
  side:['Neskrāpē, sieva redzēs!','Tev logs vaļā. Mūzika laba!'],
  last:['Finišs! Saldējums vēl nav izkusis!','Tūlīt klāt, turies!'],
  ahead:['Es piestāšu pēc kafijas, labi?','Kur tu paliki? Es jau garlaikojos.'],
  behind:['Uzgaidi, es ar ģimenes auto!','Labi, es iešu pa veikalu ceļu.']},
 Anda:{
  passed:['Ei, uzmanīgi ar manu ķirsi!','Nu labi, es tikai motoru sildīju!'],
  passing:['Quattro nāk garām!','Čau, čau, turies aizmugurē!'],
  crash:['Krāsa! Mana krāsa!','To pulēšu nedēļu, un tu man palīdzēsi!'],
  side:['Neskrāpē, tas ir ķiršsarkanais!','Tuvāk ne centimetru!'],
  last:['Finišs! Pieci cilindri, uz priekšu!','Vēl mazliet, ķirsīt!'],
  ahead:['Es tikmēr logus nomazgāšu.','Kur tu paliki? Man ķirši nogatavojās.'],
  behind:['Pagaidi, es otro pārnesumu meklēju!','Kas tev tur iekšā?!']},
 Ēriks:{
  passed:['Tomas, ķer viņu, es rēķinu!','Viens garām. Matemātika nesanāk.'],
  passing:['Viens pret divi, es taču teicu!','Čau! Pasveicini Tomasu!'],
  crash:['Tas bija mīnus viens buferis.','Ceļš ir pa labi! Vai pa kreisi. Nu, uz ceļa!'],
  side:['Tomas, spied no otras puses!','Mēs te trijatā neietilpsim!'],
  last:['Tomas, tagad vai nekad!','Finišs! Kurš maksā par alu?'],
  ahead:['Mēs tev atstāsim kādu aliņu.','Tomas, vai viņš vispār brauc?'],
  behind:['Tomas, tā ir tava vaina!','Viņš mūs abus... Tomas, tu guli?']},
 Tomass:{
  passed:['Tas neskaitās, es laboju kaklasaiti!','Nu nē, es taču skatījos spogulī!'],
  passing:['Melnais universālis nāk cauri!','Es pa priekšu, kā solīts!'],
  crash:['Ēri, tu nofilmēji? Vēlreiz!','Krūms bija nevainīgs!'],
  side:['Ēri, tas esi tu? Nē? Tad pamet malā!','Spoguli neaiztiec, tas ir jauns!'],
  last:['Gāzi grīdā, Ēri! Man vēl bagāžnieks pilns!','Es jau redzu finišu un alu!'],
  ahead:['Es tevi pagaidīšu mājās.','Var jau arī kājām, ja ātrāk.'],
  behind:['Ēri, dari kaut ko!','Kāds par šito atbildēs!']},
 Klāvs:{
  passed:['Ko? Kā? Vēlreiz!','Baudi, tas uz īsu brīdi.','Pie Gata biji, ja? Dzirdu!'],
  passing:['Mācies, kamēr rāda.','Sešas pannas sveicina!','Paldies, ka palaidi.'],
  crash:['Līkums tur ir jau simts gadu.','Priekulē žogus ceļ ātrāk, nekā tu lauz.'],
  side:['Šaurs te diviem. Bremzē tu.','Skaties uz ceļu, ne uz manu BMW!'],
  last:['Pēdējais posms. Te es nezaudēju.','Tagad pa īstam!'],
  ahead:['Spogulī tukšs. Smuki.','Es sānslīdē piebraukšu, citādi garlaicīgi.'],
  behind:['Kas tev tur zem motora pārsega?!','Labi, labi, es nāku!']},
 Gatis:{
  passed:['Tā ir mana programma! Atdod atpakaļ!','Bļāviens, pa daudz tev uzgriezu!','Brauc, brauc, tūlīt čeks iedegsies!'],
  passing:['1.9 TDI, dēliņ!','Dūmus redzi? Tas esmu es.','Golfs salikts, čau!'],
  crash:['To es taisīt nebraukšu!','Buferi atved pirmdien. Vai otrdien.','Hahā! Žogs arī bija čipots!'],
  side:['Dzirdi? Tā skan īsta turbīna.','Neraust, man durvis ar stiepli piesietas!'],
  last:['Tagad es ieslēdzu otro programmu!','Finišs! Turbīna, turies!'],
  ahead:['Es paspēšu pusdienas paēst.','Nu līdz manam golfam vēl tālu!'],
  behind:['Man palika pāri divas skrūves. Tagad zinu, no kā!','Pagaidi, kaut kas atskrūvējās!']},
 // The boss of the Līgo track.
 'E.Z':{
  passed:['Ko?! Uz manas trases?','Labi, vienu līkumu tev uzdāvināju!'],
  passing:['Ķer mālu!','Quattro sveicina!'],
  crash:['Riepu siena ir mīksta, es pārbaudīju!','Šis nav autobusu parks!'],
  side:['Te vieta ir tikai vienam!','Iekšpuse ir mana, vienmēr bijusi!'],
  last:['Vēl pēdējais līkums, turies!','Finišs, un tad kafija!'],
  ahead:['Tu vēl pirmajā aplī?','Putekļi jau nosēdās. Kur tu esi?'],
  behind:['Kas tev tur zem pārsega?!','Pagaidi, es te taču esmu boss!']}
};
export const locals={
 passed:['Hei, kas tas bija?','Labi, labi, redzēju!'],
 passing:['Pa kreisi! Es teicu, pa kreisi!','Čau, lēnais!'],
 crash:['Klusāk, kaimiņi guļ!','Tagad gan visi ir augšā.'],
 side:['Izslēdz tālās, es neko neredzu!','Turi savu pusi!'],
 last:['Finišs, un pa mājām!','Pēdējie metri, spied!'],
 ahead:['Tu aizmigi?','Pārāk tumšs tev, ja?'],
 behind:['Kas tas par raķeti?','Nākamreiz braukšu ar citu auto.']
};
/** Those who come from elsewhere for a drag. It lasts a quarter of a minute, so they share their lines. */
const guests={
 passed:['Hei, tā mēs nerunājām!','Kas tev tur iekšā?'],
 passing:['Paskaties, kā to dara pie mums!','Čau, Priekule!'],
 crash:['Tā bija mana josla!','Pa taisni, draugs, pa taisni!'],
 side:['Deguns pie deguna!','Slēdz, slēdz, ko tu gaidi!'],
 last:['Vēl mazliet!','Finišs! Gāzi grīdā!'],
 ahead:['Tu vispār izbrauci?','Es tevi pagaidīšu finišā.'],
 behind:['Pārnesums neiegāja!','Pagaidi, es vēl slēdzu!']
};
for(const name of ['Rihards','Lauma','Vilnis','Kristaps','Darjus'])lines[name]=guests;
export const voice=name=>lines[String(name).trim().split(/\s+/)[0]]||locals;
const QUIET=7,SHOWN=3.4;

/** step() gets what happened since the last call and returns {name,text} when someone speaks. */
export function chatter({random=Math.random,speaks=voice}={}){
 let quiet=4,clock=0,pending=null,ended=false,seen=null;
 const told=new Map(),rivals=new Map();
 const state=name=>{if(!rivals.has(name))rivals.set(name,{ahead:null,turned:0,side:0,far:0,calm:0});return rivals.get(name)};
 function say(name,moment){
  const list=speaks(name)[moment],key=name+moment,used=told.get(key)||[];
  let left=list.filter(l=>!used.includes(l));
  if(!left.length){left=list.filter(l=>l!==used.at(-1));used.length=0}
  const text=left[Math.min(left.length-1,Math.floor(random()*left.length))];
  told.set(key,[...used,text]);quiet=QUIET;pending=null;return {name,text,moment};
 }
 /**
  * `field`: race.field in the current order, `cars`: race.others(), `player`: the car,
  * `bump`: the hardest knock, `left`: metres to the finish.
  */
 return {step(dt,{field,cars,player,bump=0,left=Infinity}){
  clock+=dt;quiet=Math.max(0,quiet-dt);
  const me=field.findIndex(o=>o.me),want=[];
  field.forEach((o,i)=>{
   if(o.me)return;
   const s=state(o.name),ahead=i<me,car=cars.find(c=>c.name===o.name);
   // Two cars side by side change places all the time: wait until it has settled.
   if(s.ahead===null)s.ahead=ahead;
   if(ahead===s.ahead)s.turned=0;
   else if((s.turned+=dt)>.8){s.ahead=ahead;s.turned=s.far=0;if(clock>4)pending={name:o.name,moment:ahead?'passing':'passed',until:clock+3}}
   if(!car)return;
   const away=Math.hypot(car.x-player.x,car.z-player.z);
   s.calm=Math.max(0,s.calm-dt);
   s.side=away<4.5&&Math.abs(player.speed)>8?s.side+dt:0;
   s.far=away>130?s.far+dt:0;
   if(!s.calm&&s.side>1.3)want.push([3,o.name,'side']);
   if(!s.calm&&s.far>5)want.push([4,o.name,ahead?'ahead':'behind']);
  });
  if(pending&&clock>pending.until)pending=null;
  if(pending)want.push([0,pending.name,pending.moment]);
  // Only somebody near enough saw it.
  if(bump>4)seen=clock;
  if(seen!==null&&clock-seen<1.5){
   const near=cars.map(c=>[Math.hypot(c.x-player.x,c.z-player.z),c.name]).sort((a,b)=>a[0]-b[0])[0];
   if(near&&near[0]<120)want.push([1,near[1],'crash']);
  }else seen=null;
  const others=field.filter(o=>!o.me);
  if(!ended&&left<350&&others.length)want.push([2,others[0].name,'last']);
  if(quiet||!want.length)return null;
  const [,name,moment]=want.sort((a,b)=>a[0]-b[0])[0];
  if(moment==='last')ended=true;if(moment==='crash')seen=null;
  if(moment==='side'||moment==='ahead'||moment==='behind')Object.assign(state(name),{side:0,far:0,calm:25});
  return say(name,moment);
 },shown:SHOWN};
}
