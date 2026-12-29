// The yards of the blocks of flats on Liepājas iela, traced from the LĢIA orthophoto of 2016-2018 (one metre
// a pixel, the picture in data/materials). What lies in the long morning shadow of a house was read from the
// lifted shadows. The drives, lots, lawns, sand pits and paths are where the photograph has them. Which pale
// surface is tired asphalt and which is gravel cannot be told apart from the air with certainty: judged by its
// tint and by what such yards are made of. Plain data without the town, because town.js asks for the grip here.

import {lay,strip as ribbon,OVER} from './soil.js';

/** A closed line through `p`, rounded between the points like something that cars and feet have drawn. */
function round(p,closed=true,step=.8){
 const n=p.length,out=[],at=i=>closed?p[(i+n)%n]:p[Math.min(n-1,Math.max(0,i))];
 for(let i=0;i<(closed?n:n-1);i++){
  const a=at(i-1),b=at(i),c=at(i+1),d=at(i+2),l=Math.hypot(c[0]-b[0],c[1]-b[1]),k=Math.max(1,Math.round(l/step));
  // Shorter arms than usual, so that a long straight side stays straight beside a tight corner.
  const m=(u,v,w)=>[0,1].map(q=>{const t=(w[q]-u[q])/2,e=Math.hypot(w[0]-u[0],w[1]-u[1])/2||1,s=Math.min(1,.8*Math.min(l,Math.hypot(v[0]-u[0],v[1]-u[1]),Math.hypot(w[0]-v[0],w[1]-v[1]))/e);return t*s});
  const f=m(a,b,c),g=m(b,c,d);
  for(let j=0;j<k;j++){
   const t=j/k,h=t*t*(3-2*t),q=t*(1-t)*(1-t),r=t*t*(t-1);
   out.push([b[0]*(1-h)+c[0]*h+q*f[0]+r*g[0],b[1]*(1-h)+c[1]*h+q*f[1]+r*g[1]]);
  }
 }
 if(!closed)out.push(p[n-1]);
 return out;
}
/** A strip `w` metres wide along a line. `w` may change from point to point: [x,z,w]. */
function strip(w,line){
 const l=round(line.map(([x,z])=>[x,z]),false),left=[],right=[],long=[0];
 for(let i=1;i<l.length;i++)long.push(long[i-1]+Math.hypot(l[i][0]-l[i-1][0],l[i][1]-l[i-1][1]));
 const own=line.map(([, ,k])=>k||w),marks=line.map(([x,z])=>{let best=0;l.forEach((q,i)=>{if(Math.hypot(q[0]-x,q[1]-z)<Math.hypot(l[best][0]-x,l[best][1]-z))best=i});return long[best]});
 l.forEach(([x,z],i)=>{
  const [a,b]=l[Math.max(0,i-1)],[c,d]=l[Math.min(l.length-1,i+1)],k=Math.hypot(c-a,d-b)||1;
  let j=1;while(j<marks.length-1&&marks[j]<long[i])j++;
  const t=Math.min(1,Math.max(0,(long[i]-marks[j-1])/(marks[j]-marks[j-1]||1))),h=(own[j-1]+(own[j]-own[j-1])*t)/2,u=(d-b)/k*h,v=-(c-a)/k*h;
  left.push([x+u,z+v]);right.unshift([x-u,z-v]);
 });
 return [...left,...right];
}
const boxOf=p=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const [x,z] of p){a=Math.min(a,x);b=Math.min(b,z);c=Math.max(c,x);d=Math.max(d,z)}return [a,b,c,d]};
const list=[];
const area=(kind,...p)=>list.push({kind,p:round(p)});
const way=(kind,w,...line)=>list.push({kind,p:strip(w,line),line:round(line.map(([x,z])=>[x,z]),false),w});

