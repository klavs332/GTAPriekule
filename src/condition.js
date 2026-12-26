import {clamp} from './height.js';
import {curve} from './dynamics.js';
import {peak,program,remap,stage2} from './tuning.js';
// What is broken in a car, system by system, and what follows from it: the lamps beside the speedometer, the
// spec that dynamics.js drives, and how far Gatis can go with the program. Every system is 100 when whole, 0 when
// ruined. The bodywork is not here: that is `shape` in career.js and changes nothing about the way the car drives.
// Everything in this file is an estimate for the game, tuned by tools/condition_test.mjs.

/** Euros for one per cent, the fault code Gatis' computer shows, below what the lamp is amber (`warn`) and red (`bad`). */
export const systems={
 motors:{name:'Motors',code:'P0300',price:12,warn:75,bad:40},
 dzese:{name:'Dzesēšana',code:'P0217',price:4,warn:60,bad:30},
 ella:{name:'Eļļas sistēma',code:'P0520',price:3,warn:60,bad:35},
 bremzes:{name:'Bremzes',code:'C0035',price:5,warn:70,bad:40},
 piekare:{name:'Piekare un stūre',code:'C0455',price:6,warn:70,bad:40},
 riepas:{name:'Riepas',code:'C0750',price:1.5,warn:75,bad:45} // for each of the four
};
const single=Object.keys(systems).filter(id=>id!=='riepas');
/** Degrees: what the thermostat holds, where the lamp comes on, where it turns red and the engine starts to suffer. */
export const HEAT={calm:90,warn:108,bad:116,most:135};
/** Bars in a tyre at 100. */
export const BAR=2.3;
export const whole=()=>({motors:100,dzese:100,ella:100,bremzes:100,piekare:100,riepas:[100,100,100,100],greizs:0,temp:HEAT.calm});
const number=(v,low,high,usual)=>Number.isFinite(v)?clamp(v,low,high):usual;
/** As stored; a car from before this existed is whole. */
export function restored(o){
 const t=whole();if(!o||typeof o!=='object')return t;
 for(const id of single)t[id]=number(o[id],0,100,100);
 t.riepas=t.riepas.map((v,i)=>number(o.riepas?.[i],0,100,v));
 t.greizs=number(o.greizs,-1,1,0);t.temp=number(o.temp,20,HEAT.most,HEAT.calm);return t;
}
/** Health of a system in per cent: of the tyres the worst one. */
export const health=(c,id)=>id==='riepas'?Math.min(...c.riepas):c[id];

