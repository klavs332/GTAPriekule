import {blockId,fitGarages,yardWalls,atPulveris,alongRow} from './pulvera-yard.js';
import {route,points,pools,addLigo,clearOfLigo} from './ligo.js';
import {cushion,cushioned} from './cushion.js';
import town from '../data/town.json';
import north from '../data/north.json';
import paplaka from '../data/paplaka.json';
import {atVecpils,lanes as vecpils,vecpilsTrees,CLAY} from './vecpils.js';
import {addVainodeRoad} from './vainode-road.js';
import {addBunka,bunkaStart} from './bunka.js';
import {iceLoop,iceWidth,PACKED_ICE} from './gramzda-ice.js';
import {addGramzda} from './gramzda.js';
import {addVainode,addPurmsati} from './vainode.js';
import {addPurmsatiRoad} from './purmsati-road.js';
import {extent,onLand,inBunka,inPurmsati,atGramzda} from './extent.js';
import survey from '../data/survey.json';
import roofs from '../data/roof_colors.json';
import addressData from '../data/addresses.json';
import registry from '../data/cadastre.json';
import surfaces from '../data/roof_fit.json';
import fineColours from '../data/aerial_roofs.json';
import annexes from '../data/annexes.json';
import streets from '../data/street_spans.json';
import facadeSurvey from '../data/facade_survey.json';
import medicalWing from '../data/hospital_wing.json';
import entrances from '../data/entrances.json';
import chimneys from '../data/chimneys.json';
import visualMatches from '../data/visual_matches.json';
import corridorPhotos from '../data/corridor_photos.json';
import extraPhotos from '../data/extra_corridor_photos.json';
import infill from '../data/corridor_missing.json';
import roofPlanes from '../data/corridor_roofs.json';
import dormers from '../data/corridor_dormers.json';
import porches from '../data/corridor_porches.json';
import frontPaths from '../data/front_paths.json';
import crowns from '../data/street_canopy.json';
import streetYards from '../data/street_yards.json';
import lowPlants from '../data/plant_rows.json';
import {H,clamp} from './height.js';
import {atGetz} from './ditch.js';
import {plant,occupied,strike,report,partFrom,topple} from './impacts.js';
import {against,world,setWorld} from './contact.js';
import {winter} from './season.js';
import {move} from './dynamics.js';
import {SCHOOL,schoolSteps,overSchool} from './school-roof.js';
import {aloft,hop,mound} from './jump.js';
import {shops as lots,lotAt,kings,spot,local,isRow,isLot,row,inRow,inHall,FENCE} from './places.js';
import {roadSpecs} from './specs.js';
import {dimensions} from './vehicle-dimensions.js';
import {gardenRuns,gardenShrub,frontBeds,loadingYard,paverYard} from './baznicas.js';
import {fitPorch18} from './baznicas-18.js';
import {outline16} from './baznicas-16.js';
import {lockerOutline} from './peldu-3.js';
import {airfieldAxes,airfieldPads,airfieldStart} from './airfield.js';
import {yardLanes,yardGate} from './station-yard.js';
import {widenRoads,clearRoads} from './road-width.js';
import {joinPumpura} from './valley-bridge.js';
import {pavedAt} from './paving.js';
import {yardFirm} from './liepajas-map.js';
import {cornerAt} from './corners.js';
import {streetStyle} from './neighbourhoods.js';
import {schoolTrack,trackWidth,stadiumPads} from './stadium.js';
import {soilAt,overAt,lay,strip,kindOf,LAND,SQUARE,LOT,PATH,OVER} from './soil.js';
import {asphaltLots,turningYard} from './forecourts.js';
import {slabWall,toStreet} from './aizputes-7.js';
import {gateHouse,opening,along,widenGate} from './zviedru-varti.js';
import {joinDambja,barriers as damWalls,onDam} from './dambja-dam.js';
export {town,H};export {specs} from './specs.js';
export const streetLengths=streets.metres;
// Nothing grows on the lots of the workshops.
town.lowPlants={...lowPlants,rows:lowPlants.rows.filter(([x,z,u,v])=>!lotAt(x,z,1)&&!lotAt(u,v,1)&&!lotAt((x+u)/2,(z+v)/2,1))};
// The survey took two things on the asphalt in front of the culture house for hedges.
town.lowPlants.rows=town.lowPlants.rows.filter(([x,z,u,v])=>Math.hypot((x+u)/2+61,(z+v)/2+496)>8);
// The survey includes the crowns above the low, clipped hedge at No. 7.
// Keep its measured line, clear the view of the windows above the hedge.
// A wire fence stands between the two buildings of Aizputes iela 7 instead of the hedge, see aizputes-7.js.
town.lowPlants.rows=town.lowPlants.rows.filter(([x,z])=>!(x===-206.7&&z===-383.24)
 // Nor do hedges grow on the square on Tirgoņu iela.
 &&!(x===343&&z===-664.84||x===339.32&&z===-638.59||x===327.28&&z===-615.41));
town.lowPlants.rows=town.lowPlants.rows.map(([x,z,u,v,h,r,...rest])=>
  x>=-47&&x<=-6&&z>=-375&&z<=-364?[x,z,u,v,1.09,.49,...rest]:[x,z,u,v,h,r,...rest]);
// Dense green down to the ground between Aizputes iela and the car park at Peldu iela 3.
town.lowPlants.rows.push([-187,-428,-187.6,-419,2.9,.9],[-187.6,-419,-188.2,-410,2.95,.9],[-188.2,-410,-188.9,-400,2.8,.9]);
// A continuous dark panel fence, previously inferred to be a hedge.
const yardFence=town.fences.findIndex(p=>p.some(([x,z])=>x===42.85&&z===-673.38));
if(yardFence>=0){
 delete town.lowPlants.mapped[yardFence];
 town.lowPlants.barriers[yardFence]='panels';
}
// Illustrated path from the new public entrance to the existing sidewalk.
// The factory door opens onto the footway now, see aizputes-7.js.
town.frontPaths=frontPaths.filter(a=>a.i!==663984071).concat({i:659613529,kind:'path',w:1.55,
  p:[[-208.85,-210.41],[-219.2,-212.1],[-221.83,-212.85]]});
// Low, soft planting at the foot of the tower and beside the school lawn.
// The clipped rows and gaps are modelled by eye. Leave the paths clear.
// Low groups on the pond lawn and at the edge of the garage yard.
const parkBeds=[
 [-178,-514,.74,1.34],[-177,-515.2,.96,1.28],[-176.2,-516.1,1.38,1.51],
 [-174.5,-517.8,.81,1.42],[-175.1,-519.3,1.53,1.62],[-175.5,-521.3,.85,1.29],
 [-202,-516.8,1.62,1.91],[-202.4,-518.9,1.94,1.64],[-201.6,-521.3,2.1,1.67],
 [-201,-523,1.58,1.71],[-203,-528.1,2.2,1.69],[-204.7,-529.6,2.27,1.9],
 [-198,-599,1.93,1.53],[-198.7,-597,2.43,1.88],[-200.2,-595,2.68,1.65],
 [-201.6,-592.4,1.8,1.78],[-200.3,-590,1.94,1.92],
 // A break by the shelter leaves a view of the allotment from Smilšu iela.
 [1276.08,-270.99,.39,.68],[1271.6,-275.14,1.04,.68],
 [1276.32,-272.33,.63,.94],[1276.89,-273.64,1.03,1.12],
 [1277.27,-275.05,1.74,1.28],[1278.34,-276.53,2.64,1.61]
];
// The narrow bed south of the Slimnīca sign is on the far side of the
// paving. Clear the old canopy samples from the new forecourt.
const factoryBed=([x,z])=>x>=-222&&x< -218&&z> -310&&z< -303;
for(let i=0;i<10;i++){
 parkBeds.push([-218.19-i*.091,-305.14+i*.535,.63+.14*Math.cos(i*1.72),.39+.05*Math.sin(i*3.7)]);
}
for(const [x,z,n,dx,dz,h] of [
 [-326.6,43.5,8,-.52,1.42,1.97],[-331.6,55.55,5,-1.23,.42,1.64],
 [-314.47,44.82,4,.72,-1.53,1.45],[-313.4,28.92,4,.21,1.21,1.19],
 [-287.4,107.82,6,.24,1.25,1.53],[-282.2,111.7,4,1.24,.39,1.27],
 [-278.75,184.9,21,-.17,-1.16,1.96],
 [-196.17,-776.45,12,-.019,.972,1.04],
 [1278.94,-278.33,9,.23,-1.63,2.84],
 [1270.71,-275.7,3,-.93,-.77,1.08]
]){
 for(let i=0;i<n;i++)parkBeds.push([x+i*dx,z+i*dz,h+.11*Math.cos(i*13.47),1.35+.13*Math.cos(i*17)]);
}
{ // The lawns beside Dambja iela 4 belonged to the industrial zone and were drawn as one paved yard.
 const zone=town.zones.find(([k,p])=>k==='industrial'&&p.some(([x,z])=>x===-63.26&&z===124.54))[1];
 zone.splice(9,5,[61,53],[36,56],[24,67],[10,74],[-7,78.6],[-20.7,88.6],[-27,103],[-32,129],[47,145],[46,126],[41,101],[51,91],[87,97],[107,109],[98,145],[165.46,170.29]);
}
const ponds=town.zones.filter(([k])=>k==='water').map(([,p])=>p);
// Split the line at the door of Baznīcas 2 for the footpath.
const fences=streetYards.fences.filter(([id,p])=>id!==659613553||p[0][0]!==-133.38);
town.streetYards={...streetYards,fences:fences.concat(gardenRuns),
 shrubs:streetYards.shrubs.filter(p=>!factoryBed(p)&&!inside(...p.slice(0,2),loadingYard)&&!inside(...p.slice(0,2),turningYard)).map(gardenShrub).concat(parkBeds,frontBeds)
 .filter(([x,z])=>!(x===-206.25&&z===-387.75)&&!lotAt(x,z,1)&&!ponds.some(p=>inside(x,z,p)))};
