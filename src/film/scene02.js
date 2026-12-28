// Scene 02, "Pie Getza loga": the driver's seat of the yellow Getz on the starting grid, 29 seconds.
// Gatis comes over from the Golf, opens the player's beer with the player's lighter and threatens him.
// All places are in the metres of the Getz: x to the right, y up, -z ahead, the ground at 0. Everything is worked out
// from the time alone, so any moment can be drawn by itself (tools/film.mjs). The words and noises are in scene02-sound.js.
import * as T from 'three';
import {blinkTake,raiseTake,frownTake,smileTake} from '../kino/seja.js';
import {lamps,person} from '../kino/person.js';
import {body as figure} from '../kino/body.js';
import {clips as recordings} from '../kino/clips.js';
import {light as weak} from '../device.js';
import * as sound from './scene02-sound.js';
import {gait,live,stress,together} from './alive.js';
import {bottle,carDoor,crown,lighter,phone,shade} from './props.js';
import {clamp,drift,during,footwork,keyed,mix,rise,stride,turned} from './puppet.js';
import {flight,handFrame,pin} from './handling.js';
import {enamel} from '../car.js';

export const id='getza-logs',length=29,title='Pie Getza loga',hour=19.9; // the sun goes down over it, and over the race that follows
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
const BONNET=v(-.11,1.02,-.59),ACROSS=v(4.6,1.6,-5.6),CRATE=v(-3.5,.9,-4.4),TOMASS=[-3.72,-2.30];

// --- Gatis: the ground under him, and when his soles come down (.06 s after the steps in the sound)
export const LANDS=[-2,-1,.74,1.00,...sound.approach,4.66,5.02,22.78,...sound.away,24.12,...sound.returning,26.78];
const where=keyed([[0,-4.70,-5.45],[1.12,-4.72,-5.30],[2.0,-4.65,-4.18,'go'],[2.65,-3.98,-3.20,'go'],[3.85,-2.46,-1.34,'go'],[4.85,-1.47,-.14],
 [22.43,-1.47,-.14],[22.95,-1.80,-.62,'go'],[23.48,-2.29,-1.58,'go'],[23.94,-2.67,-2.14],[24.20,-2.69,-2.20],[24.85,-3.54,-3.25,'go'],[25.45,-4.56,-4.02,'go'],[25.95,-4.82,-4.85,'go'],[26.45,-4.72,-5.55],[27.0,-4.05,-6.10]]);
const facing=keyed([[0,-1.5],[.95,-1.45],[1.40,-.8,'go'],[1.8,-.02,'go'],[2.35,.35,'go'],[3.0,.70,'go'],[3.8,.85,'go'],[4.8,1.28],[22.42,1.28],[23.21,-1.98],[23.86,-1.75],[24.2,-1.8],[24.7,-2.35],[25.2,-2.35],[25.7,-3.05],[26.4,-3.14]]);
const stance=keyed([[0,.10,0],[4.3,.10,0],[5.0,.19,.16],[22.4,.19,.16],[22.9,.11,0]]);
const path=t=>[...where(t),...facing(t),...stance(t)];
export const feet=footwork(path,LANDS);
const beats=stride(LANDS);
/** Down at the window: 1 while the place of his eyes counts instead of how he stands. */
const low=t=>during(t,4.35,5.35,22.4,22.92);
const eyesAt=keyed([[4.3,-1.15,1.52,-.10],[5.35,-1.01,1.235,-.13],[7.2,-1.00,1.235,-.13],[7.8,-.95,1.225,-.20],[8.5,-.95,1.225,-.18],[9.4,-1.0,1.23,-.12],[12,-1.02,1.24,-.12],[13,-1.05,1.265,-.13],[15.6,-1.02,1.25,-.12],
 [16.35,-.875,1.21,-.085],[18.0,-.865,1.205,-.085],[21.9,-.845,1.200,-.080],[22.5,-1.05,1.33,-.10],[23.0,-1.5,1.6,-.3]]);
// forward, turned, to the side
const lean=keyed([[0,.35,0,0],[.75,.60,0,0],[1.0,.30,0,0],[1.24,.60,-.10,0],[1.65,.07,0,0],[4.3,.10,0,0],[5.35,.62,0,-.05],[7.8,.70,-.10,-.06],[9.4,.60,.02,-.03],[12.4,.52,.06,.05],[15.5,.58,0,.02],[16.4,.74,0,0],[21.9,.76,0,0],[22.5,.4,0,0],[23,.06,0,0],[23.8,.10,.12,0],[24.3,.09,0,0],[26.3,.10,0,0],[27.0,.35,0,0]]);
const hipsHigh=keyed([[0,-.24],[1.0,-.05],[1.24,-.09],[1.65,-.015],[26.35,-.015],[26.5,-.03]]);
const seated=t=>Math.max(1-rise(t,.50,1.10),rise(t,26.5,27.15));

/** What he looks at: [from, place]. The head follows the eyes a moment later. */
const CAMERA=Symbol();
const gaze=[[0,v(-5.3,.9,-3.6)],[1.20,v(-3.2,1.4,-1)],[2.6,CAMERA],[7.05,DASH],[8.45,CAMERA],[9.2,v(-.74,1.07,.06)],[10.35,CAMERA],[11.75,CAMERA],[12.05,ACROSS],[13.45,CRATE],[14.05,ACROSS],[14.5,CAMERA],
 [18.12,BONNET],[18.72,CAMERA],[22.34,v(-1.68,1.25,1.1)],[22.60,v(-3.6,1.55,-2.3)],[24.25,v(-4.6,1.2,-5)],[26.2,v(-3.9,.8,-6)]];
// Blend directions after limiting the neck or eyes. A line between two targets on opposite
// sides of the head can go through it and would whip the face around in a single frame.
const aimAt=(t,eye,speed,angles)=>{
 let i=gaze.length-1;while(i&&t<gaze[i][0])i--;
 const at=k=>angles(gaze[k][1]===CAMERA?eye:gaze[k][1]),end=at(i),elapsed=t-gaze[i][0];
 if(!i||elapsed>=(speed||.125))return end;
 const start=at(i-1);
 if(speed)return start.map((a,j)=>mix(a,end[j],rise(elapsed,0,speed)));
 // A short saccade, then a smaller correction. Focus follows the turn.
 const span=Math.hypot(end[0]-start[0],end[1]-start[1]);
 const duration=.036+.054*Math.min(span,1);
 const travel=.96*rise(elapsed,0,duration)+.04*rise(elapsed,duration,.125);
 return start.map((a,j)=>mix(a,end[j],j===2?rise(elapsed,.018,.125):travel));
};

