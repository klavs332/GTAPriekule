// Scene 02, "Pie Getza loga": the driver's seat of the yellow Getz on the starting grid, one shot of 29 seconds.
// Gatis comes over from the Golf, opens the player's beer with the player's lighter and threatens him.
// All places are in the metres of the Getz: x to the right, y up, -z ahead, the ground at 0. Everything is worked out
// from the time alone, so any moment can be drawn by itself (tools/film.mjs). The words and noises are in scene02-sound.js.
import * as T from 'three';
import {castActor} from './actors.js';
import * as sound from './scene02-sound.js';
import {bottle,carDoor,crown,lighter,phone,shade} from './props.js';
import {clamp,drift,during,keyed,mix,puppet,rise,stride} from './puppet.js';
import {acting,body as standing,glances,hands} from './kit.js';
import {onlookers} from '../onlookers.js';
import {plainMaterial} from '../instances.js';
import {enamel} from '../car.js';

export const id='getza-logs',length=29,title='Pie Getza loga';
/** The sky at which the sun is on his face, see skyTime in light.js. */
export const clouds=4;
/** The picture stops under the receipt long enough to read it, then catches up: [stops, goes on, has caught up]. */
export const FREEZE=[5.6,7.1,7.7];
/** The stop makes the scene this much longer. All tables here and in scene02-sound.js are in the time without it: `told(t)`. */
const EXTRA=length-28,told=t=>t<=FREEZE[0]?t:Math.max(FREEZE[0],t-EXTRA),late=c=>c.at!=='crowd'&&c.t>FREEZE[0]+.1?{...c,t:c.t+EXTRA,...c.end&&{end:c.end+EXTRA}}:c;
export const shown=t=>{const [a,b,c]=FREEZE;return t<=a?t:t<=b?a:t>=c?t-EXTRA:a+(t-b)*(c-EXTRA-a)/(c-b)};
export const stamp={from:FREEZE[0],to:FREEZE[1],name:'GATIS',trade:'ČIPOTĀJS',deed:'IZDZERS TAVU ALU!'};
export const {clips}=sound,cues=sound.cues.map(late),speech=sound.speech.map(late),crowd=t=>sound.crowd(told(t)),mouth=(who,t)=>sound.mouth(who,told(t));

// --- the places
const PI=Math.PI,v=(x,y,z)=>new T.Vector3(x,y,z);
export const EYE=v(-.355,1.205,.261);
const SEAT=v(-3.87,.60,-5.72),DASH=v(-.575,.985,-.665),POCKET=v(-.70,.50,-.12),LAP=v(-.265,.700,-.09),SILL=.875;
const BONNET=v(-.1,.93,-1.55),FILMING=v(-6.2,1.5,.4),CRATE=v(-3.5,.9,-4.4),TOMASS=[-3.72,-2.30];

// --- Gatis: the ground under him, and when his soles come down (.06 s after the steps in the sound)
export const LANDS=[-2,-1,.74,1.00,1.48,...sound.approach,4.66,5.02,22.78,...sound.away,24.23,...sound.returning,26.78];
const where=keyed([[0,-4.70,-5.45],[1.12,-4.72,-5.30],[2.0,-4.65,-4.18,'go'],[2.65,-3.98,-3.20,'go'],[3.85,-2.46,-1.34,'go'],[4.85,-1.47,-.14],
 [22.43,-1.47,-.14],[22.95,-1.82,-.68,'go'],[23.48,-2.32,-1.68,'go'],[24.0,-2.78,-2.38],[24.24,-2.80,-2.42],[24.85,-3.54,-3.30,'go'],[25.45,-4.56,-4.02,'go'],[25.95,-4.82,-4.85,'go'],[26.45,-4.72,-5.55],[27.0,-4.05,-6.10]]);
const facing=keyed([[0,-1.5],[.95,-1.45],[1.40,-.8,'go'],[1.8,-.02,'go'],[2.35,.35,'go'],[3.0,.70,'go'],[3.8,.85,'go'],[4.8,1.28],[22.42,1.28],[23.21,-1.98],[23.90,-1.28],[24.24,-1.32],[24.7,-2.30],[25.2,-2.35],[25.7,-3.05],[26.4,-3.14]]);
const stance=keyed([[0,.10,0],[4.3,.10,0],[5.0,.19,.16],[22.4,.19,.16],[22.9,.11,0]]);
const path=t=>[...where(t),...facing(t),...stance(t)];
const beats=stride(LANDS);
/** Down at the window: 1 while the place of his eyes counts instead of how he stands. */
const low=t=>during(t,4.35,5.35,22.4,22.92);
const eyesAt=keyed([[4.3,-1.15,1.52,-.10],[5.35,-1.01,1.235,-.13],[7.2,-1.00,1.235,-.13],[7.8,-.95,1.225,-.20],[8.5,-.95,1.225,-.18],[9.4,-1.0,1.23,-.12],[12,-1.02,1.24,-.12],[13,-1.05,1.265,-.13],[15.6,-1.02,1.25,-.12],
 [16.35,-.875,1.21,-.085],[18.0,-.865,1.205,-.085],[21.9,-.845,1.200,-.080],[22.5,-1.05,1.33,-.10],[23.0,-1.5,1.6,-.3]]);
