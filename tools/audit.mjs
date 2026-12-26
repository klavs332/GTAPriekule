import fs from 'node:fs';
import {build} from 'esbuild';
import {finish} from '../src/corridor.js';
const out=await build({stdin:{resolveDir:process.cwd(),contents:`
 export * from './src/town.js';
 export {roadVectors,meshCell} from './src/buildings.js';
 export {sites} from './src/landmarks.js';
 export {sites as shops} from './src/shops.js';
 export {blocks} from './src/flats.js';export {designs} from './src/centre-blocks.js';
 export {frontages} from './src/verges.js';`},bundle:true,loader:{'.bin':'binary','.jpg':'dataurl'},format:'esm',platform:'node',write:false});
const {town,sites,shops,blocks,designs,frontages,roadVectors,meshCell}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
const special=new Set([...Object.keys(sites).map(Number),...shops.keys(),...blocks.keys(),...designs.keys()]);
const yards=frontages(town,special);
const roads=roadVectors(town),regular=town.buildings.filter(b=>!special.has(b.i));
for(let i=0;i<regular.length;i+=40)meshCell(regular.slice(i,i+40),roads).mesh.geometry.dispose();
const commons='https://commons.wikimedia.org/wiki/File:';
const refs={
 '-64150080012001':['Priekules_slimnīca.jpg','Slimnīcas fasāde un ieejas. Otrs skats pieejams failā Priekules_slimnīca_2.jpg.'],
 '-64150030024001':['Priekules_baptistu_baznīca.jpg','Priekšējo durvju piebūve, krusts un arkveida logi.'],
 '663984062':['Priekules_maizes_ceptuve.jpg','Ceptuves frontons un uzraksts.'],
 '170649898':['Priekules_lidlauka_angārs.jpg','Angāra vārti un sienu krāsojums.']
};
const roles={house:'Māja',flats:'Dzīvokļi',public:'Sabiedriskā ēka',barn:'Šķūnis vai kūts',outbuilding:'Palīgēka',cellar:'Pagrabs',greenhouse:'Siltumnīca',utility:'Tehniskā ēka',shop:'Veikals vai kafejnīca',workshop:'Darbnīca vai noliktava',garage:'Garāža'};
const shell={wood:'Koks',brick:'Ķieģeļi',masonry:'Mūris',panel:'Paneļi',concrete:'Betons',metal:'Metāls'};
const cover={slate:'Viļņotās cementa loksnes',metal:'Metāls',bitumen:'Bitumens',tile:'Dakstiņi'};
const form={gable:'Divslīpju',hip:'Četrslīpju',flat:'Plakans',shed:'Vienslīpes'};
const ordered=town.buildings.slice().sort((a,b)=>(a.address||'Ž').localeCompare(b.address||'Ž','lv',{numeric:true})||b.i-a.i);
const rows=[['Adrese spēlē','Kontūras avots','Kontūras ID','Kadastra apzīmējums','Gads pēc VZD','Virszemes stāvi pēc VZD','Sienu konstrukcija pēc VZD','Jumta segums pēc VZD','Lāzera augstums 95%, m','Jumta forma pēc LiDAR','Kores vai jumta augstums pēc plakņu aprēķina, m','Jumta toņa aplēse pēc ortofoto','Ēkas attēlošanas veids']];
const decimal=n=>n==null?'':n.toFixed(2).replace('.',',');
rows[0].push('Detalizētāka VZD kontūra','Ēkas veida aplēse','Pamatu materiāla grupa','Sienas pie blakusēkas','Augstākā jumta dzega, m','Ieejas puses aplēses avots','Pielietota ieejas puse','Pēc LiDAR izvietoti jumta izvirzījumi','Šajā atjauninājumā izmantots foto','Foto avots','Fotogrāfijā redzamā adrese vai ēka','Foto piezīmes');
rows[0].push('Papildu jumta daļas pēc LiDAR','Piebūves, lieveņi un pakāpieni','Kadastrā norādīts augstums, m');
for(const b of ordered){
 const registered=b.i===-64150060184001;
 const m=b.cad||{},s=b.survey||{},photo=refs[b.i],src=b.visual?.source||(photo&&commons+encodeURIComponent(photo[0]));
 rows.push([b.address,b.i>0?(s.outline?'VZD pēc OSM ID':'OSM'):'VZD',Math.abs(b.i),m.source,m.year,m.floors,shell[m.wall],cover[m.roof],
  decimal(registered?null:b.measure?.height),form[b.fit?.shape],decimal(b.fit?.ridge),b.roofColor?'Ir':'',
  special.has(b.i)?(blocks.has(b.i)?'Dzīvojamo namu sērija':'Individuāls modelis'):b.visual||finish[b.i]?'Individuāli pielāgota apdare':'Kontūra un parametriska fasāde',
  s.outline?'Jā':'',roles[s.role],s.base==='stone'?'Akmens':shell[s.base],s.party?.length,decimal(s.mainEave),
  b.entry?.source,b.entryMatched&&b.doorPoint?'Jā':'',b.appliedStacks||'',src?'Jā':'',src,b.visual?.address||(photo&&sites[b.i][0]),b.visual?.note||photo?.[1],
  b.dormers?.length,b.projections?.length,registered?decimal(b.measure.height):'']);
}
fs.writeFileSync('docs/parskati/Eku_parbaude.csv','\ufeff'+rows.map(row=>row.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(';')).join('\r\n')+'\r\n');
for(const [group,list] of Object.entries({osm:ordered.filter(b=>b.i>0),vzd:ordered.filter(b=>b.i<0),all:ordered})){
 const n=fn=>list.filter(fn).length;
 console.log(group,list.length,{cad:n(b=>b.cad),wall:n(b=>b.cad?.wall),roof:n(b=>b.cad?.roof),fit:n(b=>b.fit),col:n(b=>b.roofColor),height:n(b=>b.measure),use:n(b=>b.cad?.use==='1110'),realFit:n(b=>b.fit&&!special.has(b.i)),affected:n(b=>b.fit||b.cad||b.roofColor||b.measure)});
}
console.log('yards',yards.length,'streets',new Set(yards.map(y=>y.building.address.split(' iela ')[0])).size,'trees',town.trees.length);
console.log({photo:ordered.filter(b=>refs[b.i]||b.visual).length,matched:regular.filter(b=>b.entryMatched&&b.doorPoint).length,stacks:regular.reduce((n,b)=>n+b.appliedStacks,0),stackBuildings:regular.filter(b=>b.appliedStacks).length});