// Low growth along the ditch behind Kings, with gaps at the parking area.
for(const [u,v,n,du,dv] of [[-2,21,14,1.45,.09],[23,-21,14,.25,1.42],[22,-33,9,1.33,-.14]]){
 for(let i=0;i<n;i++)town.streetYards.shrubs.push([...spot(kings,u+du*i,v+dv*i),2.6+.54*Math.sin(i*4),1.75]);
}
for(const shrub of town.streetYards.shrubs){
  if(shrub[0]===-196.25&&shrub[1]<-766&&shrub[1]>-774)shrub[2]=1.06;
  if(shrub[0]===-212.75&&shrub[1]===-209.75)shrub.splice(0,4,-212.39,-215.54,1.04,1.04);
  if(shrub[0]===-213.25&&shrub[1]===-207.25)shrub[2]=1.16;
}
const approaches=new Map(town.frontPaths.map(a=>[a.i,a]));
town.roads=town.roads.flatMap((r,i)=>{
 const edit=streets.edits[i];
 if(!edit)return [r];
 if(edit.i!==r.i)throw Error('Atjaunini ielu posmus ar tools/street_labels.py');
 return edit.parts.map(part=>({...r,...part}));
}).concat(streets.extra);
// The country round the north of the town: Knīveri, the pond of Dobeļi, Judu kapi and the gravel roads between them, see tools/north.py.
town.bounds=extent;
// The old map cut the pond in half and did not know that these roads are gravel, nor that Brīvības iela stays gravel past the track at Līgo. The street names end at the last houses.
town.zones.splice(town.zones.findIndex(([k,p])=>k==='water'&&p.some(([x,z])=>x===896.64&&z===-2099.93)),1);
for(const r of town.roads)if([251816351,256949615,1257222113].includes(r.i)||[251801677,683805938].includes(r.i)&&!r.name)r.dirt=true;
for(const r of north.roads)if(r.i===251801677)r.name='';
// The loop past Brāļu kapi, south of the town, and the lane from it to the farm are gravel. Its first metres at both
// junctions stay asphalt: races pass there, and the gravel of a rounded corner would reach into their line.
for(const [i,apron] of [[251816334,-8],[251816341,-9],[983132854,0]]){
 const r=town.roads.find(r=>r.i===i);
 if(apron){
  const [[x,z],[u,v]]=r.p,k=13/Math.hypot(u-x,v-z),edge=[x+(u-x)*k,z+(v-z)*k];
  town.roads.push({...r,i:apron,p:[r.p[0],edge]});r.p=[edge,...r.p.slice(1)];
 }
 r.dirt=true;
}
// The loop round a small island of grass at the end of this road. Traffic keeps right there, so nobody drives it the wrong way.
town.roads.find(r=>r.i===251816374&&r.p[0].join()===r.p.at(-1).join()).one=true;
for(const k of ['roads','buildings','streams'])town[k].push(...north[k]);
for(const z of north.zones)town.zones.push(z);
// The two gravel roads from the north join V1210 west of the town (tools/paplaka.py).
for(const k of ['roads','zones','streams'])town[k].push(...paplaka[k]);
for(const b of town.buildings){
 b.measure=survey.buildings[b.i]||north.heights[b.i];
 b.roofColor=fineColours[b.i]||roofs[b.i];
 b.cad=registry[b.i]||b.cad;b.fit=surfaces[b.i];
 [b.kind,b.address,b.shop]=addressData.records[b.i]||['yes','',''];
}
// The tyre workshop is drawn on the walls of the garage that stood there, see workshops.js.
town.buildings.push(...annexes.filter(b=>!lots.some(s=>s.instead===b.i)),medicalWing,...infill);
// Two houses and a shed stood right beside the gravel tracks at the end of Baznīcas iela. They are up to 1.7 m further off, so that two cars can pass there.
for(const [i,dx,dz] of [[655484212,-.15,1.31],[655484213,.29,1.62],[655484193,.01,-.98]]){
 const b=town.buildings.find(b=>b.i===i);b.p=b.p.map(([x,z])=>[x+dx,z+dz]);b.x+=dx;b.z+=dz;
}
widenGate(town);
// The drive to the paint shop. It ends on the paving of its lot.
town.roads.push({i:-2,k:'service',w:3.7,name:'',ref:'',circle:false,dirt:false,bridge:false,one:false,p:[[357.62,-9.21],[353.83,-20.6]]});
{ // The yard street behind Uzvaras iela 2 is bare earth up to the crossing by the main street.
 const r=town.roads.find(r=>r.i===970019553),k=r.p.findIndex(p=>p[0]===-331.24);
 town.roads.push({...r,i:-3,p:r.p.slice(k)});r.p=r.p.slice(0,k+1);r.dirt=true;
}
{ // At the end of Baznīcas iela the farm track and the footpath begin at the edge of the asphalt.
 const r=town.roads.find(r=>r.i===1424860113),path=town.roads.find(r=>r.i===1209153248),edge=[499.5,-225.56];
 r.whole=r.p;town.roads.push({...r,i:-4,dirt:false,p:[r.p[0],edge]});r.p=[edge,...r.p.slice(1)];
 path.p=[...path.p.slice(0,-1),[472,-213.75]];
}
{ // The way over the old rails from Baznīcas iela is a gravel lane, up to the asphalt in front of the old station.
 // It runs right along the gable of the station. All the way it is wider than a lane for one car on that same side, the right one.
 const r=town.roads.find(r=>r.i===627441530),k=r.p.findIndex(p=>p[0]===416.37),w=3.8,out=(w-2.6)/2;
 const lane=r.p.slice(0,k).map(([x,z],i)=>{
  if(!i)return [x,z];
  const [a,b]=r.p[i-1],[u,v]=r.p[i+1],l=Math.hypot(u-a,v-b);return [x-(v-b)/l*out,z+(u-a)/l*out];
 });
 town.roads.push({...r,i:-6,k:'track',w,dirt:true,p:[...lane,[417.53,-440.69],yardGate]});r.p=[yardGate,...r.p.slice(r.p.findIndex(p=>p[0]===421.36)+1)];
}
// Two cars can pass on the gravel tracks between the end of Baznīcas iela and the rails and in Pumpura iela with its loop, see road-width.js. The bit of asphalt before them is a little wider too.
for(const r of town.roads)if([1424860113,1424860123,1424860125,1424860126,1424860127,1307192034,1424860117,1424860119].includes(r.i))r.wide=5;else if(r.i===-4)r.wide=4.4;
{ // The old Bunka road is gravel only up to the way from the roundabout: the last 17 m to Liepājas iela are asphalt,
 // or no race could come into the town here.
 const r=town.roads.find(r=>r.i===115791626&&r.p.some(p=>p[0]===-1032.79)),k=r.p.findIndex(p=>p[0]===-1032.79);
 town.roads.push({...r,i:-5,dirt:false,p:r.p.slice(k)});r.p=r.p.slice(0,k+1);
}
{ // The lane across the car park at Peldu iela 3 is the same sheet of asphalt. A paved footway leads from there
 // along Peldu iela to the path through the park.
 town.roads.find(r=>r.i===912168641).shade='#a69d91';
 town.roads.push({i:-7,k:'footway',w:1.55,name:'',ref:'',circle:false,dirt:false,bridge:false,one:false,
  p:[[-166.3,-419.3],[-162.3,-425],[-156.1,-428.3],[-140.1,-436.1],[-121.95,-446.3]]});
}
for(const b of town.buildings){
 b.survey=facadeSurvey[b.i]||b.survey||{role:'public',vzd:true};
 b.entry=entrances[b.i];b.stacks=chimneys[b.i];b.visual=extraPhotos[b.i]||corridorPhotos[b.i]||visualMatches[b.i];
 b.fit=roofPlanes[b.i]||b.fit;
 b.dormers=dormers[b.i];
 const porch=porches[b.i];
 if(b.i===SCHOOL)b.projections=schoolSteps;
 if(porch)b.projections=[porch,...porch.extra||[]];
 if(b.i===-64150060099001)b.address='Baznīcas iela 23A';
 if(b.i===-64150080012022)b.address='Aizputes iela 5A';
 b.approach=approaches.get(b.i);
 b.original=b.p;
 if(b.i===blockId)fitGarages(b);
 if(b.survey.outline)b.p=b.survey.outline;
 toStreet(b);
 if(b.i===659613544)fitPorch18(b,porch);
 if(outline16[b.i])b.p=outline16[b.i];
 // Aizputes 4 stands eight metres east of its outline on the map, with the gable to Dambja iela.
 if(b.i===659613518)b.p=[[-107.19,-155.46],[-121.69,-144.14],[-128.77,-153.21],[-114.27,-164.52]];
 // The porch posts and the coffee machine reach beyond the surveyed wall of Gaisma.
 if(b.i===627441602)b.projections=[
   {kind:'porch',p:[[-173.73,-798.77],[-175.41,-798.77],[-175.42,-796.45],[-173.74,-796.45]]},
   {kind:'machine',p:[[-173.75,-796.26],[-174.63,-796.26],[-174.64,-795.26],[-173.75,-795.26]]}
 ];
 if(b.i===659613546)b.projections=[{kind:'machine',p:lockerOutline}];
 // VZD 64150030008001. Keep the two recessed bays and the external stair
 // in the collision map of the Raiņa iela shop as well as in its mesh.
 if(b.i===663360213){
   b.p=[[89.61,-641.3],[97.93,-638.76],[98.96,-642.17],[102.37,-641.16],
     [101.35,-637.77],[103.36,-637.14],[105.26,-643.56],[112.95,-641.36],
     [112.61,-640.17],[123.48,-636.88],[121.87,-631.57],[122.02,-631.53],
     [118.37,-619.82],[112.33,-621.63],[112.27,-621.43],[108.6,-622.53],
     [108.66,-622.73],[103.27,-624.38],[103.11,-623.88],[99.59,-624.94],
     [99.74,-625.43],[94.27,-627.08],[93.47,-624.21],[86.49,-626.29],
     [86.61,-626.83],[73.41,-630.88],[73.29,-630.42],[69.22,-631.62],
     [72.08,-640.99],[75.39,-640],[76.93,-645.17],[80.08,-644.21]];
   b.projections=[{kind:'stair',p:[[69.22,-631.62],[67.91,-632.03],[69.96,-638.76],[71.27,-638.35]]}];
 }
 // The OSM street walls of 12 and 14 stop about halfway up the measured
 // north slope. Extend that edge to its drip line within the VZD outline.
 if(b.i===659613554||b.i===659613551){
   const {angle,halfWidth,offset}=b.fit,tx=-Math.sin(angle),tz=Math.cos(angle);
   b.p=b.p.map(([x,z],i)=>{
     if(i!==0&&i!==3)return [x,z];
     const shift=offset+halfWidth-((x-b.x)*tx+(z-b.z)*tz);
     return [x+tx*shift,z+tz*shift];
   });
 }
 if(!b.address&&b.survey.address)b.address=b.survey.address;
 if(b.i===-64150030024001){
   // The west end on the register is wider than the standing building.
   // LAS and the dated frontal photo show a narrow gabled porch here.
   b.p=[[-9,-2.36],[-6,-2.36],[-6,-4.21],[5.8,-4.21],[5.8,-4.4],[15.4,-4.4],
     [15.4,4.34],[5.8,4.34],[5.8,4.21],[-6,4.21],[-6,2.36],[-9,2.36]]
     .map(([u,v])=>[b.x+u*Math.cos(b.a)-v*Math.sin(b.a),b.z+u*Math.sin(b.a)+v*Math.cos(b.a)]);
   b.name='Priekules baptistu baznīca';
 }
 if(b.i===-64150080012001)b.name='Priekules slimnīca';
 if(b===medicalWing)b.roofColor=[140,93,100];
}
if(survey.tiles.length){
 // {0:x,1:z} takes a pair apart like [x,z], but leaves nothing for the garbage collector. There are 113 thousand trees.
 const remaining=town.trees.filter(({0:x,1:z})=>!survey.tiles.some(t=>x>=t[0]&&x<t[2]&&z>=t[1]&&z<t[3]));
 town.trees=survey.trees.concat(remaining,north.trees,paplaka.trees);survey.trees.length=0;
}
// Two trees of the scan stand where the north building of Aizputes iela 7 is now.
town.trees=town.trees.filter(({0:x,1:z})=>!(x===-210.5&&z===-392.5||x===-208.5&&z===-395.5));
// The open terrain data predates the new fire station.
town.trees=town.trees.filter(({0:x,1:z})=>{
 if(lotAt(x,z,2))return false;
 const u=(x-15.25)*.9803+(z+805.21)*.1974,v=(z+805.21)*.9803-(x-15.25)*.1974;
 // Retain the surveyed roadside tree line outside the narrow driveway.
 return !(u>-.5&&u<28&&v>-9&&v<34 || u>13&&u<22&&v>-18&&v<=-9);
});
// The two measured crowns overhang the drive behind the garages. Keep the trunks on its verge.
for(const tree of town.trees){
 if(Math.abs(tree[0]-369)>42||Math.hypot(tree[0]-369,tree[1]+23)>42)continue;
 const [u,v]=alongRow(tree[0],tree[1]);
 if(u>18&&u<37&&v>0&&v<6.5)tree.splice(0,2,...atPulveris(u,8.2));
}
for(const [u,v,h] of [[49,-22.9,5.1],[37,10,9],[41,11,7.3],[46,12,10.6],[48,10,6.1],[58,12,8.2],[61,12,9.3]])
 town.trees.push([...atPulveris(u,v),h]);