// forward, turned, to the side
const lean=keyed([[0,.35,0,0],[.75,.60,0,0],[1.0,.30,0,0],[1.24,.60,-.10,0],[1.65,.07,0,0],[4.3,.10,0,0],[5.35,.62,0,-.05],[7.8,.70,-.10,-.06],[9.4,.60,.02,-.03],[12.4,.52,.06,.05],[15.5,.58,0,.02],[16.4,.74,0,0],[21.9,.76,0,0],[22.5,.4,0,0],[23,.06,0,0],[23.8,.10,.12,0],[24.3,.09,0,0],[26.3,.10,0,0],[27.0,.35,0,0]]);
const hipsHigh=keyed([[0,-.24],[1.0,-.05],[1.24,-.09],[1.65,-.015],[26.35,-.015],[26.5,-.03]]);
const seated=t=>Math.max(1-rise(t,.50,1.10),rise(t,26.5,27.15));

/** What he looks at: [from, place]. The head follows the eyes a moment later and only as far as it must. */
const CAMERA=(t,ctx)=>ctx.eye;
const gaze=glances([[0,v(-5.3,.9,-3.6)],[1.20,v(-3.2,1.4,-1)],[2.6,CAMERA],[7.05,DASH],[8.45,CAMERA],[9.0,v(-.87,1.01,.03)],[10.35,CAMERA],[11.75,FILMING],[12.75,CAMERA],[13.45,CRATE,{head:.72}],[14.2,CAMERA],
 [18.12,BONNET],[18.72,CAMERA],[22.34,v(-1.68,1.25,1.1)],[22.60,v(-3.6,1.55,-2.3)],[24.25,v(-4.6,1.2,-5)],[26.2,v(-3.9,.8,-6)]],{seed:1,head:1.06});

