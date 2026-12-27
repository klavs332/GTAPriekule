import {selected,collection} from './rim-collection.js';
// Each spoke runs from the hub to the barrel. Widths and offset are fractions of the rim radius.
export const styles=[
 {id:'siets',name:'Siets',color:'#e4ae59',count:16,split:.245,root:.056,tip:.033,lip:.17,depth:.19,bolts:28},
 {id:'stars',name:'Stars',color:'#b37a4d',count:6,root:.205,tip:.155,lip:.09,depth:.13},
 {id:'duets',name:'Duets',color:'#d7dce5',count:7,split:.11,root:.083,tip:.05,lip:.08,depth:.07},
 {id:'muskulis',name:'Muskulis',color:'#868991',count:5,root:.285,tip:.265,lip:.18,depth:.21},
 {id:'daksa',name:'Dakša',color:'#656d7b',count:5,split:.34,fork:true,root:.154,tip:.082,lip:.09,depth:.12},
 {id:'turbina',name:'Turbīna',color:'#efeee5',count:9,sweep:.34,root:.136,tip:.29,lip:.12,depth:.1,bolts:22},
 ...selected,...collection
];
export const styleOf=id=>styles.find(s=>s.id===id);
export function spokes(s,draw){
 for(let i=0;i<s.count;i++){
  const a=i*2*Math.PI/s.count,end=1-s.lip+.025;
  if(s.slots){
   draw(a,.16,0,.78,0,s.root,s.tip);
   for(const sign of [-1,1])draw(a,.735,0,end,.085*sign,.056,.055);
   continue;
  }
  if(s.branch){
   const tilt=s.tilt||0;
   draw(a,.165,0,s.branch+.018,tilt*.3,s.root,s.root*.71);
   for(const sign of [-1,1]){
    const z=tilt+sign*s.spread;
    draw(a,s.branch-.022,tilt*.3,end,z,s.root*.51,s.tip);
    if(s.diamond)draw(a,.545,z*.32,end,z*.24,.046,.039);
   }
   continue;
  }
  if(s.id==='muskulis'){
   // An open window between two rails, closed at the hub and the rim.
   draw(a,.16,0,.36,0,.245,.224);
   for(const sign of [-1,1])draw(a,.32,sign*.055,.72,sign*.115,.117,.127);
   draw(a,.695,0,end,0,.35,.41);
   continue;
  }
  if(s.fork)draw(a,.15,0,.51,0,s.root,.09);
  for(const sign of s.split?[-1,1]:[1]){
   const offset=sign*(s.split||0);
   if(s.id==='duets'){
    draw(a,.16,sign*.042,end,offset+.09,sign<0?.117:.056,sign<0?.112:.042);
    continue;
   }
   draw(a,s.fork?.46:.16,s.fork?0:offset*(s.id==='siets'||s.id==='lace'?-.32:.42),end,offset+(s.sweep||0),s.fork?.075:s.root,s.tip);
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
 if(s.band)paths+='<path fill-rule="evenodd" d="'+s.band.map(r=>'M'+r+' 0a'+r+' '+r+' 0 1 0 '+(-2*r)+' 0a'+r+' '+r+' 0 1 0 '+(2*r)+' 0').join('')+'"/>';
 if(s.cover)paths+='<circle r="'+s.cover+'"/>';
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