addLigo(town);
addVainodeRoad(town);
addVainode(town);
addBunka(town);
addPurmsatiRoad(town);
addPurmsati(town);
addGramzda(town);
joinDambja(town);joinPumpura(town);widenRoads(town);
const {roads,buildings,streams,zones,bounds}=town;
const poolsAtLigo=(x,z)=>x>1990&&x<2260&&z<-1380&&z>-1560&&pools.some(p=>inside(x,z,p));
// The streets that the pictures of the town show unpaved, or paved where the map says otherwise. `loose` is where
// along z they are gravel. The races were balanced on asphalt, so the streets they run on keep its grip,
// and so do two gravel drives at the corners of Dambja iela and Dzirnavu iela, which the racing line cuts.
const RACED=new Set([251816335,970020177,1209153224,251816347,251816372,251816377,251816383,683805939,873164210,873164211,873164212,873164213,873164214,873164215,912168646,912168649,944265919,1315470131]);
// The paved streets of the bosses in Vaiņode: a gravel street that joins or crosses them takes none of their grip.
const FIRM=new Set([117791511,753713574,170358020,170648831,922888556,251736440,873181672,170327646,753713575,859595977]);
for(const r of roads){
 r.raced=RACED.has(r.i);r.firm=FIRM.has(r.i);
 if(!r.name||r.outside||r.k==='raceway')continue;
 const street=streetStyle(r.name),style={...street,...street.sections?.[r.i]},{gravelNorth:north,gravelSouth:south}=style;
 if(r.w<3.4&&!style.track)continue;
 r.loose=north!==undefined&&r.p.some(p=>p[1]<=north)?[-1e9,north]:south!==undefined&&r.p.some(p=>p[1]>=south)?[south,1e9]:(style.dirt??r.dirt)?[-1e9,1e9]:[0,-1];
 if(style.track)r.bed=3.2; // two wheel ruts and their trodden edges, however wide the street is on the map
}
for(const [k,p] of zones)if(k==='parking')lay(p,0,LAND);
// The bed of the old rails, except across the lawn of Aizputes 12. And the loose edges of the track at Līgo.
for(const [p,w] of streams)if(!w&&!p.some(([u,v])=>Math.abs(u+190)<14&&Math.abs(v+609)<5))strip(p,2.1,1,SQUARE);
for(const r of roads)if(r.k==='raceway'||r.k==='track'&&r.i<=-3100)strip(r.p,r.w+2.1,1,SQUARE);
for(const [a,b,c,d] of [[8.9,-8,27.45,11.5],[13,-20.4,22,-7.4]]) // the yard of the fire station
 lay([[a,b],[c,b],[c,d],[a,d]].map(([u,v])=>[15.25+u*.98033-v*.19737,-805.21+u*.19737+v*.98033]),0,LOT);
