// The sound of scene 02, by the Getz window: what is said, what is heard and how the mouth moves.
// Gatis speaks himself, the effects are from ElevenLabs (text_to_sound_v2), the phone click is made by hand.
// Speech is started from `speech` only, everything else from `cues`. The crowd cues are also multiplied by crowd(t).
// The idle and the throttle of the Getz belong to audio.js; the blip has room from 15.4 to 15.9.
import {mouths} from './voice.js';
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

// The heel strikes of the recorded walk (`gone` in scene02.js): worked out from the way he goes, so a new way needs new times.
export const approach=[1.70,2.14,2.49,2.85,3.17,3.52,3.87,4.22],away=[22.94,23.27,23.62],returning=[24.39,24.67,24.95,25.27,25.61,26.03];
const walk=(times,gain)=>times.map((t,i)=>({t:t-.06,clip:'solis'+(i%4+1),gain:gain*(i%2?.92:1),at:'gatis'}));
/** A step lands .06 s after its cue, everything else strikes at once. The crowd clips fade in and out over 1.3 s and overlap. */
export const cues=[
 {t:0,clip:'pulis1',gain:.7,at:'crowd'},{t:12.7,clip:'pulis2',gain:.7,at:'crowd'},{t:25.4,clip:'pulis1',gain:.7,at:'crowd'},
 // out of the Golf, with the bottle from the seat
 {t:.35,clip:'durvis',gain:.7,at:'golf'},{t:1,clip:'drebes',gain:.5,at:'golf'},{t:1.42,clip:'cirtiens',gain:.7,at:'golf'},{t:1.6,clip:'pudele',gain:.5,at:'golf'},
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
 {t:8.2,end:9.55,who:'gatis',text:'Aizņemos.',clip:'aiznemos'},
 {t:12.2,end:15.38,who:'gatis',text:'Ja tu vinnē, visa kaste tava. Sarunāts?',clip:'sarunats'},
 {t:16.4,end:18.03,who:'gatis',text:'Alu tu nedabūsi.',clip:'alu'},
 {t:18.65,end:21.8,who:'gatis',text:'Un tavā vietā es pieskatītu savu mašīnu.',clip:'masinu'}];

// Sounds with the second they begin at in the clip, from the forced alignment. `_` is silence. How far the jaw goes differs: he shouts one line and hardly opens for the threat.
const spoken={
 aiznemos:[.7,'a.08 i.26 z.40 ņ.50 e.56 m.68 o.78 s1.00 _1.24'],
 sarunats:[1,'j.08 a.12 t.26 u.30 v.40 i.46 n.52 ē.68 _.83 v1.07 i1.11 s1.33 a1.41 k1.57 a1.59 s1.77 t1.79 e1.85 t1.97 a2.01 v2.11 a2.17 _2.24 s2.61 a2.69 r2.75 u2.79 n2.87 ā2.95 t3.01 s3.11 _3.20'],
 alu:[.6,'a.07 l.25 u.33 _.45 t.73 u.77 n.87 e.91 d1.01 a1.05 b1.13 ū1.17 s1.31 i1.41 _1.53'],
 masinu:[.6,'u.07 n.11 t.23 a.25 v.35 ā.39 v.55 i.59 e.63 t.73 ā.77 _.89 e.99 s1.05 p1.17 i1.21 e1.23 s1.31 k1.37 a1.41 t1.49 ī1.59 t1.63 u1.71 _1.81 s2.15 a2.19 v2.27 u2.31 m2.43 a2.47 š2.63 ī2.73 n2.81 u2.87 _2.97']};
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
export const mouth=mouths(speech,spoken);

// They talk, watch, cheer when the crate is promised, and are gone when he comes close.
const bed=[[0,.55],[4,.6],[7,.5],[11.8,.55],[12.6,.75],[14.8,.75],[15.2,1],[15.5,.8],[16.05,.07],[21.9,.07],[23,.6],[25.5,.75],[28,.85]];
/** 0..1 level of the crowd bed */
export function crowd(t){
 const i=bed.findIndex(([a])=>a>t);if(i<0)return bed.at(-1)[1];if(!i)return bed[0][1];
 const [a,u]=bed[i-1],[b,v]=bed[i];return u+(v-u)*smooth((t-a)/(b-a));
}
