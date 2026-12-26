import test from 'node:test';
import assert from 'node:assert/strict';
import {updates} from '../src/updates.js';
import {hasNews,watchRelease} from '../src/news.js';

test('A first visit remembers the version. An older save gets the news, a current one does not',()=>{
 const store={},read=k=>store['priekule.'+k],save=(k,v)=>store['priekule.'+k]=v;
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:store});
 assert.equal(hasNews(read,save),false);
 assert.equal(read('versija'),updates[0].version);
 assert.equal(hasNews(read,save),false);
 save('versija',updates[1].version);
 assert.equal(hasNews(read,save),true);
 assert.equal(read('versija'),updates[1].version,'only mark it seen when the panel actually opens');
 delete store['priekule.versija'];save('car','golf');
 assert.equal(hasNews(read,save),true);
 delete globalThis.localStorage;
});

test('A new game file is announced once without downloading it, even after losing the connection',async t=>{
 let next,notices=0;
 const requests=[],tags=['"first-gzip"','W/"first-br"',null,'"second-gzip"'];
 globalThis.location={protocol:'file:',pathname:'/Priekule.html'};
 globalThis.document={hidden:false};
 t.mock.method(globalThis,'fetch',async(path,{method,cache})=>{
   requests.push([path,method,cache]);
   const tag=tags.shift();if(!tag)throw Error('offline');
   return {ok:true,headers:new Headers({ETag:tag})};
 });
 t.mock.method(globalThis,'setTimeout',fn=>{next=fn});
 const notice=()=>notices++;
 watchRelease(notice);assert.equal(requests.length,0);
 location.protocol='https:';
 await watchRelease(notice);
 assert.deepEqual(requests,[['/Priekule.html','HEAD','no-store']]);
 document.hidden=true;await next();assert.equal(requests.length,1);
 document.hidden=false;await next();await next();assert.equal(notices,0);
 const last=next;next=null;await last();
 assert.equal(notices,1);assert.equal(next,null);
 delete globalThis.location;delete globalThis.document;
});

test('A page that was old when it opened is noticed at the first check',async t=>{
 let own='/d/old.js',notices=0;
 globalThis.location={protocol:'https:',pathname:'/'};
 globalThis.document={hidden:false,get scripts(){return [{textContent:'window.loadGame=code=>{}'},{textContent:'loadGame("'+own+'")'}]}};
 t.mock.method(globalThis,'setTimeout',()=>{});
 t.mock.method(globalThis,'fetch',async()=>({ok:true,headers:new Headers({ETag:'"new"'}),text:async()=>'<script>loadGame("/d/new.js")</script>',arrayBuffer:async()=>null}));
 await watchRelease(()=>notices++);assert.equal(notices,1);
 own='/d/new.js';
 await watchRelease(()=>notices++);assert.equal(notices,1);
 delete globalThis.location;delete globalThis.document;
});
