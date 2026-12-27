// The mixer: a slider for every kind of sound, the style of the music and the next song.
// The same rows are under the loudspeaker on the road and in the settings, and they move together.
import {previewButtons} from './engine-preview.js';
import {styles} from './music.js';
export const channels=[['motors','Motors'],['cels','Riepas un ceļš'],['efekti','Efekti'],['policija','Policija un radari'],['balsis','Balsis']];

/** What was saved, made safe: whole per cent from 0 to 150, 100 where nothing is known. */
export function levels(text){
 let saved;try{saved=JSON.parse(text)}catch{}
 return Object.fromEntries(channels.map(([id])=>{const v=saved?.[id];return [id,Number.isFinite(v)?Math.min(150,Math.max(0,Math.round(v))):100]}));
}

/** `quiet` says whether a panel keeps the car silent: then a note tells how loud it is now. */
export function mixer({sound,music,read,save,quiet}){
 const $=id=>document.getElementById(id),mix=levels(read('skanas')),rows={},tracks=[],chips=[];
 const make=(tag,props,...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e};
 function row(box,id,name,max){
  const key='mix-'+box.id+'-'+id,out=make('output',{}),input=make('input',{type:'range',id:key,min:0,max,step:5});
  out.htmlFor=key;input.dataset.mix=id;
  // On the road the label comes first, then the slider; in the settings the slider has a line of its own.
  box.append(make('label',{htmlFor:key,textContent:name}),...box.id==='volumeBox'?[input,out]:[out,input]);
  tie(id,input,out);
 }
 function tie(id,input,out){
  (rows[id]||=[]).push([input,out]);
  input.oninput=()=>set(id,input.valueAsNumber);
  input.onchange=()=>{
   if(id==='muzika')return save('muzika',input.value);
   save('skanas',JSON.stringify(mix));if(quiet()&&['efekti','policija','balsis'].includes(id))sound.sample(id);
  };
 }
 function set(id,value){
  if(id==='muzika')music.setLevel(value/100);else{mix[id]=value;sound.setChannel(id,value/100)}
  for(const [input,out] of rows[id]){input.value=value;out.value=value+'%'}
 }
 function style(id){music.setStyle(id);for(const c of chips)c.setAttribute('aria-pressed',String(c.dataset.style===music.style))}
 function songs(box){
  const track=make('span',{}),next=make('button',{type:'button',className:'next',textContent:'Nākamā dziesma',onclick:()=>music.skip()});
  const pick=styles.map(([id,name])=>{const b=make('button',{type:'button',textContent:name,onclick:()=>{style(id);save('stils',id)}});b.dataset.style=id;chips.push(b);return b});
  tracks.push(track);box.append(make('div',{className:'songs'},...pick,track,next));
 }
 const quick=$('volumeBox'),all=$('mixAll');
 row(quick,'muzika','Mūzika',100);tie('muzika',$('musicVolume'),$('musicVolumeValue'));
 for(const box of [quick,all]){for(const [id,name] of channels)row(box,id,name,150);songs(box)}
 for(const e of quick.querySelectorAll('input,button'))e.tabIndex=-1;
 const level=Number(read('muzika')??60);set('muzika',level>=0&&level<=100?level:60);
 for(const [id] of channels)set(id,mix[id]);
 music.onsong=name=>{for(const t of tracks)t.textContent=name?'Skan: '+name:''};
 style(read('stils'));
 previewButtons($('enginePreview'),sound);
}
