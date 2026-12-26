// Independent street elevations. Widths in the LĢIA grid, heights relative
// to the base of each wing. Reference photos are listed in docs/parskati/Eku_parbaude.csv.
const pi=Math.PI,both=[-1,1],pale=0xfffbea,iron=0x343d3c,glass=0x344354;
const claret=0x80302e,zinc=0x67696b,cement=0xb6aea1;

// Each run is on the outside of its plaster return. Set the swan neck
// forward to meet the gutter and turn the shoe out above the pavement.
function pipe({box,drum},x,top,tone){
 const length=top-.49;
 drum(x,.26+length*.5,.135,.059,length,tone,.059,8);
 box(x,top-.155,.238,.115,.115,.304,tone,0,-.64);
 box(x,.204,.228,.12,.119,.292,tone,0,.58);
 box(x,.134,.346,.092,.075,.025,0x211c1d,0,.58);
 for(let y=.89;y<top-.34;y+=2.72){
   box(x,y,.072,.149,.055,.147,0x553f38);
   drum(x,y,.135,.069,.053,tone,.069,8);
 }
}
function hospitalWindows(kit,length,count,levels,spacing,doors=[]){
 const {box}=kit;
 const step=length/count;
 for(let j=0;j<count;j++){
   const x=(j+.5)*step-length/2;
   for(let f=0;f<levels;f++){
     if(!f&&doors.some(d=>Math.abs(d-x)<1.9))continue;
     const y=2.1+spacing*f,w=Math.min(1.37,step*.59);
     const seat=kit.cut(x,y-.9,0,w+.04,1.8);
     if(seat){
       // Set back in the wall, white plastic frame of two unequal leaves and a sheet sill.
       const {face,back}=seat,run=face-back+.08,white=0xeeece5;
       box(x,y,back+.012,w+.04,1.8,.02,glass);
       for(const s of both){
         box(x+s*(w/2-.015),y,back+.045,.07,1.8,.07,white);
         box(x,y+s*.865,back+.045,w-.06,.07,.07,white);
       }
       box(x+.22,y,back+.05,.10,1.68,.07,white);
       box(x+.085-w/4,y+.46,back+.047,w/2+.13,.06,.064,white);
       box(x,y-.888,back+run/2,w+.12,.018,run,zinc,0,.10);
       box(x,y-.925,face+.08,w+.12,.055,.012,zinc);
       continue;
     }
     box(x,y,.035,w+.22,1.97,.11,0xa69a84);
     box(x,y,.093,w+.12,1.87,.045,0xeee9df);
     box(x,y,.127,w,1.73,.024,glass);
     box(x+.22,y,.167,.063,1.77,.063,pale);
     box(x,y-.964,.144,w+.26,.068,.28,zinc);
     box(x,y+.92,.133,w+.17,.072,.14,0x807567);
   }
 }
 const top=spacing===3.51?7.62:spacing===3.72?8.23:spacing===4.04?12.82:11.31;
 box(0,top-.07,.297,length+.71,.128,.145,0x4e3433);
 for(const s of both)pipe(kit,s*(length/2-.32),top,0x53302f);
}