lay(paverYard,0,SQUARE);lay(loadingYard,kindOf('#97908a'),SQUARE);
for(const s of lots)lay(s.lot,0,LOT);
for(const {p,w,kind,i} of town.frontPaths)if(i!==659613555&&!asphaltLots.some(q=>p.every(([x,z])=>inside(x,z,q))))strip(p,w,kind==='drive'&&!(i%2)?1:0,PATH);
export {route,points};
export const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export function inside(x,z,p){
 let b=false;
 // Runs thousands of times while driving: without taking the pairs apart it leaves nothing for the garbage collector.
 for(let i=0,j=p.length-1;i<p.length;j=i++){
   const m=p[i],n=p[j],v=m[1],c=n[1];
   if((v>z)!=(c>z)){const u=m[0];if(x<(n[0]-u)*(z-v)/(c-v)+u) b=!b}
 }
 return b;
}
export function aabb(p){
 let x=1e7,z=1e7,X=-1e7,Z=-1e7;
 for(let i=0;i<p.length;i++){const u=p[i][0],v=p[i][1];x=Math.min(x,u);z=Math.min(z,v);X=Math.max(X,u);Z=Math.max(Z,v)}
 return [x,z,X,Z];
}
export function overlaps(rect,x,z,X,Z){
 return rect[0]<X && rect[1]<Z && rect[2]>x && rect[3]>z;
}
const nothing=[];
class Grid{
 constructor(){this.cells=new Map()}
 add(p,item,r){
  const [x,z,X,Z]=aabb(p);
  for(let i=Math.floor((x-r)/40);i<=Math.floor((X+r)/40);i++)for(let j=Math.floor((z-r)/40);j<=Math.floor((Z+r)/40);j++){
   const id=i*1000+j;
   if(!this.cells.has(id))this.cells.set(id,[]);
   this.cells.get(id).push(item);
  }
 }
 remove(item){for(const cell of this.cells.values()){const i=cell.indexOf(item);if(i>=0)cell.splice(i,1)}}
 at(x,z){return this.cells.get(Math.floor(x/40)*1000+Math.floor(z/40))||nothing}
}
const lanes=new Grid,solid=new Grid,wet=new Grid,barriers=new Grid,segments=[];
function segment(a,b,r){
 const dx=b[0]-a[0],dz=b[1]-a[1];
 return {a,b,r,dx,dz,inv:1/Math.max(.0001,dx*dx+dz*dz),dir:Math.atan2(dx,-dz)};
}
for(const r of [...roads,...airfieldAxes,...yardLanes,...vecpils]){
 r.box=aabb(r.p);
 if(r.i===251816350)r.dirt=true;
 if(r.w<2)continue;
 for(let i=1;i<r.p.length;i++){
   const s=segment(r.p[i-1],r.p[i],r);
   s.lead=r.w*.35; // for nearest(): roads come in many shapes, and to look up `r.w` for every lane in every step makes garbage
   lanes.add([s.a,s.b],s,24);
   if(!r.clay)segments.push(s); // town-wide searches include teleport destinations
 }
}
for(const b of buildings){
 b.box=aabb(b.p);b.edges=b.p.map((p,i)=>segment(p,b.p[(i+1)%b.p.length]));
 if(b.i===kings.canopy)continue; // Only the columns and pump island reach the ground.
 solid.add(b.p,b,4);
 for(const part of b.projections||[]){
   if(part.embedded||part.kind==='steps')continue;
   const p=part.outline||part.p;
   solid.add(p,{i:b.i,p,box:aabb(p),survey:{outline:p},edges:p.map((a,i)=>segment(a,p[(i+1)%p.length]))},4);
 }
}
// Re-filter canopy points against the newly confirmed courtyard buildings
// before sharing them with the renderer and the collision grid.
town.trees=town.trees.filter(({0:x,1:z})=>{
 const list=solid.at(x,z);
 for(let i=0;i<list.length;i++){
  const b=list[i];if(!(b.i<0||b.survey.outline))continue;
  if(inside(x,z,b.p))return false;
  for(let j=0;j<b.edges.length;j++)if(dist2(x,z,b.edges[j])<1.3**2)return false;
 }
 return true;
});
let unpruned=town.trees;
{ // The crowns are listed as 'x,z'. To put that together for every tree would make hundreds of thousands of texts.
 const place=(x,z)=>Math.round(x*100)*7919+Math.round(z*100)&0x3fffffff,known=new Set(Object.keys(crowns).map(k=>place(...k.split(',').map(Number))));
 town.trees=town.trees.filter(tree=>{
  const crown=known.has(place(tree[0],tree[1]))&&crowns[tree[0]+','+tree[1]];
  if(crown)tree.crown=crown;
  return !crown||crown[0]>0;
 });
}
// Keep the memorial pedestal and its approach clear of tree trunks.
town.trees=town.trees.filter(({0:x,1:z})=>{
 const dx=x-645.1,dz=z-914.7;
 if(Math.abs(dx)>40||Math.abs(dz)>40)return true;
 const u=Math.abs(dx*.9-dz*.435),v=dx*.435+dz*.9;
 return !(u<6&&v>-4&&v<22||u<31&&Math.abs(v-5)<1.2);
});
// Several crowns overlap in the aerial survey. Smaller roadside trunks
// visible from the street sit between them, clear of the walking paths.
town.trees.push(
 [-185.2,-518,13.6],[-183.7,-558.6,10.8],[-183,-586,8.7],[-181.4,-596,8.2],
 [-200.2,-524,12.7],[-199.4,-595.1,15.2],[-202.4,-583.8,13.9],
 [-164.9,-427.4,17.2], // where the car park opens to Peldu iela
 [-193.3,-829.7,14.6],[-192.8,-817.1,11.3],[-195,-810.6,12.2]
);
// Place the trunks on the verge, clear of the factory wall, the school
// bus bay, the footways and the old station forecourt under the overhanging crowns.
for(const [x,z,u,v] of [
 [-217.5,-315.5,-232.7,-313.6],[-402.5,89.5,-403,84.2],
 [464.5,-450.5,470.9,-447.4],[471.5,-465.5,479.5,-464],
 [-176.5,-966.5,-175.2,-966],[1005.5,-548.5,1007.9,-546.1],
 [623.5,-603.5,621.4,-600.9], // beside the footway round the corner of Galvenā iela and Parka iela
 [-160.5,-414.5,-164.2,-410.9],[-153.5,-428.5,-153.1,-427.2],[-160.5,-425.5,-159.6,-423.7], // at the car park of Peldu iela 3 and behind the footway from it
 [-346.5,146.5,-349.4,147.2] // behind the hedge of Uzvaras iela 2, not among its parked cars
]){
 const tree=town.trees.find(t=>x===t[0]&&z===t[1]);
 if(tree)tree.splice(0,2,u,v);
}
// Echoes of the roof edge at Vaiņodes 5, not trees: the lawn there is open.
// The last two stand on the open asphalt of the square on Tirgoņu iela, where the street view shows no trees.
const echoes=[[-158.5,101.5],[-166.5,100.5],[-148.5,103.5],[-139.5,105.5],[-181.5,97.5],[-176.5,98.5],[340.5,-639.5],[344.5,-658.5]];
town.trees=town.trees.filter(({0:x,1:z})=>!echoes.some(e=>e[0]===x&&e[1]===z));
// Replace only the old canopy returns at the shop front. Keep the order
// keys so every other tree keeps its original species and orientation.
town.trees=town.trees.filter(({0:x,1:z})=>!(x===31.5&&z===-641.5||x===64.5&&z===-635.5||x===90.5&&z===-624.5||
  x===83.5&&z===-620.5||x===113.5&&z===-614.5||x===118.5&&z===-619.5));