// --- gravel and worn earth, below the asphalt ---
area('grants',[-411.8,-847],[-408,-848.6],[-403.6,-846.4],[-401,-849.5],[-399.6,-853],[-395.8,-853],[-396.2,-836.5],[-393.5,-831],[-411.8,-831]); // the open lot north of 5B
area('grants',[-306.4,-811],[-300,-812.6],[-298.4,-806.5],[-296,-802],[-296,-798.4],[-306.2,-798.6],[-306.8,-805]);                                // by the gable of 5B
area('grants',[-287.4,-802.9],[-278,-803.4],[-267,-801.8],[-257,-803.6],[-252.6,-802],[-254,-797.8],[-262,-794.2],[-269,-793.8],[-272,-796],[-287,-798]); // where 5 parks
area('grants',[-341,-786.2],[-337.4,-787],[-331,-781.4],[-331.4,-779],[-341,-779.6]);
area('grants',[-283.4,-852.6],[-287.2,-849.6],[-287.6,-843.6],[-287,-840],[-281,-840],[-279.8,-850.5]); // the corner of 3 where the van stands
area('zeme',[-283,-868.4],[-288.6,-867],[-289.4,-860.4],[-284.8,-856.8],[-282,-857]);            // two cars live here
area('zeme',[-411.6,-854],[-411.8,-846],[-407.6,-847.6],[-403.4,-845.6],[-400.6,-849],[-399.6,-854]); // weeds and earth
area('zeme',[-441.2,-1091.6],[-434.5,-1091.4],[-428.4,-1083.4],[-429.8,-1076.4],[-437,-1073.6],[-440.6,-1077.6],[-435.6,-1083],[-440.4,-1087]); // round the gable of 11B
area('zeme',[-349.4,-932.6],[-345.6,-932.8],[-345.4,-924],[-349.6,-923]);

