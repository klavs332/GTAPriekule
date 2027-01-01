import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {onLand,inBunka,atGramzda,inPurmsati,localityAt} from '../src/extent.js';
import fs from 'node:fs';
import {Vector2,Vector4} from 'three';
import {speedEnvelope,vanishingPoint} from '../src/speed-view.js';
import {GETZ,parkedBody} from '../src/parked-body.js';
import {getz,atGetz,ditchDepth} from '../src/ditch.js';
import {runwayPoint,runwayLength,runwayWidth,taxiPath} from '../src/airfield.js';

// Use the browser's actual simulation, including its JSON map and height data.
const bundle=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../src/',import.meta.url)),contents:`
    export * from './town.js';
    export * from './compare.js';
    export {surveys,houseStyle,streetStyle} from './neighbourhoods.js';
    export {corridorFit} from './corridor.js';
    export {parking} from './parking.js';
    export {parkedHere} from './pulvera-yard.js';
    export {parked} from './parked.js';
    export {frontages,verges,plantRows} from './verges.js';
    export {props} from './props.js';
    export {stopNames} from './bus-stops.js';
    export {island,islandGarden} from './roundabout.js';
    export {gateKerbs,arms,onJunction,aggregate} from './circle-surface.js';
    export {chippings,slopes} from './road-relief.js';
    export {sidewalks,walks} from './sidewalks.js';
    export {reeds} from './reeds.js';
    export {roadDetails,drainSites} from './road-details.js';
    export {crossings,roadMarkings,roadStripes} from './road-markings.js';
    export {roadWear,slimMarks} from './road-wear.js';
    export {paved,pavedAt} from './paving.js';
    export {cornerAt} from './corners.js';
    export {roadHeight} from './height.js';
    export {edges as ligoEdges} from './ligo.js';
    export {stance} from './cushion.js';
    export {tips,fork as jokerFork,back as jokerBack} from './vecpils.js';
    export {dimensions} from './vehicle-dimensions.js';export {lampPlaces,placed} from './lamp-places.js';
    export * as nightSky from './night.js';
    export {vegetation} from './trees.js';
    export {raceRings} from './race-rings.js';
    export {simulationClock} from './timing.js';
    export * from './impacts.js';
    export {Scene,PerspectiveCamera,Raycaster,Mesh,MeshBasicMaterial,DoubleSide,Vector3} from 'three';
    export {meshCell,roadVectors,roadRows,architecture,nearbyBuildings} from './buildings.js';
    export {sites,landmark} from './landmarks.js';
    export {attachPhotos,cropAspect} from './wall-photos.js';
    export {sites as shops} from './shops.js';
    export {blocks} from './flats.js';
    export {designs} from './centre-blocks.js';
    export {garage,makeCar,bmwPaints} from './cars.js';export {kits,kitsOf,kitOf} from './kits.js';
    export {terrainShadow} from './car.js';
    export {winter} from './season.js';
    export {between,nearby,roomCode} from './net.js';
    export {missions,errands,from,NEAR} from './missions.js';
    export {markers} from './marker.js';
    export {seat} from './garages.js';export {shops as services,baysOf,row,inRow,atRow,kings,nearShop,lotAt,spot,lampsOf} from './places.js';
    export {inside} from './town.js';
    export {workshops} from './workshops.js';
    export {move,letGo} from './dynamics.js';export {tuned,stock} from './tuning.js';
    export {updates} from './updates.js';
    export {platform} from './install.js';
    export {routes,routeOf} from './routes.js';
    export {race,races,rivals,bump,nudge,warning,racingLine,pushOf,pilot as rivalPilot} from './rivals.js';export {tow,TOW,styles,styleOf} from './racecraft.js';
    export {levels} from './difficulty.js';
    export {contest,score,nearness,cruise,chain} from './drift.js';
    export {fansOf} from './drift-fans.js';
    export {trackOf,gapAt,clearance,scrape,stacks} from './drift-tracks.js';
    export {tree,zone,grade,PACE,LIGHTS,startZone,startGrade} from './drag.js';`},
  bundle:true, loader:{'.bin':'binary','.hdr':'binary','.jpg':'dataurl'}, platform:'node', format:'esm', write:false
});
const source=Buffer.from(bundle.outputFiles[0].contents).toString('base64');
const {
  surveys,houseStyle,streetStyle,corridorFit,
  paved, pavedAt, town, car, places, points, route, spawn, blocked, surface, drive, wrap, streetStart, H, parking, parkedHere, meshCell, architecture, nearbyBuildings,
  baysOf,lotFences,ligoEdges,stance,tips,jokerFork,jokerBack,dimensions,lampPlaces,placed,registerFences,frontages,sites,shops,blocks,designs,views,viewpoint,mapsLink,comparisonLink,comparisonCamera,addresses,addressStart,parked,
  island,islandGarden,roadHeight,gateKerbs,arms,onJunction,aggregate,chippings,slopes,terrainShadow,
  sidewalks,walks,reeds,roadDetails,drainSites,crossings,roadMarkings,roadStripes,cornerAt,roadWear,slimMarks,
  streetLengths,props,stopNames,verges,vegetation,raceRings,trunks,Scene,PerspectiveCamera,Raycaster,Mesh,MeshBasicMaterial,DoubleSide,Vector3,simulationClock,obstacles,advanceImpacts,showImpacts,
  restoreObjects,damageCount,takeHits,inMotion,breakSpeed,occupied,
  nightSky,kits,kitsOf,kitOf,specs,move,routes,routeOf,race,races,rivals,bump,nudge,warning,racingLine,pushOf,rivalPilot,tow,TOW,styles,styleOf,levels,contest,score,nearness,cruise,chain,fansOf,trackOf,gapAt,clearance,scrape,stacks,onAirfield,tree,zone,grade,PACE,LIGHTS,startZone,startGrade,letGo,tuned,stock,platform,between,nearby,roomCode,lineUp,missions,errands,from,NEAR,markers,services,seat,row,inRow,atRow,gates,kings,nearShop,lotAt,spot,lampsOf,carBlocked,inside,workshops,updates,closest,garage,makeCar,bmwPaints,winter,roadVectors,roadRows,landmark,attachPhotos,cropAspect,plantRows,sections,sectionStart,azimuth,gps
}=await import('data:text/javascript;base64,'+source);

const excluded=new Set([...Object.keys(sites).map(Number),...shops.keys(),...blocks.keys(),...designs.keys(),kings.canopy,kings.store]);
const yards=frontages(town,excluded);
const paths=yards.flatMap(({pt,wings})=>wings.map(([a,b])=>[pt(a),pt(b)]));
// Exercise the exact same geometry/obstacle registration as the WebGL build.
// Only 2D texture painting is stubbed here. smoke.mjs runs the browser renderer.
const context=new Proxy({},{get:(target,key)=>target[key]||(()=>context)});
globalThis.document={createElement:()=>({getContext:()=>context})};
const scene=new Scene();
const pavement=new Scene(),paint=new Scene(),iron=new Scene();
const showWalks=sidewalks(pavement),showPaint=roadMarkings(paint,{});
const showDrains=roadDetails(iron,town,roadWear(town.roads).seams);
verges(scene,town,excluded);
const updateTrees=vegetation(scene,town.trees,trunks);
props(scene,town);
const fleet=garage.map(({id})=>[id,makeCar(id)]);
// Text on canvas needs a width before the label can be sized.
context.measureText=()=>({width:100});
const showErrand=markers(scene).update;
const remote=garage.map(({id})=>[id,makeCar(id,{remote:true})]);
const touring=makeCar('e91',{remote:true,color:0x5c1218,plate:'ERIKS'}),avant=makeCar('s4',{remote:true}),b6Avant=makeCar('a4',{remote:true}),saloon=makeCar('passat',{remote:true}),rotten=makeCar('b6',{remote:true}),eighty=makeCar('audi80',{remote:true}),liftback=makeCar('superb',{remote:true}),chase=makeCar('superb',{remote:true,patrol:true}),estate=makeCar('e46t',{remote:true,color:0x0b0c0e,plate:'TOMASS'}),dressed=['bmw','golf'].map(kind=>makeCar(kind,{remote:true,color:0x101113,plate:'X'}));
const yard=workshops(new Scene());
// The driving tests below are measured with this car.
car.kind='golf';
delete globalThis.document;
test('Xbox rebuilds nearby blocks when crossing the map and releases distant geometry',()=>{
  const scene=new Scene(),nearby=nearbyBuildings(scene);
  const update=architecture(scene,town,excluded,nearby);
  assert.equal(scene.children.length,0);
  update(-320,82);
  const first=scene.children.slice();
  assert(first.length>0&&first.length<40);
  let dropped=0;
  for(const m of first)m.geometry.addEventListener('dispose',()=>dropped++);
  update(-318,85);
  assert.equal(dropped,0);
  update(5538,705);
  assert.equal(dropped,first.length);
  assert(scene.children.length>0&&scene.children.every(m=>!first.includes(m)));
  update(-320,82);
  assert.equal(scene.children.length,first.length);
  assert(scene.children.every(m=>m.geometry.attributes.position.array.every(Number.isFinite)));
});

test('Registry joins, independently surveyed extra buildings and finite 3D surfaces',t=>{
  const all=town.buildings,extra=all.filter(b=>b.i<0),old=all.filter(b=>b.i>0);
  assert.equal(new Set(all.map(b=>b.i)).size,all.length);
  assert.equal(old.filter(b=>b.x<3800&&!atGramzda(b.x,b.z)&&!inBunka(b.x,b.z)&&!inPurmsati(b.x,b.z)).length,1017);
  const purmsati=all.filter(b=>inPurmsati(b.x,b.z));
  assert.equal(purmsati.length,154);
  assert.ok(purmsati.every(b=>b.measure?.height>2&&!b.measure.guess&&b.cad?.source));
  assert.equal(old.filter(b=>inBunka(b.x,b.z)).length,85);
  assert.equal(all.filter(b=>inBunka(b.x,b.z)).length,223);
  const gramzda=all.filter(b=>atGramzda(b.x,b.z));
  assert.equal(gramzda.length,278);
  assert.equal(gramzda.filter(b=>b.i>0).length,121);
  assert.equal(gramzda.filter(b=>b.measure&&!b.measure.guess).length,273);
  assert.equal(old.filter(b=>b.x>=3800).length,291);
  assert.equal(all.filter(b=>b.x>=3800).length,1268);
  assert.ok(old.filter(b=>b.cad).length>=760);
  assert.ok(old.filter(b=>b.fit).length>=490);
  assert.ok(extra.length>100);
  for(const b of extra)assert.ok(b.measure?.height>2&&b.cad?.source&&b.p.length>=3);
  const generated=all.filter(b=>!excluded.has(b.i)),roads=roadVectors(town);
  let groups=0;
  for(let i=0;i<generated.length;i+=35){
    const {mesh}=meshCell(generated.slice(i,i+35),roads);
    for(const a of Object.values(mesh.geometry.attributes))assert.ok(a.array.every(Number.isFinite));
    assert.ok(mesh.geometry.attributes.tile.array.every(i=>i<32));
    assert.ok(mesh.geometry.index.array.every(j=>j<mesh.geometry.attributes.position.count));
    mesh.geometry.dispose();groups++;
  }
  for(const key of ['fit','cad','measure','roofColor'])t.diagnostic(key+' '+all.filter(b=>b[key]).length);
  t.diagnostic(extra.length+' new outlines, '+generated.length+' checked meshes in '+groups+' batches');
  assert.equal(generated.filter(b=>b.visual?.source&&b.visual?.note).length,27);
  assert.equal(generated.filter(b=>b.survey?.outline).length,246);
  assert.equal(generated.filter(b=>b.survey?.mainEave).length,11);
  // Raiņa 3/5 now uses the surveyed portico instead of a generated entrance.
  assert.equal(generated.filter(b=>b.doorPoint&&b.entryMatched).length,240);
  const entrance=addresses.get('Aizputes iela 6');
  assert.equal(entrance.frontWall,0);
  assert.ok(Math.hypot(...entrance.doorPoint.map((u,k)=>u-entrance.approach.p[0][k]))<.15);
  const house=addresses.get('Baznīcas iela 18'),[a,d]=house.projections[0].p;
  assert.equal(house.frontWall,0);
  assert.ok(Math.hypot(...house.doorPoint.map((u,k)=>u-(a[k]+d[k])/2))<.01);
  assert.ok(Math.hypot(...house.doorPoint.map((u,k)=>u-house.approach.p[0][k]))<.01);
  assert.ok(blocked(73.2,-368.68,.1),'Baznīcas 18 porch steps');
  assert.ok(!blocked(67.54,-369.1,1.1),'drive to the tyre shop');
  assert.equal(generated.reduce((s,b)=>s+b.appliedStacks,0),73);
  for(const b of generated){
    if(b.doorPoint)assert.ok(!b.survey.party?.includes(b.frontWall));
    if(b.survey.mainEave)assert.ok(b.survey.mainEave<b.measure.height);
  }
});
test('Both drives have a complete address report with no image dependency',()=>{
  const read=key=>JSON.parse(fs.readFileSync('data/'+key+'.json','utf8'));
  const all=read('corridor_views'),named=all.filter(v=>!v.extra);
  assert.equal(named.filter(v=>v.street==='Baznīcas iela').length,25);
  assert.equal(named.filter(v=>v.street==='Aizputes iela').length,28);
  assert.equal(new Set(named.map(v=>v.id)).size,53);
  const html=fs.readFileSync('Majas.html','utf8');
  assert.equal(html.split('<article>').length-1,named.length);
  for(const v of named){
    const b=addresses.get(v.name);
    assert.equal(b.i,v.id);
    assert.ok(html.includes('Priekule.html#adrese='+encodeURIComponent(v.name)));
    assert.ok(Number.isFinite(v.dir)&&Math.abs(v.distance-Math.hypot(v.x-b.x,v.z-b.z))<.025);
  }
  assert.equal(addresses.get('Baznīcas iela 13').cad.year,2025);
  assert.equal(addresses.get('Baznīcas iela 13').measure.height,4.9);
  assert.equal(addresses.get('Baznīcas iela 23A').survey.role,'utility');
  assert.equal(addresses.get('Aizputes iela 5A').survey.role,'utility');
});
test('Measured roof planes, wings and collision polygons are live on both drives',()=>{
  const all=town.buildings;
  const fits=all.filter(b=>b.fit?.halfWidth);
  assert.equal(fits.length,27);
  for(const {fit:f} of fits){
    assert.ok(f.pitch>0&&f.eaves>0&&f.halfWidth>0);
    assert.ok(Math.abs(f.ridge-f.eaves-f.pitch*f.halfWidth)<.02);
  }
  for(const n of [4,8,12]){
    const b=addresses.get('Baznīcas iela '+n),roof=corridorFit(b);
    assert.equal(roof.shape,n===4?'gable':'hip');
    assert.ok(Math.abs(roof.eaves+roof.pitch*roof.halfWidth-b.fit.ridge)<.02);
  }
  const raised=all.filter(b=>b.dormers?.length);
  assert.equal(raised.length,17);
  assert.equal(raised.flatMap(b=>b.dormers).length,22);
  const list=all.filter(b=>b.projections?.length).flatMap(b=>b.projections);
  const steps=all.find(b=>b.i===796279851).projections;
  assert.equal(steps.length,1);
  assert.equal(steps[0].kind,'stair');
  const school=all.find(b=>b.i===627441591).projections;
  assert.equal(school.length,3);
  assert.equal(list.length,26+steps.length+school.length);
  const outside=list.filter(a=>!a.embedded&&a.kind!=='steps');
  assert.ok(outside.includes(steps[0]));
  assert.equal(outside.length,10+steps.length+school.length);
  for(const {p} of outside){
    const x=p.reduce((s,q)=>s+q[0],0)/p.length,z=p.reduce((s,q)=>s+q[1],0)/p.length;
    assert.ok(blocked(x,z,.12));
  }
  const roads=roadVectors(town);
  for(const b of raised.filter(b=>!excluded.has(b.i))){
    const {mesh}=meshCell([b],roads);
    const plain=meshCell([{...b,dormers:null}],roads);
    if(b.dormers.some(d=>d.wing)){
      // Replacing two storeys by the low rear extension removes windows.
      // Test its actual roof height rather than expecting more triangles.
      const maxWest=m=>{
        const p=m.geometry.attributes.position;
        let y=-Infinity;
        for(let i=0;i<p.count;i++)if(p.getX(i)<-222)y=Math.max(y,p.getY(i));
        return y;
      };
      assert.ok(maxWest(mesh)<maxWest(plain.mesh)-1,b.address);
      assert.ok(maxWest(mesh)>H(b.x,b.z)+2,b.address);
    }else assert.ok(mesh.geometry.index.count>plain.mesh.geometry.index.count,b.address);
    mesh.geometry.dispose();plain.mesh.geometry.dispose();
  }
  const offices=addresses.get('Aizputes iela 17');
  assert.ok(offices.dormers.some(d=>d.wing));
  // The balcony has to project on the east (street) side of the house.
  const {mesh}=meshCell([offices],roads);
  const pos=mesh.geometry.attributes.position;
  let railing=0;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i);
    if(z>-689&&z<-683&&x>-208.55+(z+694.8)*.169+1.04)railing++;
  }
  assert.ok(railing>20);
  mesh.geometry.dispose();
});
test('Hospital wings, chapel, bakery, Raiņa shop, hangar, Gramzda church and Vaiņode station are complete 3D meshes',()=>{
  globalThis.document={createElement:()=>({getContext:()=>context})};
  try{
    for(const id of [-64150080012001,-64150080012002,-64150030024001,663984062,170649898,663360213,170648833,143349707,796279851,902131387]){
      const b=town.buildings.find(b=>b.i===id);
      const model=landmark(id,b.measure);
      const geo=model.children[0].geometry;
      assert.ok(geo.attributes.position.count>1000);
      for(const a of Object.values(geo.attributes))assert.ok(a.array.every(Number.isFinite));
      geo.computeBoundingBox();
      const {min,max}=geo.boundingBox;
      assert.ok(max.y-min.y>=6&&max.y<24);
      geo.dispose();
    }
  }finally{delete globalThis.document}
});
test('The school has three storeys of windows on all four sides, clear of the string courses',()=>{
  globalThis.document={createElement:()=>({getContext:()=>context})};
  try{
    const geo=landmark(627441591,town.buildings.find(b=>b.i===627441591).measure).children[0].geometry;
    const ray=new Raycaster(),mesh=new Mesh(geo.clone(),new MeshBasicMaterial({side:DoubleSide}));
    // Rays along one line of windows only meet the triangles that reach that line, a few of the many thousand.
    const at=geo.attributes.position,all=geo.index?[...geo.index.array]:Array.from({length:at.count},(_,i)=>i);let line='';
    const only=(axis,v)=>{
      if(line===axis+v)return;line=axis+v;
      const get=i=>axis==='x'?at.getX(i):at.getZ(i),list=[];
      for(let i=0;i<all.length;i+=3){const a=get(all[i]),b=get(all[i+1]),c=get(all[i+2]);if(!(Math.min(a,b,c)>v+1e-3||Math.max(a,b,c)<v-1e-3))list.push(all[i],all[i+1],all[i+2])}
      mesh.geometry.setIndex(list);
    };
    // Glass stands back from the wall, so a ray at a window goes deeper than one beside it.
    const deep=(x,y,z,dx,dz)=>{if(dx)only('z',z);else only('x',x);ray.set(new Vector3(x,y,z),new Vector3(dx,0,dz));return ray.intersectObject(mesh)[0].distance};
    const column=(x,z,dx,dz)=>{let rows=0,inside=false;for(let y=.7;y<9.9;y+=.05){const hit=deep(x,y,z,dx,dz)>40.03;if(hit&&!inside)rows++;inside=hit}return rows};
    for(const i of [-7,-4,-2,2,4,7])for(const s of [-1,1])assert.equal(column(-2.39+s*(i*3.23+.3),s*51.15,0,-s),3,'long side '+s+', bay '+i);
    for(const i of [-2,0,2])assert.equal(column(65.1,-(i*3.82+.3),-1,0),3,'east end, bay '+i);
    for(const z of [-3.22,3.22])assert.equal(column(-67,z+.25,1,0),3,'west entrance windows');
    assert.ok(deep(-67,2,.4,1,0)>40,'inset doors');
    assert.ok(deep(-67,2,6,1,0)<40,'plain wings project beyond doors');
    for(const x of [-3.12,0,3.12])assert.ok(deep(-2.39+x,4,-20,0,1)>6,'open arcade');
    assert.ok(deep(-2.39+1.56,4,-20,0,1)<5,'masonry pier');
    // The string courses end at the corners instead of sticking out into the air.
    geo.computeBoundingBox();const {min,max}=geo.boundingBox;
    assert.ok(min.x>-30.4&&max.x<25.9,'within the stair and eaves: '+min.x+' '+max.x);
    geo.dispose();mesh.geometry.dispose();
  }finally{delete globalThis.document}
});
test('Own photo remains centred and on the correct wall after footprint reversal and refinement',()=>{
  assert.deepEqual(cropAspect(4,2),[.25,0,.5,1]);
  assert.deepEqual(cropAspect(1,2),[0,.25,1,.5]);
  const b={...addresses.get('Aizputes iela 23'),photos:[]};
  assert.notEqual(b.p,b.original);
  const img={building:b.i,wall:2,aspect:1.6};
  attachPhotos({buildings:[b]},[img,{building:b.i,wall:77},{building:1,wall:0}]);
  const {mesh}=meshCell([b],roadVectors(town));
  assert.equal(b.photos.length,1);
  assert.ok(img.panel.a[0]>b.x&&img.panel.d[0]>b.x&&img.panel.top>img.panel.base);
  assert.ok(img.panel.d[1]<img.panel.a[1]);
  mesh.geometry.dispose();
});
test('Surveyed plant rows have finite dimensions and physical collision panels',()=>{
  const rows=plantRows(town);
  assert.ok(rows.length>=466);
  for(const {pt,wings,bush,r} of rows){
    const s=wings[0][1]/2;
    assert.ok(bush>.6&&bush<=3&&r>0&&r<1&&pt(s).every(Number.isFinite));
    assert.ok(blocked(...pt(s)));
  }
});
test('Street survey joins, canopy widths, factory screen and arched stores',()=>{
  assert.equal(town.trees.filter(tree=>tree.crown).length,852);
  for(const tree of town.trees)if(tree.crown){
    const [diameter,bottom]=tree.crown;
    assert.ok(Number.isFinite(diameter+bottom)&&diameter>0&&bottom>=0);
  }
  assert.equal(town.frontPaths.length,24);
  for(const access of town.frontPaths){
    assert.ok(town.buildings.some(b=>b.i===access.i&&b.approach===access));
    assert.ok(access.p.length>=2&&access.w>0&&access.p.flat().every(Number.isFinite));
  }
  const buildings=town.buildings.filter(b=>[663984071,663984064,663984066].includes(b.i));
  const {mesh}=meshCell(buildings,roadVectors(town));
  assert.equal(mesh.children.length,1);
  const screen=mesh.children[0];
  assert.ok(screen.material.transparent&&screen.material.opacity>0&&screen.material.opacity<1);
  assert.ok(screen.geometry.attributes.position.array.every(Number.isFinite));
  for(const b of buildings.filter(b=>b.i!==663984071)){
    const {mesh:store}=meshCell([b],roadVectors(town));
    const positions=store.geometry.attributes.position,heights=new Set();
    for(let j=0;j<positions.count;j++)heights.add(positions.getY(j).toFixed(2));
    assert.ok(heights.size>14);
    const ground=Math.max(...b.p.map(point=>H(...point)));
    assert.ok(Math.abs(Math.max(...Array.from(heights,Number))-ground-b.measure.height)<.02);
    store.geometry.dispose();
  }
  screen.geometry.dispose();screen.material.dispose();mesh.geometry.dispose();
});
test('Gallery route pictures correspond to the 13 named starting positions',()=>{
  const html=fs.readFileSync('Skati.html','utf8');
  const pictures=[...html.matchAll(/^ \['((?:Baznicas|Centrs)-\d+)'/gm)];
  assert.equal(pictures.length,sections.length);
  for(const [i,[,name]] of pictures.entries()){
    assert.equal(name,i<7?'Baznicas-'+(i+1):'Centrs-'+(i-6));
    assert.ok(fs.statSync('bildes/'+name+'.png').size>10000);
  }
  assert.ok(html.includes('Priekule.html#posms='));
});
test('All gallery photographs lead to a drivable address',()=>{
  const html=fs.readFileSync('Skati.html','utf8');
  const shots=[...html.matchAll(/^ \['([a-zA-Z0-9]+)','([^']+)'/gm)];
  assert.equal(shots.length,13);
  for(const [,name,address] of shots){
    assert.ok(fs.statSync('bildes/'+name+'.png').size>10000);
    const url=new URL('file:///Priekule.html#adrese='+encodeURIComponent(address));
    const key=new URLSearchParams(url.hash.slice(1)).get('adrese');
    assert.ok(addresses.has(key));
    const spot=addressStart(key);
    assert.ok(spot);
    spawn(spot);
    assert.ok(!blocked(car.x,car.z,.89),address);
  }
});
registerFences(parking.filter(b=>b.used).map(b=>b.fence));
test('Cars are inside mapped parking areas with solid sides',t=>{
  const taken=parking.filter(b=>b.used);
  assert.ok(taken.length>0);
  t.diagnostic(parking.length+' bays, '+taken.length+' parked cars');
  for(const bay of taken){
    for(let i=1;i<bay.fence.length;i++){
      const [[a,b],[x,z]]=bay.fence.slice(i-1,i+1);
      assert.ok(blocked((x+a)/2,(z+b)/2));
    }
    for(const other of taken)if(other!==bay)assert.ok(Math.hypot(other.x-bay.x,other.z-bay.z)>2.5);
  }
});

test('Video locations have a clear approach and street furniture stays off the road',()=>{
  const signs=obstacles.filter(o=>o.kind==='sign'&&Math.hypot(o.x+182,o.z+852)<16&&o.height===2.96);
  assert.equal(signs.length,4);
  for(const item of signs){
    const q=closest(item.x,item.z);
    assert.ok(q.d>=q.s.r.w/2+1);
  }
  for(const name of ['Raiņa iela 3/5','Raiņa iela 1','Aizputes iela 14A','Aizputes iela 14B','Aizputes iela 16','Galvenā iela 1']){
    const a=addressStart(name);
    assert.ok(a&&!blocked(a.x,a.z,1.8),name);
  }
});
test('Special buildings, front gardens and fence collisions',t=>{
  assert.equal(sites[796279851][0],'Mežupes pamatskola');
  assert.equal(excluded.size,39+designs.size);
  assert.equal(sites[902131387][0],'Gramzdas luterāņu baznīca');
  assert.ok(sites[663360213]);
  const shop=addresses.get('Aizputes iela 14B');
  assert.equal(shops.get(shop.i)[0],shop.address);
  assert.ok(blocked(-175.18,-798.48,.1),'Gaisma porch post');
  assert.ok(blocked(-174.25,-795.76,.1),'Gaisma coffee machine');
  assert.equal(surface({x:-176.3,z:-797.6}).type,0,'pavers by the door');
  assert.equal(addresses.get('Raiņa iela 3/5').i,663360213);
  assert.ok(blocked(69.54,-635.14,.1),'Raiņa iela external stair');
  assert.equal(town.trees.filter(tree=>tree.pollard).length,6);
  for(const id of excluded)assert.ok(town.buildings.some(b=>b.i===id),String(id));
  assert.ok(yards.length>100);
  const streets=new Set(yards.map(y=>town.buildings.find(b=>b.i===y.seed).address.split(' iela ')[0]));
  t.diagnostic(yards.length+' front gardens on '+streets.size+' streets');
  for(const [[a,b],[x,z]] of paths)assert.ok(blocked((a+x)/2,(b+z)/2));
  for(const y of yards)assert.equal(occupied(...y.pt(y.gate),1.14),false,String(y.seed));
});

test('Baznīcas iela fences and open gate leaves follow the driveways',()=>{
  // Closed iron gates, closed wooden gates and the scalloped wooden fence.
  for(const [x,z] of [[-86.5,-341.8],[-3.97,-375.12],[140,-400.69]]){
    assert.ok(occupied(x,z,.1),'missing fence at '+x);
  }
  assert.equal(occupied(-135.46,-338.79,.44),false,'footpath at no. 2');
  for(const [x,z] of [[-89.4,-355.76],[-39.56,-351.74],[39.35,-388.87],[15.33,-366.46],[63.42,-379.32],[129.35,-397.73]]){
    assert.equal(occupied(x,z,1.14),false,'obstructed entrance at '+x);
  }
});

test('The five-door Getz keeps its dimensions and wheelbase at both detail levels',()=>{
  for(const far of [false,true]){
    const g=parkedBody(GETZ,far),p=g.attributes.position;
    for(const attr of Object.values(g.attributes))assert.ok(attr.array.every(Number.isFinite));
    assert.ok(g.index.count/3<(far?3000:15000));
    g.computeBoundingBox();
    const {min,max}=g.boundingBox;
    assert.ok(Math.abs(max.z-min.z-3.825)<.06); // protruding plates
    assert.ok(min.y===0&&Math.abs(max.y-1.495)<.01);
    const axles=[[],[]];
    for(let i=0;i<p.count;i++)if(p.getY(i)<.006)axles[+(p.getZ(i)>0)].push(p.getZ(i));
    const [rear,front]=axles.map(a=>(Math.min(...a)+Math.max(...a))/2);
    assert.ok(Math.abs(front-rear-2.455)<.001);
  }
});
test('The yellow Getz rests on its roof in the ditch and leaves the travel lane clear',()=>{
  const scene=new Scene(),show=parked(scene),obj=scene.getObjectByName('Hyundai Getz 2008');
  const {x,z,dir}=getz,road=closest(x,z,true),ground=roadHeight();
  assert.equal(road.s.r.name,'Priekule — Purmsāti — Kalēti');
  const centre=obj.localToWorld(obj.position.clone().set(0,.75,0));
  assert.ok(Math.hypot(centre.x-x,centre.z-z)<1e-6);
  assert.equal(obj.material.color.getHex(),0xffce04);
  assert.ok(Math.abs(wrap(Math.PI-obj.rotation.y-dir))<.001);
  assert.ok(obj.rotation.x>.3&&obj.rotation.x<.6);
  assert.ok(blocked(x,z)&&blocked(...atGetz(0,-1.67),.1));
  assert.ok(ditchDepth(...atGetz(0,1.3))>.8);
  for(let u=-10;u<=10;u+=.5){
    const lane=atGetz(u,-road.d+road.s.r.w/4);
    assert.equal(blocked(...lane,1),false);
    assert.equal(ditchDepth(...atGetz(u,-road.d+road.s.r.w/2)),0);
  }
  show(x,z);assert.ok(obj.visible&&obj.castShadow);
  const near=obj.geometry;
  for(const distance of [0,95]){
    show(x+distance,z);
    assert.ok(obj.visible&&obj.castShadow===(distance===0));
    assert.equal(obj.geometry===near,distance===0);
    const p=obj.geometry.attributes.position,v=obj.position.clone();
    let roof=Infinity,tyres=Infinity;
    for(let i=0;i<p.count;i++){
      if(p.getY(i)<1.3&&p.getY(i)>.01)continue;
      obj.localToWorld(v.fromBufferAttribute(p,i));
      const gap=v.y-ground(v.x,v.z);
      if(p.getY(i)>1.3)roof=Math.min(roof,gap);
      else tyres=Math.min(tyres,gap);
    }
    assert.ok(roof>-.06&&roof<=.005,'Roof to ditch surface: '+roof);
    assert.ok(tyres>1,'Tyres must point up');
  }
  show(x+300,z);assert.equal(obj.visible,false);
});
test('Parking bays share three body types, swap detail and stay grounded',()=>{
  const lot=new Scene(),show=parked(lot),bays=[...parking,...parkedHere].filter(b=>b.used);
  assert.equal(parkedHere.length,3);
  const cars=lot.children.filter(o=>o.userData.type!==GETZ);
  assert.equal(cars.length,bays.length);
  const models=[new Set(),new Set()];
  for(const [i,o] of cars.entries()){
    const {x,z}=bays[i];
    assert.ok(o.isMesh&&o.position.x===x&&o.position.z===z);
    assert.ok(Math.abs(o.position.y-H(x,z))<.04);
    for(const [level,offset] of [0,90].entries()){
      show(x+offset,z);
      assert.ok(o.visible);
      assert.equal(o.castShadow,!level);
      const g=o.geometry;
      if(models[level].has(g))continue;
      models[level].add(g);
      for(const attr of Object.values(g.attributes))assert.ok(attr.array.every(Number.isFinite));
      assert.equal(g.attributes.surface.count,g.attributes.position.count);
      assert.ok(g.index.array.every(k=>k<g.attributes.position.count));
      assert.ok(g.index.count/3<(level?3000:15000));
    }
    show(x+300,z);assert.equal(o.visible,false);
  }
  assert.deepEqual(models.map(set=>set.size),[3,3]);
});
test('Cobblestones follow the road mesh and the flower bed stays inside its kerb',()=>{
  const ground=roadHeight(),p=[],c=[];
  const {offset,normals}=islandGarden({p,c},()=>{});
  assert.equal(p.length,c.length);
  assert.ok(p.every(Number.isFinite)&&c.every(Number.isFinite));
  assert.equal(offset+normals.length,p.length);
  for(let i=0;i<normals.length;i+=3)assert.ok(Math.abs(Math.hypot(normals[i],normals[i+1],normals[i+2])-1)<1e-5);
  for(let i=0;i<p.length;i+=3){
    const r=Math.hypot(p[i]-island.x,p[i+2]-island.z);
    if(i>=offset)assert.ok(r<=island.kerb);
    else if(r>island.kerb){
      const gap=p[i+1]-ground(p[i],p[i+2]);
      assert.ok(r<island.apron&&gap>0&&gap<.05);
    }
  }
});
test('The relief of the asphalt lies flat on average and repeats without a seam',()=>{
  const {image:{data,width:n}}=chippings(256),mean=[0,0,0];
  for(let i=0;i<data.length;i+=4)for(let c=0;c<3;c++)mean[c]+=data[i+c]*4/data.length;
  // Far away only the mean is left. It must neither tint the road nor tilt it.
  assert.ok(mean.every(v=>Math.abs(v-127.5)<1.5),mean.join(' '));
  const jump=(a,b)=>{let sum=0;for(let j=0;j<n;j++)sum+=Math.abs(data[(j*n+a)*4]-data[(j*n+b)*4]);return sum/n};
  assert.ok(jump(0,n-1)<1.5*jump(n/2,n/2+1));
  // A step up to the right rises to the east and is as flat as before beyond it.
  const {image:{data:step}}=slopes(4,1,k=>k>1?1:0,()=>.5,.5);
  assert.ok(step[4]>160&&step[8]>160&&step[5]===128&&step[6]===128);
});
test('Vaiņodes iela kerbs sit on the terrain, leaving the starting lane clear',()=>{
  const ground=roadHeight(),save={...car},{geometry:g}=gateKerbs(new Scene());
  const p=g.attributes.position.array;
  assert.ok(p.length>0&&p.every(Number.isFinite)&&g.attributes.uv.array.every(Number.isFinite)&&g.index.count%3===0);
  assert.ok(onJunction(-480,0,160)&&onJunction(-320,0,160)&&!onJunction(0,0,160));
  const grit=aggregate();
  assert.ok(grit.generateMipmaps&&grit.image.data.length===grit.image.width*grit.image.height);
  grit.dispose();
  try{
    spawn(places[0]);
    const [x,z,yaw]=arms[0],cs=Math.cos(yaw),sn=Math.sin(yaw);
    assert.ok(surface().r.name==='Vaiņodes iela'&&surface().type===0);
    assert.ok((car.x-x)*sn-(car.z-z)*cs>1.3);
    assert.ok(-Math.sin(car.dir)*cs+Math.cos(car.dir)*sn>.96);
    for(let i=0;i<p.length;i+=3){
      const gap=p[i+1]-ground(p[i],p[i+2]),dx=p[i]-car.x,dz=p[i+2]-car.z;
      assert.ok(gap>=-.011&&gap<.13);
      if(Math.abs(Math.sin(car.dir)*dx-Math.cos(car.dir)*dz)<2.5)
        assert.ok(Math.abs(Math.cos(car.dir)*dx+Math.sin(car.dir)*dz)>1.05);
    }
  }finally{Object.assign(car,save)}
});
test('Raised footways stay off the carriageway, follow slopes and drop at accesses',t=>{
  const ground=roadHeight();
  let length=0,low=0,high=0;
  for(const {p} of walks){
    for(let i=1;i<p.length/2;i++)length+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);
  }
  for(const {geometry:g} of pavement.children){
    const {position:p,normal}=g.attributes;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),z=p.getZ(i),h=p.getY(i)-ground(x,z),q=closest(x,z);
      assert.ok(h>-.03&&h<.12&&q.d>=q.s.r.w/2);
      if(normal.getY(i)>.8){
        if(h<.04)low++;
        if(h>.10)high++;
      }
    }
  }
  assert.ok(length>5400&&low>100&&high>1000);
  t.diagnostic(length.toFixed(1)+' m of kerbs along '+walks.length+' footways');
});
test('The pond and depot have a single kerb and a gravel shoulder on the other side',()=>{
  const {marks,seams}=roadWear(town.roads),lines=roadStripes();
  for(const [street,x,z,side] of [['Aizputes iela',-191.7,-531,0],['Galvenā iela',9.77,-829.58,1]]){
    const near=([u,v])=>Math.hypot(u-x,v-z)<9;
    const edge=walks.filter(w=>w.street===street).flatMap(w=>w.p.slice(0,w.p.length/2)).filter(near);
    assert.ok(edge.length>8&&edge.every(p=>p[side]<[x,z][side]));
    assert.ok(marks.some(m=>m.shoulder&&m.p.some(p=>near(p)&&p[side]>[x,z][side])));
    assert.ok(lines.every(l=>!near([l.x,l.z])));
  }
  assert.ok(seams.some(s=>s.tar&&s.p.some(([x,z])=>Math.hypot(x+191.7,z+531)<2)));
  assert.ok(lines.some(l=>l.width>.4&&Math.hypot(l.x+184.55,l.z+845.04)<1));
  assert.ok(lines.some(l=>l.width<.2&&Math.hypot(l.x+212.6,l.z+298)<10));
});
test('Shrubs and reed bases stay out of open water',()=>{
  const ponds=town.zones.filter(([k])=>k==='water').map(([,p])=>p);
  const onLand=(x,z)=>!ponds.some(p=>inside(x,z,p));
  assert.ok(town.streetYards.shrubs.every(([x,z])=>onLand(x,z)));
  const banks=new Scene(),show=reeds(banks),ground=roadHeight();
  show(-191.7,-531);
  assert.ok(banks.children.some(m=>m.isInstancedMesh&&m.visible));
  assert.equal(banks.children.filter(m=>m.isPoints&&m.visible).length,1);
  for(const m of banks.children){
    if(m.isPoints){
      assert.ok(!onLand(m.position.x,m.position.z));
      const {position,flight}=m.geometry.attributes;
      assert.ok(position.count===flight.count&&flight.array.every(Number.isFinite));
      continue;
    }
    const a=m.instanceMatrix.array;
    for(let i=12;i<a.length;i+=16){
      assert.ok(onLand(a[i],a[i+2]));
      assert.ok(Math.abs(ground(a[i],a[i+2])-a[i+1])<.001);
    }
  }
  show(4000,4000);
  assert.ok(banks.children.every(m=>!m.visible));
});
test('Road paint and ironwork are flush with the terrain, including across grid diagonals',t=>{
  const ground=roadHeight(),lines=roadStripes(),sites=drainSites(town);
  for(const [group,show] of [[paint,showPaint],[iron,showDrains],[pavement,showWalks]]){
    show(-191.7,-531);
    assert.ok(group.children.some(m=>m.visible));
    show(4000,4000);
    assert.ok(group.children.every(m=>!m.visible));
    for(const {geometry:g} of group.children){
      for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite));
      const p=g.attributes.position,q=g.index.array;
      assert.ok(q.every(i=>i<p.count));
      if(group===pavement)continue;
      for(let j=0;j<q.length;j+=3){
        const a=q[j],b=q[j+1],c=q[j+2];
        const x=(p.getX(a)+p.getX(b)+p.getX(c))/3,z=(p.getZ(a)+p.getZ(b)+p.getZ(c))/3;
        const y=(p.getY(a)+p.getY(b)+p.getY(c))/3;
        assert.ok(Math.abs(y-ground(x,z)-.003)<.00001);
        assert.ok(g.attributes.normal.getY(a)>0);
      }
    }
  }
  assert.ok(lines.length>1000&&sites.some(s=>s.grate)&&sites.some(s=>!s.grate));
  for(const {x,z,road} of sites){
    const q=closest(x,z);
    assert.ok(q.s.r===road&&!road.dirt&&!road.circle&&!road.bridge);
    assert.ok(q.d>.85&&q.d<road.w/2-.25);
    assert.ok(crossings.every(([a,b])=>Math.hypot(x-a,z-b)>5));
  }
  for(const {x,z} of lines){
    const q=closest(x,z);
    assert.ok(!q.s.r.dirt&&q.d<=q.s.r.w/2);
  }
  t.diagnostic(lines.length+' painted stripes and '+sites.length+' drains/covers');
});
test('Wear follows the same wheel paths on both sides of a tile boundary',()=>{
  const r={i:14,name:'Baznīcas iela',k:'residential',p:[[0,140],[0,200]],w:5.6};
  const wear=roadWear([r]),tracks=wear.marks.filter(m=>m.tracks);
  assert.equal(tracks.length,4);
  assert.deepEqual(wear,roadWear([r]));
  // ground.js keeps the corners as plain numbers. They come back as they were, to a tenth of a millimetre.
  const slim=slimMarks(roadWear([r]).marks);
  for(const [i,m] of slim.entries()){
    const {p,...rest}=wear.marks[i];assert.deepEqual({...m},rest);assert.equal(m.p.length,p.length);
    m.p.forEach(([x,z],k)=>assert.ok(Math.abs(x-p[k][0])<1e-4&&Math.abs(z-p[k][1])<1e-4));
  }
  assert.ok(tracks.every(m=>m.p[0][1]<160&&m.p.at(-1)[1]>160&&m.p.every(([x])=>Math.abs(x)<r.w/2)));
  assert.ok(roadWear([{...r,dirt:true}]).marks.every(m=>m.edge||m.tracks&&m.dirt));
  assert.deepEqual(roadWear([{...r,circle:true}]),{marks:[],seams:[]});
});
test('Tree batches refresh in turns and all at once after a jump',()=>{
  const trees=scene.children.filter(m=>m.name==='Priekule · koki');
  const step=(x,z)=>{
    const before=trees.map(m=>m.instanceMatrix.version);
    updateTrees(x,z);
    return trees.filter((m,i)=>m.instanceMatrix.version!==before[i]);
  };
  step(1200,-1300);
  const all=step(0,0);
  assert.ok(all.length>3&&trees.every(m=>!m.visible||all.includes(m)));
  assert.equal(step(0,0).length,0);
  const seen=new Set();
  for(let x=1;x<=3;x++){
    const changed=step(x,0);
    assert.ok(changed.length>0&&changed.length<all.length);
    for(const m of changed){assert.ok(!seen.has(m));seen.add(m)}
  }
  assert.ok(trees.every(m=>!m.visible||seen.has(m)));
});
test('Both pictures of a new race are sent in strips before the ring is visible',t=>{
  const stage=new Scene(),uploads=[],s={id:'a',kind:'drags',x:0,z:0,dir:0,wide:6};
  globalThis.document={createElement:()=>({getContext:()=>context})};
  globalThis.Path2D=class{};
  t.after(()=>{delete globalThis.Path2D;delete globalThis.document});
  const rings=raceRings(stage,()=>{},size=>({map:{},put:q=>uploads.push({...q,size})}));
  uploads.length=0; // the sample ring was made while loading
  for(let i=0;i<60;i++){
    const n=uploads.length;
    rings.update(1/60,0,200,0,[s]);
    assert.ok(uploads.length-n<=1);
  }
  let y=0,done=0;
  for(const {from,rows,size,last} of uploads){
    assert.equal(from,y);assert.ok(rows>0&&rows*size<=262144);y+=rows;
    if(last){assert.equal(y,size);y=0;done++}
  }
  assert.equal(done,2);assert.equal(y,0);
  uploads.length=0;
  rings.update(1/60,0,120,0,[s]);
  assert.ok(stage.children.some(m=>m.visible&&m.name==='Priekule · sacīkstes gaisma'));
  assert.equal(uploads.length,0);
});
/** Where a tree stands: a list of numbers until something hits it, see grove() in trees.js. */
const treeStands=tree=>tree.matrix?tree.matrix.elements.slice():Array.from(tree.packed.subarray(tree.at,tree.at+16));
test('Park trees at the gate have finite branch normals and stay attached to their trunks',()=>{
  updateTrees(island.x,island.z);
  const grove=trunks.filter(o=>o.tree.type>=12&&Math.hypot(o.tree.x+307,o.tree.z-77)<63);
  assert.ok(grove.length>10&&new Set(grove.map(o=>o.tree.type)).size===3);
  for(const tree of grove.map(o=>o.tree)){
    assert.equal(treeStands(tree)[12],Math.fround(tree.x));
    assert.equal(treeStands(tree)[14],Math.fround(tree.z));
    assert.ok(tree.drawn.length&&tree.drawn.every((m,i)=>i%2||m.visible)); // mesh, index, mesh, index
  }
  for(const m of new Set(grove.flatMap(o=>o.tree.drawn.filter((m,i)=>i%2===0)))){
    const g=m.geometry;
    for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite));
    assert.ok(g.index.array.every(i=>i<g.attributes.position.count));
  }
});
test('Tyre contact shadows stay on the road across a slope, even with suspension roll',()=>{
  const ground=roadHeight();
  for(const [id,{group}] of fleet){
    const body=group.clone(false);
    const plane=group.children.find(o=>o.userData.contactShadow).clone();
    plane.geometry=plane.geometry.clone();body.add(plane);
    const moveShadow=terrainShadow(body,ground);
    for(const [x,z,dir] of [[-280,77.5,-1.225],[-292,83,.92],[-311,74,2.4]]){
      body.position.set(x,H(x,z)+.043,z);
      body.rotation.set(.028,-dir,.025,'YXZ');
      moveShadow();body.updateMatrixWorld(true);
      const p=plane.geometry.attributes.position,version=p.version;
      assert.ok(p.count>4);
      for(let j=0;j<p.count;j++){
        const q=body.position.clone().fromBufferAttribute(p,j).applyMatrix4(plane.matrixWorld);
        const gap=q.y-ground(q.x,q.z);
        assert.ok(gap>.004&&gap<.037,id+' gap '+gap);
      }
      moveShadow();assert.equal(p.version,version);
    }
    plane.geometry.dispose();
  }
});
test('All 13 ATD stop posts stand clear of the road, with both directions at paired stops',()=>{
  const poles=obstacles.filter(o=>o.stopCode);
  assert.equal(poles.length,13);
  assert.deepEqual(poles.map(o=>o.stopCode).sort(),Object.keys(stopNames).map(Number).sort());
  const pairs=[[15753,15754],[13041,13040],[13222,13223],[15847,15848],[11301,1166]];
  const sides=new Map();
  for(const {x,z,stopCode} of poles){
    const q=closest(x,z,true,r=>!!r.name);
    assert.ok(q.d>=q.s.r.w/2+.1,stopCode+' on the road');
    assert.ok(!town.buildings.some(b=>inside(x,z,b.p)),stopCode+' inside a building');
    assert.ok(!trunks.some(t=>Math.hypot(x-t.x,z-t.z)<t.radius+.14),stopCode+' inside a tree');
    const sign=Math.sign(q.s.dx*(z-q.z)-q.s.dz*(x-q.x));
    sides.set(stopCode,sign*Math.sign(Math.abs(q.s.dx)>Math.abs(q.s.dz)?q.s.dx:q.s.dz));
  }
  for(const [a,b] of pairs){
    assert.equal(stopNames[a],stopNames[b]);
    assert.equal(sides.get(a),-sides.get(b),a+' and '+b+' must be on opposite sides');
  }
});
test('Every registered street has a survey, and each finish belongs to one footprint',t=>{
  assert.deepEqual(surveys.map(s=>s.street).sort(),Object.keys(streetLengths).sort());
  const ids=new Map(town.buildings.map(b=>[b.i,b])),seen=new Set(),panos=new Set();
  for(const s of surveys){
    assert.equal(streetStyle(s.street),s);
    assert.ok(s.note.trim()&&s.views.length,s.street);
    for(const [lat,lon,head,pano] of s.views){
      assert.ok(lat>56.42&&lat<56.47&&lon>21.55&&lon<21.64,s.street);
      assert.ok(head>=0&&head<360,s.street);
      assert.match(pano,/^[a-zA-Z0-9_-]{22}$/);
      panos.add(pano);
    }
    for(const [key,details] of Object.entries(s.houses||{})){
      assert.ok(ids.has(+key)&&!seen.has(key),s.street+' '+key);
      assert.equal(houseStyle(ids.get(+key)),details);
      seen.add(key);
    }
  }
  t.diagnostic(surveys.length+' streets, '+panos.size+' panoramas, '+seen.size+' buildings');
});
test('Street View links and safe road starts for each comparison',()=>{
  assert.equal(views.length,69);
  const gate=views.findIndex(([name])=>name.includes('Zviedru vārti'));
  assert.ok(gate>=0);
  const query=new URL(comparisonLink(gate)).searchParams;
  assert.equal(query.get('viewpoint'),'56.4386252,21.5835888');
  assert.equal(query.get('heading'),'259');
  assert.equal(query.get('pitch'),'3');
  const [eyeX,eyeZ]=comparisonCamera(gate);
  assert.ok(closest(eyeX,eyeZ).d<.01);
  assert.ok(views[gate][4].includes('!1s'+query.get('pano')+'!'));
  assert.equal(new URL(mapsLink(5502.47,662.51,310)).searchParams.get('viewpoint'),'56.4168409,21.8554211');
  assert.throws(()=>mapsLink(0,NaN,0),RangeError);
  for(const [i,[name,x,z,head,embed]] of views.entries()){
    const camera=comparisonCamera(i);
    assert.ok(camera.every(Number.isFinite)&&camera[4]>0);
    assert.ok(Math.hypot(camera[0]-x,camera[1]-z)<2);
    assert.ok(embed.startsWith('https://www.google.com/maps/embed?pb='));
    if(i>=8){
      const link=new URL(comparisonLink(i)).searchParams;
      assert.ok(embed.includes('!1s'+link.get('pano')+'!'));
      assert.equal(+link.get('heading'),head);
      assert.ok(Math.abs(+link.get('pitch')*Math.PI/180-camera[3])<.001);
    }
    const url=new URL(mapsLink(x,z,head));
    const [lat,lon]=url.searchParams.get('viewpoint').split(',').map(Number);
    assert.ok(lat>56.427&&lat<56.46&&lon>21.56&&lon<21.62);
    assert.equal(+url.searchParams.get('heading'),head);
    assert.equal(url.searchParams.get('map_action'),'pano');
    for(const angle of [head,head+180]){
      spawn(...viewpoint(i,angle));assertClear();
      assert.equal(surface().r?.name,name.split(' · ')[0],name);
      advance({forward:true},60);assertClear();
    }
  }
});

const dt=1/60;
const idle={forward:false,back:false,hand:false,left:false,right:false};
test('Level ground speed and grass braking',t=>{
  // Hold position on a flat patch so the measured force excludes grade,
  // steering, collisions and transitions to another surface.
  const save={...car},pad={x:-88,z:-498,dir:0,steer:0,slip:0};
  try{
    Object.assign(car,pad);
    assert.equal(surface().type,2);
    assert.equal(H(-88,-499),H(-88,-497));
    for(const [type,low,high] of [[0,225,247],[1,213,235],[2,127,147]]){
      car.speed=0;
      for(let i=0;i<2400;i++){
        Object.assign(car,pad);
        assert.equal(drive(dt,{...idle,forward:true},type),0);
        if(i===119&&type===2){
          assert.ok(car.spin>5,'driven wheels spin on the grass');
          assert.ok(car.engine.rpm>specs.golf.engine.limiter.cut*.9,'near the limiter');
        }
        if(i===299&&type===2)assert.ok(car.speed*3.6>28);
      }
      t.diagnostic(['asphalt','gravel','grass'][type]+' '+(car.speed*3.6).toFixed(1)+' km/h');
      assert.ok(car.speed*3.6>low&&car.speed*3.6<high);const top=car.speed;
      for(let i=0;i<100;i++){
        Object.assign(car,pad);drive(dt,{...idle,hand:true},type);
      }
      assert.ok(car.speed<top-3,'the handbrake slows it down');
    }
  }finally{Object.assign(car,save)}
});
const track=places[6];

test('Speed blur starts above 70 km/h, grows continuously and caps at 230',()=>{
  const view=speedEnvelope();
  function at(kmh,cockpit=false){
    view.reset(kmh/3.6);
    view.update(0,kmh/3.6,cockpit);
    return view.blur;
  }
  for(const speed of [0,45,70])assert.equal(at(speed),0);
  let last=0;
  for(let speed=71;speed<=230;speed++){
    const level=at(speed);
    assert.ok(level>last&&level-last<.02,speed+' km/h');
    last=level;
  }
  assert.ok(at(90)<.06&&at(130)>.25&&at(130)<.4&&at(180)>.7);
  assert.equal(at(230),1);assert.equal(at(300),1);
  assert.ok(view.fov>0&&view.fov<=10);
  at(220,true);assert.ok(view.fov>0&&view.fov<=5);
  at(0);assert.equal(view.fov,0);
});
test('Blur and FOV ease in and out consistently at different frame rates',()=>{
  function sample(fps){
    const view=speedEnvelope(),values=[];
    for(const kmh of [200,130]){
      for(let i=0;i<fps/5;i++)view.update(1/fps,kmh/3.6,false);
      values.push(view.blur,view.fov);
    }
    view.update(1/fps,70/3.6,false);
    assert.equal(view.blur,0);
    return values;
  }
  const baseline=sample(60),[up,wide,down,narrow]=baseline;
  assert.ok(up>down&&down>.1&&up<.9);
  assert.ok(wide>narrow&&narrow>0&&wide<9);
  for(const rate of [15,30,120])sample(rate).forEach((v,i)=>assert.ok(Math.abs(v-baseline[i])<1e-10));
});
test('Pulling away with the throttle widens the view a little, and the air behind the car shows only at speed',()=>{
  const after=(kmh,pull,gas,cockpit=false,fps=60)=>{const v=speedEnvelope();for(let i=0;i<fps*2;i++)v.update(1/fps,kmh/3.6,cockpit,pull,gas);return v};
  const calm=after(100,0,0),weak=after(100,1.5,1),strong=after(100,5,1);
  assert.equal(calm.push,0);
  assert.ok(weak.push>.25&&strong.push>weak.push+.3&&strong.push<=1);
  assert.ok(strong.fov-calm.fov>.8&&strong.fov-calm.fov<=1.5);
  const seat=after(100,5,1,true).fov-after(100,0,0,true).fov;assert.ok(seat>1&&seat<=2.5);
  assert.equal(after(0,0,1).push,0,'burning rubber on the spot');assert.equal(after(-30,5,1).push,0,'backwards');
  assert.equal(after(75,5,1).lines,0);assert.ok(after(110,3,1).lines>0&&after(170,3,1).lines>after(110,3,1).lines);
  assert.ok(after(170,0,0).lines>.4&&after(170,5,1).lines>after(170,0,0).lines&&after(170,5,1).lines<=1);
  for(const fps of [15,30,144])assert.ok(Math.abs(after(100,5,1,false,fps).fov-strong.fov)<1e-6);
  const rush=kmh=>{const v=speedEnvelope();v.reset(kmh/3.6);v.update(.1,kmh/3.6,false);return v.flow};
  assert.ok(rush(240)>2.3*rush(120)&&rush(120)>rush(80),'the air gets faster and faster');
});
test('The car runs away from the camera when it pulls, softly, and the camera comes back without a swing',()=>{
  const run=(fps,pull,gas=1,kmh=60)=>{const v=speedEnvelope(),seen=[];for(let i=1;i<=fps*4;i++){v.update(1/fps,kmh/3.6,false,i<=fps*2?pull:0,i<=fps*2?gas:0);seen.push(v.trail)}return seen};
  const strong=run(60,8),weak=run(60,2);
  assert.ok(strong[5]<.02,'a soft start');assert.ok(strong[47]>.1&&strong[119]>.17&&strong[119]<=.2);
  assert.ok(weak[119]>.07&&weak[119]<strong[119]);
  assert.ok(Math.min(...strong)>=0&&strong.at(-1)<.01);
  assert.ok(run(60,8,0).every(v=>v===0),'rolling downhill');assert.ok(run(60,8,1,-20).every(v=>v===0),'backwards');
  for(const fps of [15,30,144])assert.ok(Math.abs(run(fps,8)[fps*2-1]-strong[119])<1e-9);
});
test('The streak origin follows the projected road direction, independent of camera position',()=>{
  const camera=new PerspectiveCamera(60,16/9,.05,705);
  const focus=(x=0,z=-1)=>vanishingPoint(new Vector2(),new Vector4(x,0,z,0),camera);
  assert.deepEqual(focus().toArray(),[.5,.5]);
  camera.rotation.x=-.17;camera.updateMatrixWorld();
  const road=focus();
  assert.ok(road.y>.5&&focus(.3).x>.5&&focus(-.3).x<.5);
  camera.position.set(105,20,-90);camera.updateMatrixWorld();
  assert.deepEqual(focus(),road);
  assert.ok(focus(1,0).x<1&&focus(-1,1).x>0);
});

test('Every car in the garage is a finite, light enough model that turns its wheels',t=>{
  assert.equal(winter,false);
  assert.deepEqual(garage.map(g=>g.id),['bmw','golf','zigulis','twingo','golf3','golf3t','bora','s4','audi80','passat','b6','a4','tt','superb','e36ti','e36','e39','e90','m4','m5e60','g63','xc60','e91','e91d','e46t','cls500','gc8','gsx','c5','civic','t5']);
  for(const [id,model] of fleet){
    let triangles=0,meshes=0;
    model.group.updateMatrixWorld(true);
    model.group.traverse(o=>{
      if(!o.geometry)return;
      const p=o.geometry.attributes.position;
      assert.ok(p.array.every(Number.isFinite),id);
      triangles+=(o.geometry.index?.count??p.count)/3;meshes++;
    });
    t.diagnostic(id+' '+Math.round(triangles)+' triangles, '+meshes+' meshes');
    // The supplied bodies and the working dashboard are never drawn together.
    const approved={xc60:132726,cls500:88699,t5:123285}[id];
    if(approved){
      let exterior=0;
      model.group.traverseVisible(o=>{if(o.geometry)exterior+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3});
      assert.equal(exterior,approved+2,id+' body and shadow');
      assert.ok(triangles-exterior<50000,id+' dashboard');
    }else if(id==='e46t'||id==='e91d'||id==='bora'||id==='s4'||id==='audi80'||id==='passat'||id==='b6'||id==='a4'||id==='tt'||id==='superb'||id==='e36ti'||id==='e36'||id==='e39'||id==='e90'||id==='m4'||id==='m5e60'||id==='g63'||id==='zigulis'||id==='twingo'||id==='golf3'||id==='golf3t'||id==='c5'){
      // The saloon's model with a longer tail, and the detailed Bora: judged by what is drawn at once, as above.
      let exterior=0;model.group.traverseVisible(o=>{const g=o.geometry;if(g)exterior+=(g.index?.count??g.attributes.position.count)/3});
      assert.ok(exterior>3000&&exterior<140000&&triangles-exterior<50000,id+' '+exterior);
    }else assert.ok(triangles>3000&&triangles<140000,id);
    for(const cockpit of [false,true])model.update(.02,12,.3,true,cockpit,3,1);
    assert.ok(model.track>.6&&model.axles[0]<-1&&model.axles[1]>1&&model.rearView>1);
  }
});
test('Every kit of the paint shop fits its car, near and far, and an unknown one changes nothing',()=>{
  globalThis.document={createElement:()=>({getContext:()=>context})};
  try{
    const count=car=>{let n=0;car.group.traverse(o=>{const g=o.geometry;if(g&&o.isMesh)n+=(g.index?g.index.count:g.attributes.position.count)/3});return n};
    const span=(car,kit)=>{
      const lo=[9,9,9],hi=[-9,-9,-9],p=new Vector3();car.group.updateMatrixWorld(true);
      car.chassis.traverse(o=>{if(!o.isMesh||kit&&!o.name.startsWith('kit '))return;const a=o.geometry.attributes.position;for(let i=0;i<a.count;i++){p.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).toArray().forEach((v,k)=>{if(kit)assert.ok(Number.isFinite(v),o.name);lo[k]=Math.min(lo[k],v);hi[k]=Math.max(hi[k],v)})}});
      return {lo,hi};
    };
    for(const [kind,list] of Object.entries(kits)){
      assert.ok(garage.some(g=>g.id===kind),kind);assert.equal(new Set(list.map(k=>k.id)).size,list.length);
      const far=remote.find(([k])=>k===kind)[1],was=span(far);
      for(const {id,name,price,text} of list){
        assert.match(id,/^[a-z]{1,12}$/);assert.ok(name&&text&&price>=500&&price<4000,kind+' '+id);
        for(const options of [{kit:id},{kit:id,remote:true}]){
          const car=makeCar(kind,options),{lo,hi}=span(car,true),what=kind+' '+id+(options.remote?' far':'');
          assert.ok(hi[0]<1.12&&Math.abs(lo[0]+hi[0])<.12,what+' width '+[lo[0],hi[0]]);
          assert.ok(lo[1]>.08&&hi[1]<was.hi[1]+.1,what+' height '+[lo[1],hi[1],was.hi[1]]);
          assert.ok(lo[2]>was.lo[2]-.1&&hi[2]<was.hi[2]+.13,what+' length '+[lo[2],hi[2],was.lo[2],was.hi[2]]);
          for(const p of car.pipes||[])assert.ok(p.every(Number.isFinite)&&Math.abs(p[0])<.95&&p[1]>.1&&p[1]<.5&&p[2]>1.6,what+' pipe '+p);
          if(options.remote)assert.ok(count(car)-count(far)<6000,what+' adds '+(count(car)-count(far)));
          car.update(.02,10,.1,true,false,0,1);car.dispose();
        }
      }
    }
    assert.equal(makeCar('golf',{remote:true,kit:'constructor'}).group.getObjectByName('Kit constructor'),undefined);assert.deepEqual(kitsOf('g63'),[]);assert.equal(kitOf('golf','m'),undefined);
  }finally{delete globalThis.document}
});
test('Approved bodies keep their axles, driven wheels, lights, cabin and cargo on both graphics levels',()=>{
  globalThis.document={createElement:()=>({getContext:()=>context})};
  try{
    for(const [id,lite] of [['xc60',46468],['cls500',37463],['t5',53952]]){
      const phone=makeCar(id,{phone:true}),spec=specs[id];
      for(const model of [fleet.find(([k])=>k===id)[1],phone,remote.find(([k])=>k===id)[1]]){
        const {group,chassis,axles,track}=model,get=name=>group.getObjectByName(name);
        assert.ok(Math.abs(axles[1]-axles[0]-spec.mass.length)<1e-6);
        assert.equal(track*2,spec.mass.track);
        const [front,rear]=['Wheel_FL','Wheel_RL'].map(get);
        assert.deepEqual(front.parent.position.toArray(),[-track,spec.wheel.radius,axles[0]]);
        assert.deepEqual(rear.parent.position.toArray(),[-track,spec.wheel.radius,axles[1]]);
        model.update(0,0,0,false,false,0,.1);
        const lamp=get('lamp').material,tail=get('tail').material,reverse=get('facet').material;
        assert.equal(lamp.emissiveIntensity+tail.emissiveIntensity+reverse.emissiveIntensity,0);
        if(model===phone){
          let n=0;group.traverseVisible(o=>{if(o.geometry)n+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3});
          assert.equal(n,lite+2);
        }
        const x=front.rotation.x,z=rear.rotation.x;
        model.update(.01,10,.23,true,false,4,1.7);
        assert.equal(front.parent.rotation.y,-.23);assert.equal(rear.parent.rotation.y,0);
        assert.ok(Math.abs((x-front.rotation.x)*spec.wheel.radius-(spec.drive==='front'?.14:.10))<1e-6);
        assert.ok(Math.abs((z-rear.rotation.x)*spec.wheel.radius-(spec.drive==='front'?.10:.14))<1e-6);
        assert.ok(lamp.emissiveIntensity>1&&tail.emissiveIntensity>1&&!reverse.emissiveIntensity);
        model.update(0,-2,0,false,false);
        assert.ok(reverse.emissiveIntensity>1&&!lamp.emissiveIntensity&&!tail.emissiveIntensity);
        if(id==='t5'){
          assert.equal(group.userData.cabExtension,.30);
          assert.deepEqual(axles,[-1.725,1.975]);
          assert.ok(chassis.getObjectByName('Cargo'));
          assert.match(group.userData.cabSource,/Merc_TV/);
          assert.equal(model.paint.getHexString(),'e8e9e9');
        }
        if(model.connectMirrors){
          model.update(0,0,0,false,true);
          assert.ok(!get('Body').parent.visible);
          model.update(0,0,0,false,false);
        }
      }
      phone.dispose();
    }
  }finally{delete globalThis.document}
});
test('Golf panels, lenses and wheelbase survive both levels of detail',()=>{
  const full=fleet.find(([id])=>id==='golf')[1],peer=remote.find(([id])=>id==='golf')[1];
  for(const car of [full,peer]){
    const body=car.group.getObjectByName('body paint'),roof=car.group.getObjectByName('cabin paint');
    assert.equal(body.material.color,car.paint);
    assert.equal(roof.material,body.material);
    assert.deepEqual(car.axles,[-1.2555,1.2555]);
    for(const mesh of [body,roof]){
      const {position,normal,cavity}=mesh.geometry.attributes;
      assert.equal(position.count,cavity.count);
      assert.ok(normal.normalized&&normal.array instanceof Int16Array);
      assert.ok(cavity.normalized&&cavity.array.some(v=>v>100));
      assert.ok(mesh.geometry.index.array.every(i=>i<position.count));
    }
    roof.geometry.computeBoundingBox();
    assert.ok(Math.abs(roof.geometry.boundingBox.max.y-1.444)<.005);
    let tail;
    car.group.traverse(o=>{if(o.material?.name==='tail')tail=o});
    const {position,tailUV}=tail.geometry.attributes;
    assert.equal(position.count,tailUV.count);
    assert.ok(tailUV.array.every(v=>v>=0&&v<=1));
    // Both lamp shells reach the wing seam. Their lower outside corners
    // wrap further around the body than the upper ones.
    for(const sign of [-1,1]){
      const points=Array.from({length:position.count},(_,i)=>i).filter(i=>sign*position.getX(i)>0);
      assert.equal(points.length,position.count/2);
      const edge=points.filter(i=>tailUV.getX(i)===1);
      const bottom=edge.find(i=>tailUV.getY(i)===0),top=edge.find(i=>tailUV.getY(i)===1);
      assert.ok(Math.abs(position.getZ(bottom)-1.592)<.005&&Math.abs(position.getZ(top)-1.695)<.005);
      const inner=points.filter(i=>tailUV.getX(i)===0);
      const sill=inner.find(i=>tailUV.getY(i)===0),shoulder=inner.find(i=>tailUV.getY(i)===1);
      assert.ok(Math.abs(sign*position.getX(sill)-.505)<.005);
      assert.ok(Math.abs(sign*position.getX(shoulder)-.545)<.005);
      assert.ok(Math.abs(sign*position.getX(bottom)-.802)<.005);
      assert.ok(Math.abs(sign*position.getX(top)-.746)<.005);
      const y=points.map(i=>position.getY(i));
      assert.ok(Math.abs(Math.max(...y)-Math.min(...y)-.217)<.002);
    }
    car.update(0,0,0,false,true);
    assert.ok(!roof.parent.visible&&body.parent.visible);
    car.update(0,0,0,false,false);
    assert.ok(roof.parent.visible);
  }
  assert.notEqual(full.paint,peer.paint);
  assert.notEqual(full.paint.getHex(),dressed[1].paint.getHex());
  assert.equal(dressed[1].paint.getHex(),0x101113);
});
test('Bora is a lowered saloon of the factory size with its own rims, lamps and a plate in the boot lid',()=>{
  for(const [car,remoteCar] of [[fleet.find(([id])=>id==='bora')[1],false],[remote.find(([id])=>id==='bora')[1],true]]){
    const lo=[9,9,9],hi=[-9,-9,-9],lamps=new Map();let rims=0;
    for(const name of ['body paint','cabin paint']){
      const g=car.group.getObjectByName(name).geometry;g.computeBoundingBox();
      for(const [k,a] of ['x','y','z'].entries()){if(name==='body paint'||k===1){lo[k]=Math.min(lo[k],g.boundingBox.min[a]);hi[k]=Math.max(hi[k],g.boundingBox.max[a])}}
      assert.equal(car.group.getObjectByName(name).material.color,car.paint);
    }
    assert.ok(Math.abs(hi[2]-lo[2]-4.376)<.02&&Math.abs(hi[0]-lo[0]-1.735)<.02,'length and width');
    assert.ok(hi[1]>1.35&&hi[1]<1.41&&lo[1]>.07,'lowered, clear of the road');
    assert.ok(Math.abs(car.axles[1]-car.axles[0]-specs.bora.mass.length)<1e-6);
    car.group.traverse(o=>{if(o.name==='Bora rim')rims++;if(['tail','stop','reverse','headlight'].includes(o.material?.name))lamps.set(o.material.name,o.material)});
    assert.equal(rims,4);assert.equal(lamps.size,4);assert.equal(!!car.dash,false);assert.equal(!!car.street,!remoteCar);
    const shader={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'void main() {\n#include <opaque_fragment>\n}'};
    lamps.get('tail').onBeforeCompile(shader);const v=shader.uniforms.boraLights.value;
    car.update(.01,-1,.2,true,false,0,1);assert.deepEqual(v.toArray(),[1.15,1,1]);
    car.update(.01,0,0,false);assert.deepEqual(v.toArray(),[.22,.1,0]);
  }
});
test('Both Golf 3 have the factory size, lamps that answer the pedals and a cockpit of their own only for the driver',()=>{
  assert.deepEqual({...specs.golf3t,id:'golf3'},specs.golf3);
  for(const kind of ['golf3','golf3t'])for(const [cars,remoteCar] of [[fleet,false],[remote,true]]){
    const car=cars.find(([id])=>id===kind)[1],hull=car.group.getObjectByName('body paint').geometry;hull.computeBoundingBox();
    const {min,max}=hull.boundingBox,roof=car.group.getObjectByName('cabin paint').geometry;roof.computeBoundingBox();
    assert.ok(Math.abs(max.z-min.z-4.02)<.025&&Math.abs(max.x-min.x-1.695)<.02,`${kind} length ${max.z-min.z} and width ${max.x-min.x}`);
    assert.ok(Math.abs(roof.boundingBox.max.y-1.425)<.01,'height '+roof.boundingBox.max.y);
    assert.ok(Math.abs(car.axles[1]-car.axles[0]-specs[kind].mass.length)<1e-6&&Math.abs(car.track*2-specs[kind].mass.track)<1e-6);
    assert.equal(!!car.connectMirrors,!remoteCar);
    assert.equal(car.group.getObjectByName('cabin fittings').material.color===car.paint,kind==='golf3t','only the one with grey arches has painted mirrors');
    for(const part of ['body tail','body headlight']){
      const shader={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'void main() {\n#include <opaque_fragment>\n}'};
      car.group.getObjectByName(part).material.onBeforeCompile(shader);const v=shader.uniforms.boraLights.value;
      car.update(.01,-1,.2,true,false,0,1);assert.deepEqual(v.toArray(),[1.15,1,1]);
      car.update(.01,0,0,false);assert.deepEqual(v.toArray(),[.22,.1,0]);
    }
  }
});
test('BMW E91 keeps its overhangs, roof and mirrors and separates the reverse lights from the brakes',()=>{
  for(const cars of [fleet,remote]){
    const model=cars.find(([id])=>id==='e91')[1];
    model.update(0,0,0,false);
    const part=name=>model.chassis.getObjectByName(name);
    for(const name of ['body paint','cabin paint','cabin fittings','body handle']){
      const mesh=part(name);
      assert.equal(mesh.material.color,model.paint,name+' takes the garage paint');
      assert.equal(mesh.geometry.attributes.cavity.count,mesh.geometry.attributes.position.count);
    }
    assert.ok(part('cabin glass').material.userData.glass,'side windows can break');
    assert.equal(part('body tail').material,part('cabin tail').material,'brake strip follows the tail lamps');
    assert.equal(part('body reflector').material.name,'E91 projectors');
    let front=0,rear=0,roof=0,half=0,mirrors=0,lamp;
    model.chassis.traverseVisible(o=>{
      if(!o.geometry)return;
      if(o.material.name==='E91 optics')lamp=o.material;
      if(!o.userData.hull&&o.material.userData.body!=='paint')return;
      o.geometry.computeBoundingBox();
      const {min,max}=o.geometry.boundingBox;
      mirrors=Math.max(mirrors,-min.x,max.x);
      if(!o.userData.hull)return;
      front=Math.min(front,min.z);rear=Math.max(rear,max.z);
      half=Math.max(half,-min.x,max.x);roof=Math.max(roof,max.y);
    });
    assert.ok(Math.abs(model.axles[0]-front-.757)<.01&&Math.abs(rear-model.axles[1]-1.010)<.01);
    assert.ok(Math.abs(roof-1.418)<.01&&Math.abs(2*half-1.817)<.01&&Math.abs(2*mirrors-1.989)<.01);
    const shader={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'void main() {\n#include <opaque_fragment>\n}'};
    lamp.onBeforeCompile(shader);
    const lights=shader.uniforms.touringLights.value;
    model.update(.01,-1,0,false,false,0,1);assert.deepEqual(lights.toArray(),[.22,1,1]);
    model.update(.01,0,0,true);assert.deepEqual(lights.toArray(),[1.15,.1,0]);
    model.update(.01,0,0,false);assert.deepEqual(lights.toArray(),[.22,.1,0]);
  }
});
test('BMW 540i E39 has the factory size, lamps that work and wheels that turn while the calipers only steer',()=>{
  for(const [car,remoteCar] of [[fleet.find(([id])=>id==='e39')[1],false],[remote.find(([id])=>id==='e39')[1],true]]){
    const lo=[9,9,9],hi=[-9,-9,-9],lamps=new Map(),rims=[];
    for(const name of ['body paint','cabin paint']){
      const g=car.group.getObjectByName(name).geometry;g.computeBoundingBox();
      for(const [k,a] of ['x','y','z'].entries()){lo[k]=Math.min(lo[k],g.boundingBox.min[a]);hi[k]=Math.max(hi[k],g.boundingBox.max[a])}
      assert.equal(car.group.getObjectByName(name).material.color,car.paint);
    }
    // The mirrors are painted as well, so the width is theirs.
    assert.ok(Math.abs(hi[2]-lo[2]-4.775)<.03&&Math.abs(hi[1]-1.42)<.02&&lo[1]>.1,'length and height');
    assert.ok(Math.abs(car.axles[1]-car.axles[0]-specs.e39.mass.length)<1e-6);
    car.group.traverse(o=>{if(o.name==='E39 wheel')rims.push(o);if(['tail','stop','lens','headlight'].includes(o.material?.name))lamps.set(o.material.name,o.material)});
    assert.equal(rims.length,4);assert.equal(lamps.size,4);assert.equal(!!car.street,!remoteCar);
    const shader={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'void main() {\n#include <opaque_fragment>\n}'};
    lamps.get('tail').onBeforeCompile(shader);const v=shader.uniforms.boraLights.value;
    car.update(.02,-1,.2,true,false,0,1);assert.deepEqual(v.toArray(),[1.15,1,1]);
    for(const rim of rims){
      const knuckle=rim.parent.parent.parent,brake=knuckle.getObjectByName('E39 caliper');
      assert.ok(Math.abs(rim.parent.parent.rotation.x)>.01&&Math.abs(knuckle.position.y-specs.e39.wheel.radius)<1e-9);
      assert.equal(brake.parent.parent,knuckle);assert.equal(knuckle.rotation.y,knuckle.position.z<0?-.2:0);
    }
    car.update(.02,1,0,false);assert.deepEqual(v.toArray(),[.22,.1,0]);
  }
});
test('Audi TT is a coupe of the factory size with its own rims, two headlamps a side and round vents inside',()=>{
  for(const [car,far] of [[fleet.find(([id])=>id==='tt')[1],false],[remote.find(([id])=>id==='tt')[1],true]]){
    const lo=[9,9,9],hi=[-9,-9,-9],lamps=new Set();let rims=0;
    for(const name of ['body paint','cabin paint']){
      const mesh=car.group.getObjectByName(name),g=mesh.geometry;g.computeBoundingBox();
      for(const [k,a] of ['x','y','z'].entries())if(name==='body paint'||k===1){lo[k]=Math.min(lo[k],g.boundingBox.min[a]);hi[k]=Math.max(hi[k],g.boundingBox.max[a])}
      assert.equal(mesh.material.color,car.paint);
    }
    assert.ok(Math.abs(hi[2]-lo[2]-4.041)<.03&&Math.abs(hi[0]-lo[0]-1.764)<.02,'length and width '+[hi[2]-lo[2],hi[0]-lo[0]]);
    assert.ok(Math.abs(hi[1]-1.355)<.02&&lo[1]>.07,'height '+hi[1]);
    assert.ok(Math.abs(car.axles[1]-car.axles[0]-specs.tt.mass.length)<1e-6);
    car.group.traverse(o=>{if(o.name==='TT rim')rims++;if(['tail','headlight'].includes(o.material?.name))lamps.add(o.material.name)});
    assert.equal(rims,4);assert.equal(lamps.size,2);assert.equal(!!car.street,!far);
  }
});
test('E90 has the factory size, a steering wheel on the left and lamps that follow the driver',()=>{
  for(const [car,remoteCar] of [[fleet.find(([id])=>id==='e90')[1],false],[remote.find(([id])=>id==='e90')[1],true]]){
    const lo=[9,9,9],hi=[-9,-9,-9],lamps=new Map();let rims=0;
    for(const name of ['body paint','cabin paint']){
      const g=car.group.getObjectByName(name).geometry;g.computeBoundingBox();
      for(const [k,a] of ['x','y','z'].entries()){if(name==='body paint'||k===1){lo[k]=Math.min(lo[k],g.boundingBox.min[a]);hi[k]=Math.max(hi[k],g.boundingBox.max[a])}}
      assert.equal(car.group.getObjectByName(name).material.color,car.paint);
    }
    assert.ok(Math.abs(hi[2]-lo[2]-4.52)<.02&&Math.abs(hi[0]-lo[0]-1.817)<.03,'length and width '+[hi[2]-lo[2],hi[0]-lo[0]]);
    assert.ok(Math.abs(hi[1]-1.421)<.01&&lo[1]>.1,'height');
    assert.ok(Math.abs(car.axles[1]-car.axles[0]-specs.e90.mass.length)<1e-6);
    car.group.traverse(o=>{if(o.name==='E90 rim')rims++;if(/^e90-(tail|strip|reverse|headlight)$/.test(o.material?.name))lamps.set(o.material.name,o.material)});
    assert.equal(rims,4);assert.equal(lamps.size,4);assert.equal(!!car.street,!remoteCar);
    const wheel=car.group.getObjectByName('E90 wheel');assert.equal(!!wheel,!remoteCar);if(wheel)assert.ok(wheel.position.x<-.3);
    const shader={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'void main() {\n#include <opaque_fragment>\n}'};
    lamps.get('e90-tail').onBeforeCompile(shader);const v=shader.uniforms.boraLights.value;
    car.update(.01,-1,.2,true,false,0,1);assert.deepEqual(v.toArray(),[1.15,1,1]);
    car.update(.01,0,0,false);assert.deepEqual(v.toArray(),[.22,.1,0]);
  }
});
test('M5 E60 has the factory size, a steering wheel on the left and lamps that follow the driver',()=>{
  for(const [car,remoteCar] of [[fleet.find(([id])=>id==='m5e60')[1],false],[remote.find(([id])=>id==='m5e60')[1],true]]){
    const lo=[9,9,9],hi=[-9,-9,-9],lamps=new Map();let rims=0;
    for(const name of ['body paint','cabin paint']){
      const g=car.group.getObjectByName(name).geometry;g.computeBoundingBox();
      for(const [k,a] of ['x','y','z'].entries()){if(name==='body paint'||k===1){lo[k]=Math.min(lo[k],g.boundingBox.min[a]);hi[k]=Math.max(hi[k],g.boundingBox.max[a])}}
      assert.equal(car.group.getObjectByName(name).material.color,car.paint);
    }
    assert.ok(Math.abs(hi[2]-lo[2]-4.84)<.03&&Math.abs(hi[0]-lo[0]-1.846)<.03,'length and width '+[hi[2]-lo[2],hi[0]-lo[0]]);
    assert.ok(Math.abs(hi[1]-1.46)<.02&&lo[1]>.1,'height');
    assert.ok(Math.abs(car.axles[1]-car.axles[0]-specs.m5e60.mass.length)<1e-6);
    car.group.traverse(o=>{if(o.name==='M5 wheel'&&o.isMesh)rims++;if(/^m5-(tail|strip|reverse|reflector|ring)$/.test(o.material?.name))lamps.set(o.material.name,o.material)});
    assert.equal(rims,4);assert.equal(lamps.size,5);assert.equal(!!car.street,!remoteCar);
    const wheel=car.group.getObjectByName('M5 E60 wheel');assert.equal(!!wheel,!remoteCar);if(wheel)assert.ok(wheel.parent.position.x<-.3);
    const shader={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'void main() {\n#include <opaque_fragment>\n}'};
    lamps.get('m5-tail').onBeforeCompile(shader);const v=shader.uniforms.boraLights.value;
    car.update(.01,-1,.2,true,false,0,1);assert.deepEqual(v.toArray(),[1.15,1,1]);
    car.update(.01,0,0,false);assert.deepEqual(v.toArray(),[.22,.1,0]);
  }
});
test('M4 has the factory size, a steering wheel on the left and lamps that follow the driver',()=>{
  for(const [car,remoteCar] of [[fleet.find(([id])=>id==='m4')[1],false],[remote.find(([id])=>id==='m4')[1],true]]){
    const lo=[9,9,9],hi=[-9,-9,-9],lamps=new Map();let rims=0;
    for(const name of ['body paint','cabin paint']){
      const g=car.group.getObjectByName(name).geometry;g.computeBoundingBox();
      for(const [k,a] of ['x','y','z'].entries()){if(name==='body paint'||k===1){lo[k]=Math.min(lo[k],g.boundingBox.min[a]);hi[k]=Math.max(hi[k],g.boundingBox.max[a])}}
      assert.equal(car.group.getObjectByName(name).material.color,car.paint);
    }
    assert.ok(Math.abs(hi[2]-lo[2]-4.70)<.02&&Math.abs(hi[0]-lo[0]-1.875)<.03,'length and width '+[hi[2]-lo[2],hi[0]-lo[0]]);
    assert.ok(Math.abs(hi[1]-1.382)<.02&&lo[1]>.1,'height');
    assert.ok(Math.abs(car.axles[1]-car.axles[0]-specs.m4.mass.length)<1e-6);
    car.group.traverse(o=>{if(o.name==='M4 rim')rims++;if(/^m4-(tail|strip|reverse|headlight|carbon)$/.test(o.material?.name))lamps.set(o.material.name,o.material)});
    assert.equal(rims,4);assert.equal(lamps.size,5);assert.equal(!!car.street,!remoteCar);
    const wheel=car.group.getObjectByName('M4 wheel');assert.equal(!!wheel,!remoteCar);if(wheel)assert.ok(wheel.position.x<-.3);
    const shader={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'void main() {\n#include <opaque_fragment>\n}'};
    lamps.get('m4-tail').onBeforeCompile(shader);const v=shader.uniforms.boraLights.value;
    car.update(.01,-1,.2,true,false,0,1);assert.deepEqual(v.toArray(),[1.15,1,1]);
    car.update(.01,0,0,false);assert.deepEqual(v.toArray(),[.22,.1,0]);
  }
});
test('E36 has the factory size, a steering wheel on the left and lamps that follow the driver',()=>{
  for(const [kind,length,height] of [['e36',4.43,1.374],['e36ti',4.20,1.393]])for(const [cars,remoteCar] of [[fleet,false],[remote,true]]){
    const car=cars.find(([id])=>id===kind)[1];
    const lo=[9,9,9],hi=[-9,-9,-9],lamps=new Map();let rims=0;
    for(const name of ['body paint','cabin paint']){
      const g=car.group.getObjectByName(name).geometry;g.computeBoundingBox();
      for(const [k,a] of ['x','y','z'].entries()){if(name==='body paint'||k===1){lo[k]=Math.min(lo[k],g.boundingBox.min[a]);hi[k]=Math.max(hi[k],g.boundingBox.max[a])}}
      assert.equal(car.group.getObjectByName(name).material.color,car.paint);
    }
    assert.ok(Math.abs(hi[2]-lo[2]-length)<.02&&Math.abs(hi[0]-lo[0]-1.698)<.03,'length and width '+[hi[2]-lo[2],hi[0]-lo[0]]);
    assert.ok(Math.abs(hi[1]-height)<.02&&lo[1]>.1,'height');
    assert.ok(Math.abs(car.axles[1]-car.axles[0]-specs[kind].mass.length)<1e-6);
    car.group.traverse(o=>{if(o.name==='E36 rim')rims++;if(/^e36-(tail|turn|reverse|lens|reflector)$/.test(o.material?.name))lamps.set(o.material.name,o.material)});
    assert.equal(rims,4);assert.equal(lamps.size,5);assert.equal(!!car.street,!remoteCar);
    const wheel=car.group.getObjectByName('E36 M');assert.equal(!!wheel,!remoteCar);if(wheel)assert.ok(wheel.parent.position.x<-.3);
    const shader={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'void main() {\n#include <opaque_fragment>\n}'};
    lamps.get('e36-tail').onBeforeCompile(shader);const v=shader.uniforms.boraLights.value;
    car.update(.01,-1,.2,true,false,0,1);assert.deepEqual(v.toArray(),[1.15,1,1]);
    car.update(.01,0,0,false);assert.deepEqual(v.toArray(),[.22,.1,0]);
  }
});
test('G63 has the factory size, a steering wheel on the left and lamps that follow the driver',()=>{
  for(const [car,remoteCar] of [[fleet.find(([id])=>id==='g63')[1],false],[remote.find(([id])=>id==='g63')[1],true]]){
    const lo=[9,9,9],hi=[-9,-9,-9],lamps=new Map();let rims=0;
    for(const name of ['body paint','cabin paint']){
      const g=car.group.getObjectByName(name).geometry;g.computeBoundingBox();
      for(const [k,a] of ['x','y','z'].entries()){if(name==='body paint'||k===1){lo[k]=Math.min(lo[k],g.boundingBox.min[a]);hi[k]=Math.max(hi[k],g.boundingBox.max[a])}}
      assert.equal(car.group.getObjectByName(name).material.color,car.paint);
    }
    assert.ok(Math.abs(hi[2]-lo[2]-4.83)<.05&&Math.abs(hi[0]-lo[0]-2.06)<.05,'length and width '+[hi[2]-lo[2],hi[0]-lo[0]]);
    assert.ok(Math.abs(hi[1]-1.95)<.03&&lo[1]>.2,'height '+[lo[1],hi[1]]);
    assert.ok(Math.abs(car.axles[1]-car.axles[0]-specs.g63.mass.length)<1e-6);
    car.group.traverse(o=>{if(o.name==='G63 rim')rims++;if(/^g63-(tail|strip|reverse|headlight|carbon)$/.test(o.material?.name))lamps.set(o.material.name,o.material)});
    assert.equal(rims,4);assert.equal(lamps.size,5);assert.equal(!!car.street,!remoteCar);
    const wheel=car.group.getObjectByName('G63 wheel');assert.equal(!!wheel,!remoteCar);if(wheel){car.group.updateMatrixWorld(true);assert.ok(wheel.matrixWorld.elements[12]<-.3)}
    const shader={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'void main() {\n#include <opaque_fragment>\n}'};
    lamps.get('g63-tail').onBeforeCompile(shader);const v=shader.uniforms.boraLights.value;
    car.update(.01,-1,.2,true,false,0,1);assert.deepEqual(v.toArray(),[1.15,1,1]);
    car.update(.01,0,0,false);assert.deepEqual(v.toArray(),[.22,.1,0]);
  }
});
test('Golf split rims turn on the axle while the calipers only steer',()=>{
  for(const list of [fleet,remote]){
    const car=list.find(([id])=>id==='golf')[1],rims=[];
    car.group.traverse(o=>{if(o.material?.name==='Golf rim')rims.push(o)});
    assert.equal(rims.length,4);
    car.update(.02,8,.27,false,false);
    for(const rim of rims){
      const axle=rim.parent,knuckle=axle.parent;
      const brake=knuckle.getObjectByName('Golf caliper');
      assert.equal(brake.parent,knuckle);
      assert.ok(Math.abs(axle.rotation.x)>.1);
      assert.equal(knuckle.rotation.y,knuckle.position.z<0?-.27:0);
      const p=rim.geometry.attributes.position;
      let radius=0;
      for(let i=0;i<p.count;i++)radius=Math.max(radius,Math.hypot(p.getY(i),p.getZ(i)));
      assert.ok(radius>.236&&radius<.242);
    }
    car.update(.02,-8,0,false,false);
  }
});
test('Golf headlights, brake lights and reversing lights switch independently',()=>{
  globalThis.document={createElement:()=>({getContext:()=>context})};
  try{
    for(const id of ['golf']){
      const phone=makeCar(id,{phone:true});
      const [full,peer]=[fleet,remote].map(list=>list.find(([kind])=>kind===id)[1]);
      assert.ok(full.street&&!phone.street&&!peer.street);
      for(const model of [full,phone,peer]){
        let lamps;
        model.group.traverse(({material:m,geometry:g})=>{
          if(!m)return;
          if(!g.attributes.bulb)return;
          const shader={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <opaque_fragment>'};
          m.onBeforeCompile(shader);
          lamps=shader.uniforms.golfLights.value;
          assert.equal(g.attributes.bulb.count,g.attributes.position.count);
          assert.ok(g.attributes.bulb.array.every(Number.isFinite));
        });
        function state(brake=false,beam=0,speed=0){
          model.update(0,speed,0,brake,false,0,beam);
          return lamps.toArray();
        }
        const rest=state(),brake=state(true),beam=state(false,1),reverse=state(false,0,-1);
        assert.ok(brake[0]>rest[0]&&beam[1]>rest[1]&&reverse[2]>rest[2]);
        assert.equal(brake[1],rest[1]);assert.equal(brake[2],rest[2]);assert.equal(reverse[0],rest[0]);
        assert.deepEqual(state(),rest);
      }
      phone.dispose();
    }
  }finally{delete globalThis.document}
});
test('The facelift has independent paint, baked shading and working lamps on both BMW models',()=>{
  const full=fleet.find(([id])=>id==='bmw')[1];
  const phone=makeCar('bmw',{phone:true});
  assert.ok(full.street&&!phone.street);
  assert.equal(new Set(bmwPaints.map(p=>p.id)).size,bmwPaints.length);
  assert.equal(phone.paint.getHexString(),bmwPaints[0].color.slice(1));
  phone.paint.set(bmwPaints[1].color);
  assert.notEqual(phone.paint.getHexString(),full.paint.getHexString());
  for(const car of [full,phone]){
    car.group.traverse(({geometry:g,name})=>{
      if(!g)return;
      const {position,normal,cavity}=g.attributes;
      if(normal)assert.ok(normal.count===position.count&&normal.array.every(Number.isFinite),name);
      if(cavity)assert.equal(cavity.count,position.count,name);
      if(g.index)assert.ok(g.index.array.every(i=>i<position.count),name);
    });
    const body=car.group.getObjectByName('body paint');
    assert.equal(body.material.color,car.paint);
    const {position,cavity,normal}=body.geometry.attributes;
    assert.equal(cavity.count,position.count);
    assert.ok(cavity.normalized&&cavity.array.some(v=>v>100));
    assert.ok(normal.normalized&&normal.array instanceof Int16Array);
    const fog=car.group.getObjectByName('body lamp').geometry.attributes.position;
    assert.ok(Array.from({length:fog.count},(_,i)=>fog.getY(i)).some(y=>y<.31));
    const tail=car.group.getObjectByName('body tail').material;
    const shader={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'void main() {\n#include <map_fragment>\n#include <opaque_fragment>\n}'};
    tail.onBeforeCompile(shader);
    const lights=shader.uniforms.e46Lights.value;
    // Verify both covers and corner lenses on the actual indexed front
    // surface. The original, unused vertices remain in the packed buffers.
    const cover=car.group.getObjectByName('body clear');
    const {position:p,normal:n,uv}=cover.geometry.attributes;
    const lenses=new Set();
    assert.equal(p.count,uv.count);
    for(const i of cover.geometry.index.array){
      if(p.getZ(i)>-1.69||p.getY(i)<.54)continue;
      assert.ok(Number.isFinite(uv.getX(i))&&uv.getX(i)>=0);
      if(uv.getX(i)>5){
        assert.ok(n.getZ(i)<-.5);
        lenses.add(Math.sign(p.getX(i))*(1+uv.getY(i)));
      }
    }
    assert.deepEqual([...lenses].sort((a,b)=>a-b),[-2,-1,1,2]);
    const front={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'void main() {\n#include <opaque_fragment>\n}'};
    cover.material.onBeforeCompile(front);
    assert.equal(front.uniforms.e46Lights.value,lights);
    car.update(.01,-1,0,true,false,0,1);
    assert.deepEqual(lights.toArray(),[1.15,1,1]);
    car.update(.01,0,0,false);
    assert.deepEqual(lights.toArray(),[.22,.1,0]);
  }
  phone.dispose();
});
test('E46 saloon and Touring have a working M wheel, gauges and 16:9 monitor only for the driver',()=>{
  for(const [id,model] of fleet){
    const e46=id==='bmw'||id==='e46t'||id==='e39';
    assert.equal(!!model.monitor,e46||id==='e90'||id==='e91d'||id==='m4'||id==='m5e60'||id==='g63'||id==='s4'||id==='audi80'||id==='passat'||id==='a4'||id==='tt'||id==='superb',id);
    if(!e46)continue;
    const dash=model.group.getObjectByName('E46'),part=name=>dash.getObjectByName('E46 '+name);
    const {screen,toggle}=model.monitor,texture=screen.material.map;
    screen.geometry.computeBoundingBox();
    const size=screen.geometry.boundingBox.getSize(model.cockpit.clone());
    assert.ok(Math.abs(size.x/size.y-16/9)<1e-5);
    const state={engine:{gear:2,manual:true,rpm:3000},speed:20,fuelFraction:.5,km:1.2,dir:0};
    const day={hour:12.5,night:0},radar={width:424};
    model.update(.05,state.speed,.13,false,true,0,.1,state.engine.rpm);
    model.instruments(.05,state,day,radar);
    assert.ok(dash.visible);
    assert.equal(part('M').rotation.z,-.13*4.4);
    // The screen must stay in the driver's view and clear of trim and knobs.
    const camera=new PerspectiveCamera(66,16/9,.05,705),ray=new Raycaster();
    model.group.updateMatrixWorld(true);
    camera.position.copy(model.cockpit).applyMatrix4(model.chassis.matrixWorld);
    camera.quaternion.setFromRotationMatrix(model.chassis.matrixWorld);
    camera.rotateX(-model.tilt);camera.updateMatrixWorld();
    for(const x of [-.47,0,.47])for(const y of [-.47,0,.47]){
      const target=screen.geometry.boundingBox.getCenter(size.clone());
      target.x+=x*size.x;target.y+=y*size.y;
      target.applyMatrix4(screen.matrixWorld).project(camera);
      assert.ok(Math.abs(target.x)<1&&Math.abs(target.y)<1);
      ray.setFromCamera(target,camera);
      assert.ok(ray.intersectObject(dash)[0]?.object===screen,id+' monitor obstruction');
    }
    // 3000 is the middle of a diesel's dial; the V8 has one up to 8000.
    assert.ok(Math.abs(part('rpm').rotation.z-(id==='e39'?4.68/8:0))<1e-6);
    assert.equal(part('fuel').rotation.z,0);
    assert.ok(Math.abs(part('speed').rotation.z-(2.34-4.68*72/260))<1e-6);
    const version=texture.version;
    model.instruments(.01,state,day,radar);
    assert.equal(texture.version,version);
    toggle();state.fuelFraction=.1;
    model.instruments(0,state,{hour:23,night:1},radar);
    assert.ok(texture.version>version&&screen.material.color.r<1);
    assert.ok(part('fuel').rotation.z>0);
    toggle();model.update(0,0,0,false,false);
    assert.ok(!dash.visible);
  }
  for(const [,model] of remote)assert.ok(!model.monitor);
});
for(const [kind,label,full,high] of [['s4','S4',8000,280],['audi80','80',8000,240],['passat','Passat',8000,260],['a4','A4',6000,260],['tt','TT',8000,260],['superb','Superb',8000,300]])
test(label+' has its own cabin: a map nothing covers, needles to its own limits and a wheel that turns',()=>{
  const model=fleet.find(([id])=>id===kind)[1],dash=model.group.getObjectByName(label),part=name=>dash.getObjectByName(label+' '+name),{screen,toggle}=model.monitor;
  const state={engine:{gear:5,manual:true,rpm:full/2},speed:20,fuelFraction:.5,km:1.2,dir:0},radar={width:424};
  model.update(.05,state.speed,.13,false,true,0,.1,state.engine.rpm);model.instruments(.2,state,{hour:12.5,night:0},radar);
  assert.ok(dash.visible&&Math.abs(part('wheel').rotation.z+.13*4.4)<1e-9);
  assert.ok(Math.abs(part('rpm').rotation.z)<1e-9&&Math.abs(part('speed').rotation.z-(2.34-4.68*72/high))<1e-6);
  const camera=new PerspectiveCamera(66,16/9,.05,705),ray=new Raycaster();model.group.updateMatrixWorld(true);
  camera.position.copy(model.cockpit).applyMatrix4(model.chassis.matrixWorld);camera.quaternion.setFromRotationMatrix(model.chassis.matrixWorld);
  camera.rotateX(-model.tilt);camera.updateMatrixWorld();screen.geometry.computeBoundingBox();const box=screen.geometry.boundingBox,size=box.getSize(model.cockpit.clone());
  for(const x of [-.45,0,.45])for(const y of [-.45,0,.45]){
    const target=box.getCenter(size.clone());target.x+=x*size.x;target.y+=y*size.y;target.applyMatrix4(screen.matrixWorld).project(camera);
    assert.ok(Math.abs(target.x)<1&&Math.abs(target.y)<1);ray.setFromCamera(target,camera);assert.ok(ray.intersectObject(dash)[0]?.object===screen,'the map is covered');
  }
  toggle();model.instruments(.2,{...state,fuelFraction:.1},{hour:23,night:1},radar);assert.ok(part('fuel').rotation.z>0);
  toggle();model.update(0,0,0,false,false);assert.ok(!dash.visible);
});
test('BMW wheel sizes, brake clearances and movement agree on both detail levels',()=>{
  const phone=makeCar('bmw',{phone:true});
  for(const car of [fleet.find(([id])=>id==='bmw')[1],phone]){
    car.update(.025,12,.21,false);
    for(const axle of ['front','rear'])for(const side of ['left','right']){
      const rear=axle==='rear',hub=car.group.getObjectByName(axle+' '+side);
      assert.equal(Math.sign(hub.position.x),side==='left'?-1:1);
      assert.equal(hub.rotation.y,rear?0:-.21);
      const moving=hub.getObjectByName('axle'),fixed=hub.getObjectByName('carrier');
      assert.notEqual(moving.rotation.x,0);
      assert.equal(fixed.rotation.x,0);
      const radialRange=(group,name)=>{
        const {position:p}=group.getObjectByName(name).geometry.attributes;
        const rs=Array.from({length:p.count},(_,i)=>Math.hypot(p.getY(i),p.getZ(i)));
        return [Math.min(...rs),Math.max(...rs)];
      };
      const tread=radialRange(moving,'wheel tread');
      const disc=radialRange(moving,'wheel rotor');
      const caliper=radialRange(fixed,'still caliper');
      const tyre=moving.getObjectByName('wheel tyre').geometry;
      tyre.computeBoundingBox();
      const width=tyre.boundingBox.max.x-tyre.boundingBox.min.x;
      assert.ok(Math.abs(width-(rear?.255:.225))<.005);
      assert.ok(Math.abs(tread[1]-(rear?.31785:.3186))<.0001);
      assert.ok(Math.abs(disc[1]-(rear?.160:.1625))<.0001);
      assert.ok(caliper[1]<.195&&caliper[1]>disc[1]);
      assert.ok(tread[1]-hub.position.y>0&&tread[1]-hub.position.y<.007);
      for(const name of ['wheel tyre','wheel tread']){
        const {uv,position}=moving.getObjectByName(name).geometry.attributes;
        assert.ok(uv.count===position.count&&uv.array.every(Number.isFinite));
      }
      assert.ok(moving.getObjectByName('wheel rim')&&moving.getObjectByName('wheel badge'));
    }
    car.update(0,0,0,false);
  }
  phone.dispose();
});
test('Bigger rims get thinner tyres in every car, and the wheel stays as tall',()=>{
  const v=new Vector3();
  // [how tall the wheel is, how far the rim reaches, how high the rubber stands over it] of a wheel, metres from the axle.
  const measure=w=>{
    w.pivot.updateWorldMatrix(true,true);const back=w.pivot.matrixWorld.clone().invert(),k=w.pivot.scale.y,far=[];
    w.pivot.traverse(o=>{if(!o.isMesh||o.name==='spun rim')return;const m=back.clone().multiply(o.matrixWorld),p=o.geometry.attributes.position;let r=0;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(m);r=Math.max(r,Math.hypot(v.y,v.z)*k)}assert.ok(Number.isFinite(r));far.push(r)});
    const out=Math.max(...far),rim=Math.max(...far.filter(r=>r<.92*out));return [out,rim,out-rim];
  };
  for(const list of [fleet,remote])for(const [id,car] of list){
    const y=car.wheels.map(w=>w.pivot.position.y),stock=car.wheels.map(measure),shapes=car.wheels.map(w=>{const l=[];w.pivot.traverse(o=>l.push(o.geometry));return l});
    for(const n of [-2,-1,1,2]){
      car.rims(n);
      car.wheels.forEach((w,i)=>{const [out,rim,wall]=measure(w),[o,r,h]=stock[i];assert.ok(Math.abs(out-o)<.0005,id+' '+n+' wheel '+out+' '+o);assert.ok(Math.abs(rim-r-n*.0127)<.0005,id+' '+n+' rim '+rim+' '+r);assert.ok(wall>.025&&Math.abs(wall-h+n*.0127)<.001,id+' '+n+' rubber '+wall);assert.equal(w.pivot.position.y,y[i])});
    }
    const centers=car.wheels.map(w=>w.pivot.position.x);
    for(const cm of [-4,4,0]){
      car.rims(1,'siets','zelts',cm);
      car.wheels.forEach((w,i)=>assert.ok(Math.abs(Math.abs(w.pivot.position.x)-Math.abs(centers[i])-cm/100)<1e-8,id+' offset '+cm));
    }
    for(const w of car.wheels){
      const brake=w.pivot.getObjectByName('Pulveris caliper');
      assert.ok(brake&&brake.parent===w.pivot&&!w.rolling.getObjectByName(brake.name),id+' caliper steers but does not spin');
      const rim=w.rolling.getObjectByName('Pulveris');
      assert.ok(rim&&rim.position.x*w.pivot.position.x>0&&rim.scale.x>0,id+' has outward facing custom rims');
    }
    car.rims(0);car.wheels.forEach((w,i)=>{const l=[];w.pivot.traverse(o=>l.push(o.geometry));assert.deepEqual(l.map((g,k)=>g===shapes[i][k]),l.map(()=>true),id);assert.equal(w.pivot.scale.y,1)});
  }
});
test('Neon lights the ground without exposed bars under a jumping car',()=>{
  for(const lightModel of [false,true]){
    const car=makeCar('bmw',{remote:lightModel}),group=car.group,n=group.children.length;
    car.neon('#ff3377');
    const light=group.children.find(o=>o.userData.underglow);
    assert.ok(light?.visible);assert.equal(group.children.length,n+1);
    light.userData.rise=0;light.onBeforeRender();assert.equal(light.material.opacity,0);
    light.userData.rise=1;light.onBeforeRender();assert.ok(light.material.opacity>0);
    car.neon();assert.equal(light.visible,false);
    car.dispose();
  }
});
test('Cars of other players are light and need no dashboard',t=>{
  for(const [id,model] of remote){
    let triangles=0;
    model.group.traverse(o=>{const g=o.geometry;if(g){assert.ok(g.attributes.position.array.every(Number.isFinite));triangles+=(g.index?.count??g.attributes.position.count)/3}});
    t.diagnostic(id+' '+Math.round(triangles)+' triangles');
    assert.ok(triangles<45000,id);
    model.update(.02,12,.3,true,false,0,1);model.dispose();
  }
});
// A level road without the town, with frames of any length.
function rig(kind,{fps=60,type=0,snow=false}={}){
  const c={x:0,z:0,dir:0,speed:0,slip:0,steer:0,turn:0,spin:0},clock=simulationClock();
  let now=0;clock.tick(0,()=>{});
  const r={c,t:0,s:0,cuts:[],run(keys,until,each){
    for(let stop=false,start=r.t;!stop;){
      now+=1000/fps;
      const k=typeof keys==='function'?keys(c,r.t-start):keys,has=x=>k.includes(x);
      clock.tick(now,dt=>{
        if(stop)return;
        c.dir+=move(c,dt,{forward:has('w'),back:has('s'),left:has('a'),right:has('d'),hand:has('h')},type,0,specs[kind],snow);
        assert.ok([c.speed,c.slip,c.turn,c.steer,c.engine.rpm,c.body.roll,c.body.pitch].every(Number.isFinite));
        r.t+=dt;r.s+=Math.abs(c.speed)*dt;
        for(const [at,on] of c.engine.events.splice(0))if(on)r.cuts.push(at);
        each?.(c,r.t-start);
        if(typeof until==='number'?r.t-start>=until-1e-9:until(c,r.t-start))stop=true;
      });
    }
    return r;
  }};
  return r;
}
const kmh=c=>c.speed*3.6;
test('With the wheels turned a car pulls away the way they point, it does not creep back or sideways first',()=>{
  for(const snow of [false,true])for(const kind of Object.keys(specs))for(const [keys,way] of [['wd',1],['sd',-1]]){
    const r=rig(kind,{snow}),{c}=r;r.run('d',.6);assert.ok(!c.speed&&!c.dir,kind+' moves with nobody on the pedals');
    let back=0,side=0;
    r.run(keys,c=>{const u=c.speed*Math.cos(c.slip)*way;back=Math.max(back,-u);side=Math.max(side,Math.abs(c.speed*Math.sin(c.slip)));return u>.5||r.t>3});
    assert.ok(back<.05&&side<.4&&r.t<3,`${kind} ${keys}${snow?' in snow':''}: back ${back.toFixed(2)}, sideways ${side.toFixed(2)} m/s`);
  }
});
test('Rear-wheel drive cuts tight doughnuts on asphalt with the engine singing',t=>{
  for(const kind of ['bmw','e91','e91d','e46t','cls500','e36','e39']){
    const r=rig(kind),{c}=r,cut=specs[kind].engine.limiter.cut,x=[],z=[];let sum=0,n=0,back=0;
    r.run('wd',10,(c,t)=>{c.x+=Math.sin(c.dir+c.slip)*c.speed*.01;c.z-=Math.cos(c.dir+c.slip)*c.speed*.01;if(t>2){sum+=c.engine.rpm/cut;n++;x.push(c.x);z.push(c.z);if(c.speed<0)back++}});
    const size=Math.max(Math.max(...x)-Math.min(...x),Math.max(...z)-Math.min(...z));
    t.diagnostic(`${kind}: ${(sum/n*cut).toFixed(0)} rpm on average, ${size.toFixed(1)} m`);
    assert.ok(sum/n>.75,kind+' revs '+(sum/n).toFixed(2));assert.ok(size<13&&!back,kind+' '+size.toFixed(1)+' m, back '+back);
  }
});
test('On the keys a rear-wheel drive car turns about its front axle in a doughnut, also when it was rolling',t=>{
  for(const kind of ['c5','bmw','cls500','e91','e91d','e46t','e36','e39','e90','m4','m5e60'])for(const [from,way] of [[0,'wd'],[20,'wa'],[30,'wd']]){
    const r=rig(kind),{c}=r,{a,b}=specs[kind].mass,front=[],rear=[];if(from)r.run('w',c=>kmh(c)>=from);
    r.run(way,15,(c,t)=>{c.x=(c.x||0)+Math.sin(c.dir+c.slip)*c.speed*.01;c.z=(c.z||0)-Math.cos(c.dir+c.slip)*c.speed*.01;
      if(t>12){const s=Math.sin(c.dir),k=Math.cos(c.dir);front.push([c.x+s*a,c.z-k*a]);rear.push([c.x-s*b,c.z+k*b])}});
    const size=p=>Math.max(...[0,1].map(i=>Math.max(...p.map(q=>q[i]))-Math.min(...p.map(q=>q[i])))),f=size(front),q=size(rear);
    const what=`${kind} from ${from} km/h: the front axle keeps within ${f.toFixed(1)} m, the tail within ${q.toFixed(1)} m`;
    t.diagnostic(what);assert.ok(f<3.5&&f<q*.6,what);
  }
});
test('On the keys a tuned rear-wheel drive car holds a long slide on asphalt, and drives off straight when the wheel is let go',t=>{
  const tune={...stock(),kompresors:true,hibrids:true,lielsprauslas:true,stage2:40};
  for(const [kind,gear,from] of [['c5',2,55],['c5',2,70],['c5',undefined,65],['m4',2,65],['m4',undefined,65],['m5e60',2,65],['m5e60',undefined,65],['bmw',undefined,65],['e39',2,65],['e36',2,65]]){
    const spec=tuned(specs[kind],tune),c={dir:0,speed:0,slip:0,steer:0,turn:0,spin:0},seen=[];let run=0,best=0;
    const go=(k,g)=>c.dir+=move(c,.01,{forward:k.includes('w'),back:false,left:k.includes('a'),right:k.includes('d'),hand:k.includes('h'),...(g?{gear:g}:{})},0,0,spec);
    while(kmh(c)<from)go('w');for(let i=0;i<50;i++)go(i<20?'wd':'dh',gear);
    // Late by .12 s, he steers in when the tail comes back and out when it goes too far.
    for(let i=0;i<800;i++){seen.push(-c.slip*57.3);const s=seen[Math.max(0,i-12)];go('w'+(s<25?'d':s>38?'a':''),gear);run=-c.slip>.21&&-c.slip<1.4&&c.speed>4?run+1:0;best=Math.max(best,run)}
    for(let i=0;i<300;i++)go('w',gear);
    const what=`${kind} ${gear?'in second':'automatic'} from ${from} km/h: ${(best/100).toFixed(1)} s sideways, ${(Math.abs(c.slip)*57.3).toFixed(0)} degrees after letting go`;
    t.diagnostic(what);assert.ok(best>350&&Math.abs(c.slip)<.1,what);
  }
});
test('In a long slide the automatic gearbox changes up before a tuned rear-wheel drive car runs out of revs',t=>{
  for(const kind of ['bmw','e46t','e36','e39']){
    const spec=tuned(specs[kind],{...stock(),kompresors:true,turbo:true,sprauslas:true,ecu:12,izputejs:true}),c={dir:0,speed:0,slip:0,steer:0,turn:0,spin:0},seen=[];let run=0,best=0,stuck=0,most=0;
    const go=k=>c.dir+=move(c,.01,{forward:k.includes('w'),back:false,left:k.includes('a'),right:k.includes('d'),hand:k.includes('h')},0,0,spec);
    while(kmh(c)<60)go('w');for(let i=0;i<50;i++)go(i<20?'wd':'dh');
    for(let i=0;i<800;i++){
      seen.push(-c.slip*57.3);const s=seen[Math.max(0,i-12)],grows=s-seen[Math.max(0,i-17)];
      // Late by .12 s, he taps against the tail only while it moves the wrong way.
      go('w'+(s<30&&grows<.6?'d':s>36&&grows>-.3?'a':''));run=-c.slip>.21&&-c.slip<1.4?run+1:0;best=Math.max(best,run);
      stuck=run&&c.engine.rpm>spec.engine.limiter.cut*.96?stuck+1:0;most=Math.max(most,stuck);
    }
    const what=`${kind} from 60 km/h: ${(best/100).toFixed(1)} s sideways, at most ${(most/100).toFixed(1)} s at the cut`;
    t.diagnostic(what);assert.ok(best>700&&most<100,what);
  }
});
test('On the keys a rear-wheel drive car goes from one doughnut straight into the other way round, over and over',t=>{
  for(const kind of ['bmw','e91','e91d','e46t','e36','e39','e90','m4','m5e60']){
    const r=rig(kind),{c}=r,cut=specs[kind].engine.limiter.cut;r.run('wd',3);
    for(const [keys,way] of [['wa',-1],['wd',1],['wa',-1]]){
      let turned=0,out=0,fast=0,revs=0,n=0;
      r.run(keys,7,(c,t)=>{if(!turned&&c.turn*way>.3)turned=t;if(!out&&c.slip*way<-.5&&c.turn*way>0)out=t;if(t>5){fast=Math.max(fast,Math.abs(kmh(c)));revs+=c.engine.rpm/cut;n++}});
      const what=`${kind} ${keys}: turns after ${turned.toFixed(1)} s, sideways after ${out.toFixed(1)} s, then ${fast.toFixed(0)} km/h at ${(revs/n*100).toFixed(0)} % of the revs`;
      t.diagnostic(what);assert.ok(turned&&turned<1.5&&out&&out<2.7&&fast<24&&revs/n>.6,what);
    }
  }
});
test('With a key held on the throttle the front wheels of the Subaru stay in the bend, the tail comes out and the revs climb',t=>{
  const spec=specs.gc8,cut=spec.engine.limiter.cut,keys={forward:false,back:false,left:false,right:false,hand:false};
  for(const [ground,snow] of [[4,false],[0,false],[0,true]])for(const from of [40,70]){
    const c={dir:0,speed:0,slip:0,steer:0,turn:0,spin:0},go=(k,time)=>{for(let i=0;i<time*60;i++){c.dir+=move(c,1/60,{...keys,...k},ground,0,spec,snow);each()}};let each=()=>{};
    while(c.speed*3.6<from)go({forward:true},1/60);go({right:true},.5);
    let far=0,against=0,revs=0,n=0;each=()=>{far=Math.max(far,-c.slip*57.3);if(c.steer<0)against+=1/60;revs+=c.engine.rpm/cut;n++};
    go({forward:true,right:true},3);const held=revs/n;each=()=>{};go({forward:true},2);
    const what=`ground ${ground}${snow?' snow':''} ${from} km/h: ${far.toFixed(0)} degrees out, ${against.toFixed(1)} s of countersteer, ${(held*100).toFixed(0)} % of the revs, then ${(Math.abs(c.slip)*57.3).toFixed(0)}`;
    t.diagnostic(what);assert.ok(far>21&&!against&&held>.72&&Math.abs(c.slip)<.2,what);
  }
});
test('With a key held on the throttle every four-wheel drive leaves the slide to the player, a rival stays calm',t=>{
  const keys={forward:false,back:false,left:false,right:false,hand:false};
  for(const kind of ['s4','tt','gsx','a4','gc8'])for(const from of [50,70]){
    const spec=specs[kind],cut=spec.engine.limiter.cut;
    const run=extra=>{
      const c={dir:0,speed:0,slip:0,steer:0,turn:0,spin:0},r={far:0,against:0,revs:0,back:0},go=(k,time,each)=>{for(let i=0;i<time*60;i++){c.dir+=move(c,1/60,{...keys,...extra,...k},4,0,spec);each?.(i/60)}};
      while(c.speed*3.6<from)go({forward:true},1/60);
      go({forward:true,right:true},3,()=>{r.far=Math.max(r.far,-c.slip*57.3);r.revs=Math.max(r.revs,-c.slip>.2?c.engine.rpm/cut:0);if(c.steer<0)r.against+=1/60});
      go({forward:true,left:true},2,time=>{if(!r.back&&Math.abs(c.slip)<.14)r.back=time+.01});return r;
    };
    const own=run({}),rival=run({racing:true}),what=`${kind} ${from} km/h: ${own.far.toFixed(0)} degrees out, ${(own.revs*100).toFixed(0)} % of the revs, ${own.against.toFixed(1)} s of countersteer, back in ${own.back.toFixed(1)} s; a rival ${rival.far.toFixed(0)}`;
    t.diagnostic(what);assert.ok(own.far>38&&own.revs>.8&&!own.against&&own.back>0&&own.back<1.6&&rival.far<own.far-5,what);
  }
});
test('As long as the player holds the key the front wheels stay where he put them, however far the tail comes round',t=>{
  const keys={forward:false,back:false,left:false,right:false,hand:false};
  for(const kind of ['bmw','e36','c5','m4','golf','s4','gsx','gc8'])for(const [ground,snow] of [[0,false],[4,false],[0,true]])for(const from of [45,80])for(const key of ['left','right']){
    const spec=specs[kind],c={dir:0,speed:0,slip:0,steer:0,turn:0,spin:0},side=key==='right'?1:-1;
    const go=k=>{c.dir+=move(c,1/60,{...keys,...k},ground,0,spec,snow)};while(c.speed*3.6<from)go({forward:true});
    for(let i=0;i<30;i++)go({forward:true,[key]:true});
    let put=0;for(let i=0;i<150&&c.speed>4;i++){go({forward:true,[key]:true});const steer=c.steer*side,out=-c.slip*side;
      // Without a slide the lock narrows a little with speed, but never through the middle.
      if(out>.15){assert.ok(steer>put-.012,`${kind} ground ${ground}${snow?' snow':''} ${from} km/h: ${(put*57.3).toFixed(0)} degrees became ${(steer*57.3).toFixed(0)}`);put=Math.max(put,steer)}else put=0;assert.ok(steer>.1,kind+' straightens')}
  }
});
test('Rear-wheel drive keeps the engine in its power sideways, also after a shove from another car',t=>{
  const keys=c=>{const a=-c.slip*57.3;return 'w'+(a<24?'d':a>38?'a':'')};
  for(const snow of [false,true])for(const kind of ['bmw','e91','e91d','e46t','cls500','e36','e39'])for(const from of [40,60,80,100]){
    const r=rig(kind,{snow}),{c}=r,cut=specs[kind].engine.limiter.cut;let sum=0,n=0,low=0,after=9;
    const note=c=>{if(Math.abs(c.slip)>.2){sum+=c.engine.rpm/cut;n++;if(c.engine.rpm<2000)low++}};
    r.run('w',c=>kmh(c)>=from);r.run('dh',.5);r.run(keys,1);r.run(keys,2,note);
    c.speed-=1.2;r.run(keys,1,c=>{note(c);after=Math.min(after,c.engine.rpm/cut)});
    const what=`${kind} ${from} km/h${snow?' in snow':''}: ${(sum/n*100).toFixed(0)} % of the revs, least after the shove ${(after*100).toFixed(0)} %`;
    t.diagnostic(what);assert.ok(n>20&&sum/n>.55&&low/n<.05&&after>.42,what);
  }
});
test('A shove on a straight leaves the car in its gear',t=>{
  for(const kind of ['bmw','e39','golf','s4'])for(const by of [-1.2,1.2]){
    const r=rig(kind),{c}=r;r.run('w',c=>kmh(c)>=70);const {gear,rpm}=c.engine;c.speed+=by;let least=1e9;r.run('w',.3,c=>least=Math.min(least,c.engine.rpm));
    t.diagnostic(`${kind} ${by} m/s: ${rpm.toFixed(0)} rpm in gear ${gear+1}, then at least ${least.toFixed(0)}`);assert.ok(least>rpm*.88&&c.engine.gear===gear,kind);
  }
});
test('A tuned quattro cuts doughnuts on dry asphalt, a factory one and a rival in a race do not',t=>{
  const strong={...stock(),hibrids:true,lielsprauslas:true,stage2:40};
  const drive=(spec,k,sec,{from=0,snow=false,c={dir:0,speed:0,slip:0,steer:0,turn:0,spin:0}}={})=>{
    let x=0,z=0,back=0,revs=0,n=0;const X=[],Z=[],d0=c.dir,go=k=>{c.dir+=move(c,.01,{forward:true,back:false,left:false,right:false,hand:false,...k},0,0,spec,snow);x+=Math.sin(c.dir+c.slip)*c.speed*.01;z-=Math.cos(c.dir+c.slip)*c.speed*.01};
    while(c.speed*3.6<from)go({});
    for(let i=0;i<sec*100;i++){go(k);if(i>200){X.push(x);Z.push(z);n++;revs+=c.engine.rpm/spec.engine.limiter.cut;if(c.speed<0)back++}}
    return {c,back,revs:revs/n,turned:Math.abs(c.dir-d0),size:Math.max(Math.max(...X)-Math.min(...X),Math.max(...Z)-Math.min(...Z))};
  };
  for(const id of ['s4','tt']){
    const spec=tuned(specs[id],strong);
    for(const [k,from] of [[{right:true},0],[{left:true},0],[{right:true},20],[{right:.9,forward:.95},0],[{right:true,gear:1},0]]){
      const r=drive(spec,k,12,{from}),what=id+' '+JSON.stringify(k)+' from '+from+' km/h: '+r.size.toFixed(1)+' m, '+(r.turned/6.283).toFixed(1)+' turns, revs '+r.revs.toFixed(2);
      t.diagnostic(what);assert.ok(r.size<12&&r.turned>2*6.283&&r.revs>.68&&!r.back,what);
      // He lets go of the wheel and drives away straight.
      const d=r.c.dir,out=drive(spec,{gear:k.gear},2.5,{c:r.c});assert.ok(Math.abs(out.c.slip)<.05&&out.c.speed>8&&Math.abs(out.c.dir-d)<1,what+', drives off '+((out.c.dir-d)*57.3).toFixed(0)+' degrees');
    }
    const wide=r=>r.size>17,name=what=>id+' '+what+' does not spin on the spot';
    assert.ok(wide(drive(specs[id],{right:true},12)),name('from the factory'));assert.ok(wide(drive(spec,{right:true,racing:true},12)),name('in a race'));
    assert.ok(wide(drive(spec,{right:true},12,{from:45})),name('at speed'));
  }
});
test('Front-wheel drive revs up when thrown sideways by the handbrake, and pulls itself straight',t=>{
  for(const kind of ['bora','passat','getz'])for(const pull of ['dh','wdh']){
    const r=rig(kind),{c}=r,cut=specs[kind].engine.limiter.cut;let top=0;
    r.run('w',c=>c.speed>60/3.6);r.run('d',.25);r.run(pull,.8);assert.ok(Math.abs(Math.sin(c.slip))>.5,kind+' is sideways');
    r.run('w',1.5,c=>top=Math.max(top,c.engine.rpm));
    t.diagnostic(`${kind} ${pull}: ${top.toFixed(0)} rpm`);assert.ok(top>cut*.6,kind+' '+pull+' '+top.toFixed(0));
    r.run('w',2.5);assert.ok(c.speed>3&&Math.abs(c.slip)<.15&&!c.phys.flung,kind+' '+pull+' is straight again');
  }
});
test('The handbrake of a front-driven car: a short pull is a slide, only a long one turns it round',t=>{
  const angle=c=>Math.abs(Math.atan2(Math.sin(c.slip)*c.speed,Math.cos(c.slip)*c.speed))*57.3;
  for(const kind of ['civic','bora','passat','getz','golf3','golf3t','xc60'])for(const speed of [60,80]){
    const pull=(keys,time,steer=.2)=>{
      const r=rig(kind);let most=0;r.run('w',c=>kmh(c)>speed);if(steer)r.run('wd',steer);
      r.run(keys,time,c=>most=Math.max(most,angle(c)));r.run('w',3,c=>{if(c.speed>1.5||c.speed<-1.5)most=Math.max(most,angle(c))});
      return [most,r.c];
    };
    const [tap]=pull('dh',.3),[half,after]=pull('dh',.5),[deep]=pull('dh',.8),[round]=pull('dh',2),[straight]=pull('h',1.2,0);
    t.diagnostic(`${kind} ${speed}: ${[tap,half,deep,round,straight].map(v=>v.toFixed(0)).join(' ')} degrees`);
    assert.ok(tap<35&&half>20&&half<44&&deep>half+5&&deep<62,kind+' the longer the pull, the farther the tail');
    assert.ok(round>95,kind+' still turns round');assert.ok(angle(after)<8&&after.speed>8,kind+' drives on');
    assert.ok(straight<12,kind+' stays straight without steering');
  }
});
test('XC60, petrol CLS and loaded T5 accelerate, shift, steer, brake and reverse',()=>{
  assert.equal(specs.cls500.engine.fuel,'petrol');
  assert.equal(specs.cls500.engine.cylinders,8);
  assert.equal(specs.cls500.engine.displacement,4.966);
  for(const snow of [false,true])for(const kind of ['xc60','cls500','t5']){
    const r=rig(kind,{snow}),{c}=r,spec=specs[kind];
    assert.ok(Math.abs(spec.mass.a+spec.mass.b-spec.mass.length)<1e-6);
    r.run('w',(c,t)=>c.engine.gear>0||t>=15);
    assert.ok(c.speed>7&&c.engine.gear>0,kind);
    if(kind==='cls500')assert.equal(c.engine.boost,0);
    else assert.ok(c.engine.boost>0);
    r.run('d',.25);assert.ok(c.dir>0);
    r.run('s',(c,t)=>c.speed<0||t>15);r.run('s',1);
    assert.ok(c.engine.gear===-1&&c.speed<-.5,kind);
  }
});
test('Golf and BMW reach their real figures from the torque curve, at any frame rate',t=>{
  const goal={a4:{ps:195,nm:[399,401],sprint:[7.8,8.3],top:[227,233],stop:41},e36ti:{ps:140,nm:[174,176],sprint:[9.5,10.3],top:[205,214],stop:43},e36:{ps:193,nm:[279,281],sprint:[7.2,7.8],top:[232,244],stop:40},golf:{ps:241,nm:[318,322],sprint:[6.2,6.8],top:[250,260],stop:42},e91d:{ps:231,nm:[499,501],sprint:[6.8,7.4],top:[243,253],stop:40},e90:{ps:377,nm:[740,780],sprint:[5.2,5.8],top:[290,305],stop:39},m4:{ps:431,nm:[540,560],sprint:[4.4,4.9],top:[290,310],stop:37},m5e60:{ps:507,nm:[515,525],sprint:[4.6,5.1],top:[315,335],stop:38},g63:{ps:800,nm:[990,1010],sprint:[3.9,4.5],top:[275,295],stop:42},bmw:{ps:204,nm:[410,450],sprint:[7,7.6],top:[236,248],stop:40}};
  for(const [kind,g] of Object.entries(goal)){
    const curve=specs[kind].engine.torque,within=(v,[a,b],what)=>assert.ok(v>=a&&v<=b,kind+' '+what+' '+v);
    assert.ok(Math.abs(Math.max(...curve.map(([n,m])=>n*m/9549*1.35962))-g.ps)<2,kind+' power');
    within(Math.max(...curve.map(r=>r[1])),g.nm,'torque');
    const seen=new Set();
    for(const fps of [30,60,144]){
      const r=rig(kind,{fps});r.run('w',c=>kmh(c)>=100);const sprint=r.t;
      r.run('w',90);const top=kmh(r.c);
      const b=rig(kind,{fps});b.run('w',c=>kmh(c)>=103);b.run('',c=>kmh(c)<=100);const s=b.s;b.run('s',c=>c.speed<.05);
      within(sprint,g.sprint,'0-100');within(top,g.top,'top speed');assert.ok(b.s-s<g.stop,kind+' brakes '+(b.s-s));
      seen.add([sprint,top,b.s-s].map(v=>v.toFixed(3)).join());
    }
    assert.equal(seen.size,1,'frame rate changes the result');
    t.diagnostic(kind+' 0–100, top, 100–0: '+[...seen]);
  }
});
test('Hard fuel cut before flat-out upshifts only, and the driver does not get stuck on it',t=>{
  for(const kind of ['golf','bmw']){
    const r=rig(kind);let before=0,gear=0;
    r.run('w',14,c=>{
      const e=c.engine;assert.ok(e.rpm<specs[kind].engine.limiter.cut+150,'overrev '+e.rpm);
      if(e.gear>gear){t.diagnostic(kind+' gear '+(gear+1)+' '+(r.cuts.length-before)+' cuts');assert.ok(r.cuts.length-before>=2&&r.cuts.length-before<=6);gear=e.gear;before=r.cuts.length}
    });
    assert.ok(gear>=2,kind+' changes up');
    const calm=rig(kind);let ups=0,was=0;
    calm.run((c,s)=>s%1<.4?'w':'',40,c=>{if(c.engine.gear>was)ups++;was=c.engine.gear});
    assert.ok(ups>=1&&!calm.cuts.length,kind+' relaxed gearchanges');
  }
});
test('The automatic gearbox changes down under braking and stays there as the throttle comes back',()=>{
  for(const kind of ['golf','bmw','audi80','tt','m4']){
    const r=rig(kind),{c}=r;r.run('w',c=>kmh(c)>=130);const from=c.engine.gear;r.run('s',c=>kmh(c)<=45);const braked=c.engine.gear;
    assert.ok(braked<from&&braked===1,kind+': braked from '+(from+1)+' into '+(braked+1));
    let changes=0;r.run('',.4,c=>changes+=c.engine.gear!==braked);r.run('w',.7,c=>changes+=c.engine.gear!==braked);assert.equal(changes,0,kind+' changes gear as he gets back on the throttle');
    r.run('w',c=>kmh(c)>=110);r.run('s',c=>c.speed<1);r.run('',.5);
    assert.equal(c.engine.gear,0,kind+' stands in first');
  }
});
test('Handling: Bora pushes wide, BMW power-slides and can be held, neither gains speed sideways',t=>{
  const most=(r,keys,time)=>{let m=0;r.run(keys,time,c=>m=Math.max(m,Math.abs(c.slip)*57.3));return m};
  const at=(kind,v)=>{const r=rig(kind);r.run('w',c=>kmh(c)>=v);return r};
  assert.ok(most(at('bora',45),'wd',5)<6,'front drive understeers on power');
  assert.ok(most(at('bmw',45),'wd',1.5)>20,'rear drive oversteers on power');
  // Hold it for four seconds with nothing but the steering keys.
  const r=at('bmw',45);r.run('dh',.35);let least=90,peak=0;
  r.run(c=>{const a=-c.slip*57.3;return a<20?'wd':a>38?'wa':'w'},1);
  r.run(c=>{const a=-c.slip*57.3;return a<20?'wd':a>38?'wa':'w'},3,c=>{least=Math.min(least,-c.slip*57.3);peak=Math.max(peak,-c.slip*57.3)});
  t.diagnostic('BMW dry drift '+least.toFixed(0)+'–'+peak.toFixed(0)+'°');assert.ok(peak<60&&peak>15);
  for(const kind of ['golf','bmw']){
    // The same distance in time, straight and sideways: sliding must cost speed.
    const straight=at(kind,60),slid=at(kind,60);straight.run('w',2.5);slid.run('wdh',.5);slid.run('wd',2);
    assert.ok(slid.c.speed<straight.c.speed-1,kind+' slides for free');
    const fast=at(kind,150);fast.run('wd',.25);assert.ok(most(fast,'w',2)<8,kind+' unstable at speed');assert.ok(Math.abs(fast.c.turn)<.05,kind+' keeps swaying');
    const lean=at(kind,70);lean.run('d',1);assert.ok(lean.c.body.roll<-.035,kind+' leans out of the corner');
    const dive=at(kind,80);assert.ok(dive.c.body.pitch>.004,kind+' squats');dive.run('s',.8);assert.ok(dive.c.body.pitch<-.02,kind+' dives');
  }
  // Lifting off in a corner tightens the line of a front-driven car.
  const on=at('bora',90),off=at('bora',90);on.run('wd',1);off.run('wd',1);
  assert.ok(most(off,'d',.8)>most(on,'wd',.8)+1,'lift-off oversteer');
});
test('Half a trigger starts a slide and holds it, and a gentle bend stays a bend',t=>{
  const angle=c=>-c.slip*57.3,half=.66; // what gamepad.js makes of half a trigger
  const go=(kind,seconds,turn,from,hand=0)=>{
    const c={x:0,z:0,dir:0,speed:0,slip:0,steer:0,turn:0,spin:0,km:0},dt=1/120,seen=[];
    const step=(forward,s,hand=false)=>move(c,dt,{forward,back:0,left:Math.max(0,-s),right:Math.max(0,s),hand},0,0,specs[kind]);
    while(c.speed*3.6<from)step(1,0);
    for(let i=0;i<hand/dt;i++)step(1,1,true);
    for(let i=0;i<seconds/dt;i++){step(half,turn(c));seen.push(angle(c))}
    return seen;
  };
  const keys=c=>angle(c)<20?1:angle(c)>34?-1:0;
  for(const kind of ['bmw','cls500','s4','tt']){
    // How far it slides hangs on the moment he turns in, so from a few speeds: every time a slide, and a real one on average.
    const starts=[28,29,30,31,32].map(from=>Math.max(...go(kind,3,()=>1,from))),start=starts.reduce((a,b)=>a+b)/5,bend=Math.max(...go(kind,3,()=>.5,40).map(Math.abs));
    t.diagnostic(kind+' starts '+start.toFixed(0)+'°, gentle '+bend.toFixed(1)+'°');
    assert.ok(start>18&&Math.min(...starts)>12,kind+' starts to slide '+starts.map(Math.round));assert.ok(bend<9.2,kind+' does not slide in a gentle bend');
  }
  for(const kind of ['cls500','s4','tt']){
    const slide=go(kind,5,keys,45,.35),share=slide.filter(a=>a>9.2).length/slide.length;
    t.diagnostic(kind+' sideways '+(share*100).toFixed(0)+'%');assert.ok(share>.6,kind+' holds the slide');
  }
});
test('Other cars move smoothly between received poses and never sweep across town',()=>{
  const a=[0,0,0,3.1,10,0,0,0],b=[100,1,0,-3.1,10,0,0,1];
  const mid=between([a,b],50);
  assert.ok(Math.abs(mid[1]-.5)<1e-9&&Math.abs(wrap(mid[3]-Math.PI))<.01,'short way round');
  const late=between([a,b],5000);assert.ok(Math.hypot(late[1]-1,late[2])<2.6,'limited prediction');
  assert.equal(between([a,[100,900,0,0,0,0,0,0]],20)[1],0);
  const o=(id,x)=>({id,x,z:0}),shown=new Set(),ids=l=>nearby(l,0,0,2,shown).map(p=>p.id);
  assert.deepEqual(ids([o(1,50),o(2,10),o(3,60),o(4,900)]),[2,1],'the nearest ones');assert.deepEqual(ids([o(1,65),o(2,10),o(3,60)]),[2,1],'no taking turns');
  assert.deepEqual(ids([o(1,120),o(2,10),o(3,60)]),[2,3]);
  assert.equal(between([],0),null);assert.equal(roomCode(' ab-c1! '),'ABC1');
});
// Hold the car over one level spot, as in the summer speed test, and use the
// same keyboard input as a player: steer in, then correct when the angle grows.
function onSnow(kind,plan,step=1/100){
  const save={...car},pad={x:-88,z:-498},angles=[];
  try{
    Object.assign(car,pad,{dir:0,steer:0,slip:0,speed:0,turn:0,spin:0,phys:null,kind});
    for(const [keys,seconds] of plan)for(let i=0;i<Math.round(seconds/step);i++){
      const angle=-car.slip*180/Math.PI;
      let right=keys.includes('d'),left=keys.includes('a');
      if(keys.includes('D')){right=angle<24;left=angle>40}
      Object.assign(car,pad);
      drive(step,{forward:keys.includes('w'),back:keys.includes('s'),hand:keys.includes('h'),left,right},0,true);
      assert.ok([car.speed,car.slip,car.turn,car.dir,car.steer].every(Number.isFinite));
      angles.push(-car.slip*180/Math.PI);
    }
    return {speed:car.speed,angles,last:s=>angles.slice(-Math.round(s/step))};
  }finally{Object.assign(car,save)}
}
test('Winter: BMW holds a power slide, Golf swings on the handbrake, both stop',t=>{
  for(const step of [1/100,1/60]){
    // Turned in at some 38 km/h. A few km/h faster the gearbox changes in the slide and the angle dips for a moment, with less push of the tyres (PULL) as well.
    const slide=onSnow('bmw',[['w',4.1],['wd',.8],['wD',7]],step).last(5);
    const least=Math.min(...slide),most=Math.max(...slide);
    t.diagnostic('BMW drift '+least.toFixed(0)+'–'+most.toFixed(0)+'° at '+Math.round(1/step)+' Hz');
    assert.ok(least>9&&most<60);
  }
  assert.ok(Math.max(...onSnow('bora',[['w',5],['wd',5]]).angles)<9,'front drive does not oversteer on power');
  for(const kind of ['bmw','golf','s4']){
    assert.ok(Math.max(...onSnow(kind,[['w',5],['dh',.9]]).angles)>15,kind+' handbrake');
    assert.ok(Math.abs(onSnow(kind,[['w',5],['dh',.8],['w',3]]).last(.5).at(-1))<4,kind+' recovers');
    const left=onSnow(kind,[['w',5],['a',1]]).angles.at(-1),right=onSnow(kind,[['w',5],['d',1]]).angles.at(-1);
    // The spot is level north to south only, which leaves a small difference.
    t.diagnostic(kind+' left '+left.toFixed(2)+'°, right '+right.toFixed(2)+'°');
    assert.ok(Math.abs(left+right)<.6,kind+' symmetric');
    assert.ok(Math.abs(onSnow(kind,[['w',5],['h',13]]).speed)<.1,kind+' stops');
    assert.ok(onSnow(kind,[['s',4]]).speed<-1.5,kind+' reverses');
  }
});
test('Winter: solid walls still stop a sliding car and summer grip is separate',()=>{
  const save={...car};
  try{
    spawn(places[0]);
    for(let i=0;i<4000;i++){
      drive(1/100,{...idle,forward:true,left:i%700<260,right:i%700>430,hand:i%900>820},undefined,true);
      assert.ok(!blocked(car.x,car.z,.8,false,false,true,false),'inside a wall at step '+i); // the island of the roundabout and frozen ponds are no walls
    }
  }finally{Object.assign(car,save);restoreObjects();takeHits()}
});
test('Zviedru vārti can be driven through but their piers are solid',()=>{
  const [,x,z,angle]=sites[627762242],c=Math.cos(angle),s=Math.sin(angle);
  const at=(u,v)=>[x+u*c+v*s,z-u*s+v*c];
  for(let v=1;v>=-11;v-=.25)assert.ok(!blocked(...at(0,v),.88,false,false),'driveway '+v);
  // Two cars side by side, with half a metre left over.
  for(const u of [-2.75,.7])for(let v=1;v>=-11;v-=.25)assert.ok(!blocked(...at(u,v),.97,false,false),'side by side '+u+' '+v);
  for(const u of [-5,3])assert.ok(blocked(...at(u,-5),.88));
  // Check the rendered geometry as well as the map collision cut-out.
  globalThis.document={createElement:()=>({getContext:()=>context})};
  try{
    const gate=landmark(627762242,town.buildings.find(b=>b.i===627762242).measure);
    const geo=gate.children[0].geometry,p=geo.attributes.position;
    for(const attr of Object.values(geo.attributes))assert.ok(attr.array.every(Number.isFinite));
    for(let i=0;i<p.count;i++){
      if(p.getX(i)>-3.66&&p.getX(i)<1.6&&p.getZ(i)>-10.4&&p.getZ(i)<.6)assert.ok(p.getY(i)>2.35);
    }
    geo.dispose();
  }finally{delete globalThis.document}
});
const distance=([x,z])=>Math.hypot(car.x-x,car.z-z);

test('Named road centre lines are clear and have continuous terrain',t=>{
  let samples=0,grade=0;
  for(const road of town.roads)if(road.w>2&&road.name.endsWith(' iela')){
    for(let i=1;i<road.p.length;i++){
      const [x,z]=road.p[i-1],[a,b]=road.p[i];
      const count=Math.ceil(Math.hypot(a-x,b-z)/1.5);
      for(let j=0;j<count;j++){
        const u=x+(a-x)*j/count,v=z+(b-z)*j/count;
        if(u<=town.bounds[0]+8||u>=town.bounds[2]-8||v<=town.bounds[1]+8||v>=town.bounds[3]-8)continue;
        assert.ok(Number.isFinite(u+v+H(u,v)));
        const slope=Math.abs(H(u,v)-H(u+(a-x)/count,v+(b-z)/count))/(Math.hypot(a-x,b-z)/count);
        assert.ok(slope<.33,road.name+' '+u+' '+v+' grade '+slope);
        grade=Math.max(slope,grade);
        assert.ok(!blocked(u,v,.89),road.name+' '+u+' '+v);samples++;
      }
    }
  }
  t.diagnostic(samples+' sampled road positions, peak grade '+(grade*100).toFixed(1)+'%');
});

function assertClear() {
  for(const off of [-1.12,0,1.12]){
    const x=car.x+off*Math.sin(car.dir), z=car.z-off*Math.cos(car.dir);
    assert.ok(!blocked(x,z),`Blocked at ${x.toFixed(2)}, ${z.toFixed(2)}`);
  }
}

function advance(input,frames=1) {
  const keys={...idle,...input};
  for(let i=0;i<frames;i++) {
    assert.equal(drive(dt,keys),0,'Unexpected impact');
    assert.ok([car.x,car.z,car.dir,car.steer,car.speed,car.km].every(Number.isFinite));
  }
}

test('Baznīcas and centre to roundabout, 13 safe starts and two full drives',t=>{
  assert.equal(sections.length,13);
  for(const [i,[name,,,bearing]] of sections.entries()){
    spawn(sectionStart(i));assertClear();
    assert.equal(surface().r.name,i<7?'Baznīcas iela':'Aizputes iela');
    assert.ok(Math.cos((azimuth(car.x,car.z,car.dir)-bearing)*Math.PI/180)>.75,name);
  }
  for(const [start,ids] of [[0,[170649654,1424860113]],[7,[-44194942,-873164197,-873164223,-44194941,-912168635,44194939]]]){
    let poly=[];
    for(const id of ids){
      const r=town.roads.find(r=>r.i===Math.abs(id)),p=(r.whole||r.p).slice();
      if(id<0)p.reverse();
      if(poly.length)assert.deepEqual(poly.pop(),p[0]);
      poly.push(...p);
    }
    const route=[poly[0]];
    let length=0;
    for(let i=1;i<poly.length;i++){
      const [x,z]=poly[i-1],[u,v]=poly[i];
      const d=Math.hypot(u-x,v-z),n=Math.ceil(d);
      for(let j=1;j<=n;j++)route.push([x+(u-x)*j/n,z+(v-z)*j/n]);
      length+=d;
    }
    if(!start)assert.ok(Math.abs(length-streetLengths['Baznīcas iela'])<2.5);
    else assert.ok(length>933&&length<935);
    spawn(sectionStart(start));car.km=0;
    let j=0;
    const distance=i=>Math.hypot(route[i][0]-car.x,route[i][1]-car.z);
    for(let tick=0;tick<15000&&distance(route.length-1)>2;tick++){
      while(j+1<route.length&&distance(j+1)<distance(j))j++;
      const [u,v]=route[Math.min(route.length-1,j+6)];
      const angle=wrap(Math.atan2(u-car.x,car.z-v)-car.dir);
      const cmd={...idle,forward:car.speed<10,left:angle<-.019,right:angle>.019};
      assert.equal(drive(.01,cmd),0,'Hit at '+car.x+', '+car.z);
      assert.ok(surface().type!==2,'Off road at '+car.x+', '+car.z);
    }
    assert.ok(distance(route.length-1)<=2,'Destination not reached');
    t.diagnostic(sections[start][0]+' '+length.toFixed(1)+' m on the map, '+(car.km*1000).toFixed(1)+' m driven from shortcut');
  }
});

test('All mapped street names provide safe starts on the selected street',()=>{
  const names=new Set(town.roads.filter(r=>!r.outside&&r.w>2&&r.name.endsWith(' iela')).map(r=>r.name));
  assert.equal(names.size,43);
  for(const name of names){
    const spot=streetStart(name);
    assert.ok(spot,name);spawn(spot);assertClear();
    assert.equal(surface().r?.name,name);
  }
});

test('Roads are wider than surveyed, except beside houses, on bridges and at the roundabout',()=>{
  const metres=r=>r.p.slice(1).reduce((s,[x,z],i)=>s+Math.hypot(x-r.p[i][0],z-r.p[i][1]),0);
  for(const [kind,real,wide] of [['primary',7.4,9.4],['secondary',7,9],['residential',5.6,7.4],['unclassified',5.7,7.4]]){
    const list=town.roads.filter(r=>r.k===kind&&r.real===real),all=list.reduce((s,r)=>s+metres(r),0);
    assert.ok(list.every(r=>r.w>=real&&r.w<=wide+1e-9),kind);
    assert.ok(list.filter(r=>r.w>wide-.01).reduce((s,r)=>s+metres(r),0)>.95*all,kind);
  }
  for(const r of town.roads)if(r.bridge||r.circle||r.k==='raceway')assert.equal(r.w,r.real);
  // Nobody has to look out for new obstacles: a car fits along both edges.
  for(const r of town.roads)if(r.w>r.real)for(let i=1;i<r.p.length;i++){
    const [x,z]=r.p[i-1],[u,v]=r.p[i],n=Math.hypot(u-x,v-z);
    for(let d=1;d<n;d+=3)for(const s of [-1,1]){
      const X=x+(u-x)*d/n,Z=z+(v-z)*d/n,at=w=>[X-(v-z)/n*s*(w/2-1.05),Z+(u-x)/n*s*(w/2-1.05)];
      if(!onLand(X,Z,12)||blocked(...at(r.real)))continue;
      assert.ok(!blocked(...at(r.w)),(r.name||r.k)+' '+at(r.w));
    }
  }
});
test('Corners of junctions and sharp bends are round, paved, clear and kerbed',t=>{
  const {corners}=town,at=(x,z)=>corners.filter(c=>Math.hypot(c.node[0]-x,c.node[1]-z)<1.5);
  assert.equal(at(383.7,-698).length,4,'all four corners of Galvenā and Tirgoņu');
  assert.ok(corners.filter(c=>!c.bend).length>880&&corners.filter(c=>c.bend).length>350);
  const wasX=car.x,wasZ=car.z,dirX=car.dir;let kerbs=0,checked=0;
  for(const c of corners){
    // Tangent to both roads and nowhere inside another one.
    for(const p of [c.edge[0],c.edge.at(-1)]){const q=closest(...p);assert.ok(Math.abs(q.d-q.s.r.w/2)<.35,'touches the road at '+p)}
    const m=c.edge[c.edge.length>>1],out=d=>[m[0]+(m[0]-c.c[0])/c.R*d,m[1]+(m[1]-c.c[1])/c.R*d];
    assert.ok(cornerAt(...out(.1)),'asphalt at '+m);
    [car.x,car.z]=out(.1);assert.ok(surface().type<2,'no grass under the wheels at '+m);checked++;
    if(walks.some(w=>w.box[0]<m[0]+1&&w.box[2]>m[0]-1&&w.box[1]<m[1]+1&&w.box[3]>m[1]-1&&w.p.slice(0,w.p.length/2).some(p=>Math.hypot(p[0]-m[0],p[1]-m[1])<.6)))kerbs++;
  }
  Object.assign(car,{x:wasX,z:wasZ,dir:dirX});
  for(const o of obstacles)if(['tree','lamp','sign'].includes(o.kind)){const c=cornerAt(o.x,o.z);assert.ok(!c,o.kind+' on a corner at '+o.x.toFixed(1)+', '+o.z.toFixed(1))}
  for(const b of parking)if(b.used)for(const [x,z] of b.edges)assert.ok(!cornerAt(x,z),'parked car '+x+', '+z);
  // No footway folds back where the straight part meets the bend.
  for(const {p} of walks){const n=p.length/2;for(const f of [i=>p[i],i=>p[p.length-1-i]])for(let i=2;i<n;i++){const [a,b,c]=[f(i-2),f(i-1),f(i)];assert.ok((b[0]-a[0])*(c[0]-b[0])+(b[1]-a[1])*(c[1]-b[1])>=0,'fold at '+b)}}
  assert.ok(kerbs>150);t.diagnostic(checked+' corners, '+kerbs+' with a kerb');
});
test('No tree, lamp, sign or parked car stands on the wider roads',()=>{
  const wide=r=>r.w>r.real,on=(x,z,pad)=>{const q=closest(x,z,false,wide);return q.s&&q.d<q.s.r.w/2+pad};
  let seen=0;
  for(const o of obstacles)if(['tree','lamp','sign'].includes(o.kind)){seen++;assert.ok(!on(o.x,o.z,0),o.kind+' '+o.x.toFixed(1)+', '+o.z.toFixed(1))}
  assert.ok(seen>50000);
  for(const b of parking)if(b.used)for(const [x,z] of b.edges)assert.ok(!on(x,z,0),'parked car '+x.toFixed()+', '+z.toFixed());
});
test('Address search starts on a safe road near the selected house',t=>{
  assert.equal(addresses.size,520+493+22+19+44);
  let worst=0,far='';
  const missing=[];
  for(const [name,b] of addresses){
    const spot=addressStart(name);
    if(!spot){missing.push(name);continue}
    spawn(spot);assertClear();
    assert.ok(surface().type!==2,name);
    const d=Math.hypot(car.x-b.x,car.z-b.z);
    if(d>worst){worst=d;far=name}
  }
  t.diagnostic('Longest start distance '+worst.toFixed(1)+' m at '+far);
  assert.deepEqual(missing,[]);
});

test('Gramzda has a southern sheet, a narrow link, and separate addresses',()=>{
  for(const [x,z] of [[824,1350],[1150,1740],[1174,1950],[-1380,2010],[2460,5170]])assert.ok(onLand(x,z,10));
  for(const [x,z] of [[500,1400],[1500,1949],[2600,2500],[5000,2210],[1200,5201]])assert.ok(!onLand(x,z));
  assert.equal(localityAt(577,3907),'Gramzda');
  assert.equal(localityAt(5502,662),'Vaiņode');
  assert.equal(localityAt(0,0),'Priekule');
  assert.equal(addresses.get('Gramzda, Skolas iela 11').i,902131387);
  assert.notEqual(addresses.get('Gramzda, Uzvaras iela 2'),addresses.get('Uzvaras iela 2'));
  assert.equal(new URL(mapsLink(577,3907,310)).searchParams.get('viewpoint'),'56.3650980,21.6037057');
});

test('Purmsāti uses the south-west survey and keeps its own street names',()=>{
  assert.equal(localityAt(-3181,2997),'Purmsāti');
  assert.equal(localityAt(-3103,-2219),'Priekule');
  assert.equal(localityAt(5508,673),'Vaiņode');
  for(const [x,z,lat,lon] of [[-3181,2997,56.4049977,21.5256943],[-2574.68,1900,56.4150399,21.5348729]]){
    const [a,b]=gps(x,z);
    assert.ok(Math.hypot(a-lat,b-lon)<.000001);
  }
  for(const [x,z] of [[-4501,3100],[-4000,1899],[-2499,3400],[-3000,3901],[-2700,900],[-2600,1000]])assert.ok(!onLand(x,z));
  for(const [x,z] of [[-1442.68,1350],[-2574.68,1900],[-3181,2997]])assert.ok(onLand(x,z,12));
  assert.equal(addresses.get('Purmsāti, Purmsātu muiža').i,796279851);
  assert.ok(streetStart('Dārza iela').x>-1500);
  assert.ok(streetStart('Dārza iela',true).x<-2500);
});

test('Eighteen spawn locations are clear, on roads and drivable',()=>{
  assert.equal(places.length,18);
  assert.deepEqual(places.slice(12).map(p=>p.name),['Bunkas dome pie kultūras nama','Purmsāti','Mežupes pamatskola','Gramzdas centrs','Gramzdas karjers','Trekņu dzirnavu dīķis']);
  for(const place of places) {
    spawn(place);
    assert.equal(car.speed,0,place.name);
    assert.equal(car.steer,0,place.name);
    assert.ok(surface().type!==2,place.name);
    assertClear();
    const start=[car.x,car.z];
    advance({forward:true},90);
    assert.ok(distance(start)>1,place.name+' '+distance(start));
    assertClear();
  }
});

test('Priekule airfield connects the full 400 m strip to the apron and public road',()=>{
  assert.ok(Math.abs(runwayLength-400)<.01);
  assert.equal(runwayWidth,44);
  const ground=(d,t)=>{
    const [x,z]=runwayPoint(d,t);
    return surface({x,z}).type;
  };
  for(let d=1;d<runwayLength;d+=2){
    for(const t of [-21.9,0,21.9])assert.equal(ground(d,t),0);
    assert.ok(!blocked(...runwayPoint(d),1.9));
  }
  for(const [d,t] of [[-1,0],[runwayLength+1,0],[120,-22.5],[240,22.5]])assert.equal(ground(d,t),2);
  assert.ok(closest(...taxiPath[0],true,r=>r.i===170649899).d<.1);
  for(let t=0;t<=100;t++){
    for(const d of [146,155,162])assert.equal(ground(d,t),0);
    assert.ok(!blocked(...runwayPoint(155,t),1.9));
  }
  assert.equal(ground(196,80),0);
  assert.equal(ground(187,154),0);
  spawn(places[7]);
  assert.equal(surface().r.name,'Priekules lidlauks');
  const [u,v]=runwayPoint(0);
  assert.ok(Math.abs(wrap(car.dir-Math.atan2(u-car.x,car.z-v)))<.001);
  const cars=lineUp(16);
  assert.equal(cars.length,16);
  for(const [i,[x,z]] of cars.entries()){
    assert.equal(surface({x,z}).type,0);
    assert.ok(closest(x,z).d<.01&&!blocked(x,z,1.9));
    assert.ok(cars.slice(0,i).every(([a,b])=>Math.hypot(x-a,z-b)>5));
  }
});

test('Forward, service brake, reverse and handbrake',()=>{
  spawn(places[7]); // the level airfield
  const start=[car.x,car.z];
  const displacement=()=>(car.x-start[0])*Math.sin(car.dir)-(car.z-start[1])*Math.cos(car.dir);
  advance({forward:true},150);
  assert.ok(displacement()>4 && car.speed>5,displacement()+' m '+car.speed);
  const initial=car.speed;
  advance({back:true},12);
  assert.ok(car.braking && car.speed>0 && car.speed<initial);
  advance({back:true},140);
  assert.ok(car.speed < -2);
  const before=displacement();
  advance({back:true},36);
  assert.ok(displacement()<before-1);
  advance({hand:true},600); // it creeps in reverse until the clutch opens
  assert.ok(car.braking && Math.abs(car.speed)<.01);
});

test('Steering in either direction and self-centering',()=>{
  for(const direction of ['left','right']){
    spawn(track);
    const heading=car.dir, sign=direction==='left'?-1:1;
    advance({forward:true},80);
    advance({forward:true,[direction]:true},45);
    assert.ok(wrap(car.dir-heading)*sign>.1,String(car.dir-heading));
    assert.ok(car.steer*sign>.2);
    advance({hand:true},180);
    assert.ok(Math.abs(car.steer)<.01);
  }
});

test('Station wall blocks the front bumper and rebounds without penetration',()=>{
  const station=town.buildings.find(b=>b.i===198035673);
  const [a,b]=station.p.slice(1,3);
  const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;
  const dir=Math.atan2(station.x-x,z-station.z);
  assert.ok(blocked(station.x,station.z));
  spawn(places[2]);
  // Place the front of the car just under five metres outside the station.
  Object.assign(car,{x:x-6*Math.sin(dir),z:z+6*Math.cos(dir),dir});
  assertClear();
  const keys={...idle,forward:true};
  for(let frame=0;frame<180;frame++){
    const previous=[car.x,car.z];
    const hit=drive(dt,keys);
    assertClear();
    if(hit>0){
      // It ends up against the wall, at most one step of the drive farther. The square is paved, so it comes faster than over grass.
      assert.ok(Math.hypot(car.x-previous[0],car.z-previous[1])<hit*dt*1.05);
      assert.ok(hit>2 && car.speed<0);
      assert.ok(distance([x,z])<2.3);
      return;
    }
  }
  assert.fail('No station wall collision');
});

test('Both ends of the loaded T5 stop at the wall, including the extended rear',()=>{
  const station=town.buildings.find(b=>b.i===198035673);
  const [a,b]=station.p.slice(1,3),x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;
  const dir=Math.atan2(station.x-x,z-station.z);
  for(const back of [false,true]){
    const c={...car,kind:'t5',phys:null,spec:null,x:x-5*Math.sin(dir),z:z+5*Math.cos(dir),
      dir:dir+(back?Math.PI:0),speed:back?-3:3,steer:0,turn:0,slip:0};
    let hit=0;
    for(let i=0;i<200&&!hit;i++)hit=drive(.01,{...idle,back,forward:!back},0,false,c);
    const gap=Math.hypot(c.x-x,c.z-z);
    assert.ok(hit>0&&Math.abs(gap-(back?3.14:2.64))<.12,'gap '+gap);
  }
});

test('Līgo tyres throw the car back a little, and an earth bank lets it halfway up',t=>{
  for(const bank of [false,true])for(const kind of ['bmw','s4','t5'])for(const angle of [20,45,90])for(const kmh of [15,40,90,170]){
    const {line,side}=ligoEdges.filter(e=>e.bank===bank).sort((a,b)=>b.line.length-a.line.length)[0],i=line.length>>1;
    const [[x,z],[u,v]]=line.slice(i,i+2),l=Math.hypot(u-x,v-z),nx=-(v-z)/l*side,nz=(u-x)/l*side,a=angle*Math.PI/180;
    const dx=nx*Math.sin(a)+(u-x)/l*Math.cos(a),dz=nz*Math.sin(a)+(v-z)/l*Math.cos(a),from=angle===20?10:7;
    const c={...car,kind,phys:null,spec:null,x:x-dx*from,z:z-dz*from,dir:Math.atan2(dx,-dz),speed:kmh/3.6,steer:0,turn:0,slip:0};
    const what=[bank?'bank':'tyres',kind,angle+' degrees',kmh+' km/h'].join(', ');let hit=0,back=0,up=0,least=99;
    for(let n=0;n<300;n++){
      const px=c.x,pz=c.z;hit=Math.max(hit,drive(.01,idle,undefined,false,c));back=Math.min(back,c.speed);least=Math.min(least,n<200?Math.abs(c.speed):99);
      assert.ok(Math.hypot(c.x-px,c.z-pz)<.55,what+' jumps');up=Math.max(up,stance(c.x,c.z,c.dir).pitch,Math.abs(stance(c.x,c.z,c.dir).bank));
      for(const off of dimensions[kind]?.offsets??[1.23,0,-1.23]){
        const X=c.x+off*Math.sin(c.dir),Z=c.z-off*Math.cos(c.dir);
        // Never over the crest: the outside of the line stays out of reach.
        const s=line.slice(1).map((q,k)=>[line[k],q]).map(([[a,b],[e,f]])=>{const w=Math.max(0,Math.min(1,((X-a)*(e-a)+(Z-b)*(f-b))/((e-a)**2+(f-b)**2))),p=X-a-w*(e-a),r=Z-b-w*(f-b);return [Math.hypot(p,r),(-(f-b)*p+(e-a)*r)*side]}).sort((a,b)=>a[0]-b[0])[0];
        if(s[1]>0)assert.ok(s[0]<(bank?.75:.01),what+' got through, '+s[0].toFixed(2));
      }
    }
    if(!bank&&angle===90&&kmh>=40)assert.ok(hit>3&&back<-hit*.12&&back>-hit*.25,what+' bounces '+(back*3.6).toFixed(0)+' km/h');
    if(angle===20&&kmh>=90)assert.ok(least>kmh/3.6*.2,what+' slides on, '+(least*3.6).toFixed(0)+' km/h');
    if(bank&&kmh>=40)assert.ok(up>.12&&up<.75,what+' climbs '+(up*57.3).toFixed(0)+' degrees');
  }
});

test('Leaning on an earth bank flat out costs speed, so it is no way round a bend',()=>{
  const {line,side}=ligoEdges.filter(e=>e.bank).sort((a,b)=>b.line.length-a.line.length)[0];
  for(const kind of ['s4','gc8']){
    let sum=0,n=0;
    for(let i=5;i<line.length-12;i+=4,n++){
      const [x,z]=line[i],[u,v]=line[i+1],l=Math.hypot(u-x,v-z),nx=-(v-z)/l*side,nz=(u-x)/l*side,a=12*Math.PI/180;
      const dx=nx*Math.sin(a)+(u-x)/l*Math.cos(a),dz=nz*Math.sin(a)+(v-z)/l*Math.cos(a);
      const c={...car,kind,phys:null,spec:null,x:x-nx*3,z:z-nz*3,dir:Math.atan2(dx,-dz),speed:20,steer:0,turn:0,slip:0};
      for(let t=0;t<100;t++)drive(.01,{...idle,forward:true},undefined,false,c);
      sum+=Math.abs(c.speed);
    }
    assert.ok(n>3&&sum/n<18&&sum/n>9,kind+' keeps '+(sum/n*3.6).toFixed(0)+' of 72 km/h');
  }
});

test('Where the Vecpils Joker leaves and comes back, the point of the island gives way instead of throwing the car back',()=>{
  for(const [tip,from] of [[tips[0],jokerFork],[tips[1],jokerBack]])for(const kmh of [50,80,110])for(const off of [-2,-1,0,1,2]){
    const l=Math.hypot(tip[0]-from[0],tip[1]-from[1]),dx=(tip[0]-from[0])/l,dz=(tip[1]-from[1])/l,what=[kmh+' km/h',off+' m beside the point'].join(', ');
    const c={...car,kind:'gc8',phys:null,spec:null,x:tip[0]-dx*15-dz*off,z:tip[1]-dz*15+dx*off,dir:Math.atan2(dx,-dz),speed:kmh/3.6,steer:0,turn:0,slip:0};
    for(let n=0;n<250;n++){
      const px=c.x,pz=c.z,hit=drive(.01,idle,undefined,false,c);
      assert.ok(hit<kmh/3.6*.4,what+' hits at '+(hit*3.6).toFixed(0)+' km/h');assert.ok(Math.hypot(c.x-px,c.z-pz)<.55,what+' jumps');
      assert.ok(c.speed>1.5,what+' is stopped or thrown back');
    }
  }
});

// Project onto the current route segment, then walk ahead along the actual
// bends. Steering and throttle are ordinary key presses at each physics tick.
// Everyone brakes for the hairpin.
function pilot() {
  // Give the long double cab time to turn through the hairpin.
  const pace=car.kind==='t5'?7:9;
  const segments=route.slice(1).map(([x,z],i)=>{
    const [a,b]=route[i], length=Math.hypot(x-a,z-b);
    return {x:a,z:b,dx:(x-a)/length,dz:(z-b)/length,length};
  });
  let segment=0;
  return ()=>{
    let i=segment,s=segments[i];
    const progress=(car.x-s.x)*s.dx+(car.z-s.z)*s.dz;
    if(progress>=s.length-.45)segment=(segment+1)%segments.length;
    let lead=Math.max(0,progress)+8;
    while(lead>s.length){
      lead-=s.length;
      i=(i+1)%segments.length;
      s=segments[i];
    }
    const x=s.x+s.dx*lead, z=s.z+s.dz*lead;
    const error=wrap(Math.atan2(x-car.x,car.z-z)-car.dir);
    return {forward:car.speed<pace,left:error<-.035,right:error>.035};
  };
}

for(const kind of Object.keys(specs))test('Līgo lap passes each checkpoint in order and crosses the finish: '+kind,t=>{
  t.after(()=>car.kind='golf');car.kind=kind;
  spawn(track);
  assert.deepEqual(route[0],route.at(-1));
  assert.deepEqual(points.at(-1),route[0]);
  const steer=pilot(),start=car.km;
  const length=route.slice(1).reduce((d,[x,z],i)=>d+Math.hypot(x-route[i][0],z-route[i][1]),0);
  const [x,z]=route.at(-1),[u,v]=route.at(-2);
  let next=1,maxOffset=0;
  for(let frame=1;frame<=150/dt;frame++){
    advance(steer());
    const {q,r}=surface();
    assert.equal(r?.k,'raceway',`Left the track before checkpoint ${next}`);
    maxOffset=Math.max(maxOffset,q.d);
    assert.ok(q.d<=r.w/2,`Outside the track by ${q.d-r.w/2} m`);
    if(next<points.length && distance(points[next])<11)next++;
    if(next===points.length && (car.x-x)*(x-u)+(car.z-z)*(z-v)>=0){
      const metres=(car.km-start)*1000;
      assert.ok(distance(route[0])<4);
      assert.ok(Math.abs(metres-length)<length*.02,`Odometer ${metres} m, centre line ${length} m`);
      t.diagnostic(`${next-1} checkpoints, ${metres.toFixed(1)} m in ${(frame*dt).toFixed(2)} s, maximum offset ${maxOffset.toFixed(2)} m`);
      return;
    }
  }
  assert.fail(`Lap timed out after checkpoint ${next-1}`);
});

test('Named road endpoints and measured lengths follow VZD axes',t=>{
  assert.equal(Object.keys(streetLengths).length,46);
  for(const [name,limit] of Object.entries({'Dārza':2,'Ķieģeļu':2,'Galvenā':9,'Raiņa':2,'Saules':2,
     'Skolas':4,'Ganību':2,'Bērzu':5,'Lauku':5,'Vaļņu':12,'Parka':13,'Klusā':.051,'Mazā':.051,'Vaiņodes':42})){
    const street=name+' iela',roads=town.roads.filter(r=>!r.outside&&r.name===street);
    const metres=roads.reduce((sum,r)=>sum+r.p.slice(1).reduce((d,[x,z],i)=>d+Math.hypot(x-r.p[i][0],z-r.p[i][1]),0),0);
    assert.ok(Math.abs(metres-streetLengths[street])<=limit,street+' '+metres);
    t.diagnostic(street+' '+metres.toFixed(1)+' m vs '+streetLengths[street]+' m (including branches)');
  }
  assert.ok(streetStart('Bērzu iela').x>1400);
  assert.ok(streetStart('Lauku iela').z< -1700);
  assert.ok(!town.roads.some(r=>r.name==='Vaiņodes iela'&&r.p.some(([x])=>x>509)));
});

test('One kilometre of active driving at 5, 30, 60 and 144 frames/s',t=>{
  const results=[];
  for(const kind of ['s4','bmw','golf'])for(const fps of [5,30,60,144]){
    car.kind=kind;
    const clock=simulationClock();spawn(track);car.km=0;
    const steer=pilot();
    let measured=0,ticks=0,integral=0,wall=0;
    for(let frame=0;frame<=130*fps;frame++)clock.tick(1000*frame/fps,step=>{
      if(measured>=1000)return;
      wall=frame/fps;
      const {x,z}=car;
      assert.equal(drive(step,{...idle,...steer()}),0);
      measured+=Math.hypot(car.x-x,car.z-z);
      integral+=step*Math.abs(car.speed);ticks++;
    });
    assert.ok(measured>=1000&&measured<1000.11,measured+' m');
    assert.ok(Math.abs(wall-ticks/100)<=1/fps+.00001);
    assert.ok(Math.abs(car.km*1000-measured)<.00001);
    assert.ok(Math.abs(integral-measured)<.00001);
    results.push(ticks);
    t.diagnostic(fps+' fps, '+ticks/100+' s, '+measured.toFixed(3)+' m, '+(3.6*integral*100/ticks).toFixed(2)+' km/h');
    clock.reset();
    clock.tick(9000000,()=>assert.fail('paused time applied'));
  }
  car.kind='golf';
  // Four frame rates for each car.
  for(let i=0;i<results.length;i+=4)assert.equal(new Set(results.slice(i,i+4)).size,1);
});

test('Slow contact, knockdown, follow-through, reverse, settling and restoration',t=>{
  const input={...idle};
  assert.equal(trunks.length,town.trees.length);
  assert.ok(trunks.length>50000);
  assert.ok(breakSpeed({kind:'tree',height:25})>breakSpeed({kind:'tree',height:6}));
  const reset=()=>{restoreObjects();assert.equal(damageCount(),0);assert.ok(!inMotion())};
  for(const kind of ['sign','rail','lamp','fence','hedge','tree']){
    const list=obstacles.filter(o=>o.kind===kind);
    assert.ok(list.length>=100);
    assert.ok(list.every(o=>typeof o.pose==='function'));
    let verified=false;
    for(const o of list.slice(0,200)){
      const x=(o.x+o.x2)/2,z=(o.z+o.z2)/2;
      const dir=o.inv===10000?.25:Math.atan2(o.vz,o.vx);
      const ux=Math.sin(dir),uz=-Math.cos(dir);
      const gap=2.12+o.radius+.085;
      if([gap-1.23,gap,gap+1.23].some(d=>blocked(x-ux*d,z-uz*d,.89)))continue;
      if([0,-1,-2].some(d=>blocked(x-ux*d,z-uz*d,.89,false,false)))continue;
      const approach=(speed,back=false)=>{
        Object.assign(car,{x:x-ux*gap,z:z-uz*gap,speed:back?-speed:speed,
           dir:back?wrap(dir+Math.PI):dir,slip:0,steer:0,km:0});
        for(let i=0;i<150;i++){
          const hit=drive(.01,input,0);
          if(hit)return hit;
        }
        return 0;
      };
      const slow=approach(Math.min(1.7,.93*breakSpeed(o)));
      if(!slow||damageCount()||car.speed>=0){reset();continue}
      const saved=o.tree&&treeStands(o.tree);
      const hit=approach(23);
      if(!hit||!o.down||car.speed<=0){reset();continue}
      assert.ok(car.speed<23&&inMotion()&&damageCount()>0);
      assert.ok(takeHits().some(h=>h.kind===kind));
      advanceImpacts(.09);showImpacts();
      assert.ok(o.angle>0&&o.angle<1.6);
      if(saved){
        updateTrees(x,z);
        assert.notDeepEqual(treeStands(o.tree),saved);
        updateTrees(x+500,z);updateTrees(x,z);
        assert.notDeepEqual(treeStands(o.tree),saved);
      }
      advanceImpacts(8);showImpacts();
      assert.ok(!inMotion()&&o.angle>1);
      if(occupied(x,z,.15)){reset();continue}
      for(let i=0;i<120&&(car.x-x)*ux+(car.z-z)*uz<.15;i++)drive(.01,input,0);
      if((car.x-x)*ux+(car.z-z)*uz<0){reset();continue}
      reset();
      if(saved){updateTrees(x,z);assert.deepEqual(treeStands(o.tree),saved)}
      assert.ok(!o.down&&occupied(x,z,.15));
      const reverse=approach(8.7,true);
      if(kind==='sign')assert.ok(reverse>0&&o.down&&car.speed<0);
      reset();verified=true;break;
    }
    assert.ok(verified,kind);
    t.diagnostic(kind+' · '+list.length+' obstacle records');
  }
});
test('Errands start, count, forgive a short stop and finish in order',()=>{
  const e=errands(),at=(m,speed=0,off=0)=>({x:m.x+off,z:m.z,speed});
  assert.equal(e.step(1,at(missions[0])),'','nothing before the start');
  e.start(0,true);
  assert.equal(e.step(1,{x:0,z:0,speed:0}),'');assert.equal(e.time,0,'the clock waits for the first move');
  for(let i=0;i<40;i++)e.step(.5,{x:0,z:0,speed:12});
  assert.equal(e.time,20);
  assert.equal(e.step(.1,at(missions[0],9)),'','driving through is not enough');
  assert.equal(e.step(.1,at(missions[0])),'stop');
  assert.equal(e.step(.1,at(missions[0],4)),'leave');assert.equal(e.hold,0);
  const finish=()=>{for(let i=0;i<200;i++)if(e.step(.1,at(missions[e.i]))==='done')return true;return false};
  const time=e.time;
  assert.ok(finish());assert.equal(e.time,time,'smoking does not cost time');
  assert.ok(e.next());assert.equal(e.i,1);assert.ok(finish());assert.equal(e.next(),false);
  assert.equal(e.total,time);e.stop();assert.equal(e.step(1,at(missions[0])),'');
});
test('Home screen steps fit the browser that is open',()=>{
  const iphone='Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) ',android='Mozilla/5.0 (Linux; Android 15; Pixel 8';
  assert.equal(platform(iphone+'Version/18.5 Mobile/15E148 Safari/604.1',5),'apple');
  assert.equal(platform('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Version/18.5 Safari/605.1.15',5),'apple','iPad');
  assert.equal(platform(iphone+'Mobile/15E148 Instagram 390.0',5),'apple-inside');
  assert.equal(platform(android+') AppleWebKit/537.36 Chrome/143.0 Mobile Safari/537.36',5),'android');
  assert.equal(platform(android+'; wv) AppleWebKit/537.36 Version/4.0 Chrome/143.0 Mobile [FBAN/FB4A]',5),'android-inside');
});
test('The list of updates is complete and newest first',()=>{
  const order=updates.map(u=>u.version.split('.').reduce((a,b)=>a*1000+ +b,0));
  assert.deepEqual(order,[...new Set(order)].sort((a,b)=>b-a));
  for(const u of updates){
    assert.ok(u.title.trim()&&u.changes.length);
    for(const group of u.changes)assert.ok(group.length>1&&group.every(c=>c.trim()),u.version);
    for(const r of u.numbers||[])assert.equal(r.length,3);
  }
});
test('Sixteen friends start without standing in each other',()=>{
  for(let i=0;i<missions.length;i++){
    spawn(from(i,places[0]));const line=lineUp(16);
    assert.equal(line.length,16,'start '+i);
    line.forEach(([x,z,dir],a)=>{
      assert.ok(!blocked(x,z)&&closest(x,z).d<3,'place '+a);
      for(const [u,v] of line.slice(0,a))assert.ok(Math.hypot(x-u,z-v)>4.9,'start '+i+' place '+a);
    });
  }
});
test('Errand places are on open road and can be reached by car',()=>{
  const start=places[0];
  for(let i=0;i<missions.length;i++){
    const m=missions[i];
    for(const p of [m,m.pickup].filter(Boolean)){const q=closest(p.x,p.z);assert.ok(q.d<2&&!blocked(p.x,p.z,2),p.name)}
    spawn(from(i,start));
    assert.ok([-1.12,0,1.12].every(d=>!blocked(car.x+d*Math.sin(car.dir),car.z-d*Math.cos(car.dir))),'start '+i);
    if(i){const o=from(i);assert.ok(Math.hypot(car.x-o.x,car.z-o.z)<NEAR)}
    // Who waits there is made at the first visit, with a name painted on a canvas.
    globalThis.document={createElement:()=>({getContext:()=>context})};
    try{for(const p of [missions[i].pickup,missions[i]].filter(Boolean)){Object.assign(car,{x:p.x,z:p.z});showErrand(.1,p,p.icon,car,700)}}finally{delete globalThis.document}
  }
  showErrand(.1,-1,'',car,700);
  // Flood the open ground, two metres at a time, with room for a whole car.
  const step=2,seen=new Set(),key=(x,z)=>x*100003+z,cell=p=>[Math.round(p.x/step),Math.round(p.z/step)];
  spawn(start);
  const wanted=new Set(missions.flatMap(m=>[m,m.pickup].filter(Boolean)).map(m=>key(...cell(m)))),queue=[cell(car)];seen.add(key(...queue[0]));
  for(let n=0;n<queue.length&&wanted.size;n++){
    const [a,b]=queue[n];wanted.delete(key(a,b));
    for(const [i,j] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const x=a+i,z=b+j,k=key(x,z);if(seen.has(k))continue;seen.add(k);
      const q=closest(x*step,z*step);
      if(q.s&&q.s.r.w>=3.5&&q.d<q.s.r.w/2+1&&!blocked(x*step,z*step,1.2))queue.push([x,z]);
    }
  }
  assert.equal(wanted.size,0,'every errand is connected to the start by road');
});

test('The clock turns day into night and back',()=>{
  const {sky,setHour,beams,air,nightUniforms}=nightSky,state=nightUniforms.nightState.value;
  for(const h of [7.5,13,19]){setHour(h);assert.deepEqual([sky.night,sky.warm,sky.ambient],[0,0,1],'day at '+h)}
  for(const h of [21,23.9,0,5.5]){setHour(h);assert.equal(sky.night,1,'night at '+h);assert.equal(state[2],1,'lamps at '+h)}
  setHour(20);assert.ok(sky.night>.3&&sky.night<.7&&sky.warm>.8);
  setHour(-1);assert.equal(sky.hour,23);
  let last=0;for(let h=19;h<=21;h+=.05){setHour(h);assert.ok(sky.night>=last&&sky.night-last<.05);last=sky.night}
  const pose={x:1,y:2,z:3,dir:0,pitch:0};
  setHour(22);beams([pose,{...pose,on:false},pose,pose,pose]);assert.equal(state[1],3);
  assert.ok(Math.abs(state[14]-.85)<1e-5&&state[18]===-1,'the beam starts at the nose and points ahead');
  beams([{...pose,kind:'t5'}]);
  assert.ok(Math.abs(state[13]-2.956)<1e-5&&Math.abs(state[14]-.623)<1e-5&&Math.abs(state[19]-.771)<1e-5);
  assert.ok(state.every(Number.isFinite)&&!Number.isNaN(state[0]));
  setHour(13);beams([pose]);assert.equal(state[1],0,'no beams by day');
});
test('Street lamps light the road, and a felled one goes out',()=>{
  const {lampHeads,setHour,tendLamps,lampLight,sky}=nightSky;
  assert.ok(lampHeads.length>300);
  for(const l of lampHeads)if(l.o.kind!=='shop')assert.ok(l.o?.kind==='lamp'&&l.y-H(l.o.x,l.o.z)>4&&Math.hypot(l.x-l.o.x,l.z-l.o.z)<2);
  assert.equal(tendLamps(),false,'nothing to do by day');
  setHour(23);assert.equal(tendLamps(),true);assert.equal(tendLamps(),false);
  const lit=lampHeads.filter(l=>lampLight(l.x,l.z)>.5).length;assert.equal(lit,lampHeads.length);
  const roundabout=lampHeads.filter(l=>Math.hypot(l.o.x-island.x,l.o.z-island.z)<26&&l.o.kind==='lamp');
  assert.equal(roundabout.length,5);
  for(const {o,x,z} of roundabout){
    const q=closest(o.x,o.z,true);
    assert.ok(q.d>q.s.r.w/2&&lampLight(x,z)>.5);
  }
  const lone=lampHeads.reduce((best,l)=>{const d=Math.min(...lampHeads.map(o=>o===l?1e9:Math.hypot(o.x-l.x,o.z-l.z)));return d>best[0]?[d,l]:best},[0,null])[1];
  const before=lampLight(lone.x,lone.z);
  lone.o.down=true;assert.equal(tendLamps(),true);assert.ok(lampLight(lone.x,lone.z)<before*.3);
  lone.o.down=false;assert.equal(tendLamps(),true);assert.equal(lampLight(lone.x,lone.z),before);
  setHour(13);assert.equal(sky.night,0);
});

test('Golf tail and brake halos follow the tilted chassis and the active bulb',()=>{
  const {setHour,nightDrive}=nightSky,scene=new Scene(),chassis=new Scene();
  const draw=nightDrive(scene,()=>0,()=>chassis),camera={position:{x:0,z:9}};
  const me={kind:'golf',x:0,z:0,dir:0,braking:false};
  const pos=scene.children.at(-1).geometry.attributes.position;
  chassis.position.y=.2;
  chassis.rotation.z=.08;
  setHour(23);
  try{
    draw(camera,700,me,0,[]);
    const y=pos.getY(0);
    assert.ok(y>.88&&y<.93&&pos.getY(1)>y+.09);
    const spacing=()=>(pos.getX(1)-pos.getX(0))/Math.cos(chassis.rotation.z);
    assert.ok(Math.abs(spacing()-1.262)<.005);
    me.braking=true;
    draw(camera,700,me,0,[]);
    assert.ok(pos.getY(0)>y+.10&&pos.getY(0)<y+.14);
    assert.ok(Math.abs(spacing()-1.228)<.005);
  }finally{setHour(13)}
});

test('Every car has its lamps on its own body',()=>{
  for(const {id} of garage){
    assert.ok(placed.includes(id),id+' has no place in src/lamp-places.js, measure it with tools/lamp_places.js');
    const size=dimensions[id];
    for(const [name,[w,h,d]] of Object.entries(lampPlaces(id))){
      assert.ok(w>.42&&w<.9&&h>.5&&h<1.3&&d>1.45&&d<3,id+' '+name);
      if(size)assert.ok(w<size.half&&d<(name==='head'?size.front:size.rear),id+' '+name+' is outside the car');
    }
  }
  const {setHour,nightDrive}=nightSky,scene=new Scene(),chassis=new Scene(),draw=nightDrive(scene,()=>0,()=>chassis),pos=scene.children.at(-1).geometry.attributes.position;
  setHour(23);
  try{
    draw({position:{x:0,z:-9}},700,{kind:'golf',x:0,z:0,dir:0,braking:false},0,[]);
    assert.ok(Math.abs(pos.getZ(0)+1.936)<1e-4&&Math.abs(Math.abs(pos.getX(0))-.624)<1e-4,'the halo sits in the headlamp');
  }finally{setHour(13)}
});

test('A ghost replay carries no headlights',()=>{
  const {setHour,nightDrive,nightUniforms}=nightSky,state=nightUniforms.nightState.value,scene=new Scene();
  const draw=nightDrive(scene,H),camera={position:{x:0,y:3,z:9}},me={x:0,z:0,dir:0,braking:false},at=z=>({x:0,z,dir:0,braking:false});
  setHour(23);
  draw(camera,700,me,0,[]);assert.equal(state[1],1);
  draw(camera,700,me,0,[{...at(-8),ghost:true}]);assert.equal(state[1],1,'ghost');
  draw(camera,700,me,0,[{...at(-8),ghost:true},at(-20)]);assert.equal(state[1],2);
  assert.ok(Math.abs(state[22]+22.15)<1e-3||Math.abs(state[20+2]+20+2.15)<1e-3,'the real car has the second beam');
  // The nearest cars light the road, whatever their place in the list, and one that drives away takes its beam along.
  const rows=()=>Array.from({length:state[1]-1},(_,i)=>Math.round(-state[(5+i*2)*4+2])),crowd=[90,20,70,170,40,60,30,80].map(d=>at(-d));
  draw(camera,700,me,0,crowd);const lit=rows();assert.deepEqual(lit,[22,32,42,62,72].slice(0,lit.length));assert.ok(lit.length>0);
  draw(camera,700,me,0,[at(-50)]);assert.deepEqual(rows(),[52]);draw(camera,700,me,0,crowd,false);assert.equal(Math.round(-state[14]),22,'without the lights of the car itself');
  setHour(13);draw(camera,700,me,0,[]);assert.equal(state[1],0);
});
test('Kings has two through lanes, open to the T5 from both P114 entrances',()=>{
  const roof=town.buildings.find(b=>b.i===kings.canopy),shop=town.buildings.find(b=>b.i===kings.store);
  assert.ok(blocked(shop.x,shop.z)&&!blocked(roof.x,roof.z,.5));
  assert.ok(blocked(...spot(kings,2.6,0),.1),'pump island');
  assert.ok(blocked(...spot(kings,3,-28.08),.1),'price board');
  assert.ok(!nearShop(135.6,618.4),'no refuelling at the old location');
  for(const u of [0,5.8]){
    const stop=spot(kings,u,0);
    assert.ok(nearShop(...stop)===kings&&inside(...spot(kings,u+.35,0),roof.p));
    const path=[[-14,20.4],[-5.2,13.3],[u-1,9],[u,5],[u,-15],[u-1,-21],[-4.1,-26.6],[-13.6,-34.7]]
      .map(p=>spot(kings,...p));
    for(let i=1;i<path.length;i++){
      const [x,z]=path[i-1],[a,b]=path[i],dir=Math.atan2(a-x,z-b);
      for(let j=0;j<=32;j++){
        const X=x+(a-x)*j/32,Z=z+(b-z)*j/32;
        for(const heading of [dir,dir+Math.PI])assert.ok(!carBlocked(X,Z,heading,'t5'),'lane '+u+' segment '+i+' at '+j);
        assert.equal(surface({x:X,z:Z}).type,0,'paving '+u+' segment '+i+' at '+j);
      }
    }
  }
});
test('Workshops and filling stations are open, solid and reachable by car',()=>{
  assert.deepEqual(services.map(s=>s.id),['turbo','gatis','degviela','placis1','placis2','placis3','krasotava','garazas','riepas']);
  for(const [i,s] of services.entries()){
    assert.equal(nearShop(s.x,s.z),s);assert.equal(nearShop(s.x+s.r+1,s.z),undefined);
    assert.ok(!blocked(s.x,s.z,1.3),s.name+' middle');
    // A car fits where it is meant to stand and can come in along its heading or from the road.
    for(const v of s.id==='gatis'?[-11,-8,-5,-2,0,1.2]:[-11,-6,0,1.2])
      assert.ok(!blocked(...spot(s,0,v),1.2),s.name+' lane '+v);
    const road=closest(s.x,s.z,false,r=>!s.drives?.includes(r.i));
    assert.ok(road.d-road.s.r.w/2>s.r,s.name+' is off the road');
    Object.assign(car,{x:s.x,z:s.z});assert.equal(surface().type,0,s.name+' is paved');
    for(const [x,z] of s.walls.flat())assert.ok(blocked(x,z,.3)&&lotAt(x,z),s.name+' wall');
    assert.ok(!s.instead||!town.buildings.some(b=>b.i===s.instead),s.name+' takes the place of the mapped garage');
    assert.ok(town.trees.every(([x,z])=>!lotAt(x,z)),s.name+' trees');
    // Neighbours may stand close, but nothing reaches into the lot.
    for(const b of town.buildings){
      if(b.i===s.store||b.i===s.canopy||Math.hypot(b.x-s.x,b.z-s.z)>80)continue;
      for(let u=-12;u<=12;u++)for(let v=-12;v<=12;v++)if(lotAt(...spot(s,u,v))===s)assert.ok(!inside(...spot(s,u,v),b.p),s.name+' building '+b.i);
      for(const [x,z] of b.p)assert.ok(!lotAt(x,z),s.name+' corner of building '+b.i);
    }
    for(const m of missions)assert.ok(Math.hypot(m.x-s.x,m.z-s.z)>35);
    for(const o of services.slice(0,i))assert.ok(Math.hypot(o.x-s.x,o.z-s.z)>300||s.id.startsWith('d')||o.id.startsWith('d')||s.id==='krasotava'||s.id==='garazas'||(s.id==='riepas'||s.id.startsWith('p'))&&Math.hypot(o.x-s.x,o.z-s.z)>90,o.name+' '+s.name);
    for(const l of lampsOf(s))assert.ok(lotAt(l.x,l.z)&&l.y>2);
  }
  const step=2,key=(x,z)=>x*100003+z,cell=p=>[Math.round(p.x/step),Math.round(p.z/step)],seen=new Set();
  spawn(places[0]);const wanted=new Set(services.map(s=>key(...cell(s)))),queue=[cell(car)];seen.add(key(...queue[0]));
  for(let n=0;n<queue.length&&wanted.size;n++){
    const [a,b]=queue[n];wanted.delete(key(a,b));
    for(const [i,j] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const x=a+i,z=b+j,k=key(x,z);if(seen.has(k))continue;seen.add(k);
      const q=closest(x*step,z*step);
      if((lotAt(x*step,z*step,1.5)||q.s&&q.s.r.w>=3.5&&q.d<q.s.r.w/2+1)&&!blocked(x*step,z*step,1.2))queue.push([x,z]);
    }
  }
  assert.equal(wanted.size,0,'every service is connected to the start');
  let triangles=0;
  // The wreck has two simpler shapes for a distance. Only one of the three is ever drawn, the others are on no layer.
  for(const {group} of yard.sites)group.traverse(o=>{const g=o.geometry;if(g){assert.ok(g.attributes.position.array.every(Number.isFinite));if(o.layers.mask)triangles+=(g.index?.count??g.attributes.position.count)/3}});
  assert.ok(triangles<150000,'triangles '+triangles);
  // Parked cars appear one by one, inside the outlines that stop a car.
  for(const s of services.filter(s=>s.id.startsWith('placis')||s.id==='turbo')){
    // A visit to H.G. can already start loading the nearby lot.
    const site=yard.sites.find(x=>x.shop===s),n=site.sale.length;
    assert.equal(site.wait.length+site.autos.length,n);
    if(s.id==='turbo')assert.deepEqual(site.wait.map(({kind})=>kind),['bmw','bmw']);
    else {assert.equal(n,baysOf(s).length);assert.equal(n,9)}
    if(s.id==='placis3')assert.ok(blocked(...spot(s,4.15,8.4),.9),'the sixth bay is occupied');
    globalThis.document={createElement:()=>({getContext:()=>context})}; // the police car draws its own stickers
    try{
      yard.update(.1,s.x,s.z,0,s.id);
      if(s.id==='turbo')assert.equal(site.cars.length,2,'both BMWs on arrival from the map');
      else for(let i=0;i<9999&&site.cars.length<n;i++)yard.update(.1,s.x,s.z,0,s.id); // each in small steps
    }finally{delete globalThis.document}
    const cars=site.cars;assert.equal(cars.length,n);assert.equal(site.wait.length,0);
    assert.ok(cars.every(o=>o.parent===site.group));
    for(const o of cars)assert.ok(blocked(...spot(s,o.position.x,-o.position.z),1)&&!blocked(...spot(s,o.position.x,-o.position.z-4),.9),s.name);
  }
  yard.setDyno(true,30);yard.update(.1,services[1].x,services[1].z,1,'gatis');yard.setDyno(false);yard.setGatis(false);yard.hide();
});
test('A car lot is fenced off with its cars covered until its boss is beaten',t=>{
  const s=services.find(s=>s.id==='placis2'),site=yard.sites.find(x=>x.shop===s),lamps=()=>site.lights.material,lit=lamps(),fence=lotFences.find(f=>f.shop===s);
  globalThis.document={createElement:()=>({getContext:()=>context})};t.after(()=>delete globalThis.document);
  // Each car is built in small steps.
  const has=n=>{for(let i=0;i<60||i<9999&&site.cars.length<n;i++)yard.update(.1,s.x,s.z,0,'');return site.cars.length===n};
  yard.setShut(['placis2']);assert.ok(site.barred&&lamps()!==lit&&has(0)&&!site.ring.visible,'covered, dark and without a ring');
  let triangles=0;for(const {geometry:g} of site.barred){assert.ok(g.attributes.position.array.every(Number.isFinite));triangles+=(g.index?.count??g.attributes.position.count)/3}
  t.diagnostic('fence and covers '+triangles);assert.ok(triangles<30000);
  // From every side the fence stops a car; whoever is put down inside may leave, and then it is shut behind him.
  const at=(u,v)=>spot(s,u,v),line=[[0,-11],[8,-11],[11.6,0],[-11.6,-5],[0,11.75]];
  assert.ok(!blocked(...at(0,-11),.9));fence.shut=true;fence.step(...at(0,-16));for(const p of line)assert.ok(blocked(...at(...p),.9),p.join());
  fence.step(...at(0,0));assert.ok(!blocked(...at(0,-11),.9));fence.step(...at(0,-12));assert.ok(!blocked(...at(0,-11),.9));fence.step(...at(0,-15));assert.ok(blocked(...at(0,-11),.9));
  fence.shut=false;fence.step(...at(0,-15));for(const p of line.slice(0,4))assert.ok(!blocked(...at(...p),.9),'open again');
  yard.setShut([]);assert.ok(!site.barred&&lamps()===lit&&has(7),'the cars stand there');yard.hide();
});
test('The four garages let every car in and stop one that is taken',()=>{
  const s=services.find(s=>s.id==='garazas');
  assert.ok(gates.length===row.count&&gates.every(g=>g.open));
  for(let i=0;i<row.count;i++)for(const {id} of garage){
    const u=row.middle(i),fits=(v,dir)=>!carBlocked(...spot(s,u,v),dir,id);
    for(const nose of [true,false]){
      const dir=s.dir+(nose?0:Math.PI),end=seat(id,nose);
      for(let v=-6;v<=end;v+=.25)assert.ok(fits(v,dir),id+' garage '+(i+1)+' at '+v);
      const g=gates[i];g.open=false;assert.ok(fits(end,dir)&&!fits(row.door,dir),id+' behind a shut door');g.open=true;
    }
    assert.deepEqual([atRow(...spot(s,u,8)).i,inRow(...spot(s,u,8)),inRow(...spot(s,u,1.5))],[i,true,false]);
  }
  const {boxes}=yard,look=i=>boxes.cars[i]?.group,run=(n,v,...cars)=>{for(let k=0;k<n||k<9999&&!cars.every(look);k++)yard.update(.1,...spot(s,row.middle(2),v),0,'')};
  boxes.set([{kind:'golf',color:'#6da31c',rust:0},{kind:'t5',away:true},null,{kind:'bora',nose:true,rust:0}]);
  run(20,-14,0,3);assert.ok(look(0)&&look(3)&&![1,2].some(look)&&boxes.amount.every(a=>a===0));
  for(const [i,kind,nose] of [[0,'golf',false],[3,'bora',true]])assert.ok(Math.abs(-look(i).position.z-seat(kind,nose))<1e-6&&Math.abs(look(i).position.x-row.middle(i))<1e-6);
  run(20,-2);assert.deepEqual([...boxes.amount],[0,0,1,0],'the door ahead opens');
  boxes.hold=[1,0,0,0];run(20,-2);assert.deepEqual([...boxes.amount],[1,0,0,0]);boxes.hold=null;
  const old=look(0);boxes.set([{kind:'golf',color:'#c23a79',rust:0},null,null,null]);assert.ok(!look(0)&&!look(3));run(20,-14,0);assert.ok(look(0)&&look(0)!==old,'a new colour, a new car');
  // A visit must not build the cars and their shaders again: that stopped the picture every time.
  const kept=look(0);run(3,-300);assert.ok(!look(0),'out of the scene when nobody can see it');run(3,-14);assert.equal(look(0),kept,'the same model waits');
  run(1,400);assert.ok(!look(0),'nothing is kept far away');
});
for(const [kind,model,name,[width,height,length],base] of [
  ['e91',touring,'BMW E91',[1.817,1.418,4.527],2.76],
  ['e46t',estate,'BMW E46 Touring',[1.739,1.409,4.478],2.725],
  ['a4',b6Avant,'Audi A4 B6 Avant',[1.766,1.428,4.544],2.65],
  ['s4',avant,'Audi S4 Avant',[1.733,1.396,4.488],2.607],
  ['audi80',eighty,'Audi 80 quattro',[1.695,1.408,4.482],2.597],
  ['passat',saloon,'VW Passat',[1.746,1.462,4.703],2.703],
  ['b6',rotten,'VW Passat B6',[1.820,1.497,4.774],2.709],
  // The one for sale has a bare roof, the one of the police is as high as the bar on it.
  ['superb',liftback,'Škoda Superb',[1.864,1.469,4.869],2.841],
  ['superb',chase,'Škoda Superb',[1.864,1.563,4.869],2.841]])
test(`${name}: a ${{audi80:'saloon',passat:'saloon',superb:'liftback'}[kind]||'touring'} of the right size`,t=>{
  assert.ok(garage.some(g=>g.id===kind));assert.equal(model.group.name,name);
  let triangles=0,behind=0;const lo=[9,9,9],hi=[-9,-9,-9],v=model.group.position.clone();
  model.group.updateMatrixWorld(true);
  model.group.traverse(o=>{const g=o.geometry;if(!g)return;const p=g.attributes.position;
    assert.ok(p.array.every(Number.isFinite));assert.ok(!g.attributes.normal||g.attributes.normal.array.every(Number.isFinite));
    triangles+=(g.index?.count??p.count)/3;
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);
      // The mirrors reach out further than the factory width, and an aerial further than the height.
      if(v.y>.3&&v.y<.85)for(const k of [0,2]){lo[k]=Math.min(lo[k],v.getComponent(k));hi[k]=Math.max(hi[k],v.getComponent(k))}
      if(Math.abs(v.x)>.3)hi[1]=Math.max(hi[1],v.y);
      if(o.userData.hull&&v.y>1.25&&v.z>1.7)behind++;
    }});
  t.diagnostic(`${kind} ${Math.round(triangles)} triangles, ${(hi[0]-lo[0]).toFixed(3)} x ${hi[1].toFixed(3)} x ${(hi[2]-lo[2]).toFixed(3)} m`);
  assert.ok(triangles<60000);assert.ok(['audi80','passat','superb'].includes(kind)?!behind:behind>10,'only an estate has its roof reach the tail');
  assert.ok(Math.abs(hi[0]-lo[0]-width)<.08&&Math.abs(hi[1]-height)<.03&&Math.abs(hi[2]-lo[2]-length)<.06);
  assert.ok(Math.abs(model.axles[1]-model.axles[0]-base)<.001);
  model.update(.02,12,.3,true,false,0,1);model.dispose();
});
test('Race routes run on open paved road and have room for everyone',()=>{
  assert.deepEqual(Object.keys(routes),races.map(r=>r.route));
  for(const r of Object.values(routes)){
    const drag=races.find(x=>x.route===r.id).drag;
    assert.ok(drag?r.length===402:r.length>=1200&&r.length<=8700,r.id+' '+r.length);
    // Straight, and a drag needs as much road again to stop.
    // Drags 7 has its one bend in the first 60 m, where they are still slow: from 60 m on it is as straight as the others up to the finish.
    const late=r.id==='tomasa-drags',from=r.first+(late?30:0),to=late?r.last+1:r.track.length;
    if(drag)for(let i=from;i<to;i++)assert.ok(Math.abs(wrap(r.heading(i)-r.heading(from)))<.12,r.id+' bends at '+i);
    r.track.forEach(([x,z],i)=>{
      const q=closest(x,z);
      // Where a street ends in a wider one, the last point may already lie on the wide one. So may the first ones after a lane.
      // The yard of the old station is asphalt, but no street. The one of Alus skrējiens is crossed slantwise, for a few metres on its gravel.
      assert.ok((q.d<1||q.d<q.s.r.w/2-3||r.gravel&&(q.d<q.s.r.w/2-2||surface({x,z}).type===0||r.id==='gatis2'&&surface({x,z}).type===1))&&(r.gravel||!q.s.r.dirt)&&!blocked(x,z,1.2),r.id+' point '+i);
      if(i)assert.ok(Math.hypot(x-r.track[i-1][0],z-r.track[i-1][1])<2.01);
    });
    assert.equal(r.gates.at(-1).i,r.last);
    r.gates.forEach((g,k)=>assert.ok(g.i>(k?r.gates[k-1].i:r.first)));
    const grid=r.grid(3);assert.equal(grid.length,3,r.id);
    grid.forEach((a,i)=>{
      assert.ok([-1.12,0,1.12].every(d=>!blocked(a.x+d*Math.sin(a.dir),a.z-d*Math.cos(a.dir))),r.id+' grid '+i);
      for(const b of grid.slice(0,i))assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>2.8,r.id); // side by side on a gravel road of five metres
    });
  }
  assert.equal(new Set(Object.values(routes).map(r=>r.p[0].join()+r.p.at(-1).join())).size,races.length-2); // Drags 1 is there twice, and Eduards drives radars2
});
test('A plan can have its flags put by hand, the same ones in every lap',()=>{
  const base={name:'',about:'',via:[[36.41,-626.16],[134.25,-601.75],[323,-527],[384,-698],[137,-740],[36.41,-626.16],[134.25,-601.75]],skip:0,length:920,laps:3},r=routeOf({...base,gates:[150,610]});
  assert.deepEqual(r.gates.map(g=>(g.i-r.first)*2),[150,610,920,1070,1530,1840,1990,2450,2760]);assert.equal(r.gates.at(-1).i,r.last);
  const once=routeOf({...base,laps:0,length:900,gates:[300]});assert.deepEqual(once.gates.map(g=>(g.i-once.first)*2),[300,900]);
});
test('A race may go over gravel where its plan says so, and the opponents slow down there',()=>{
  const plan={id:'dzirnavas',name:'Kalētu grants',about:'',via:[[-244.16,-131.29],[-298.44,62.41],[-1442.68,1350]],skip:22,length:1904},r=routeOf({...plan,gravel:true});
  const share=r.rough.slice(r.first,r.last+1).filter(Boolean).length/(r.last-r.first);
  assert.ok(r.length===1904&&share>.75&&share<.87,r.length+' '+share);
  assert.ok(Math.hypot(r.track[r.last][0]+1372,r.track[r.last][1]-1308)<3);
  r.track.forEach(([x,z],i)=>assert.ok(closest(x,z).d<1&&!blocked(x,z,1.2),'point '+i));
  assert.equal(r.grid(3).length,3);assert.deepEqual(Object.values(routes).filter(q=>q.rough).map(q=>q.id).sort(),['baznicas','dubults','dubults2','eriks2','garnizons','gatis','gatis2','grants1','grants2','kingu','klavs2','klavs3','komandants','mineralu','paplaka','radars4','valnu','varti','zalu']);
  const was=routes.dzirnavas,time=q=>{routes.dzirnavas=q;restoreObjects();const g=race({id:'dzirnavas',snow:false,seed:7,player:car}),p=far();let steps=0,grass=0;
    while(g.cars.some(c=>c.track.time===null)&&steps<20000){g.step(.01,p);if(++steps%20===0)grass+=g.cars.filter(c=>c.track.time===null&&surface(c.car).type===2).length}
    takeHits();assert.ok(!grass,'on the grass '+grass);return g.cars[0].track.time};
  try{const t=time(r);assert.ok(t>50&&t<80,'time '+t)}finally{routes.dzirnavas=was;restoreObjects()}
});
const far=()=>({...car,x:-1400,z:-2400,speed:0,slip:0,dir:0,spec:specs.bmw,kind:'bmw'});
test('Every opponent finishes every route by himself, in summer and in winter',t=>{
  for(const {id,drag,out} of races)if(!out)for(const snow of [false,true]){
    restoreObjects();
    const r=race({id,snow,seed:7,player:car}),p=far();let steps=0;const from=performance.now();
    while(r.cars.some(c=>c.track.time===null)&&r.state!=='done'&&steps<60000){r.step(.01,p);advanceImpacts(.01);steps++}
    takeHits();
    for(const c of r.cars){
      assert.ok(c.track.time>(drag?10:30)&&c.track.time<(drag?40:Math.max(300,routes[id].length/(routes[id].gravel?13:15))),id+' '+c.id+(snow?' snow ':' ')+c.track.time);
      assert.ok(Number.isFinite(c.car.x+c.car.z+c.car.speed));
    }
    assert.equal(r.result,null,'waits for the player');
    t.diagnostic(id+(snow?' snow ':' ')+r.cars.map(c=>c.id+' '+c.track.time.toFixed(1)+' s').join(', ')+', '+((performance.now()-from)/steps*1000).toFixed(0)+' us a step');
  }
  restoreObjects();
});
test('Opponents cut the rounded corners: their line stays on the asphalt, never turns back and uses the inside of a junction',()=>{
  for(const {id,drag} of races)if(!drag){
    const r=routes[id],l=racingLine(r);let loose=0;
    for(let i=r.first;i<=r.last;i++){
      assert.ok(l.bend[i]<.2,id+' '+i+' bends '+l.bend[i]);
      // On a course with gravel in it they may cut over gravel (1), never over grass. Through the narrow lanes the inner wheels
      // may be .4 m over the edge, see CUT in rivals.js, and no further.
      const side=r.lanes?.4:.8;if([-side,side].some(s=>surface({x:l.x[i]+l.cx[i]*s,z:l.z[i]+l.cz[i]*s}).type>(r.gravel?1:0)))loose++;
    }
    assert.ok(loose<3*Math.max(r.laps||1,r.length/4500),id+' '+loose); // a gravel drive may touch the very edge at a point, once more in every lap and on a long way
  }
  // The corner of Parka and Brīvības iela, once in each direction: metres from the junction to the line.
  for(const id of ['diena1','gatis3']){
    const l=racingLine(routes[id]);let d=Infinity;for(let i=0;i<l.x.length;i++)d=Math.min(d,Math.hypot(l.x[i]-401.8,l.z[i]+1168.9));
    assert.ok(d>8,id+' '+d);
  }
});
test('A rival drives by how the player does: far behind he gets engine, grip and calm, far ahead he waits, and beside him he has none of it',()=>{
  assert.deepEqual([0,-5,-60,-400,8,26.5,45,120].map(m=>Math.abs(pushOf(m,1000))),[0,.0625,1,1,0,.5,1,1]);assert.ok(pushOf(-400,1000)>0&&pushOf(400,1000)<0);
  assert.equal(pushOf(-400,0),0,'the finish is decided without help');assert.ok(pushOf(400,0)>-1e-9);
  const power=c=>Math.max(...c.spec.engine.torque.map(q=>q[1]));
  // The player is carried along the road at a steady distance from the opponent.
  const at=(id,metres,level)=>{
    restoreObjects();const r=race({id,snow:false,seed:7,player:car,level}),p={...car,...r.grid,speed:0},c=r.cars[0],from=[power(c.car),c.car.spec.tyre.grip];
    for(let i=0;i<2500;i++){const k=Math.max(r.route.first,Math.min(r.route.last,c.pilot.index+metres/2)),[x,z]=r.route.track[k];if(r.state==='run')Object.assign(p,{x,z,dir:r.route.heading(k),speed:20});r.step(.01,p)}
    takeHits();return [power(c.car)/from[0],c.car.spec.tyre.grip/from[1],c.pilot.push];
  };
  const near=(a,b)=>a.forEach((v,i)=>assert.ok(Math.abs(v-b[i])<.01,a+' / '+b));
  for(const level of ['viegli','normali','gruti']){const {chase}=levels[level];for(const id of ['barons','diena1'])near(at(id,100,level),[1+chase.power,1+chase.grip,1])}
  assert.ok(at('barons',-200,'normali')[0]<1);assert.ok(at('barons',-200,'gruti')[0]>at('barons',-200,'normali')[0],'the hardest level waits least');
  near(at('ligo',100,'normali'),[1,1,0]);restoreObjects();
});
test('A rival fights for his place: he closes the inside of a bend, dives into it himself, and alone he keeps to his line',()=>{
  // Another car is carried along the road at a steady distance from the opponent; what does he do, and to which side?
  const moves=(id,metres,snow=false)=>{
    restoreObjects();const r=race({id,snow,seed:7,player:car}),p={...car,...r.grid,speed:0},c=r.cars[0],seen=new Set();let steps=0;
    for(let i=0;i<9000&&r.state!=='done';i++){
      const k=Math.max(r.route.first,Math.min(r.route.last,c.pilot.index+Math.round(metres/2))),[x,z]=r.route.track[k];
      if(r.state==='run')Object.assign(p,{x,z,dir:r.route.heading(k),speed:c.car.speed});
      r.step(.01,p);takeHits();
      // Close to the start the other one cannot be that far behind yet.
      if(c.pilot.move&&c.pilot.index+metres/2>=r.route.first){seen.add(c.pilot.move);steps++}
    }
    return {seen,steps};
  };
  assert.ok(moves('barons',-8).seen.has('guard'),'he covers the inside with somebody at his bumper');
  assert.ok(!moves('barons',-20).seen.has('guard'),'from that far nobody gets inside, so he keeps to his line');
  const attack=moves('barons',14).seen;assert.ok(attack.has('dive')||attack.has('cross'),'he attacks whoever is in front of him');
  assert.equal(moves('barons',-200).steps,0,'nobody near, nothing to fight for');assert.equal(moves('ligo',-12).steps,0,'not at Līgo');
  restoreObjects();
});
test('On dry asphalt he brakes nearly as late as the car can, beside his line too, and does not spin',()=>{
  for(const [id,kind,limit] of [['dzirnavas','golf3',109],['kiwi','golf3',156],['komandieris','g63',113.5]]){
    restoreObjects();const route=routes[id],line=racingLine(route),c={...car,...route.grid(1)[0],speed:0,slip:0,turn:0,steer:0,kind,spec:specs[kind],phys:null};
    const me=rivalPilot(c,route,{pace:.76,slip:.04,bold:.3},{snow:false,random:()=>.5,at:route.first});let t=0,off=0,spins=0,hardest=0;
    for(;me.index<route.last&&t<300;t+=.01){const i=me.index,v=c.speed;drive(.01,me.step(.01,1,[],true),undefined,false,c);hardest=Math.max(hardest,(v-c.speed)/.01);
      const at=(c.x-line.x[i])*line.cx[i]+(c.z-line.z[i])*line.cz[i]+line.off[i];if(Math.max(line.low[i]-at,at-line.high[i])>1.5)off+=.01;if(Math.abs(c.slip)>.6&&c.speed>6)spins+=.01}
    takeHits();assert.ok(t<limit&&off<3&&spins<.2&&hardest>6,`${id} ${kind}: ${t.toFixed(1)} s, ${off.toFixed(1)} s off, ${spins.toFixed(1)} s sideways, ${hardest.toFixed(1)} m/s2`);
  }
  restoreObjects();
});
test('In a fight he has two more lines through a bend: one closes the inside, one stays outside and is early on the throttle',()=>{
  for(const id of ['klavs2','anda','izkrit1']){
    const l=racingLine(routes[id]),{tight,wide}=l.ways;let near=0,far=0;
    for(const w of [tight,wide])for(let i=0;i<w.off.length;i++)assert.ok(w.off[i]>=l.low[i]-1e-6&&w.off[i]<=l.high[i]+1e-6&&Number.isFinite(w.bend[i]),id+' '+i);
    for(const {from,side} of l.corners){if((tight.off[from]-l.off[from])*side>.5)near++;if((wide.off[from]-l.off[from])*side<.3)far++}
    assert.ok(near>=l.corners.length*.5&&far>=l.corners.length*.8,`${id}: ${near} and ${far} of ${l.corners.length}`);
  }
});
test('The hole in the air behind a car is the same for everyone, lasts one step and only takes drag away',()=>{
  const at=(x,z,speed=30)=>({x,z,dir:0,speed});
  assert.equal(tow(at(0,0),[]),0);assert.equal(tow(at(0,0),[at(0,20)]),0,'not from behind');assert.equal(tow(at(0,0),[at(3,-8)]),0,'not beside');
  assert.ok(tow(at(0,0),[at(0,-6)])>tow(at(0,0),[at(0,-20)]));assert.ok(tow(at(0,0),[at(0,-4)])<=TOW.most);assert.equal(tow(at(0,0,3),[at(0,-6)]),0,'not at walking pace');
  const run=hole=>{const c={...car,x:0,z:0,dir:0,speed:40,slip:0,turn:0,steer:0,kind:'bmw',spec:specs.bmw,phys:null};for(let i=0;i<200;i++){if(hole)c.tow=hole;move(c,.01,{forward:false,back:false,left:0,right:0,hand:false},0,0,specs.bmw,false)}return c};
  const free=run(0),behind=run(TOW.most);assert.ok(behind.speed>free.speed+.05&&behind.speed<40,behind.speed+' '+free.speed);assert.equal(behind.tow,0);
  for(const {id} of races)for(const b of rivals(id))assert.ok(styles[styleOf(b.id)]);
});
test('Race rules: countdown, checkpoints in order, wrong way, double boss and time limit',()=>{
  // A ghost carried along the route point by point.
  const tour=(r,p,metres,skip=-1)=>{
    const {track,first}=r.route;let at=0;
    for(let i=first;i<=r.route.last+4&&r.state!=='done';i++){
      if(skip>=0&&Math.abs(i-r.route.gates[skip].i)<12)continue;
      const [x,z]=track[i];Object.assign(p,{x,z,dir:r.route.heading(i),speed:metres});
      for(;at<2/metres;at+=.01)r.step(.01,p);at-=2/metres;
    }
  };
  const start=(id)=>{const r=race({id,snow:false,seed:3,player:far()}),p={...far(),...r.grid};
    assert.equal(r.state,'countdown');assert.equal(r.count,3);
    for(let i=0;i<299;i++)r.step(.01,p);assert.equal(r.state,'countdown');assert.equal(r.time,0);
    r.step(.01,p);assert.equal(r.state,'run');return [r,p]};
  let [r,p]=start('diena1');
  assert.equal(r.field.length,4);assert.equal(rivals('diena1').length,3);
  assert.ok(r.others().every(o=>o.spec&&o.tune));assert.ok(start('dubults')[0].others().every(o=>o.plate&&o.color&&o.spec&&o.tune));
  const spot=r.back(p);assert.ok(!blocked(spot[0],spot[1],.9));
  tour(r,p,60);
  assert.equal(r.state,'done');assert.ok(r.result.won&&r.result.place===1);assert.equal(r.result.order.length,4);
  assert.ok(r.result.order[0].me&&r.result.order.every((o,i,a)=>!i||o.time>=a[i-1].time));assert.equal(r.left,0);
  // Ahead of two of the three is not enough.
  [r,p]=start('diena1');const [a,b]=r.cars;b.car.x=1e4;b.pilot.step=()=>({hand:true});a.track.time=10;
  tour(r,p,60);assert.equal(r.result.place,2);assert.equal(r.result.won,false);assert.equal(r.field[1].me,true);
  // A skipped checkpoint keeps the finish closed.
  [r,p]=start('eduards');tour(r,p,40,3);
  assert.equal(r.state,'run');assert.equal(r.gateIndex,3);assert.ok(r.left>500);assert.deepEqual(r.gate.at,[r.route.gates[3].x,r.route.gates[3].z]);
  [r,p]=start('eduards');Object.assign(p,{dir:p.dir+Math.PI,speed:8});for(let i=0;i<150;i++)r.step(.01,p);assert.ok(r.wrong);
  // Never moves: the race ends without him.
  [r,p]=start('eduards');Object.assign(p,far());for(let i=0;i<40000&&r.state!=='done';i++)r.step(.01,p);
  assert.equal(r.state,'done');assert.deepEqual([r.result.won,r.result.place,r.result.time],[false,2,null]);
});
test('Knock-out: three laps of one road, the last one over the line is out, and whoever does not come round is out as well',()=>{
  const road=routes.izkrit1,N=476;assert.deepEqual([road.laps,road.length,road.gates.length],[3,2856,15]);assert.deepEqual([2856,1905,1904,952,0].map(road.lapAt),[1,1,2,3,3]);
  for(let i=road.first;i+N<road.track.length;i++)assert.equal(road.track[i],road.track[i+N]);
  for(const k of [1,2,3])assert.ok(road.gates.some(g=>g.i===road.first+k*N),'flags at the line');
  // The player is moved along the road at this speed, or stays on the grid.
  const go=speed=>{
    restoreObjects();const r=race({id:'izkrit1',snow:false,seed:3,player:far()}),p={...far(),...r.grid},drops=[];let far_=0,warned=null;
    for(let i=0;i<301;i++)r.step(.01,p);assert.equal(r.others().length,3);
    for(let n=0;n<40000&&r.state!=='done';n++){
      if(speed){far_+=speed*.01;const at=road.first+far_/2,i=Math.min(road.track.length-2,Math.floor(at)),[a,b]=[road.track[i],road.track[i+1]],f=at-i;Object.assign(p,{x:a[0]+(b[0]-a[0])*f,z:a[1]+(b[1]-a[1])*f,dir:road.heading(i),speed});}
      r.step(.01,p);const {just,list,last,left}=r.knock;if(last)warned??=left;if(just&&just.name!==drops.at(-1)?.[0]){drops.push([just.name,just.out]);assert.equal(list.length,4);assert.equal(r.field.length,4-drops.length)}
    }
    takeHits();return [r,drops,warned];
  };
  // First every time: one goes after every lap, and the last lap ends as he crosses the line. The quickest opponent needs
  // about 124 s, which is 23 m/s, so he drives well ahead of that and not level with him.
  let [r,drops]=go(25);assert.deepEqual(drops.map(d=>d[1]),[1,2,3]);assert.ok(r.result.won&&r.result.place===1&&r.result.out===null&&Math.abs(r.result.time-2856/25)<1,JSON.stringify(r.result));assert.equal(new Set(drops.map(d=>d[0])).size,3);
  // Those who are out are soon gone from the road.
  assert.ok(r.others().length<=1);
  // Crawling along he is last in the first lap: out when his time is up.
  let warned;[r,drops,warned]=go(10);assert.deepEqual(drops,[['Tu',1]]);assert.ok(warned<=476&&warned>470,'warned from the middle of the lap: '+warned);assert.deepEqual([r.result.won,r.result.place,r.result.out,r.result.time],[false,4,1,null]);assert.equal(r.others().length,3);
  // Left standing on the grid he has not done a lap.
  [r]=go(0);assert.deepEqual([r.state,r.result.place,r.result.laps],['done',4,0]);
});
test('Radars: a km/h is a point, more after a bend, and whoever comes home late loses some',()=>{
  const road=routes.radars1;assert.ok(road.radars.length>=8&&road.radars.every((q,i,a)=>q.i>road.first&&q.i<=road.last&&(!i||q.i-a[i-1].i>50)));
  assert.deepEqual([...new Set(road.radars.map(q=>q.worth))].sort(),[1,1.25]);assert.equal(Object.values(routes).filter(r=>r.radars.length).length,6);
  assert.deepEqual([warning(301,90),warning(290,85),warning(160,50),warning(90,50),warning(40,50)],[0,1,1,2,3],'the detector grows denser in steps');
  assert.deepEqual([warning(240,10),warning(120,20),warning(65,20),warning(120,10,true),warning(301,10,true)],[0,0,2,1,0],'near the start it waits, and once begun it goes on through a slow corner');
  assert.deepEqual(road.gates.filter(g=>g.radar).map(g=>g.i),road.radars.map(q=>q.i),'every radar has its flags');assert.ok(road.gates.every((g,i,a)=>!i||g.i-a[i-1].i<180));assert.ok(Object.values(routes).every(r=>r.gates.filter(g=>g.radar).length===r.radars.length));
  // `lead`: how long before the player the others are home; null: they stay away until he is.
  const go=(speed,lead,off=-1)=>{
    const r=race({id:'radars1',snow:false,seed:3,player:far()}),p={...far(),...r.grid};
    r.cars.forEach((c,k)=>{c.car.x=1e4+k*50;c.pilot.step=()=>({hand:true})});
    for(let i=0;i<300;i++)r.step(.01,p);assert.equal(r.radar.no,1);assert.ok(Math.abs(r.radar.left-434)<6,r.radar.left);
    const {track,first,last}=r.route;let at=0,seen=0,flash=null;
    for(let i=first;i<=last+4&&r.state==='run';i++){
      const [x,z]=track[i],dir=r.route.heading(i),side=off>=0&&Math.abs(i-road.radars[off].i)<8?40:0;
      Object.assign(p,{x:x+Math.cos(dir)*side,z:z+Math.sin(dir)*side,dir,speed});
      if(lead!==null&&i===last-Math.round(lead*speed/2))for(const c of r.cars)c.track.time=r.time;
      for(;at<2/speed;at+=.01)r.step(.01,p);at-=2/speed;
      if(r.flash!==flash){flash=r.flash;seen++}
    }
    return [r,p,seen];
  };
  const full=v=>road.radars.reduce((s,q)=>s+Math.round(v*q.worth),0);
  let [r,p,seen]=go(40,null);
  // First home, but the race waits for the others, who lose five points a second after the first one.
  assert.equal(seen,road.radars.length);assert.equal(r.state,'home');assert.equal(r.gate,null);assert.equal(r.radar,null);assert.equal(r.table.find(o=>o.me).points,full(144));
  const c=r.cars[0];r.table;for(let i=0;i<1100;i++)r.step(.01,p);assert.equal(r.state,'home');c.track.time=r.time;r.skip();
  assert.equal(r.state,'done');assert.ok(r.result.won&&r.result.points===full(144)&&r.result.late===0&&r.result.time>0);assert.equal(r.result.order.at(-1).time,null,'the one who never came');
  // Late: 11 seconds, one of them free.
  [r]=go(40,11);assert.equal(r.state,'done');assert.ok(Math.abs(r.result.late-50)<=1,r.result.late);assert.equal(r.result.points,full(144)-r.result.late);assert.ok(r.result.won,'second home and still the best');
  // Past the side of a radar nothing is measured, and its flags wait for him to come back.
  [r,,seen]=go(25,null,2);assert.deepEqual([seen,r.flash.speed,r.state,r.gate.radar,r.table.find(o=>o.me).hits[2]],[2,90,'run',true,null]);assert.deepEqual(r.gate.at,[road.radars[2].x,road.radars[2].z]);
  // The sum never falls below nothing.
  [r]=go(9,90);assert.equal(r.state,'done');assert.ok(r.result.points===0&&r.result.late>200&&r.result.hits[0]===32,JSON.stringify(r.result));
  // Put back on the course right after a radar he drove around: he stands before it, and it still counts.
  {const r=race({id:'radars1',snow:false,seed:3,player:far()}),p={...far(),...r.grid};for(let i=0;i<301;i++)r.step(.01,p);
   const q=road.radars[0];for(let i=road.first;i<q.i+3;i++){const [x,z]=road.track[i];Object.assign(p,{x:x+(i>q.i-8?60:0),z,dir:road.heading(i),speed:20});r.step(.01,p)}
   const [x,z,dir]=r.back(p);Object.assign(p,{x,z,dir,speed:0});r.step(.01,p);assert.equal(r.flash,null);assert.ok((x-q.x)*Math.sin(q.dir)-(z-q.z)*Math.cos(q.dir)<-1,'before the radar');}
  // Whoever never moves gets nothing.
  const still=race({id:'radars1',snow:false,seed:3,player:far()}),q=far();for(let i=0;i<80000&&still.state!=='done';i++)still.step(.01,q);
  assert.deepEqual([still.state,still.result.won,still.result.points,still.result.time],['done',false,0,null]);assert.ok(still.result.order[0].points>600,'the others were measured');
  assert.ok(still.result.order.slice(0,2).every(o=>o.hits.every(v=>v>20)),JSON.stringify(still.result.order));
  restoreObjects();
});
test('In a drag everyone keeps to his own lane, against every car of the player',()=>{
  for(const {id,drag} of races)if(drag)for(const kind of ['t5','bmw','golf','cls500'])for(const snow of [false,true]){
    const r=race({id,snow,seed:5,player:car,against:kind}),p=far(),[x,z]=r.route.track[r.route.first],dir=r.route.start.dir;let steps=0;
    while(r.cars[0].track.time===null&&steps++<6000){
      r.step(.01,p);const c=r.cars[0].car,i=r.cars[0].pilot.index,[u,v]=r.route.track[i],h=r.route.heading(i),side=(c.x-u)*Math.cos(h)+(c.z-v)*Math.sin(h);
      assert.ok(side<-.5&&side>-3.6,id+' '+kind+(snow?' snow ':' ')+side.toFixed(1)+' m from the middle');
    }
    assert.ok(r.cars[0].track.time<40,id+' '+kind);
  }
});
test('The drift tracks stand on the asphalt, clear of everything, and use both fields',()=>{
  const seen=[];
  for(const id of ['eduards2','drifts1','drifts2','drifts3','drifts5']){
    const t=trackOf(id),n=t.track.length;let strip=0,apron=0;
    for(const [i,[x,z]] of t.track.entries()){
      assert.ok(onAirfield(x,z)&&!blocked(x,z,1.5),id+' way');assert.ok(gapAt(t.walls,x,z)>2,id+' room '+gapAt(t.walls,x,z).toFixed(1));
      assert.ok(Math.abs(wrap(t.heading(t.closed?(i+3)%n:Math.min(n-1,i+3))-t.heading(i)))<.55,id+' too tight');
      const [a,b]=runwayPoint(0),[c,d]=runwayPoint(1),across=-(x-a)*(d-b)+(z-b)*(c-a);if(Math.abs(across)<22)strip++;if(Math.abs(across)>69)apron++;
    }
    for(const w of t.walls)assert.ok(onAirfield(w.x,w.z)&&!blocked(w.x,w.z,.3),id+' wall');
    assert.ok(t.walls.filter(w=>!w.tyres).length<=760&&stacks(t.walls).length<=900,'room for all barriers and tyres');assert.ok(t.length>{drifts1:400,drifts2:170}[id]||t.length>550,'a long way');seen.push([strip>50,apron>50]);
    const r=contest({id,snow:false,player:far()});assert.equal(r.route,t);
    // The opponents have left. Whoever watches stands on the grass behind a wall, away from the way.
    assert.deepEqual(r.others(),[]);const fans=fansOf(t);assert.ok(fans.length>=30&&fans.length<=200,id+' spectators '+fans.length);
    for(const o of fans){
      assert.ok(!onAirfield(o.x,o.z)&&surface(o).type&&!blocked(o.x,o.z,.5)&&gapAt(t.walls,o.x,o.z)>=1,id+' spectator');
      const near=t.track.reduce((m,p)=>Math.hypot(p[0]-o.x,p[1]-o.z)<Math.hypot(m[0]-o.x,m[1]-o.z)?p:m),far=Math.hypot(near[0]-o.x,near[1]-o.z);
      let least=9;for(let k=0;k<=far*5;k++)least=Math.min(least,gapAt(t.walls,o.x+(near[0]-o.x)*k/far/5,o.z+(near[1]-o.z)*k/far/5));
      assert.ok(far>5&&(far>16||least<0),id+' a wall before him '+far.toFixed(1));
    }
  }
  // Everything there is, but the loop for beginners keeps to the runway and the small eight to the apron.
  assert.deepEqual(seen,[[true,true],[true,false],[false,true],[true,true],[true,true]]);
  assert.equal(trackOf('drifts3').name,trackOf('eduards2').name);
});
test('The drift in the town keeps to its streets, and gravel counts there',()=>{
  const t=trackOf('drifts4'),n=t.track.length;let loose=0;assert.ok(t.town&&!t.closed&&!t.walls.length&&t.length>420&&t.length<450,'length '+t.length);
  for(const [i,[x,z]] of t.track.entries()){
    const {type}=surface({x,z});assert.ok(type<2&&!onAirfield(x,z)&&!blocked(x,z,1.5),'way '+[i,x,z]);loose+=type===1;
    // The corner off Vaiņodes iela is a right one.
    assert.ok(Math.abs(wrap(t.heading(Math.min(n-1,i+3))-t.heading(i)))<.62,'too tight '+i);
  }
  assert.ok(loose/n>.75&&loose/n<.9,'gravel '+loose/n);assert.deepEqual(fansOf(t),[]);
  const r=contest({id:'drifts4',snow:false,player:far(),against:'bmw'}),p={...far(),...r.grid,turn:0};for(let i=0;i<300;i++)r.step(.01,p);
  let i=0;while(r.state==='run'){i=Math.min(n-1,i+.1);const k=Math.floor(i),[x,z]=t.track[k];Object.assign(p,{x,z,dir:t.heading(k)-.6,slip:.6,speed:10,turn:0});r.step(.01,p);assert.equal(r.worth,1)}
  assert.ok(r.time<50&&r.result.won&&r.result.time>score('justs','bmw',false),r.time+' '+r.result.time);
});
test('The two drifts of Klāvs are roads as well: one round Brāļu kapi, one near Paplaka, both on gravel',()=>{
  for(const [id,least,most,gravel] of [['klavs',515,545,.92],['drifts6',1190,1215,1]]){
    const t=trackOf(id),n=t.track.length;let loose=0;assert.ok(t.town&&!t.closed&&!t.walls.length&&t.length>least&&t.length<most,id+' '+t.length);
    for(const [i,[x,z]] of t.track.entries()){const {type}=surface({x,z});assert.ok(type<2&&!onAirfield(x,z)&&!blocked(x,z,1.5),id+' way '+[i,x,z]);loose+=type===1;assert.ok(Math.abs(wrap(t.heading(Math.min(n-1,i+3))-t.heading(i)))<.7,id+' too tight '+i)}
    assert.ok(Math.abs(loose/n-gravel)<.03,id+' gravel '+loose/n);
  }
  const r=contest({id:'klavs',snow:false,player:far(),against:'bmw'});assert.deepEqual([r.field.length,r.place,r.cars[0].points],[2,2,score('klavs','bmw',false)]);
});
test('A drift contest pays for sliding along the track, more beside a wall, and most points win',()=>{
  // On rails along the way, `aside` metres to the right of it, sliding or not.
  const go=(id,{snow=false,slip=.6,speed=12,aside=0,stay=false,backwards=false,seconds=199,hit=()=>0}={})=>{
    const r=contest({id,snow,player:far(),against:'bmw'}),p={...far(),...r.grid,turn:0},{track,heading,marks,length}=r.route;let far_=0,k=0,t=0;
    for(let i=0;i<300;i++)r.step(.01,p);assert.equal(r.state,'run');
    while(r.state!=='done'&&t<seconds){
      t+=.01;if(!stay||t<3)far_=(far_+speed*.01*(backwards?-1:1)+length)%length;k=0;while(marks[k+1]<far_)k++;
      const h=heading(k)+(backwards?Math.PI:0),part=(far_-marks[k])/(marks[k+1]-marks[k]),[x,z]=track[k],[u,v]=track[(k+1)%track.length];
      Object.assign(p,{x:x+(u-x)*part+Math.cos(h)*aside,z:z+(v-z)*part+Math.sin(h)*aside,dir:h-(slip||0),slip,speed,turn:0});r.step(.01,p,hit(t));
    }
    return r;
  };
  let r=go('drifts5',{slip:0});assert.deepEqual([r.result.won,r.result.time,r.result.place],[false,0,4]);assert.ok(Math.abs(r.time-r.route.time)<.02);
  r=go('drifts5',{});assert.ok(r.result.won&&r.result.time>score('donats','bmw',false)&&r.result.order[0].me,r.result.time+' of '+score('donats','bmw',false));
  // Nobody earns anything on the spot or the wrong way round.
  const once=go('drifts5',{seconds:4}),spot=go('drifts5',{stay:true});assert.ok(spot.result.time<(once.points+once.run.points)*1.6,'on the spot '+spot.result.time);
  r=go('drifts5',{backwards:true});assert.ok(r.result.time<60&&r.wrong,'the wrong way '+r.result.time);
  // The closer the wall, the more.
  const middle=go('drifts2',{seconds:5}),close=go('drifts2',{seconds:5,aside:2.2});assert.ok(close.run.points>middle.run.points*1.15,[middle.run.points,close.run.points].join(' '));
  assert.deepEqual([9,5,0].map(nearness),[1,1,4]);assert.ok(nearness(1)>2.5&&nearness(1)>nearness(2)&&nearness(2)>nearness(3));
  // The live bonus is separate until the slide ends, then moves into the total exactly once.
  const gain=middle.pending,banked=middle.points;
  assert.ok(gain>0);
  const stopped={...far(),...middle.grid,slip:0,speed:0,turn:0};
  middle.step(1.3,stopped);assert.equal(middle.pending,0);assert.equal(middle.points,banked+gain);
  middle.step(.1,stopped,5);assert.equal(middle.points,banked+gain);
  // A crash leaves a fifth of the drift that is going on, once however long the car bounces, and a light touch nothing.
  const whole=go('drifts5',{seconds:5});r=go('drifts5',{seconds:5,hit:t=>t>4.9?5:0});
  assert.ok(Math.abs(r.run.points/whole.run.points-.2)<.05,r.run.points+' of '+whole.run.points);assert.equal(r.points,whole.points);assert.ok(r.crash.points>0);
  r=go('drifts5',{seconds:5,hit:t=>t>4.9?1:0});assert.ok(r.run.points>300);
  r=contest({id:'drifts5',snow:true,player:far()});assert.equal(r.field.length,4);assert.equal(r.place,4);
  const [x,z]=r.back();assert.ok(onAirfield(x,z)&&gapAt(r.route.walls,x,z)>3);
  for(const k of ['zigulis','twingo','gc8','gsx','c5','civic','t5','golf3','golf3t','bora','s4','audi80','passat','b6','a4','tt','superb','e36ti','e36','e39','e90','m4','m5e60','g63','xc60','e91','e91d','e46t','bmw','golf','cls500'])for(const snow of [false,true])for(const id of ['eduards','klavs','janka','madara','rolands','justs','marks','sintija','donats'])assert.ok(score(id,k,snow)>=100,id+' '+k);
});
test('Cars slide along the barriers and never get through them',()=>{
  const {walls,track,heading}=trackOf('drifts5');
  for(const kind of ['t5','bmw','golf'])for(const speed of [6,15,30])for(const angle of [.4,.8,1.5]){
    const c={...far(),kind,x:track[20][0],z:track[20][1],dir:heading(20)+angle,speed,slip:0,turn:0};let hit=0,after=null,since=0;
    for(let i=0;i<9000/speed;i++){c.x+=Math.sin(c.dir+c.slip)*c.speed*.01;c.z-=Math.cos(c.dir+c.slip)*c.speed*.01;c.dir+=c.turn*.01;c.turn*=.97;hit=Math.max(hit,scrape(walls,c));if(hit&&++since===50)after=Math.abs(c.speed);
      assert.ok(gapAt(walls,c.x,c.z)>.6,[kind,speed,angle,gapAt(walls,c.x,c.z).toFixed(2)].join(' '))}
    assert.ok(hit>0&&Math.abs(c.speed)<speed,[kind,speed,angle,hit,c.speed].join(' '));// Half a second after a shallow touch it still has most of its speed.
    if(angle<.5)assert.ok(after>speed*.6,'it goes on '+[kind,speed,after]);
  }
});
test('The drawn track runs over the airfield and ends at the finish',()=>{
  const t=trackOf('eduards2'),n=t.track.length,r=contest({id:'eduards2',snow:false,player:far(),against:'bmw'}),p={...far(),...r.grid,turn:0};
  assert.equal(t.closed,false);assert.ok(Math.hypot(t.track[0][0]-t.track[n-1][0],t.track[0][1]-t.track[n-1][1])>100);assert.equal(t.path.length,n);
  for(let i=0;i<300;i++)r.step(.01,p);assert.equal(r.gate,null);
  let i=0,gate=null,left=Infinity;
  while(r.state==='run'){i=Math.min(n-1,i+.1);const k=Math.floor(i),[x,z]=t.track[k];Object.assign(p,{x,z,dir:t.heading(k)-.6,slip:.6,speed:10,turn:0});r.step(.01,p);if(r.gate)gate=r.gate;assert.ok(r.left<=left+.01);left=r.left}
  assert.ok(r.time>62&&r.time<70,'it ends at the finish, not when the time is up: '+r.time);assert.ok(gate.last&&r.result.won&&r.result.time>score('eduards','bmw',false));
  // Beside the asphalt nothing counts, and whoever never gets there runs out of time.
  const s=contest({id:'eduards2',snow:false,player:far(),against:'bmw'}),[x,z]=runwayPoint(30,60);
  while(s.state!=='done')s.step(.01,{...far(),x,z,dir:0,slip:.6,speed:10,turn:0});
  assert.ok(Math.abs(s.time-t.time)<.02&&s.result.time===0);
});
test('A drift counts in summer too, an ordinary bend does not',()=>{
  const still={forward:false,back:false,left:false,right:false,hand:false};
  for(const kind of ['golf3t','golf','t5','bmw','s4']){
   const go=(hand,kmh)=>{
    const c={...far(),steer:0,turn:0,spin:0,phys:null,kind,spec:specs[kind]},s=chain();
    for(let i=0;i<4000&&c.speed*3.6<kmh;i++)drive(.01,{...still,forward:true},0,false,c);
    for(let i=0;i<300;i++){drive(.01,{...still,right:true,hand:hand&&i<100},0,false,c);cruise(s,.01,c,false)}
    return Math.round(s.points);
   };
   assert.equal(go(false,25),0,kind+' round a corner');assert.equal(go(false,60),0,kind+' in a bend');
   assert.ok(go(true,70)>=100,kind+' on the handbrake '+go(true,70));
  }
});
test('Turning tightly at walking pace is no drift, in any car',()=>{
  for(const kind of ['zigulis','twingo','gc8','gsx','c5','civic','t5','golf3','golf3t','bora','s4','audi80','passat','b6','a4','tt','superb','e36ti','e36','e39','e90','m4','m5e60','g63','xc60','e91','e91d','e46t','bmw','golf','cls500'])for(const snow of [false,true]){
   for(const id of ['eduards2','drifts1','drifts2']){
    const r=contest({id,snow,against:kind}),c={...far(),...r.grid,steer:0,turn:0,spin:0,phys:null,kind,spec:specs[kind]};
    while(r.state!=='done'){if(r.state==='run')drive(.01,{forward:c.speed<4.2,back:false,left:false,right:true,hand:false},0,snow,c);r.step(.01,c)}
    assert.ok(!r.result.won,id+' '+kind+(snow?' snow ':' ')+r.points+' of '+r.cars[0].points);
   }
  }
});
test('Cutting in front of the other car loses a drag, a clean lane does not',()=>{
  for(const cut of [false,true]){
    const r=race({id:'arvids2',snow:false,seed:3,player:far()}),p={...far(),...r.grid},{track,first,last,heading}=r.route;
    for(let i=0;i<300;i++)r.step(.01,p);
    for(let i=first;i<=last+4&&r.state!=='done';i++){const h=heading(i),side=cut&&i>first+8?-1.75:1.75;Object.assign(p,{x:track[i][0]+Math.cos(h)*side,z:track[i][1]+Math.sin(h)*side,dir:h,speed:28});for(let k=0;k<7;k++)r.step(.01,p)}
    assert.equal(r.state,'done');assert.equal(r.foul,cut?'lane':false);assert.equal(r.result.won,!cut);
  }
});
test('A drag measures 0-100 km/h from the first movement, not from green, and only when he gets there',()=>{
  const go=top=>{
    const r=race({id:'drags1',snow:false,seed:3,player:far()}),p={...far(),...r.grid},{x,z,dir}=p;let gone=0,moving=0;
    while(r.state!=='done'&&r.time<90){
      // Half a second of reaction, then 5 m/s2 up to `top` km/h.
      if(r.state==='run'&&r.time>=.5-1e-9){moving+=.01;p.speed=Math.min(top/3.6,moving*5);gone+=p.speed*.01}
      Object.assign(p,{x:x+Math.sin(dir)*gone,z:z-Math.cos(dir)*gone});r.step(.01,p);
    }
    assert.ok(r.result.time>0,'finished');return [r.sprint,Math.floor(r.top*3.6+.001)];
  };
  const [t,top]=go(130);assert.ok(Math.abs(t-100/3.6/5)<.03&&top===130,t+' '+top);assert.deepEqual(go(95),[null,95]);
});
test('Lines of tyres stand beside the way of two sprints: no line runs into them, and whoever does is thrown back and slides on',()=>{
  const gap=(w,x,z)=>Math.min(...w.map(s=>{const t=Math.max(0,Math.min(1,((x-s.x)*s.dx+(z-s.z)*s.dz)*s.inv));return Math.hypot(x-s.x-t*s.dx,z-s.z-t*s.dz)}));
  assert.deepEqual(Object.values(routes).filter(r=>r.walls).map(r=>r.id),['gatis','gatis2']);
  for(const id of ['gatis','gatis2']){
    const r=routes[id],l=racingLine(r);assert.ok(r.walls.every(w=>w.tyres));
    for(let i=r.first;i<=r.last;i++){assert.ok(gap(r.walls,r.track[i][0],r.track[i][1])>2.4,id+' '+i);assert.ok(gap(r.walls,l.x[i],l.z[i])>2.1,id+' line '+i)}
    const g=race({id,snow:false,seed:3,player:far()}),w=r.walls[1],n=Math.hypot(w.dx,w.dz),u=w.dz/n,v=-w.dx/n;for(let i=0;i<310;i++)g.step(.01,far());
    // Straight into the middle of the second piece, from one side and from the other.
    for(const s of [1,-1]){const p={...far(),x:w.x+w.dx/2+u*s*2.6,z:w.z+w.dz/2+v*s*2.6,dir:Math.atan2(-u*s,v*s),speed:12,slip:0,turn:0};let hit=0;
      for(let i=0;i<60;i++){p.x+=Math.sin(p.dir+p.slip)*p.speed*.01;p.z-=Math.cos(p.dir+p.slip)*p.speed*.01;hit=Math.max(hit,g.step(.01,p))}
      assert.ok(hit>8&&gap(r.walls,p.x,p.z)>.9&&(p.x-w.x)*u*s+(p.z-w.z)*v*s>0,id+' '+s+' '+hit)}
  }
});
test('Gatis gets round the yard between the tyres, alone and with the player at his bumper',()=>{
  const r=routes.gatis,l=racingLine(r);
  for(const behind of [0,5,8]){
    restoreObjects();const p=far(),g=race({id:'gatis',snow:false,seed:3,player:p}),c=g.cars[0].car;let i=r.first,steps=0;
    while((i-r.first)*2<1240&&steps++<12000){
      const was=c.speed;g.step(.01,p);assert.ok(was-c.speed<.33,'into the tyres at '+(i-r.first)*2+' m, '+behind);
      for(let k=i,best=Infinity;k<i+8;k++){const d=Math.hypot(l.x[k]-c.x,l.z[k]-c.z);if(d<best){best=d;i=k}}
      const j=i-behind;if(behind&&j>r.first+100)Object.assign(p,{x:l.x[j],z:l.z[j],dir:Math.atan2(l.x[j+1]-l.x[j],l.z[j]-l.z[j+1]),speed:c.speed+1});
    }
    assert.ok((i-r.first)*2>=1240&&steps<8000,behind+' '+steps);
  }
});
test('Everyone leaves the grid straight ahead, nobody rolls back first',()=>{
  for(const {id} of races)for(const snow of [false,true]){
    const r=race({id,snow,seed:5,player:car,against:'t5'}),p=far();for(let i=0;i<305;i++)r.step(.01,p);
    const from=r.cars.map(c=>[c.car.x,c.car.z,c.car.dir]);
    for(let i=0;i<150;i++){r.step(.01,p);r.cars.forEach((c,k)=>{const [x,z,d]=from[k],along=(c.car.x-x)*Math.sin(d)-(c.car.z-z)*Math.cos(d);assert.ok(along>-.03,id+' '+c.id+(snow?' snow ':' ')+along.toFixed(2)+' m back');
      if(along<4)assert.ok(Math.abs(c.car.steer)<.2,id+' '+c.id+' turns the wheels '+c.car.steer.toFixed(2))})}
  }
});
test('The lights of a drag: on the handbrake first, away after green, twice too early is out',()=>{
  const t=tree(()=>.5);for(let i=0;i<500;i++)t.step(.01,false);assert.equal(t.light,'wait','nothing without the handbrake');
  let n=0;while(t.light!=='green'){t.step(.01,true);n++}assert.ok(Math.abs(n/100-LIGHTS.red-LIGHTS.luck/2-LIGHTS.amber)<.05);
  for(let i=0;i<25;i++)t.step(.01,true);assert.ok(!t.launched);t.step(.01,false);assert.ok(t.launched&&Math.abs(t.reaction-.26)<.02);
  const r=race({id:'barons2',snow:false,seed:3,player:far()}),p={...far(),...r.grid};
  const early=()=>{for(let i=0;i<50;i++)r.step(.01,p,0,true);r.step(.01,p,0,false)};
  early();assert.ok(r.state==='countdown'&&r.lights.light==='wait'&&!r.foul&&r.armed);early();
  assert.deepEqual([r.state,r.foul,r.result.won,r.result.time],['done','start',false,null]);
  assert.equal(race({id:'gatis',snow:false,player:far()}).armed,false,'only in a drag');
});
test('Changing up in the green is quickest, in the red or too soon it is slow',()=>{
  const run=(kind,at)=>{
    const c={...far(),...routes.barons2.grid(1)[0],kind,spec:specs[kind],steer:0,phys:null},R=routes.barons2.length;let g=0,pace=1,t=0,gone=0;const {x,z,dir}=c;
    while(gone<R&&t<60){
      const e=c.engine,q=e&&e.gear===g&&!e.shift?zone(c.spec,g):null;
      if(q&&e.rpm>at(q)){pace=PACE[grade(c.spec,g,e.rpm)];g++}
      drive(.01,{forward:true,back:false,left:0,right:0,hand:false,gear:g+1,pace},0,false,c);t+=.01;
      // Nobody steers here, so he is kept in his lane: a brush with the verge would spoil the time.
      gone=(c.x-x)*Math.sin(dir)-(c.z-z)*Math.cos(dir);Object.assign(c,{x:x+Math.sin(dir)*gone,z:z-Math.cos(dir)*gone,dir});
    }
    return t;
  };
  for(const kind of ['t5','s4','audi80','passat','b6','a4','tt','superb','e36ti','e36','e39','e90','m4','m5e60','g63','xc60','e91','e91d','bmw','golf','cls500']){
    for(let g=0;g<specs[kind].gearbox.ratios.length-1;g++){const q=zone(specs[kind],g);assert.ok(q.low<q.high-200&&q.high<q.cut-100&&q.low>q.cut*.5,kind+' '+g)}
    assert.equal(zone(specs[kind],specs[kind].gearbox.ratios.length-1),null);
    const green=run(kind,q=>(q.low+q.high)/2),red=run(kind,q=>q.high+15),early=run(kind,q=>q.low*.8);
    assert.ok(red>green+.5&&early>green+.3,[kind,green.toFixed(2),red.toFixed(2),early.toFixed(2)].join(' '));
  }
});
test('Revs at the lights: green pulls away best, red spins the wheels, and four driven wheels have the widest green',()=>{
  const held={forward:false,back:false,left:0,right:0,hand:true},wide=s=>{const z=startZone(s);return (z.high-z.low)/(z.cut-z.idle)};
  const four=tuned(specs.bora,{...stock(),pilnpiedzina:true}),cars={...specs,four};
  const away=(spec,share,snow)=>{
    const c={...far(),speed:0,slip:0,turn:0,steer:0,spec,phys:null},E=spec.engine,rpm=E.idle+(E.limiter.cut-E.idle)*share;let t=0,gone=0,spin=0;
    move(c,.01,held,0,0,spec,snow);for(let i=0;i<300&&c.engine.rpm<rpm;i++)move(c,.01,{...held,rev:1},0,0,spec,snow);
    assert.ok(c.engine.rpm>=rpm&&c.speed===0,spec.id+' revs and stands still');letGo(c,startGrade(spec,c.engine.rpm));
    while(gone<20&&t<20){move(c,.01,{...held,hand:false,forward:true,gear:1,pace:1},0,0,spec,snow);gone+=c.speed*.01;t+=.01}
    return t;
  };
  for(const [kind,spec] of Object.entries(cars)){
    if(spec.coupling)assert.ok(wide(spec)>.3,kind);else assert.ok(wide(spec)<.22,kind);
    for(const snow of [false,true]){
      const [early,green,red]=[.2,.53,.95].map(s=>away(spec,s,snow));
      assert.ok(green<early-.05&&red>early+.03&&red>green+.2,[kind,snow,early.toFixed(2),green.toFixed(2),red.toFixed(2)].join(' '));
    }
  }
  { // Without the throttle the revs fall again, and at the fuel cut they only bounce.
    const c={...far(),speed:0,slip:0,turn:0,steer:0,phys:null},spec=specs.golf;for(let i=0;i<300;i++)move(c,.01,{...held,rev:1},0,0,spec,false);
    assert.ok(Math.abs(c.engine.rpm-spec.engine.limiter.cut)<250);for(let i=0;i<300;i++)move(c,.01,{...held,rev:0},0,0,spec,false);assert.ok(c.engine.rpm<spec.engine.idle+60);
  }
});
test('In a drag the opponents miss the start and gears by chance, the better ones seldom, and it costs them time',()=>{
  const go=(id,seed)=>{const r=race({id,snow:false,seed,player:far(),against:'golf3'}),p=far(),c=r.cars[0],log=c.gears.log;let revs=0;
    while(r.state==='countdown'){r.step(.01,p);revs=Math.max(revs,c.car.engine.rpm);assert.ok(Math.abs(c.car.speed)<.05,id+' waits for green')}
    assert.ok(revs>c.car.spec.engine.idle+150,id+' revs at the lights '+revs.toFixed(0));
    while(c.track.time===null&&r.time<40)r.step(.01,p);
    return [(log.start!=='green')+log.late+log.soon,c.track.time];
  };
  const many=id=>Array.from({length:14},(_,i)=>go(id,i*31+3)),sum=l=>l.reduce((a,b)=>a+b,0);
  const first=many('arvids2'),last=many('barons2'),wrong=l=>sum(l.map(r=>r[0]))/l.length;
  assert.ok(wrong(first)>.8&&wrong(last)<.6,wrong(first)+' '+wrong(last));
  const mean=l=>sum(l)/l.length,clean=first.filter(r=>r[0]<2).map(r=>r[1]),poor=first.filter(r=>r[0]>2).map(r=>r[1]);
  assert.ok(clean.length&&poor.length,'both kinds of luck');
  assert.ok(mean(poor)>mean(clean)+.6,mean(clean).toFixed(2)+' '+mean(poor).toFixed(2));
  // Up the list everyone is surer of his hands and fights harder for a place.
  const list=ids=>ids.flatMap(id=>rivals(id));
  for(const l of [list(['arvids2','velta2','barons2']),list(['drags1','drags2','drags3','drags4','drags5'])])for(let i=1;i<l.length;i++)assert.ok(l[i].miss<l[i-1].miss&&l[i].bold>=l[i-1].bold,l[i].name);
});
test('Nobody hides his engine: against a weak car the opponents keep most of what theirs really has',()=>{
  for(const {id} of races)for(const kind of ['golf3','bora']){
    const r=race({id,snow:false,seed:1,player:far(),against:kind});
    for(const c of r.cars){const own=Math.max(...(specs[c.kind]||specs.bmw).engine.torque.map(q=>q[1])),has=Math.max(...c.car.spec.engine.torque.map(q=>q[1]));assert.ok(has>own*.65,id+' '+c.name+' '+(has/own).toFixed(2))}
  }
});
test('Cars in a race push each other apart, share momentum and stay out of houses',()=>{
  const at=(x,z,dir,speed)=>({...far(),x,z,dir,speed,slip:0,turn:0});
  const {x,z,dir}=routes.eduards.start,f=Math.sin(dir),g=-Math.cos(dir);
  const back=at(x,z,dir,20),front=at(x+f*4,z+g*4,dir,10);
  assert.ok(bump(back,front)>9);assert.ok(back.speed<20&&front.speed>10&&front.speed-back.speed<3);
  assert.ok(Math.abs(back.speed+front.speed-30)<.1,'momentum');
  for(let i=0;i<60;i++)bump(back,front);
  assert.ok(Math.hypot(front.x-back.x,front.z-back.z)>4.2);
  assert.equal(bump(at(x,z,dir,20),at(x+f*30,z+g*30,dir,0)),0);
  const same=at(x,z,dir,3);bump(same,at(x,z,dir,3));assert.ok(Number.isFinite(same.x+same.speed+same.slip));
});
test('A blow between the player and an opponent is half as hard, whoever runs into the other',()=>{
  const {x,z,dir}=routes.eduards.start,f=Math.sin(dir),g=-Math.cos(dir),at=(a,s,speed)=>({...far(),x:x+f*a-g*s,z:z+g*a+f*s,dir,speed,slip:0,turn:0});
  const go=(hit,swap)=>{const back=at(0,.8,20),front=at(4,0,14);swap?hit(front,back):hit(back,front);return [front.speed-14,front.turn]};
  const [shove,spin]=go(bump);assert.ok(shove>1&&Math.abs(spin)>.01);
  for(const swap of [false,true]){const [v,w]=go(nudge,swap);assert.ok(Math.abs(v/shove-.5)<.05&&Math.abs(w/spin-.5)<.05,v/shove+' '+w/spin)}
});
test('Opponents can have their own paint',()=>{for(const other of dressed)other.dispose()});

test('the paving drawn by the owner has the grip of asphalt and nothing growing on it',()=>{
  const marks=JSON.parse(fs.readFileSync(new URL('../data/paving_marks.json',import.meta.url)));
  let all=0,firm=0;
  for(const {p} of marks)for(let i=2;i<p.length;i+=2){
    const n=Math.ceil(Math.hypot(p[i]-p[i-2],p[i+1]-p[i-1]));
    for(let k=0;k<n;k++){all++;firm+=surface({x:p[i-2]+(p[i]-p[i-2])*k/n,z:p[i-1]+(p[i+1]-p[i-1])*k/n}).type===0}
  }
  assert.ok(firm/all>.99,`${firm} no ${all}`);
  assert.equal(surface({x:455,z:-463}).type,0); // the station forecourt
  assert.equal(surface({x:200,z:-520}).type,2); // the lawn across the road stays a lawn
  assert.ok(paved.length>10);
  assert.ok(!town.trees.some(([x,z])=>pavedAt(x,z,.5)));
  for(const {kind,x,z,x2,z2} of obstacles)for(const t of [0,.5,1])
    assert.ok(!pavedAt(x+(x2-x)*t,z+(z2-z)*t),kind+' on the paving at '+x.toFixed(1)+', '+z.toFixed(1));
});

test('The rev counter on the screen has the scale of each car',async()=>{
  const {specs,tachometer}=await import('../src/specs.js');
  for(const [kind,{engine}] of Object.entries(specs)){
    const {top,red}=tachometer(kind);
    assert.equal(red,engine.limiter.cut,kind);
    assert.ok(red>.7*top&&red+350<top,kind+' keeps the needle on the dial');
  }
});

test('Bunka survey, road bridges, border and shared GPS coordinates',()=>{
 assert.ok(onLand(-3480,-4320,6)&&onLand(-4500,-6100,6));
 for(const [x,z] of [[-3790,-4350],[-2990,-4500],[-5200,-4480],[-5999,-6740],[-4810,-7501]])assert.ok(!onLand(x,z,6));
 assert.equal(addresses.get('Bunka, Bunkas kultūras nams').i,143349707);
 const [x,z]=places.find(p=>p.name==='Bunkas dome pie kultūras nama').start;
 assert.equal(localityAt(x,z),'Bunka');
 assert.match(mapsLink(x,z,208),/56\.4995339%2C21\.5017218/);
 assert.ok(Math.abs(azimuth(x,z,0)-357.92)<.01);
 const bridges=town.roads.filter(r=>r.bridge&&r.w>2&&inBunka(...r.p[0]));
 assert.equal(bridges.length,3);
 for(const {p:[[x,z],[a,b]]} of bridges){
  const length=Math.hypot(a-x,b-z),dir=Math.atan2(a-x,z-b);
  for(let d=0;d<length;d+=2){
   const X=x+(a-x)*d/length,Z=z+(b-z)*d/length;
   assert.ok(!carBlocked(X,Z,dir,'golf'),[X,Z].join());
   assert.ok(Math.abs(H(X,Z)-H(X+2*Math.sin(dir),Z-2*Math.cos(dir)))<.4);
  }
 }
});

test('Street segments at both edges of a building row stay in map order',()=>{
  const roads=[[0,500,0,-900],[0,384,0,-2],[0,-250,0,.1],[0,10,1,0],[0,384,1,0],[0,-251,0,1]];
  const near=roadRows(roads);
  assert.deepEqual(near([{x:0,z:0},{x:0,z:133}]),roads.slice(0,4));
  assert.deepEqual(near([{x:0,z:-134}]),[roads[0],...roads.slice(2,4),roads[5]]);
  assert.deepEqual(near([{x:0,z:2000}]),[]);
});
