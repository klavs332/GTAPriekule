// The colours of the paint shop, plain data. A save and the network carry only the id.
// The first four are the factory colours of the E46, which links to the game may name.
export const paints=[
 {id:'zils',color:'#253969',name:'Topāza zils'},
 {id:'sudrabs',color:'#858b97',name:'Titāna sudrabs'},
 {id:'sarkans',color:'#781e23',name:'Rubīnsarkans'},
 {id:'melns',color:'#1e232b',name:'Grafīta melns'},
 {id:'balts',color:'#d6d9d8',name:'Piena balts'},
 {id:'dzeltens',color:'#d39a08',name:'Taksometra dzeltens'},
 {id:'oranzs',color:'#c4440c',name:'Burkānu oranžs'},
 {id:'laims',color:'#6da31c',name:'Laima zaļš'},
 {id:'zals',color:'#1d4a2d',name:'Meža zaļš'},
 {id:'tirkizs',color:'#127f86',name:'Tirkīza zils'},
 {id:'violets',color:'#4b2573',name:'Tumši violets'},
 {id:'roza',color:'#c23a79',name:'Rozā'},
 {id:'bruns',color:'#4a2d1d',name:'Kūdras brūns'},
 {id:'zelts',color:'#8f733c',name:'Vecā zelta'}
];
// The can swaps four colours between panels. Only its id travels in saves and rooms.
const tones=['#dc202b','#1453bd','#ffca0a','#00a264'];
export const harlequins=['raibsa','raibsb','raibsc','raibsd'].map((id,i)=>({
 id,name:'Arlekīns '+(i+1),color:tones[i],livery:id,tones:tones.slice(i).concat(tones.slice(0,i))
}));
/**
 * A colour mixed on the wheel. Its id is `rgb` and six letters, a to p for the hexadecimal digits: the server lets
 * only short words of small letters through, see cleanId in server.mjs.
 */
const digits='0123456789abcdef',letters='abcdefghijklmnop';
export const mixedId=color=>'rgb'+[...color.slice(1).toLowerCase()].map(c=>letters[digits.indexOf(c)]).join('');
function mixed(id){
 if(typeof id!=='string'||!/^rgb[a-p]{6}$/.test(id))return;
 const color='#'+[...id.slice(3)].map(c=>digits[letters.indexOf(c)]).join('');
 return {id,color,name:'Savs tonis '+color.toUpperCase(),mixed:true};
}
export const paintOf=id=>paints.find(p=>p.id===id)||harlequins.find(p=>p.id===id)||mixed(id);
/** Tubes of light under the car. The same ids go into a save and over the network. */
export const neons=[
 {id:'sarkans',color:'#ff1a1a',name:'sarkans'},
 {id:'oranzs',color:'#ff6a00',name:'oranžs'},
 {id:'dzeltens',color:'#ffd000',name:'dzeltens'},
 {id:'zals',color:'#19ff3c',name:'zaļš'},
 {id:'ciana',color:'#00e5ff',name:'ciāna'},
 {id:'zils',color:'#1f4bff',name:'zils'},
 {id:'violets',color:'#9a2bff',name:'violets'},
 {id:'roza',color:'#ff2fa8',name:'rozā'},
 {id:'balts',color:'#eaf2ff',name:'balts'}
];
export const neonOf=id=>neons.find(n=>n.id===id);
