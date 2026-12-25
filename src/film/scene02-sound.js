// The sound of scene 02, by the Getz window: what is said, what is heard and how the mouth moves.
// Speech and effects are from ElevenLabs (eleven_v4, Gatis is Callum; text_to_sound_v2), phone click made by hand.
// Speech is started from `speech` only, everything else from `cues`. The crowd cues are also multiplied by crowd(t).
// The idle and the throttle of the Getz belong to audio.js; the blip has room from 15.4 to 15.9.
import aiznemos from './voices/aiznemos.mp3';
import sarunats from './voices/sarunats.mp3';
import alu from './voices/alu.mp3';
import masinu from './voices/masinu.mp3';
import solis1 from './voices/solis1.mp3';
import solis2 from './voices/solis2.mp3';
import solis3 from './voices/solis3.mp3';
import solis4 from './voices/solis4.mp3';
import durvis from './voices/durvis.mp3';
import cirtiens from './voices/cirtiens.mp3';
import roka from './voices/roka.mp3';
import skiltavas from './voices/skiltavas.mp3';
import korkis from './voices/korkis.mp3';
import korkis_kabata from './voices/korkis_kabata.mp3';
import klepi from './voices/klepi.mp3';
import plauka from './voices/plauka.mp3';
import drebes from './voices/drebes.mp3';
import pudele from './voices/pudele.mp3';
import elpa from './voices/elpa.mp3';
import ieelpa from './voices/ieelpa.mp3';
import klikskis from './voices/klikskis.mp3';
import pulis1 from './voices/pulis1.mp3';
import pulis2 from './voices/pulis2.mp3';

/** name -> bytes of an MP3 */
export const clips={aiznemos,sarunats,alu,masinu,solis1,solis2,solis3,solis4,durvis,cirtiens,roka,skiltavas,korkis,korkis_kabata,klepi,plauka,drebes,pudele,elpa,ieelpa,klikskis,pulis1,pulis2};

// The footsteps and the pose use the same heel strikes, including the shorter steps around Tomass.
export const approach=[1.90,2.30,2.70,3.10,3.50,3.90,4.30],away=[23.08,23.46,23.84],returning=[24.55,24.93,25.31,25.69,26.07,26.43];
const walk=(times,gain)=>times.map((t,i)=>({t:t-.06,clip:'solis'+(i%4+1),gain:gain*(i%2?.92:1),at:'gatis'}));
/** A step lands .06 s after its cue, everything else strikes at once. The crowd clips fade in and out over 1.3 s and overlap. */
export const cues=[
 {t:0,clip:'pulis1',gain:.7,at:'crowd'},{t:12.7,clip:'pulis2',gain:.7,at:'crowd'},{t:25.4,clip:'pulis1',gain:.7,at:'crowd'},
 // out of the Golf, with the bottle from the seat
 {t:.35,clip:'durvis',gain:.7,at:'golf'},{t:1,clip:'drebes',gain:.5,at:'golf'},{t:1.6,clip:'pudele',gain:.5,at:'golf'},
 ...walk(approach,.5),
 // down to the window, freeze
 {t:4.35,clip:'drebes',gain:.8,at:'gatis'},{t:5,clip:'roka',gain:.8,at:'door'},{t:5.6,clip:'klikskis',gain:.8,at:'dash'},
 // the lighter and the beer
 {t:7.9,clip:'skiltavas',gain:.8,at:'dash'},{t:10.05,clip:'korkis',gain:.8,at:'gatis'},{t:10.5,clip:'korkis_kabata',gain:.6,at:'door'},{t:11.35,clip:'klepi',gain:.8,at:'lap'},
 // closer
 {t:15.6,clip:'drebes',gain:.6,at:'gatis'},{t:15.55,clip:'elpa',gain:.9,at:'gatis'},{t:17.9,clip:'ieelpa',gain:.7,at:'gatis'},
 // and away
 {t:22.4,clip:'plauka',gain:.8,at:'door'},{t:22.6,clip:'drebes',gain:.7,at:'gatis'},...walk(away,.5),{t:24.1,clip:'pudele',gain:.6,at:'tomass'},
 ...walk(returning,.45),{t:26.5,clip:'drebes',gain:.4,at:'golf'},{t:27.6,clip:'cirtiens',gain:.9,at:'golf'}
].sort((a,b)=>a.t-b.t);

/** `t` starts the clip, a breath before the first sound; `end` is where the voice has died away. */
export const speech=[
 {t:8.2,end:9.37,who:'gatis',text:'Aizņemos.',clip:'aiznemos'},
 {t:12.3,end:15.35,who:'gatis',text:'Ja tu vinnē, visa kaste tava. Sarunāts?',clip:'sarunats'},
 {t:16.4,end:18.05,who:'gatis',text:'Alu tu nedabūsi.',clip:'alu'},
 {t:18.65,end:21.91,who:'gatis',text:'Un tavā vietā es labāk pieskatītu savu mašīnu.',clip:'masinu'}];