// Main and secondary entrances share the folded red steel canopy.
// The main landing has an open side leading to a ramp on the right.
function hospitalEntry({box,local,drum},x,main){
 local(x,0,0,()=>{
   const trim=0xc9c9c1,shadow=0x594a44;
   box(0,1.83,.045,3.98,2.77,.119,0xb6a48b);
   box(0,1.83,.107,2.45,2.81,.128,shadow);
   box(0,1.806,.191,2.31,2.699,.095,trim);
   for(let j=-1;j<=1;j++){
     const u=j*.745;
     box(u,2.083,.252,.685,1.44,.042,glass);
     box(u,2.999,.252,.685,.256,.042,glass);
     box(u,.91,.249,.674,.744,.043,0xa9aea9);
     box(u,1.318,.269,.7,.038,.059,0xe2e1d7);
   }
   box(-.344,1.728,.372,.042,.426,.053,iron);
   for(const y of [1.54,1.91])box(-.344,y,.325,.043,.041,.115,zinc);
   box(1.48,1.931,.138,.364,.445,.087,0x907044);
   for(let i=0;i<3;i++)box(1.48,2.01-i*.079,.189,.251,.021,.022,0x57462c);
   box(0,3.51,1.576,6.65,.528,3.21,claret);
   box(0,3.774,1.576,6.72,.085,3.28,0x674139);
   // Dark soffit and the foot of the wall remain in shade even with
   // the game's dynamic shadow maps switched off.
   box(0,3.236,1.57,6.59,.055,3.16,0x402724);
   box(0,3.194,1.08,.82,.055,.279,0xb7af92);
   for(const s of both){
     for(let j=0;j<20;j++)box(s*3.331,3.5,.081+j*.159,.038,.473,.039,0x692727);
     box(0,3.5+s*.137,3.199,6.71,.053,.045,0xb37162);
   }
   box(0,3.256,3.197,6.69,.062,.047,0x63302c);
   const w=4.49;
   box(0,-.091,1.024,w,1.056,2.11,0x756257);
   box(0,.45,1.045,w+.03,.045,2.124,0x795b54);
   for(let i=0;i<10;i++)box(0,.473,.158+i*.199,w,.003,.012,0x523e36);
   box(0,.486,.528,1.87,.023,.541,0x3f3933);
   if(main){
     for(let j=0;j<3;j++){
       const h=.474-j*.158,z=2.242+j*.323;
       box(0,h*.5-.16,z,w,h+.32,.322,0x8e5147);
       box(0,h-.024,z,w+.035,.049,.334,0x927c6c);
       // Contrasting paint is on the first and last nosing.
       if(j!==1)box(0,h-.025,z+.149,w,.061,.059,0xe1b638);
     }
     for(const s of both)box(s*2.319,.235,2.53,.152,.929,1.19,0xe4d6c0);
     box(-2.319,.307,1,.152,.781,2.02,0xdacbb3);
   }else{
     for(const s of both)box(s*2.307,.19,1.627,.148,1.68,3.25,0xc0ad95);
     box(-.69,.19,3.153,3.24,1.68,.154,0xc0ad95);
     box(-.69,1.052,3.153,3.33,.067,.213,0x897466);
     box(0,-.071,2.641,4.49,1.039,1.164,cement);
     for(let j=0;j<4;j++)box(1.57,-.18-j*.15,3.383+j*.32,1.24,.962,.321,cement);
   }
 });
}
function hospitalRamp({shape,box,drum}){
 // End heights are tied to the landing, including all three rails.
 const left=7.39,right=13.95,drop=.248,run=right-left;
 const slope=-Math.atan2(drop,run),mid=(right+left)/2;
 shape([[0,-.42],[run,-.42],[run,.47-drop],[0,.47]],0x907f75,left,0,.39,1.69);
 box(mid,.472-drop/2,1.229,Math.hypot(run,drop),.031,1.69,0x97766a,slope);
 for(const z of [.457,2.007]){
   for(let j=0;j<=5;j++){
     const x=left+j*run/5,y=.479-j*drop/5;
     box(x,y+.457,z,.062,.941,.064,0x959b9e);
     box(x,y+.029,z,.162,.061,.144,0x6a7074);
   }
   for(const h of [.275,.56,.931]){
     const d=h>.9?.061:.028;
     box(mid,.479+h-drop/2,z,Math.hypot(run,drop)+.104,d,d,0xa9aeb2,slope);
   }
 }
 // Tubular cycle stand beside the ramp, outside the approach.
 for(const z of [2.67,3.05])box(10.49,.183,z,1.85,.074,.061,0x543b36);
 for(let i=-1;i<=1;i++){
   const x=10.49+i*.523;
   for(const z of [2.67,3.05])drum(x,.53,z,.023,.8,0x73443e,.023,6);
   box(x,.921,2.86,.047,.046,.403,0x73443e);
 }
}
function medical({local,box,block,roof,label,...rest}){
 const tint=0xeadbc0,kit={box,local,...rest};
 kit.weathered(.10);
 local(19.3,-2,pi/2,()=>{
   block(0,0,36,14.9,11.46,tint,3.8);
   roof(0,11.46,0,36.64,15.54,2.52,0x863e3a,3.8);
   local(0,7.46,0,()=>{
     const doors=[-6.42,5.15];
     hospitalWindows(kit,35,16,3,3.55,doors);
     pipe(kit,-2.185,11.31,0x53302f);
     for(const x of doors)hospitalEntry(kit,x,x>0);
     hospitalRamp(kit);
     box(5.15,4.272,2.978,3.37,.68,.161,0x655f57);
     for(const x of [3.77,6.53])box(x,3.963,2.95,.061,.399,.085,iron);
     label('PRIEKULES SLIMNĪCA',5.15,4.376,3.067,3.289,.418,'#f0ebdd','#224a39');
     label('VESELĪBAS APRŪPES CENTRS',5.15,4.055,3.067,3.289,.224,'#356857','#f7f3e5');
     box(11.9,3.5,.51,1.09,.39,.62,0x45b75a);
     box(11.9,3.5,.51,.39,1.09,.62,0x45b75a);
   });
   for(const s of both)local(s*18,0,s*pi/2,()=>hospitalWindows(kit,13.8,5,3,3.55));
 });
 block(-3.88,-5.43,31.67,13.22,8.35,0xf2e5ce,4);
 roof(-3.88,8.35,-5.43,32,13.87,2.23,0x8e4845);
 for(const s of both)local(-3.88,-5.43+s*6.63,s<0?pi:0,()=>hospitalWindows(kit,30.5,12,2,3.72));
 local(-23.19,0,pi/2,()=>{
   block(0,0,39.86,7.16,7.73,tint,4);
   roof(0,7.73,0,40.31,7.58,1.42,claret,1.76);
   local(0,-3.6,pi,()=>hospitalWindows(kit,39,14,2,3.51));
 });
 block(-16.46,10.45,6.46,18.42,5.65,0xe7d5b8,4);
 roof(-16.46,5.65,10.45,6.82,18.73,.59,0x92514c);
}
function south(kit){
 const {local,block,roof,box}=kit;
 kit.weathered(.12);
 const elevation=(length,count)=>{
   hospitalWindows(kit,length,count,3,4.04);
   // The older wing has a deep cornice and a heavier plinth.
   box(0,.594,.056,length+.3,.292,.11,0x94897d);
   box(0,.753,.089,length+.31,.077,.139,0xcac0ad);
   box(0,12.487,.074,length+.36,.161,.169,0xd4c4a8);
   box(0,12.635,.103,length+.47,.167,.253,0xf2e5ce);
   for(const s of both)box(s*(length*.5-.098),6.593,.051,.23,11.69,.097,0xe6d4b8);
 };
 for(const x of [-16.82,20.06])local(x,16.75,pi/2,()=>{
   block(0,0,23.05,14.12,12.95,0xf2e6d3,2.5);
   roof(0,12.95,0,23.88,14.95,3.68,0x984e4d,5.4);
   local(0,Math.sign(x)*7.08,x<0?pi:0,()=>elevation(22.58,8));
   for(const s of both)local(s*11.54,0,s*pi/2,()=>elevation(13.15,5));
 });
 block(1.56,23.9,23.26,12.2,12.93,0xede2c9);
 roof(1.56,12.93,23.9,38.2,13.06,3.21,0x924848,2.47);
 for(const s of both)local(1.56,23.9+s*6.11,s<0?pi:0,()=>elevation(21.5,8));
 for(const y of [4.23,8.48])box(1.56,y,30.14,23.5,.19,.3,pale);
}
function baptist({block,local,box,shape,arch,roof,window,unlit,weathered}){
 unlit();weathered(.08);
 const sage=0xc4cfc0,trim=0xf5f2e7;
 block(0,0,12,8.41,3.81,sage);
 roof(0,3.81,0,12.54,9.05,3.44,0x76777a);
 block(10.58,0,9.6,8.71,7.36,sage);
 local(10.58,0,pi/2,()=>{
   roof(0,7.36,0,9.37,10.02,2.57,zinc);
   for(const s of both)for(const x of [-2.57,0,2.57])local(0,s*4.81,s>0?0:pi,()=>{
     window(x,1.07,0,1.19,1.69);window(x,4.66,0,1.19,1.66);
   });
 });
 for(const s of both)local(0,s*4.21,s>0?0:pi,()=>{
   for(const x of [-4.3,-1.45,1.45,4.3])window(x,1.05,0,1.07,1.99,true,1);
 });
 local(-6.31,0,-pi/2,()=>{
   box(0,1.87,-.165,8.4,3.83,.33,sage);
   shape([[-4.2,0],[4.2,0],[0,3.37]],sage,0,3.8,-.123,.133);
   for(let j=0;j<34;j++){
     const y=.53+j*.185,w=Math.min(8.35,2.48*(7.16-y));
     box(0,y,.031,w,.014,.026,0x889985);
   }
   for(const s of both){
     box(s*2.15,5.54,.083,5.73,.16,.17,trim,-s*.665);
     box(s*4.11,2,.08,.157,3.61,.146,trim);
   }
   arch(0,4.27,.07,1.92,1.21,trim);arch(0,4.27,.133,1.76,1.12,glass);
   for(const j of [-1,0,1])box(j*.47,4.76,.2,.045,j?.92:1.04,.042,trim);
   box(0,7.52,.11,.095,1.36,.097,pale);box(0,7.73,.11,.77,.081,.082,pale);
   box(0,6.42,.09,1.71,.123,.114,trim);
   block(0,1.52,4.74,2.98,2.99,sage);
   shape([[-2.42,0],[2.42,0],[0,1.14]],sage,0,2.99,.04,3.31);
   local(0,1.51,pi/2,()=>roof(0,2.99,0,3.59,5.09,1.19,zinc));
   for(const s of both){
     window(s*1.55,1.41,3.06,.53,1.08,false,0);
     box(s*.4,1.57,3.13,.77,2.16,.135,trim);
     for(const y of [1.01,2.06])box(s*.4,y,3.214,.65,.95,.034,0xd8daca);
     box(s*.098,1.55,3.26,.032,.21,.057,iron);
     box(s*1.2,3.55,3.39,2.73,.137,.188,trim,-s*.43);
   }
   box(-.43,2.03,3.25,.42,.29,.043,0xba9b52);
   box(0,.15,4.8,2.04,.24,3.52,cement,0,.119);
 });
}
// Small projecting bakery sign, a pair of leaves and a simple bread
// illustration. These shapes are painted here in the building's frame.
function bakerySign({box,label,shape}){
 const espresso=0x39211b,gold=0xd9a549;
 const oval=(x,y,z,rx,ry,tone)=>{
   const rim=Array.from({length:28},(_,j)=>{
     const a=2*pi*j/28;
     return [rx*Math.cos(a),ry*Math.sin(a)];
   });
   shape(rim,tone,x,y,z,.041);
 };
 oval(0,4.56,11.478,.837,.622,0x9b8d7e);
 oval(0,4.56,11.524,.8,.586,0xead8b4);
 oval(0,4.56,11.572,.767,.557,espresso);
 shape([[-.31,-.096],[-.209,.033],[-.305,.146],[-.092,.106],[-.01,.294],
        [.079,.149],[.222,.2],[.185,.069],[.31,.04],[.086,-.076],[-.05,-.13]],
       0xd3812a,.035,4.719,11.618,.018);
 shape([[0,-.09],[-.168,-.049],[-.14,.047],[-.075,.127],[.056,.087],[.09,0]],
       gold,-.316,4.557,11.619,.016);
 box(.129,4.671,11.648,.475,.018,.019,0xf6da94,-.748);
 label('PRIEKULES',0,4.367,11.64,1.016,.158,'#39211b','#efc56b');
 box(0,4.143,11.594,1.983,.324,.125,0xe1ceab);
 label('MAIZES CEPTUVE',0,4.143,11.664,1.902,.254,'#daac41','#302017');
 for(const x of [-1.47,0,1.47]){
   const y=x===0?5.813:4.052;
   box(x,y,11.568,.049,.043,.517,0x4d4641);
   box(x,y-.054,11.816,.163,.097,.14,0x554c44,-.061,.344);
   box(x,y-.104,11.806,.136,.013,.124,0xe3dcca,-.061,.344);
 }
 // A recessed shop window with a printed bread display, rather than a
 // second building-name board on the first floor.
 box(1.701,1.824,11.452,2.218,1.984,.194,0x3c3128);
 box(1.701,1.821,11.571,2.084,1.854,.063,0xd3c4a2);
 for(let i=0;i<4;i++)box(1.601+i*.089,1.824,11.614,.047,1.841,.018,0x6d813e);
 label('rupjmaize',1.701,2.277,11.638,.98,.209,'#e7d8b7','#412721');
 oval(2.023,1.457,11.639,.607,.373,0x5c301c);
 oval(1.933,1.46,11.683,.589,.342,0x90542f);
 for(let i=0;i<4;i++)box(1.663+i*.19,1.724,11.734,.039,.127,.014,0xd99251,.539);
 oval(1.41,1.335,11.739,.422,.298,0x64341e);
 oval(1.41,1.335,11.781,.374,.261,0xb87840);
 box(1.701,1.012,11.704,2.064,.119,.024,0x677a38);
 box(1.701,.833,11.594,2.334,.076,.412,0x545450);
}
function bakeryEntrance({box,local,drum}){
 local(-1.49,11.36,0,()=>{
   box(0,1.477,.065,1.118,2.497,.151,0x695a4c);
   box(0,1.463,.16,1.023,2.421,.083,0x29211d);
   box(0,1.497,.214,.742,1.821,.039,0x706f65);
   box(0,1.514,.236,.681,1.767,.025,0x5d5f56);
   box(-.36,1.424,.284,.183,.092,.087,0x251e1a);
   box(0,.344,.22,.889,.109,.039,0x463b32);
   box(0,.067,.577,1.785,.398,1.141,0x72685b);
   box(0,.272,.594,1.823,.079,1.181,0x9a8f7e);
   box(0,-.017,1.355,1.846,.289,.355,0x72685b);
   box(0,.136,1.349,1.89,.058,.391,0xa39a8b);
   // Keep the low handrail against the shrub side of this small stoop.
   for(const [z,y] of [[.328,.3],[1.054,.3],[1.488,.134]]){
     drum(-.816,y+.421,z,.026,.851,iron,.026,8);
     box(-.816,y+.022,z,.109,.039,.105,zinc);
   }
   box(-.816,1.151,.697,.054,.056,.798,iron);
   box(-.816,1.068,1.278,.054,.056,.54,iron,0,.367);
 });
}
function bakery(kit){
 const {local,block,box,roof,shape,window,drum}=kit;
 kit.weathered(.14);
 block(0,0,40.18,21.98,3.75,0xe3d7c5);
 roof(0,3.75,0,40.74,22.6,4.31,0x594746);
 for(const s of both){
   local(s*20.1,0,s*pi/2,()=>{
     shape([[-11,0],[11,0],[0,4.2]],0xe9decd,0,3.74,-.08,.12);
     for(let j=-3;j<=3;j++)window(j*2.74,1.33,.01,1.41,1.21);
   });
   local(0,s*11,s<0?pi:0,()=>{
     for(let j=-6;j<=6;j++)if(s<0||Math.abs(j)>2)window(j*2.83,1.36,.01,1.51,1.18);
     for(const side of both)pipe(kit,side*19.79,3.67,0x5e534e);
   });
 }
 local(0,9.65,pi/2,()=>roof(0,4.04,0,3.57,12.65,3.24,0x5d4543));
 shape([[-6.2,0],[6.2,0],[0,3.19]],0xeadfca,0,4,11.23,.23);
 box(0,1.58,11.2,12.28,5,.34,0xeaddc9);
 box(0,.042,11.368,12.274,.623,.059,0x867869);
 for(const s of both){
   box(s*3.102,5.63,11.524,7.179,.132,.155,0x746e64,-s*.478);
   box(s*3.101,5.572,11.608,7.147,.032,.033,0xb5aa94,-s*.478);
   box(s*5.938,3.971,11.554,1.073,.122,.153,0xf6ebcd);
   box(s*5.938,3.867,11.523,.968,.089,.092,0xc8b799);
 }
 bakeryEntrance(kit);
 bakerySign(kit);
 drum(-5.65,7,2.01,.22,2.45,zinc);drum(-5.65,8.34,2.01,.41,.26,iron,.06);
 box(7.03,7.36,-.58,1.45,2.53,.86,0x8b4e3d);
}
function hangar({block,box,local}){
 const brick=0xa4553f,steel=0x343330,timber=[0x86827a,0x979288,0x8e8b81,0xa09d95,0x76746e];
 block(0,0,67.1,16.75,6.74,0x474540);
 box(0,6.82,0,67.64,.24,17.04,zinc);
 for(const s of both){
   local(0,s*8.46,s<0?pi:0,()=>{
     // Eleven bays of unevenly silvered boarding below the ochre fascia.
     box(0,6.36,.026,67.1,.69,.19,0x655e52);
     box(0,4.78,.075,67,2.51,.18,0xedb635);
     box(0,6.08,.14,67.21,.09,.16,steel);
     box(0,3.39,.12,67.08,.29,.26,0x504537);
     box(0,1.76,.006,67,3.16,.104,0x403f38);
     box(0,.14,.107,67,.28,.14,0x4c4940);
     for(let i=0;i<11;i++){
       const x=(i-5)*6.06;
       for(let j=0;j<11;j++){
         const tone=timber[((i*11+j)*71%127)%timber.length];
         box(x+(j-5)*.53,1.74,.048,.502,3.09,.147,tone);
       }
     }
     for(let i=0;i<=11;i++)box(i*6.06-33.33,1.7,.117,.26,3.4,.28,steel);
     for(const k of both)box(0,1.74,.204,6.59,.18,.13,0x292925,k*.48);
   });
   local(s*33.6,0,s*pi/2,()=>{
     box(0,3.65,0,16.88,7.42,.32,brick);
     box(0,7.54,0,10.9,.37,.32,brick);
     box(0,7.35,0,16.97,.077,.41,0x713c31);
     box(0,7.76,0,11,.079,.41,0x713c31);
     // The southeast doors are partly open in the 2025 photograph.
     box(0,2.94,.18,13.05,6.08,.22,0x151718);
     box(0,6.038,.265,14.23,.177,.29,steel);
     box(-4.33,6.65,.24,.47,.35,.27,steel);
     for(const k of both){
       const x=k*(s<0?4.26:3.26),w=s<0?4.11:6.48;
       box(x,2.943,.345,w,5.9,.2,k<0?0xc6cdca:0xbec5c3);
       box(x,.15,.457,w,.29,.05,0x908e84);
       box(x-k*(w/2-.055),2.981,.458,.105,5.85,.052,0x79817f);
       for(const y of [1.01,2.83,5.1])box(x-k*(w/2-.19),y,.493,.16,.253,.061,0x4d4741);
     }
   });
 }
}
export const localSites={
  '-64150080012001':['Priekules slimnīca',-262.4,-281.9,-.165746,medical],
  '-64150080012002':['Slimnīcas dienvidu korpuss',-265,-268,-.167,south],
  '-64150030024001':['Priekules baptistu baznīca',456.32,-769.2,-.355744,baptist],
  '663984062':['Priekules maizes ceptuve',-223.88,-553.28,pi/2,bakery],
  '170649898':['Priekules lidlauka angārs',-632.67,967.44,2.43034,hangar]
};
