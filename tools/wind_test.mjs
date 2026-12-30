import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {gusts,breeze,windTime,blow,swayingYards} from '../src/wind.js';
// The shader text itself, read as JavaScript.
const field=Function('p','time','const windForce=0,{sin}=Math,vec2=(x,y)=>[x,y],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],smoothstep=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};'
 +/\{([^]*)\}/.exec(gusts)[1].replaceAll('float ','let '));
test('smoke, loose leaves and rustling follow the gust that bends the trees',()=>{
 for(let i=0;i<200;i++){
  const x=i*7-1200,z=420-i*5,t=211+i*.25;
  assert.ok(Math.abs(breeze(x,z,t)-field([x,z],t))<1e-6);
 }
});
test('a gust is felt everywhere sooner or later and never leaves 0 to 1',()=>{
 let low=1,high=0;
 for(let i=0;i<4000;i++){const v=field([i*3.7%900,i*7.1%700],i*.31);assert.ok(v>=0&&v<=1);low=Math.min(low,v);high=Math.max(high,v)}
 assert.ok(low<.05&&high>.95,low+' '+high)});
test('gusts travel downwind at the pace of a light breeze',()=>{
 // Which speed along the wind (.8,.6) keeps the pattern most alike half a second later?
 let best=0,least=1e9;
 for(let v=-12;v<=12;v+=.5){let sum=0;for(let i=0;i<900;i++){const a=i*1.3,b=i*37%200,x=.8*a-.6*b,z=.6*a+.8*b,d=v*.5;sum+=(field([x,z],40)-field([x+.8*d,z+.6*d],40.5))**2}if(sum<least){least=sum;best=v}}
 assert.ok(best>=5&&best<=8,best+' m/s')});
test('nothing jumps when the clock of the wind starts again',()=>{
 for(let i=0;i<200;i++)assert.ok(Math.abs(field([i*11,i*5],6283.185)-field([i*11,i*5],0))<.01)});
test('one clock and one field for everything that grows',()=>{
 blow();assert.ok(windTime.value>0);
 for(const f of ['trees','grass','greenery','reeds','verges','hedge']){
  const text=fs.readFileSync(new URL('../src/'+f+'.js',import.meta.url),'utf8');
  assert.ok(/blow\(\)/.test(text)&&/from '\.\/wind\.js'/.test(text),f);assert.ok(!/gust=\.55/.test(text),f)}});
test('on the shoulders only the tips of the tufts bend, and nothing else is painted with their place in the picture',()=>{
 const m={},s={uniforms:{},vertexShader:'#include <begin_vertex>'};swayingYards(m);m.onBeforeCompile(s);
 assert.equal(s.uniforms.time,windTime);assert.match(s.vertexShader,/\.285/);
 const text=fs.readFileSync(new URL('../src/verges.js',import.meta.url),'utf8');
 assert.ok(text.includes('tip?.285:.25'));assert.equal(text.split('.285').length,2)});