for(const [x,z,height] of [[84.26,-623.78,6.6],[93.82,-621.27,6.1],[99.81,-619.78,6.5],
  [105.31,-618.43,6.2],[112.72,-616.58,6.3],[119.3,-614.94,5.9]]){
 town.trees.push(Object.assign([x,z,height],{pollard:true}));
}
town.trees.push(Object.assign([-161.1,-864.2,2.38],{spruce:true}));
town.trees.push(Object.assign([-164.1,-896.9,14.4],{spruce:true}));
strip(schoolTrack,trackWidth,0,OVER);
for(const {p,type} of stadiumPads)lay(p,type,OVER);
clearRoads(town);
// A crown seen from the air can have its trunk beside the paving below it.
for(const t of town.trees)if(!t.pollard&&!t.spruce&&soilAt(t[0],t[1])===0){
 const [x,z]=t;
 for(let k=6;k<150;k++){
  const d=k*.055,u=x+d*Math.sin(k*2.4),v=z+d*Math.cos(k*2.4),q=closest(u,v);
  if(soilAt(u,v)!==0&&(!q.s||q.d>q.s.r.w/2+1)&&!solid.at(u,v).some(b=>inside(u,v,b.p)||b.edges.some(s=>dist2(u,v,s)<.8))){t.splice(0,2,u,v);break}
 }
}
// Nothing grows through the owner's paving.
// Nor on the road over the dam and in its wall, see dambja-dam.js.
town.trees=town.trees.filter(({0:x,1:z})=>!onDam(x,z,.7));
town.streetYards.shrubs=town.streetYards.shrubs.filter(([x,z,,r])=>!onDam(x,z,r));
town.lowPlants.rows=town.lowPlants.rows.filter(([x,z,u,v,,r])=>![0,.5,1].some(t=>onDam(x+(u-x)*t,z+(v-z)*t,r)));
town.trees=town.trees.filter(({0:x,1:z})=>!pavedAt(x,z,.9)&&!yardFirm(x,z,.35)&&clearOfLigo(x,z)&&!poolsAtLigo(x,z));
town.streetYards.shrubs=town.streetYards.shrubs.filter(([x,z,,r])=>!pavedAt(x,z,r));
town.lowPlants.rows=town.lowPlants.rows.filter(([x,z,u,v])=>!pavedAt(x,z,.4)&&!pavedAt(u,v,.4)&&!pavedAt((x+u)/2,(z+v)/2,.4)
 &&!yardFirm((x+u)/2,(z+v)/2,.3));
town.trees.push(...vecpilsTrees());
{ // Preserve the variation of the other trees: which one each was before the pruning. Those that came later stand at the end and have -1.
 const order=town.trees.order=new Int32Array(town.trees.length).fill(-1);
 for(let i=0,k=0;i<order.length;i++){while(k<unpruned.length&&unpruned[k]!==town.trees[i])k++;if(k===unpruned.length)break;order[i]=k++}
 unpruned=null;
}
export const trunks=plant(town.trees);
// The rear overhang reaches the gravel. A fence would be cut at the road edge.
const hatch=[atGetz(-.81,-1.69),atGetz(.81,-1.69),atGetz(.81,1.9),atGetz(-.81,1.9)];
const stranded={p:hatch,box:aabb(hatch),edges:hatch.map((a,i)=>segment(a,hatch[(i+1)%4]))};
solid.add(hatch,stranded,4);
/** The Getz in the ditch is there or, before its accident, not yet. world.wreck() shows and hides it as well. */
export function wreck(on){solid.remove(stranded);if(on)solid.add(hatch,stranded,4)}
/** `firm` ones also stand on a road, where a fence would be open: a car parked in a drive. */
export function registerFences(paths,firm=false){
 for(const p of paths)for(let i=1;i<p.length;i++){
   barriers.add([p[i-1],p[i]],Object.assign(segment(p[i-1],p[i],null),{firm}),3);
 }
}
registerFences([slabWall,...damWalls],true);
// The visible spans register themselves as yielding obstacles in props.js.
// Fixed barriers (including parked cars) still use the solid barrier grid.
// The station driveway passes under the roof. Its posts must stay solid even
// where the driveway overlaps them, unlike fence lines across road openings.
// The same goes for the garage in the yard of the tyre workshop.
function solidWalls(paths){
 for(const p of paths)solid.add(p,{p,box:aabb(p),edges:p.slice(1).map((b,i)=>segment(p[i],b))},4);
}
solidWalls(yardWalls);
for(const s of lots){
 if(!s.drives||isRow(s))registerFences(s.walls);
 else solidWalls(s.walls);
}
/** The doors of the garages. One with a car behind it stops the player, see garage-mode.js. */
export const gates=Array.from({length:row.count},(_,i)=>{
 const at=side=>spot(lots.find(isRow),row.middle(i)+side*(row.wide/2-.1),row.door),s=segment(at(-1),at(1),null);
 s.open=true;barriers.add([s.a,s.b],s,3);return s;
});
/** The fences round the car lots, open until career-mode.js shuts them. `within`: he was put down inside, and may leave. */
export const lotFences=lots.filter(isLot).map(shop=>{
 const {side,front,back}=FENCE,at=[[-side,front],[side,front],[side,back],[-side,back],[-side,front]].map(([u,v])=>spot(shop,u,v));
 const walls=at.slice(1).map((b,i)=>Object.assign(segment(at[i],b,null),{open:true,firm:true}));
 for(const s of walls)barriers.add([s.a,s.b],s,3);
 return {shop,shut:false,within:false,step(x,z){
  if(!this.shut)this.within=false;
  else{const [u,v]=local(shop,x,z),far=Math.max(Math.abs(u)-side,front-v,v-back);if(far<0)this.within=true;else if(far>3.6)this.within=false}
  for(const s of walls)s.open=!this.shut||this.within;
 }};
});
for(const [p,w] of streams)if(w>2)for(let i=1;i<p.length;i++)wet.add([p[i-1],p[i]],segment(p[i-1],p,w),5);
for(const [k,p] of zones)if(k==='water')wet.add(p,{p},2);
// The winter course stays out of the street graph and shares its outline with the plough.
const ploughed=new Grid;
export const quarry=winter&&wet.at(...iceLoop[0]).find(w=>w.p&&inside(...iceLoop[0],w.p))?.p;
if(winter)for(let i=1;i<iceLoop.length;i++){
 const a=iceLoop[i-1],b=iceLoop[i];
 ploughed.add([a,b],segment(a,b),iceWidth/2);
}
/** In winter the ponds are frozen and carry a car. Streams never freeze. */
export const pondAt=(x,z)=>wet.at(x,z).find(w=>w.p&&inside(x,z,w.p))?.p;
export const onPond=(x,z)=>!!pondAt(x,z);
function nearestT(x,z,s){return clamp(((x-s.a[0])*s.dx+(z-s.a[1])*s.dz)*s.inv,0,1)}
function dist2(x,z,s){
 const t=nearestT(x,z,s);
 return (s.a[0]+s.dx*t-x)**2+(s.a[1]+s.dz*t-z)**2;
}
let away=Infinity; // how far the last lane was that nearest() found
function nearest(list,x,z,filter){
 let best=null,score=Infinity,least=Infinity;
 for(let i=0;i<list.length;i++){
  const s=list[i];if(filter&&!filter(s.r))continue;
  const t=clamp(((x-s.a[0])*s.dx+(z-s.a[1])*s.dz)*s.inv,0,1),u=s.a[0]+s.dx*t-x,v=s.a[1]+s.dz*t-z,d=Math.sqrt(u*u+v*v),rank=d-s.lead;
  if(rank<score){score=rank;least=d;best=s}
 }
 away=least;return best;
}
export function closest(x,z,all=false,filter=null){
 const best=nearest(all?segments:lanes.at(x,z),x,z,filter),dist=away;
 if(!best)return {d:Infinity,s:null,x,z};
 let t=nearestT(x,z,best);
 return {s:best,x:best.a[0]+best.dx*t,z:best.a[1]+best.dz*t,d:dist};
}
/** How far [x,z] is from the edge of the nearest street that `filter` lets through, or 99. Without the object of closest(), as whole towns are asked. */
export function edgeFrom(x,z,filter){const best=nearest(lanes.at(x,z),x,z,filter);return best?away-best.r.w/2:99}
// The driveway through Zviedru vārti, in the building's own axes.
function archway(b,x,z,r){
 return b.i===gateHouse.i&&Math.abs(along(x,z)-opening.mid)<opening.half-r;
}
const TOWER=627762239; // Pils tornītis falls when the player rams it
// Props suppress rails where an OSM driveway crosses the fence.
function stands(x,z,s){
 if(s.firm)return true;
 const t=nearestT(x,z,s),u=s.a[0]+s.dx*t,v=s.a[1]+s.dz*t,q=closest(u,v);
 return !q.s||q.d>q.s.r.w*.5+.35&&!cornerAt(u,v,.35);
}
/**
 * Where a car standing there cuts into walls and fixed fences, one entry for each way a wall faces: {x,z} the middle
 * of the contact, {nx,nz} out of the wall and `depth`. Empty for something without a face, such as a stream.
 */
