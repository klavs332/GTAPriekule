import {drives,floor,asphalt} from './pulvera-yard.js';
import {centrePads} from './stops-centre.js';
import {gatePads,gateBays} from './stops-gates.js';
import {gravelPads} from './stops-gravel.js';
import {lay,kindOf,YARD,SQUARE} from './soil.js';
import gravel from '../data/gravel_yards.json';
// Worn paved squares and yards that ground.js paints straight from the aerial photograph.
// In a list of their own, so that nothing is planted or put down on them, see clear.js.
export const hardGround=[
 [[432,-468],[444,-493],[484,-474],[464,-437],[455,-434],[424,-450]],
 [[-186,-721],[-177,-717.4],[-151.3,-715.6],[-142.2,-712.5],[-146.4,-705.4],[-165.5,-706.8],[-181.95,-704.2],[-185,-701.1]],
 [[-189.51,-785.1],[-189.97,-751.8],[-193.11,-757.6],[-192.78,-778.5]],
 [[-234.1,-310.6],[-220.7,-309],[-219.4,-302.5],[-222.4,-301.3],[-224.2,-303],[-235.4,-303.6]],
 [[-197,-526.84],[-204,-526.83],[-204,-524.78],[-197,-524.68]],
 [[-191.3,-401],[-167,-398],[-166,-384],[-180,-381],[-194,-385],[-195,-389.7],[-191.6,-391.2]],
 [[-71,-507],[-62,-522],[-49,-539],[-38,-534],[-19,-520],[-27,-500],[-56,-490],[-73,-489],[-67,-501]],
 [[1175,-401],[1216,-440],[1222,-433],[1181,-394]],
 [[1177,-398],[1219,-437],[1221,-435],[1179,-396]],
 [[-183,-855],[-153,-853],[-148,-823],[-163,-823],[-165,-804],[-181,-805]],
 [[-333,68],[-320,68],[-314,71],[-304,85],[-302,96],[-303,106],[-312,106],[-314,93],[-325,91],[-334,82]],
 [[-348,73.6],[-343,75],[-312,80.8],[-311,86.2],[-344,79.8]],
 [[-303,95],[-294,92],[-286,88],[-279,86.5],[-261,94],[-261,90],[-273,84],[-288,78],[-301,84]],
 [[-329,61],[-317,59],[-312,56],[-305,48],[-301,42],[-299,43],[-303,57],[-309,63],[-323,64]],
 [[213,-430],[220,-433],[248,-419],[244,-414],[232,-412],[224,-416],[215,-419]],
 // Pavers from Gaisma to the footway on Aizputes iela.
 [[-173.7,-804.8],[-173.8,-793.5],[-179.9,-793.6],[-179.7,-804.8]],
 // The lot at Peldu iela 3, behind the roadside trees and open to Peldu iela, up to the wall of the building, and the corner at the bus stop beside it.
 [[-185,-437],[-166,-434.1],[-165.8,-430],[-165.9,-419],[-166.2,-410],[-167.2,-405],[-168.4,-403],[-168.4,-397.5],[-187.6,-397.5],[-186.8,-404.3],[-185.7,-415.7],[-184.6,-426.4]],
 [[-194.6,-389.6],[-191,-391],[-191,-401],[-193.6,-401]],
 // The yard at Aizputes iela 13 between No. 13B and the L-shaped sheds, up to the trees along the street.
 [[-240.6,-502.3],[-240.8,-463.4],[-223.6,-465.2],[-223.9,-469.4],[-209.4,-471.1],[-208.4,-474],[-208.2,-487],[-208.2,-495.6],[-205.2,-497.5],
  [-204.6,-513.2],[-208,-514.2],[-209,-519.5],[-217,-519.5],[-217,-512.4],[-226.4,-512.4],[-226.5,-509.2],[-233,-507.5],[-238.5,-506]],
 // The end of Baznīcas iela, wide enough to turn between the shed, the farm and the lawn of No. 23A.
 [[450,-247],[452.2,-251],[454.7,-252.6],[464.1,-254.3],[486.4,-252.5],[495.5,-241.3],[499.7,-223.9],[496.8,-222.7],[493.4,-209.9],[492.6,-207.5],
  [484,-209.8],[476,-212.6],[470.5,-214.6],[466,-219],[463.9,-225.5],[459.9,-227.8],[458.6,-231.6],[456.5,-238]],
 // The open square on Tirgoņu iela between No. 3 and the old store, up to the middle of the street.
 [[332.3,-607.7],[326.3,-609.5],[329,-618],[331.2,-628.4],[334.5,-641],[337.2,-652.8],[340.6,-661.2],[343.5,-665.6],[357,-661.5],[365.4,-683],[377.9,-683],[359.78,-634.73],[349,-604.3],[341.5,-604.6]],
 // In front of the garage row by the paint shop.
 asphalt
];
// These are one sheet of asphalt: it covers the shoulders of the lanes across it and the gravel at the doors.
export const asphaltLots=hardGround.slice(16),turningYard=hardGround[19];
// School car park beside the stadium.
export const schoolLot=[[-502,49],[-486,47],[-479,33],[-462,32],[-455,41],[-450,51],[-446,57],[-502,54]];
// Packed gravel around the workshops and farm sheds, each with the lawns left in it. Made by tools/gravel_yards.py.
export const gravelYards=[...gravel,...drives.map(p=>[p])];
/** Worn paved squares on the open aerial map in the order they are painted: outline, colour, colour in winter. Lawns among them cover what lies below. */
export const squares=[
 [floor,'#96938b'],
 [hardGround[0],'#98948d'],
 ...gateBays.map(p=>[p,'#9b9691']),
 ...gatePads.map(p=>[p,'#b1aa9d']),
 ...centrePads.map(p=>[p,'#afa89b']),
 ...gravelPads.map(p=>[p,'#bc9d7e']),
 // The widened approach on Raiņa meets the two Aizputes branches.
 [hardGround[1],'#9b9691'],
 [hardGround[2],'#9a9691'],
 [hardGround[3],'#a59f94'],
 [hardGround[4],'#948f87'],
 // The car park at Aizputes 7 leaves a small planted island at the charger.
 [hardGround[5],'#a69d91'],
 [hardGround[6],'#9c9993'],
 [hardGround[7],'#bb936d'],
 [hardGround[8],'#9c9b95'],
 // The apron in front of the former post office broadens at the parcel
 // locker. Leave a tapering lawn between the two paths by the florist.
 [hardGround[9],'#a59f96'],
 [[[-180,-848],[-170,-847.6],[-170.3,-838.6],[-171.3,-836.6],
   [-171.3,-828.8],[-174,-827.6],[-177.6,-826.8],[-180,-826.2]],'#9bb260'],
 // Galvenā / Aizputes: the lawn continues behind the crossing to the parcel locker.
 [[[-180.6,-854],[-153,-853],[-153,-849.3],[-176,-849.3],[-178.4,-847],
   [-179,-823],[-180.9,-823]],'#bdb59c'],
 [[[-168,-850],[-164,-850],[-164,-823],[-169,-824]],'#bdb59c'],
 [[[-181,-826.8],[-165.5,-828],[-159,-822],[-159,-811],[-181,-809]],'#bdb59c'],
 [[[-162,-863],[-128,-860],[-122,-874],[-160,-877]],'#908e89','#c9ced3'],
 [[[-179,-862.4],[-165,-861.3],[-159,-861],[-158,-858.4],[-178,-859.8]],'#aeaa99'],
 [[[-191.4,-872.6],[-201.2,-879.9],[-201.2,-886.1],[-189,-884],[-189,-872.6]],'#87827b','#c9ced3'],
 // The shop apron is grey block paving, with red blocks under the portico.
 // Keep the gravel pull-off on the rail side outside the asphalt colour range.
 [[[0,-672],[8,-680],[31,-669],[44,-657],[48,-646],[53,-642],[46,-638],[-3,-665]],'#898580','#c9ced3'],
 [[[6,-640],[20,-649],[34,-642],[40,-638],[39,-634],[25,-633]],'#9ba55e'],
 [[[58,-631.6],[61,-643],[80,-640],[121,-624],[130,-616],[129,-612.7],
   [101,-619.6],[76,-625.1],[62,-628.1]],'#bdb59c','#c2c6c8'],
 [[[86.5,-625.9],[93.7,-623.9],[92.7,-621.2],[85.3,-622.98]],'#b6ae7e','#bdbec1'],
 [[[52,-621],[65,-620.1],[91,-614],[127,-605],[150,-595],[142,-589],
   [109,-597],[78,-608],[62,-613]],'#b49179','#b7babc'],
 // School car park beside the stadium, from the LĢIA orthophoto.
 [schoolLot,'#8b8984','#c9ced3'],
 // Paving from the west drive to the school steps and around the service side.
 [[[-454,5],[-440,6],[-443,27],[-450,27],[-454,23]],'#ada597','#c9ced3'],
 [[[-446,39],[-436,35],[-424,34],[-416,35],[-417,38],[-436,38],[-446,42]],'#bdb59c','#c9ced3'],
 // Follow the inside of the L-shaped school wing. The paved court
 // continues through the arch and joins the drive on the west side.
 ...hardGround.slice(10,14).map(p=>[p,'#c3b9a2','#c9ced3']),
 // Local yard access between the shop, warehouse and the main carriageway.
 [hardGround[14],'#95928a'],
 [hardGround[15],'#a59f96'],
 [hardGround[16],'#a69d91'],
 [hardGround[17],'#a69d91'],
 [hardGround[18],'#8f8c87'],
 [hardGround[19],'#9d9994'],
 [hardGround[20],'#a29a92'],
 [hardGround[21],'#8b8984']
];
for(const p of gravelYards)lay(p,1,YARD);
for(const [p,fill] of squares)lay(p,kindOf(fill),SQUARE);