// --- his hands. Each pose tells the wrist, where the elbow points, the fingers and the palm.
const unit=a=>{const l=Math.hypot(...a);return a.map(q=>q/l)};
const body=(t,side,up,ahead)=>{const [x,z]=where(t),[yaw]=facing(t),s=Math.sin(yaw),c=Math.cos(yaw);return [x+c*side+s*ahead,up,z-s*side+c*ahead]};
const pace=t=>{const a=where(t-.08),b=where(t+.08);return clamp(Math.hypot(a[0]-b[0],a[1]-b[1])/.16/1.7)};
const way=(t,side,up,ahead)=>{const [yaw]=facing(t),s=Math.sin(yaw),c=Math.cos(yaw);return unit([c*side+s*ahead,up,-s*side+c*ahead])};
/** Where his right hand has the bottle, metres above its middle: by the neck, round the belly, and up at the neck again to open it and to hand it over. */
const NECK=.078,BELLY=-.022,HIGH=.066,fist=keyed([[4.55,NECK],[5.2,BELLY],[7.3,BELLY],[7.95,HIGH],[11.2,HIGH],[11.68,BELLY],[22.16,BELLY],[22.44,HIGH]]),deep=s=>mix(.040,.031,rise(fist(s)[0],BELLY,HIGH));
/** The wrist of a hand that closes round `c`. */
const round=(c,f,palm,along=.085,out=.040)=>[0,1,2].map(i=>c[i]-f[i]*along-palm[i]*out);
const carry=t=>{ // the bottle by its neck, held a little away from the leg
 const k=pace(t),a=Math.cos(2*PI*beats(t))*k;
 return {at:body(t,-.30,.98+.018*a,.12+.085*a),pole:body(t,-.5,1.0,-.6),f:way(t,.12,-.42,.9),palm:way(t,1,0,-.13),curl:[.75,.86,.9,.9,.9],hang:1};
};
// Outside the door, below his chin, he opens it.
const C=[-.870,.975,.030],HOLD=[unit([.80,-.04,-.6]),unit([-.6,0,-.8])],LEANS=v(-.06,1,-.16).normalize();
// He has it by the neck, on the side of the player, and Tomass takes it lower down.
const GIVE=[-3.24,1.20,-2.19],GAVE=[unit([-.80,.04,.58]),unit([.58,0,.80])],TOOK=[unit([.96,.08,.05]),unit([.05,0,-.96])];
/** The lighter between thumb and forefinger, by its narrow sides: how the fingers are bent, and where that place is, [along the fingers, out of the palm, towards the thumb]. */
const PINCH=[.1,.6,.64,.76,.88],OPENED=[.05,.42,.46,.6,.75],PADS=[.1225,.0735,.0555];
/** The wrist for a lighter that lies at `c`, its long side along `f` and its flat side to the palm. */
const pinching=(c,f,palm)=>{const F=v(...f).normalize(),P=v(...palm).addScaledVector(F,-v(...palm).dot(F)).normalize(),X=P.clone().cross(F);return {at:v(...c).addScaledVector(F,-PADS[0]).addScaledVector(P,-PADS[1]).addScaledVector(X,-PADS[2]).toArray(),f:F.toArray(),palm:P.toArray(),curl:PINCH}};
const ONDASH=[unit([.86,0,-.50]),[0,-1,0]];
/** The lighter as a lever: its end under the edge of the cap, below it the forefinger of the other hand. `a`: how far the outer end is pressed down. */
const lever=a=>{
 const h=v(.30,0,.95);h.addScaledVector(LEANS,-h.dot(LEANS)).normalize();const F=h.clone().multiplyScalar(Math.cos(a)).addScaledVector(LEANS,Math.sin(a)),N=LEANS.clone().multiplyScalar(Math.cos(a)).addScaledVector(h,-Math.sin(a));
 const rim=v(...C).addScaledVector(LEANS,.1155-HIGH).addScaledVector(h,-.0155),rest=rim.addScaledVector(h,-.019).addScaledVector(LEANS,-.0135);
 return pinching(rest.addScaledVector(F,-.0045).addScaledVector(N,.0066).toArray(),F.toArray(),N.negate().toArray());
};
const left={
 roof:()=>({at:[-4.36,1.44,-5.62],pole:[-5.2,1.1,-5.4],f:unit([.9,-.1,-.2]),palm:unit([.1,-1,0]),curl:.12,shrug:.2}),
 sill:t=>({at:[-.772+.004*drift(t,3),SILL+.052,-.165],pole:[-.95,.62,-.90],f:unit([.34,-.36,.92]),palm:unit([.06,-.97,-.4]),curl:[.2,.22+.05*drift(t*1.7,4),.28,.34,.4],shrug:.10}),
 // In through the window, over the end of the dashboard.
 over:()=>({...pinching([DASH.x-.004,DASH.y+.030,DASH.z+.004],...ONDASH),curl:OPENED,pole:[-1.1,.6,-.9],shrug:.1,reach:.35}),
 dash:()=>({...pinching(DASH.toArray(),...ONDASH),pole:[-1.1,.6,-.9],shrug:.1,reach:.35}),
 lift:()=>({...pinching([-.72,1.03,-.30],unit([.62,.05,.50]),unit([.15,-.92,.25])),pole:[-1.1,.6,-.95],shrug:.05}),
 // He feels for the edge, then presses down.
 cap:t=>({...lever(-.05+.10*during(t,9.62,9.74,9.80,9.92)),pole:[-1.10,.70,-.85]}),
 pop:()=>({...lever(.62),pole:[-1.10,.70,-.85]}),
 aim:()=>({at:[-.80,1.02,-.10],pole:[-1.15,.6,-.8],f:unit([.85,.05,.35]),palm:unit([.25,.8,-.5]),curl:PINCH}),
 toss:()=>({at:[-.68,1.05,-.04],pole:[-1.1,.6,-.7],f:unit([.92,-.05,.35]),palm:unit([.2,.85,-.4]),curl:[.05,.1,.15,.2,.3]}),
 // "The whole crate": an open hand towards the Golf.
 crate:t=>({at:[-1.13+.01*drift(t*2,6),1.10+.02*Math.sin(t*5),-.60],pole:[-1.35,.75,-.35],f:unit([-.35,.18,-.9]),palm:unit([.35,.90,.1]),curl:[.05,.12,.16,.22,.3],shrug:.12}),
 ready:()=>({at:[-.83,1.10,-.27],pole:[-1.1,.7,-1],f:unit([.6,.35,.65]),palm:unit([.25,-.95,.1]),curl:.04}),
 slap:()=>({at:[-.835,SILL+.030,-.26],pole:[-1.1,.7,-1],f:unit([.55,-.10,.80]),palm:unit([.05,-1,0]),curl:.03})
};
const gripped=t=>{const k=rise(fist(t)[0],BELLY,HIGH);return [.55,.58,.60,.62,.66].map((c,i)=>mix(c,[.62,.70,.76,.80,.84][i],k))};
const right={
 carry,
 seat:()=>({at:[-4.05,.86,-5.60],pole:[-4.6,.5,-6.1],f:unit([.7,-.6,-.2]),palm:unit([.3,-.6,-.7]),curl:.3}),
 wheel:()=>({at:[-3.95,.95,-6.12],pole:[-3.4,.6,-5.9],f:unit([.1,.2,-1]),palm:unit([0,-1,-.2]),curl:.7}),
 // The bottle stands on the edge of the door while he looks for something to open it with.
 show:t=>({at:round([-.80,.995+fist(t)[0],.115+.003*drift(t,8)],...HOLD,.085,deep(t)),pole:[-1.25,.55,.55],f:HOLD[0],palm:HOLD[1],curl:gripped(t)}),
 hold:t=>({at:round(C,...HOLD,.085,deep(t)),pole:[-1.2,.55,.6],f:HOLD[0],palm:HOLD[1],curl:gripped(t)}),
 rest:t=>({at:round([-.815,.992+fist(t)[0]+.003*drift(t,9),.150],...HOLD,.085,deep(t)),pole:[-1.25,.55,.6],f:HOLD[0],palm:HOLD[1],curl:gripped(t)}),
 bring:t=>({at:body(t,-.22,1.10,.32),pole:body(t,-.6,.8,-.3),f:way(t,.25,0,.95),palm:way(t,.95,0,-.25),curl:gripped(t)}),
 give:()=>({at:round(GIVE,...GAVE,.085,deep(24)),pole:[-3.0,.6,-2.9],f:GAVE[0],palm:GAVE[1],curl:gripped(24)}),
 let:()=>({at:round(GIVE,...GAVE).map((q,i)=>q+[.03,.01,-.07][i]),pole:[-3.0,.6,-2.9],f:GAVE[0],palm:GAVE[1],curl:.12})
};
/** [begins, arrives, pose] */
const FREE='brīvi',named=(own,list)=>list.map(([a,b,name])=>[a,b,own[name]||name]);
const arms=hands({left:named(left,[[-1,-.5,'roof'],[1.15,1.6,FREE],[4.40,5.05,'sill'],[7.10,7.72,'over'],[7.74,7.90,'dash'],[8.15,8.75,'lift'],[8.95,9.5,'cap'],[10.0,10.10,'pop'],[10.38,10.80,'aim'],[10.96,11.10,'toss'],[11.32,11.9,'sill'],
  [12.6,13.15,'crate'],[14.6,15.2,'sill'],[22.02,22.27,'ready'],[22.30,22.40,'slap'],[22.43,22.86,FREE]]),
 right:named(right,[[-1,-.5,'seat'],[.60,1.44,'carry'],[4.40,5.15,'show'],[8.55,9.2,'hold'],[11.1,11.8,'rest'],[22.32,22.71,'bring'],[23.45,23.88,'give'],[24.12,24.30,'let'],[24.30,24.75,FREE],[26.4,26.9,'wheel']])},{},{seed:1});
