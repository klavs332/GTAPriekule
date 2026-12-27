// Tests of the place report: the link back to a spot and the text for the developer.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
const out=await build({stdin:{resolveDir:fileURLToPath(new URL('../src/',import.meta.url)),contents:`
 export * from './place-report.js';export * from './place-marks.js';export {town,addresses,addressStart,wrap} from './town.js'`},
 bundle:true,write:false,format:'esm',platform:'node',loader:{'.bin':'binary','.hdr':'binary','.jpg':'dataurl'}});
const {describe,summary,shape,probes,measure,closeup,facing,MOST,placeLink,parsePlace,town,addresses,addressStart,wrap}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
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
 for(const [x,z,dir] of [[-280.41,79.05,-1.225],[0,0,0],[2499.99,-2499.5,7.5],[7710,302.01,.5],[-4810,-6340,.4],[-3181,2997,1.286],[1380,4336,1.824],[-.001,.004,-Math.PI]]){
  const link=placeLink({x,z,dir},false,origin+'?viegls#istaba=X'),[a,b,c]=parsePlace(hashOf(link));
  assert.ok(link.startsWith(origin+'#skats='),link);
  assert.ok(Math.abs(a-x)<.006&&Math.abs(b-z)<.006&&Math.abs(wrap(c-dir))<.001,link);
 }
 const snow=new URL(placeLink(car,true,origin));
 assert.equal(snow.search,'?ziema');assert.ok(parsePlace(snow.hash));
 assert.deepEqual(parsePlace('#skats=1%2C-2.5%2C0.5'),[1,-2.5,.5]);
});

test('A wrong address is not a place',()=>{
 for(const bad of ['',null,undefined,'#','#vieta=3','#skats=','#skats=1,2','#skats=1,2,3,4','#skats=a,b,c','#skats=NaN,0,0','#skats=1e3,0,0','#skats=7801,0,0','#skats=0,-6000.5,0','#skats=-4000,-7501,0','#skats=0,0,'+'9'.repeat(400),'x#skats=1,2,3'])assert.equal(parsePlace(bad),null,String(bad).slice(0,40));
 assert.deepEqual(parsePlace('#skats=6000,-6000,0'),[6000,-6000,0]);
});

test('A spot on a building names that building',()=>{
 for(const address of ['Aizputes iela 5A','Baznīcas iela 23A']){
  const b=addresses.get(address),[p,q]=b.p,point={x:(p[0]+q[0])/2,y:20,z:(p[1]+q[1])/2,distance:31.4,what:'Priekule · ēkas'};
  const r=describe({...base,car:{...addressStart(address),speed:0,kind:'bmw'},marks:[{target:point,color:0,note:' Logs karājas gaisā '}]});
  clean(r);
  const [,first]=r.text.split('Tuvākās ēkas:\n');
  assert.ok(first.startsWith('- b.i '+b.i+' (town.buildings['+town.buildings.indexOf(b)+'])'),first.slice(0,120));
  assert.equal(r.title,address);
  assert.match(r.text,/Piezīme: Logs karājas gaisā\n/);assert.match(r.text,/Objekts: Priekule · ēkas/);assert.match(r.text,/31\.4 m no kameras/);
 }
});

test('The text has the car, camera, road, map and settings',()=>{
 const r=describe(base);clean(r);
 for(const part of ['golf, x, z: ','45 km/h','aiz auto','Aizputes iela','segums ','GPS: 56.4','google.com/maps','versija 9.9','vasara','plkst. 13:30','1280x720','grafika full','PUNKTS NAV NORĀDĪTS'])assert.ok(r.text.includes(part),part);
 assert.ok(describe({...base,winter:true}).text.includes('ziema'));
 assert.ok(!r.text.includes('Spēlētājs'));
});

test('It works anywhere on the map, with little known',()=>{
 for(const [x,z] of [[0,0],[-1400,-2400],[2400,1300],[-5900,5900],[-185,-518]])for(const target of [null,{x:x+3,y:1,z:z-4,distance:9,what:''}])for(const marks of [[],[{target}]])
  clean(describe({...base,view:null,note:undefined,car:{x,z,dir:3,speed:0,kind:'bmw'},marks}));
 const tree=describe({...base,marks:[{target:{x:-185.2,y:3,z:-518,distance:5,what:''}}]});
 assert.match(tree.text,/koks \(tree\) -185\.2, -518, augstums 13\.6 m, 0 m/);
});

