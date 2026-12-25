import test from 'node:test';
import assert from 'node:assert/strict';
import {marked,onlyVersion,verdict} from './makonis.mjs';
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