const HANDOVER=24.10,LOWER=-.045; // and where Tomass has it
/** Hands that are lifted over the edge of the door do not go through it. */
const over=(h,t,a,b,up)=>{const k=Math.sin(PI*clamp((t-a)/(b-a)));return k>0?{...h,at:[h.at[0],h.at[1]+up*k,h.at[2]]}:h};

// --- his face
// The lids close quickly and take a little longer to lift. He holds the last stare.
const blinks=[.7,2.55,4.45,7.0,8.4,10.3,11.72,12.8,15.2,16.2,18.12,22.45,23.4];
const MIEN=['smile','press','sneer','browDown','browUp','browInner','squint'],FORCE=[1,.8,.45,.55,1,1,.34],mienAt=keyed([
 [0,0,.1,0,.2,0,0,.1],[4.8,0,.25,.1,.35,0,0,.25],[5.5,.12,.2,.22,.42,0,0,.35],[7.0,.05,.15,.1,.3,0,0,.25],[7.35,.25,0,.05,0,.45,0,0],[8.4,.35,0,.15,.05,.3,0,.2],[9.6,.05,.4,.05,.35,0,0,.4],[10.3,.45,0,.15,0,.3,0,.2],
 [11.7,.47,0,.05,0,.2,0,.15],[12.6,.72,0,.05,0,.5,0,.4],[13.2,.48,0,.05,0,.12,0,.25],[13.8,.66,0,.06,0,.27,0,.35],[14.5,.46,0,.08,0,.1,0,.3],[15.04,.74,0,.1,0,.74,.38,.16],[15.42,.61,.12,.1,0,.4,.15,.24],
 [15.8,.2,.24,.12,.22,.05,0,.3],[16.35,0,.35,.32,.72,0,0,.55],[18,0,.62,.48,.84,0,0,.78],[18.3,0,.5,.22,.32,.1,.12,.32],[18.95,0,.3,.38,.66,0,0,.54],[19.9,0,.35,.21,.45,0,.18,.40],[21.05,.05,.22,.50,.81,0,0,.75],[21.95,0,.74,.62,.85,0,0,.92],[22.5,.25,.1,.1,.2,0,0,.2],[24,0,.2,0,.3,0,0,.2]]);
/** The stare is his own; cheeks, chin and a crooked smile come along with what the tables say. */
const mien=acting({who:'gatis',mouth:sound.mouth,blinks,seed:1,stare:[[15.9,22.3]],until:23,feelings:[[0,{}]],own:t=>{
 const m=mienAt(t),w={};MIEN.forEach((n,i)=>{w[n]=m[i]*FORCE[i]});
 w.cheek=.62*w.smile;w.smileRight=.30*w.smile;w.browRight=.5*Math.max(0,w.browUp-.3);w.frown=.35*w.press*(1-w.smile);w.chin=.4*Math.max(0,w.press-.2);return w;
}});
// A dip on “vinnē”, chin up on “Sarunāts?”, then a small flinch at the engine.
const nod=keyed([[0,0],[8.35,0],[8.78,.045],[9.2,0],[12.45,0],[12.87,.065],[13.28,0],[14.53,.022],[15.04,-.074],[15.47,-.05],[15.66,-.09],[16.36,.018],[17.22,.052],[18.2,0],[20.6,0],[21.38,.043],[22.4,0]]);
const cocked=keyed([[0,0],[4.8,0],[5.5,.09],[7.4,-.10],[9.2,.14],[10.6,.02],[12.3,-.08],[14.6,.12],[15.9,.03],[16.4,0],[21.8,0],[22.5,.06],[24,0]]);

