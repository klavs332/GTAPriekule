// The body kits of the paint shop, plain data: which car can have which, and what they cost. A save and the network carry only
// the id. What they look like is in bodykits.js.
export const kits={
 gc8:[{id:'rally',name:'Rally',price:1300,text:'Zemāka lūpa, sānu sliekšņi un sporta difuzors'}],
 gsx:[{id:'street',name:'Street',price:1250,text:'Plats priekšējais buferis, sliekšņi un difuzors'}],
 c5:[{id:'track',name:'Track',price:1900,text:'Trases lūpa, sliekšņi un difuzors'}],
 civic:[{id:'eg',name:'EG Sport',price:850,text:'Priekšējā lūpa, sieti, sliekšņi un viens 110 mm izpūtēja gals'}],
 golf3:[{id:'gti',name:'GTI',price:700,text:'Melna lūpa, sarkanā līnija un tūnings kā 90. gados'},{id:'r',name:'R',price:950,text:'Trīs lielas ieplūdes, divi izpūtēji vidū'}],
 golf:[{id:'gti',name:'GTI',price:900,text:'Šūnu reste, sarkanā līnija, melna lūpa un jumta spoileris'},{id:'r',name:'R32',price:1300,text:'Trīs lielas ieplūdes un divi izpūtēji pašā vidū'}],
 bora:[{id:'gli',name:'GLI',price:800,text:'Šūnu reste, sarkanā līnija un melna lūpa'},{id:'r',name:'R',price:1200,text:'Trīs lielas ieplūdes, divi izpūtēji vidū'}],
 passat:[{id:'rline',name:'R-Line',price:1000,text:'Lielākas ieplūdes, sliekšņi un divi izpūtēji'}],
 b6:[{id:'rline',name:'R-Line',price:1000,text:'Lielākas ieplūdes, sliekšņi un divi izpūtēji'},{id:'r',name:'R36',price:1500,text:'Trīs platas ieplūdes, izpūtēji abās pusēs'}],
 bmw:[{id:'m',name:'M3',price:1600,text:'M buferi, četri izpūtēji un bagāžnieka lūpa'},{id:'csl',name:'M3 CSL',price:2400,text:'Karbona lūpa, caurums buferī un pīles aste'}],
 e46t:[{id:'m',name:'M3',price:1600,text:'M buferi un četri izpūtēji'}],
 e36ti:[{id:'m',name:'M Sport',price:950,text:'M buferi, sliekšņi un jumta spoileris'}],
 e36:[{id:'m',name:'M3',price:1300,text:'M buferi, sliekšņi un bagāžnieka lūpa'}],
 e91:[{id:'m',name:'M pakete',price:1400,text:'M buferi, sliekšņi un izpūtēji abās pusēs'}],
 e90:[{id:'m',name:'M3',price:1900,text:'M buferi, četri izpūtēji un bagāžnieka lūpa'}],
 e39:[{id:'m',name:'M5',price:1900,text:'M5 buferi, četri izpūtēji un bagāžnieka lūpa'}],
 m4:[{id:'mperf',name:'M Performance',price:3200,text:'Karbona lūpa, sliekšņu naži un karbona spoileris'}],
 m5e60:[{id:'karbons',name:'Karbons',price:2900,text:'Karbona lūpa, sliekšņu naži un karbona spoileris'}],
 audi80:[{id:'rs',name:'RS2',price:1300,text:'Viena plata ieplūde, šūnu reste un ovāli izpūtēji'}],
 s4:[{id:'rs',name:'RS4',price:2200,text:'Lielas šūnu ieplūdes un ovāli izpūtēji abās pusēs'}],
 a4:[{id:'sline',name:'S line',price:1100,text:'Krāsota lūpa, miglas lukturi un sliekšņi'},
  {id:'sport',name:'S4 B6',price:1700,text:'Platas restes, jumta spoileris un četri apaļi izpūtēja gali'},
  {id:'rs',name:'RS stils',price:2300,text:'Šūnu restes, dziļāks difuzors un divi ovāli izpūtēji'}],
 tt:[{id:'sline',name:'S line',price:1200,text:'Lielākas ieplūdes, alumīnija lūpa un sliekšņi'},{id:'rs',name:'TT RS',price:2000,text:'Šūnu ieplūdes, ovāli izpūtēji un spārniņš'}],
 superb:[{id:'sport',name:'Sportline',price:1800,text:'Viss melns: lūpa, restes, sliekšņi un spoileris'},{id:'rs',name:'RS',price:2300,text:'Šūnu ieplūdes un izpūtēji abās pusēs'}],
 xc60:[{id:'rdesign',name:'R-Design',price:1500,text:'Zemāks buferis, sudraba lūpa un divi izpūtēji'}],
 cls500:[{id:'amg',name:'AMG',price:2800,text:'AMG buferi, sliekšņi, četri izpūtēji un bagāžnieka lūpa'}]
};
kits.golf3t=kits.golf3;kits.e91d=[{id:'m',name:'M pakete',price:1600,text:'M buferi, melnas nieres, jumta sliedes un logu līstes'}];
export const kitsOf=kind=>kits[kind]||[];
/** The kit of this car by its id, undefined for the factory bumpers and for one of another car. */
export const kitOf=(kind,id)=>kitsOf(kind).find(k=>k.id===id);