// --- his hands. Each pose tells the wrist, where the elbow points, the fingers and the palm.
const unit=a=>{const l=Math.hypot(...a);return a.map(q=>q/l)};
const body=(t,side,up,ahead)=>{const [x,z]=where(t),[yaw]=facing(t),s=Math.sin(yaw),c=Math.cos(yaw);return [x+c*side+s*ahead,up,z-s*side+c*ahead]};
const pace=t=>{const a=where(t-.08),b=where(t+.08);return clamp(Math.hypot(a[0]-b[0],a[1]-b[1])/.16/1.7)};
const way=(t,side,up,ahead)=>{const [yaw]=facing(t),s=Math.sin(yaw),c=Math.cos(yaw);return unit([c*side+s*ahead,up,-s*side+c*ahead])};
/** The wrist of a hand that closes round `c`. */
const round=(c,f,palm,along=.085,out=.040)=>[0,1,2].map(i=>c[i]-f[i]*along-palm[i]*out);
const swing=s=>t=>{
 // The arm is ahead with the other foot.
 const k=pace(t),g=gait('heavy',beats(t)),n=s>0?'left':'right',a=1.75*g[n+'Ahead']*k;
 return {at:body(t,s*(.28+.035*k)+g[n+'Side']*k,.95+.75*g[n+'Up']*k,.09+a),pole:body(t,s*.42,1.05,-.6),f:way(t,-s*.10,-1,.10+1.5*Math.max(0,a)),palm:way(t,-s*.8,-.1,-.5),curl:.38,hang:1};
};
const carry=t=>{ // the bottle by its neck, held a little away from the leg
 const k=pace(t),g=gait('heavy',beats(t));
 return {at:body(t,-.31+.5*g.rightSide*k,.98+.4*g.rightUp*k,.12+1.1*g.rightAhead*k),pole:body(t,-.5,1.0,-.6),f:way(t,.12,-.42,.9),palm:way(t,1,0,-.13),curl:[.75,.86,.9,.9,.9],hang:1};
};
const NECK=.078,BELLY=-.022;
const C=[-.735,.985,.065],HOLD=[unit([.80,-.04,-.6]),unit([-.6,0,-.8])];
const GIVE=[-3.22,1.14,-2.22],GAVE=[unit([-.95,.04,-.30]),unit([-.30,0,.95])],TOOK=[unit([.90,.08,.42]),unit([.42,0,-.90])];
// The fingers open before reaching the lighter, then wrap around it from little finger to index.
const grasp=(t,at)=>[.47,.52,.56,.63,.70].map((bend,i)=>mix(.06,bend,rise(t,at-.11-i*.017,at+.08-i*.017)));
const left={
 swing:swing(1),
 roof:()=>({at:[-4.36,1.44,-5.62],pole:[-5.2,1.1,-5.4],f:unit([.9,-.1,-.2]),palm:unit([.1,-1,0]),curl:.12,shrug:.2}),
 sill:t=>({at:[-.772+.004*drift(t,3),SILL+.052,-.165],pole:[-.80,.60,-.95],f:unit([.34,-.36,.92]),palm:unit([.18,-.95,-.4]),curl:[.2,.22+.05*drift(t*1.7,4),.28,.34,.4],shrug:.10}),
 // In through the window, over the end of the dashboard.
 dash:t=>({at:[DASH.x-.115,DASH.y+.070,DASH.z+.060],pole:[-1.1,.6,-.9],f:unit([.80,-.36,-.46]),palm:unit([-.30,-.93,.12]),curl:grasp(t,TOOK_FIRE),shrug:.1,reach:.48}),
 lift:()=>({at:[-.84,1.075,-.28],pole:[-1.1,.6,-.95],f:unit([.62,.10,.45]),palm:unit([.2,-.75,.5]),curl:[.55,.6,.66,.8,.85],shrug:.05}),
 // The edge of the lighter under the cap, the forefinger of the other hand is the fulcrum.
 cap:t=>({at:[-.751,1.138,-.098],pole:[-1.05,.70,-.85],f:unit([.15,-.02-.21*rise(t,9.67,10.02),.95]),palm:unit([-.45,-.88,-.1]),curl:[.62,.68,.74,.85,.9]}),
 pop:()=>({at:[-.765,1.195,-.115],pole:[-1.05,.75,-.85],f:unit([.12,.30,.92]),palm:unit([-.50,-.80,.25]),curl:[.62,.68,.74,.85,.9]}),
 aim:()=>({at:[-.80,1.02,-.10],pole:[-1.15,.6,-.8],f:unit([.85,.05,.35]),palm:unit([.1,.75,-.6]),curl:[.5,.55,.6,.75,.8]}),
 toss:()=>({at:[-.68,1.05,-.04],pole:[-1.1,.6,-.7],f:unit([.92,-.05,.35]),palm:unit([.2,.85,-.4]),curl:[.05,.1,.15,.2,.3]}),
 // "The whole crate": an open hand towards the Golf.
 crate:t=>({at:[-1.13+.01*drift(t*2,6),1.10+.02*Math.sin(t*5),-.60],pole:[-1.35,.75,-.35],f:unit([-.35,.18,-.9]),palm:unit([.35,.90,.1]),curl:[.05,.12,.16,.22,.3],shrug:.12}),
 ready:()=>({at:[-.83,1.10,-.27],pole:[-1.1,.7,-1],f:unit([.6,.35,.65]),palm:unit([.25,-.95,.1]),curl:.04}),
 slap:()=>({at:[-.835,SILL+.030,-.26],pole:[-1.1,.7,-1],f:unit([.55,-.10,.80]),palm:unit([.05,-1,0]),curl:.03})
};
// On “Alu” offer it just inside the window. Snatch it back on “nedabūsi”.
const tease=keyed([[16.12,0,0,0],[16.36,-.022,.026,.008,'go'],[16.68,.115,.091,.026],
 [17.12,.106,.085,.023],[17.46,-.085,.06,.012],[17.69,-.054,.021,.005,'go'],[18.08,0,0,0]]);
const right={
 carry,swing:swing(-1),
 seat:()=>({at:[-4.05,.86,-5.60],pole:[-4.7,1.2,-5.1],f:unit([.7,-.6,-.2]),palm:unit([.3,-.6,-.7]),curl:.3}),
 wheel:()=>({at:[-3.95,.95,-6.12],pole:[-3.4,.6,-5.9],f:unit([.1,.2,-1]),palm:unit([0,-1,-.2]),curl:.7}),
 // The bottle stands on the edge of the door while he looks for something to open it with.
 show:t=>({at:round([-.80,.99,.115+.003*drift(t,8)],...HOLD),pole:[-1.25,.55,.55],f:HOLD[0],palm:HOLD[1],curl:[.55,.58,.60,.62,.66]}),
 hold:()=>({at:round(C,...HOLD),pole:[-1.2,.55,.6],f:HOLD[0],palm:HOLD[1],curl:[.58,.60,.62,.64,.68]}),
 rest:t=>{
  const [x,y,z]=tease(t),tight=during(t,17.04,17.31,17.56,18);
  return {at:round([-.815+x,.985+y+.003*drift(t,9),.150+z],...HOLD),pole:[-1.25,.55+y,.6],f:HOLD[0],palm:HOLD[1],
   curl:[.55,.58,.60,.62,.66].map(k=>k+.09*tight)};
 },
 bring:t=>({at:body(t,-.22,1.10,.32),pole:body(t,-.6,.8,-.3),f:way(t,.25,0,.95),palm:way(t,.95,0,-.25),curl:[.55,.6,.62,.64,.68]}),
 give:()=>({at:round(GIVE,...GAVE),reach:.32,pole:[-2.7,.6,-1.7],f:GAVE[0],palm:GAVE[1],curl:[.55,.6,.62,.64,.68]}),
 let:()=>({reach:.32,at:round(GIVE,...GAVE).map((q,i)=>q+[.06,.0,-.05][i]),pole:[-2.7,.6,-1.7],f:GAVE[0],palm:GAVE[1],curl:.12})
};
/** [begins, arrives, pose] */
const leftWay=[[-1,-.5,'roof'],[1.15,1.6,'swing'],[4.40,5.05,'sill'],[7.15,7.88,'dash'],[8.15,8.85,'lift'],[9.15,9.5,'cap'],[10.035,10.16,'pop'],[10.45,10.82,'aim'],[10.93,11.15,'toss'],[11.32,11.9,'sill'],
 [12.6,13.15,'crate'],[14.6,15.2,'sill'],[22.02,22.27,'ready'],[22.30,22.40,'slap'],[22.43,22.86,'swing'],[26.35,26.75,'roof'],[27.0,27.5,'swing']];