function wallAt(x,z,dir,kind,above=false){
 const size=dimensions[kind],r=size?.half??.88,f=Math.sin(dir),g=-Math.cos(dir);
 const faces=[];
 const touch=(u,v,s,reach,within=false,house=null)=>{
  const t=nearestT(u,v,s),a=s.a[0]+s.dx*t,b=s.a[1]+s.dz*t,side=within?-1:1,d=Math.hypot(u-a,v-b),deep=reach-side*d;
  if(deep<=0)return;
  // Exactly on the line the wall itself tells which way is across it, towards the middle of the car.
  let ex=(u-a)/d*side,ez=(v-b)/d*side;
  if(d<1e-4){const l=Math.sqrt(s.inv);ex=-s.dz*l;ez=s.dx*l;if(ex*(x-a)+ez*(z-b)<0){ex=-ex;ez=-ez}}
  let w=faces.find(w=>(w.nx*ex+w.nz*ez)>.9*Math.hypot(w.nx,w.nz));
  if(!w)faces.push(w={sum:0,x:0,z:0,nx:0,nz:0,depth:0});
  if(house?.i===TOWER)w.tower=true;
  w.sum+=deep;w.x+=a*deep;w.z+=b*deep;w.nx+=ex*deep;w.nz+=ez*deep;w.depth=Math.max(w.depth,deep);
 };
 for(const o of size?.offsets??[-1.12,0,1.12]){
  const u=x+f*o,v=z+g*o;
  for(const s of barriers.at(u,v))if(!s.open&&dist2(u,v,s)<(r+.055)**2&&stands(u,v,s))touch(u,v,s,r+.055);
  for(const b of solid.at(u,v))if((!above||b.i!==SCHOOL)&&overlaps(b.box,u-r,v-r,u+r,v+r)&&!archway(b,u,v,r)){
   const within=inside(u,v,b.p);let near=null,least=within?Infinity:r*r;
   for(const s of b.edges){const d=dist2(u,v,s);if(d<least){least=d;near=s}}
   if(near)touch(u,v,near,r,within,b);
  }
 }
 return faces.map(w=>{const l=Math.hypot(w.nx,w.nz);return {x:w.x/w.sum,z:w.z/w.sum,nx:w.nx/l,nz:w.nz/l,depth:w.depth,tower:w.tower}});
}
/** Ground without the frozen ponds is what placing things needs, so `ice` is only on for cars.
 *  `soft` counts the tyres and banks at Līgo, which a moving car may touch, see cushion.js, and the island of the
 *  roundabout, which it may drive over, see jump.js. */
