// Race routes on the real streets. Only the corner points are chosen by hand; the
// way between them is searched on the road map. The last leg runs past the finish,
// so that everyone has room to brake.
import {yardLanes,yardGate} from './station-yard.js';
import {gateWay} from './zviedru-varti.js';
import {town,blocked,closest,surface} from './town.js';
import {route as oval,trials,tracks,gonka} from './ligo.js';
import {circuit,launch,joker,fork,back,CLAY} from './vecpils.js';
import {winter} from './season.js';
import {localityAt} from './extent.js';
import {iceLoop,iceWidth,PACKED_ICE} from './gramzda-ice.js';
import {racers} from './street-racers.js';
import {tyreWalls} from './drift-tracks.js';
const BEND=1.25; // points for a km/h at a radar after a bend
const STEP=2,OUT=80; // metres between points, and from the finish to the end of the road used
/** Metres from the middle of the road to a car on the grid. In a narrow lane the outer wheels stand on the verge, or two would not fit beside each other. */
export const besideOf=half=>Math.max(1.42,Math.min(half-1.05,1.75));
const CLEAR=9; // points of straight road that flags want before and behind them
/** via: points the race passes, in order. length ends a race
 * before the last point, skip starts it that many metres after the first. `radars` are
 * the speed traps of a race: [metres from the start, what a km/h is worth there]. With `laps` the `length` is that of
 * one lap: the road comes back to its start and is driven so many times. With `gravel` it may take the wide gravel roads,
 * with `lanes` the narrow lanes of Priekule as well, see raceLanes(). `gates`: the flags put by hand, metres from the start, on laps
 * from the line of every lap. The finish is not among them. Without it they stand every 180 m. `tyres`: lines of tyre stacks beside the way, there only during the race. */