const rightWay=[[-1,-.5,'seat'],[.60,1.44,'carry'],[4.40,5.15,'show'],[8.75,9.3,'hold'],[11.1,11.8,'rest'],[22.32,22.71,'bring'],[23.55,23.98,'give'],[24.12,24.24,'let'],[24.28,24.7,'swing'],[26.4,26.9,'wheel']];
const TOOK_FIRE=7.92,POP=10.05,TOSS=11.08,LAND=11.38,HANDOVER=24.10;
const fireGrip=[.108,.026],capOffset=.1195-BELLY;
const openAxis=v(-.10,1,-.18).normalize(),capAt=v(...C).addScaledVector(openAxis,capOffset);
const lip=capAt.clone().addScaledVector(openAxis,-.010);
// Turn the whole hand together. Blending the two axes separately can flip the palm
// when the lighter goes from the cap to the throw.
const fix=(a,b,k,start=a,end=b)=>{const l=(p,q)=>p.map((q0,i)=>mix(q0,q[i],k)),many=c=>Array.isArray(c)?c:[c,c,c,c,c];
 if(!k)return a;if(k===1)return b;
 const turn=handFrame(start).slerp(handFrame(end),k);
 return {at:l(a.at,b.at),pole:l(a.pole,b.pole),f:v(1,0,0).applyQuaternion(turn).toArray(),palm:v(0,1,0).applyQuaternion(turn).toArray(),curl:l(many(a.curl),many(b.curl)),shrug:mix(a.shrug||0,b.shrug||0,k),reach:mix(a.reach||0,b.reach||0,k),hang:mix(a.hang||0,b.hang||0,k)}};
const hands=(list,poses)=>t=>{
 let i=list.length-1;while(i&&t<list[i][0])i--;
 const [a,b,name]=list[i],next=poses[name];
 if(!i||t>=b)return next(t);
 // Keep the arc fixed even as the arm swings past a half-turn.
 const last=poses[list[i-1][2]];
 // A hand is fastest early on its way and settles slowly. It never goes along a ruler either: the farther, the higher the arc.
 const u=clamp((t-a)/(b-a)),h=fix(last(t),next(t),rise(b-a<.2?u:u**.78,0,1),last(a),next(b)),from=last(a).at,to=next(b).at;
 if(b-a>.2)h.at[1]+=.11*Math.hypot(...from.map((q,i)=>q-to[i]))*Math.sin(PI*u**.78);
 return h;
};
const leftHand=hands(leftWay,left),rightHand=hands(rightWay,right);
// Local +Y is the long edge of the lighter. Its broad face lies flat against the palm.
const inPalm=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(v(0,0,-1),v(1,0,0),v(0,-1,0)));
const release=leftHand(TOSS),releaseFrame=handFrame(release);
const releaseAt=v(...fireGrip,0).applyQuaternion(releaseFrame).add(v(...release.at));
const releaseTurn=releaseFrame.clone().multiply(inPalm);
const spin=v(.2,.08,1).normalize(),capSpin=v(.8,.22,.52).normalize();
const restTurn=new T.Quaternion().setFromEuler(new T.Euler(-PI/2,0,2.8));
function contacts(s,l,r){
 const grab=during(s,7.53,7.86,8.15,8.48),pry=during(s,9.18,9.56,POP,10.17);
 if(grab)pin(l,DASH,...fireGrip,grab);
 // The hand turns around the edge of the lighter under the cap, then springs free.
 if(pry)pin(l,lip,fireGrip[0]+.033,fireGrip[1],pry);
 const brace=during(s,9.03,9.36,POP,10.57);
 if(brace)pin(r,v(...C),.085,.040,brace);
 const pass=during(s,23.65,23.97,HANDOVER,24.24);
 if(pass)pin(r,v(...GIVE),.085,.040,pass);
}
/** Hands that are lifted over the edge of the door do not go through it. */
const over=(h,t,a,b,up)=>{const k=Math.sin(PI*clamp((t-a)/(b-a)));if(k>0)h.at=[h.at[0],h.at[1]+up*k,h.at[2]]};

// --- his face
// The lids close quickly and take a little longer to lift. He holds the last stare.
const blinks=[.7,2.55,4.45,7.0,8.4,10.3,11.72,12.8,15.2,16.2,18.12,22.45,23.4];
const blink=t=>during(t,0,.068,.092,.225);
// A recorded blink, with a different recovery time for each beat.
const lids=(t,side)=>blinks.reduce((k,b,i)=>{
 const f=(t-b)*(1+.14*Math.sin(i*3.7))*34;
 if(f<0||f>=blinkTake.length-1)return k;
 const j=Math.floor(f),raw=mix(blinkTake[j][side],blinkTake[j+1][side],f-j);
 return Math.max(k,clamp((raw-mix(11,16,f/8))/82));
},.48*during(t,18.691,18.755,18.763,18.864));

