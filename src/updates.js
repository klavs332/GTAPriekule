// Kas jauns: jaunākā versija augšā. Spēlētāji šo sarakstu redz spēlē, tāpēc viss
// ir latviski un vienkāršiem vārdiem. Pirms katras izlaišanas pievieno jaunu ierakstu.
//   title    viens teikums par galveno
//   changes  sadaļas: [virsraksts, rinda, rinda...]. Raksti to, ko spēlētājs redz, dzird vai jūt.
//   numbers  nav obligāti: [kas, bija, ir], tikai izmērīti skaitļi
//   tip      nav obligāti: kā jaunumu uzreiz izmēģināt
export const updates=[
 {version:'1.3',date:'23.12.2026.',title:'Golfs un BMW brauc pa īstam',changes:[
  ['Braukšana',
   'Abi auto vairs neieskrienas kā superauto, bet kā īsti dīzeļi',
   'Zemos apgriezienos jāpagaida turbo, tad auto sāk vilkt',
   'Golfs ar gāzi līkumā stumj uz āru, BMW met aizmuguri sānis, un to var noturēt ar pretstūri',
   'Bremzēšanas ceļš ir garāks, tāpēc pirms līkuma bremzē laikus'],
  ['Skaņa',
   'Katram auto sava dīzeļa skaņa: Golfs klab, BMW rūc zemāk',
   'Dzirdama turbo svilpe un hardcut, kad pilnā gāzē sasniegti maksimālie apgriezieni'],
  ['Nemainījās','Auto izskats un sarkanais auto']
 ],numbers:[
  ['BMW 0–100 km/h','3,0 s','7,6 s'],['Golfs 0–100 km/h','3,5 s','8,7 s'],
  ['BMW maksimālais','161 km/h','234 km/h'],['Golfs maksimālais','153 km/h','217 km/h'],
  ['BMW bremzēšana no 100','24 m','39 m'],['Golfs bremzēšana no 100','24 m','41 m']
 ],tip:'ar BMW ieej līkumā ap 45 km/h, turi gāzi un stūri, tad griez stūri pretī.'},
 {version:'1.2',date:'23.12.2026.',title:'Raitāka un skaistāka spēle',changes:[
  ['Ātrums','Spēle rit daudz raitāk: vairāk kadru sekundē un ātrāka pielāgošanās vājākiem datoriem'],
  ['Izskats','Zāle ap auto aug īstos stiebros',
   'Siltāka saules gaisma, dziļākas ēnas un saule, kas spīd cauri koku lapām',
   'Auto met savu, asāku ēnu'],
  ['Misijas','Tagad ir divas: brāļu kapi un ali pie Gata'],
  ['Labojumi','BMW sānu spogulī redzams viss skats atpakaļ',
   'iPhone lietotnē bilde vairs nav izstiepta un, turot pogas, neiezīmējas teksts'],
  ['Izvēlne','Jauns saraksts “Kas jauns”, ko atver ar taustiņu I vai no pauzes izvēlnes']
 ]},
 {version:'1.1',date:'23.12.2026.',title:'Braukšana kopā ar draugiem',changes:[
  ['Kopā','Vienā istabā var braukt līdz 16 spēlētājiem','Spēle atrodama internetā: priekule.autobums.lv'],
  ['Misijas','Misijas ar laika uzskaiti un rekordiem']
 ]},
 {version:'1.0',date:'',title:'Pirmā versija',changes:[
  ['Spēle','BMW E46 un VW Golf 4','Ziema ar sniegu un driftu','Braukšana kopā ar draugiem un spēlēšana telefonā']
 ]}
];
