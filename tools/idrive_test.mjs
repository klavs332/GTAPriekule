import test from 'node:test';
import assert from 'node:assert/strict';
import {ahead} from '../src/way-ahead.js';

test('The navigation screen of the 330d counts the metres to the next turn and to the goal',()=>{
 // North is towards smaller z, so east is to the right of a car that goes north.
 const right=ahead([[0,0],[0,-100],[50,-100]]),left=ahead([[0,0],[0,-100],[-50,-100]]);
 assert.equal(right.left,150);assert.equal(right.turn.side,1);assert.ok(Math.abs(right.turn.at-100)<4);
 assert.equal(left.turn.side,-1);
 assert.equal(ahead([[0,0],[0,-300]]).turn,null);
 // A long bend is no turn, a corner of short pieces is one.
 const arc=r=>[[0,40],...Array.from({length:13},(_,i)=>[r-r*Math.cos(i*Math.PI/24),-r*Math.sin(i*Math.PI/24)]),[r+40,-r]];
 assert.equal(ahead(arc(120)).turn,null);assert.equal(ahead(arc(10)).turn.side,1);
 // At the goal, with nothing left to drive.
 assert.deepEqual(ahead([[5,5],[5,5]]),{left:0,turn:null});
});