// Time-warp the captured reactions to the question, warning and half-smile.
// No jaw, lip seal or pucker channels: the Latvian phonemes own those.
const takes=[[14.54,15.67,raiseTake,.38],[18.06,20.18,frownTake,.50],[20.19,20.91,smileTake,.29]];
function reaction(s,w){
 for(const [a,b,frames,weight] of takes){
  if(s<=a||s>=b)continue;
  const f=(s-a)/(b-a)*(frames.length-1),i=Math.min(Math.floor(f),frames.length-2);
  const [up,inner,down,squint,cheek,nose,smile]=frames[i].map((x,j)=>mix(x,frames[i+1][j],f-i)*.01);
  const k=weight*during(s,a,a+.12,b-.14,b);
  w.browUp=mix(w.browUp,up*.75,k);
  w.browInner=mix(w.browInner,inner*.54,k);
  w.browDown=mix(w.browDown,down,k);
  w.squint=mix(w.squint,squint+.35*cheek,k);
  w.sneer=mix(w.sneer,nose,k);
  w.smile=mix(w.smile,smile,k);
 }
}
const MIEN=['smile','press','sneer','browDown','browUp','browInner','squint'],FORCE=[1,.8,.8,.8,1,.5,.8],mienAt=keyed([
 [0,0,.1,0,.2,0,0,.1],[4.8,0,.25,.1,.35,0,0,.25],[5.5,.12,.2,.22,.42,0,0,.35],[7.0,.05,.15,.1,.3,0,0,.25],[7.35,.25,0,.05,0,.45,0,0],[8.4,.35,0,.15,.05,.3,0,.2],[9.6,.05,.4,.05,.35,0,0,.4],[10.3,.45,0,.15,0,.3,0,.2],
 [11.7,.47,0,.05,0,.2,0,.15],[12.6,.72,0,.05,0,.5,0,.4],[13.2,.48,0,.05,0,.12,0,.25],[13.8,.66,0,.06,0,.27,0,.35],[14.5,.46,0,.08,0,.1,0,.3],[15.04,.74,0,.1,0,.74,.38,.16],[15.42,.61,.12,.1,0,.4,.15,.24],
 [15.8,.2,.24,.12,.22,.05,0,.3],[16.35,0,.30,.30,.80,0,0,.50],[16.95,0,.2,.62,1,0,0,.75],[17.6,0,.3,.35,.75,0,0,.5],[18,0,.65,.5,.9,0,0,.8],[18.4,.18,.4,.15,.15,.55,0,.2],[18.95,.10,.2,.35,.55,.25,0,.35],[19.55,0,.25,.75,1,0,0,.8],[20.1,0,.3,.3,.7,.1,0,.45],[20.55,.30,.25,.3,.5,.35,0,.35],[21.05,.10,.2,.75,1,0,0,.85],[21.5,.0,.6,.5,.9,0,0,.75],[21.95,.12,.8,.8,1,0,0,1],[22.5,.25,.1,.1,.2,0,0,.2],[24,0,.2,0,.3,0,0,.2]]);
// Wider than this the teeth show too much.
const JAW=.78;
const faceOf=(who,t,own)=>{
 const w={...own},m=mouth(who,t)||{},talk=clamp((m.jaw||0)+(m.round||0)+(m.closed||0)+(m.wide||0));
 w.press=(w.press||0)*(1-talk);for(const [k,x] of Object.entries(m))w[k]=(w[k]||0)+x;
 w.jaw=JAW*(1-Math.exp(-(w.jaw||0)/JAW));return w;
};
// A dip on “vinnē”, chin up on “Sarunāts?”, then a small flinch at the engine.
const nod=keyed([[0,0],[8.35,0],[8.78,.045],[9.2,0],[12.45,0],[12.87,.065],[13.28,0],[14.53,.022],[15.04,-.074],[15.47,-.05],[15.66,-.09],[16.36,.018],[17.22,.052],[18.2,0],[20.6,0],[21.38,.043],[22.4,0]]);
const cocked=keyed([[0,0],[4.8,0],[5.5,.09],[6.4,.02],[7.4,-.10],[9.2,.14],[10.6,.02],[12.3,-.08],[14.6,.12],[15.9,.03],[16.4,-.05],[17.0,.07],[18.0,.02],[18.6,-.10],[19.6,.03],[20.4,.10],[21.2,-.03],[21.8,-.02],[22.5,.06],[24,0]]);

// --- what a living body adds, from people who were recorded: leaning over somebody, explaining, waiting (alive.js).
/** The second of the recording at which each line begins: chosen so that the big moves of the head fall on the stressed words (tools/film_words.mjs). */
const TELLS=[2.95,14.15,11.15,6.90];
/** He moves less the closer he comes: the threat is said without a move. */
const still=keyed([[0,1],[15.6,1],[16.3,.85],[21.4,.85],[21.8,.4],[22.4,1]]);
const stir=s=>{
 const lines=sound.speech.map((l,i)=>[l,TELLS[i],during(s,l.t-.35,l.t+.15,l.end-.25,l.end+.45)]).filter(([,,k])=>k>0);
 return together([...lines.map(([l,at,k])=>[live('explain',at+s-l.t),k]),[live('loom',s*.62),.62*(1-.6*Math.min(1,lines.reduce((k,q)=>k+q[2],0)))]]);
};

// --- the recordings: how much of him they move
const moving=s=>Math.max(during(s,1.42,1.78,4.42,5.02),during(s,22.5,22.86,23.72,24.0),during(s,24.3,24.6,26.1,26.45));
const talking=s=>during(s,11.55,12.15,15.5,16.2);
/** Standing at the window, and the second of the recording at “Ja tu vinnē”. */
const UPRIGHT=[-1.62,-.22,1.78],TALK=.5;
// Fixations are directed, in radians from the current target. During the threat
// he checks the driver's mouth once, then holds eye contact until he turns away.
const dart=keyed([[0,0,0],[5.16,0,0],[5.24,.032,0],[6.68,.032,0],[6.76,-.028,-.005],[7.04,0,0],
 [8.52,0,0],[8.6,-.035,-.01],[9.1,0,0],[10.49,0,0],[10.56,.034,0],[11.02,.034,0],[11.10,0,-.045],[11.58,0,-.045],[11.67,0,0],
 [14.9,0,0],[14.98,-.024,0],[15.48,-.024,0],[15.55,0,-.052],[15.86,0,-.052],[15.94,.035,0],
 [16.73,.035,0],[16.79,-.045,.002],[17.31,-.045,.002],[17.36,-.033,-.006],[18.06,-.033,-.006],[18.13,0,0],[18.85,0,0],[18.92,.034,.005],
 [19.42,.034,.005],[19.49,.004,-.109],[19.78,.004,-.109],[19.85,-.045,0],[20.17,-.045,0],[20.21,-.035,.004],
 [20.76,-.035,.004],[20.82,.041,.002],[21.32,.041,.002],[21.37,.032,-.006],[22.24,.032,-.006],[22.33,0,0]]);
