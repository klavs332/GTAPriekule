// The sticker tab of the paint shop: what is on the car, what there is to add, and the arrows, sliders and colours of the chosen one.
// It only changes the word of stickers.js. career-mode.js puts that on the car beside the panel at once and writes the bill.
import {MOST,PRICE,designOf,designs,fresh,groups,limits,pack,surfaceOf,surfaces,tidy,unpack} from './stickers.js';
import {drawDesign} from './sticker-paint.js';
import {colourWheel} from './colour-wheel.js';
import {keeper,row as colourRow} from './own-colours.js';
import {paints} from './paints.js';

const make=(tag,style,text)=>{const e=document.createElement(tag);if(style)e.className=style;if(text!==undefined)e.textContent=text;return e};
const button=(label,text,act,pressed)=>{const b=make('button','',text);b.setAttribute('aria-label',label);b.title=label;if(pressed!==undefined)b.setAttribute('aria-pressed',String(pressed));b.onclick=act;return b};
const press=(row,on)=>{for(const x of row.children)x.setAttribute('aria-pressed',String(x===on))};
/** A small picture of a sticker, lying straight. */
function thumb(s,w=116,h=68){
 const c=make('canvas'),g=c.getContext('2d'),d=designOf(s.id),tall=s.tall/100;c.width=w;c.height=h;c.setAttribute('aria-hidden','true');
 if(!g)return c;g.translate(w/2,h/2);if(s.flip)g.scale(-1,1);drawDesign(g,s,Math.min(w-10,(h-10)/tall*d.w/d.h));return c;
}
/** Whether two stickers can lie on each other: "both sides" shares them with the left and the right one. */
const meet=(s,o)=>s.on===o.on||s.on==='b'&&'lr'.includes(o.on)||o.on==='b'&&'lr'.includes(s.on);
const AXES={x:[1,0,0],y:[0,1,0],z:[0,0,1]};
const shades=[{color:'#0b0b0d',name:'Melns'},{color:'#ffffff',name:'Balts'},{color:'#e01b1b',name:'Koši sarkans'},{color:'#ff6a00',name:'Koši oranžs'},{color:'#ffd21a',name:'Koši dzeltens'},{color:'#21c63a',name:'Koši zaļš'},{color:'#19b7ff',name:'Debeszils'},{color:'#1f4bff',name:'Koši zils'},...paints.filter(p=>['violets','roza','zelts','sudrabs'].includes(p.id))];

