// Tests of the place report: the link back to a spot and the text for the developer.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
const out=await build({stdin:{resolveDir:fileURLToPath(new URL('../src/',import.meta.url)),contents:`
 export * from './place-report.js';export {town,addresses,addressStart,wrap} from './town.js'`},
 bundle:true,write:false,format:'esm',platform:'node',loader:{'.bin':'binary','.hdr':'binary','.jpg':'dataurl'}});
const {describe,placeLink,parsePlace,town,addresses,addressStart,wrap}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
const origin='https://example.test/spele/',hashOf=link=>new URL(link).hash;
const start=addressStart('Aizputes iela 5A'),car={...start,speed:12.5,kind:'golf',slip:0};
const view={mode:0,inspecting:false,x:car.x,y:4,z:car.z+8,dir:car.dir,pitch:-.1,fov:51};
const base={car,view,version:'9.9',hour:13.5,winter:false,size:[1280,720],level:'full',origin};
const clean=r=>{
 for(const s of [r.title,...r.lines,r.text,r.link])assert.doesNotMatch(s,/null|NaN|undefined|Infinity|\?,|\[object/);
 assert.ok(r.title&&r.lines.length>0&&r.lines.length<=5&&r.lines.every(l=>l&&l.length<70),r.lines.join('\n'));
 assert.ok(r.text.includes(r.link));
};

test('The link brings back the same spot, direction and season',()=>{
 for(const [x,z,dir] of [[-280.41,79.05,-1.225],[0,0,0],[2499.99,-2499.5,7.5],[-.001,.004,-Math.PI]]){
  const link=placeLink({x,z,dir},false,origin+'?viegls#istaba=X'),[a,b,c]=parsePlace(hashOf(link));
  assert.ok(link.startsWith(origin+'#skats='),link);
  assert.ok(Math.abs(a-x)<.006&&Math.abs(b-z)<.006&&Math.abs(wrap(c-dir))<.001,link);
 }
 const snow=new URL(placeLink(car,true,origin));
 assert.equal(snow.search,'?ziema');assert.ok(parsePlace(snow.hash));
 assert.deepEqual(parsePlace('#skats=1%2C-2.5%2C0.5'),[1,-2.5,.5]);
});

test('A wrong address is not a place',()=>{
 for(const bad of ['',null,undefined,'#','#vieta=3','#skats=','#skats=1,2','#skats=1,2,3,4','#skats=a,b,c','#skats=NaN,0,0','#skats=1e3,0,0','#skats=6001,0,0','#skats=0,-6000.5,0','#skats=0,0,'+'9'.repeat(400),'x#skats=1,2,3'])assert.equal(parsePlace(bad),null,String(bad).slice(0,40));
 assert.deepEqual(parsePlace('#skats=6000,-6000,0'),[6000,-6000,0]);
});

test('A spot on a building names that building',()=>{
 for(const address of ['Aizputes iela 5A','Baznīcas iela 23A']){
  const b=addresses.get(address),[p,q]=b.p,point={x:(p[0]+q[0])/2,y:20,z:(p[1]+q[1])/2,distance:31.4,what:'Priekule · ēkas'};
  const r=describe({...base,car:{...addressStart(address),speed:0,kind:'bmw'},target:point,note:' Logs karājas gaisā '});
  clean(r);
  const [,first]=r.text.split('Tuvākās ēkas:\n');
  assert.ok(first.startsWith('- b.i '+b.i+' (town.buildings['+town.buildings.indexOf(b)+'])'),first.slice(0,120));
  assert.equal(r.title,address);
  assert.match(r.text,/Piezīme: Logs karājas gaisā\n/);assert.match(r.text,/Objekts: Priekule · ēkas/);assert.match(r.text,/31\.4 m no kameras/);
 }
});

test('The text has the car, camera, road, map and settings',()=>{
 const r=describe({...base,target:null});clean(r);
 for(const part of ['golf, x, z: ','45 km/h','aiz auto','Aizputes iela','segums ','GPS: 56.4','google.com/maps','versija 9.9','vasara','plkst. 13:30','1280x720','grafika full','PUNKTS NAV NORĀDĪTS'])assert.ok(r.text.includes(part),part);
 assert.ok(describe({...base,winter:true}).text.includes('ziema'));
 assert.ok(!r.text.includes('Spēlētājs'));
});

test('It works anywhere on the map, with little known',()=>{
 for(const [x,z] of [[0,0],[-1400,-2400],[2400,1300],[-5900,5900],[-185,-518]])for(const target of [null,{x:x+3,y:1,z:z-4,distance:9,what:''}])
  clean(describe({...base,view:null,note:undefined,car:{x,z,dir:3,speed:0,kind:'bmw'},target}));
 const tree=describe({...base,target:{x:-185.2,y:3,z:-518,distance:5,what:''}});
 assert.match(tree.text,/koks \(tree\) -185\.2, -518, augstums 13\.6 m, 0 m/);
});