export const plans=[
 {id:'arvids',name:'Dzirnavu līkumi (R)',about:'Vaiņodes, Dzirnavu, Dambja un Aizputes iela',via:[[664.64,187.55],[44.16,-152.61],[103.4,14.84],[-288.93,33.01],[-189.91,-606.6]],skip:82,length:2306},
 {id:'velta',name:'Piecas ielas (R)',about:'Skolas, Galvenā, Parka, Raiņa un Aizputes iela',via:[[-186,-900],[-184.7,-803],[-187,-714],[36,-626],[541,-442],[635,-606],[974,-479],[1111,-830],[782,-869]],skip:0,length:1830},
 {id:'eduards',name:'Radaru skrējiens (R)',about:'Aizputes, Liepājas, Bērzu un Raiņa iela',via:[[-264.13,296.38],[-212.36,-296.48],[-1035.88,-1130.8],[322.57,-526.68],[384.15,-698.24],[1016.26,-589.88],[1440.6,-977.26]],skip:30,length:5548,
  radars:[[242,BEND],[642,1],[1382,1],[2328,BEND],[3042,1],[3476,BEND],[3802,1],[4176,BEND],[4606,1],[5172,1]]},
 {id:'anda',name:'Cauri centram',about:'Bērzu, Paplakas, Raiņa, Uguns, Galvenā un Skolas iela',via:[[-1193.35,-1749.89],[-1035.88,-1130.8],[-185.88,-774.7],[-3.97,-667],[224.06,-706.62],[1016.26,-589.88],[1054.17,-685.3]],skip:0,length:3700,gates:[176,352,528,604,658,704,880,1058,1234,1410,1586,1762,1954,2114,2290,2448,2506,2642,2820,2996,3172,3348,3524]},
 {id:'dubults',name:'Lidlauka skrējiens (R)',about:'Kalētu grants, tad Aizputes, Raiņa, Galvenā, Liepājas un Bērzu iela',gravel:true,via:[[-622.71,895.01],[-288.91,78.4],[-191.47,-540.79],[757.93,-441.37],[-795.16,-1515.11],[-627.72,-1255.49]],skip:2,length:6604,
  radars:[[584,1],[1004,BEND],[1350,1],[1828,BEND],[2364,1],[2990,BEND],[3962,1],[4672,1],[5464,BEND],[5904,1],[6320,BEND]]},
 {id:'eriks',name:'Melns un balts',about:'Vaiņodes, Aizputes un Dambja iela',via:[[-31.15,138.24],[-174.72,-229.51],[40.42,152.36],[-191.9,106.15]],skip:12,length:1550,gates:[172,344,516,688,870,1034,1134,1230,1260,1378],laps:4},
 {id:'gatis',name:'Pīppauze',about:'Skolas, Galvenā, Parka, Raiņa, Aizputes un Uzvaras iela, vidū Stacijas laukums',lanes:true,via:[[1167.39,-814.87],[1133.03,-761.6],[973.79,-479.12],[430.36,-454.88],[471.23,-474.04],[-238.5,-153.8],[-440.24,58.95],[-27.38,524.92],[453.61,751.52]],skip:12,length:4194,gates:[182,364,544,726,908,1068,1104,1140,1294,1432,1614,1796,1978,2158,2340,2522,2706,2776,2832,2894,2974,3032,3066,3172,3248,3430,3612,3792,3974,4102,4138],tyres:[[[451,-486.1],[460.2,-481.5],[465.4,-480],[467.8,-478.3],[466.1,-475.3],[464.4,-469.9]],[[450.8,-486],[449.6,-483.1],[446.6,-478.2]],[[436.7,-457.2],[440.9,-466.4]],[[436.6,-456.9],[453.9,-448.9]],[[454,-448.9],[455.6,-453.7],[457.4,-456.2],[459.3,-460.3]],[[425.3,-451.4],[423.8,-454.5],[423.7,-457.5],[424.1,-458.8]],[[457.5,-436],[459.4,-438.9],[464.6,-451],[471.6,-463],[475.7,-474.5]]]},
 {id:'barons',name:'Pilsētas caurbrauciens',about:'Visa Priekule, aplis un P135 taisne',via:[[979,-1160],[601,-1452],[402,-1169],[782,-869],[635,-606],[168,-779],[-184,-857],[-257,-87],[508,195],[1428,159]],length:4700},
 // The bosses of Vaiņode.
 {id:'ralfs',name:'Vaiņodes centra aplis',about:'Brīvības, Sporta un Raiņa iela',via:[[5502,663],[5925,420],[5723,239],[5495,576],[5502,663],[5925,420]],skip:0,length:1256,laps:3},
 {id:'skaidrite',name:'Cauri visai Vaiņodei',about:'Raiņa, Brīvības un Tirgoņu iela',via:[[6634,-1284],[5797,136],[5502,663],[5232,824],[4457,398],[3876,316]],skip:0},
 {id:'komandieris',name:'No lidlauka cauri centram',about:'Lidlauka ceļš, Raiņa, Sporta un Brīvības iela',via:[[6878,1117],[5808,1246],[5232,824],[5502,663],[5495,576],[5723,239],[5925,420],[6914,-7]],skip:0},
 {id:'dzirnavas',name:'Dzirnavu līkumi',about:'Aizputes, Vaiņodes, Dambja un Dzirnavu iela',via:[[-192.21,-509.82],[-288.91,78.4],[103.4,14.84],[44.16,-152.61],[664.64,187.55]],skip:6,length:2342},
 {id:'piecas',name:'Piecas ielas',about:'Skolas, Galvenā, Parka, Raiņa un Aizputes iela',night:true,via:[[1111,-830],[974,-479],[635,-606],[541,-442],[36,-626],[-187,-714],[-184,-857],[-167,-1300]],skip:0,length:1830},
 {id:'kiwi',name:'Kiwi aplis',about:'Raiņa, Tirgoņu, Galvenā un Ķieģeļu iela',via:[[36.41,-626.16],[134.25,-601.75],[323,-527],[384,-698],[137,-740],[36.41,-626.16],[134.25,-601.75]],skip:0,length:920,laps:3},
 {id:'uguns',name:'Uguns līkumi',about:'Baznīcas, Aizputes, Galvenā, Raiņa, Uguns, Tirgoņu un Parka iela',via:[[477.88,-229.73],[-192.21,-509.82],[-52.98,-722.99],[224.06,-706.62],[541.1,-442.28],[799.79,-912.82]],skip:0,length:2984},
 {id:'zalu',name:'Bānīša aplis',about:'Brīvības, Tirgus, Ganību, Parka, Zāļu, Ķieģeļu, Kalēju un Bānīša iela',gravel:true,via:[[401.75,-1168.97],[756.23,-1221.52],[701.83,-723.19],[257.33,-887.4],[166.95,-1046.75],[529.48,-1053.81],[401.75,-1168.97],[756.23,-1221.52]],skip:56,length:2642,laps:2},
 // E.Z, on gravel all the way or for a good part of it.
 {id:'grants1',name:'Grants sprints',about:'Dārza, Brīvības, Ganību un Ķieģeļu iela, pārējais lauku grants',lanes:true,via:[[2500,-1928.57],[1652.97,-843.18],[832.72,-2035.6],[1401.8,-3665.45]],skip:12,length:5512},
 {id:'garnizons',name:'Līgo-Garnizons',about:'Dārza, Brīvības, Skolas, Zāļu, Rīta un Raiņa iela',gravel:true,via:[[2010.89,-1209.01],[731.8,-402.25],[1652.97,-843.18],[1870.67,-1358.29]],skip:76,length:3802,laps:2},
 {id:'grants2',name:'Grants sprints 2',about:'Lauku ceļi uz rietumiem un ziemeļiem no pilsētas, viss pa granti',gravel:true,via:[[-2610.12,-354.33],[-1498.28,-2061.26],[-609.72,-3455.08],[-557.84,-3642.35]],skip:4,length:4618},
 {id:'dzirnavu',name:'Dzirnavu aplis',about:'Dambja, Dzirnavu un Vaiņodes iela',via:[[132.27,38.49],[118.59,-84.84],[237.67,159.79],[41.76,-51.64]],skip:22,length:926,gates:[92,186,278,370,490,620,658,700,844],laps:4},
 {id:'komandants',name:'Komandantstunda',about:'Liepājas, Kalēju, Ķieģeļu, Galvenā, Tirgoņu, Raiņa, Baznīcas, Pumpura un Vaiņodes iela',lanes:true,via:[[-903.47,-1634.13],[-273.08,-1161.89],[257.33,-887.4],[249.03,-747.12],[719.69,-160.23],[309.87,203.43],[78.53,612.44],[-27.38,524.92]],skip:136,length:4960,gates:[178,354,532,598,636,674,788,886,1062,1240,1426,1594,1772,1948,2126,2302,2358,2426,2468,2518,2576,2628,2706,2834,2880,3012,3116,3188,3366,3542,3720,3898,4074,4252,4410,4606,4782]},
 // Gatis likes them long.
 {id:'diena1',name:'Parka loks',about:'Parka un Brīvības iela',via:[[323,-527],[635,-606],[782,-869],[402,-1169],[257,-887],[168,-779]]},
 {id:'diena2',name:'Caur apli uz P135',about:'Aizputes iela, aplis un P135',via:[[-167,-1300],[-190,-612],[-257,-87],[508,195],[1022,180]]},
 {id:'nakts1',name:'Brīvības nakts sprints',about:'Brīvības iela no viena gala līdz otram',night:true,via:[[1549,-1099],[1111,-830],[782,-869],[402,-1169],[-167,-1681]]},
 {id:'nakts2',name:'Kluso ielu cilpa',about:'Dārza, Raiņa, Galvenā un Parka iela',night:true,via:[[1080,-317],[863,-249],[-187,-714],[-184,-857],[168,-779],[635,-606],[323,-527]]},
 {id:'nakts3',name:'Lietuvas šoseja',about:'P114 no robežas puses līdz pilsētas ziemeļiem',night:true,skip:60,via:[[825,1350],[506,984],[79,612],[-206,374],[-257,-87],[-190,-612],[-167,-1681]]},
 {id:'vainode',name:'Vaiņodes skrējiens',about:'No Priekules pa šoseju līdz Vaiņodes centram',via:[[-31.15,138.24],[508,195],[1428,159],[3876,316],[5232,824],[5502,663],[5723,239]],skip:0,length:6162},
 {id:'serviss',name:'Servisa ceļš',about:'Baznīcas, Dambja, Vaiņodes, Aizputes un Liepājas iela',via:[[477.88,-229.73],[-174.72,-229.51],[40.42,152.36],[-191.9,106.15],[-190,-612],[-579.01,-1275.41]],skip:30,length:3474},
 {id:'varti',name:'Cauri vārtiem',about:'Zem Zviedru vārtu arkas, tad Vaiņodes, Ozolu, Ceriņu, Uzvaras, Aizputes, Raiņa un Kalēju iela',lanes:true,via:[[-498.02,48.34],[-320.37,82.98],[187.35,421.59],[-162.86,294.95],[-221.63,-240.53],[-47.83,-710],[166.95,-1046.75],[-413.84,-1000.54],[-433.65,-1107.7]],skip:0,length:4448,gates:[94,158,212,338,516,694,768,872,1050,1138,1228,1328,1406,1520,1584,1672,1732,1854,1940,2118,2296,2474,2652,2718,2766,2830,3008,3046,3138,3186,3364,3542,3720,3800,3898,4036,4068,4254,4336,4412]},
 // Klāvs: much gravel, two of them on laps. Eduards drew them.
 {id:'baznicas',name:'Baznīcas-Vaiņodes aplis',about:'Baznīcas, Pumpura, Lāčplēša, Vaiņodes, Dambja un Aizputes iela',gravel:true,lanes:true,via:[[307.99,-403.56],[899.86,32.4],[-0.2,-107.74],[-0.6,-371.1],[400.17,-298.69]],skip:20,length:2892,gates:[188,362,476,522,558,658,752,866,916,1084,1266,1446,1518,1556,1626,1808,1914,1956,1988,2170,2238,2350,2530,2712],laps:3},
 {id:'valnu',name:'Vaļņu-Dobeļa sprints',about:'Vaļņu, Miera, Paplakas, Rietumu, Liepājas, Galvenā, Kalēju un Ķieģeļu iela',gravel:true,lanes:true,via:[[-790.08,-470.08],[-576.22,-644.85],[-403.12,-856.01],[-417.59,-969.46],[166.95,-1046.75],[1095.8,-2411.56]],skip:0,length:4288,gates:[178,358,536,714,894,1072,1236,1282,1426,1608,1660,1724,1784,1854,1966,2100,2166,2322,2502,2612,2680,2858,3038,3216,3394,3574,3752,3930,4110]},
 {id:'paplaka',name:'Paplakas grants',about:'Caur Paplaku līdz Priekules malai, lielākoties grants',gravel:true,via:[[-3700,-1006.4],[-2377.9,-928.83],[-1741.94,-722.33],[-921.81,-662.22],[-395.46,-681.03]],skip:24,length:3000},
 {id:'kingu',name:'Ap kingu apļi',about:'Uzvaras, Liepu, Ceriņu, Ozolu un Vaiņodes iela, tad loks gar Brāļu kapiem',gravel:true,via:[[78.53,612.44],[214.37,308.22],[477.54,786.85],[641.68,951.35],[-27.38,524.92]],skip:28,length:2466,gates:[62,96,176,234,270,352,396,528,592,622,670,704,880,1056,1234,1274,1306,1428,1602,1762,1820,1872,1938,2114,2290,2412],laps:3},
 // The drags: a quarter of a mile, and as much again to slow down.
 {id:'arvids2',name:'Drags 1',about:'402 metri pa Liepājas ielu',via:[[-192.4,-857.56],[-579.01,-1275.41]],skip:46,length:402},
 {id:'velta2',name:'Veltas loks',about:'Raiņa, Tirgoņu, Galvenā un Ķieģeļu iela',via:[[134.25,-601.75],[323,-527],[384,-698],[-57,-842],[-53.42,-741.29],[36.41,-626.16],[134.25,-601.75],[323,-527]],skip:0,length:1230,laps:3},
 {id:'dubults2',name:'Sprints līdz parkam',about:'Uzvaras, Liepu, Ozolu, Vaiņodes, Smilšu, Dārza, Raiņa, Rīta, Zāļu un Parka iela',gravel:true,via:[[127.64,654.45],[214.37,308.22],[1393.56,-151.94],[818.75,-679.88],[1198.82,-1604.29]],skip:8,length:4744},
 {id:'eriks2',name:'Plati un šauri',about:'Raiņa, Parka, Galvenā, Liepājas un Paplakas iela',gravel:true,via:[[-120.4,-700.46],[608.82,-563.66],[-275.51,-915.58],[-394.81,-674.69],[36.41,-626.16]],skip:64,length:2582,gates:[184,368,554,660,738,922,1106,1292,1476,1656,1770,1844,1926,2028,2102,2196,2230,2398,2468],laps:3},
 {id:'klavs2',name:'No Smilšu līdz Kalēju ielai',about:'Smilšu, Bērzu, Dārza, Brīvības, Ganību, Tirgus, Tirgoņu un Kalēju iela',gravel:true,via:[[1428.2,158.94],[2010.89,-1209.01],[722.31,-1140.12],[-179.59,-1173.07]],skip:24,length:4632,gates:[178,270,300,356,534,680,736,890,1010,1068,1248,1426,1604,1740,1806,1960,2064,2138,2316,2494,2672,2770,2850,3028,3206,3384,3564,3742,3920,4098,4276,4454]},
 {id:'klavs3',name:'Judu sprints',about:'Lauku ceļi uz ziemeļrietumiem no Paplakas, gandrīz viss pa granti',gravel:true,via:[[-2685.01,-1096.19],[-2748.8,-2152.18],[-1083.59,-1831.78],[-1249.37,-1770.62]],skip:8,length:4272,gates:[178,356,534,702,890,1068,1246,1424,1602,1780,1958,2136,2314,2492,2582,2670,2848,3026,3204,3382,3560,3738,3916,4022,4094,4152,4220]},
 {id:'gatis2',name:'Alus skrējiens',about:'Dzirnavu, Vaiņodes, Aizputes, Baznīcas, Raiņa, Galvenā un Liepājas iela',lanes:true,via:[[374.81,46.12],[9.3,126],[-212.36,-296.48],[417.53,-440.69],[136.86,-740.06],[-455.62,-898.75],[-475.62,-881.27]],skip:32,length:3344,gates:[176,354,438,504,560,692,870,1046,1220,1400,1576,1754,1938,1996,2106,2284,2370,2408,2460,2638,2814,2990,3168,3238,3302],tyres:[[[-19.2,144.4],[-14.6,139],[-13,137.8]],[[33.1,147.5],[36.5,155.5]]]},
 {id:'gatis3',name:'No Vaiņodes šosejas līdz centram',about:'P135 taisne, aplis un cauri visam centram',via:[[1428,159],[508,195],[-288,74],[-257,-87],[-184,-857],[168,-779],[635,-606],[782,-869],[402,-1169],[257,-887],[168,-779]]},
 {id:'barons2',name:'Vaiņodes šoseja',about:'402 metri prom no pilsētas',via:[[1647,180],[2500,278]],length:402},
 {id:'ralfs2',name:'Lidlauka ceļš',about:'402 metri lidlauka virzienā',via:[[6098,1211],[7469,1053]],skip:40,length:402},
 {id:'skaidrite2',name:'Teātra ielas taisne',about:'402 metri uz ziemeļiem',via:[[5752,112],[5834,-848]],skip:40,length:402},
 {id:'komandieris2',name:'Brīvības ielas taisne Vaiņodē',about:'402 metri prom no centra',via:[[5925,420],[6914,-7]],skip:340,length:402},
 {id:'arvids-drags1',name:'Drags 1',about:'402 metri pa Liepājas ielu',via:[[-192.4,-857.56],[-579.01,-1275.41]],skip:46,length:402},
 {id:'arvids-drags3',name:'Drags 3',about:'402 metri pa tumšu lauku ceļu',night:true,via:[[1557.31,332.71],[2155.43,638.12]],skip:12,length:402},
 // The one bend is in its first 60 m, where everybody is still slow. From there it is straight up to the finish.
 // The other way round the vans slide out of their lane on snow.
 {id:'tomasa-drags',name:'Drags 7',about:'402 metri līdz Paplakas ielai',via:[[-1400,-622],[-187.04,-707.52]],skip:354,length:402},
 {id:'drags1',name:'Durbes ceļš',about:'402 metri prom no pilsētas',skip:40,via:[[-633,-1336],[-1021,-1764]],length:402},
 {id:'drags2',name:'Brīvības ielas taisne',about:'402 metri uz centra pusi',night:true,skip:60,via:[[-151,-1677],[637,-967]],length:402},
 {id:'drags3',name:'Uzvaras ielas taisne',about:'402 metri no Lietuvas puses',skip:160,via:[[506,984],[-206,374]],length:402},
 {id:'drags4',name:'Vaiņodes šoseja uz pilsētu',about:'402 metri Priekules virzienā',night:true,skip:40,via:[[2500,278],[1428,159]],length:402},
 {id:'drags5',name:'Aizputes šoseja',about:'402 metri Priekules virzienā',skip:280,via:[[-152,-2500],[-167,-1681]],length:402},
 // The radars. Klavs drew it: a km/h on a straight is a point, 30 metres after a bend it is worth more.
 {id:'radars1',name:'Caur visu pilsētu līdz aplim',about:'Raiņa, Bērzu, Liepājas un Aizputes iela',via:[[1440.6,-977.26],[973.79,-479.12],[327.01,-542.18],[-1021.59,-1139.92],[-220.39,-247.15],[-241.4,334.11]],skip:70,length:5550,
  radars:[[434,1],[1022,1],[1558,BEND],[2072,BEND],[2506,1],[3370,BEND],[4166,1],[4988,1],[5440,BEND]]},
 {id:'radars2',name:'No apļa caur visu pilsētu',about:'Aizputes, Liepājas, Bērzu un Raiņa iela',via:[[-264.13,296.38],[-212.36,-296.48],[-1035.88,-1130.8],[322.57,-526.68],[384.15,-698.24],[1016.26,-589.88],[1440.6,-977.26]],skip:30,length:5548,
  radars:[[242,BEND],[642,1],[1382,1],[2328,BEND],[3042,1],[3476,BEND],[3802,1],[4176,BEND],[4606,1],[5172,1]]},
 {id:'radars3',name:'Līkumu radari',about:'Aizputes, Galvenā, Uguns, Raiņa, Liepājas, Lauku un Bērzu iela',via:[[-165,-1791],[-181,-1019],[-180,-857],[-57,-842],[-53,-727],[-18,-677],[21,-653],[168,-779],[202,-671],[159,-600],[2,-634],[-152,-712],[-185,-828],[-184,-849],[-292,-966],[-628,-1255],[-898,-1212],[-1091,-1241],[-1163,-1440],[-1222,-1866]],skip:0,length:4000,
  radars:[[450,1],[860,1],[1074,BEND],[1332,BEND],[1780,BEND],[2010,1],[2600,1],[2876,BEND],[3288,BEND],[3850,1]]},
 {id:'radars4',name:'Lidlauka skrējiens',about:'Bērzu, Liepājas, Galvenā, Raiņa un Aizputes iela, tad Kalētu grants',gravel:true,via:[[-670.31,-1226.39],[-1180.63,-1651.21],[-165.56,-855.93],[731.8,-402.25],[-192.21,-509.82],[-368.68,81.68],[-590.31,969.67]],skip:46,length:6562,
  radars:[[284,BEND],[700,1],[1140,BEND],[1932,1],[2642,1],[3614,BEND],[4240,1],[4776,BEND],[5254,1],[5558,BEND],[5978,1]]},
 // The knock-out. Klavs drew it: whoever is the last over the line is out, so four cars need three laps.
 {id:'izkrit1',name:'Apkārt depo',about:'Galvenā, Ķieģeļu, Raiņa un Aizputes iela',via:[[-57.12,-842.39],[136.86,-740.06],[-184.55,-845.04],[62.06,-819.29]],skip:2,length:952,laps:3},
 {id:'lauku',name:'Brīvības kvartāls',about:'Brīvības, Parka, Galvenā un Skolas iela',via:[[1111,-830],[782,-869],[702,-723],[635,-606],[795,-545],[974,-479],[1022,-606],[1054,-685],[1111,-830],[782,-869]],skip:30,length:1372,laps:3},
 {id:'parka',name:'Parka kvartāls',about:'Raiņa, Parka, Galvenā un Tirgoņu iela',via:[[372,-522],[541,-442],[635,-606],[384,-698],[323,-527],[372,-522],[541,-442]],skip:0,length:876,laps:3},
 {id:'uzvaras',name:'Uzvaras aplis',about:'Uzvaras un Vaiņodes iela, tad Lietuvas šoseja',via:[[127.64,654.45],[40.42,152.36],[127.64,654.45],[-27.38,524.92]],skip:32,length:2472,laps:3},
 {id:'mineralu',name:'Minerāļu grants',about:'Baznīcas iela un šaurs grants celiņš',lanes:true,via:[[506.05,-223.99],[740.83,-228.89],[695.58,-175.65]],skip:76,length:636,gates:[34,74,114,150,192,240,278,318,362,394,426,464,496,528,562,602],laps:3},
 // The drags of the people who wait beside the road, each from where he stands.
 ...racers.map(({id,road,about,via,skip})=>({id,name:road,about,via,skip,length:402}))
];

