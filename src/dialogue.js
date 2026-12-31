// Everything the people of the career say. Players read this, so it is all Latvian.
import {specs} from './specs.js';
/** One line of the list, never the same one twice running. */
export function pick(list,random=Math.random){
 let i=Math.floor(random()*list.length);
 if(list.length>1&&list[i]===pick.last)i=(i+1)%list.length;
 return pick.last=list[i];
}
export const bosses={
 arvids:{
  intro:['Šis auto ir vecāks par tavu apliecību. Un ātrāks par tavējo.','Mums abiem ir vecs auto. Vienīgā starpība ir šoferī. Un manējais ir skaistākā krāsā.'],
  win:['Nu bļāviens, mani apdzina iesācējs. Labi, plača vārti pie Kvantas ir vaļā.','Pie Kvantas atradīsi auto ar vairāk zirgiem. Šim trešais pārnesums jālūdz, nevis jāliek.'],
  lose:['Vecais Twingo vēl var! Brauc vien savus ķieģeļus tālāk.','Es pa ceļam vēl avīzi izlasīju.']},
 velta:{
  intro:['Man pēc desmit minūtēm frizieris, tāpēc ātri.','Rozā ir ātrākā krāsa. Drošības jostu tev vajadzēs.'],
  win:['Velc kārti. Ja trāpīsi atslēgas, Civic nepārkrāso, tas ir mans tonis.','Frizieri nokavēju un sacīksti zaudēju. Laba diena.'],
  lose:['Čau, es uz frizieri! Vēl pat paspēju pēc piparkūkām.','Tu brauc kā mans vīrs. Viņš iet kājām.']},
 barons:{
  intro:['Tomass: Pieci litri, astoņi cilindri. Tavs dīzelis man ir kabatas lampiņa.','Tomass: Visi pārējie sarakstā strādā pie manis. Viņi tikai to nezināja.'],
  win:['Tomass: Neticami. Uzvalks netīrs, mersis tavs.','Tomass: Labi. Priekule tagad ir tava. Es braucu uz Liepāju ar autobusu.'],
  lose:['Tomass: Es pat gaisa kondicionētāju neizslēdzu.','Tomass: Nāc, kad būs vēl četri cilindri. Alus paliek pie manis.']},
 ralfs:{
  intro:['Priekules karalis? Vaiņodē tas skaitās tūrists.','Trīs apļi pa centru. Pie stacijas nebremzēju, tur mani jau pazīst.'],
  win:['Labi, Priekulē tomēr māk braukt. Skaidrītei gan to nesaki.','Es paslīdēju. Trīs apļus pēc kārtas. Nauda tava.'],
  lose:['Priekule ir uz to pusi, četri kilometri. Ceļu zini.','Vaiņodē zaļā gaisma ir īsāka. Pierod.']},
 skaidrite:{
  intro:['Tomātus aplaistīju, kaķi pabaroju. Man ir tieši desmit minūtes.','Pensija maza, bet astoņi cilindri lieli.'],
  win:['Nu re, un es vēl siltumnīcas durvis atstāju vaļā. Nauda tava.','Labi brauci. Aizved Komandierim burciņu gurķu, ja panāksi.'],
  lose:['Mans kaķis pāri ceļam iet ātrāk.','Atbrauc rudenī, kad kartupeļi būs norakti. Tad došu tev priekšroku.']},
 komandieris:{
  intro:['No šejienes kādreiz cēlās lidmašīnas. Tagad ceļos es.','Divarpus tonnas un tūkstotis trīssimt zirgu. Atkāpties vari tagad.'],
  win:['Ziņoju: Vaiņode kritusi. Pilsēta ir tava.','Brīvi! Pirmo reizi divdesmit gados kāds izbrauca no Vaiņodes ātrāk par mani.'],
  lose:['Uz vietas soļos marš! Tu jau tāpat stāvi.','Pacelšanās neizdevās. Atpakaļ uz angāru.']},
 diena:{
  intro:['Brauciens godīgs, balva maza, prieks liels.','Kas pēdējais, tas visiem pērk kafiju.'],
  win:['Labi, labi, nauda tava. Kafiju gan mēs paši.','Tu to pa īstam? Dienas laikā?'],
  lose:['Man kapučīno, paldies.','Nekas, rīt atkal diena.']},
 eduards:{
  intro:['Šitais? Šitais ir universālis, te ģimene brauc. Bet tevi es apdzīšu arī ar bērnu krēsliņu.',
   'Brauksim ātri, man bagāžniekā saldējums kūst.'],
  win:['Nu labi, labi. Man vienkārši bagāžnieks bija pilns ar kartupeļiem.','Tu uzvarēji, bet ledusskapi gan tu ar savējo nepārvedīsi.'],
  lose:['Redzi? Universālis! Un vēl vieta skapim paliek.','Es pat radio nepagriezu klusāk.']},
 anda:{
  intro:['Smuks ķirsis, ja? Tikai neaiztiec, tikko nopucēts.','Tev ir viss tas jaunais. Man ir pieci cilindri un četri riteņi, kas velk.'],
  win:['Labi, velc kārti. Izvilksi manu ķirsi, pucē viņu katru svētdienu!','Quattro man pietika, laimes gan ne. Tagad tava kārta vilkt.'],
  lose:['Ķirši nogatavojas ātrāk, nekā tu brauc.','Paklausies, kā skan pieci cilindri. No aizmugures tev labi dzirdams.']},
 dubults:{
  intro:['Man uz šo uzvalku nedrīkst uzkrist ne piliens. Tāpēc tu paliksi aizmugurē.','Radari mani pazīst. Es viņiem katru reizi pamāju, viņi man uztaisa bildi.'],
  win:['Labi, velc. Varbūt tiksi pie mana universāļa. Man ir cits.','Tas neskaitās, es bildēs vienmēr aizveru acis.'],
  lose:['Es jau alu atvēru, kamēr tevi gaidīju.','Tavā bildē redzams tikai ceļš. Tu vēl nebiji atbraucis.']},
 eriks:{
  intro:['Tomass tevi palaida garām. Es rēķināju, ka tā būs.','Viens pret vienu. Rēķināt proti?'],
  win:['Matemātika nesanāk. Pārrēķināšu mājās.','Labi, viens nulle. Tomasam nestāsti.'],
  lose:['Es taču teicu, ka esmu izrēķinājis.','Atbrauc vēlreiz. Es atstāšu kalkulatoru mājās.']},
 klavs:{
  intro:['Aizmugures piedziņa, sešas pannas un nekādas žēlastības.','Es šitos līkumus zinu labāk nekā savu dzīvokli.','Vispirms drifts pie Brāļu kapiem, tad divi sprinti pa granti. Pēc kārtas un bez pīppauzes.'],
  win:['Nu nē... Tu to auto pie Gata taisīji, ja? Man viņš noteikti ielika lēnāku programmu.','Labi, tu esi ātrs. Savu BMW atdošu tikai tad, ja izvilksi atslēgas, bet Ziemeļu vārtos stāv tādi paši. Un uzmanies no Barona.'],
  lose:['Aizbrauc uztaisi auto un tad runāsim.','Es spogulī tevi redzēju. Vienu brīdi. Sākumā.']},
 gatis:{
  intro:['Es tavu auto čipoju, es zinu visas tavas vājās vietas.','Tas alus bija labs. Ar tavām atslēgām garšos vēl labāk.','Trīs sprinti pēc kārtas, un visus braukšu ar Golfu. To programmu es nevienam nerādu.','Golfs beidzot ir salikts. Paliek pāri divas skrūves, bet iet zvērā.'],
  win:['Bļāviens! Mani apdzina ar manu pašu programmu!','Labi, velc kārti. Ja trāpīsi S4 atslēgas, divas skrūves ir cimdu nodalījumā. Un uzmanies no Klāva.'],
  lose:['Nu līdz manam golfam vēl tālu.','Tu brauci? Es domāju, ka tu stāvi.','Atbrauc uz čipu, citādi šitas nav nopietni.']},
 dragi:{
  intro:['Četrsimt metri, divas joslas, viena balva. Tiekam galā ātri.','Es te esmu tikai caurbraucot. Ar tavu naudu.','Dzirdēju, ka Priekulē kāds brauc. Tu esi tas kāds?'],
  win:['Tik tālu braucu, un tāds kauns.','Labi, nauda tava. Mājās teikšu, ka lija.'],
  lose:['Paldies, būs degvielai mājupceļam.','Šo ceļu es atcerēšos. Tevi ne tik ļoti.']},
 // The people who wait beside the road.
 ielas:{
  intro:['O, beidzot kāds apstājās! No šejienes četrsimt metri taisni. Brauksim?','Smuka mašīna. Bet cik viņa iet? Pārbaudīsim.','Es te stāvu jau stundu, un neviens neuzdrošinās. Nauda kabatā, ceļš tukšs.','Likmi maksāju par katru savu zirgspēku. Rēķini pats.','Policija tikko aizbrauca. Mums ir kādas divdesmit sekundes, tieši pietiks.'],
  win:['Nu bļin! Še nauda, un nevienam nestāsti.','Godīgi. Par katru zirgspēku samaksāts.','Labi, tu esi ātrāks. Šodien.'],
  lose:['Es taču teicu, ka viņa iet!','Es te stāvēšu arī rīt. Atbrauc ar kaut ko ātrāku.','Paskaties darbnīcā, kas tur tev zem pārsega guļ.']},
 radari:{
  intro:['Šodien ātrumu mēra, bet sodu neraksta. Pirmo reizi mūžā.','Radaram pie finiša vienalga. Tas skaita, cik ātri tu brauci garām.','Mašīnā viss piesprādzēts? Labi. Smaidi, tevi bildēs.'],
  win:['Tik daudz bilžu, un nevienu nevar likt pie sienas.','Labi, nauda tava. Bildes atsūtīšu pa pastu.'],
  lose:['Radars tevi gandrīz nepamanīja.','Skaista bilde! Žēl, ka tu tajā stāvi uz vietas.']},
 izkrisana:{
  intro:['Trīs apļi, četri auto. Kas pēdējais pār līniju, tas brauc mājās.','Te nevajag būt pirmajam. Vajag nebūt pēdējam. Līdz trešajam aplim.','Depo vilcieni vairs nestāv. Toties pēdējais te vienmēr izkāpj.'],
  win:['Visi izkrita, tu paliki. Nauda tava.','Labi, tu esi pēdējais. Šoreiz tas skaitās labi.'],
  lose:['Pēdējais vagons atkabināts.','Tev bija jāapdzen tikai viens. Tikai viens!','Pietura “Izkrišana”. Lūdzu, izkāpiet.']},
 parka:{
  intro:['Trīs apļi ap kvartālu. Pēdējais katrā aplī iet mājās kājām.','Četri stūri, četri auto. Līdz finišam tiks viens.'],
  win:['Visi izkrita, tu paliki. Nauda tava.','Labi, tu esi pēdējais. Šoreiz tas skaitās labi.'],
  lose:['Parkā ir soliņš. Pagaidi tur, kamēr pārējie pabeidz.','Tev bija jāapdzen tikai viens. Tikai viens!','Kvartāls turpinās, bet bez tevis.']},
 lideris:{
  intro:['Trases nav. Kur es griežu, tur tu brauc. Ja redzi.','Kurš ved pirmais, to izlozēsim. Ko viens sakrāj, to otrs dedzina.','Karti vari mest ārā. Skaties uz maniem lukturiem.'],
  win:['Labi, tu brauc, es sekoju. Nauda tava.','Kur tu pazudi? Es vēl meklēju to pagriezienu.'],
  lose:['Es pagriezos, tu ne. Tā arī viss beidzās.','Spogulī tevi vairs neredzēju. Pat gaismas ne.','Nākamreiz ņem līdzi navigāciju.']},
 drifti:{
  intro:['Te neviens nesteidzas. Te visi brauc sāņus.','Punktus dod par dūmiem pie sienas. Par sienu punktus nedod.','Riepas vecas? Labi. Pēc šitā būs vēl vecākas.'],
  win:['Labi, nauda tava. Man tāpat jābrauc pēc riepām.','Tu brauc sāņus labāk nekā es taisni.','Skaisti! Siena vēl kūp, un tiesnesis arī.'],
  lose:['Tas nebija drifts, tu vienkārši netrāpīji līkumā.','Vairāk gāzes, mazāk domāšanas!','Redzēji, cik tuvu sienai es biju? Es ne, dūmi traucēja.']},
 driftiIela:{
  intro:['Te barjeru nav. Ir ceļš, grants un kaimiņu žogi.','Sāc pa asfaltu un met pa kreisi. Tālāk viss ir grants.','Punktus dod par leņķi un ātrumu. Par žogu punktus nedod.'],
  win:['Labi, nauda tava. Putekļi vēl nav nosēdušies.','Tu pa granti brauc sāņus labāk nekā es taisni.'],
  lose:['Tas nebija drifts, tu vienkārši netrāpīji līkumā.','Vairāk gāzes, mazāk domāšanas!','Garāku driftu vajag. Pa vienam metram nekrāj.']},
 driftiJudi:{
  intro:['Te ir tikai mežs, grants un daži līkumi, ko neviens nav taisnojis.','Asfalta nebūs. No starta līdz finišam viss ir grants.','Punktus dod par leņķi un ātrumu. Par kokiem punktus nedod.'],
  win:['Labi, nauda tava. Putekļi vēl nav nosēdušies.','Tu pa granti brauc sāņus labāk nekā es taisni.'],
  lose:['Tas nebija drifts, tu vienkārši netrāpīji līkumā.','Vairāk gāzes, mazāk domāšanas!','Garāku driftu vajag. Pa vienam metram nekrāj.']},
 ligo:{
  intro:['Šitā ir mana trase. Te katrs akmens mani sveicina vārdā.','Asfalts ir tiem, kas nemāk braukt. Četri apļi, un tu mani redzēsi tikai startā.','Logu tīrītāju ieslēdz uzreiz. Aiz manis līst māls.','2.2 turbo, pieci cilindri. Kad viņš iepūš, tu dzirdi tikai to un akmeņus.'],
  win:['Nevar būt. Divdesmit gadus te neviens... Spied roku!','Labi, trase šodien ir tava. Rīt atkal mana.'],
  lose:['Pēc putekļiem redzēji, kur es braucu?','Mazgātava ir pilsētā. Tev tagad noderēs.','Brauc vēlreiz. Man dubļusargi vēl sausi.']},
 nakts:{
  intro:['Gaismas ieslēgtas, telefoni izslēgti. Kas pirmais, tam nauda.','Pa kluso, ja? Cik nu kluss tas dīzelis ir.','Ja kāds prasa, mēs braucam pēc piena.'],
  win:['Turi savu naudu un pazūdi, kamēr kaimiņi neceļas.','Kas tu tāds esi? Labi, nesaki.'],
  lose:['Brauc gulēt, rīt skola.','Nākamreiz ieslēdz tālās, varbūt redzēsi mani.']}
};
/** The errand with the eggs: Velta in the yard, the shop, and what she bakes, by grade in missions.js. */
export const eggs={
 ask:['Velta: Viesi jau brauc, bet tortei nav nevienas olas. Aizšauj uz Kiwi!','Velta: Turp brauc, kā gribi. Atpakaļ brauc tā, it kā blakus sēdētu mana mamma.','Velta: Trīsdesmit olas, un ātri! Kiwi tūlīt slēdz ciet.'],
 load:['Pārdevēja: Trīsdesmit, šorīt dētas. Piesprādzē, es nejokoju.','Pārdevēja: Pēdējā palete! Līkumos pieturi ar elkoni.','Pārdevēja: Veltai? Tad brauc lēnām, viņa saskaitīs.'],
 spilt:['Uz sēdekļa ir omlete, bet bez pannas. Atpakaļ uz Kiwi pēc jaunas paletes!','Trīsdesmit no trīsdesmit. Saplēstas. Kiwi vēl ir viena palete!'],
 name:{3:'Torte',2:'Pankūkas',1:'Omlete'},
 3:['Velta: Torte būs trīs stāvos! Tu brauc maigāk, nekā mans frizieris ķemmē.','Velta: Gandrīz visas veselas! Pirmais gabals tev, un rozīte arī.','Velta: Redz, var arī bez lidošanas. Nāc sešos, torte būs galdā.'],
 2:['Velta: Tortei par maz, bet pankūkām gana. Ievārījumu ņemsim zemeņu.','Velta: Puse ir, puse bija. Nekas, cepšu pankūkas.'],
 1:['Velta: Tu man atvedi omleti. Paldies, vismaz jau sakulta.','Velta: Omlete ar čaumalām. Vīrs apēdīs, viņš neko nejautā.'],
 late:{2:['Velta: Olas skaistas, bet viesi jau sēž pie galda. Tortes vietā būs pankūkas.'],1:['Velta: Viesi jau aizgāja. Nāc iekšā, uztaisīšu tev omleti.']},
 civic:['Velta: Ar manu Civic? Nu tad skaidrs, kāpēc veselas. Rozā auto visi laiž pa priekšu!']
};
export const police={
 call:['Kāds kaimiņš piezvanījis. Policija brauc!','Vecmāmiņa Brīvības ielā nevar gulēt. Policija ir ceļā!'],
 seen:['Policija: Dīzeli dzirdējām jau Vaiņodē. Apturiet auto!','Policija: Lūdzu, apstājieties! Nu lūdzu!','Policija: Šim Superb ir četri simti zirgu. Kur tu brauksi?'],
 escaped:['Aizmuki! Viņi aizbrauca pēc kafijas.','Policija tevi pazaudēja. Rācijā kāds lamājas.','Tīrs gaiss! Tagad brauc kā pensionārs.'],
 caught:['Labvakar! Dokumentus, apliecību un paskaidrojumu.','Cik ātri braucāt? Mēs arī nezinām, netikām līdzi.','Nakts sacīkstes? Nē? Un tie pārējie arī tikai pēc piena?'],
 map:'Pa karti no policijas neaizbēgsi.'
};
export const gatis={
 sick:['Dators rāda pilnu lapu ar kļūdām. Vispirms aizbrauc pie Svilpes.','Slimam motoram es programmu nelieku. Salabo, tad runāsim.','Te nav ko čipot, te ir ko glābt.'],
 busy:['Šodien netieku, atbrauc vēlāk.','Man pašam golfs izjaukts.','Man tagad pusdienas. Kotletes atdziest.','Dators atjauninās. Trešo stundu.',
  'Vads kaut kur pazudis, meklēju. Pabrauc riņķī.','Tikko rokas nomazgāju. Vēlāk.'],
 still:['Es taču teicu, vēlāk!','Vēl neesmu ticis. Uzpīpē.','Golfs joprojām izjaukts.'],
 hello:['Nu, ko darīsim ar šito?','Liec uz stenda, paskatīsimies, vai vispār velk.','Eļļu kad mainīji? Nesaki, negribu zināt.'],
 moods:['Garīgais: slikts. Labāk nejokot.','Garīgais: tā, vidēji. Kafija bija vāja.','Garīgais: labs. Golfs no rīta aizgāja ar pirmo reizi.'],
 /** Once for each car, after its first program: what should happen at the red line. */
 asks:{petrol:'Vēl viens jautājums, un prasu tikai vienreiz: gribi hardcut vai liesmas?',diesel:'Vēl viens jautājums, un prasu tikai vienreiz: hardcut gribi vai lai griežas gludi?'},
 decided:{liesmas:['Būs liesmas! Pie benzīntanka gāzi labāk neatlaid.','Liesmas ierakstītas. Aizmugurējam buferim pasaki paldies jau tagad.'],
  hardcut:['Hardcut iekšā! Pie sarkanās zonas skanēs kā ložmetējs.','Ierakstīts. Kaimiņi domās, ka atkal šauj salūtu.'],
  gluds:['Gludi, tātad gludi. Kā taksometrs, tikai ātrāks.','Labi, bez trokšņa. Vecmāmiņa priecāsies.']},
 worse:'Iepriekšējā programma bija labāka? Nu, tā gadās.',
 /** What he says to a remap of `n` per cent. */
 remap:n=>n<=7?'Šodien kaut kā neiet, būs labi tāpat.':n<=10?'Nu tagad jau kaut cik kustēsies.':n<=12?'Šodien man labs garīgais, uzgriezu kārtīgi.':'Bļāviens, šitais tagad ies zvērā! Par turbīnu neatbildu.',
 /** The same for Stage 2, 30 to 45 per cent. */
 stage2:n=>n<=33?['Trīsdesmit ar astīti. Dators nobijās, es arī.','Nu, Stage 2, bet tāds diētiskais. Vainīga kafija.','Vairāk negāja, kaimiņš sāka zvanīt pašvaldībai.']
  :n<=37?['Normāli! Tagad vecmāmiņas pie veikala pašas pāriet uz otru pusi.','Šitais jau rauj tā, ka brilles paliek pie iepriekšējā stabiņa.','Labs vidējais. Kā kotletes trešdienā, bet ar dūmiem.']
  :n<=41?['Oho! Sajūgam es jau pateicu ardievas tavā vietā.','Tagad piesien bērnu krēslu, suni un pats sevi.','Šitā programma latviski saucas “Dievs, stāvi klāt”.']
  :n<=44?['Bļāviens! Laptops smird pēc deguma, tātad izdevās!','Es uzgriezu, paskatījos un pārmetu krustu. Brauc, kamēr neesmu pārdomājis.','Ar šito līdz Liepājai desmit minūtes, atpakaļ ar evakuatoru.']
  :['ČETRDESMIT PIECI! Zvani mammai, zvani mācītājam, zvani riepu servisam!','Četrdesmit pieci! Tādu skaitli es redzēju tikai uz sava asinsspiediena aparāta.'],
 /** Lines that fit a car with this much more power than it left the factory with. */
 dyno:gain=>gain<.045?['Nu līdz manam golfam vēl tālu.','Vēl bišķi var uzgriezt.']
  :gain<.125?['Vēl bišķi var uzgriezt.','Šitais jau iet lopā!','Nu līdz manam golfam vēl tālu.']
  :gain<.195?['Šitais jau iet lopā!','Bļāviens, iet zvērā!','Vēl bišķi var uzgriezt.']
  :gain>=.4?['Stends grib algas pielikumu.','Es šito neesmu taisījis. Ja kāds prasa, tu mani nepazīsti.','Man rullīši kūp, tev riepas kūp, viss pēc plāna.']
  :['Bļāviens, iet zvērā!','Tev turbīna drīz aizies pa gaisu.','Kas tas par sprāgoni?','Šito es laikam pa daudz sačipoju.']
};
/** The lines that suit this engine: no diesel or smoke for a petrol car, nothing about eight cylinders for a six,
 *  and what is said of the Mercedes only to the Mercedes. */