const crouch=t=>-hipsHigh(t)[0];
const gatisBody=standing({path,lands:LANDS,seed:1,low:crouch,fold:t=>mix(.36,.78,low(t)),energy:t=>1-.85*during(t,16,16.4,21.6,22),
 lean,tilt:t=>[0,nod(t)[0]+.6*mien.nod(t),cocked(t)[0]]});
// On the seat his feet are not where he would stand.
export const feet=(s,t)=>{const f=gatisBody.feet(s,t);return seated(t)>0?{...f,lift:Math.max(f.lift,.001)}:f};

// --- Tomass in his suit. He waits with folded hands until there is a beer in it for him.
const TAKE=[23.35,23.92,25.4,26.2],taking=t=>{const back=rise(t,24.20,24.85),low=GIVE[1]-HIGH+LOWER;return {at:round([mix(GIVE[0],GIVE[0]-.16,back),low+.08*back,mix(GIVE[2],GIVE[2]-.02,back)],...TOOK),pole:[-3.55,.6,-1.6],f:TOOK[0],palm:TOOK[1],curl:mix(.12,.6,rise(t,23.94,24.08))}};
const near=t=>{const [x,z]=where(t);return v(x,1.62,z)};
const waiting={
 body:standing({path:[...TOMASS,1.25,.115,.06],seed:13,lean:t=>[-.03+.10*during(t,...TAKE),.10*during(t,...TAKE),.012],energy:.9}),
 eyes:glances([[0,near],[1.9,CAMERA],[3.3,near],[4.6,v(-6.6,1.5,-3.3)],[5.5,CAMERA],[8.1,near],[9.7,v(-3.0,.8,-6.5)],[10.6,near],[12.75,CAMERA],[13.5,v(-3.5,.9,-4.6)],[14.4,CAMERA],[17.2,v(-6.5,1.5,-5.4)],[18.4,CAMERA],[21.0,near],[23.05,v(...GIVE)],[23.62,near],[23.95,v(...GIVE)],[24.32,CAMERA],[25.9,near]],{seed:13}),
 arms:hands({left:[[-1,0,'klusā stāja'],[23.30,23.95,FREE]],right:[[-1,0,'klusā stāja'],[TAKE[0],TAKE[1],taking],[TAKE[2],TAKE[3],'klusā stāja']]},{},{seed:13}),
 mien:acting({seed:13,feelings:[[0,'lepnums',.6],[5.6,'miers'],[12.9,'viltība',.7],[15.6,'miers'],[17.4,'viltība',.5],[23.3,'pārsteigums',.32],[24.1,'smaids',.85],[26,'viltība',.7]]})
};

// --- the player's eyes: [time, turned left, down, to the side, up, ahead, view, distance in focus, how shallow]
const deg=PI/180;
const looks=keyed([[0,31,1,0,0,0,39,5.3,3.6],[1.6,34,0,0,0,.02,36,5.0,3,'go'],[3.0,41,0,0,0,.02,38,3.6,1.5,'go'],[3.85,48,-4,-.01,0,0,42,2.48,.8,'go'],[4.62,60,-11,-.015,0,0,46,1.12,.8],[5.32,54,3,-.01,0,0,39,.74,.95],[6.9,54,3,-.01,0,0,39,.74,.95],
 [7.55,36,13,0,.01,-.03,41,.95,1],[8.05,38,12,0,.01,-.03,41,.90,1],[8.75,56,4,0,0,0,39,.74,.9],[9.52,60,9,0,.01,0,39,.62,1],[10.13,60,9,0,.01,0,39,.62,1],[10.7,57,3,0,0,0,40,.74,.9],
 [11.05,56,5,0,0,0,41,.72,.9],[11.38,14,47,0,0,0,46,.60,.9],[11.72,14,47,0,0,0,46,.60,.9],[12.2,57,2,.01,0,0,41,.80,.8],[14.0,61,2,.01,0,0,41,.80,.85],[15.3,57,2,.01,0,0,39,.78,.9],[16.4,54,2,.015,.005,.01,35,.61,1],[21.9,54,2,.015,.005,.01,32,.59,1],
 [22.45,58,0,.01,0,0,42,.9,.7],[23.1,53,-5,.01,0,0,45,2.1,.9],[23.86,50,0,.01,0,0,31,3.6,2.6],[24.36,50,0,.01,0,0,31,3.75,2.6],[25.24,34,1,0,0,0,48,4.7,2.2,'go'],[25.9,17,.5,0,0,0,59,5.5,1,'go'],[27.2,0,0,0,0,0,66,9,0],[28,0,0,0,0,0,66,9,0]]);
