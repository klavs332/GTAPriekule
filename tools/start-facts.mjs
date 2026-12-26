// Ko sākuma lapa (src/start-page.js) zina, pirms spēle ir atnākusi: jaunākie jaunumi un auto nosaukumi. Ieliek tools/build.mjs.
import fs from 'node:fs';
import {updates} from '../src/updates.js';
export function startFacts(){
 // cars.js velk līdzi visu 3D, tāpēc sarakstu izlasa kā tekstu.
 const text=fs.readFileSync('src/cars.js','utf8'),list=text.slice(text.indexOf('export const garage=['),text.indexOf('\n];',text.indexOf('export const garage=['))),cars=Object.fromEntries([...list.matchAll(/^ \{id:'([a-z0-9]+)',name:'([^']+)'/gm)].map(m=>[m[1],m[2]]));
 if(!cars.golf3||Object.keys(cars).length!==list.trim().split('\n').length-1)throw Error('Auto saraksts cars.js izskatās citādi: izlabo tools/start-facts.mjs');
 return {cars,news:updates.slice(0,4).map(({version,date,title,changes})=>({version,date,title,changes}))};
}
