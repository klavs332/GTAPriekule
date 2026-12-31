// Stickers from the paint shop: the drawings, and how a car's stickers are written down. Data only, no three.js: the saves, the network,
// the shop and sticker-paint.js all read it. The drawings are paths made here, so they weigh next to nothing.
//
// A car's stickers are one word, 25 signs for each and the lowest first. It goes into the save and over the network as it is:
//   two letters of the design, the surface (a capital when flipped), two signs each of base 36 for the place along, the place across, the
//   width in centimetres, the degrees and the height in per cent, then both colours. The server checks the same shape, see cleanLook.
export const MOST=12;
export const PRICE=100; // euros for a new one; moving, painting and taking off are free
const ONE=25,shape=/^[a-z]{2}[blrtfeBLRTFE][0-9a-z]{10}[0-9a-f]{12}$/;

/**
 * Where a sticker can be. `along` and `across` are the axes its place is counted on: x to the right of the car, y up, z towards the tail.
 * `area` is the surface it is drawn on, `at` where a new one begins, `way` how the camera shows it, see turnTo() in world.js.
 */
export const surfaces=[
 {id:'b',name:'Abi sāni',way:1,axes:['z','y'],at:[0,62]},
 {id:'l',name:'Kreisais sāns',way:3,axes:['z','y'],at:[0,62]},
 {id:'r',name:'Labais sāns',way:4,axes:['z','y'],at:[0,62]},
 {id:'t',name:'Motora pārsegs',way:5,axes:['x','z'],at:[0,-140],from:-256,to:-70},
 {id:'t',name:'Jumts',way:6,axes:['x','z'],at:[0,35],from:-70,to:120},
 {id:'t',name:'Bagāžnieks',way:7,axes:['x','z'],at:[0,185],from:120,to:257},
 {id:'f',name:'Priekša',way:0,axes:['x','y'],at:[0,50]},
 {id:'e',name:'Aizmugure',way:2,axes:['x','y'],at:[0,75]}
];
/** The surface a sticker lies on. The bonnet, the roof and the boot are one drawing, seen from above. */
export const surfaceOf=s=>surfaces.find(f=>f.id===s.on&&(f.from===undefined||s.b>=f.from&&s.b<f.to))||surfaces[0];
export const limits={a:[-250,250],b:[-250,250],size:[8,480],turn:[0,359],tall:[25,300]};
const clamp=(n,[least,most])=>Math.min(most,Math.max(least,Math.round(n)));
export const tidy=s=>({...s,a:clamp(s.a,s.on==='b'||s.on==='l'||s.on==='r'?limits.a:[-100,100]),b:clamp(s.b,s.on==='t'?limits.b:[10,170]),size:clamp(s.size,limits.size),turn:((Math.round(s.turn)%360)+360)%360,tall:clamp(s.tall,limits.tall)});

const two=n=>n.toString(36).padStart(2,'0');
const write=s=>s.id+(s.flip?s.on.toUpperCase():s.on)+two(s.a+300)+two(s.b+300)+two(s.size)+two(s.turn)+two(s.tall)+s.one.slice(1)+s.two.slice(1);
export const pack=list=>list.slice(0,MOST).map(s=>write(tidy(s))).join('');
/** The stickers in such a word. What is broken or not known here is left out. */
export function unpack(word){
 const list=[];if(typeof word!=='string')return list;
 for(let i=0;i+ONE<=word.length&&list.length<MOST;i+=ONE){
  const w=word.slice(i,i+ONE);if(!shape.test(w)||!designOf(w.slice(0,2)))continue;
  const n=k=>parseInt(w.slice(k,k+2),36),on=w[2].toLowerCase();
  list.push(tidy({id:w.slice(0,2),on,flip:w[2]!==on,a:n(3)-300,b:n(5)-300,size:n(7),turn:n(9),tall:n(11),one:'#'+w.slice(13,19),two:'#'+w.slice(19)}));
 }
 return list;
}
export const cleanStickers=word=>pack(unpack(word));
/** Euros for going from one word to another: only what there are more of than before. */
export function stickerPrice(from,to){
 const had=new Map();for(const s of unpack(from))had.set(s.id,(had.get(s.id)||0)+1);
 let n=0;for(const {id} of unpack(to)){const left=had.get(id)||0;if(left)had.set(id,left-1);else n++}
 return n*PRICE;
}