const key=p=>Math.round(p[0]*10)+','+Math.round(p[1]*10);
const ROUGH=3; // how many times longer a gravel road counts, so that a race takes one only where its points ask for it
const NARROW=4; // the same for a lane, but not for the bits of street that join it (`on`): the way would run past them and turn back
/** Junctions and bends of every paved street a race may use, with `gravel` the main gravel roads too, with 'all' every gravel road that is wide enough. */
function graph(gravel,any,lanes=[]){
 const loose=r=>gravel==='all'?r.k!=='track':gravel&&r.k==='secondary';
 const nodes=new Map(),at=p=>{const k=key(p);if(!nodes.has(k))nodes.set(k,{p,to:[]});return nodes.get(k)};
 for(const r of town.roads){
  if(any?r.w<2:r.w<4.7||r.dirt&&!loose(r)||r.k==='raceway')continue;
  for(let i=1;i<r.p.length;i++){
   const a=at(r.p[i-1]),b=at(r.p[i]),d=Math.hypot(a.p[0]-b.p[0],a.p[1]-b.p[1]);
   // Wide streets first: a slightly longer way on them beats a narrow yard.
   const cost=d*(r.w<5.5?1.6:1)*(gravel==='all'&&r.dirt?ROUGH:1);
   // A gravel street may be narrower than its place on the map: `bed` is what the wheels feel.
   const w=gravel==='all'?r.bed||r.w:r.w;
   a.to.push([b,cost,w]);if(!r.one)b.to.push([a,cost,w]);
  }
 }
 for(const {p,w,on} of lanes)for(let i=1;i<p.length;i++){
  const a=at(p[i-1]),b=at(p[i]),cost=(on?1:NARROW)*Math.hypot(a.p[0]-b.p[0],a.p[1]-b.p[1]);
  a.to.push([b,cost,w]);b.to.push([a,cost,w]);
 }
 return any?nodes:[...nodes.values()];
}
function nearest(nodes,[x,z]){
 let best,d=Infinity;for(const n of nodes){const q=(n.p[0]-x)**2+(n.p[1]-z)**2;if(q<d){d=q;best=n}}
 return best;
}
/** A*, with a small binary heap. Never turns back on the leg it came from. */
function way(from,to,before){
 const done=new Set(),g=new Map([[from,0]]),back=new Map(),heap=[[0,from]];
 const ahead=n=>Math.hypot(n.p[0]-to.p[0],n.p[1]-to.p[1]);
 const push=e=>{let i=heap.push(e)-1;for(;i;){const j=(i-1)>>1;if(heap[j][0]<=heap[i][0])break;[heap[i],heap[j]]=[heap[j],heap[i]];i=j}};
 const pop=()=>{const top=heap[0],last=heap.pop();if(heap.length){heap[0]=last;for(let i=0;;){let j=2*i+1;if(j>=heap.length)break;if(j+1<heap.length&&heap[j+1][0]<heap[j][0])j++;if(heap[i][0]<=heap[j][0])break;[heap[i],heap[j]]=[heap[j],heap[i]];i=j}}return top};
 while(heap.length){
  const n=pop()[1];if(done.has(n))continue;done.add(n);
  if(n===to){const list=[];for(let k=n;k!==from;){const [p,w]=back.get(k);list.push([k,w]);k=p}return list.reverse()}
  for(const [m,cost,w] of n.to){
   if(n===from&&m===before)continue;
   const d=g.get(n)+cost;if(d<(g.get(m)??Infinity)){g.set(m,d);back.set(m,[n,w]);push([d+ahead(m),m])}
  }
 }
 throw Error('Nav ceļa trasei');
}
/** One round of a line that comes back to a junction it has been at, in metres. */
function lapOf(list){
 const at=new Map();let l=0;
 for(let i=0;i<list.length;i++){if(i)l+=Math.hypot(list[i].p[0]-list[i-1].p[0],list[i].p[1]-list[i-1].p[1]);if(at.has(list[i].p))return l-at.get(list[i].p);at.set(list[i].p,l)}
 throw Error('Trase nav aplis');
}
/** Points every STEP metres along the line, or every `step`: x, z, half the road width. */
function dense(list,step=STEP){
 const out=[[...list[0].p,list[0].w/2]];let left=step;
 for(let i=1;i<list.length;i++){
  const [ax,az]=list[i-1].p,[bx,bz]=list[i].p,d=Math.hypot(bx-ax,bz-az);let t=left;
  for(;t<=d;t+=step)out.push([ax+(bx-ax)*t/d,az+(bz-az)*t/d,list[i].w/2]);
  left=t-d;
 }
 return out;
}
function make(plan,nodes){
 const stops=plan.via.map(p=>nearest(nodes,p)),list=[{p:stops[0].p,w:0}];let before=null,node=stops[0];
 for(let i=1;i<stops.length;i++)for(const [n,w] of way(stops[i-1],stops[i],before)){before=node;node=n;list.push({p:n.p,w})}
 list[0].w=list[1].w;return lay(plan,list);
}
/** A route along these points {p,w}: `p` where, `w` the width of the road there. `plan.at`: the gates by their points of the track, `plan.dense`: the points come STEP metres apart already. */
function lay(plan,list){
 // A lap is a whole number of points, so they stand a hair closer or wider and its end meets its beginning.
 let all=(plan.dense||dense(list,plan.laps?STEP*lapOf(list)/plan.length:STEP)).slice((plan.skip||0)/STEP);
 // The grid needs a few metres of road behind the start line.
 const first=12,{laps}=plan,round=laps&&plan.length/STEP;
 // Every lap is the very same road, and after the last one it goes on into another.
 if(laps){const lap=all.slice(first,first+round);all=[...all.slice(0,first),...Array(laps).fill(lap).flat(),...lap.slice(0,OUT/STEP+1)]}
 const last=Math.min(all.length-1-OUT/STEP,plan.length?first+Math.round(plan.length*(laps||1)/STEP):Infinity);
 const track=all.slice(0,last+OUT/STEP+1),length=(last-first)*STEP;
 const heading=i=>{const a=track[Math.max(0,i-2)],b=track[Math.min(track.length-1,i+2)];return Math.atan2(b[0]-a[0],a[1]-b[1])};
 const each=plan.gates&&laps?round:last-first,own=plan.gates&&Array.from({length:laps||1},(_,k)=>[...plan.gates.map(m=>Math.round(m/STEP)),each].map(i=>first+k*each+i)).flat();
 const count=own?own.length:laps?laps*Math.round(plan.length/180):Math.max(4,Math.round(length/180)),at=plan.at||own||Array.from({length:count},(_,k)=>Math.round(first+(last-first)*(k+1)/count)),spot=i=>{const [x,z,half]=track[i];return {i,x,z,dir:heading(i),half}};
 const start={x:track[first][0],z:track[first][1],dir:heading(first)};
 const radars=(plan.radars||[]).map(([m,worth])=>({...spot(first+Math.round(m/STEP)),worth}));
 // Every radar stands at a pair of flags: the nearest pair moves to it, but never the finish.
 for(const r of radars)at[at.reduce((b,i,k)=>k<count-1&&Math.abs(i-r.i)<Math.abs(at[b]-r.i)?k:b,0)]=r.i;
 // In the middle of a crossing the flags would face the wrong street, so they go to the nearest straight piece of the way. A line and a radar stay.
 if(!plan.at&&!plan.dense&&!own){
  const bent=i=>{for(let j=Math.max(first,i-CLEAR);j<=Math.min(last,i+CLEAR);j++){const d=heading(j)-heading(i);if(Math.abs(Math.atan2(Math.sin(d),Math.cos(d)))>.35)return true}return false};
  at.forEach((i,k)=>{
   if(k===count-1||laps&&(k+1)%(count/laps)===0||radars.some(r=>r.i===i)||!bent(i))return;
   for(let j=1;j<=2*CLEAR;j++)for(const n of [i+j,i-j])if(n>(at[k-1]??first)+CLEAR&&n<at[k+1]-CLEAR&&!bent(n)){at[k]=n;return}
  });
 }
 const gates=at.map(i=>({...spot(i),radar:radars.some(r=>r.i===i)}));
 return {...(plan.tyres?{walls:tyreWalls(plan.tyres)}:{}),...(laps?{laps,lapAt:left=>Math.max(1,Math.min(laps,laps+1-Math.ceil(left/plan.length)))}:{}),id:plan.id,name:plan.name,about:plan.about,night:!!plan.night,p:track.slice(first,last+1).map(([x,z])=>[x,z]),length,gates,radars,start,track,first,last,heading,
  /** `n` places in rows of two, the first on the right of the front row. */
  grid(n){
   const places=[];
   for(let row=0;places.length<n&&first-row*4>=2;row++){
    const i=first-row*4,[x,z,half]=track[i],dir=heading(i);
    for(const side of [1,-1]){
     if(places.length>=n)break;
     const off=side*besideOf(half),X=x+Math.cos(dir)*off,Z=z+Math.sin(dir)*off;
     if([-1.12,0,1.12].some(d=>blocked(X+d*Math.sin(dir),Z-d*Math.cos(dir),.88,false,true,winter)))continue;
     places.push({x:X,z:Z,dir});
    }
   }
   return places;
  }};
}
/** The paved streets as junctions and bends {p:[x,z],to:[[the next one,cost,width],…]}, for whoever finds his own way, see leader.js. */
export const streets=graph();
let every=null,open=null,lost=null; // every road, those that are among them, and the last two stretches between which there was no way
/** Every road for wayTo(), with the yard of the old station: its lanes meet the gravel lane behind the building and Raiņa iela. */
function everyRoad(){
 const all=graph(true,true),at=p=>{const k=key(p);if(!all.has(k))all.set(k,{p,to:[]});return all.get(k)};
 const join=(p,q)=>{const a=at(p),b=at(q),cost=1.6*Math.hypot(p[0]-q[0],p[1]-q[1]);a.to.push([b,cost,5]);b.to.push([a,cost,5])};
 for(const {p} of yardLanes){
  for(let i=1;i<p.length;i++)join(p[i-1],p[i]);
  if(p.length===2){ // out to the street, and along it both ways
   const q=closest(...p[1],true,r=>r.name==='Raiņa iela'),out=[q.x,q.z];
   join(p[1],out);join(out,q.s.a);join(out,q.s.b);
  }
 }
 join(yardGate,yardLanes[0].p[0]);
 return all;
}
/** The way by road from one place to another, on any road there is: points [x,z], or null. For the map. */
export function wayTo(from,to){
 every??=everyRoad();open??=new Set([...town.roads,...yardLanes].filter(r=>r.w>=2&&every.has(key(r.p[0]))));
 const known=r=>open.has(r),snap=(p,out)=>{
  const q=closest(p.x,p.z,true,known);if(!q.s)return null;
  const n={p:[q.x,q.z],to:[],s:q.s},ends=[every.get(key(q.s.a)),every.get(key(q.s.b))].filter(Boolean);
  for(const e of ends){const d=Math.hypot(e.p[0]-q.x,e.p[1]-q.z);if(out)n.to.push([e,d,5]);else e.to.push([n,d,5])}
  n.ends=ends;return n;
 };
 const a=snap(from,true),b=snap(to,false);if(!a||!b)return null;
 try{return a.s===b.s?[a.p,b.p]:lost?.a===a.s&&lost.b===b.s?null:[a.p,...way(a,b).map(([n])=>n.p)]}catch{lost={a:a.s,b:b.s};return null}finally{for(const e of b.ends)e.to.pop()}
}
const nodes=streets,lapLength=oval.slice(1).reduce((s,q,i)=>s+Math.hypot(q[0]-oval[i][0],q[1]-oval[i][1]),0);
/** The same points every time a piece of a track is driven, so that every lap and every route fits the others. Without the last one, which the next piece begins with. `half` the width of the road. */
function even(list,half){
 const far=[0];for(let i=1;i<list.length;i++)far.push(far[i-1]+Math.hypot(list[i][0]-list[i-1][0],list[i][1]-list[i-1][1]));
 const n=Math.round(far.at(-1)/STEP);let k=1;
 return Array.from({length:n},(_,i)=>{const m=far.at(-1)*i/n;while(far[k]<m)k++;const f=(m-far[k-1])/(far[k]-far[k-1]);return [...list[k-1].map((v,j)=>v+(list[k][j]-v)*f),half]});
}
/**
 * The races with a Joker, a loop that everybody has to take in one of the `laps` rounds. The pieces of the track from even(): the `grid` and the `line` up to where they
 * meet, the way `out` to the fork, from there on the `inner` one of every lap or the `loop` of the Joker, and `home` to the line. `flags(points,joker)`: where the gates
 * of a lap stand, the last one on the line, `GATE`: which of them is the one between the forks. In which lap one takes it everybody decides for himself, so there
 * is a route for every choice, all of the same length and with the same number of gates, alike up to the fork. The one that comes back, where the Joker is
 * left for the last lap, is where all begin; race() goes over to `joker.routes[lap-1]` as soon as somebody turns off sooner. `solid`: the cars hit each other.
 * With a `penalty`, seconds, one also gets home without it: then race() goes over to `joker.none`.
 */
