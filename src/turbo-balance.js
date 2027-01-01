import {specs} from './specs.js';
import {voiced} from './engine-sound.js';
// How far the turbo whistle may stand out of the engine. Both are measured as the ear weighs them, dB(A), over a full pull.
// Whatever is louder than the engine keeps SHARE of its lead, so a wilder car still whistles louder than a milder one,
// but never more than MOST. A whistle under the engine stays as it is, and so does the blow-off valve.
// All of this is before `quiet` in engine-core.js, which then turns the turbo of every car down alike.
// The limits asked for are 9 dB and 12 dB with the open filter; the estimate below may be a little short, so it aims lower.
export const SHARE=.75,MOST=8.5,MOST_CONE=11.5;
/** The whistle over the engine at a full pull, dB: [stock pipe, straight pipe, open filter, both], for a whistle at its own
 *  level and boost. An engine born without a turbo is measured with the one of the workshop.
 *  Measured, not chosen: after a change of an engine's sound run `node tools/turbo_balance.mjs raksti`. */
export const LEAD={
 gc8:[-5.8,-14.2,-8.7,-14.7],
 gsx:[3.1,-3.1,3.9,-0.1],
 c5:[-3.4,-8,-4.4,-5.9],
 civic:[2.2,-1.3,5.4,1.5],
 golf:[-5,-8,-5.8,-7.4],
 bmw:[-6.1,-5.6],
 xc60:[-7.2,-6.5],
 t5:[-8.6,-6.1],
 e91:[-1.4,-3],
 e91d:[-4,-4.4],
 e46t:[-6.1,-5.6],
 bora:[-9.1,-7.2],
 s4:[-4,-5.2,-4.5,-3.6],
 audi80:[-2.9,-5.5,-4.5,-6],
 passat:[-8.8,-9.1,-6.8,-5.9],
 b6:[-10.4,-8.8],
 a4:[-9.3,-16.4],
 tt:[-7.2,-7.3,-5,-4.2],
 superb:[3.6,0.1,5.6,3.8],
 e36:[-4.2,-5.2,-7.3,-6.9],
 e36ti:[-2.1,-9.1,-1.6,-7.2],
 e90:[2.3,1.5],
 m4:[-8.6,-9,-10.4,-8.3],
 g63:[-7,-5.5,-6.5,-3.3],
 golf3:[-14.2,-10.8],
 golf3t:[-14.2,-10.8],
 zigulis:[-2.2,-6,-4.5,-5.9],
 twingo:[-0.7,-8.3,-1.2,-8.2],
};
const dB=x=>20*Math.log10(x);
/** What the whistle would be over the engine without this file, dB. `loud` and `power` as in Sound.tune, `spec` the tuned car. */
export function lead(kind,{open=false,cone=false,loud=1,power=1}={},spec=null){
 const own=specs[kind],base=LEAD[kind]?.[(open?1:0)+(cone&&own.sound.konuss?2:0)];if(base===undefined)return -Infinity;
 const parts=[open&&'straight',own.sound.turbina&&'turbina',cone&&'konuss'].filter(p=>p&&own.sound[p]),T=(parts.length?voiced(own,...parts):own).sound.turbo;
 const boost=spec?Math.min(1.15,Math.max(0,...spec.engine.boost.map(p=>p[1]))/T.full):1;
 if(!boost)return -Infinity;
 // The same numbers as in engine-core.js. The slow rotor of a jet does not follow the boost.
 return base+dB(T.jet?Math.min(T.jet.most/T.level,loud):loud)+(T.jet?0:1.5*dB(boost))+dB(.55+.45*power);
}
/** The most that is allowed for such a lead, dB. */
export const allowed=(over,cone)=>over>0?Math.min(SHARE*over,cone?MOST_CONE:MOST):over;
/** By how much the whistle is turned down, 1 = not at all. */
export function calm(kind,parts,spec){
 const over=lead(kind,parts,spec);
 return over>0?Math.round(100*10**((allowed(over,parts?.cone&&specs[kind].sound.konuss)-over)/20))/100:1;
}
