// Asfaltētās vietas no īpašnieka iezīmēm. node tools/paving.mjs   (vajag Python ar shapely)
// Lasa data/paving_marks.json, raksta data/paving.json.
import {build} from 'esbuild';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const out=await build({stdin:{resolveDir:root+'src',contents:`export {town} from './town.js';export {schoolLot} from './forecourts.js';export {shops} from './places.js';`},
 bundle:true,loader:{'.bin':'binary','.hdr':'binary','.jpg':'dataurl'},platform:'node',format:'esm',write:false});
const {town,schoolLot,shops}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
const run=spawnSync(process.env.PYTHON||'python3',[root+'tools/paving.py'],{stdio:['pipe','inherit','inherit'],input:JSON.stringify({
 roads:town.roads.map(({p,w,dirt})=>({p,w,dirt:!!dirt})),houses:town.buildings.map(b=>b.p),
 firm:[schoolLot,...shops.map(s=>s.lot),...town.corners.filter(c=>!c.dirt).map(c=>c.shape)],
 water:town.zones.filter(([k])=>k==='water').map(([,p])=>p)})});
process.exit(run.status??1);