// --- old asphalt ---
way('asfalts',5.4,[-331,-989.6],[-338.6,-983.8],[-342.2,-977],[-342.1,-958],[-342.1,-930],[-341.9,-912],[-340.8,-900],[-340.7,-888],[-340.9,-875]); // 7
way('asfalts',5.3,[-299,-959],[-307.4,-949.6],[-311.8,-942.4],[-312.2,-920],[-312.4,-900],[-312.6,-886],[-311.4,-874]);                      // 1
area('asfalts',[-314,-906.4],[-318.6,-905.6],[-318.5,-890],[-318.2,-884.6],[-314,-883]);                                             // cars nose to the lawn
area('asfalts',[-327,-876.4],[-320.4,-879],[-317,-884.2],[-313,-885],[-309.6,-880.4],[-307.6,-874],[-304,-869.6],[-304,-866.4],[-311,-868.2],[-327,-869.6]);
way('asfalts',5.4,[-265,-929.4],[-272.4,-921],[-277.6,-913],[-279,-904],[-279.6,-885],[-280.2,-862],[-281.4,-841]);                       // 3
way('asfalts',6.4,[-346,-873.2],[-330,-872.8],[-312,-872.4]);                                                                          // north of 5A
way('asfalts',4.6,[-306.6,-869.4],[-302.2,-860],[-296.4,-850],[-291,-841]);
area('asfalts',[-294.8,-842],[-293.8,-838],[-301.5,-832.4],[-311,-830],[-322,-830.4],[-322,-826.4],[-315.6,-826],[-309.4,-820.8],[-303.4,-818.8],[-297,-820.8],[-288,-820.8],[-288,-827.4],[-284,-832.8],[-277.5,-836.6],[-276,-842],[-284.6,-842.2],[-289,-841]); // where all the drives meet
area('asfalts',[-294.2,-823],[-294.6,-812],[-295.8,-804],[-296,-797],[-285.6,-797],[-286.2,-811],[-288.8,-816.6],[-288.8,-823]);
way('asfalts',6.6,[-335.6,-796.7],[-318,-796.9],[-296,-796.7],[-280,-796.4],[-270,-796.4,5.2],[-262,-797.6,5],[-252.4,-801.4,4.8]);       // 5
way('asfalts',5.4,[-333.8,-797],[-334.4,-789],[-337,-783.2],[-352,-782.8],[-375.6,-783.6]);                                           // round to 7A
way('asfalts',5.4,[-374.4,-783],[-374.2,-791.6],[-390,-793.6],[-404,-795.8],[-407.6,-786],[-408.8,-776],[-409.6,-757],[-411,-745]);
way('asfalts',5.6,[-416.4,-829.5],[-396,-829.4],[-365,-829.4],[-340,-828.8],[-314,-828.2]);                                           // 5B
way('asfalts',4.6,[-413.6,-856],[-413.9,-842],[-413.9,-828]);
way('asfalts',3.9,[-398,-857.4],[-397.8,-843],[-397.4,-829.4]);
way('asfalts',3.9,[-350,-862],[-348.2,-852],[-346.4,-842],[-346.4,-829]);
way('asfalts',6.4,[-429,-855.2,4.6],[-415,-856,5.8],[-398,-857],[-380,-856.8],[-366,-858,7],[-355,-861.6],[-345,-869.8]);                // the yard road
area('asfalts',[-356,-866.6],[-353.4,-870],[-353.8,-876],[-346,-877.2],[-337.8,-878.4],[-335,-875.4],[-335,-869.4],[-342,-868.6],[-344.4,-861],[-345.8,-853],[-350.4,-854.6],[-356,-857.4]);
area('asfalts',[-409.2,-866],[-407.2,-873],[-401,-873],[-398.4,-866.4],[-393,-861],[-393,-856],[-420,-856],[-420,-857.6],[-412.4,-860.8]);
area('grants',[-409.6,-881.4],[-411.2,-880],[-410.8,-871],[-408.6,-868.4],[-405,-869],[-406,-881]);
way('asfalts',4.7,[-406.6,-912],[-405.8,-900],[-404.6,-884],[-403.8,-868]);
// The garages: one apron all round them.
area('asfalts',[-421.4,-985],[-415.8,-985],[-415.6,-973],[-413.2,-966.6],[-407,-964],[-400,-957],[-391,-949.6],[-382.6,-943.4],[-377,-941],[-371,-932],[-364,-924.6],[-357.4,-921.4],[-350.4,-922],[-345.4,-919],[-341.5,-914],
 [-338.4,-908],[-338.4,-901.6],[-342.4,-902.4],[-346,-905.6],[-352,-907.3],[-372,-907.6],[-396,-907.7],[-401,-906.2],[-403.6,-901.6],[-408.2,-901],[-410,-906],[-414.4,-910.6],[-424,-914],[-437,-916],[-441.8,-919],[-443.8,-925],[-443,-936],[-437,-947],[-429,-960],[-422.4,-970]);
way('asfalts',5,[-415.4,-999,4.4],[-417.4,-985],[-418.8,-975]);
way('asfalts',5.4,[-430.4,-1109.4],[-436.4,-1106],[-459,-1087],[-481,-1068.6]);                                                         // between 11A and 11B
way('asfalts',5.4,[-412.6,-1000.4],[-448,-1034.4],[-480.6,-1067]);
way('asfalts',5.4,[-411.4,-1000.6],[-402,-1011.6],[-391.6,-1020],[-376,-1026.4],[-360.6,-1031.6]);                                         // Rietumu iela
way('asfalts',3.7,[-480.4,-1066.4],[-502,-1033],[-507,-1021]);
area('asfalts',[-478,-1065.6],[-473.6,-1071.4],[-472.8,-1076.4],[-479,-1083.2],[-485.4,-1089.6],[-490.4,-1096.6],[-488.2,-1102],[-493.4,-1107.4],[-500.6,-1101.4],[-508,-1099],[-508.4,-1092.6],[-499.4,-1089.6],[-495.2,-1083],[-497.4,-1078.4],[-493,-1072.6],[-486,-1066.4]);
way('asfalts',4,[-489.4,-1077.6],[-504,-1065],[-517.6,-1053.6],[-524,-1057.4]);
// --- lots without a lane of their own ---
area('grants',[-389.6,-797.4],[-380,-797.2],[-369.4,-795.4],[-369,-787.2],[-363.5,-784.3],[-372,-780.6],[-384,-782.2],[-385,-790],[-389.6,-792]);   // in front of 7A
area('grants',[-540.4,-1129],[-534.5,-1126.5],[-530.3,-1121],[-522.2,-1113.6],[-519,-1112.6],[-517.4,-1108],[-511.6,-1101.4],[-506.5,-1098],[-506.3,-1091.5],[-512,-1086.8],[-515.7,-1078],
 [-520.4,-1070],[-524.2,-1063.4],[-520.6,-1056.8],[-523.2,-1052.9],[-528,-1055.2],[-535,-1062],[-541,-1064.6],[-546,-1070],[-545.4,-1082],[-547.6,-1096],[-549.6,-1110],[-552,-1121],[-548,-1126.4]); // the lot of 11C