export function blocked(x,z,r=.88,camera=false,includeMoving=true,ice=false,soft=true,above=false){
 if(!onLand(x,z,6)&&!atVecpils(x,z))return true;
 if(soft&&!camera&&(x+298.6)**2+(z-73)**2<(4.42+r)**2)return true;
 if(camera&&(inRow(x,z)||inHall(x,z)))return true;
 if(includeMoving&&occupied(x,z,r,camera))return true;
 if(soft&&!camera&&cushioned(x,z,r))return true;
 if(!camera)for(const s of barriers.at(x,z))if(!s.open&&dist2(x,z,s)<(r+.055)**2&&stands(x,z,s))return true;
 for(const b of solid.at(x,z))if((!above||b.i!==SCHOOL)&&overlaps(b.box,x-r,z-r,x+r,z+r) && (inside(x,z,b.p)||b.edges.some(s=>dist2(x,z,s)<r*r))&&!archway(b,x,z,r))return true;
 if(!camera&&!(ice&&onPond(x,z)))for(const w of wet.at(x,z))if(w.p?inside(x,z,w.p):dist2(x,z,w)<(w.r*.45)**2){
   const q=closest(x,z);
   if(!q.s||q.d>q.s.r.w/2+1)return true;
 }
 return false;
}
/** `ponds` lets the car over the water: in winter the ice carries it, see also sink.js. */
export function carBlocked(x,z,dir,kind,includeMoving=true,soft=true,ponds=winter,above=false){
 const size=dimensions[kind],f=Math.sin(dir),g=-Math.cos(dir);
 for(const d of size?.offsets??[-1.12,0,1.12]){
  if(blocked(x+f*d,z+g*d,size?.half??.88,false,includeMoving,ponds,soft,above))return true;
 }
 return false;
}
export const places=[
 {name:'Zviedru vārti',x:-320.17,z:81.97,start:[-280.4,79.05],dir:-1.225},
 {name:'Luterāņu baznīca',x:-188,z:-284.41,start:[-258.4,-304.64],dir:1.745},
 {name:'Bijusī stacija',x:438.36,z:-438.07,start:[454.49,-492.84],dir:-2.691},
 {name:'Kultūras nams',x:-44,z:-515,start:[-86.04,-482.23],dir:.828},
 {name:'Priekules dome',x:78.22,z:-977.5,start:[62.08,-943.72],dir:.337},
 {name:'Vidusskola',x:-416,z:19,start:[-442.30,61.13],dir:.757},
 {name:'Autotrase “Līgo”',x:route[0][0],z:route[0][1],dir:Math.atan2(route[1][0]-route[0][0],route[0][1]-route[1][1])},
 airfieldStart,
 {name:'Knīveru krustojums',x:-182,z:-3699.7,start:[-110,-3701],dir:-1.571},
 {name:'Dobeļu dīķis',x:930,z:-2690,start:[1095.8,-2411.6],dir:.554},
 {name:'Judu kapi',x:-3103,z:-2219.7,start:[-3040,-2070],dir:-1.52},
 {name:'Vaiņodes stacija',x:5538.29,z:704.86,start:[5508,673],dir:2.66},
 bunkaStart,
 {name:'Purmsāti',x:-3094.42,z:2944.49,dir:-2.23},
 {name:'Mežupes pamatskola',x:-3181,z:2997,start:[-3231.38,2954.5],dir:1.286},
 {name:'Gramzdas centrs',x:536.49,z:3593.27,start:[580,3585],dir:-2.57},
 {name:'Gramzdas karjers',x:1380,z:4307,start:[1380,4336],dir:1.824},
 {name:'Trekņu dzirnavu dīķis',x:412,z:2360,start:[391,2388],dir:1.52}
];
export const car={x:0,z:0,dir:0,speed:0,steer:0,slip:0,braking:false,gas:0,km:0,turn:0,spin:0,scrub:0,locked:false,kind:'bmw',engine:null,body:null,blows:[],spared:null};
export const addresses=new Map();
for(const b of buildings)if(b.address){
 const key=atGramzda(b.x,b.z)?'Gramzda, '+b.address:inBunka(b.x,b.z)?'Bunka, '+b.address:inPurmsati(b.x,b.z)?'Purmsāti, '+b.address:b.x>=3800?'Vaiņode, '+b.address:b.address;
 if(!addresses.has(key)||addresses.get(key).l<b.l)addresses.set(key,b);
}
// Start on the addressed road if possible. Some blocks sit well behind it,
// so also consider public access roads on their side of the block.
export function addressStart(name){
 const b=addresses.get(name);
 if(!b)return null;
 const street=b.address.slice(0,b.address.lastIndexOf(' ')),options=[];
 for(const s of segments){
   if(s.r.w<3.1||s.r.circle||s.r.k==='raceway')continue;
   const d=Math.sqrt(dist2(b.x,b.z,s));
   if(d<210)options.push([s,d+(s.r.name===street?0:25)+(s.r.name?0:4)]);
 }
 options.sort((a,b)=>a[1]-b[1]);
 // With a wall right behind the car the camera would look down from its roof. Such a spot only if there is no other.
 const walled=(x,z,dir)=>[1.6,2.1,2.6,3.1,3.6,4.1,4.6,5.1,5.6].some(d=>blocked(x-Math.sin(dir)*d,z+Math.cos(dir)*d,.25,true));
 for(const roomy of [true,false])for(const [s] of options){
   const mid=nearestT(b.x,b.z,s);
   for(const offset of [0,-4,4,-10,10]){
     const t=clamp(mid+offset*Math.sqrt(s.inv),0,1);
     const x=s.a[0]+s.dx*t,z=s.a[1]+s.dz*t;
     if(closest(x,z).s?.r!==s.r||blocked(x,z,2))continue;
     const back=walled(x,z,s.dir),turn=back&&!s.r.one&&!walled(x,z,s.dir+Math.PI);
     if(roomy&&back&&!turn)continue;
     const dir=turn?s.dir+Math.PI:s.dir,side=!s.r.one&&s.r.w>=5?s.r.w*.21:0;
     const u=x+Math.cos(dir)*side,v=z+Math.sin(dir)*side;
     if(carBlocked(u,v,dir,car.kind))continue;
     return {x,z,dir,name};
   }
 }
 return null;
}
// Prefer long, unblocked sections and avoid starting directly at a junction.
export function streetStart(name,purmsati=false){
 const choices=segments.filter(s=>s.r.name===name&&!s.r.circle&&(purmsati?inPurmsati(...s.a):!s.r.outside)).sort((a,b)=>a.inv-b.inv);
 for(const s of choices)for(const t of [.5,.3,.7]){
   const x=s.a[0]+s.dx*t,z=s.a[1]+s.dz*t;
   if(closest(x,z).s?.r.name!==name||blocked(x,z,2))continue;
   return {x,z,dir:s.dir,name};
 }
 return null;
}
const laneOffset=r=>!r.one&&r.w>=5&&r.k!=='raceway'&&r.k!=='airfield'?r.w*.21:0;
export function spawn(place,head){
 const [u,v]=place.start||[place.x,place.z];
 let q=closest(u,v,true,place===places[6]?r=>r.k==='raceway':null);
 // A pond near a sheet edge can be closest to the clipped tip of a road.
 // Tow the car along that road to a point where both axles fit on the map.
 if(!onLand(q.x,q.z,10)&&!atVecpils(q.x,q.z)){
   const {x,z,s}=q;
   for(let d=4;d<=48;d+=4){
     const t=d*Math.sqrt(s.inv),a=closest(x+s.dx*t,z+s.dz*t,true,r=>r===s.r),
       b=closest(x-s.dx*t,z-s.dz*t,true,r=>r===s.r);
     const safe=[a,b].find(p=>onLand(p.x,p.z,10)&&!carBlocked(p.x,p.z,p.s.dir,car.kind));
     if(safe){q=safe;break}
   }
 }
 let {x,z}=q,dir=place.dir??q.s.dir;
 if(head!=null&&!q.s.r.one&&Math.abs(wrap(head-dir))>Math.PI/2)dir+=Math.PI;
 const side=laneOffset(q.s.r);
 x+=Math.cos(dir)*side;z+=Math.sin(dir)*side;
 if(blocked(x,z,1.8)||dimensions[car.kind]&&carBlocked(x,z,dir,car.kind)){x=q.x;z=q.z}
 Object.assign(car,{x,z,dir,steer:0,speed:0,slip:0,gas:0,braking:false,turn:0,spin:0,locked:false,phys:null,sink:null});
}
/** Places for `count` cars: this one, then others behind it, or ahead at a dead end. */
export function lineUp(count){
 const line=[[car.x,car.z,car.dir]];
 for(const back of [true,false]){
  let x=car.x,z=car.z,way=back?car.dir+Math.PI:car.dir,last=line[0];
  for(let n=0;n<count*9+40&&line.length<count;n++){
   const q=closest(x+Math.sin(way),z-Math.cos(way),false,r=>r.w>=3.5&&r.k!=='raceway');
   if(!q.s||q.d>6||n>4&&Math.hypot(q.x-x,q.z-z)<.3)break;
   x=q.x;z=q.z;if(Math.cos(q.s.dir-way)<0)way=q.s.dir+Math.PI;else way=q.s.dir;
   const dir=wrap(back?way+Math.PI:way),side=laneOffset(q.s.r);
   const u=x+Math.cos(dir)*side,v=z+Math.sin(dir)*side;
   if(Math.hypot(u-last[0],v-last[1])<6.4||line.some(p=>Math.hypot(u-p[0],v-p[1])<5))continue;
   if(carBlocked(u,v,dir,car.kind))continue;
   last=[u,v,dir];line.push(last);
  }
 }
 return line;
}
// The apron flares out beyond the taxiway. At the ends of the strip the
// asphalt stops at the actual short edges, without a rounded road cap.
export const airfieldBox=aabb(airfieldPads.flat());
export function onAirfield(x,z){
 return overlaps(airfieldBox,x,z,x,z)&&airfieldPads.some(p=>inside(x,z,p));
}
/** Ground types: 0 asphalt, 1 gravel, 2 off the road, 3 a frozen pond, 4 packed clay, 5 ploughed ice. */
export const ICE=3;
const looseAt=(r,z)=>r.loose?z>=r.loose[0]&&z<=r.loose[1]:r.dirt;
/** At the mouth of a gravel street the wheels are still on the asphalt of the other one. */
const hardBy=(x,z)=>lanes.at(x,z).find(s=>(s.r.raced||!looseAt(s.r,z))&&s.r.k!=='airfield'&&dist2(x,z,s)<((s.r.bed||s.r.w)/2+.24)**2);
const onStreet=r=>r.k!=='airfield';
/** The ground at a point, type and eight times look, with `d` metres to the lane of `r` nearest to it. Every wheel asks at every step, so no object is made. */
function groundAt(x,z,r,d){
 if(r?.clay&&d<=r.w/2+.24)return CLAY+8; // packed clay, with the same dust and tyre marks as gravel
 const over=overAt(x,z);if(over>=0)return over===1&&r?.raced&&d<=r.w/2?8:over*9; // painted over the roads as well, but the races keep their asphalt
 const off=!r||d>(r.bed||r.w)/2+.24,bend=off?cornerAt(x,z,.24):null;
 const pond=off&&!bend&&winter&&pondAt(x,z);
 if(pond&&pond===quarry){
  // Only the cleared strip exposes ice. Loose snow outside it also sprays from the wheels.
  if(ploughed.at(x,z).some(s=>dist2(x,z,s)<=(iceWidth/2)**2))return PACKED_ICE+8*ICE;
  return 2+8*2;
 }
 let type=bend?+bend.roads.some(s=>looseAt(s,z)):off?pond?ICE:soilAt(x,z):+looseAt(r,z),look=type;
 if(type&&pavedAt(x,z))type=look=0;
 if(type===1&&!(bend?bend.dirt:off||r.dirt&&!r.raced)){
  const hard=bend?.roads.find(s=>s.raced)||(bend?null:r.raced&&r)||hardBy(x,z)?.r;
  if(hard){type=0;if(!looseAt(hard,z))look=0}
 }
 if(type===1&&lanes.at(x,z).some(s=>s.r.firm&&dist2(x,z,s)<(s.r.w/2)**2))type=0;
 return type+8*look;
}
/** `type` is what the wheels feel. `look` is what lies there to the eye: gravel also on the unpaved streets of the races. */
export function surface(c=car){
 let q=closest(c.x,c.z),r=q.s?.r;
 if(onAirfield(c.x,c.z)){
   return {q,r:r?.k==='airfield'?r:airfieldAxes[0],type:0,look:0};
 }
 if(r?.k==='airfield'){
   q=closest(c.x,c.z,false,onStreet);r=q.s?.r;
 }
 const ground=groundAt(c.x,c.z,r,q.d);
 return {q,r,type:ground&7,look:ground>>3};
}
let lane=null; // the street groundCode() went by
function groundCode(x,z){
 lane=null;if(onAirfield(x,z))return 0;
 const list=lanes.at(x,z);let s=nearest(list,x,z,null);
 if(s?.r.k==='airfield')s=nearest(list,x,z,onStreet);
 lane=s?.r;return groundAt(x,z,lane,away);
}
/** Only what surface() has as `look`, and .5 more on the race track at Līgo. Without its objects, for every wheel in every frame. */
export function lookAt(x,z){const look=groundCode(x,z)>>3;return look===1&&lane?.k==='raceway'?1.5:look}
const wheels=[0,0,0,0];
/**
 * The ground under each wheel: front left, front right, rear left, rear right. Same types as surface(), with `seen` what lies
 * there to the eye. The middle of the car is halfway between its axles. The list is filled anew at the next call.
 */