function jokerRoutes(laps,id,common,{grid,line,out,inner,loop,home},{flags,GATE,penalty=0}){
 const FIRST=12,PAST=110,CLEAR_OF=16; // PAST: points of the arrows beyond the line, CLEAR_OF: metres from the one loop to where nobody is who drives on the other
 const lap=(first,joker)=>[...first?grid:line,...out,...joker?loop:inner,...home],per=flags(lap(false,false),false).length;
 // The arrows belong to one lap, so the choice of the Joker only changes the piece ahead.
 const leg=(first,joker)=>{
  const points=lap(first,joker),lead=first?[]:home.slice(-FIRST),on=[...line,...out,...inner,...home];
  return {...lay({...common,id,length:(lead.length+points.length+PAST-FIRST)*STEP,dense:[...lead,...points,...on]}),loose:true};
 };
 const legs=[[leg(false,false),leg(false,true)],[leg(true,false),leg(true,true)]];
 const one=turn=>{
  const all=[],at=[],ends=[];
  for(let k=1;k<=laps;k++){const points=lap(k===1,k===turn),base=all.length;all.push(...points);at.push(...flags(points,k===turn).map(i=>base+i));ends.push((all.length-FIRST)*STEP)}
  const length=ends.at(-1),lapAt=left=>1+Math.min(laps-1,ends.findIndex(e=>length-left<e||e===length));
  return {...lay({...common,id,length,at,dense:[...all,...lap(false,false)]}),laps,loose:true,solid:true,lapAt,
   /** The arrows with `left` metres to go: {route,at}, `at` the metres there. */
   leg(left){const k=lapAt(left);return {route:legs[+(k===1)][+(k===turn)],at:length-left-(k>1?ends[k-2]:0)}},legs:legs.flat(),joker:{lap:turn}};
 };
 const every=Array.from({length:laps},(_,k)=>one(k+1)),none=penalty?one(0):null;
 // The part of either loop that nobody touches from the other one.
 const alone=(piece,others)=>{
  const deep=piece.filter(([x,z])=>others.every(p=>Math.hypot(p[0]-x,p[1]-z)>CLEAR_OF)),xs=deep.map(p=>p[0]),zs=deep.map(p=>p[1]),[a,b,c,d]=[Math.min(...xs)-7,Math.max(...xs)+7,Math.min(...zs)-7,Math.max(...zs)+7];
  return (x,z)=>x>a&&x<b&&z>c&&z<d&&deep.some(p=>(p[0]-x)**2+(p[1]-z)**2<49);
 };
 const rest=[...out,...home],on=alone(loop,inner.concat(rest)),off=alone(inner,loop.concat(rest));
 for(const r of [...every,...none?[none]:[]])Object.assign(r.joker,{routes:every,none,penalty,on,off,/** The gate on the piece between the forks: the lap it belongs to, or 0. */lapOf:gate=>gate%per===GATE-1?(gate-GATE+1)/per+1:0});
 return every.at(-1);
}
/** At Līgo, the races of the players and against E.Z: the Joker is the outer loop. */
const gonkaOf=(laps,id,name)=>{
 const w=tracks[0].w/2,same=(a,b)=>a[0]===b[0]&&a[1]===b[1],find=q=>oval.findIndex(p=>same(p,q)),outer=tracks[2].p;
 const start=trials[0].path,join=find(tracks[1].p.at(-1)),fork=find(outer[0]),back=find(outer.at(-1));
 return jokerRoutes(laps,id,{name,about:laps+' apļi, vienā no tiem Džokers · auto saduras',loose:true},{
  grid:even(start.slice(0,start.findIndex(p=>same(p,oval[join]))+1),w),line:even(oval.slice(0,join+1),w),out:even(oval.slice(join,fork+1),w),home:even(oval.slice(back),w),inner:even(oval.slice(fork,back+1),w),loop:even(outer,w)
 },{GATE:4,flags:(points,joker)=>trials[joker?1:0].marks.slice(1,-1).map(([x,z])=>points.reduce((b,p,i)=>Math.hypot(p[0]-x,p[1]-z)<Math.hypot(points[b][0]-x,points[b][1]-z)?i:b,0)).concat(points.length)});
};
export const gonkaRoute=gonkaOf(gonka.laps,'ligo5','Līgo gonka');
// The first lap starts on a separate chute. Subsequent laps pass the
// finish and go round the north bend instead. Keep Vecpils off the town map.
// Here the Joker is the shorter way, so a second one costs as much as none at all.
const vecpilsOf=(laps,id)=>{
 const {p,w,name}=circuit,half=w/2,merge=p.indexOf(launch.p.at(-1)),leaves=p.indexOf(fork),returns=p.indexOf(back);
 const pieces={grid:even(launch.p,launch.w/2),line:even(p.slice(0,merge+1),half),out:even(p.slice(merge,leaves+1),half),
  inner:even(p.slice(leaves,returns+1),half),loop:even(joker.p,joker.w/2),home:even(p.slice(returns),half)};
 const common={name,about:laps+' apļi pa mālu, vienā no tiem Džokers · auto saduras',loose:true};
 /** Eight up to the fork, one between the forks and the line. In the first lap they begin at the start, 12 points on. */
 const flags=(points,short)=>{
  const loop=(short?pieces.loop:pieces.inner).length,ahead=points.length-pieces.home.length-loop,from=points[0]===pieces.grid[0]?12:0;
  return [...Array.from({length:8},(_,k)=>from+Math.round((ahead-from)*(k+1)/8)),ahead+(loop>>1),points.length];
 };
 const route=jokerRoutes(laps,id,common,pieces,{GATE:9,penalty:10,flags});
 for(const r of [...route.joker.routes,route.joker.none])Object.assign(r,{ground:CLAY,away:true});
 return route;
};
export const vecpilsRoute=vecpilsOf(3,'vecpils');
let rough=null,narrow=null;
/** Slantwise over the yard south of Vaiņodes iela [x,z,width]: from the street and back onto it past the tips of the grass,
 * where the lane on the map turns at right angles. Its ends lie on the street. */
