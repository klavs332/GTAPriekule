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
export const paintOf=id=>paints.find(p=>p.id===id);