// The drawings. Each has its own small grid, `w` wide and `h` high, the nose of the car to the left and y down. A layer is a path `d` in a
// tone: `one` and `two` are the colours he picks, `run` goes from the second at the front to the first at the tail, `mix` lies between them, `dim` is a darker second one and `dark` always black.
// `text` stays readable on both sides, `along` is laid lengthwise on the bonnet and the roof.
const f=n=>Math.round(n*10)/10;
const poly=p=>'M'+p.map(([x,y])=>f(x)+' '+f(y)).join('L')+'Z';
const ring=(x,y,r)=>`M${f(x-r)} ${f(y)}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0Z`;
/** A path mirrored about the upright line x=c. Only absolute M, L, C, Q and Z. */
const mirror=(d,c=50)=>d.replace(/(-?[\d.]+)[ ,](-?[\d.]+)/g,(_,x,y)=>f(2*c-x)+' '+y);
const both=(d,c)=>d+mirror(d,c);
/**
 * Flames that lick towards the tail: `tips` are their points from top to bottom and `pits` the round gaps between them. `start` and `end` close
 * the shape at the nose.
 */
function flames(start,tips,pits,end,nose=0){
 let d=`M${start.map(f).join(' ')}`,[x,y]=start;
 tips.forEach(([tx,ty],i)=>{
  const l=tx-x;d+=`C${f(x+l*.38)} ${f(y-(i?0:1))} ${f(x+l*.62)} ${f(ty+(ty<y?9:-7))} ${f(tx)} ${f(ty)}`;
  const [nx,ny]=pits[i]||end,m=tx-nx,r=pits[i]?pits[i][2]||4:0;
  // Back along the under side into the round end of the gap, and out of it again below.
  if(pits[i]){d+=`C${f(nx+m*.66)} ${f(ty+7)} ${f(nx+m*.42)} ${f(ny-r*1.1)} ${f(nx+r)} ${f(ny-r)}C${f(nx-r*.6)} ${f(ny-r)} ${f(nx-r*.6)} ${f(ny+r)} ${f(nx+r)} ${f(ny+r)}`;x=nx+r;y=ny+r}
  else d+=`C${f(nx+m*.6)} ${f(ty+6)} ${f(nx+m*.3)} ${f(ny)} ${f(nx)} ${f(ny)}`;
 });
 // `nose`: how far the front is rounded.
 return d+(nose?`C${f(end[0]-nose)} ${f(end[1])} ${f(start[0]-nose)} ${f(start[1])} ${start.map(f).join(' ')}`:'')+'Z';
}
/** Flames that rise from a sill at height `foot`: each tongue begins at its x and ends in a point at its y, leaning back. */
function risers(foot,tongues,end){
 let d=`M${f(tongues[0][0])} ${foot}`,[x]=tongues[0],y=foot;
 tongues.forEach(([,top],i)=>{
  const next=tongues[i+1]?.[0]??end,w=next-x,pit=i===tongues.length-1?foot:foot-6-(i%2)*4;
  d+=`C${f(x-2)} ${f(y-(y-top)*.45)} ${f(x+w*.75)} ${f(top+(y-top)*.45)} ${f(x+w*.95)} ${f(top)}C${f(x+w*1.18)} ${f(top+(pit-top)*.4)} ${f(x+w*.78)} ${f(pit-3)} ${f(next)} ${f(pit)}`;x=next;y=pit;
 });
 return d+'Z';
}
const star=(x,y,R,r,n=5,from=-Math.PI/2)=>poly(Array.from({length:2*n},(_,i)=>{const a=from+i*Math.PI/n,q=i%2?r:R;return [x+q*Math.cos(a),y+q*Math.sin(a)]}));
// The skull stands in 100 by 104 and is drawn as a left half.
const cranium='M50 2C24 2 7 20 7 43C7 53 11 58 14 64C16 69 14 73 19 77C23 80 29 78 31 82L33 95C37 101 45 102 50 102C55 102 63 101 67 95L69 82C71 78 77 80 81 77C86 73 84 69 86 64C89 58 93 53 93 43C93 20 76 2 50 2Z';
const sockets=both('M18 47C26 42 36 45 44 54C45 62 41 68 33 69C24 70 17 62 18 47Z')+'M50 61C47 66 43 71 44 75C46 78 49 76 50 72C51 76 54 78 56 75C57 71 53 66 50 61Z';
const teeth='M34 85C44 88 56 88 66 85L66 87C56 90 44 90 34 87Z'+[39,45,50,55,61].map(x=>`M${x-.9} 80L${x+.9} 80L${x+.6} 96L${x-.6} 96Z`).join('');
const shade=both('M10 34C8 47 13 56 16 63C18 70 17 72 21 75C24 77 28 76 30 78C27 71 21 70 19 62C16 55 11 48 10 34Z')+both('M34 72C36 76 37 79 36 82L33 82C33 78 33 75 34 72Z');
const skull=[{d:cranium,tone:'one'},{d:shade,tone:'mix'},{d:sockets+teeth,tone:'two'}];
const moved=(layers,k,x,y)=>layers.map(l=>({...l,k:(l.k||1)*k,x:x+(l.x||0)*k,y:y+(l.y||0)*k}));
const bone='M8 0C2 -5 -6 1 -2 8C-9 9 -9 18 -2 19C-4 26 5 30 10 24L102 24C107 30 116 26 114 19C121 18 121 9 114 8C118 1 110 -5 104 0L98 4L14 4Z';
const wing='M46 30C38 10 20 3 0 2C5 7 10 9 15 10C10 11 6 11 3 11C8 16 13 18 19 18C15 20 12 20 9 20C14 25 20 26 25 26C22 28 19 28 17 29C22 33 29 34 35 33C33 35 31 36 29 37C35 40 43 38 47 35Z';
const feather='M44 29C36 17 25 12 15 10C24 15 33 20 41 30ZM43 31C36 24 28 20 19 18C27 22 34 26 41 32ZM43 33C37 29 31 27 25 26C31 29 36 31 41 34Z';

