import {team} from './profiles.js';
import {wardrobe} from './wardrobe.js';
import {eyeTones,hairCuts,keepStyle,original,readStyle,shapes,skinTones} from './appearance.js';

const $=id=>document.getElementById(id);
const hex=n=>'#'+n.toString(16).padStart(6,'0');
const hairTones=[
 ['Melni',0x241e1b],['Tumšbrūni',0x49332a],['Brūni',0x665344],
 ['Kastaņbrūni',0x925538],['Tumši blondi',0x907760],['Blondi',0xcaab7b]
];

function options(select,names){
 select.replaceChildren(...names.map((name,i)=>new Option(name,i)));
 return select;
}

// Only #komanda&pielagot opens these controls. Store the choices only,
// never meshes, pictures or career data.
export function editor(on,choose,refresh,frame){
 const box=$('teamEditor'),edit=$('teamEdit'),person=$('teamPerson'),saved=$('teamSaved');
 const tabs=[...$('teamTabs').children],fields=$('teamFields'),updates=[];
 const styles=team.map((_,i)=>readStyle(i)),names=team.map(p=>p.name);
 let index=0,tab=0;
 options(person,names);
 on(person,'change',()=>choose(person.selectedIndex));
 function show(i){
  index=i;person.selectedIndex=i;
  for(const sync of updates)sync(styles[i]);
 }
 function change(patch){
  const next=patch?{...styles[index],...patch}:original(index);
  styles[index]=next;
  const kept=keepStyle(index,patch?next:null);
  saved.textContent=kept?(patch?'Saglabāts šajā pārlūkā':'Atjaunots sākotnējais izskats'):'Izmaiņas tikai šim skatam';
  show(index);refresh(next);
 }
 function select(field,values){
  const el=options(document.createElement('select'),values);
  updates.push(style=>el.selectedIndex=style[field]);
  on(el,'change',()=>{
   const value=el.selectedIndex,patch={[field]:value};
   if(field==='top')patch.topColor=wardrobe[value].topColor;
   if(field==='pants')patch.pantsColor=wardrobe[value].pantsColor;
   change(patch);
  });
  return el;
 }
 function dye(field,label){
  const el=document.createElement('input');el.type='color';el.title=label;el.setAttribute('aria-label',label);
  updates.push(style=>el.value=hex(style[field]));
  on(el,'input',()=>change({[field]:parseInt(el.value.slice(1),16)}));
  return el;
 }
 function palette(field,tones){
  const group=document.createElement('div');group.className='teamPalette';group.setAttribute('role','group');
  tones.forEach(([label,rgb],i)=>{
   const b=document.createElement('button'),value=field==='hairColor'?rgb:i;
   b.style.setProperty('--swatch',hex(rgb));b.title=label;b.setAttribute('aria-label',label);
   updates.push(style=>b.setAttribute('aria-pressed',style[field]===value));
   on(b,'click',()=>change({[field]:value}));group.append(b);
  });
  return group;
 }
 function row(label,control,color){
  const el=document.createElement('div'),title=document.createElement('span');
  title.textContent=label;if(!control.hasAttribute('aria-label'))control.setAttribute('aria-label',label);
  el.append(title,control);if(color)el.append(color);
  return el;
 }
 const groups=[
  [row('Vaibsti',select('face',names)),row('Aprises',select('form',shapes)),row('Ādas tonis',palette('skin',skinTones))],
  [row('Frizūra',select('hair',hairCuts)),row('Matu krāsa',palette('hairColor',hairTones),dye('hairColor','Cits matu tonis')),
   row('Acis',palette('eyes',eyeTones))],
  [row('Augšdaļa',select('top',wardrobe.map(p=>p.name)),dye('topColor','Augšdaļas krāsa')),
   row('Bikses',select('pants',wardrobe.map(p=>p.pantsName)),dye('pantsColor','Bikšu krāsa')),
   row('Apavi',dye('shoeColor','Apavu krāsa'))]
 ];
 function section(i){
  tab=i;tabs.forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
  fields.replaceChildren(...groups[i]);box.scrollTop=0;
  frame(i!==2);
 }
 function toggle(open){
  box.hidden=!open;$('teamWho').hidden=open;
  edit.setAttribute('aria-expanded',open);
  edit.textContent=open?'Gatavs':'Pielāgot';
  if(open)section(tab);else frame();
 }
 function pick(i){
  show(i);saved.textContent='Izmaiņas saglabājas šajā pārlūkā';
  return styles[i];
 }
 tabs.forEach((b,i)=>on(b,'click',()=>section(i)));
 on(edit,'click',()=>toggle(box.hidden));
 on($('teamReset'),'click',()=>change(null));
 toggle(true);
 return {pick,close(){toggle(false);fields.replaceChildren();person.replaceChildren()}};
}