const circle=(u,v,r,turns=1)=>Array.from({length:60},(_,i)=>[u+Math.cos(i/59*6.283*turns)*r,v+Math.sin(i/59*6.283*turns)*r]);
test('A stroke is a point, a line or an outline',()=>{
 assert.equal(shape([[.5,.5]],1.78).kind,'punkts');assert.equal(shape([[.5,.5],[.503,.502]],1.78).kind,'punkts');
 assert.equal(shape([[.1,.5],[.3,.52],[.6,.5]],1.78).kind,'līnija');
 assert.equal(shape([[.1,.8],[.3,.5],[.5,.8]],1.78).kind,'līnija','a roof is not an outline');
 assert.equal(shape([[.1,.5],[.5,.5],[.1,.503]],1.78).kind,'līnija','there and back');
 for(const turns of [.92,1,1.15])assert.equal(shape(circle(.5,.5,.1,turns),1.78).kind,'laukums','a hand does not close it exactly '+turns);
 const scribble=Array.from({length:21},(_,i)=>[i%2?.6:.3,.4+i*.01]),area=shape(scribble,1.78);
 assert.equal(area.kind,'laukums');assert.ok(area.area.length<=6,'scribbled over: only the outer edge counts');
 for(const [u,v] of probes(area,1.78).within)assert.ok(u>.3&&u<.6&&v>.4&&v<.6);
});
test('An outline tells what is in it, where its edge is and how large it is',()=>{
 // Looking north from 2 m, at a wall 10 m away with the sky above 45 % of the picture.
 const eye={x:0,y:2,z:0,dir:0,pitch:0,fov:90},wall=([u,v])=>v<.45?null:{x:(2*u-1)*10,y:2+(1-2*v)*10,z:-10,distance:10,what:u<.5?'siena':'žogs',normal:[0,0,1],at:u<.5?undefined:[4,0,-10]};
 const mark=shape(circle(.5,.6,.1)),m=measure(mark,all=>all.map(wall),eye);
 assert.ok(Math.hypot(m.target.x,m.target.y)<.05);assert.ok(m.size.every(v=>Math.abs(v-4)<.05),String(m.size));
 assert.deepEqual(m.things.map(t=>t.what).sort(),['siena','žogs']);assert.ok(Math.abs(m.things.reduce((s,t)=>s+t.share,0)-1)<1e-9);
 assert.deepEqual(m.things.find(t=>t.what==='žogs').stands,[[4,0,-10]]);assert.equal(m.path.length,12);
 assert.equal(facing(m.target.normal),'stāva virsma pret D');assert.equal(facing([0,1,0]),'līdzena virsma');assert.equal(facing([-1,0,0]),'stāva virsma pret R');
 // A wire against the sky: the finger is a little off.
 const wire=measure(shape([[.5,.445]]),all=>all.map(wall),eye);assert.ok(wire.target);
 const sky=measure(shape([[.5,.1]]),all=>all.map(wall),eye);assert.equal(sky.target,null);clean(describe({...base,marks:[{...shape([[.5,.1]]),...sky,color:0}]}));
 const near=closeup(mark);assert.ok(near.x<=.4&&near.x+near.w>=.6&&near.y<=.5&&near.y+near.w>=.7&&near.w<.4);assert.equal(closeup(shape(circle(.5,.5,.45))),null);
});
test('A full report with every mark fits in the inbox',()=>{
 const b=addresses.get('Aizputes iela 5A'),long='Priekule · privātmāju priekšdārzi · src/verges.js · materiāls kaut kas garš',said='ā'.repeat(200);
 const hit=i=>([u,v])=>({x:b.x+(u-.5)*4+i*.3,y:12.345,z:b.z+(v-.5)*4,distance:33.3,what:long+Math.round(u*30),normal:[0,.5,.8],at:[b.x,3,b.z]});
 const marks=Array.from({length:MOST},(_,i)=>{const m=shape(circle(.5,.5,.1+i*.02));return {...m,...measure(m,all=>all.map(hit(i)),view),color:i,note:said}});
 const r=describe({...base,marks});clean(r);
 assert.ok(r.text.length<12000,'the inbox takes 12000 letters, here '+r.text.length);
 assert.equal(r.captions.length,MOST);for(let i=1;i<=MOST;i++)assert.ok(r.text.includes(i+'. ATZĪME'));
 assert.match(r.text,/Vieta pie ēkas b\.i \S+: mala p\[\d+\] līdz p\[\d+\]/);assert.match(r.text,/node tools\/shot\.mjs tools\/scenes\.js \S+ "x=/);
 assert.equal(summary([{note:' a '},{note:''},{note:'c'}],'kopā'),'kopā; 1: a; 3: c');assert.equal(summary([{note:'a'}]),'a');
});