const classic=flames([13,4],[[70,2],[100,14],[82,24],[94,33]],[[40,11,3.2],[52,20,3],[34,28,2.6]],[13,34],17);
const inner=flames([14,8],[[52,6],[84,15],[66,24.5],[76,32]],[[30,12.6,2],[41,20.6,1.8],[24,28.4,1.6]],[14,30.5],13);
export const designs=[
 {id:'la',group:'liesmas',name:'Klasiskās liesmas',w:100,h:36,along:true,layers:[{d:classic,tone:'one'},{d:inner,tone:'run'}]},
 {id:'lb',group:'liesmas',name:'Garās liesmas',w:140,h:30,along:true,layers:[{d:flames([14,3],[[96,2],[140,11],[112,18],[128,27]],[[48,8,2.2],[70,14.5,2],[40,22,2]],[14,28],18),tone:'run'}]},
 {id:'lc',group:'liesmas',name:'Uguns mēles',w:120,h:42,along:true,layers:[{d:risers(42,[[0,20],[14,6],[30,17],[44,1],[62,14],[78,7],[94,20]],120),tone:'one'},{d:risers(42,[[4,30],[18,18],[34,28],[49,15],[66,26],[82,20],[97,31]],116),tone:'run'}]},
 {id:'ld',group:'liesmas',name:'Asās liesmas',w:120,h:40,along:true,layers:[{d:'M0 17C22 8 44 12 60 3C54 12 46 16 38 18C64 17 92 14 120 1C104 18 84 24 62 24C76 27 90 27 104 24C88 35 66 37 46 30C52 35 58 37 66 39C44 41 28 34 20 26C14 24 6 23 0 24Z',tone:'run'},{d:'M8 20C28 15 42 18 58 19C78 19 94 14 106 9C92 18 76 21.500 58 21.500C40 21.500 26 19 8 20Z',tone:'two'}]},
 {id:'le',group:'liesmas',name:'Uguns lode',w:120,h:40,along:true,layers:[{d:flames([18,2],[[74,1],[120,9],[88,18],[112,27],[70,38]],[[46,8,2.4],[58,14.5,2],[52,22,2],[44,31,2.4]],[18,38]),tone:'one'},{d:ring(18,20,18),tone:'one'},{d:flames([18,8],[[60,7],[94,12],[66,19],[86,25],[52,33]],[[36,11.500,1.600],[44,16,1.500],[40,22,1.500],[34,28.500,1.600]],[18,32]),tone:'run'},{d:ring(18,20,12),tone:'two'}]},
 {id:'sa',group:'linijas',name:'Līnija',w:200,h:8,along:true,layers:[{d:'M0 4L16 0L200 3L200 5L16 8Z',tone:'one'}]},
 {id:'sb',group:'linijas',name:'Divas svītras',w:200,h:22,along:true,layers:[{d:'M0 0H200V8H0ZM0 14H200V22H0Z',tone:'one'},{d:'M0 9.500H200V10.500H0ZM0 11.500H200V12.500H0Z',tone:'two'}]},
 {id:'sc',group:'linijas',name:'Trīs svītras',w:200,h:20,along:true,layers:[{d:'M0 10L10 0H200V5H12ZM0 10L10 20H200V15H12Z',tone:'one'},{d:'M6 10L9 7.500H200V12.500H9Z',tone:'two'}]},
 {id:'sd',group:'linijas',name:'Vilnis',w:200,h:36,along:true,layers:[{d:'M0 31C50 35 80 30 112 17C138 7 168 2 200 0C172 7 146 14 122 24C90 37 44 40 0 31Z',tone:'one'},{d:'M30 27C64 28 86 22 108 13C132 4 158 0 184 0C158 3 136 9 114 18C88 29 58 32 30 27Z',tone:'two'}]},
 {id:'se',group:'linijas',name:'Zigzags',w:200,h:34,along:true,layers:[{d:'M0 24L70 20L62 9L128 13L118 0L200 6L132 5L143 19L78 15L86 27Z',tone:'one'},{d:'M20 31L94 32L86 21L152 24L143 12L184 11L156 15L166 30L101 27L108 34Z',tone:'two'}]},
 {id:'sf',group:'linijas',name:'Ātruma svītras',w:120,h:36,along:true,layers:[{d:'M12 0H40L28 36H0ZM48 0H66L54 36H36ZM74 0H85L73 36H62Z',tone:'one'},{d:'M93 0H100L88 36H81ZM107 0H111L99 36H95ZM117 0H119L107 36H105Z',tone:'two'}]},
 {id:'sg',group:'linijas',name:'Finiša rūtis',w:160,h:24,along:true,layers:[{d:'M0 0H160V24H0Z',tone:'two'},{d:Array.from({length:60},(_,i)=>i).filter(i=>((i%20)+Math.floor(i/20))%2===0).map(i=>`M${i%20*8} ${Math.floor(i/20)*8}h8v8h-8Z`).join(''),tone:'one'}]},
 {id:'sh',group:'linijas',name:'Nagu skrāpējums',w:120,h:50,along:true,layers:[0,1,2,3].map(i=>({d:'M0 4C30 0 70 1 110 9C80 8 60 9 44 9C30 9.500 14 8 0 4Z',tone:i%2?'two':'one',x:[6,0,3,12][i],y:i*12.500,k:[.86,1,.97,.8][i]}))},
 {id:'ga',group:'galvaskausi',name:'Galvaskauss',w:100,h:104,layers:skull},
 {id:'gb',group:'galvaskausi',name:'Ar kauliem',w:120,h:112,layers:[{d:bone,tone:'one',turn:28,x:12,y:45,k:.94},{d:bone,tone:'one',turn:-28,x:1.500,y:96,k:.94},...moved([{d:cranium,tone:'two',grow:5},...skull],.8,20,2)]},
 {id:'gc',group:'galvaskausi',name:'Liesmās',w:190,h:80,layers:[{d:flames([42,2],[[112,2],[186,16],[136,36],[176,54],[104,78]],[[76,15,5],[96,29,4],[88,45,4],[74,62,4.500]],[42,78]),tone:'one'},{d:flames([42,12],[[92,12],[146,22],[108,37],[138,51],[84,68]],[[66,22,3.500],[80,31,2.800],[74,44,2.800],[64,57,3.200]],[42,68]),tone:'run'},...moved([{d:cranium,tone:'dark',grow:5},{d:cranium,tone:'two'},{d:shade,tone:'dim'},{d:sockets+teeth,tone:'dark'}],.72,6,3)]},
 {id:'gd',group:'galvaskausi',name:'Ar spārniem',w:180,h:78,layers:[...[0,1].flatMap(i=>[{d:i?mirror(wing,45):wing,tone:'one',x:i?0:0,y:6,k:2},{d:i?mirror(feather,45):feather,tone:'two',x:0,y:6,k:2}]),...moved([{d:cranium,tone:'two',grow:6},...skull],.7,55,2)]},
 {id:'za',group:'citas',name:'Zibens',w:120,h:50,along:true,layers:[{d:'M0 38L52 14L46 27L84 10L78 22L120 0L74 38L80 26L40 46L46 33Z',tone:'one'},{d:'M20 33L50 19L44 31L81 15.500L75 27L100 13L77 32L83 21L46 41L52 28Z',tone:'two'}]},
 {id:'zb',group:'citas',name:'Zvaigzne',w:100,h:96,layers:[{d:star(50,53,52,21),tone:'one'},{d:Array.from({length:5},(_,i)=>{const a=-Math.PI/2+i*2*Math.PI/5,b=a+Math.PI/5;return poly([[50,53],[50+52*Math.cos(a),53+52*Math.sin(a)],[50+21*Math.cos(b),53+21*Math.sin(b)]])}).join(''),tone:'two'}]},
 {id:'zc',group:'citas',name:'Auseklis',w:100,h:100,layers:[{d:Array.from({length:8},(_,i)=>{const a=Math.PI/8+i*3*Math.PI/4;return (i?'L':'M')+f(50+46*Math.cos(a))+' '+f(50+46*Math.sin(a))}).join('')+'Z',tone:'one',line:7}]},
 {id:'zd',group:'citas',name:'Pīķa dūzis',w:90,h:110,layers:[{d:'M45 2C40 24 6 42 4 66C3 82 24 90 40 76C40 90 34 100 26 107H64C56 100 50 90 50 76C66 90 87 82 86 66C84 42 50 24 45 2Z',tone:'one'},...moved([{d:cranium,tone:'two'},{d:sockets+teeth,tone:'one'}],.34,28,39)]},
 {id:'ze',group:'citas',name:'Zirnekļa tīkls',w:100,h:100,layers:[{d:webPath(),tone:'one',line:1.3},{d:'M66 60C70 57 75 60 75 65C75 71 69 74 65 70C62 67 62 62 66 60Z'+ring(61.500,60,3.400),tone:'two'},{d:'M63 63L53 60L48 64M64 65L55 67L51 73M66 68L60 74L60 80M65 61L62 52L56 49M67 60L70 51L67 45M72 60L78 54L78 47M74 64L83 62L88 66M73 68L80 72L82 79',tone:'two',line:1.500}]},
 {id:'zf',group:'citas',name:'Ložu caurumi',w:120,h:60,layers:[[20,20,1],[58,40,1.200],[96,16,.9],[88,50,.7]].flatMap(([x,y,k])=>[{d:star(0,0,17,8,9),tone:'one',x,y,k},{d:ring(0,0,6.500),tone:'two',x,y,k}])},
 {id:'zg',group:'citas',name:'Kronis',w:110,h:76,layers:[{d:'M8 60L0 18L28 38L55 2L82 38L110 18L102 60ZM9 65H101V76H9Z',tone:'one'},{d:ring(55,47,6)+ring(28,50,4)+ring(82,50,4),tone:'two'}]},
 {id:'zh',group:'citas',name:'Vējroze',w:100,h:100,layers:[{d:star(50,50,34,10,4,-Math.PI/4),tone:'two'},{d:star(50,50,50,11,4),tone:'one'},{d:[0,1,2,3].map(i=>{const a=i*Math.PI/2,b=a+Math.PI/4;return poly([[50,50],[50+50*Math.cos(a),50+50*Math.sin(a)],[50+11*Math.cos(b),50+11*Math.sin(b)]])}).join(''),tone:'mix'}]},
 ...Array.from({length:10},(_,i)=>({id:'c'+'abcdefghij'[i],group:'cipari',name:'Cipars '+i,w:64,h:84,text:String(i)})),
 {id:'cr',group:'cipari',name:'Aplis ciparam',w:100,h:100,layers:[{d:ring(50,50,50),tone:'two'},{d:ring(50,50,45),tone:'one'}]}
];
export const groups=[['liesmas','Liesmas'],['linijas','Līnijas'],['galvaskausi','Kausi'],['citas','Citas'],['cipari','Cipari']];
function webPath(){
 const spoke=i=>{const a=i*Math.PI/5+.12;return [Math.cos(a),Math.sin(a)]};let d='';
 for(let i=0;i<10;i++){const [x,y]=spoke(i);d+=`M50 50L${f(50+49*x)} ${f(50+49*y)}`}
 for(const r of [9,18,28,38,47])for(let i=0;i<10;i++){const [x,y]=spoke(i),[u,v]=spoke(i+1);d+=`M${f(50+r*x)} ${f(50+r*y)}Q${f(50+r*.76*(x+u)/2)} ${f(50+r*.76*(y+v)/2)} ${f(50+r*u)} ${f(50+r*v)}`}
 return d;
}
const known=new Map(designs.map(d=>[d.id,d]));
export function designOf(id){return known.get(id)}
/** The colours a design comes in. */
export const colours={liesmas:['#d8260c','#ffc21a'],linijas:['#f2f2ee','#c4161c'],galvaskausi:['#f1ece0','#0b0b0d'],citas:['#f2c230','#15161a'],cipari:['#ffffff','#101114']};
/** A new sticker of this design on this surface. */
export function fresh(id,surface=surfaces[0]){
 const d=designOf(id),[one,two]=id==='gc'?['#e2380f','#f1ece0']:colours[d.group],on=surface.id,flat=on==='t',long=d.w/d.h;
 const size=flat?(d.along?120:55):on==='f'||on==='e'?Math.min(70,22*long):Math.min(200,48*long);
 return tidy({id,on,flip:false,a:surface.at[0],b:surface.at[1],size,turn:flat&&d.along?90:0,tall:100,one,two});
}