// --- how it breaks
const FROM=4,MOST=24; // m/s into the obstacle: less only scratches, more does no more
/** One blow in the space of the car: x to the right, z to the rear, as in contact.js. The place decides what breaks. */
export function strike(c,{x,z,nx,nz,speed}){
 if(!(speed>FROM))return false;
 const v=Math.min(speed,MOST),less=(id,over,by)=>{if(v>over)c[id]=Math.max(0,c[id]-(v-over)*by)};
 const along=Math.abs(nz)>=Math.abs(nx),side=Math.sign(x)||1,front=z<0;
 if(along&&front){less('dzese',FROM,2.4);less('motors',7,1.6);less('ella',8,1.5)}
 if(!along||Math.abs(x)>.45){
  const i=(front?0:2)+(side>0?1:0);if(v>5)c.riepas[i]=Math.max(0,c.riepas[i]-(v-5)*(along?1.6:2.6));
  less('piekare',FROM,along?1.1:1.8);if(!along)less('bremzes',6,1.7);
  c.greizs=clamp(c.greizs+side*(v-FROM)*.06,-1,1); // the wheels point a little to the side that was hit
 }else less('piekare',FROM,.6);
 return true;
}
const powers=new WeakMap(),stockKw=spec=>{if(!powers.has(spec))powers.set(spec,peak(spec).kw);return powers.get(spec)};
// The radiator carries off `spare` times what the factory engine makes flat out at speed, `still` of that with the fan
// alone. So a whole car never gets hot, whatever is in it, and a holed radiator is found out first by a strong program.
const COOL={share:.8,idle:3,spare:2.4,still:.35,fast:18,air:20,at:HEAT.warn,mass:58};
/** Seconds of driving: heat, leaks and the wear that a neglected fault brings. `engine` as from dynamics.js, `spec` the factory's. */
export function live(c,dt,engine,spec,worn,t,speed=0){
 const kw=Math.max(0,engine.load)*curve(worn.engine.torque,engine.rpm)*engine.rpm/9549.3;
 const stock=stockKw(spec),air=COOL.still+(1-COOL.still)*clamp(Math.abs(speed)/COOL.fast,0,1);
 const made=COOL.idle+kw*COOL.share,can=stock*COOL.share*COOL.spare*air*Math.max(.1,c.dzese/100)/(COOL.at-COOL.air); // kW, kW per degree
 // Below its temperature the thermostat stays shut and the engine only warms up.
 const out=c.temp<=HEAT.calm?0:can*(c.temp-COOL.air)*clamp((c.temp-HEAT.calm)/6,0,1);
 c.temp=clamp(c.temp+(made-out)/COOL.mass*dt,20,HEAT.most);
 if(c.dzese<systems.dzese.warn)c.dzese=Math.max(Math.min(c.dzese,15),c.dzese-.03*dt);
 if(c.ella<systems.ella.warn)c.ella=Math.max(Math.min(c.ella,10),c.ella-.03*dt);
 for(let i=0;i<4;i++)if(c.riepas[i]<85)c.riepas[i]=Math.max(Math.min(c.riepas[i],20),c.riepas[i]-.1*dt);
 let wear=0;
 if(c.temp>HEAT.bad)wear+=(c.temp-HEAT.bad)*.08;
 if(c.ella<systems.ella.bad)wear+=.3*(1-c.ella/systems.ella.bad)*clamp((engine.rpm-1500)/2000,0,1);
 // A sick engine does not stand a program for long. A whole one does.
 if(c.motors<80&&engine.load>.7)wear+=.0015*program(t);
 if(wear)c.motors=Math.max(0,c.motors-wear*dt);
}

// --- what the driver feels
/** Share of the power that is left. Below 25 per cent the computer allows only its emergency program. */
export function strength(c){
 const sick=c.motors>=90?1:1-.4*(90-c.motors)/90,hot=1-.4*clamp((c.temp-HEAT.bad)/(HEAT.most-HEAT.bad),0,1);
 return Math.min(c.motors<25?.55:1,sick)*hot;
}
const step=v=>Math.round(v/4),made=new WeakMap();
/** The spec of this car with its faults in it. The same object until something has changed enough to be felt. */
export function worn(spec,c){
 const key=[...single.map(id=>step(c[id])),...c.riepas.map(step),Math.round(c.greizs*5),Math.round(Math.max(0,c.temp-HEAT.bad)/3)].join();
 const last=made.get(c);if(last?.spec===spec&&last.key===key)return last.result;
 let result=spec;
 const power=strength(c),lost=c.riepas.map(p=>p>=85?0:(85-p)/85),mean=(a,b)=>(a+b)/2,bent=c.piekare>=90?0:(90-c.piekare)/90;
 const pull=mean(lost[1],lost[3])-mean(lost[0],lost[2]),weak=c.bremzes>=90?0:(90-c.bremzes)/90;
 if(power<1||weak||bent||lost.some(Boolean)){
  const E=spec.engine,T=spec.tyre,S=spec.suspension;
  result={...spec,
   engine:{...E,torque:E.torque.map(([n,v])=>[n,v*power]),boost:E.boost.map(([n,v])=>[n,v*power])},
   brakes:{...spec.brakes,force:spec.brakes.force*(1-.45*weak)},
   // A flat tyre holds a third less; a bent arm leaves the others standing askew.
   tyre:{...T,balance:[T.balance[0]*(1-.35*mean(lost[0],lost[1]))*(1-.06*bent),T.balance[1]*(1-.35*mean(lost[2],lost[3]))*(1-.06*bent)]},
   aero:{...spec.aero,roll:spec.aero.roll*(1+2*lost.reduce((a,b)=>a+b)/4)},
   suspension:{...S,roll:S.roll*(1+.35*bent)},
   steering:{...spec.steering,bent:clamp(.009*bent*c.greizs+.009*pull,-.012,.012)}};
 }
 made.set(c,{spec,key,result});return result;
}