function expression(t,s,beat,inhale,flinch){
 const m=mienAt(s),w=Object.fromEntries(MIEN.map((n,i)=>[n,m[i]*FORCE[i]])),accent=Math.max(0,beat);
 const ask=during(s,14.58,14.93,15.27,15.59),scoff=during(s,18.08,18.36,18.53,18.95);
 const grin=during(s,10.05,10.36,10.72,11.38)+during(s,20.12,20.48,20.59,20.86);
 const hard=during(s,16,16.34,17.96,18.36)+during(s,18.58,19.24,21.94,22.4);
 reaction(s,w);
 // The brows lead the chin. One corner of the mouth lets go before the other.
 w.browUp+=.16*accent*(1-hard);w.browDown+=.14*accent*hard;
 w.browUpLeft=w.browUp+.23*ask+.18*scoff;
 w.browDownRight=w.browDown+.12*hard;
 w.smileRight=w.smile+.32*grin+.12*ask;
 w.squint+=.10*accent+.16*grin;
 w.blinkLeft=lids(s,0);w.blinkRight=lids(s-.008,1);
 w.blink=Math.min(w.blinkLeft,w.blinkRight);w.wideEyes=.46*flinch+.24*ask;
 w.jaw=.085*inhale+.06*flinch;w.cheeks=.1*scoff;
 const face=faceOf('gatis',t,w);
 // Leave space for the rounded vowels and the closed lips of m, b and p.
 const close=face.closed||0,free=1-.65*close-.45*(face.round||0);
 face.smile*=free;face.smileRight*=free;face.sneer*=1-.7*close;
 face.chin=.17*close+.13*w.press;face.press+=.22*close;
 return face;
}
/** With “Sarunāts?” the hands wait for the answer: the recording almost stops. */
const said=c=>c<2.3?c:2.3+.55*(1-Math.exp(-(c-2.3)/.55));
/** Metres he has walked, so that his soles do not slide. */
const gone=(()=>{const step=.02,list=[0];let [a,b]=where(0);for(let t=step;t<=28;t+=step){const [x,z]=where(t);list.push(list.at(-1)+Math.hypot(x-a,z-b));a=x;b=z}return s=>{const i=clamp(s/step,0,list.length-2),n=Math.floor(i);return mix(list[n],list[n+1],i-n)}})();
const gazeAt=(t,eye)=>{let i=gaze.length-1;while(i&&t<gaze[i][0])i--;const at=k=>gaze[k][1]===CAMERA?eye:gaze[k][1];return i?at(i-1).clone().lerp(at(i),rise(t,gaze[i][0],gaze[i][0]+.4)):at(0)};

// --- the player's eyes: [time, turned left, down, to the side, up, ahead, view, distance in focus, how shallow]
const deg=PI/180;
const looks=keyed([[0,31,1,0,0,0,39,7,.52],[1.6,34,0,0,0,.02,36,6.6,.6,'go'],[3.0,41,0,0,0,.02,38,4,.7,'go'],[3.85,48,-4,-.01,0,0,42,2.48,.8,'go'],[4.62,60,-11,-.015,0,0,46,1.12,.8],[5.32,54,3,-.01,0,0,39,.74,.95],[6.9,54,3,-.01,0,0,39,.74,.95],
 [7.55,36,13,0,.01,-.03,41,.95,1],[8.05,38,12,0,.01,-.03,41,.90,1],[8.75,56,4,0,0,0,39,.74,.9],[9.52,61,13,0,.01,0,32,.46,1],[10.13,61,13,0,.01,0,32,.46,1],[10.7,57,3,0,0,0,40,.74,.9],
 [11.05,56,5,0,0,0,41,.72,.9],[11.38,14,47,0,0,0,46,.60,.9],[11.72,14,47,0,0,0,46,.60,.9],[12.2,57,-6,.01,0,0,41,1.18,.8],[14.0,61,2,.01,0,0,41,.80,.85],[15.3,57,-9,.01,0,0,39,.92,.9],[15.84,56,-8,.012,0,0,39,.84,.9],[16.45,54,4,.015,.005,.01,36,.61,1],[16.84,55,5,.026,.004,.018,36,.59,1],[17.62,54,2,.015,.005,.01,34,.61,1],[21.9,54,2,.015,.005,.01,32,.59,1],
 [22.45,58,0,.01,0,0,42,.9,.7],[23.1,53,-5,.01,0,0,45,2.1,.65],[23.96,50,0,.01,0,0,31,3.65,.88],[24.36,49,0,.01,0,0,32,3.9,.85],[25.24,34,1,0,0,0,48,6,.46,'go'],[25.9,17,.5,0,0,0,59,7,.22,'go'],[27.2,0,0,0,0,0,66,9,0],[28,0,0,0,0,0,66,9,0]]);
/**
 * The cuts, in the time of the tables: between them everything is seen by the driver. `eye` and `at` are places outside the car. A shot
 * without them stays in the car and only says what is different from the driver's own look. Nobody sits in the Getz, so no
 * shot from outside may look in through the open window.
 */