const yardWay=[[70,158.14,9.4],[63.5,156.6,7.6],[60,155.9,7.6],[56.5,155,7.6],[52.7,154,7.6],[49,152.6,7.1],[45.5,150.6,4.3],[42.8,148,4],[41.3,144.5,5.5],[40.4,140.7,4],[38.3,137.2,4],[35.3,134.2,6.6],[32.1,132.2,7.6],[28.4,130.6,7.6],[24.7,129.5,7.1],[20.8,128.6,6.6],[17,127.7,7.1],[13.1,126.9,7.6],[9.3,126,7.6],[5.5,125.3,7.6],[1.7,124.6,7.6],[-2.5,124,7.6],[-6.7,123.4,7.1],[-10.8,123.5,5.6],[-14.3,124.3,4],[-17.9,126.8,4],[-19.6,130.4,4],[-22.9,131.1,4],[-27.1,130.5,4],[-31.1,132.2,6.7],[-35.1,133.7,4],[-46.84,135.13,9.4]];
/** The lanes of Priekule that a race may take when its points ask for it: {p,w,dirt}, where a car gets through, the yard of
 * the old station and the way under the arch of Zviedru vārti among them. `on` are the bits of street that join the yard to Raiņa iela. The planner has them too. */
export function raceLanes(){
 const clear=({p})=>p.every(([x,z],i)=>{
  if(!i)return true;const [a,b]=p[i-1],n=Math.ceil(Math.hypot(x-a,z-b));
  for(let k=0;k<=n;k++)if(blocked(a+(x-a)*k/n,b+(z-b)*k/n,1,false,false))return false;return true});
 const list=town.roads.filter(r=>r.w>=2.4&&(r.w<4.7||r.k==='track')&&!r.one&&!['raceway','airfield'].includes(r.k)&&r.p.every(([x,z])=>x>-2600&&localityAt(x,z)==='Priekule')&&clear(r)).map(({p,w,dirt})=>({p,w,dirt}));
 for(const {p,w} of yardLanes){
  list.push({p,w,dirt:false});if(p.length>2)continue;
  const q=closest(...p[1],true,r=>r.name==='Raiņa iela'),out=[q.x,q.z];
  list.push({p:[p[1],out],w,dirt:false},...[q.s.a,q.s.b].map(e=>({p:[out,e],w:q.s.r.w,dirt:false,on:true})));
 }
 for(let i=1;i<yardWay.length;i++){const [a,b]=[yardWay[i-1],yardWay[i]];list.push({p:[a.slice(0,2),b.slice(0,2)],w:Math.min(a[2],b[2]),dirt:false})}
 for(const e of [yardWay[0],yardWay.at(-1)]){const p=e.slice(0,2),q=closest(...p,true,r=>r.name==='Vaiņodes iela');for(const n of [q.s.a,q.s.b])if(n[0]!==p[0]||n[1]!==p[1])list.push({p:[p,n],w:q.s.r.w,dirt:false,on:true})}
 return list.concat(gateWay,{p:[yardGate,yardLanes[0].p[0]],w:yardLanes[0].w,dirt:false});
}
/** The route of a plan. On one with `gravel`, `rough` tells for every point of the track whether gravel lies there, see limits() in rivals.js.
 * `lanes`: it goes through the narrow lanes, where the opponents cut the corners, see CUT there. */