/** Where the player looks: metres and radians on top of the driver's usual place. `steady` 1 at the end: exactly the game's own view. */
export function view(t){
 const s=shown(t),[left0,down,x,y,z,fov,focus,open]=looks(s),still=mix(1,.28,during(s,16,16.5,21.8,22.2)),hand=(1-rise(s,25.6,27.2))*still,breath=Math.sin(s*1.55)*.0022;
 // The slap on the door is felt.
 const knock=s>22.4?Math.exp(-(s-22.4)*9)*Math.sin((s-22.4)*62)*.010:0;
 return {left:left0*deg+hand*.0085*drift(s*1.25,1),down:down*deg+hand*.0065*drift(s*1.4,2)+knock,roll:hand*.006*drift(s*.9,3),x:x+hand*.003*drift(s,4),y:y+hand*breath+knock*.3,z,fov,focus:focus*(1+.02*hand*drift(s*2.2,5)),open,steady:rise(told(t),27.2,27.98),
  // The colours of 2005 let go of the picture while the lights of the start come on.
  grade:1-rise(told(t),27.0,27.98),bars:1-rise(told(t),27.3,27.95)};
}
/** The foot of the player on the gas, once, as an answer. */
export const pedal=t=>.62*during(told(t),15.42,15.50,15.74,15.86);

// ---------------------------------------------------------------------------------------------------------
/** The hand and the sleeve behind a phone that is held out: what is seen of the one who films. */
const SLEEVE=[-.24,-.06,.62]; // towards his shoulder
function filming(p){
 const cloth=enamel(0x24282b,10,0x101010),skin=enamel(0x9a6a50,30,0x2a2018),add=(g,m,x,y,z)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.userData.moves=true;p.add(o);return o};
 // The phone looks along -z of its own, he stands behind its screen.
 for(let i=0;i<4;i++){const f=add(new T.CapsuleGeometry(.0085,.043-i*.003,4,8),skin,.021+i*.016,-.034-i*.002,-.004);f.rotation.x=.45}
 add(new T.SphereGeometry(.036,14,10),skin,.052,-.058,.022).scale.set(1,1,.8);
 const from=new T.Vector3(.054,-.078,.042),to=new T.Vector3(...SLEEVE),way=to.clone().sub(from),arm=add(new T.CylinderGeometry(.062,.040,way.length(),14),cloth,0,0,0);arm.position.copy(from).addScaledVector(way,.5);arm.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),way.normalize());
 return p;
}
/** The jeans of the player, seen for a moment when the lighter lands on them. */
function thighs(){
 const g=new T.Group(),m=enamel(0x28364a,8,0x101010);
 for(const [x0,x1] of [[-.445,-.52],[-.265,-.245]]){const a=new T.Vector3(x0,.605,.16),b=new T.Vector3(x1,.625,-.30),d=b.clone().sub(a),o=new T.Mesh(new T.CylinderGeometry(.066,.086,d.length(),18,1),m),k=new T.Mesh(new T.SphereGeometry(.067,18,12),m),s=new T.Mesh(new T.CylinderGeometry(.052,.064,.40,16),m);
  o.position.copy(a).addScaledVector(d,.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());k.position.copy(b);s.position.set(x1,.45,-.38);s.rotation.x=.42;g.add(o,k,s)}
 g.traverse(o=>{if(o.isMesh)o.receiveShadow=true});return g;
}
/** The window of the driver's door is down. It stays so: this car ends in the ditch. */
function lowered(auto){
 let n=0;auto.group.traverse(o=>{
  if(!o.isMesh||o.renderOrder!==5||!o.material.transparent)return;
  const p=o.geometry.attributes.position;for(let i=0;i<p.count;i++)if(p.getX(i)<-.4&&p.getY(i)>SILL-.01&&Math.abs(p.getZ(i))<1.2){p.setY(i,SILL-.01);n++}
  p.needsUpdate=true;
 });
 return n;
}
/** `host`: {seat():auto of the player, golf():auto|null, floor(x,z)}: floor gives the height of the ground in the world. */
export async function build(host){
 const [gatis,tomass]=await Promise.all([castActor('gatis'),castActor('tomass')]);
 const set=new T.Group();set.name='Aina · '+title;set.matrixAutoUpdate=false;
 const men={gatis:{actor:gatis,rig:puppet(gatis)},tomass:{actor:tomass,rig:puppet(tomass)}};
 for(const {actor} of Object.values(men)){set.add(actor.group);actor.group.traverse(o=>{// The shadow map is too coarse for a face at arm's length: it would draw hard patches on it.
   if(o.isMesh){o.frustumCulled=false;o.userData.moves=true;if(/skin|hair|beard|brow/.test(o.name))o.receiveShadow=false}})}
 const beer=bottle(),loose=crown(),fire=lighter(),mobile=filming(phone('E91')),shades=[shade(.10,.07,.75),shade(.30,.10,.55),shade(.06,.06,.6)],legs=thighs(),things=[beer.group,loose,fire.group,mobile,...shades,legs];
 set.add(...things);
 // The spectators at the roadside stay for the start of the race.
 const people=new T.Group();people.name='Skatītāji';set.add(people);
 const kinds=onlookers(),stuff=plainMaterial(),fans=[],phones=[];
 const stand=(x,z,yaw,kind,tall=1)=>{
  const one=new T.Group(),m=new T.Mesh(kinds[kind].near,stuff);m.castShadow=m.receiveShadow=m.userData.moves=true;one.add(m);one.position.set(x,0,z);one.rotation.y=yaw;one.scale.setScalar(tall);
  // Two poses in onlookers.js have a raised right hand.
  if(kind===2||kind===6){
   const device=phone('',{lying:false});
   device.position.set(-.22,kind===2?1.54:1.50,kind===2?.394:.33);device.rotation.y=PI;
   one.add(device);phones.push(device);
  }
  people.add(one);fans.push({one,x,z,yaw,seed:fans.length*1.7});
 };
 // Far behind the two actors and out of focus, and nobody where the bottle goes from hand to hand (42..55 degrees to the left).
 [[-10.4,-14.6,.60,2],[-9.7,-17.6,.45,4],[-13.7,-8.5,1.08,0],[-14.6,-7.1,1.20,6],[-12.9,-4.4,1.36,3],[-12.5,-1.3,1.62,5],[-13.2,1.2,1.85,7],[8.2,-12.6,-.85,0],[8.9,-11.2,-.95,6],[8.1,-7.8,-1.15,4],[9.0,-6.8,-1.25,0],[8.4,-3.4,-1.6,2]]
  .forEach(([x,z,yaw,kind],i)=>stand(x,z,yaw,kind%kinds.length,.95+.09*((i*.618)%1)));
 let golf=null,door=null,pane=null;
 const inv=new T.Matrix4(),p=v(0,0,0);
 const part=()=>{for(const {actor} of Object.values(men)){actor.group.removeFromParent();actor.dispose?.()}};
 const stage={set,men,legs,beer,loose,fire,mobile,shades,fans,people,star:[gatis.group,beer.group],
  /** Hangs the scene onto the car where it stands now. */
  fix(matrix){
   set.matrix.copy(matrix);set.matrixWorldNeedsUpdate=true;set.updateMatrixWorld(true);inv.copy(set.matrixWorld).invert();
   for(const f of fans)f.one.position.y=stage.floor(f.x,f.z);
   pane??=lowered(host.seat());
  },
  /** The ground at a place of the scene. */
  floor(x,z){p.set(x,0,z).applyMatrix4(set.matrixWorld);p.y=host.floor(p.x,p.z);return p.applyMatrix4(inv).y},
  door(angle){
   const now=host.golf();if(now!==golf){door?.dispose();door=null;golf=now;if(golf)door=carDoor(golf)}
   door?.open(angle);
  },
  /** Only the people at the roadside stay while the race begins: the actors are far too heavy for it. */
  leave(){door?.dispose();door=null;golf=null;part();for(const o of set.children)o.visible=o===people},
  dispose(){door?.dispose();door=null;golf=null;part();set.removeFromParent();for(const o of [...things,...phones])o.traverse(q=>{q.geometry?.dispose();if(q.material&&q.material.map!==shade.map)q.material.map?.dispose();q.material?.dispose()})}
 };
 return stage;
}

