import {roadHeight} from './height.js';

// Small landmarks along the walk from the factory to the pond. Use the
// existing sign and rail batches, including their response to an impact.
export function aizputes({site,box,beam,obstacle,vec,stop}){
  const ground=roadHeight();
  // Dark open shelter outside the end wall of the old factory. The
  // timetable panel faces pedestrians walking north along Aizputes.
  {
    const {at,part,object,glass}=site(-216.93,-308.42,1.396);
    const steel=0x304033;
    object(-1.78,1.78,.42,2.52,()=>{
      part(0,.039,0,4.35,.2,1.56,0xa7a091);
      part(0,2.48,0,4.13,.07,1.57,0x535f55);
      for(const d of [-.66,.66])part(0,2.414,d,4.08,.094,.069,steel);
      for(const a of [-1.824,-.62,.62,1.824]){
        part(a,1.249,-.57,.059,2.423,.067,steel);
        part(a,2.38,0,.052,.054,1.38,steel);
      }
      for(const u of [-1.22,0,1.22])glass(u,1.303,-.57,1.18,2.09);
      part(0,2.11,-.57,3.68,.041,.065,steel);
      part(0,1.16,-.57,3.68,.039,.065,steel);
      part(-1.824,1.23,.57,.068,2.41,.066,steel);
      part(-1.824,1.22,0,.09,2.14,1.16,steel);
      part(-1.881,1.31,0,.026,1.69,.99,0xcac9b6);
      for(let j=0;j<3;j++){
        part(-1.898,1.94-j*.54,0,.01,.095,.913,j?0x587a83:0x9c884d);
        for(let i=0;i<5;i++)part(-1.899,1.84-j*.54-i*.067,.085,.011,.018,.73-i%3*.13,0x6a716a);
      }
      for(const a of [-1.2,0,1.2])part(a,.346,-.235,.06,.47,.06,steel);
      for(let j=0;j<3;j++)part(0,.589,-.38+j*.132,2.8,.062,.119,0x52463f);
    });
    const pole=at(-3.87,0,.49);
    stop(13040,pole.x,pole.z,-.175,{timetable:true});
  }
  // Across from the factory the other Slimnīca stop sits on the narrow
  // grass strip between the asphalt and the charging point in the car park.
  {
    // Far enough from the asphalt that the street keeps its full width here, see road-width.js.
    stop(13041,-192.2,-395.15,-.078,{timetable:true,short:true});
    const {at,part,object}=site(-190.71,-394.75,1.627);
    object(-.71,.69,.36,1.77,()=>{
      part(0,.068,0,1.93,.2,1.08,0x948e80);
      part(-.32,.944,0,.76,1.606,.56,0x818983);
      part(-.32,1.757,0,.806,.055,.59,0x6a736e);
      part(.392,.935,0,.571,1.58,.673,0xece9db);
      part(.392,1.39,.345,.33,.41,.026,0x313a39);
      part(.392,1.432,.36,.25,.13,.012,0x59818c);
      for(const s of [-1,1]){
        part(.392+s*.222,.932,.354,.049,.76,.045,0x5c635f);
        part(.392+s*.222,.93,.387,.057,.12,.038,0x222522);
      }
      const cable=[[.59,1.14],[.715,1.21],[.83,1.066],[.88,.41],[.75,.263],[.625,.311],[.598,.93]];
      for(let i=1;i<cable.length;i++)beam(at(...cable[i-1],.396),at(...cable[i],.396),.015,.014,0x292d2b,true);
    });
  }
  // The foot of the stairs is level with the pavement. The landing meets
  // the top of the bank instead of floating above the sloping terrain.
  {
    const x=-197.33,z=-525.72,y=ground(x,z)+.102;
    const depth=4.65,rise=ground(x-depth,z)+.08-y;
    const at=(d,h,v)=>vec(x-d,y+h+rise*d/depth,z+v);
    for(let i=0;i<6;i++){
      const d=(i+.5)*depth/6,top=y+rise*(i+1)/6;
      box(x-d,top-.175,z,depth/6+.005,.35,1.76,0x89857e);
      box(x-d+depth/12,top-.023,z,.039,.049,1.77,0x64594e);
    }
    for(const s of [-1,1]){
      const v=.833*s;
      obstacle({kind:'rail',x,z:z+v,x2:x-depth,z2:z+v,radius:.053,height:.92},at(2.325,0,v),()=>{
        for(const d of [.19,1.62,3.23,4.47])beam(at(d,-.04,v),at(d,.89,v),.025,.025,0x644d3c,true);
        beam(at(0,.9,v),at(depth,.9,v),.033,.033,0x745a42,true);
        beam(at(0,.9,v),at(-.37,.91,v),.03,.03,0x745a42,true);
      });
    }
  }
  // A backless bench and square concrete bin beside the stairs.
  {
    const {part,object}=site(-198.01,-530.58,1.548);
    object(-.78,1.19,.25,.58,()=>{
      part(.19,.035,0,2.69,.153,.83,0x9e988b);
      for(const a of [-.798,.798])part(a,.274,0,.139,.467,.462,0x8e8a82);
      for(let j=0;j<3;j++)part(0,.516,-.15+j*.15,1.85,.074,.138,0x584039);
      part(1.206,.312,0,.41,.54,.411,0xc5c3b9);
      part(1.206,.587,0,.318,.017,.302,0x434b51);
    });
  }
  // White picture frame on the lawn by the water.
  {
    const {part,object}=site(-179.7,-523.36,-2.14);
    const paint=0xf5f2e7;
    object(-1,1,.047,2.31,()=>{
      for(const s of [-1,1]){
        part(1.025*s,1.13,0,.094,2.44,.107,paint);
        part(0,1.24+s*1.012,0,2.18,.119,.105,paint);
        for(const t of [-1,1])part(1.024*t,1.24+1.012*s,.022,.201,.184,.128,paint);
        for(let k=-4;k<=4;k++)part(k*.213,1.24+s*(1.056+.031*Math.cos(k*1.51)),0,.216,.072,.089,paint);
      }
    });
  }
}