export function routeOf(plan){
 if(!plan.gravel&&!plan.lanes)return make(plan,nodes);
 const r=make(plan,plan.lanes?narrow??=graph('all',false,raceLanes()):rough??=graph('all'));let under=null;
 r.gravel=true;r.lanes=!!plan.lanes;Object.defineProperty(r,'rough',{enumerable:true,get:()=>under??=r.track.map(([x,z])=>surface({x,z}).type===1)});return r;
}
export const routes=Object.fromEntries(plans.map(p=>[p.id,routeOf(p)]));
/** The race on the ploughed ice. It is known in every season, but driven only in winter, see seasonal() in career.js. */
const iceOf=(laps,id,name)=>{
 const lap=iceLoop.map(p=>({p,w:iceWidth})),length=STEP*Math.round(lapOf(lap)/STEP);
 // Keep the 24 m before the line for the grid. A gate about every 90 m follows the bends.
 const at=Array.from({length:10*laps},(_,i)=>12+Math.round((i+1)*length/(10*STEP)));
 const plan={id,name,about:'Izšķūrēta ledus trase',length,laps,at};
 return {...lay(plan,lap.concat(lap.slice(1))),loose:true,ground:PACKED_ICE};
};
export const iceRoute=iceOf(3,'gramzda','Gramzdas karjers');
/** The three races against E.Z, by their ids in career.js: four laps each, so the records and the races of the players on the same tracks stay apart. */
export const masterRoutes={ligo:vecpilsOf(4,'ligo'),ligo2:gonkaOf(4,'ligo2','Līgo ar Džokeru'),ligo3:iceOf(4,'ligo3','Gramzdas ledus aplis')};
if(winter)routes.gramzda=iceRoute;
/** The race of the story: from the shop through the circle and past the school to the ditch where the Getz still lies. */
export const storyRoute=make({id:'sakums',name:'No Gaismas uz Kalētiem',about:'Aizputes iela, aplis un ceļš gar skolu',via:[[-184,-857],[-190,-612],[-257,-87],[-784,610]],length:1320},graph(true));
