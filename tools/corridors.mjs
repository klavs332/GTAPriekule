// Camera stops are calculated from our own street axes and footprints.
import {build} from 'esbuild';
import {writeFileSync,mkdirSync} from 'node:fs';
const r=await build({stdin:{resolveDir:process.cwd(),contents:"export {town,closest} from './src/town.js'; export {mapsLink,azimuth} from './src/compare.js'"},bundle:true,format:'esm',loader:{'.bin':'binary'},write:false});
const {town,closest,mapsLink,azimuth}=await import('data:text/javascript;base64,'+Buffer.from(r.outputFiles[0].contents).toString('base64'));
const records=[];
for(const b of town.buildings){
 const a=b.address||'';
 const baz=a.startsWith('Baznīcas iela ');
 const aiz=a.startsWith('Aizputes iela ')&&b.z>=-858;
 const street=baz?'Baznīcas iela':'Aizputes iela';
 const roads=r=>r.name===street&&r.i!==873164207;
 const q=closest(b.x,b.z,true,roads);
 const extra={659613528:'Luterāņu baznīca',627762239:'Pils tornītis',659613546:'Peldu iela 3',627762240:'Vaiņodes iela 1',627762242:'Zviedru vārtu iela 2'}[b.i];
 if(!baz&&!aiz&&!extra)continue;
 const dir=Math.atan2(b.x-q.x,q.z-b.z),head=azimuth(q.x,q.z,dir);
 const round=v=>Math.round(v*100)/100;
 records.push({id:b.i,name:a||extra,street,x:round(q.x),z:round(q.z),dir:+dir.toFixed(5),distance:round(q.d),link:mapsLink(q.x,q.z,head),extra:!!extra});
}
records.sort((a,b)=>b.street.localeCompare(a.street)|| (a.street.startsWith('Bazn')?a.x-b.x:a.z-b.z));
mkdirSync('.work',{recursive:true});
writeFileSync('data/corridor_views.json',JSON.stringify(records,null,1)+'\n');
records.forEach((v,i)=>console.log(i,v.name,v.distance,v.link));