export function wheelGround(c=car,seen=false,out=wheels){
 const mass=(c.spec||roadSpecs[c.kind])?.mass,l=(mass?.length||2.66)/2,w=c.kind==='vespa'||c.kind==='vespa70'?0:(mass?.track||1.56)/2,f=Math.sin(c.dir),g=Math.cos(c.dir);
 for(let i=0;i<4;i++){
  const d=i<2?l:-l,s=i&1?w:-w,ground=groundCode(c.x+d*f+s*g,c.z-d*g+s*f);
  out[i]=seen?ground>>3:ground&7;
 }
 return out;
}
/** Winter physics can be requested explicitly, which is how the tests run it. */
/** `c.spec` is this car's own tune, or that of an opponent; without one it is the standard car.
 *  Without a `type` every wheel looks for its own ground. With one, or a list as from wheelGround(), it is that. */
export function drive(dt,input,type,snow=winter,c=car){
 if(!aloft(c)?.flying){
  if(aloft(c)?.roof)type=0;
  type??=wheelGround(c);
  if(typeof type!=='number'&&type[0]===type[1]&&type[0]===type[2]&&type[0]===type[3])type=type[0];
  const hit=roll(dt,input,type,snow,c);hop(c,dt,input);return hit;
 }
 // In the air the wheels hold nothing: the engine revs up, and the car keeps its way and its turning.
 const [vx,vz]=world(c),turn=c.turn||0,abs=Math.abs(c.speed),sign=Math.sign(c.speed)||1,spec=c.spec||roadSpecs[c.kind];
 c.locked=input.hand;move(c,dt,input,ICE,0,spec,true);
 c.turn=turn;c.spin=c.spinRear=c.scrub=0;c.abs=false;
 c.dir+=turn*dt;setWorld(c,vx,vz);c.dir-=turn*dt;c.phys.v=c.speed;
 const hit=advance(c,dt,turn*dt,abs,sign);hop(c,dt,input);return hit;
}
/** Slope of the ground under the car, along it. */
function incline(c){
 if(aloft(c)?.roof)return Math.tan(c.air.pitch);
 const f=Math.sin(c.dir),g=-Math.cos(c.dir),at=(x,z)=>H(x,z)+mound(x,z);
 return (at(c.x+f,c.z+g)-at(c.x-f,c.z-g))*.5;
}
function roll(dt,input,type,snow,c){
 const abs=Math.abs(c.speed),sign=Math.sign(c.speed)||1,slope=type===ICE||type===PACKED_ICE?0:incline(c);c.locked=input.hand;
 return advance(c,dt,move(c,dt,input,type,slope,c.spec||roadSpecs[c.kind],snow),abs,sign);
}
// Turn and move the body. A wall throws it back or lets it scrape along, a standing trunk holds it.
function advance(c,dt,turn,abs,sign){
 const above=overSchool(c,aloft(c)),before=c.dir,px=c.x,pz=c.z,standsAt=(x,z,dir)=>!carBlocked(x,z,dir,c.kind,false,false,winter||!!c.wades,above);
 c.dir=wrap(c.dir+turn);
 const step=dt*c.speed;
 c.x+=Math.sin(c.dir+c.slip)*step;c.z-=Math.cos(c.dir+c.slip)*step;
 const soft=cushion(c,dt,px,pz);let {x,z,dir}=c,hit=0;
 c.x=px;c.z=pz;
 if(!standsAt(x,z,dir)){
   const faces=wallAt(x,z,dir,c.kind,above);
   if(!faces.length){c.dir=before;c.speed=-sign*Math.min(abs*.18,3);c.slip=0;c.turn*=-.25;return abs}
   const way=c.dir+c.slip+(c.speed<0?Math.PI:0);
   let u=x,v=z;
   for(const w of faces){
    const blow=against(c,w.x-x,w.z-z,w.nx,w.nz);hit=Math.max(hit,blow);
    if(c.blows&&blow>2.5)report({kind:'wall',x:w.x,z:w.z,dx:Math.sin(way),dz:-Math.cos(way),speed:blow});
    if(w.tower&&c.blows)topple(w.x,w.z,Math.sin(way),-Math.cos(way),blow);
    u+=w.nx*(w.depth+.004);v+=w.nz*(w.depth+.004);
   }
   // Out of the wall if there is room, otherwise it stays where it was. That place is always free.
   const spot=[[u,v,c.dir],[u,v,dir],[u,v,before],[px,pz,dir],[px,pz,before]].find((p,i)=>i===4||standsAt(...p));
   turnTo(c,spot[2]);[x,z,dir]=spot;
   // Wedged in where nothing fits: it does not keep a speed it cannot use.
   if(x===px&&z===pz&&dir===before&&hit<.5)c.speed*=.5;
 }
 const impact=strike(c,x,z);
 if(impact<0){
   // Beside what stands there it slides on. Without room it stays where it was.
   for(const way of [dir,before]){
    const to=partFrom(c,x,z,way);
    if(!to||Math.hypot(to[0]-x,to[1]-z)>=.6||!standsAt(...to,way))continue;
    turnTo(c,way);[c.x,c.z]=to;c.km+=Math.hypot(c.x-px,c.z-pz)*.001;
    return Math.max(-impact,hit);
   }
   if(standsAt(px,pz,before))turnTo(c,before);else{c.x=x;c.z=z}
   return Math.max(-impact,hit);
 }
 c.x=x;c.z=z;c.km+=Math.hypot(x-px,z-pz)*.001;
 return Math.max(impact,soft,hit);
}
/** Another heading, the same way over the ground. */
function turnTo(c,dir){const [vx,vz]=world(c);c.dir=dir;setWorld(c,vx,vz)}