// --- the lamps
const bars=p=>(p/100*BAR).toFixed(1).replace('.',',');
const corners=['priekšā pa kreisi','priekšā pa labi','aizmugurē pa kreisi','aizmugurē pa labi'];
const words={
 motors:c=>c.motors<25?'Avārijas režīms: motors velk tikai pusi':'Dzinēja lampiņa: jauda −'+Math.round((1-strength({...c,temp:HEAT.calm}))*100)+' %',
 temp:c=>c.temp>HEAT.bad?'Motors vārās! Atlaid gāzi':c.temp>HEAT.warn?'Motors karst':'Dzesēšanas šķidrums tek',
 ella:c=>c.ella<systems.ella.bad?'Nav eļļas spiediena! Motors dilst':'Maz eļļas',
 riepas:c=>{const p=Math.min(...c.riepas);return 'Riepa '+corners[c.riepas.indexOf(p)]+': '+bars(p)+' bar'},
 bremzes:c=>'Bremzes ķer vājāk',piekare:()=>'Stūre velk uz sāniem'};
/** Lamps that are lit, always in the same order: {id,bad,note,text}. `note` is the short figure under the picture. */
export function lamps(c){
 const list=[],add=(id,warn,bad,note='')=>{if(warn||bad)list.push({id,bad,note,text:words[id](c)})};
 const low=id=>health(c,id)<systems[id].warn,ruined=id=>health(c,id)<systems[id].bad;
 add('motors',low('motors'),ruined('motors'));
 add('temp',low('dzese')||c.temp>HEAT.warn,c.temp>HEAT.bad,c.temp>HEAT.warn?Math.round(c.temp)+'°':'');
 add('ella',low('ella'),ruined('ella'));
 add('riepas',low('riepas'),ruined('riepas'),bars(Math.min(...c.riepas)));
 add('bremzes',low('bremzes'),ruined('bremzes'));
 add('piekare',low('piekare'),ruined('piekare'));
 return list;
}

// --- the workshop and Gatis
/** Euros to make a system whole. */
export const costOf=(c,id)=>Math.ceil((id==='riepas'?c.riepas.reduce((sum,p)=>sum+100-p,0):100-c[id])*systems[id].price-.01);
/** Repairs for so many euros, as far as they go: nobody is left standing because he cannot pay for all of it. */
export function mend(c,id,money){
 const cost=costOf(c,id);if(cost<=0)return 0;
 const share=Math.min(1,money/cost);if(share<=0)return 0;
 if(id==='riepas')c.riepas=c.riepas.map(p=>p+(100-p)*share);else c[id]+=(100-c[id])*share;
 if(share===1){if(id==='dzese')c.temp=Math.min(c.temp,HEAT.calm);if(id==='piekare')c.greizs=0}
 return share===1?cost:Math.floor(money);
}
/** How fit the engine is for a program, 0 to 1: itself first, then its water and oil. */
export const fitness=c=>Math.min(c.motors,50+c.dzese/2,50+c.ella/2)/100;
const from=(c,low,high,none,full)=>{const f=fitness(c);return f<none?null:{low,high:low+Math.round((high-low)*clamp((f-none)/(full-none),0,1))}};
/** What Gatis can get out of this engine as it is now: {low,high} in per cent, null when he does not touch it. */
export const remapRange=c=>from(c,remap.low,remap.high,.4,.9);
export const stage2Range=c=>from(c,stage2.low,stage2.high,.7,.9);
