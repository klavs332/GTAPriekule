// The sound of scene 02, by the Getz window: what is said, what is heard and how the mouth moves.
// Speech and effects are from ElevenLabs (eleven_v4, Gatis is Callum; text_to_sound_v2), phone click made by hand.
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
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
export const mouth=mouths(speech,spoken);

// They talk, watch, cheer when the crate is promised, and are gone when he comes close.
const bed=[[0,.55],[4,.6],[7,.5],[11.8,.55],[12.6,.75],[14.8,.75],[15.2,1],[15.5,.8],[16.05,.07],[21.9,.07],[23,.6],[25.5,.75],[28,.85]];
/** 0..1 level of the crowd bed */
export function crowd(t){
 const i=bed.findIndex(([a])=>a>t);if(i<0)return bed.at(-1)[1];if(!i)return bed[0][1];
 const [a,u]=bed[i-1],[b,v]=bed[i];return u+(v-u)*smooth((t-a)/(b-a));
}