area('grants',[-540.4,-1129],[-539.2,-1137.5],[-536.5,-1143],[-533,-1142],[-533.4,-1134],[-534.5,-1126.5]);
// --- concrete slabs ---
area('betons',[-474.6,-1117.4],[-482,-1111],[-488.4,-1105],[-488.8,-1101.6],[-483.6,-1103.8],[-465.6,-1086.2],[-461,-1090],[-459.6,-1098],[-463.6,-1104.6],[-470,-1112]); // behind 11A
// --- grass again, on top ---
area('zale',[-418,-955.6],[-415,-956.6],[-411.4,-951],[-409.4,-947],[-411,-944.2],[-416,-944.2],[-418.4,-947.6]);
// --- sand ---
area('smiltis',[-368.6,-845.6],[-366.4,-847.4],[-362.8,-847],[-361.2,-844],[-362.6,-840.8],[-366,-840.2],[-368.4,-842.2]);
area('smiltis',[-332.8,-890.6],[-331,-891.8],[-329,-890.4],[-329,-888],[-331.4,-887.2],[-333,-888.4]);
area('smiltis',[-358.4,-792.6],[-355.6,-794.2],[-352.4,-793],[-352.2,-789.8],[-355.4,-788.6],[-358.4,-789.8]);

const firm={asfalts:0,betons:0,grants:1,zeme:1,smiltis:2,zale:2};
for(const a of list){a.box=boxOf(a.p);a.type=firm[a.kind]}
export const yardAreas=list;
const last=[...list].reverse(),reach=[-556,-1146,-250,-742];
// Which of them come near each square of 8 metres, still from the top down.
const CELL=8,wide=Math.floor((reach[2]-reach[0])/CELL)+1,squares=Array.from({length:wide*(Math.floor((reach[3]-reach[1])/CELL)+1)},()=>[]);
{const cell=(v,k)=>Math.floor((Math.min(reach[k+2],Math.max(reach[k],v))-reach[k])/CELL);
 for(const a of last)for(let j=cell(a.box[1],1);j<=cell(a.box[3],1);j++)for(let i=cell(a.box[0],0);i<=cell(a.box[2],0);i++)squares[j*wide+i].push(a)}
function within(x,z,p){
 let yes=false;
 for(let i=0,j=p.length-1;i<p.length;j=i++){const b=p[i][1],v=p[j][1];if((b>z)!==(v>z)&&x<(p[j][0]-p[i][0])*(z-b)/(v-b)+p[i][0])yes=!yes}
 return yes;
}
/** What lies here: an area of the list, or null on the lawn and outside these yards. */
export function yardAt(x,z){
 if(x<reach[0]||x>reach[2]||z<reach[1]||z>reach[3])return null;
 const some=squares[Math.floor((z-reach[1])/CELL)*wide+Math.floor((x-reach[0])/CELL)];
 for(let i=0;i<some.length;i++){const a=some[i],box=a.box;if(x>=box[0]&&x<=box[2]&&z>=box[1]&&z<=box[3]&&within(x,z,a.p))return a}
 return null;
}
/** Is anything but grass within `pad` metres? For trees and for what is put down later. */
export function yardFirm(x,z,pad=0){
 if(x<reach[0]-pad||x>reach[2]+pad||z<reach[1]-pad||z>reach[3]+pad)return false; // most trees of the town
 for(let i=pad?0:8;i<9;i++){const a=yardAt(x+pad*Math.cos(i*Math.PI/4)*(i<8),z+pad*Math.sin(i*Math.PI/4)*(i<8));if(a&&a.kind!=='zale')return true}
 return false;
}