export function suits(list,{fuel,cylinders,displacement}={}){
 const good=list.filter(l=>!(fuel==='petrol'&&/dīze|dūm/i.test(l))&&!(cylinders!==8&&/^astotniek/i.test(l))&&!(displacement!==4.966&&/mersedes|štutgart|rūpnīcas kompresors/i.test(l)));
 return good.length?good:list;
}
export const shops={
 dome:{hello:['Kārtīgs numurs ir puse no auto. Ko rakstīsim?','Rakstiet lieliem burtiem, brilles atstāju mājās.','Vārdu, iesauku, sievas dzimšanas dienu? Rindas nav, domājiet mierīgi.'],
  sold:['Reģistrēts! Zīmogs vēl slapjš, neaiztieciet.','Gatavs. Tagad jūs pazīs visa Saules iela.','Pieskrūvēts. Veco numuru nodevām muzejam.']},
 placis:{hello:['Viens īpašnieks, vecmāmiņa, brauca tikai uz baznīcu. Un uz dragu.','Skaties, bet ar pirkstu nebaksti. Lakojums vēl nav nožuvis.','Nobraukums īsts. Es pats to uzrakstīju.'],
  sold:['Ķīlas zīme jau bagāžniekā, atpakaļ neņemu!','Ja kaut kas grab, uzgriez radio skaļāk.','Labs auto. Man pat mazliet žēl.'],trial:['Viena minūte par 50 eiro. Gumijas nededzini!','Atslēgas iedošu, bet savējo atstāj man ķīlā.'],closed:['Vārti ciet.','Šeit tev vēl nepārdod.']},
 turbo:{hello:['Dzirdi, kā svilpj? Tas nav vējš, tas ir pieprasījums.','Vecā turbīna? Tā der par puķupodu.'],
  sold:['Ielikts! Tagad svilpj tā, ka suņi rej līdz pat Kalētiem.'],have:['Tev jau stāv labākā, kas man bija. Otru klāt nelikšu.']},
 hibrids:{sold:['Hibrīds iekšā! Kamēr viņš iegriežas, paspēj apēst bulciņu, bet tad turies.','Šitas gliemezis ir lielāks par manu galvu. Tagad brauc pie Gata.']},
 lielsprauslas:{hello:['Astotniekam ar benzīnu? Ir man viens komplekts, lej kā ugunsdzēsēji.','Parastās jau ir? Tad paliek lielās. Lej kā ugunsdzēsēji.'],have:['Lielās jau stāv. Lielākas ir tikai Priekules ūdenstornim.'],
  sold:['Lielās sprauslas iekšā. Bākas rādītāju labāk aizlīmē.','Šitās lej tā, ka degvielas uzpildē tev uzklās sarkano paklāju.']},
 kompresors:{hello:['Astoņi cilindri un nevienas turbīnas? Tam man plauktā stāv rūpnīcas kompresors.','Mersedess! Šim der tas, kas svilpj no siksnas.','Astotnieks bez turbīnas? Tad liekam kompresoru uz siksnas.'],
  sold:['Kompresors vietā, siksna uzvilkta. Spied gāzi un klausies, kā gaudo.'],have:['Kompresors jau gaudo. Labāku pat Štutgartē nedos.','Kompresors jau gaudo. Otru zem motora pārsega vairs nevar iespiest.']},
 izputejs:{hello:['Turbīnas tev nav, bet trubu gan varu iztaisnot.'],sold:['Klusinātāju atstāj man, būs puķupods. Kaimiņiem pasaki, ka tas pērkons.','Taisna truba, nekā lieka. Tagad tevi dzirdēs pirms ierauga.'],
  off:['Vecais atpakaļ vietā. Taisno pataupīšu, tu vēl atnāksi.']},
 konuss:{sold:['Konuss vietā. Vecā filtra kaste derēs putnu būrim.','Uzskrūvēts. Tikai neaizbrauc garām vistām ar vaļēju gāzi, iesūks.']},
 pilnpiedzina:{sold:['Tagad velk visi četri. Sniegā brauksi garām tiem, kas rok bedri.','Kardāns ielikts, Haldex ielikts. Viena skrūve palika pāri, bet tā nav no šī auto.']},
 blokets:{sold:['Kastīte ielikta. Haldex tagad domā, ka vienmēr ir ziema.','Tagad aizmugure velk visu laiku, nevis tad, kad viņai ienāk prātā.']},
 // Weight and suspension, at the turbo workshop.
 salons:{sold:['Aizmugures sēdekļi ārā. Sievasmāte tagad brauks ar autobusu.','Paklāji un vate ārā. Tagad dzirdēsi katru Priekules bedri.']},
 kausi:{sold:['Kausi ieskrūvēti. Izkāpt būs grūtāk nekā iekāpt.']},
 stikli:{sold:['Plastmasa vietā. Ar sniega lāpstiņu gan neskrāpē.']},
 karbons:{sold:['Karbons uzlikts. Pārsegu tagad var pacelt ar vienu pirkstu, bet vējā turi ar abām rokām.']},
 atsperes:{sold:['Atsperes iekšā. Muguru pie ārsta pieraksti pats.']},
 amortizatori:{sold:['Sporta piekare ielikta. Tagad līkumā krīt tikai kafija, nevis auto.']},
 koilas:{sold:['Koilas iekšā! Zemāk par kaķi vai augstāk par sētu, griez, kā gribi.','Ieskrūvētas. Ja gribi citu augstumu, brauc pie manis, atslēga ir tikai man.']},
 kluci:{sold:['Sporta kluči vietā. Tagad pirms līkuma pietiks ar īsāku gabalu.']},
 balanss:{sold:['Balanss ielikts. Griez uz priekšu, ja pakaļa nemierīga, vai uz aizmuguri, ja auto negrib griezties.']},
 bremzuDiski:{sold:['Lielie diski uzlikti. Tikai paskaties spogulī, vai tas aiz tevis arī paspēs nobremzēt.']},
 stabilizatori:{sold:['Stabilizatori pievilkti. Griez uz priekšu, ja pakaļa nemierīga, vai uz aizmuguri, ja auto negrib griezties.']},
 sprauslas:{hello:['Sprauslas kā dušā: ja pil, tad slikti, ja smidzina, tad labi.','Lej, lej, dīzeļa nekad nav par daudz.'],
  sold:['Gatavs! Ja dūmo melns, tad strādā.','Gatavs! Tagad smidzina tik smalki, ka varētu puķes laistīt.'],have:['Sprauslas jau ir jaunas. Vairāk caurumu tur nav kur likt.']},
 krasotava:{hello:['Gatis: Nu, ko krāsosim? Riepas neskaitās.','Gatis: Trešdienās čipoju, pārējā laikā slēpju rūsu.','Gatis: Elpot vari, bet ne pārāk dziļi.'],
  sold:['Gatis: Gatavs! Divas stundas nepieskaries. Un nelaid klāt baložus.','Gatis: Spīd tā, ka kaimiņš prasīs, cik dabūji par veco.','Gatis: Trīs kārtas krāsas un viena muša. Muša par brīvu.'],
  rust:['Gatis: Rūsu izgriezu, dzelzi iemetināju. Tagad magnēts atkal turas.','Gatis: Caurums bija tik liels, ka atradu tur savu desmitnieku.','Gatis: Slīpēju, līdz sākās gaiss. Tad ieliku jaunu skārdu.'],
  // For the Passat B6, whose rust comes back within a day: at the counter, after the repair, and when it is brown again.
  rotten:['Gatis: Ak, Passat! Krāsot varu, bet rūsai krāsa garšo.','Gatis: Lēnām ver durvis. Citādi paliks rokā.','Gatis: Tev te drīz būs pastāvīgā klienta atlaide. Joks, nebūs.'],
  again:['Gatis: Gatavs! Nofotografē šodien, rīt atkal būs brūns.','Gatis: Izgriezu rūsu, un palika stūre un numurs. Pārējo uzmetināju.','Gatis: Šis Passat rūsē ātrāk, nekā es metinu. Rīt tiekamies!'],
  back:['Passat atkal ir sarūsējis! Gatis jau silda metināmo','Pagāja diena, un Passat atkal ir sarūsējis','Kaut kas nokrita. Passat atkal ir sarūsējis!'],
  kit:['Gatis: Buferi vietā! Vecos atdevu kaimiņam žogam.','Gatis: Jauna seja! Tagad pat pie veikala skatīsies.','Gatis: Trīs skrūves palika pāri. Tā tam jābūt.'],
  plain:['Gatis: Rūpnīcas buferi atkal vietā. Tavus nolieku plauktā.'],
  bigger:['Gatis: Lielie diski iekšā! Gumijas palika tik, cik sviesta uz maizes.','Gatis: Smuki! Tikai bedrēm brauc apkārt.'],
  smaller:['Gatis: Mazie diski iekšā. Gumijas tagad pietiks visām bedrēm.','Gatis: Mazs disks, bieza riepa. Mīksti kā dīvānā.'],
  usual:['Gatis: Vecos diskus nopūtu no putekļiem un uzliku atpakaļ.'],
  stickers:['Gatis: Uzlīmēts! Burbuļus izspiedu ar bankas karti.','Gatis: Smuki! Ar liesmām auto uzreiz izskatās ātrāks.','Gatis: Turas kā pielīmēts. Nu, ir jau arī pielīmēts.'],
  peeled:['Gatis: Noplēsu. Līme nost, krāsa vesela.'],
  neon:['Gatis: Gatavs! Tagad bedres redzēsi vismaz krāsās.','Gatis: Naktī spīdēs kā diskotēka Paplakā.','Gatis: Vadus notinu ar zilo lenti. Tā tur visu.']},
 riepas:{hello:['Ašās riepas! Mainām ātri, vecās ripo mājās pašas.','Protektors tev kā vectēvam mati: atmiņā vēl ir.','Starp tevi un grāvi ir četras plaukstas gumijas. Uz tām netaupi.'],
  sold:['Uzmontēts un nobalansēts. Tagad līkumi paši lūdzas.','Gatavs! Bremzē vēlāk, bet ne vēlāk par grāvi.'],have:['Šitās tev vēl labas. Bet plauktā man ir arī citas.','Atkal tu? Riepas taču nav bulciņas.'],
  snow:['Radzes iekšā! Uz dīķa ledus tagad turies labāk nekā pīle.','Radzes stāv. Pa virtuves grīdu gan nebrauc.'],off:['Pārliku. Otras stāv plauktā, neviens neaiztiks.','Pārmests! Naudu neņemu, bet kafiju gan.']},
 degviela:{hello:['Dīzelis, kafija, hotdogs. Hotdogu neiesaku.','Pilnu? Pilnu, saprotu.'],
  sold:['Paldies! Kvīti vajag? Es arī domāju, ka nevajag.'],have:['Bāka jau pilna. Kabatās neleju.'],
  credit:['Naudas nav? Labi, desmit litri uz krīta. Bet Gatim nesaki.']}
};