/** `host`: {colours: his own ones, see own-colours.js, turn(way), screenWay(ways,x,y), end(name) the sign of a gamepad button}. */
export function stickerShop(host){
 let list=[],chosen=-1,group=groups[0][0],pane='vieta',tone='one',box=null,change=()=>{},place=surfaces[0],held=0;
 const put=(done=true)=>change(pack(list),done),look=()=>host.turn(surfaceOf(list[chosen]).way);
 const release=()=>{clearInterval(held);held=0};
 function pick(i){chosen=i;if(i>=0){place=surfaceOf(list[i]);look()}render()}
 function add(id){if(list.length>=MOST)return;list.push(fresh(id,place));chosen=list.length-1;pane='vieta';put();look();render()}
 /** One step to `x` right or `y` up as he sees the car now, in centimetres. */
 function move(x,y,step){
  const s=list[chosen];if(!s)return;
  const [a,b]=surfaceOf(s).axes,all=[[a,1,'a'],[a,-1,'a'],[b,1,'b'],[b,-1,'b']],ways=s.on==='t'?all:x?all.slice(0,2):all.slice(2);
  const [,sign,key]=ways[host.screenWay(ways.map(([n,k])=>AXES[n].map(v=>v*k)),x,y)];
  Object.assign(s,tidy({...s,[key]:s[key]+sign*step}));put();
 }
 function rimTabs(all,now,act){
  const row=make('div','padRow'),tabs=make('div','rimTabs');tabs.style.gridTemplateColumns=`repeat(${all.length},minmax(0,1fr))`;
  tabs.append(...all.map(([id,name])=>button('Uzlīmes: '+name,name,()=>act(id),id===now)));
  row.append(host.end('lt'),tabs,host.end('rt'));return row;
 }
 function shelf(){
  const grid=make('div','decals');
  for(const d of designs.filter(d=>d.group===group)){const b=button('Uzlīme: '+d.name,undefined,()=>add(d.id));b.append(thumb(fresh(d.id)),d.name);b.disabled=list.length>=MOST;grid.append(b)}
  return [rimTabs(groups,group,id=>{group=id;render()}),grid,make('p','note',list.length>=MOST?`Uz viena auto der ${MOST} uzlīmes. Lai liktu jaunu, kādu noņem.`:`Uzspied, un tā uzreiz ir uz auto. Uzlīme maksā ${PRICE} €, pārbīdīt, pārkrāsot un noņemt var par velti.`)];
 }
 function where(){
  const s=list[chosen],now=surfaceOf(s),spots=make('div','spots'),desk=make('div','decalDesk'),pad=make('div','arrowPad'),sliders=make('div');
  for(const f of surfaces)spots.append(button('Vieta: '+f.name,f.name,()=>{
   const same=f.id===s.on,first=fresh(s.id,f);place=f;
   Object.assign(s,tidy({...s,on:f.id,a:f.at[0],b:f.at[1],...(same?{}:{size:first.size,turn:first.turn})}));put();look();render();
  },f===now));
  for(const [name,sign,x,y,area] of [['augšup','↑',0,1,'u'],['pa kreisi','←',-1,0,'l'],['pa labi','→',1,0,'r'],['lejup','↓',0,-1,'d']]){
   // Held down it goes on by itself, faster after a while. The keyboard and a gamepad only click.
   const b=button('Pabīdīt '+name,sign,e=>{if(!e.detail)move(x,y,3)});b.style.gridArea=area;
   b.onpointerdown=e=>{if(e.button)return;release();move(x,y,1);let n=0;held=setInterval(()=>{if(!b.isConnected)return release();if(++n>4)move(x,y,n>24?4:2)},60)};
   b.onpointerup=b.onpointercancel=b.onpointerleave=release;b.oncontextmenu=e=>e.preventDefault();pad.append(b);
  }
  for(const [key,title,unit,step,[least,most]] of [['size','Izmērs',' cm',2,limits.size],['tall','Augstums',' %',5,limits.tall],['turn','Pagrieziens','°',5,[0,355]]]){
   const label=make('label','height'),value=make('b'),slider=make('input');Object.assign(slider,{type:'range',min:least,max:most,step,value:s[key]});slider.setAttribute('aria-label','Uzlīme: '+title);
   const tell=()=>{value.textContent=title+'  ·  '+s[key]+unit;slider.setAttribute('aria-valuetext',s[key]+unit)};
   slider.oninput=()=>{s[key]=Number(slider.value);tell();put(false)};slider.onchange=()=>put();label.append(value,slider);sliders.append(label);tell();
  }
  desk.append(pad,sliders);return [spots,desk];
 }
 function paintbox(){
  const s=list[chosen],tones=make('div','tones'),row=make('div','swatches');
  const dots=['one','two'].map((key,i)=>{const b=button(`${i+1}. krāsa`,undefined,()=>{tone=key;press(tones,b);show()},key===tone),dot=make('i');b.append(dot,`${i+1}. krāsa`);tones.append(b);return dot});
  const show=()=>{dots.forEach((d,i)=>d.style.background=[s.one,s.two][i]);mark();wheel.set(s[tone]);keep.set(s[tone])};
  const mark=()=>{for(const b of row.children)b.setAttribute('aria-pressed',String(b.dataset.color===s[tone]))};
  const wheel=colourWheel((color,done)=>{s[tone]=color;dots[tone==='one'?0:1].style.background=color;mark();keep.set(color);put(done)});
  const fill=()=>{row.replaceChildren(...colourRow(host.colours.list,shades).map(c=>{const b=button('Uzlīmes krāsa: '+c.name,undefined,()=>{s[tone]=c.color;show();put()},false);b.style.background=b.dataset.color=c.color;return b}));mark()};
  const keep=keeper(host.colours,fill);
  fill();show();return [tones,wheel.element,keep.element,row];
 }
 function tools(){
  const row=make('div','ways');
  row.append(button('Apgriezt uzlīmi','Apgriezt',()=>{list[chosen].flip=!list[chosen].flip;put()}),
   button('Kopēt uzlīmi','Kopēt',()=>{const s=list[chosen],key=s.on==='t'?'b':'a';list.push(tidy({...s,[key]:s[key]+12}));put();pick(list.length-1)}),
   button('Noņemt uzlīmi','Dzēst',()=>{list.splice(chosen,1);chosen=-1;put();render()}));
  row.children[1].disabled=list.length>=MOST;if(list.length<2)return [row];
  // The later one in the list is drawn over the earlier ones. A step goes past the next one on the same side of the car.
  const order=make('div','ways order'),past=step=>{for(let i=chosen+step;list[i];i+=step)if(meet(list[i],list[chosen]))return i;return -1};
  for(const [label,text,step] of [['Uzlīmi virs citas','Virs citas ↑',1],['Uzlīmi zem citas','Zem citas ↓',-1]]){
   const to=past(step),b=button(label,text,()=>{list.splice(to,0,...list.splice(chosen,1));chosen=to;put();render()});b.disabled=to<0;order.append(b);
  }
  return [row,order];
 }
 function render(){
  release();const mine=make('div','mine');
  if(list.length){
   mine.append(button('Jauna uzlīme','+',()=>pick(-1),chosen<0));
   list.forEach((s,i)=>{const b=button(`${i+1}. uzlīme: ${designOf(s.id).name}`,undefined,()=>pick(i),i===chosen);b.append(thumb(s,76,48));mine.append(b)});
  }
  box.replaceChildren(...list.length?[mine]:[],...chosen<0?shelf():[rimTabs([['vieta','Vieta'],['krasa','Krāsa']],pane,id=>{pane=id;render()}),...pane==='krasa'?paintbox():where(),...tools()]);
 }
 return {
  /** Fills `into` with the desk for the stickers `word`. `changed(word, done)`: done is false while a slider or the wheel is still held. */
  show(into,word,changed){box=make('div','stickerShop');into.append(box);change=changed;list=unpack(word);if(chosen>=list.length)chosen=-1;render()},
  /** The arrow keys move the chosen sticker. True if the key was used. */
  key(e){
   if(chosen<0||pane!=='vieta'||!box?.isConnected)return false;
   if(e.code==='Delete'){box.querySelector('[aria-label="Noņemt uzlīmi"]').click();return true}
   const way={ArrowUp:[0,1],ArrowDown:[0,-1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.code];if(!way)return false;
   move(...way,e.shiftKey?10:e.repeat?3:1);return true;
  },
  /** Nothing is chosen any more, as when he comes in anew. */
  forget(){chosen=-1;place=surfaces[0];release()}
 };
}