// Where a mission stops, see missions.js: nothing solid stands within `r` metres.
export const yardStop={x:-326,z:-827.8,r:10.5};
// Slabs and trodden lines across the lawns: [width, kind, points].
export const yardPaths=[
 [1.3,'plates',[-332,-888.6],[-326.6,-885],[-321,-880.6],[-318.4,-878.4]],
 [1.1,'taka',[-338.6,-907.6],[-334,-905.4],[-328,-905.2],[-321,-907],[-317.6,-908.4]],
 [1,'taka',[-316.6,-905.4],[-317.6,-917],[-316.4,-930],[-315.6,-944]],
 [1.9,'plates',[-303.6,-869],[-294,-869.4],[-283.6,-869.4]],
 [1.2,'taka',[-303.4,-818.6],[-300.8,-814.4],[-296,-811.4]],
 [.9,'taka',[-372.8,-853.6],[-370.4,-849],[-366,-845]],
 [.9,'taka',[-356,-796],[-355.4,-792],[-353.6,-786]],
 [.8,'taka',[-349,-806.4],[-335,-804.4],[-322,-804.2],[-309,-806.4]],
 [.9,'taka',[-309.4,-866.4],[-306.4,-858],[-306.6,-849],[-313,-841],[-322,-833]],
 [.9,'taka',[-427,-1078],[-412,-1084],[-399.6,-1086]],
 [1,'taka',[-546.4,-1084],[-552,-1086]]
].map(([w,kind,...p])=>[w,kind,...round(p,false)]);
// Where wheels have left the drive for the grass, one pair of ruts each: [points, how deep 0..1].
export const yardRuts=[
 [[[-278.8,-899],[-283.6,-896.6],[-287.4,-892.4]],.8],[[[-279.4,-886],[-284,-883.4],[-287,-879.4]],.6],
 [[[-341.6,-958],[-346.4,-955],[-348.8,-950]],.7],[[[-341.8,-944],[-346.6,-941.4],[-349,-937.6]],.9],
 [[[-311.8,-934],[-316,-931.4],[-318.4,-927.4]],.5],
 [[[-341,-895],[-337.2,-892],[-335,-887]],.6],
 [[[-392,-829.8],[-388,-834],[-381,-834.4],[-376,-830.6]],.7],
 [[[-338,-829],[-333.4,-833],[-327,-833.6],[-321,-830]],1],
 [[[-344.8,-846],[-341.6,-848.6],[-338.4,-852]],.6],
 [[[-350.6,-783.4],[-352,-787],[-351.6,-790]],.4],
 [[[-409,-882],[-411.6,-886],[-412,-891]],.7],
 [[[-441,-1027.6],[-435.6,-1027.4],[-428,-1021],[-421.6,-1008.6]],.5],[[[-423.6,-1011],[-429,-1011.4],[-436,-1017.4],[-441,-1027.4]],.7],
 [[[-485.6,-1063.6],[-494,-1059.4],[-505,-1053.4],[-518.6,-1045.6]],1],
 [[[-292.6,-812],[-287,-811],[-282.6,-809]],.7]
].map(([p,deep])=>[round(p,false),deep]);
// Dug kitchen gardens beside the yard road: [corners, one end of a furrow, the other].
export const yardSoil=[
 [[[-443.6,-897.6],[-433,-895],[-427.6,-889.4],[-429,-883],[-443,-883.4]],0],
 [[[-427.6,-885],[-412.8,-882.6],[-412.4,-877.6],[-428,-879.4]],0],
 [[[-446.8,-876.4],[-433,-874.6],[-433.4,-870],[-447,-871.4]],0],
 [[[-431.6,-878.6],[-429,-878.4],[-427.6,-861.4],[-433,-862]],1],
 [[[-426.4,-866.4],[-421.6,-866.8],[-421,-860.8],[-427,-861.2]],1]
];

