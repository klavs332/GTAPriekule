import {move,gripOn} from './dynamics.js';
import {peak} from './tuning.js';
// The three bars under every car of a lot, power, grip and pull from standstill, each a plain score out of 100 beside that of the
// player's own car. No units and no explanations: Gatis wanted a score and nothing else. Nothing is written down for a car. The time comes from driving it with dynamics.js on dry level asphalt, so a new car, a part
// or a change in the physics is in the bars by itself.
const FOOT={forward:true,back:false,left:false,right:false,hand:false},STEP=.01,GOAL=100/3.6,LONGEST=40;
const SLICE=5; // milliseconds of a frame for the driving, the panel still answers meanwhile
const known=new WeakMap(); // spec: seconds to 100 km/h, Infinity for one that never gets there. tuned() gives the same object for the same parts
/** The run from standstill, a piece at a time: returns the seconds, or null if there is more to drive after `until`. */
export function sprint(spec,until=Infinity){
 const before=known.get(spec);if(typeof before==='number')return before;
 const run=before||{c:{dir:0,speed:0,slip:0,steer:0,turn:0,spin:0,km:0},n:0};if(!before)known.set(spec,run);
 for(;;){
  const was=run.c.speed;move(run.c,STEP,FOOT,0,0,spec);run.n++;
  let time=null;
  if(run.c.speed>=GOAL)time=(run.n-(run.c.speed-GOAL)/(run.c.speed-was))*STEP;else if(run.n*STEP>=LONGEST)time=Infinity;
  if(time!==null){known.set(spec,time);return time}
  if(run.n%20===0&&performance.now()>=until)return null;
 }
}
// `score`: power runs from 54 to over 900, so it goes by the root. The shorter the time, the higher the score.
const rows=[
 {name:'Jauda',score:s=>Math.sqrt(peak(s).ps/900)},
 {name:'Saķere',score:s=>(gripOn(s.tyre,0,false)-.6)/.85},
 {name:'Uzrāviens',score:s=>3.4/sprint(s),drives:true}];
const points=(row,spec)=>Math.round(100*Math.max(.01,Math.min(1,row.score(spec))));
let queue=[];
function work(){
 const until=performance.now()+SLICE;
 while(queue.length){
  const job=queue[0];
  // The panel shows something else by now, or he drives again.
  if(!job.box.isConnected||job.box.closest('[hidden]')){queue.shift();continue}
  if([job.spec,job.mine].some(s=>s&&sprint(s,until)===null))break;
  queue.shift();paint(job.box,rows[2],job.spec,job.mine);
  if(performance.now()>=until)break;
 }
 if(queue.length)setTimeout(work,16);
}
function paint(box,row,spec,mine){
 const n=points(row,spec),[value,bar]=box.children[rows.indexOf(row)].querySelectorAll('strong,i');
 value.textContent=n;bar.style.setProperty('--n',n/100);
 if(!mine)return;
 const m=points(row,mine),how=n>m?'better':n<m?'worse':'';
 bar.style.setProperty('--m',m/100);bar.className='beside '+how;value.className=how;
}
/** The bars of a car. With `mine`, the spec of his own, each also shows where that one stands. */
export function carBars(spec,mine=null){
 const box=document.createElement('div');box.className='carBars';
 for(const row of rows){
  const one=document.createElement('div');one.innerHTML='<u></u><strong>…</strong><i></i>';one.querySelector('u').textContent=row.name;box.append(one);
  if(!row.drives)paint(box,row,spec,mine);
 }
 if(!queue.length)setTimeout(work,16);
 queue.push({box,spec,mine});return box;
}