const Yup=v(0,1,0),turnOf=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z));
const doorWay=keyed([[0,0],[.33,0],[.85,1.12],[26.85,1.12],[27.25,.95],[27.6,0]]);
/** The whole scene at the time `t`. */
export function pose(t,stage,cam=view(t)){
 const s=shown(t),{men:{gatis,tomass},beer,loose,fire,mobile,shades}=stage,eye=EYE.clone().add(v(cam.x,cam.y,cam.z)),here=t<length-.02;
 stage.door(doorWay(s));
 { // --- Gatis
  const {rig,actor}=gatis,[x,z]=where(s),[yaw]=facing(s),k=low(s),sit=seated(s),sy=Math.sin(yaw),cy=Math.cos(yaw),g=gaze(s,{eye}),e=eyesAt(s);
  const from=v(x,1.62,z).lerp(v(...e),k),ahead=during(s,22.34,22.52,23.02,23.32);
  // Lead the turn away from the door with the head, then settle on Tomass.
  const man=gatisBody(s,{gaze:{chest:(_,yaw)=>g.chest(from,yaw),head:(_,yaw)=>{const h=g.head(from,yaw);h[0]=mix(h[0],facing(s+.12)[0]-yaw,ahead);return h}}});
  const at=v(man.at.x-sy*(.30-.20*lean(s)[0])*k,mix(rig.hipHeight*(1-man.drop),SEAT.y+.02,sit),man.at.z-cy*(.30-.20*lean(s)[0])*k);
  if(sit>0){at.x=mix(at.x,SEAT.x,sit);at.z=mix(at.z,SEAT.z,sit)}
  const {left:l,right:r}=arms(s),stand=man.feet.map(f=>sit?{...f,x:mix(f.x,SEAT.x+.05,sit),z:mix(f.z,SEAT.z-.55,sit),lift:f.lift+.22*sit}:f);
  rig.pose({...man,at,eyes:{x:e[0],y:e[1]+.006*man.breath,z:e[2]},held:k,feet:stand,floor:stage.floor,knees:mix(man.knees,.42,k),
   left:(...a)=>over(over(l(...a),s,4.40,5.05,.10),s,7.10,7.72,.05),right:(...a)=>{const h=over(r(...a),s,4.4,5.15,.06);return {...h,at:[h.at[0],h.at[1]+.003*man.breath,h.at[2]]}}}); // breathing lifts what does not lie on the door
  actor.look(...g.look(rig,.58));actor.face(mien(s,{gaze:g}));
  actor.group.visible=here;
 }
 { // --- Tomass
  const {rig,actor}=tomass,{body:man,eyes,arms,mien}=waiting,g=eyes(s,{eye});
  rig.pose({...man(s,{gaze:g}),...arms(s),floor:stage.floor});actor.look(...g.look(rig));actor.face(mien(s,{gaze:g}));
  actor.group.visible=here;
 }
 const G=gatis.rig;
 { // --- the beer
  const [yaw]=facing(s),loosely=pace(s)*(1-rise(s,4.55,5.2)),passed=s>=HANDOVER;
  const tip=v(Math.sin(yaw)*.22*loosely,1,Math.cos(yaw)*.22*loosely);
  // Tilted towards the lighter while the cap goes.
  tip.lerp(LEANS,during(s,8.6,9.2,10.3,11.0));
  tip.lerp(v(.9,.35,-.2),1-rise(s,.46,1.15)).normalize();
  beer.group.position.copy((passed?tomass.rig:G).grip('Right',.085,passed?.040:deep(s))).addScaledVector(tip,-(passed?LOWER:fist(s)[0]));
  if(s<.6)beer.group.position.lerp(v(-3.86,.70,-5.55),1-rise(s,.35,.60));
  beer.group.quaternion.setFromUnitVectors(Yup,tip);beer.group.visible=here;
  // The cap flies up, turns over and drops into the pocket of the door.
  const off=10.08,land=10.56,top=v(0,.1195,0).applyQuaternion(beer.group.quaternion).add(beer.group.position);
  beer.cap.visible=s<off;loose.visible=s>=off&&s<land+.02;
  if(loose.visible){const u=(s-off)/(land-off);loose.position.lerpVectors(top,POCKET,u);loose.position.y+=1.0*u*(1-u);loose.rotation.set(u*15,u*4,u*9)}
 }
 { // --- the lighter: on the dashboard, in his hand, in the player's lap
  const f=fire.group,took=7.92,gone=11.08,land=11.38,LYING=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(v(0,-1,0).cross(v(...ONDASH[0])),v(...ONDASH[0]),Yup));f.visible=here;
  if(s<took){f.position.copy(DASH);f.quaternion.copy(LYING)}
  else if(s<gone){const k=rise(s,took,took+.12);f.position.copy(DASH).lerp(G.grip('Left',...PADS),k);f.quaternion.copy(LYING).slerp(G.inPalm('Left').multiply(turnOf(PI,0,0)),k)}
  else{const u=clamp((s-gone)/(land-gone));f.position.lerpVectors(v(-.572,1.086,-.088),LAP,u);f.position.y+=.42*u*(1-u);f.quaternion.copy(turnOf(-PI/2+u*PI*2,u*.6,.7+u*2.2))}
  shades[0].visible=s<took+.1;shades[0].position.set(DASH.x+.004,DASH.y-.0062,DASH.z+.004);shades[0].rotation.y=Math.atan2(ONDASH[0][0],ONDASH[0][2])+PI/2;
  shades[1].visible=s>5&&s<7.2||s>11.85&&s<12.7||s>15.1&&s<22.1;shades[1].position.set(-.765,SILL+.004,-.27);shades[1].rotation.y=PI/2;
  stage.legs.visible=s>11&&s<12.3;
  shades[2].visible=s>=land&&here;shades[2].position.set(LAP.x,LAP.y-.008,LAP.z);
 }
 // --- those who watch
 for(const {one,seed,yaw,x,z} of stage.fans){
  const [gx,gz]=where(s-.15-.12*Math.sin(seed)),follow=Math.atan2(gx-x,gz-z)-yaw;
  one.rotation.y=yaw+.52*clamp(follow,-.75,.75)+.022*drift(s*.85,seed);
  one.rotation.z=.018*drift(s*.8,seed);one.rotation.x=.012*drift(s*1.1,seed+1);
 }
 // Eduards reaches around the windscreen pillar. Only the sleeve and this hand come into view.
 const held=during(s,2.5,3.2,4.65,5.2);mobile.visible=held>0;
 mobile.position.set(mix(-.83,-1.08,held)+.006*drift(s*1.6,21),1.285+.005*drift(s*1.3,22)-.26*(1-held),mix(-1.51,-1.22,held));mobile.rotation.set(.02,PI+.62+.02*drift(s,23),.03);
}
/** For tools/film_test.mjs: what a hand holds is really in it. */
const along=(beer,up)=>v(0,up,0).applyQuaternion(beer.group.quaternion).add(beer.group.position);
export const touches=[
 {who:'gatis',side:'Right',from:2.2,to:HANDOVER+EXTRA,at:(t,{beer})=>along(beer,fist(shown(t))[0])},
 {who:'tomass',side:'Right',from:24.98,to:length-.1,at:(t,{beer})=>along(beer,LOWER)},
 {who:'gatis',side:'Left',from:8.95,to:12.04,at:(t,{fire})=>fire.group.position,far:.035},
 {who:'gatis',side:'Left',from:10.55,to:11.05,at:(t,{beer})=>along(beer,.1155),far:.05} // the lighter at the cap
];
