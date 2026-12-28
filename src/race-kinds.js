// The signs of the races: every kind has a shape, a colour and a picture of its own. The same drawing stands on the map,
// in the career menu and as paint on the road. Units: 108 across, the middle at 0,0, up is the way the race goes.
const dot=(x,y,r)=>`M${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0z`;
const block=(x,y,w,h)=>`M${x} ${y}h${w}v${h}h${-w}z`;
const carTop='M-10-13q0-8 10-8t10 8v26q0 6-6 6h-8q-6 0-6-6zM-7-8h14l-2 7H-5zM-5.5 9h11l1.5 5H-7z';
const wreath=()=>{let p='';for(let i=0;i<96;i++){const a=i/96*Math.PI*2,r=43+4.5*Math.cos(a*9);p+=(i?'L':'M')+(Math.sin(a)*r).toFixed(1)+' '+(-Math.cos(a)*r).toFixed(1)}return p+'Z'};
/** `glyph`: [path, {w: width of a line instead of a filled shape, at: [x,y,scale,degrees], cut: drawn in the colour of the ground}]. */
export const kinds={
 // From a place to the flag, once. The flag stands where the way ends.
 sprints:{name:'Sprints',line:'#e9a06c',fill:'#8a4a1c',shape:'M0-46 40-23V23L0 46-40 23V-23Z',glyph:[
  [dot(-17,24,6.5),{at:[-2.5,2,.88,0]}],['M-17 24C-17 4 3 22 3 2',{w:5.5,at:[-2.5,2,.88,0]}],[block(1,-30,4,33)+block(5,-29,7,6)+block(19,-29,7,6)+block(12,-23,7,6)+block(5,-17,7,6)+block(19,-17,7,6),{at:[-2.5,2,.88,0]}],['M5-29h21v18h-21z',{w:2.2,at:[-2.5,2,.88,0]}]]},
 // Round and round: the way comes back to its flag.
 aplis:{name:'Apļi',line:'#a9aef8',fill:'#34368f',shape:'M0-46A46 46 0 1 1 0 46A46 46 0 1 1 0-46Z',glyph:[
  ['M15-23A27.5 27.5 0 1 1-17-21.5',{w:5.5}],['M-8.4-28.3-12.7-12.9-24.5-27.7Z'],[block(-10,-12,3.6,27)+block(-6.4,-11,6,5.4)+block(5.6,-11,6,5.4)+block(-.4,-5.6,6,5.4)+block(-6.4,-.2,6,5.4)+block(5.6,-.2,6,5.4)],['M-6.4-11h18v16.2h-18z',{w:2}]]},
 drags:{name:'Drags',line:'#e58a90',fill:'#83262f',shape:'M0-46 38-20V42H-38V-20Z',glyph:[
  [block(-2.5,-25,5,60)+[-12,5,22].map(y=>dot(-15,y,7.6)+dot(15,y,7.6)).join('')]]},
 drifts:{name:'Drifts',line:'#c79add',fill:'#68307c',shape:'M-20-38H46L20 38H-46Z',glyph:[
  ['M-29 28C-16 27-9 20-6 9M-17 31C-3 29 5 20 8 9',{w:5}],[carTop,{at:[5,-10,1,52]}]]},
 radars:{name:'Radari',line:'#86b4e6',fill:'#1f4f86',shape:'M0-48 48 0 0 48-48 0Z',glyph:[
  ['M-25-15h27q4 0 4 4V7q0 4-4 4h-9v17h-9V11h-9q-4 0-4-4v-18q0-4 4-4z'+dot(-10.5,-2,8)+dot(-10.5,-2,3.6)],['M13-10q6 8 0 16M21-15q10 13 0 26',{w:4.5}]]},
 ligo:{name:'Līgo',line:'#86c79a',fill:'#1f6238',shape:wreath(),glyph:[
  ...[[0,-20,9],[-10,-10,8],[10,-10,8],[-13,4,8],[13,4,8],[-7,15,7],[7,15,7]].map(d=>[dot(...d),{at:[0,0,1,28]}]),
  [block(-10,-14,20,30),{at:[0,0,1,28]}],[block(-2,18,4,15),{at:[0,0,1,28]}],['M0 20V-19M0-4l-10-6M0-4l10-6M0 9l-11-5M0 9l11-5',{w:2.8,cut:true,at:[0,0,1,28]}]]},
 // Two cars go on, the last one is out.
 izkrisana:{name:'Izkrišana',line:'#d8c479',fill:'#6b5a1c',shape:'M-38-42H38V20L0 46-38 20Z',glyph:[
  [carTop,{at:[-15,-15,.86,0]}],[carTop,{at:[15,-15,.86,0]}],['M-10 12 10 32M10 12-10 32',{w:6.5}]]},
 // One in front, one behind him, and the gap between them.
 lideris:{name:'Duelis',line:'#6fcfcb',fill:'#0f5a60',shape:'M0-48 38-20V44L0 32-38 44V-20Z',glyph:[
  [carTop,{at:[0,-20,.8,0]}],[carTop,{at:[0,17,.8,0]}],['M-22-20V17M22-20V17M-27-20h10M-27 17h10M17-20h10M17 17h10',{w:3.4}]]},
 // Somebody beside his car, in a balloon: he may be spoken to and challenged.
 ielas:{name:'Ielas drags',line:'#b4e34f',fill:'#40600f',shape:'M-32-44H32Q46-44 46-30V10Q46 24 32 24H12L-6 46V24H-32Q-46 24-46 10V-30Q-46-44-32-44Z',glyph:[
  [dot(-17,-25,7.5)+'M-30 13v-14q0-12 13-12t13 12v14z'],[carTop,{at:[19,-10,1.15,0]}]]},
 // Three abreast before one line: real people, who all start at once.
 kopa:{name:'Kopīgās',line:'#f0b7d2',fill:'#7d2c56',shape:'M-24-42H24L48 0 24 42H-24L-48 0Z',glyph:[
  [block(-32,-27,8,6)+block(-16,-27,8,6)+block(0,-27,8,6)+block(16,-27,8,6)+block(-24,-21,8,6)+block(-8,-21,8,6)+block(8,-21,8,6)+block(24,-21,8,6)],
  [carTop,{at:[-22,10,.8,0]}],[carTop,{at:[0,10,.8,0]}],[carTop,{at:[22,10,.8,0]}]]},
 // The joker of the pack: his cap with three bells, over a chequered collar. One of the laps goes the long way round.
 gonka:{name:'Līgo gonka',line:'#aeb0f5',fill:'#3a3a96',shape:'M-28-47H28Q38-47 38-37V37Q38 47 28 47H-28Q-38 47-38 37V-37Q-38-47-28-47Z',glyph:[
  ['M-17 13C-15 1-18-7-27-1C-28-19-12-22-7-9C-7-17-5-23 0-28C5-23 7-17 7-9C12-22 28-19 27-1C18-7 15 1 17 13Z'+dot(-26,6,5)+dot(26,6,5)+dot(0,-34.5,5)],
  [block(-20,17,8,7)+block(-4,17,8,7)+block(12,17,8,7)+block(-12,24,8,7)+block(4,24,8,7)]]},
 // No race but work: a van with its load, on a sign with cut corners like a crate.
 piegades:{name:'Piegādes',line:'#ffd84a',fill:'#7a5a00',shape:'M-28-44H28L44-28V28L28 44H-28L-44 28V-28Z',glyph:[
  [block(-31,-19,35,30)],['M-31-9H4M-13.500-19V-9',{w:2.6,cut:true}],['M7-10H18Q21-10 22.500-7L27 1L32 3V11H7ZM11-6V2H22.500L19-6Z'],[dot(-19,14,7)+dot(20,14,7)],[dot(-19,14,2.6)+dot(20,14,2.6),{cut:true}]]}
};
export const SHUT={line:'#98989c',fill:'#404145'},CHOSEN='#fff1e8';
/** Which sign a race has: 'sprints', 'aplis', 'drags', 'drifts', 'radars', 'ligo', 'izkrisana', 'lideris', 'ielas', 'kopa', 'gonka' or 'piegades'. */
export const kindOf=e=>e.id==='ligo'?'ligo':e.type in kinds?e.type:'sprints';
/** The badges in the corners: [x, y, path, colour, width of the line or 0 for a filled one]. */
const badges={night:[30,-30,'M7 4A9 9 0 1 1-3-9 7.5 7.5 0 0 0 7 4z','#d9c78c',0],won:[30,30,'M-7 0l5 5L7-6','#9fd6ae',4.5],shut:[30,30,'M-6-1h12v9H-6zM-4-1v-3a4 4 0 0 1 8 0v3','#b4b4b8',3]};
/** How strong the ground, the line and the picture are: like tinted glass, and solid when chosen. */
const look=(kind,{shut=false,chosen=false}={})=>{
 const k=kinds[kind],a=shut?.6:1,[f,l,g]=chosen?[.88,1,1]:[.58,.75,.9];
 return {line:chosen?CHOSEN:shut?SHUT.line:k.line,fill:shut?SHUT.fill:k.fill,ground:f*a+.12,edge:l*a,picture:g*a};
};
const marksOf=o=>[o.night&&badges.night,o.won&&!o.shut&&badges.won,o.shut&&badges.shut].filter(Boolean);
/** The sign as SVG, for menus. `o`: {shut, chosen, night, won}. */
export function signSVG(kind,o={}){
 const c=look(kind,o),k=kinds[kind];
 return `<svg class="sign" viewBox="-54 -54 108 108" aria-hidden="true"><path d="${k.shape}" fill="${c.fill}" fill-opacity="${c.ground.toFixed(2)}" stroke="${c.line}" stroke-opacity="${c.edge.toFixed(2)}" stroke-width="4.5" stroke-linejoin="round"/><g opacity="${c.picture.toFixed(2)}">`+
  k.glyph.map(([d,{w=0,at,cut}={}])=>{const ink=cut?c.fill:c.line;return `<path d="${d}"${at?` transform="translate(${at[0]} ${at[1]}) scale(${at[2]}) rotate(${at[3]})"`:''} fill-rule="evenodd" ${w?`fill="none" stroke="${ink}" stroke-width="${w}" stroke-linecap="round"`:`fill="${ink}" stroke="none"`}/>`}).join('')+'</g>'+
  marksOf(o).map(([x,y,d,ink,w])=>`<g transform="translate(${x} ${y})"><circle r="15" fill="#1b1c20" fill-opacity=".9" stroke="${c.line}" stroke-opacity=".7" stroke-width="2.5"/><path d="${d}" ${w?`fill="none" stroke="${ink}" stroke-width="${w}"`:`fill="${ink}" stroke="none"`}/></g>`).join('')+'</svg>';
}
const paths=new Map(),pathOf=d=>{if(!paths.has(d))paths.set(d,new Path2D(d));return paths.get(d)};
/** Only the picture of a kind, at the units above. */
export function drawGlyph(c,kind,ink,cut){
 for(const [d,{w=0,at,cut:hole}={}] of kinds[kind].glyph){
  c.save();if(at){c.translate(at[0],at[1]);c.scale(at[2],at[2]);c.rotate(at[3]*Math.PI/180)}
  c.fillStyle=c.strokeStyle=hole?cut:ink;
  if(w){c.lineWidth=w;c.lineCap='round';c.stroke(pathOf(d))}else c.fill(pathOf(d),'evenodd');
  c.restore();
 }
}
export const drawShape=(c,kind,ink,width)=>{c.strokeStyle=ink;c.lineWidth=width;c.lineJoin='round';c.stroke(pathOf(kinds[kind].shape))};
/** The sign on a canvas, `r` is half its width, `turn` the way that is up. */
export function drawSign(c,x,z,r,kind,o={},turn=0){
 const k=look(kind,o);
 c.save();c.translate(x,z);c.rotate(turn);c.scale(r/54,r/54);
 c.globalAlpha=k.ground;c.fillStyle=k.fill;c.fill(pathOf(kinds[kind].shape));
 c.globalAlpha=k.edge;drawShape(c,kind,k.line,4.5);
 c.globalAlpha=k.picture;drawGlyph(c,kind,k.line,k.fill);
 for(const [u,v,d,ink,w] of marksOf(o)){
  c.save();c.translate(u,v);c.beginPath();c.arc(0,0,15,0,7);c.globalAlpha=.9;c.fillStyle='#1b1c20';c.fill();c.globalAlpha=.7;c.strokeStyle=k.line;c.lineWidth=2.5;c.stroke();
  c.globalAlpha=1;c.fillStyle=c.strokeStyle=ink;if(w){c.lineWidth=w;c.stroke(pathOf(d))}else c.fill(pathOf(d));c.restore();
 }
 c.restore();
}