// Sounds with the second they begin at in the clip, from the forced alignment and then set by the spectrum
// of the recording. `_` is silence. How far the jaw goes differs: he shouts one line and hardly opens for the threat.
const spoken={
 aiznemos:[.7,'a.2 i.32 z.45 ņ.55 e.61 m.71 u.79 o.86 s.93 _1.14'],
 sarunats:[1,'j.05 a.11 t.2 u.26 v.35 i.4 n.46 ē.58 _.74 v.94 i1.06 s1.16 a1.28 k1.36 a1.44 s1.56 t1.64 e1.69 t1.74 a1.82 v1.95 a2.01 _2.13 s2.31 a2.44 r2.5 u2.54 n2.61 ā2.65 t2.77 s2.82 _2.98'],
 alu:[.6,'a.06 l.19 u.26 t.39 u.47 n.62 e.67 d.77 a.81 b.88 ū.95 s1.12 i1.27 _1.45'],
 masinu:[.6,'u.05 n.13 t.21 a.27 v.37 ā.41 v.55 i.58 e.64 t.71 ā.78 _1.06 e1.21 s1.29 l1.38 a1.42 b1.48 ā1.53 k1.63 p1.68 i1.76 e1.8 s1.85 k1.92 a1.97 t2.02 ī2.07 t2.18 u2.22 s2.29 a2.42 v2.53 u2.59 m2.66 a2.73 š2.8 ī2.92 n3.08 u3.14 _3.25']};
// jaw, round, wide, tongue, then how much it insists on its jaw and on its lips against its neighbours
const shapes={_:[0,0,0,0,1,1],a:[.6,0,.15,0,1,1],'ā':[.78,0,.18,0,1.2,1.2],e:[.42,0,.45,.1,1,1],'ē':[.5,0,.55,.1,1.2,1.2],i:[.18,0,.7,.15,1,1],'ī':[.2,0,.8,.15,1.2,1.2],
 u:[.2,.85,0,0,1,1.2],'ū':[.22,.95,0,0,1.2,1.4],o:[.42,.6,0,0,1,1.1],j:[.14,0,.5,.3,.8,.6],r:[.22,0,.1,.6,.5,.2],l:[.22,0,.1,.9,.5,.2],n:[.16,0,.1,.9,.6,.2],
 t:[.1,0,.1,.85,.9,.2],d:[.12,0,.1,.85,.9,.2],k:[.2,0,.1,0,.4,.15],g:[.2,0,.1,0,.4,.15],s:[.05,0,.35,.35,1.3,.4],z:[.06,0,.35,.35,1.3,.4],c:[.05,0,.35,.6,1.3,.4],
 'š':[.09,.45,0,.2,1.2,.8],'ž':[.1,.45,0,.2,1.2,.8],'č':[.08,.45,0,.5,1.2,.8],'ņ':[.16,0,.35,.7,.6,.4],'ļ':[.2,0,.35,.7,.6,.4],'ķ':[.15,0,.4,.5,.6,.4],'ģ':[.15,0,.4,.5,.6,.4],
 v:[.1,0,.05,0,1,.4],f:[.1,0,.05,0,1,.4],m:[0,0,0,0,1.2,.3],b:[0,0,0,0,1.2,.3],p:[0,0,0,0,1.2,.3]};
const LEAD=.03,SOFT=.05,PRESS=.055,HOLD=.06; // the mouth is ahead of the sound; blur to the neighbours; closing time; shortest closure
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
const tracks=speech.map(l=>{
 const [open,text]=spoken[l.clip],list=text.split(' ').map(p=>({s:shapes[p[0]],k:p[0],a:l.t+ +p.slice(1)}));
 list.unshift({s:shapes._,k:'_',a:l.t-.3});list.forEach((p,i)=>p.b=list[i+1]?.a??l.end+.3);
 const lips=set=>list.filter(p=>set.includes(p.k)).map(p=>{const m=(p.a+p.b)/2,h=Math.max(p.b-p.a,HOLD)/2;return [m-h,m+h]});
 return {who:l.who,open,list,from:list[0].a,to:list.at(-1).b,shut:lips('mbp'),bite:lips('vf')};
});
/** 1 while the lips have to be there, with a soft way in and out. */
const touch=(list,t)=>list.reduce((v,[a,b])=>Math.max(v,Math.min(smooth((t-a)/PRESS+1),smooth((b-t)/PRESS+1))),0);
/** Weights 0..1 for face() of actors.js. */
export function mouth(who,t){
 const out={jaw:0,closed:0,round:0,wide:0,bite:0,tongue:0},k=tracks.find(k=>k.who===who&&t>k.from&&t<k.to);if(!k)return out;
 let jaw=0,round=0,wide=0,tongue=0,J=0,L=0,W=0;
 for(const {s,a,b} of k.list){
  const d=Math.max(a-t-LEAD,t+LEAD-b,0)/SOFT;if(d>3)continue;
  const w=Math.exp(-d*d*1.6),j=w*s[4],l=w*s[5];jaw+=j*s[0];J+=j;round+=l*s[1];wide+=l*s[2];L+=l;tongue+=w*s[3];W+=w;
 }
 const shut=touch(k.shut,t),bite=touch(k.bite,t)*(1-shut),free=1-shut;
 out.closed=shut;out.bite=.9*bite;out.jaw=k.open*jaw/J*free*(1-.6*bite);out.round=round/L*(1-.6*shut)*(1-.6*bite);out.wide=(.6+.4*k.open)*wide/L*(1-.7*shut)*(1-.6*bite);out.tongue=tongue/W*free;
 return out;
}

// They talk, watch, cheer when the crate is promised, and are gone when he comes close.
const bed=[[0,.55],[4,.6],[7,.5],[11.8,.55],[12.6,.75],[14.8,.75],[15.2,1],[15.5,.8],[16.05,.07],[21.9,.07],[23,.6],[25.5,.75],[28,.85]];
/** 0..1 level of the crowd bed */
export function crowd(t){
 const i=bed.findIndex(([a])=>a>t);if(i<0)return bed.at(-1)[1];if(!i)return bed[0][1];
 const [a,u]=bed[i-1],[b,v]=bed[i];return u+(v-u)*smooth((t-a)/(b-a));
}