const P=Math.PI,Q=P/4;
// Cars that stood in the photograph, or stand where the ground shows that somebody always parks: [x,z,heading].
export const yardCars=[
 [-283.9,-802.3,-.2],[-281,-801.9,P+.03],[-278.6,-801.2,-.05],[-275.1,-801.9,.02],[-271.9,-801.8,P-.04],[-303,-804.8,.24],           // 5 and the gable of 5B
 [-386.8,-798.9,P/2+.03],[-381,-784,.06],[-368.6,-792.7,.1],                                                                       // 7A
 [-401.4,-838,.12],[-405.4,-840.8,1.25],[-407,-835.9,P/2],                       // 5B
 [-286.3,-846.4,P+.05],[-286.5,-864.8,P/2-.08],[-286.4,-861.4,P/2+.06],                                                            // 3
 [-316.7,-901.2,.02],[-316.6,-889.4,P-.03],[-347.5,-928.4,.02],[-347.9,-951.7,-2.69],                                             // 1 and 7
 [-427.5,-950.3,.72],[-359.6,-917.6,1.52],[-393.7,-942.3,2.2],                                                                    // the garages
 [-537.4,-1113.2,Q],[-534.2,-1110.2,Q+.05],[-531,-1107.2,Q-.04],[-527.9,-1104.3,Q+P],[-531.4,-1099.4,Q+.1],[-521,-1088.8,2.2],[-519.1,-1091.4,2.24],[-532,-1074,2.16],[-530,-1076.8,2.24+P], // the lot of 11C
 [-478.7,-1079.5,Q],[-481.7,-1082.5,Q+P],[-484.8,-1085.5,Q-.05],[-476,-1111.2,3*Q],[-467.6,-1103.6,Q+.06]                             // 11A
];
// The wheels feel all of it. Loose sand drags like gravel.
for(const a of list)lay(a.p,a.kind==='smiltis'?1:a.type,OVER);
for(const [p] of yardSoil)lay(p,1,OVER);
for(const [w,kind,...p] of yardPaths)ribbon(p,w,kind==='plates'?0:1,OVER);

let rims=null;
/** Where hard ground ends, every 55 cm: {out:[[x,z,out x,out z,kind]] beside the lawn, joints: the same where gravel meets asphalt}. */
export function yardRims(){
 if(rims)return rims;
 rims={out:[],joints:[]};
 for(const a of yardAreas)if(a.kind!=='zale'&&a.kind!=='smiltis'){
  let left=.4,area=0;a.p.forEach(([x,z],i)=>{const q=a.p[(i+1)%a.p.length];area+=x*q[1]-q[0]*z});
  a.p.forEach((q,i)=>{
   const t=a.p[(i+1)%a.p.length],l=Math.hypot(t[0]-q[0],t[1]-q[1])||1,nx=(t[1]-q[1])/l*Math.sign(area),nz=(q[0]-t[0])/l*Math.sign(area);
   for(;left<l;left+=.55){
    const x=q[0]+(t[0]-q[0])*left/l,z=q[1]+(t[1]-q[1])*left/l,o=yardAt(x+nx*.7,z+nz*.7);
    const close=yardAt(x+nx*.2,z+nz*.2); // the edge of a drive inside another is no edge
    if(!o||o.kind==='zale'){if(!close||close===a||close.kind==='zale')rims.out.push([x,z,nx,nz,a.kind])}
    else if(a.type===1&&o.type===0&&yardAt(x-nx*.4,z-nz*.4)===a)rims.joints.push([x,z,nx,nz]);
   }
   left-=l;
  });
 }
 return rims;
}