const near=(a,b,t,from,to)=>a.map((q,i)=>mix(q,b[i],rise(t,from,to)));
const SHOTS=[
 // The people who came to see it, over the bonnet of the Golf, and he gets out.
 {from:0,to:1.5,eye:s=>near([-3.9,1.50,-9.7],[-4.15,1.42,-9.2],s,-.6,2.2),at:s=>near([-5.3,1.18,-4.6],[-5.1,1.22,-4.8],s,-.6,2.2),fov:()=>36,open:.45,rim:1.1},
 // From the asphalt he comes straight on.
 {from:1.5,to:2.28,eye:s=>near([-4.88,.42,-1.95],[-4.80,.46,-1.75],s,1.4,2.4),at:s=>{const [x,z]=where(s);return [x+.02,1.27,z]},fov:s=>mix(31,35,rise(s,1.4,2.3)),open:.7,rim:1.3},
 // Along with him past Tomass.
 {from:2.28,to:3.42,eye:s=>near([-1.55,.95,-3.75],[-1.15,1.05,-3.35],s,1.6,3.8),at:s=>{const [x,z]=where(s+.10);return [x,1.30,z]},fov:s=>mix(33,37,rise(s,2,3.4)),open:.8},
 // The cap.
 {from:9.34,to:10.62,seat:{left:103,down:3,x:.235,y:-.06,z:-.41,focus:.64,open:1},fov:s=>mix(27,24,rise(s,9.3,10.1))},
 // “The whole crate is yours”: he has straightened up and says it over the car, for everybody to hear.
 {from:11.86,to:15.90,eye:s=>near([-.05,1.66,-1.72],[-.18,1.64,-1.58],s,12,15.8),at:s=>near([UPRIGHT[0]+.26,1.47,UPRIGHT[1]-.22],[UPRIGHT[0]+.26,1.50,UPRIGHT[1]-.22],s,12,15.8),fov:s=>mix(32,28,rise(s,12,15.6)),open:.85,rim:1.2},
 // The eyes, for the threat.
 {from:18.70,to:21.98,seat:{left:55.4,down:3.2,x:.015,y:.005,z:.01,focus:.60,open:1},fov:s=>mix(21,17.5,rise(s,18.7,21.6))},
 // The slap on the door is felt from the seat. Then he walks off past the bonnet.
 {from:22.74,to:23.62,eye:s=>near([-2.05,.55,-3.7],[-1.95,.62,-3.8],s,22.2,23.7),at:s=>{const [x,z]=where(s+.12);return [mix(x,-1.25,1-rise(s,22.6,23.2)),1.18,z]},fov:()=>34,open:.75},
 // The bottle for Tomass.
 {from:23.62,to:25.24,eye:s=>near([-3.05,1.30,.15],[-3.28,1.39,-.24],s,23.5,25.44),
  at:s=>near([-3.20,1.34,-2.22],[-3.55,1.51,-2.28],s,24.05,25.21),fov:s=>mix(32,23,rise(s,24.08,25.36)),open:1}
];
const real=s=>s<=FREEZE[0]?s:s+EXTRA;
/** The seconds at which the picture jumps. */
export const cuts=[...new Set(SHOTS.flatMap(c=>[c.from,c.to]))].filter(s=>s>0).map(real);
/** What is seen at `t`: the driver's own look, or one of the shots. */
export function view(t){
 const own=gazeOf(t),s=shown(t),shot=SHOTS.find(c=>s>=c.from&&s<c.to);if(!shot)return own;
 const n=SHOTS.indexOf(shot),fov=shot.fov(s);
 if(shot.seat){const q=shot.seat,h=.35;return {...own,left:q.left*deg+h*.0085*drift(s*1.25,n),down:q.down*deg+h*.0065*drift(s*1.4,n+2),roll:.003*drift(s*.9,n),x:q.x,y:q.y,z:q.z,fov,focus:q.focus,open:q.open}}
 const eye=shot.eye(s).map((c,i)=>c+.007*drift(s*(1.1+.2*i),n*3+i)),at=shot.at(s).map((c,i)=>c+.010*drift(s*(.9+.25*i),n*5+i));
 return {...own,rim:shot.rim,eye,at,roll:.005*drift(s*.8,n+3),fov,focus:Math.hypot(...eye.map((c,i)=>c-at[i])),open:shot.open};
}
/** Where the player looks: metres and radians on top of the driver's usual place. `steady` 1 at the end: exactly the game's own view. */
export function gazeOf(t){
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
const rigged=actor=>{const man=figure(actor);return {man,rig:man.rig}};
export async function build(host){
 const [gatis,tomass,moves]=await Promise.all([person('gatis'),person('tomass'),recordings()]);
 const set=new T.Group();set.name='Aina · '+title;set.matrixAutoUpdate=false;
 const men={gatis:{actor:gatis,...rigged(gatis)},tomass:{actor:tomass,...rigged(tomass)}};
 for(const {actor} of Object.values(men))set.add(actor.group);
 const beer=bottle({close:true}),loose=crown(),fire=lighter(),mobile=filming(phone('E91')),shades=[shade(.10,.07,.75),shade(.30,.10,.55),shade(.06,.06,.6)],legs=thighs(),things=[beer.group,loose,fire.group,mobile,...shades,legs];
 set.add(...things);
 // The spectators at the roadside stay for the start of the race.
 const people=new T.Group();people.name='Skatītāji';set.add(people);
 // Real people, each with a movement of his own: [who, x, z, looks, movement, from which second, how tall].
 const fans=await Promise.all(CROWD.filter((_,i)=>!weak||i%2===0).map(async([who,x,z,yaw,move,from,tall=1],i)=>{
  const man=figure(await person(who,{shades:!weak}));people.add(man.actor.group);man.actor.group.scale.setScalar(tall);man.actor.group.position.set(x,0,z);
  if(/ilm/.test(move)){const device=phone('',{lying:false});device.scale.setScalar(1/tall);man.device=device;man.actor.group.add(device)}
  return {man,x,z,yaw,move,from,seed:i*1.7};
 }));
 let golf=null,door=null,pane=null;
 const inv=new T.Matrix4(),p=v(0,0,0);
 const phones=fans.map(f=>f.man.device).filter(Boolean);
 const part=()=>{for(const {actor} of Object.values(men)){actor.group.removeFromParent();actor.dispose?.()}};
 const stage={set,men,moves,legs,beer,loose,fire,mobile,shades,fans,people,star:[gatis.group,beer.group],
  /** Hangs the scene onto the car where it stands now. */
  fix(matrix){
   set.matrix.copy(matrix);set.matrixWorldNeedsUpdate=true;set.updateMatrixWorld(true);inv.copy(set.matrixWorld).invert();
   for(const f of fans)f.man.actor.group.position.y=stage.floor(f.x,f.z);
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
  dispose(){door?.dispose();door=null;golf=null;part();for(const f of fans)f.man.actor.dispose();set.removeFromParent();for(const o of [...things,...phones])o.traverse(q=>{q.geometry?.dispose();if(q.material&&q.material.map!==shade.map)q.material.map?.dispose();q.material?.dispose()})}
 };
 return stage;
}

// They stand on both sides of the start. A phone in both hands films, the others cheer or wait.
const CROWD=[['liga',-6.6,-7.4,1.1,'fCheer',0],['janis',-7.0,-5.4,1.4,'clap',1.5],['anna',-6.5,-3.3,1.5,'fFilm',4],['karlis',-7.2,-2.2,1.35,'cheer',3],['ivars',-6.3,-.3,1.7,'wait',6],['ilze',-6.9,.9,1.9,'fClap',2],['martins',-6.2,2.3,2.1,'film',8],
 ['martins',4.9,-9.6,-1.0,'cheer',9,1.02],['ilze',5.2,-8.4,-1.2,'fFilm',9,.98],['karlis',5.0,-5.2,-1.3,'clap',3,.97],['liga',5.6,-4.4,-1.4,'fClap',7,.97],['janis',5.1,-1.6,-1.8,'wait',20,1.02]];
const Yup=v(0,1,0),turnOf=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z));
const doorWay=keyed([[0,0],[.33,0],[.75,1.12],[1.12,1.12],[1.42,0],[26.1,0],[26.45,1.12],[26.85,1.12],[27.25,.95],[27.6,0]]);
/** The whole scene at the time `t`. */
export function pose(t,stage,seen=view(t)){
 const cam=gazeOf(t),s=shown(t),{men:{gatis,tomass},moves,beer,loose,fire,mobile,shades}=stage,eye=EYE.clone().add(v(cam.x,cam.y,cam.z)),here=t<length-.02;
 let lighterTurn;
 stage.door(doorWay(s));
 {const k=1-rise(told(t),25.4,26.6);lamps.rim.value.setRGB(1.7,1.05,.62).multiplyScalar(k*(seen.rim||.8));lamps.fill.value.setRGB(.10,.12,.17).multiplyScalar(k);
  // The low sun on one half of the face, the other half falls into the blue of the evening.
  const side=seen.key||1;lamps.key.value.setRGB(1.25,.74,.42).multiplyScalar(k*.26);lamps.way.value.set(.80*side,.34,.42);lamps.from.value.set(-.70*side,.40,-.62);lamps.shape.value=.55*k}
 { // --- Gatis
  const {rig,actor,man}=gatis,[x,z]=where(s),[yaw]=facing(s),[fwd,twist,side]=lean(s),k=low(s),sit=seated(s),walk=pace(s),step=gait('heavy',beats(s)),sy=Math.sin(yaw),cy=Math.cos(yaw);
  const inhale=during(s,17.92,18.42,18.57,19.22),flinch=during(s,15.5,15.67,15.71,16.18);
  const breath=Math.sin(s*1.9)*.012+.033*inhale,shift=.72*step.side*walk+.012*drift(s*.7,7)*(1-walk),high=rig.hipHeight+hipsHigh(s)[0]-.028*walk+step.up*walk;
  const alive=stir(s),calm=still(s)[0]*k,beatOf=stress(sound.mouth,'gatis',s)*k,add=n=>(step[n]*walk+alive[n]*calm);
  const onward=step.ahead*walk-.30*k,at=v(x+cy*shift+sy*onward,mix(high,SEAT.y+.02,sit),z-sy*shift+cy*onward);
  if(sit>0){at.x=mix(at.x,SEAT.x,sit);at.z=mix(at.z,SEAT.z,sit)}
  const e=eyesAt(s);{const l=alive.headSide*calm,f=clamp(alive.headAhead*calm*.8,-.05,.035);e[0]+=cy*l+sy*f;e[1]+=alive.headUp*calm*.8;e[2]+=-sy*l+cy*f}
  e[0]-=.075*flinch;e[1]+=.024*flinch+.009*inhale;
  const from=v(x,1.62,z).lerp(v(...e),k);
  const [glance,pitch]=aimAt(s-.07,eye,.45,target=>{
   const d=target.clone().sub(from),a=Math.atan2(d.x,d.z)-yaw;
   return [clamp(Math.atan2(Math.sin(a),Math.cos(a)),-1.15,1.15)*.86,clamp(-Math.atan2(d.y,Math.hypot(d.x,d.z)),-.5,.75)*.8];
  });
  // Lead the turn away from the door with the head, then settle on Tomass.
  const turn=mix(glance,facing(s+.12)[0]-yaw,during(s,22.34,22.52,23.02,23.32));
  const chest=turned(yaw+twist+turn*.18+add('chestYaw')*.8,fwd+breath*.6+add('chestPitch'),side+add('chestRoll')*.75),hips=turned(yaw+add('hipsYaw')*.8,fwd*mix(.35,.78,k)+add('hipsPitch'),side*.5+add('hipsRoll')*.8);
  const head=turned(yaw+turn+step.headYaw*walk*.25+alive.headYaw*calm*.55,pitch+nod(s)[0]-.10*flinch+.065*beatOf+step.headPitch*walk*.6+alive.headPitch*calm*.7,cocked(s)[0]+step.headRoll*walk*.45+alive.headRoll*calm+.02*drift(s*.8,11)*(1-during(s,16,16.4,21.6,22)));
  const l=leftHand(s),r=rightHand(s);
  // He braces on the sill as the motor answers him. The fingertips follow the wrist in sequence.
  if(s>15.2&&s<22.02&&Array.isArray(l.curl)){
   l.curl=l.curl.map((curl,i)=>curl+.19*during(s,15.4+.03*i,15.7+.03*i,16.18,16.7)
    +.13*during(s,20.54+.04*i,20.8+.04*i,21.6,22));
  }
  over(l,s,4.40,5.05,.10);over(l,s,7.15,7.88,.05);over(r,s,4.4,5.15,.06);r.at[1]+=breath*.25;
  { // the hand that is free goes with what he says
   const free=during(s,12.7,13.1,14.5,14.9)*.9+during(s,8.5,8.8,9.0,9.3)*.4,a=alive.leftSide*free,b=alive.leftAhead*free;l.at=[l.at[0]+cy*a+sy*b,l.at[1]+alive.leftUp*free+.02*beatOf*free,l.at[2]-sy*a+cy*b];
  } // breathing lifts what does not lie on the door
  contacts(s,l,r);
  if(s>=TOOK_FIRE&&s<TOSS)lighterTurn=handFrame(l).multiply(inPalm);
  const stand=[feet(1,s),feet(-1,s)].map(f=>sit?{...f,x:mix(f.x,SEAT.x+.05,sit),z:mix(f.z,SEAT.z-.55,sit),lift:f.lift+.22*sit}:f);
  rig.pose({chest,hips,head,at,eyes:{x:e[0],y:e[1]+breath*.3,z:e[2]},held:k,feet:stand,floor:stage.floor,knees:mix(.12,.42,k),left:l,right:r});
  { // Where he walks and where he stands and talks, a recording moves him.
   const go=moving(s),talk=talking(s);man.measure();
   if(go>0){const d=gone(s)/(moves.walkCool.far*man.size);man.play([[moves.walkCool,(d+.08)*moves.walkCool.length,1]],go,{x,z,yaw})}
   if(talk>0)man.play([[moves.promise,said(TALK+(s-12)),1]],talk,{x:UPRIGHT[0],z:UPRIGHT[1],yaw:UPRIGHT[2]});
   const own=Math.max(go,talk);
   if(own>0){
    man.close('Right',[.62,.62,.66,.68,.72],own*(s>1.2&&s<24.12?1:0));man.measure();
    man.face(gazeAt(s-.08,eye),own*mix(.8,.9,talk),1.1,cocked(s)[0]*talk);
    man.measure();
   }
  }
  // The eyes reach their target before the neck finishes turning.
  const [a,b,distance]=aimAt(s,eye,0,target=>{const [u,w]=man.towards(target);return [clamp(u,-.475,.475),clamp(w,-.365,.355),Math.max(.35,target.distanceTo(man.eyes()))]});
  {const [x,y]=dart(s);actor.look(a+x+.002*drift(s*3,1),b+y+.0015*drift(s*3,2),distance)}
  actor.face(expression(t,s,beatOf,inhale,flinch));
  actor.group.visible=here;
 }
 { // --- Tomass in his suit, the hands folded in front of him until there is a beer in it for him
  const {rig,actor,man}=tomass,[x,z]=TOMASS,yaw=1.25,sy=Math.sin(yaw),cy=Math.cos(yaw),arm=rise(s,23.4,23.95),back=rise(s,24.12,24.7),idle=live('wait',s*.55+2),sway=.6*idle.side+.008*drift(s*.45,13);
  const at=(side,up,ahead)=>[x+cy*side+sy*ahead,up,z-sy*side+cy*ahead],to=(side,up,ahead)=>unit([cy*side+sy*ahead,up,-sy*side+cy*ahead]);
  const folded=q=>({at:at(q*.075,.885+(q<0?.022:0),.175+(q<0?.03:0)),pole:at(q*.46,1.08,-.30),f:to(-q*.72,-.68,.12),palm:to(0,-.15,-1),curl:[.3,.42,.46,.5,.5]});
  // Tomass takes the neck above Gatis' fingers, lets the weight drop, then lifts a toast.
  const salute=during(s,24.38,24.88,25.15,25.65),catching=during(s,HANDOVER,24.25,24.26,24.52);
  const take={pole:at(-.6,.7,-.3),reach:.34,f:TOOK[0],palm:TOOK[1],curl:grasp(s,24.025)};
  pin(take,v(GIVE[0]-.13*back,GIVE[1]+NECK-BELLY+.04*back-.036*catching+.17*salute,GIVE[2]-.05*back),.085,.040);
  const look=v(-1.2,1.35,-.1).lerp(v(...GIVE),rise(s,22.94,23.72)).lerp(eye,rise(s,24.22,24.72)),d=look.clone().sub(v(x,1.6,z));
  const plant=a=>({x:x+cy*.12*a,z:z-sy*.12*a+(a>0?.05:-.03),yaw:yaw+a*.2,lift:0,roll:0});
  rig.pose({chest:turned(yaw+.35*idle.chestYaw,-.03+Math.sin(s*1.6)*.008+.16*arm-.07*back+.6*idle.chestPitch,.02+.8*idle.chestRoll),hips:turned(yaw+.3*idle.hipsYaw,.5*idle.hipsPitch,idle.hipsRoll),head:turned(mix(yaw,Math.atan2(d.x,d.z),.8)+.2*idle.headYaw,clamp(-Math.atan2(d.y,Math.hypot(d.x,d.z)),-.4,.4)-.05+.25*idle.headPitch+.12*catching-.08*salute,.05+.5*idle.headRoll),
   at:v(x+cy*sway,rig.hipHeight-.012,z-sy*sway),held:0,feet:[plant(1),plant(-1)],floor:stage.floor,left:folded(1),right:fix(folded(-1),take,arm)});
  { // he waits, applauds a little when the crate is promised, and is only himself again for the bottle
   const own=1-during(s,23.2,23.75,99,100);man.play([[moves.wait,3+s*1.15,1-during(s,14.4,15,17.5,18.3)],[moves.clap,.4+s-14.4,during(s,14.4,15,17.5,18.3)]],own,{x,z,yaw});man.measure();man.face(look,own*.75);
   man.measure();
  }
  const target=look.clone().lerp(eye,during(s,24.16,24.29,24.72,25));
  const [a,b]=man.towards(target);actor.look(clamp(a,-.5,.5),clamp(b,-.3,.3),man.eyes().distanceTo(target));
  actor.face({...faceOf('tomass',t,{smile:.2+.38*back+.19*salute,squint:.18+.2*back,press:.1,sneer:.08,browUp:.42*arm*(1-back)+.3*salute}),blink:blink((s+1.3)%3.7)});
  actor.group.visible=here;
 }
 const G=gatis.man;
 { // --- the beer
  const [yaw]=facing(s),loosely=pace(s)*(1-rise(s,4.55,5.2));
  const tip=v(Math.sin(yaw)*.22*loosely,1,Math.cos(yaw)*.22*loosely).normalize();
  // The bottle trails his wrist when he walks, tips at the cap and rocks back on release.
  const opened=Math.max(0,s-POP),kick=Math.sin(30*opened)*Math.exp(-10*opened);
  tip.lerp(openAxis,during(s,8.9,9.4,POP,10.7));tip.z+=.11*kick;
  tip.x+=.12*during(s,14.05,14.55,15.46,15.95)+.18*during(s,16.24,16.69,17.13,17.52)-.13*during(s,24.4,24.86,25.12,25.6);
  tip.lerp(v(.9,.35,-.2),1-rise(s,.46,1.15)).normalize();
  const centre=G.grip('Right',.085,.040).addScaledVector(tip,-mix(NECK,BELLY,rise(s,4.55,5.2)));
  if(s>HANDOVER-.08)centre.lerp(tomass.man.grip('Right',.085,.040).addScaledVector(tip,-NECK),rise(s,HANDOVER-.08,HANDOVER+.02));
  beer.group.position.copy(centre);
  if(s<.6)beer.group.position.lerp(v(-3.86,.70,-5.55),1-rise(s,.35,.60));
  beer.group.quaternion.setFromUnitVectors(Yup,tip);beer.group.visible=here;
  const land=10.50;
  beer.cap.visible=s<POP;loose.visible=s>=POP&&s<land;
  if(loose.visible)flight(loose,capAt,POCKET,opened,land-POP,new T.Quaternion().setFromUnitVectors(Yup,openAxis),capSpin,16);
 }
 { // --- the lighter: on the dashboard, in his hand, in the player's lap
  const f=fire.group,lying=turnOf(-PI/2,0,.55);f.visible=here;
  if(s<TOOK_FIRE){f.position.copy(DASH);f.quaternion.copy(lying)}
  else if(s<TOSS){
   const k=rise(s,TOOK_FIRE,8.28);
   f.position.lerpVectors(DASH,G.grip('Left',...fireGrip),k);
   f.quaternion.copy(lying).slerp(lighterTurn,k);
  }else{
   flight(f,releaseAt,LAP,s-TOSS,LAND-TOSS,releaseTurn,spin,2*PI);
   const bounce=clamp((s-LAND)/.095);
   f.position.y+=.042*bounce*(1-bounce);
   f.quaternion.slerp(restTurn,rise(s,LAND-.075,LAND+.085));
  }
  shades[0].visible=s<TOOK_FIRE+.1;shades[0].position.set(DASH.x+.004,DASH.y-.0062,DASH.z+.004);shades[0].rotation.y=.55;
  shades[1].visible=s>5&&s<7.2||s>11.85&&s<12.7||s>15.1&&s<22.1;shades[1].position.set(-.765,SILL+.004,-.27);shades[1].rotation.y=PI/2;
  stage.legs.visible=s>11&&s<12.3;
  shades[2].visible=s>=LAND&&here;shades[2].position.set(LAP.x,LAP.y-.008,LAP.z);
 }
 // --- those who watch
 const [gx,gz]=where(s-.2),hero=v(gx,1.6,gz);
 for(const {man,seed,yaw,x,z,move,from} of stage.fans){
  // The promise of the crate goes through them one after the other, and at the end they send the drivers off.
  const late=.5+.45*Math.sin(seed*2.3),glad=Math.max(during(s,14.7+late,15.2+late,17.2+late,18.4+late),during(s,24.6+late,25.2+late,40,41))*(man.device?0:1),lady=/^(liga|anna|ilze)$/.test(man.actor.id);
  man.play([[moves[move],from+s,1-glad],[moves[lady?'fCheer':seed%2<1?'cheer':'clap'],seed+s*1.05,glad]],1,{x:0,z:0,yaw});man.measure();
  const at=hero.clone().sub(man.actor.group.position);if(!man.device)man.face(at,.8,.9);
  const [a,b]=man.towards(at);man.actor.look(a,b);man.actor.face({blink:blink((s+seed)%(3.1+seed*.1)),smile:clamp(.45+.3*Math.sin(seed*3)+.5*glad),browUp:.5*glad,jaw:Math.max(/heer/.test(move)?1:0,glad)*(.25+.3*Math.max(0,Math.sin(s*3.1+seed)))+.12*Math.max(0,Math.sin(s*7.3+seed*4))*Math.max(0,Math.sin(s*.9+seed))});
  if(man.device){const l=man.grip('Left',.10,.035),q=man.grip('Right',.10,.035);man.device.position.copy(l.y>q.y?l:q).add(v(0,.05,0));man.device.rotation.set(-.35,yaw+PI,0,'YXZ')}
 }
 // Eduards reaches around the windscreen pillar. Only the sleeve and this hand come into view.
 const held=during(s,2.5,3.2,4.65,5.2);mobile.visible=false;
 mobile.position.set(mix(-.83,-1.08,held)+.006*drift(s*1.6,21),1.285+.005*drift(s*1.3,22)-.26*(1-held),mix(-1.51,-1.22,held));mobile.rotation.set(.02,PI+.62+.02*drift(s,23),.03);
}
