import test from 'node:test';
import assert from 'node:assert/strict';
import {marked,onlyVersion,verdict} from './makonis.mjs';
import {next,quiet} from './serveris.mjs';
const run=(conclusion,event='push')=>({event,conclusion,status:conclusion?'completed':'in_progress'});
const green=run('success'),red=run('failure'),stopped=run('cancelled'),busy=run(null);

test('Only the notes and the built page make a version commit',()=>{
 assert.ok(onlyVersion(['Priekule.html','src/updates.js'])&&onlyVersion(['src/updates.js']));
 for(const files of [[],['Priekule.html','src/updates.js','src/game.js'],['tools/build.mjs'],['src/updates.js.bak']])assert.ok(!onlyVersion(files),String(files));
});
test('A release needs green tests of this commit, or of the one before a version commit',()=>{
 assert.equal(verdict([green]),'zaļi');
 assert.equal(verdict([busy],[green]),'iepriekš');
 assert.equal(verdict([],[green]),'iepriekš','a version commit has no run of its own');
 assert.equal(verdict([],[busy]),'gaida');
 assert.equal(verdict(marked([{context:'testi-pr',state:'success'}])),'zaļi','tested at the PR');
 assert.equal(verdict([red],marked([{context:'testi-pr',state:'success'}])),'sarkani');
 assert.deepEqual([marked([]),marked([{context:'cits',state:'success'}]),marked([{context:'testi-pr',state:'failure'}])],[[],[],[]]);
 assert.equal(verdict([stopped],[green]),'iepriekš');
 assert.equal(verdict([red],[green]),'sarkani','its own failure counts');
 assert.equal(verdict([busy],[red]),'gaida');
 assert.equal(verdict([busy],[stopped]),'gaida');
 assert.equal(verdict([stopped]),'sarkani');
 assert.equal(verdict([]),'nav');
 assert.equal(verdict([],[red]),'sarkani');
 assert.equal(verdict([run('success','pull_request')],[run('success','pull_request')]),'nav','a branch is not main');
});
test('The server takes only a green version commit that continues what is live',()=>{
 const look=({files='src/updates.js\nPriekule.html',base='live',state='success',found='v'}={})=>next((...a)=>{
  if(a[0]==='log')return a.includes('--format=%s')?'Versija 1.60: x':found;
  if(a[0]==='merge-base')return base;if(a[0]==='diff')return files;if(a[0]==='rev-parse')return 'before';throw Error(a.join(' '));
 },what=>what.startsWith('actions/')?{workflow_runs:state==='busy'?[{head_sha:'before',event:'push',status:'in_progress',conclusion:null}]:state==='failure'?[{head_sha:'before',event:'push',status:'completed',conclusion:'failure'}]:[]}
  :what==='commits/before/statuses'&&state==='success'?[{context:'testi-pr',state:'success'}]:[],'live','main');
 assert.deepEqual(look(),{commit:'v',name:'Versija 1.60'});
 assert.match(look({found:''}).wait,/nav/);
 assert.match(look({base:'old'}).wait,/neturpina/,'work released from elsewhere would be lost');
 assert.match(look({files:'src/updates.js\nPriekule.html\nserver/server.mjs'}).wait,/ne tikai/,'code hidden in a version commit');
 assert.match(look({state:'failure'}).wait,/sarkani/);assert.equal(look({state:'failure'}).again,false);
 assert.equal(look({state:'busy'}).again,true);
});
test('Izlaišana gaida sacīkšu beigas, bet ne mūžīgi un ne tad, ja serveris neatbild',async()=>{
  const pause=async()=>{},said=[],say=s=>said.push(s);let left=3;
  assert.equal(await quiet(async()=>left--,{pause,say}),6);assert.equal(said.length,1);
  assert.equal(await quiet(async()=>1,{pause,most:20}),20);
  assert.equal(await quiet(async()=>0,{pause,say}),0);
  assert.equal(await quiet(async()=>undefined,{pause}),0,'vecais serveris skaitu nedod');
  assert.equal(await quiet(async()=>{throw Error('nav')},{pause}),0);assert.equal(said.length,1);
});
