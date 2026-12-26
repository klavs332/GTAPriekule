// Each spoke runs from the hub to the barrel. Widths and offset are fractions of the rim radius.
export const styles=[
 {id:'siets',name:'Siets',color:'#e4ae59',count:16,split:.245,root:.056,tip:.033,lip:.17,depth:.19,bolts:28},
 {id:'stars',name:'Stars',color:'#b37a4d',count:6,root:.205,tip:.155,lip:.09,depth:.13},
 {id:'duets',name:'Duets',color:'#d7dce5',count:6,split:.125,root:.084,tip:.059,lip:.08,depth:.07},
 {id:'muskulis',name:'Muskulis',color:'#868991',count:5,root:.27,tip:.21,lip:.18,depth:.21},
 {id:'daksa',name:'Dakša',color:'#656d7b',count:5,split:.34,fork:true,root:.154,tip:.082,lip:.09,depth:.12},
 {id:'turbina',name:'Turbīna',color:'#efeee5',count:11,sweep:.29,root:.108,tip:.22,lip:.12,depth:.1,bolts:22}
];
export const styleOf=id=>styles.find(s=>s.id===id);
export function spokes(s,draw){
 for(let i=0;i<s.count;i++){
  const a=i*2*Math.PI/s.count,end=1-s.lip+.025;
  if(s.fork)draw(a,.15,0,.51,0,s.root,.09);
  for(const sign of s.split?[-1,1]:[1]){
   const offset=sign*(s.split||0);
   draw(a,s.fork?.46:.16,s.fork?0:offset*(s.id==='siets'?-.32:.42),end,offset+(s.sweep||0),s.fork?.075:s.root,s.tip);
  }
 }
}

// Same spoke pattern as the 3D model, seen straight on in the shop.
export function rimIcon(s){
 let paths='';
 if(s.id)spokes(s,(a,x,y,u,v,w,h)=>{
  paths+='<path transform="rotate('+a*180/Math.PI+')" d="M'+x+' '+(y-w/2)+' L'+u+' '+(v-h/2)+' V'+(v+h/2)+' L'+x+' '+(y+w/2)+' Z"/>';
 });
 else for(let i=0;i<5;i++)paths+='<path transform="rotate('+i*72+')" d="M.12 -.1L.9 -.2V.2L.12 .1Z"/>';
 return '<svg viewBox="-1.1 -1.1 2.2 2.2" aria-hidden="true" style="fill:'+(s.color||'#bbb')+'"><circle r="1" fill="#dbe1ec"/><circle r="'+(1-(s.lip||.08))+'" fill="#17181d"/>'+paths+'<circle r=".24"/><circle r=".1" fill="#15171b"/></svg>';
}

// A wheel finish is independent of the body paint and the machined outer lip.
export const OFFSET=4; // centimetres either way from the factory track, on each side
export const validOffset=n=>Number.isInteger(n)&&Math.abs(n)<=OFFSET;
export const finishes=[
 ['sudrabs','Sudrabs','#cbd4e2'],['grafits','Grafīts','#535965'],['melns','Melns','#25272c'],
 ['balts','Balts','#f6f7fa'],['zelts','Zelts','#edb545'],['bronza','Bronza','#b17141'],
 ['vars','Varš','#d96a3d'],['sarkans','Sarkans','#c72836'],['zils','Zils','#2856bd'],
 ['violets','Violets','#9951d1'],['tirkizs','Tirkīzs','#19b9ac']
].map(([id,name,color])=>({id,name,color}));
export const finishOf=id=>finishes.find(f=>f.id===id);
