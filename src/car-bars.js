import {move,gripOn} from './dynamics.js';
import {peak} from './tuning.js';
// The three bars under every car of a lot: power, grip and the time to 100 km/h, beside those of the player's own car.
// Nothing is written down for a car. The time comes from driving it with dynamics.js on dry level asphalt, so a new car, a part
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
const comma=(n,d)=>n.toFixed(d).replace('.',','),fill=n=>Math.max(.04,Math.min(1,n));
// `of` is the figure, `long` how much of the bar it fills. Power runs from 54 to over 900, so its bar goes by the root.
// For the time a longer bar is a quicker car. `less` marks the one where the smaller figure is the better one.
const rows=[
 {name:'Jauda',of:s=>peak(s).ps,long:n=>Math.sqrt(n/900),show:n=>Math.round(n)+' ZS',digits:0},
 {name:'Saķere',of:s=>gripOn(s.tyre,0,false),long:n=>(n-.6)/.85,show:n=>comma(n,2),digits:2},
 {name:'0–100 km/h',of:sprint,long:n=>3.4/n,show:n=>n===Infinity?'–':comma(n,1)+' s',digits:1,less:true}];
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
 const n=row.of(spec),[value,by,bar]=box.children[rows.indexOf(row)].querySelectorAll('strong,small,i');
 value.textContent=row.show(n);bar.style.setProperty('--n',fill(row.long(n)));
 if(!mine)return;
 const m=row.of(mine),d=+n.toFixed(row.digits)-+m.toFixed(row.digits);
 bar.style.setProperty('--m',fill(row.long(m)));bar.classList.add('beside');
 if(!Number.isFinite(d)||Math.abs(d)<.5*10**-row.digits)return;
 const better=row.less?d<0:d>0;
 by.textContent=(d>0?'+':'−')+comma(Math.abs(d),row.digits);bar.classList.add(better?'better':'worse');by.className=better?'better':'worse';
}
/** The bars of a car. With `mine`, the spec of his own, each also shows where that one stands and the difference. */
export function carBars(spec,mine=null){
 const box=document.createElement('div');box.className='carBars';
 for(const row of rows){
  const one=document.createElement('div');one.innerHTML='<u></u><strong>…</strong><small></small><i></i>';one.querySelector('u').textContent=row.name;box.append(one);
  if(row.of!==sprint)paint(box,row,spec,mine);
 }
 if(!queue.length)setTimeout(work,16);
 queue.push({box,spec,mine});return box;
}
